import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrTreeTableCellDirective,
  CyrTreeTableComponent,
  type CyrTableColumn,
  type CyrTableEditMode,
  type CyrTableSort,
  type CyrTreeTableCellEditEvent,
  type CyrTreeTableNode,
  type CyrTreeTableNodeEvent,
  type CyrTreeTableRowEditEvent,
  type CyrTreeTableSelectionMode,
} from '@cyrvane/ui';

type Data = Record<string, unknown>;
type Node = CyrTreeTableNode<Data>;

const branch = (key: string, extra: Partial<Node> = {}): Node => ({
  key,
  data: { name: key },
  children: [`${key}1`, `${key}2`].map((child) => ({ key: child, data: { name: child } })),
  ...extra,
});

@Component({
  imports: [CyrTreeTableComponent],
  template: `
    <cyr-tree-table
      [columns]="columns"
      [value]="value()"
      [selectionMode]="mode()"
      [editMode]="editMode()"
      [stateKey]="stateKey()"
      [(selection)]="selection"
      [(expandedKeys)]="expanded"
      [(search)]="search"
      [(sort)]="sort"
      (nodeSelect)="selected.push($event)"
      (cellEdit)="cells.push($event)"
      (rowEdit)="edits.push($event)"
    />
  `,
})
class HostComponent {
  readonly columns: CyrTableColumn<Data>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'size', header: 'Size', editor: 'number' },
    { key: 'kind', header: 'Kind', editor: 'select', editorOptions: [{ label: 'File', value: 'file' }] },
  ];
  readonly value = signal<readonly Node[]>(['a', 'b', 'c', 'd'].map((key) => branch(key)));
  readonly mode = signal<CyrTreeTableSelectionMode>('multiple');
  readonly editMode = signal<CyrTableEditMode>('none');
  readonly stateKey = signal<string | undefined>(undefined);
  readonly selection = signal<readonly string[]>([]);
  readonly expanded = signal<readonly string[]>([]);
  readonly search = signal('');
  readonly sort = signal<CyrTableSort | null>(null);
  readonly selected: CyrTreeTableNodeEvent<Data>[] = [];
  readonly cells: CyrTreeTableCellEditEvent<Data>[] = [];
  readonly edits: CyrTreeTableRowEditEvent<Data>[] = [];
}

