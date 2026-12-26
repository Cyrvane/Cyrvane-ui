import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTableExpansionDirective,
  type CyrTableCellEditEvent,
  type CyrTableColumn,
  type CyrTableEditMode,
  type CyrTableFilters,
  type CyrTableRowEditEvent,
  type CyrTableSort,
} from '@cyrvane/ui';

type Row = Record<string, unknown>;

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const press = (element: Element, key: string, init: KeyboardEventInit = {}) =>
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

describe('cyr-table sorting', () => {
  @Component({
    imports: [CyrTableComponent],
    template: `<cyr-table [columns]="columns" [rows]="rows()" [(sort)]="sort" />`,
  })
  class HostComponent {
    readonly columns: CyrTableColumn<Row>[] = [
      { key: 'id', header: 'Id' },
      { key: 'value', header: 'Value', sortable: true },
    ];
    readonly rows = signal<Row[]>([]);
    readonly sort = signal<CyrTableSort | null>(null);
  }

  async function order(values: unknown[], direction: 'asc' | 'desc'): Promise<string> {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rows.set(values.map((value, id) => ({ id, value })));
    fixture.componentInstance.sort.set({ key: 'value', direction });
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    return [...root.querySelectorAll('tbody tr')].map((row) => row.querySelector('td')?.textContent?.trim()).join(' ');
  }

  it('puts what is not a number after the numbers, in both directions and in the order it came', async () => {
    const values = [5, NaN, 1, null, 4, NaN, 2, undefined, 3];
    expect(await order(values, 'asc')).toBe('2 6 8 4 0 1 3 5 7');
    expect(await order(values, 'desc')).toBe('0 4 8 6 2 1 3 5 7');
  });

  it('puts the invalid dates after the valid ones, in both directions', async () => {
    const values = [new Date('2026-05-01'), new Date('x'), new Date('2026-01-01'), null, new Date('2026-03-01')];
    expect(await order(values, 'asc')).toBe('2 4 0 1 3');
    expect(await order(values, 'desc')).toBe('0 4 2 1 3');
  });
});

describe('cyr-table with only the rows in view', () => {
  @Component({
    imports: [CyrTableComponent],
    template: `<cyr-table [columns]="columns" [rows]="rows()" [virtualRowHeight]="40" scrollHeight="400px" [(search)]="search" />`,
  })
  class HostComponent {
    readonly columns: CyrTableColumn<Row>[] = [{ key: 'name', header: 'Name' }];
    readonly rows = signal<Row[]>(Array.from({ length: 2000 }, (_, id) => ({ id, name: id % 100 === 0 ? `match ${id}` : `row ${id}` })));
    readonly search = signal('');
  }

  it('keeps showing rows when a search leaves fewer than the ones scrolled', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const scroller = root.querySelector('.overflow-auto') as HTMLElement;
    scroller.scrollTop = 79_000;
    scroller.dispatchEvent(new Event('scroll'));
    await settle(fixture);
    expect(root.querySelector('tbody')?.textContent).toContain('row 1980');

    fixture.componentInstance.search.set('match');
    await settle(fixture);
    const rows = [...root.querySelectorAll('tr[data-row-index]')].map((row) => row.textContent?.trim());
    expect(rows).toContain('match 1900');
    expect(rows.length).toBeGreaterThan(10);
    const spacer = root.querySelector('tbody tr[aria-hidden] td') as HTMLElement | null;
    expect(Number.parseFloat(spacer?.style.height ?? '0')).toBeLessThan(20 * 40);
  });
});

