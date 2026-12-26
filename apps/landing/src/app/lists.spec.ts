import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  CyrOrderListComponent,
  CyrOrganizationChartComponent,
  CyrOrganizationChartNodeDirective,
  CyrTreeComponent,
  CyrVirtualScrollerComponent,
  type CyrOrganizationChartNode,
  type CyrTreeNode,
  type CyrVirtualRange,
} from '@cyrvane/ui';

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

/** Sends a key to an element and says whether it was taken from the browser. */
const press = (element: Element | null, key: string, init: KeyboardEventInit = {}): boolean => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  element?.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('cyr-order-list', () => {
  interface Item {
    label: string;
  }

  @Component({
    imports: [CyrOrderListComponent],
    template: `<cyr-order-list [(value)]="value" [(selection)]="selection" dataKey="label" filter dragDrop />`,
  })
  class HostComponent {
    readonly value = signal<readonly Item[]>(['ab', 'cc', 'dd', 'ax', 'ee', 'ff'].map((label) => ({ label })));
    readonly selection = signal<readonly Item[]>([]);
  }

  beforeAll(() => {
    // jsdom has no scrollIntoView.
    Element.prototype.scrollIntoView ??= () => undefined;
  });

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    const option = (label: string) => [...root.querySelectorAll('[role="option"]')].find((item) => item.textContent?.trim() === label) as HTMLElement;
    const click = async (label: string, init: MouseEventInit = {}) => {
      option(label).dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
      await settle(fixture);
    };
    const search = async (text: string) => {
      const field = root.querySelector('input') as HTMLInputElement;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await settle(fixture);
    };
    const selected = () => host.selection().map((item) => item.label);
    return { fixture, host, root, option, click, search, selected };
  }

  it('Shift and a click select only the items that are shown', async () => {
    const { click, search, selected } = await setup();
    await search('a');
    await click('ab');
    await click('ax', { shiftKey: true });
    expect(selected()).toEqual(['ab', 'ax']);
  });

  it('Shift and a click select from the item clicked before, wherever it is now', async () => {
    const { fixture, host, root, click, selected } = await setup();
    await click('ab');
    for (let i = 0; i < 3; i++) {
      press(root.querySelector('[role="listbox"]'), 'ArrowDown', { altKey: true });
      await settle(fixture);
    }
    expect(host.value().map((item) => item.label)).toEqual(['cc', 'dd', 'ax', 'ab', 'ee', 'ff']);
    await click('ee', { shiftKey: true });
    expect(selected()).toEqual(['ab', 'ee']);

    host.value.update((list) => list.filter((item) => item.label !== 'ab'));
    await settle(fixture);
    await click('ff', { shiftKey: true });
    expect(selected()).toEqual(['ff']);
  });

  it('drops the item that was taken when the list changes during the drag', async () => {
    const { fixture, host, option } = await setup();
    option('cc').dispatchEvent(new Event('dragstart', { bubbles: true }));
    host.value.update((list) => [{ label: 'new' }, ...list.map((item) => ({ ...item }))]);
    await settle(fixture);
    option('ax').dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
    expect(host.value().map((item) => item.label)).toEqual(['new', 'ab', 'dd', 'ax', 'cc', 'ee', 'ff']);
  });

  it('looks up the selection without going through it for every item', async () => {
    const { fixture, host, root } = await setup();
    let reads = 0;
    const many = Array.from({ length: 300 }, (_, index) => ({
      get label() {
        reads++;
        return `item ${index}`;
      },
    }));
    host.value.set(many);
    host.selection.set(many);
    await settle(fixture);
    expect(root.querySelectorAll('[aria-selected="true"]').length).toBe(300);
    reads = 0;
    press(root.querySelector('[role="listbox"]'), 'ArrowDown');
    await settle(fixture);
    // A few reads for each item; going through the selection for each one takes tens of thousands.
    expect(reads).toBeLessThan(300 * 30);
  });
});

describe('cyr-virtual-scroller', () => {
  interface Item {
    id: string;
  }
  const page = (query: string, count: number): Item[] => Array.from({ length: count }, (_, index) => ({ id: `${query}-${index}` }));

  @Component({
    imports: [CyrVirtualScrollerComponent],
    template: `
      <cyr-virtual-scroller [items]="items()" [itemSize]="40" (rangeChange)="ranges.push($event)" (endReached)="ends.push(items()[0].id)">
        <ng-template #item let-item>{{ item.id }}</ng-template>
      </cyr-virtual-scroller>
    `,
  })
  class HostComponent {
    readonly items = signal<readonly Item[]>(page('a', 20));
    readonly ranges: CyrVirtualRange[] = [];
    readonly ends: string[] = [];
  }

  async function setup(count = 20) {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(320);
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    host.items.set(page('a', count));
    await settle(fixture);
    const viewport = (fixture.nativeElement as HTMLElement).querySelector('cyr-virtual-scroller > div') as HTMLElement;
    const scroll = async (top: number) => {
      viewport.scrollTop = top;
      viewport.dispatchEvent(new Event('scroll'));
      await settle(fixture);
    };
    const set = async (items: Item[]) => {
      host.items.set(items);
      await settle(fixture);
    };
    return { host, scroll, set };
  }

  afterEach(() => vi.restoreAllMocks());

  it('rangeChange is emitted only when the range is another one', async () => {
    const { host, scroll } = await setup(1000);
    await scroll(1000);
    const count = host.ranges.length;
    for (let i = 1; i <= 10; i++) {
      await scroll(1000 + i);
    }
    expect(host.ranges.length).toBe(count);
    await scroll(1100);
    expect(host.ranges.length).toBe(count + 1);
  });

  it('endReached is emitted again for another list of the same length', async () => {
    const { host, scroll, set } = await setup();
    await scroll(480);
    expect(host.ends).toEqual(['a-0']);
    await set(page('b', 20));
    await scroll(0);
    await scroll(480);
    expect(host.ends).toEqual(['a-0', 'b-0']);
    await scroll(0);
    await scroll(480);
    expect(host.ends.length).toBe(2);
  });

  it('endReached is emitted once per end when the list grows or brings copies of the same items', async () => {
    const { host, scroll, set } = await setup();
    await scroll(480);
    await set(page('a', 20));
    expect(host.ends.length).toBe(1);
    await set(page('a', 40));
    expect(host.ends.length).toBe(1);
    await scroll(1280);
    expect(host.ends.length).toBe(2);
  });

  it('endReached is emitted for lists that fit in the viewport', async () => {
    const { host, set } = await setup(3);
    expect(host.ends).toEqual(['a-0']);
    await set(page('b', 3));
    expect(host.ends).toEqual(['a-0', 'b-0']);
  });

  it('the range stays inside a list that got shorter than the scroll position', async () => {
    const { host, scroll, set } = await setup(1000);
    await scroll(30_000);
    await set(page('a', 100));
    expect(host.ranges.at(-1)).toEqual({ start: 88, end: 100 });
  });
});