describe('cyr-tree-table', () => {
  async function setup(prepare: (host: HostComponent) => void = () => undefined) {
    const fixture = TestBed.createComponent(HostComponent);
    prepare(fixture.componentInstance);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    const root = fixture.nativeElement as HTMLElement;
    const row = (key: string) => root.querySelector(`tr[data-key="${key}"]`) as HTMLElement;
    const keys = () => [...root.querySelectorAll('tr[data-key]')].map((item) => item.getAttribute('data-key'));
    const stops = () => [...root.querySelectorAll('tr[data-key][tabindex="0"]')].map((item) => item.getAttribute('data-key'));
    const focused = () => document.activeElement?.getAttribute('data-key');
    const press = async (key: string) => {
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle();
    };
    return { fixture, host: fixture.componentInstance, root, row, keys, stops, focused, press, settle };
  }

  afterEach(() => localStorage.removeItem('tree-table-spec'));

  it('the keyboard goes on from the same row after it expands or collapses', async () => {
    const { host, row, stops, focused, press } = await setup();
    row('c').focus();
    await press('ArrowRight');
    expect(host.expanded()).toEqual(['c']);
    expect(stops()).toEqual(['c']);
    await press('ArrowDown');
    expect(focused()).toBe('c1');
    await press('ArrowLeft');
    expect(focused()).toBe('c');
    await press('ArrowLeft');
    expect(host.expanded()).toEqual([]);
    await press(' ');
    expect(host.selection()).toEqual(['c']);
  });

  it('the keyboard goes on from a row expanded with its button', async () => {
    const { row, stops, focused, press, settle } = await setup();
    (row('d').querySelector('button') as HTMLButtonElement).click();
    await settle();
    expect(stops()).toEqual(['d']);
    expect(focused()).toBe('d');
    await press('ArrowDown');
    expect(focused()).toBe('d1');
  });

  it('keeps the row of the tab order when the data changes, and goes to the first one when it is gone', async () => {
    const { host, row, stops, settle } = await setup();
    row('c').focus();
    host.value.update((nodes) => [branch('z'), ...nodes.map((node) => ({ ...node }))]);
    await settle();
    expect(stops()).toEqual(['c']);
    host.value.update((nodes) => nodes.filter((node) => node.key !== 'c'));
    await settle();
    expect(stops()).toEqual(['z']);
  });

  it('checking a row leaves out the ones that cannot be selected, and counts the rest', async () => {
    const { host, row, settle } = await setup((instance) => {
      instance.mode.set('checkbox');
      instance.value.set([
        branch('p', {
          children: [
            { key: 'c1', data: { name: 'c1' } },
            { key: 'c2', data: { name: 'c2' }, selectable: false },
            { key: 'g', data: { name: 'g' }, selectable: false, children: [{ key: 'g1', data: { name: 'g1' } }] },
          ],
        }),
      ]);
      instance.expanded.set(['p', 'g']);
      instance.selection.set(['c2']);
    });
    const box = (key: string) => row(key).querySelector('input') as HTMLInputElement;
    expect(box('p').indeterminate).toBe(true);
    box('p').click();
    await settle();
    expect([...host.selection()].sort()).toEqual(['c1', 'c2', 'g1', 'p']);
    box('p').click();
    await settle();
    expect(host.selection()).toEqual(['c2']);

    box('c1').click();
    await settle();
    expect(host.selection()).not.toContain('p');
    box('g1').click();
    await settle();
    expect([...host.selection()].sort()).toEqual(['c1', 'c2', 'g1', 'p']);
  });

  it('nodeSelect gives the whole node while a search hides some of its children', async () => {
    const { host, row, settle } = await setup((instance) => {
      instance.mode.set('checkbox');
      instance.search.set('a1');
    });
    (row('a').querySelector('input') as HTMLInputElement).click();
    await settle();
    expect(host.selected[0].node.children?.map((node) => node.key)).toEqual(['a1', 'a2']);
    expect([...host.selection()].sort()).toEqual(['a', 'a1', 'a2']);
  });

  it('puts the rows without a value last in both directions', async () => {
    const { host, keys, settle } = await setup((instance) => {
      instance.value.set([5, NaN, 1, null, 3].map((name, index) => ({ key: `k${index}`, data: { name } })));
      instance.sort.set({ key: 'name', direction: 'asc' });
    });
    expect(keys()).toEqual(['k2', 'k4', 'k0', 'k1', 'k3']);
    host.sort.set({ key: 'name', direction: 'desc' });
    await settle();
    expect(keys()).toEqual(['k0', 'k4', 'k2', 'k1', 'k3']);
  });

  it('does not emit changes when an empty cell or row is accepted as it was', async () => {
    const { host, root, row, press, settle } = await setup((instance) => instance.editMode.set('cell'));
    for (const cell of [1, 2]) {
      row('a').querySelectorAll('td')[cell].click();
      await settle();
      expect((root.querySelector('[data-cell-editor]') as HTMLInputElement).value).toBe('');
      await press('Enter');
    }
    expect(host.cells).toEqual([]);

    host.editMode.set('row');
    await settle();
    const action = () => root.querySelector('[data-row-action="a"]') as HTMLButtonElement;
    action().click();
    await settle();
    action().click();
    await settle();
    expect(host.edits).toEqual([]);

    action().click();
    await settle();
    const field = root.querySelector('tbody input') as HTMLInputElement;
    field.value = '3';
    field.dispatchEvent(new Event('input'));
    action().click();
    await settle();
    expect(host.edits.map((edit) => edit.changes)).toEqual([{ size: 3 }]);
  });

  it.each([
    ['search null', { search: null }],
    ['expanded keys that are not a list', { expandedKeys: 5 }],
    ['expanded keys that are not texts', { expandedKeys: [1, null, {}] }],
    ['a filter without its shape', { filters: { name: {} } }],
    ['a filter of a column that no longer exists', { filters: { gone: { value: 'x' } } }],
    ['other parts with a wrong type', { sort: 3, sorts: 'x', page: null, pageSize: 0, hiddenColumns: 4, columnWidths: [], columnOrder: {} }],
    ['a list', [1]],
  ])('shows every row with %s in the storage', async (_name, state) => {
    localStorage.setItem('tree-table-spec', JSON.stringify(state));
    const { keys } = await setup((instance) => instance.stateKey.set('tree-table-spec'));
    expect(keys()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('restores a saved state that is right', async () => {
    localStorage.setItem('tree-table-spec', JSON.stringify({ expandedKeys: ['b'], sort: { key: 'name', direction: 'desc' } }));
    const { keys } = await setup((instance) => instance.stateKey.set('tree-table-spec'));
    expect(keys()).toEqual(['d', 'c', 'b', 'b2', 'b1', 'a']);
  });
});

describe('cyr-tree-table with a button in its rows', () => {
  @Component({
    imports: [CyrTreeTableComponent, CyrTreeTableCellDirective],
    template: `
      <cyr-tree-table selectionMode="multiple" [columns]="[{ key: 'name', header: 'Name' }]" [value]="value" [(selection)]="selection">
        <ng-template cyrTreeTableCell="name"><span class="text">Text</span><button class="menu" type="button">Actions</button></ng-template>
      </cyr-tree-table>
    `,
  })
  class ButtonsComponent {
    readonly value: readonly Node[] = [branch('a')];
    readonly selection = signal<readonly string[]>([]);
  }

  it('a press on the button does not select the row', async () => {
    const fixture = TestBed.createComponent(ButtonsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>('.menu')!.click();
    expect(fixture.componentInstance.selection()).toEqual([]);
    root.querySelector<HTMLElement>('.text')!.click();
    expect(fixture.componentInstance.selection()).toEqual(['a']);
  });
});