describe('cyr-table editing', () => {
  @Component({
    imports: [CyrTableComponent],
    template: `
      <cyr-table [columns]="columns" [rows]="rows()" [editMode]="mode()" (cellEdit)="cells.push($event)" (rowEdit)="edits.push($event)" />
    `,
  })
  class HostComponent {
    readonly columns: CyrTableColumn<Row>[] = [
      { key: 'id', header: 'Id' },
      { key: 'name', header: 'Name', editor: 'text' },
      { key: 'qty', header: 'Quantity', editor: 'number' },
      {
        key: 'state',
        header: 'State',
        editor: 'select',
        editorOptions: [
          { label: 'Open', value: 'open' },
          { label: 'Closed', value: 'closed' },
        ],
      },
    ];
    readonly rows = signal<Row[]>([
      { id: 1, name: null, qty: undefined, state: null },
      { id: 2, name: 'Ana', qty: '5', state: 'archived' },
    ]);
    readonly mode = signal<CyrTableEditMode>('cell');
    readonly cells: CyrTableCellEditEvent<Row>[] = [];
    readonly edits: CyrTableRowEditEvent<Row>[] = [];
  }

  async function setup(mode: CyrTableEditMode) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.mode.set(mode);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const cell = (row: number, column: number) => root.querySelectorAll('tbody tr')[row].querySelectorAll('td')[column];
    const editor = () => root.querySelector('[data-cell-editor]') as HTMLInputElement | HTMLSelectElement;
    const type = async (field: HTMLInputElement | HTMLSelectElement, value: string) => {
      field.value = value;
      field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
      await settle(fixture);
    };
    return { fixture, host: fixture.componentInstance, root, cell, editor, type };
  }

  it('does not emit a change when a cell is opened and accepted as it was', async () => {
    const { fixture, host, cell, editor } = await setup('cell');
    for (const row of [0, 1]) {
      for (const column of [1, 2, 3]) {
        cell(row, column).click();
        await settle(fixture);
        press(editor(), 'Enter');
        await settle(fixture);
      }
    }
    expect(host.cells).toEqual([]);
  });

  it('does not emit a change when what was typed is erased', async () => {
    const { fixture, host, cell, editor, type } = await setup('cell');
    cell(0, 1).click();
    await settle(fixture);
    await type(editor(), 'x');
    await type(editor(), '');
    press(editor(), 'Enter');
    await settle(fixture);
    expect(host.cells).toEqual([]);
  });

  it('emits the new value of a cell, with the type of its column', async () => {
    const { fixture, host, cell, editor, type } = await setup('cell');
    cell(0, 2).click();
    await settle(fixture);
    await type(editor(), '7');
    press(editor(), 'Enter');
    await settle(fixture);
    expect(host.cells.map(({ key, value, previous }) => ({ key, value, previous }))).toEqual([{ key: 'qty', value: 7, previous: undefined }]);
  });

  it('leaves half a number as it is being typed, without taking it for an empty value', async () => {
    const { fixture, host, cell, editor, type } = await setup('cell');
    cell(1, 2).click();
    await settle(fixture);
    // What a browser reports for "-" in a number field.
    Object.defineProperty(editor(), 'validity', { value: { badInput: true } });
    await type(editor(), '');
    press(editor(), 'Enter');
    await settle(fixture);
    expect(host.cells).toEqual([]);
  });

  it('shows the value of the cell in a select that does not list it, so its first choice can be chosen', async () => {
    const { fixture, host, cell, editor, type } = await setup('cell');
    cell(1, 3).click();
    await settle(fixture);
    expect((editor() as HTMLSelectElement).value).toBe('archived');
    press(editor(), 'Escape');
    await settle(fixture);
    cell(0, 3).click();
    await settle(fixture);
    expect((editor() as HTMLSelectElement).value).toBe('');
    await type(editor(), 'open');
    press(editor(), 'Enter');
    await settle(fixture);
    expect(host.cells.map(({ value, previous }) => ({ value, previous }))).toEqual([{ value: 'open', previous: null }]);
  });

  it('emits only the values of the row that changed', async () => {
    const { fixture, host, root, type } = await setup('row');
    const action = () => root.querySelector('[data-row-action="1"]') as HTMLButtonElement;
    action().click();
    await settle(fixture);
    action().click();
    await settle(fixture);
    expect(host.edits).toEqual([]);

    action().click();
    await settle(fixture);
    await type(root.querySelector('tbody input') as HTMLInputElement, 'Luz');
    action().click();
    await settle(fixture);
    expect(host.edits.map((edit) => edit.changes)).toEqual([{ name: 'Luz' }]);
  });
});