describe('cyr-tree', () => {
  @Component({
    imports: [CyrTreeComponent],
    template: `
      <cyr-tree [(nodes)]="nodes" dragDrop selectionMode="single" [(selection)]="selection">
        <ng-template #node let-node>
          <span>{{ node.label }}</span>
          <input />
        </ng-template>
      </cyr-tree>
    `,
  })
  class HostComponent {
    readonly nodes = signal<readonly CyrTreeNode[]>([
      { key: 'a', label: 'Alpha' },
      { key: 'l', label: 'Locked', disabled: true },
      { key: 'f', label: 'Foxtrot' },
    ]);
    readonly selection = signal<readonly string[]>([]);
  }

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const node = (key: string) => root.querySelector(`[data-key="${key}"]`) as HTMLElement;
    const order = () => fixture.componentInstance.nodes().map((item) => item.key).join('');
    return { fixture, host: fixture.componentInstance, node, order };
  }

  it('a disabled node cannot be moved with the keyboard', async () => {
    const { fixture, node, order } = await setup();
    node('l').focus();
    expect(press(node('l'), 'ArrowUp', { altKey: true })).toBe(true);
    expect(order()).toBe('alf');
    node('f').focus();
    press(node('f'), 'ArrowUp', { altKey: true });
    await settle(fixture);
    expect(order()).toBe('afl');
  });

  it('a field inside a node keeps its focus and its keys', async () => {
    const { host, node } = await setup();
    const field = node('a').querySelector('input') as HTMLInputElement;
    field.focus();
    field.click();
    expect(document.activeElement).toBe(field);
    expect(node('a').tabIndex).toBe(0);
    host.selection.set([]);
    for (const key of ['f', ' ', 'Enter', 'ArrowDown', 'Home', '*']) {
      expect(press(field, key)).toBe(false);
    }
    expect(document.activeElement).toBe(field);
    expect(host.selection()).toEqual([]);
  });

  it('a letter looks for a node, but not in a shortcut', async () => {
    const { node } = await setup();
    node('a').focus();
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
      expect(press(node('a'), 'f', { [modifier]: true })).toBe(false);
    }
    expect(document.activeElement).toBe(node('a'));
    expect(press(node('a'), 'f')).toBe(true);
    expect(document.activeElement).toBe(node('f'));
  });
});

describe('cyr-organization-chart', () => {
  @Component({
    imports: [CyrOrganizationChartComponent, CyrOrganizationChartNodeDirective],
    template: `
      <cyr-organization-chart [value]="value()" collapsible [(selection)]="selection" selectionMode="single">
        <ng-template cyrOrganizationChartNode let-node>{{ node.label }}<input /></ng-template>
      </cyr-organization-chart>
    `,
  })
  class HostComponent {
    readonly value = signal<CyrOrganizationChartNode>({
      key: 'ceo',
      label: 'CEO',
      children: [
        { key: 'cto', label: 'CTO', children: [{ key: 'dev', label: 'Dev' }] },
        { key: 'cfo', label: 'CFO' },
      ],
    });
    readonly selection = signal<readonly string[]>([]);
  }

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const node = (key: string) => root.querySelector(`[data-key="${key}"]`) as HTMLElement;
    return { fixture, host: fixture.componentInstance, root, node };
  }

  it('a field inside a node keeps its keys', async () => {
    const { host, node } = await setup();
    const field = node('cto').querySelector('input') as HTMLInputElement;
    field.focus();
    for (const key of [' ', 'Enter', 'ArrowLeft', 'Home']) {
      expect(press(field, key)).toBe(false);
    }
    expect(document.activeElement).toBe(field);
    expect(host.selection()).toEqual([]);
  });

  it('the keyboard goes on from a node collapsed with its button', async () => {
    const { fixture, root, node } = await setup();
    node('dev').focus();
    (node('cto').querySelector('button') as HTMLButtonElement).click();
    await settle(fixture);
    expect(node('dev')).toBeNull();
    expect([...root.querySelectorAll('[role="treeitem"][tabindex="0"]')]).toEqual([node('cto')]);
    expect(document.activeElement).toBe(node('cto'));
    press(node('cto'), 'ArrowDown');
    await settle(fixture);
    expect(document.activeElement).toBe(node('dev'));
  });
});