describe('cyr-table with another table in an expanded row', () => {
  @Component({
    imports: [CyrTableComponent, CyrTableExpansionDirective],
    template: `
      <cyr-table #outer [columns]="columns" [rows]="rows" selectionMode="multiple" [(expandedKeys)]="expanded">
        <ng-template cyrTableExpansion>
          <cyr-table [columns]="inner" [rows]="rows" selectionMode="multiple" />
        </ng-template>
      </cyr-table>
    `,
  })
  class HostComponent {
    readonly outer = viewChild.required<CyrTableComponent<Row>>('outer');
    readonly columns: CyrTableColumn<Row>[] = [
      { key: 'id', header: 'Id', fixed: 'start', width: '80px' },
      { key: 'name', header: 'Name' },
    ];
    readonly inner: CyrTableColumn<Row>[] = [{ key: 'id', header: 'Id' }];
    readonly rows: Row[] = [1, 2, 3].map((id) => ({ id, name: `n${id}` }));
    readonly expanded = signal<readonly unknown[]>([]);
  }

  afterEach(() => vi.restoreAllMocks());

  it('keeps its fixed columns and the keyboard in its own rows', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 50, 20));
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const table = root.querySelector('table') as HTMLTableElement;
    const offsets = () => [...(table.tHead as HTMLTableSectionElement).rows[0].cells].map((cell) => cell.style.insetInlineStart);
    const before = offsets();

    fixture.componentInstance.expanded.set([1]);
    // Another set of columns makes the table measure again.
    fixture.componentInstance.outer().hiddenColumns.set(['name']);
    await settle(fixture);
    expect(root.querySelectorAll('table').length).toBe(2);
    expect(offsets().slice(0, 3)).toEqual(before.slice(0, 3));

    fixture.componentInstance.outer().focusRow(0);
    press(document.activeElement as Element, 'ArrowDown');
    expect(document.activeElement?.closest('table')).toBe(table);
    expect(document.activeElement?.getAttribute('data-row-index')).toBe('1');
  });
});

describe('cyr-table with collapsed groups', () => {
  @Component({
    imports: [CyrTableComponent],
    template: `
      <cyr-table
        [columns]="columns"
        [rows]="rows"
        groupBy="group"
        collapsibleGroups
        selectionMode="multiple"
        [(collapsedGroups)]="collapsed"
        [(selection)]="selection"
      />
    `,
  })
  class HostComponent {
    readonly columns: CyrTableColumn<Row>[] = [{ key: 'id', header: 'Id' }];
    readonly rows: Row[] = ['A', 'A', 'B', 'B', 'C'].map((group, id) => ({ id, group }));
    readonly collapsed = signal<readonly unknown[]>([]);
    readonly selection = signal<readonly Row[]>([]);
  }

  async function setup(collapsed: string[]) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.collapsed.set(collapsed);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const row = (index: number) => root.querySelector(`tr[data-row-index="${index}"]`) as HTMLElement;
    const stops = () => [...root.querySelectorAll('tbody tr[tabindex="0"]')].map((item) => item.getAttribute('data-row-index'));
    const focused = () => document.activeElement?.getAttribute('data-row-index');
    return { fixture, host: fixture.componentInstance, row, stops, focused };
  }

  it('the arrows go over a collapsed group, in both directions', async () => {
    const { fixture, host, row, focused } = await setup(['B']);
    row(1).focus();
    press(row(1), 'ArrowDown');
    expect(focused()).toBe('4');
    await settle(fixture);
    press(row(4), ' ');
    expect(host.selection().map((item) => item['id'])).toEqual([4]);
    press(row(4), 'ArrowUp');
    expect(focused()).toBe('1');
  });

  it('a row can always be reached with Tab while one is shown', async () => {
    const { fixture, host, row, stops, focused } = await setup(['A']);
    expect(stops()).toEqual(['2']);
    row(3).focus();
    press(row(3), 'Home');
    expect(focused()).toBe('2');
    press(row(2), 'End');
    expect(focused()).toBe('4');
    host.collapsed.set(['A', 'C']);
    await settle(fixture);
    expect(stops()).toEqual(['3']);
  });
});

describe('cyr-table with controls in its rows', () => {
  @Component({
    imports: [CyrTableComponent, CyrTableCellDirective],
    template: `
      <cyr-table selectionMode="multiple" [columns]="columns" [rows]="rows" [(selection)]="selection" [(filters)]="filters" (rowClick)="clicked.push($event['id'])">
        <ng-template cyrTableCell="name" let-row="row">
          <span class="text">{{ $any(row).name }}</span>
          <button class="menu" type="button"><span class="icon">…</span></button>
          <label class="check"><input type="checkbox" /></label>
          <dialog class="panel"><p class="in-panel">Details</p></dialog>
        </ng-template>
      </cyr-table>
    `,
  })
  class HostComponent {
    readonly columns: CyrTableColumn<Row>[] = [
      { key: 'id', header: 'Id', filter: 'number' },
      { key: 'name', header: 'Name' },
    ];
    readonly rows: Row[] = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Bea' }];
    readonly selection = signal<Row[]>([]);
    readonly filters = signal<CyrTableFilters>({});
    readonly clicked: unknown[] = [];
  }

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, root };
  }

  it('a press on a button, a field or a dialog of the row is not a click on the row', async () => {
    const { fixture, host, root } = await setup();
    for (const selector of ['.menu', '.icon', '.check', '.in-panel']) {
      root.querySelector<HTMLElement>(selector)!.click();
      await settle(fixture);
    }
    expect(host.selection()).toEqual([]);
    expect(host.clicked).toEqual([]);
    root.querySelector<HTMLElement>('.text')!.click();
    await settle(fixture);
    expect(host.selection()).toEqual([host.rows[0]]);
    expect(host.clicked).toEqual([1]);
  });

  it('keeps a number filter while a decimal is half typed', async () => {
    const { fixture, host, root } = await setup();
    const field = root.querySelector<HTMLInputElement>('thead input[type=number]')!;
    const type = async (value: string, badInput: boolean) => {
      Object.defineProperty(field, 'validity', { configurable: true, value: { badInput } });
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await settle(fixture);
    };
    await type('1', false);
    expect(host.filters()['id']?.value).toBe('1');
    // "1." reads as empty in some browsers.
    await type('', true);
    expect(host.filters()['id']?.value).toBe('1');
    await type('1.5', false);
    expect(host.filters()['id']?.value).toBe('1.5');
    await type('', true);
    field.dispatchEvent(new Event('blur'));
    expect(field.value).toBe('1.5');
    await type('', false);
    expect(host.filters()).toEqual({});
  });
});

describe('cyr-table saved state', () => {
  @Component({
    imports: [CyrTableComponent],
    template: `<cyr-table [columns]="columns" [rows]="rows" stateKey="table-spec" />`,
  })
  class HostComponent {
    readonly table = viewChild.required<CyrTableComponent<Row>>(CyrTableComponent);
    readonly columns: CyrTableColumn<Row>[] = [
      { key: 'id', header: 'Id', sortable: true },
      { key: 'name', header: 'Name' },
    ];
    readonly rows: Row[] = [1, 2, 3].map((id) => ({ id, name: `n${id}` }));
  }

  afterEach(() => localStorage.removeItem('table-spec'));

  async function open(state: unknown) {
    localStorage.setItem('table-spec', typeof state === 'string' ? state : JSON.stringify(state));
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    return { rows: root.querySelectorAll('tbody tr[data-row-index]').length, table: fixture.componentInstance.table() };
  }

  it.each([
    ['text that is not JSON', '{"filters":'],
    ['a list', []],
    ['null', null],
    ['a filter without its shape', { filters: { name: 'n1' } }],
    ['filters with an empty object, a list or a wrong value', { filters: { name: {}, id: [], other: { value: { a: 1 } } } }],
    ['a filter with a match that does not exist', { filters: { name: { value: 'zz', match: 'near' } } }],
    ['a filter of a column that no longer exists', { filters: { gone: { value: 'x' } } }],
    ['filters that are not an object', { filters: 5 }],
    ['every other part with a wrong type', {
      sort: 'id', sorts: [null, 3, { key: 'id' }], search: null, page: 'x', pageSize: -3, hiddenColumns: 'id',
      columnWidths: { id: 5 }, columnOrder: [1, null], collapsedGroups: 7,
    }],
  ])('shows every row with %s in the storage', async (_name, state) => {
    expect((await open(state)).rows).toBe(3);
  });

  it('restores the parts that are right next to the broken ones', async () => {
    const { rows, table } = await open({
      search: 4,
      filters: { name: { value: 'n2', match: 'equals' }, id: 'x' },
      sort: { key: 'id', direction: 'desc' },
      columnOrder: ['name', 'id'],
    });
    expect(rows).toBe(1);
    expect(table.filters()).toEqual({ name: { value: 'n2', match: 'equals' } });
    expect(table.sort()).toEqual({ key: 'id', direction: 'desc' });
    expect(table.columnOrder()).toEqual(['name', 'id']);
    expect(table.search()).toBe('');
  });
});
