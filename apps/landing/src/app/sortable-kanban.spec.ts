import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  CyrKanbanComponent,
  CyrSortableListComponent,
  type CyrKanbanColumn,
  type CyrKanbanMoveEvent,
  type CyrSortableMoveEvent,
  type CyrSortableOrientation,
} from '@cyrvane/ui';

interface Item {
  id: string;
}

const items = (ids: string): Item[] => [...ids].map((id) => ({ id }));
const ids = (list: readonly Item[]): string => list.map((item) => item.id).join('');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

/** Presses a key where the focus is. The app draws the change on its own, later, as in a browser. */
const press = async (fixture: ComponentFixture<unknown>, key: string) => {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await fixture.whenStable();
};

const pointer = async (fixture: ComponentFixture<unknown>, target: EventTarget, type: string, x: number, y: number, init: PointerEventInit = {}) => {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: x, clientY: y, ...init }));
  await settle(fixture);
};

describe('cyr-sortable-list', () => {
  @Component({
    imports: [CyrSortableListComponent],
    template: `
      @if (shown()) {
        <cyr-sortable-list
          [style.direction]="direction()"
          [(items)]="items"
          [orientation]="orientation()"
          [trackBy]="id"
          [itemLabel]="id"
          (moved)="moves.push($event)"
        >
          <ng-template #item let-item>{{ item.id }}</ng-template>
        </cyr-sortable-list>
      }
    `,
  })
  class HostComponent {
    readonly shown = signal(true);
    readonly direction = signal('ltr');
    readonly orientation = signal<CyrSortableOrientation>('vertical');
    readonly items = signal<readonly Item[]>(items('ABCDEF'));
    readonly moves: CyrSortableMoveEvent<Item>[] = [];
    readonly id = (item: Item) => item.id;
  }

  /** The items fill lines of `columns`, each one of 100 x 40, from the start side of the direction. */
  async function setup({ columns = 1, direction = 'ltr' } = {}) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const index = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0;
      const column = index % columns;
      return new DOMRect((direction === 'rtl' ? columns - 1 - column : column) * 100, Math.floor(index / columns) * 40, 100, 40);
    });
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    host.direction.set(direction);
    host.orientation.set(columns > 1 ? 'horizontal' : 'vertical');
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const row = (id: string) => [...root.querySelectorAll('li')].find((item) => item.textContent?.trim() === id) as HTMLElement;
    const shown = () => [...root.querySelectorAll('li')].map((item) => item.textContent?.trim()).join('');
    const live = () => root.querySelector('[aria-live]')?.textContent;
    const focused = () => document.activeElement?.textContent?.trim();
    /** Takes an item from its middle and moves the pointer to a point. */
    const drag = async (id: string, x: number, y: number) => {
      const rect = row(id).getBoundingClientRect();
      await pointer(fixture, row(id), 'pointerdown', rect.x + 50, rect.y + 20);
      await pointer(fixture, window, 'pointermove', x, y);
    };
    return { fixture, host, root, row, shown, live, focused, drag };
  }

  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['A', ['ArrowDown', 'ArrowDown'], 'BCADEF', 2],
    ['C', ['ArrowUp', 'ArrowUp'], 'CABDEF', 0],
    ['C', ['ArrowDown', 'ArrowUp', 'ArrowDown'], 'ABDCEF', 3],
    ['F', ['Home'], 'FABCDE', 0],
    ['A', ['End'], 'BCDEFA', 5],
  ])('moves %s with %j, step by step, and keeps the focus on it', async (id, keys, expected, to) => {
    const { fixture, host, row, focused, live } = await setup();
    row(id).focus();
    await press(fixture, ' ');
    for (const key of keys) {
      await press(fixture, key);
      expect(focused()).toBe(id);
      expect(row(id).hasAttribute('data-dragging')).toBe(true);
    }
    expect(host.moves).toEqual([]);
    expect(live()).toBe(`Posición ${to + 1} de 6.`);
    await press(fixture, ' ');
    expect(ids(host.items())).toBe(expected);
    expect(host.moves.map(({ item, to: place }) => [item.id, place])).toEqual([[id, to]]);
    expect(focused()).toBe(id);
    expect(live()).toBe(`${id} soltado en la posición ${to + 1} de 6.`);
  });

  it('Escape and leaving the list cancel the move', async () => {
    const { fixture, host, row, shown, focused } = await setup();
    row('B').focus();
    await press(fixture, ' ');
    await press(fixture, 'ArrowDown');
    expect(shown()).toBe('ACBDEF');
    await press(fixture, 'Escape');
    expect(shown()).toBe('ABCDEF');
    expect(focused()).toBe('B');

    await press(fixture, ' ');
    await press(fixture, 'ArrowDown');
    row('B').blur();
    await settle(fixture);
    expect(shown()).toBe('ABCDEF');
    expect(host.moves).toEqual([]);
  });

  it('the side arrows follow the direction of the text', async () => {
    const { fixture, host, row } = await setup({ columns: 6, direction: 'rtl' });
    row('A').focus();
    await press(fixture, ' ');
    await press(fixture, 'ArrowLeft');
    await press(fixture, ' ');
    expect(ids(host.items())).toBe('BACDEF');
  });

  it.each(['ltr', 'rtl'])('a drag in a list of several lines looks at the line first (%s)', async (direction) => {
    const { fixture, host, drag } = await setup({ columns: 3, direction });
    const x = (value: number) => (direction === 'rtl' ? 300 - value : value);
    // In its place.
    await drag('D', x(56), 60);
    await pointer(fixture, window, 'pointerup', x(56), 60);
    expect(ids(host.items())).toBe('ABCDEF');
    // To the end of the second line.
    await drag('A', x(280), 60);
    await pointer(fixture, window, 'pointerup', x(280), 60);
    expect(ids(host.items())).toBe('BCDEFA');
    // To the middle of the first one.
    await drag('A', x(120), 20);
    await pointer(fixture, window, 'pointerup', x(120), 20);
    expect(ids(host.items())).toBe('BACDEF');
  });

  it('drops the item that was taken when the list changes during the drag', async () => {
    const { fixture, host, drag, shown } = await setup();
    await drag('B', 50, 130);
    expect(shown()).toBe('ACBDEF');
    host.items.update((list) => [{ id: 'N' }, ...list.map((item) => ({ ...item }))]);
    await settle(fixture);
    await pointer(fixture, window, 'pointermove', 50, 210);
    await pointer(fixture, window, 'pointerup', 50, 210);
    expect(ids(host.items())).toBe('NACDBEF');
    expect(host.moves).toEqual([{ item: { id: 'B' }, from: 2, to: 4 }]);
  });

  it('moves nothing when the item that was taken leaves the list', async () => {
    const { fixture, host, drag, root } = await setup();
    await drag('B', 50, 130);
    host.items.update((list) => list.filter((item) => item.id !== 'B'));
    await settle(fixture);
    await pointer(fixture, window, 'pointermove', 50, 170);
    await pointer(fixture, window, 'pointerup', 50, 170);
    expect(ids(host.items())).toBe('ACDEF');
    expect(host.moves).toEqual([]);
    expect(root.querySelector('[data-dragging]')).toBeNull();
  });

  it('a list that changes does not take the focus from the item moved with the keyboard', async () => {
    const { fixture, host, row, focused } = await setup();
    row('B').focus();
    await press(fixture, ' ');
    await press(fixture, 'ArrowDown');
    host.items.update((list) => [{ id: 'N' }, ...list]);
    await settle(fixture);
    expect(focused()).toBe('B');
    await press(fixture, 'End');
    await press(fixture, ' ');
    expect(ids(host.items())).toBe('NACDEFB');
  });

  it('stops following the pointer when it is destroyed', async () => {
    const { fixture, host, drag } = await setup();
    await drag('B', 50, 130);
    host.shown.set(false);
    await settle(fixture);
    await pointer(fixture, window, 'pointerup', 50, 130);
    expect(host.moves).toEqual([]);
    expect(ids(host.items())).toBe('ABCDEF');
  });
});

describe('cyr-kanban', () => {
  @Component({
    imports: [CyrKanbanComponent],
    template: `
      @if (shown()) {
        <cyr-kanban [(columns)]="columns" [trackBy]="id" [itemLabel]="id" (moved)="moves.push($event)" />
      }
    `,
  })
  class HostComponent {
    readonly shown = signal(true);
    readonly columns = signal<readonly CyrKanbanColumn<Item>[]>([
      { id: 'todo', title: 'To do', items: items('ABC') },
      { id: 'done', title: 'Done', items: items('X') },
    ]);
    readonly moves: CyrKanbanMoveEvent<Item>[] = [];
    readonly id = (item: Item) => item.id;
  }

  async function setup() {
    // Columns of 300 side by side, with a card every 50.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const section = this.closest<HTMLElement>('section');
      const left = Number(section?.dataset['kanbanColumn'] ?? 0) * 300;
      if (this === section) {
        return new DOMRect(left, 0, 280, 400);
      }
      const index = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0;
      return new DOMRect(left, index * 50, 280, 40);
    });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    const card = (id: string) => [...root.querySelectorAll<HTMLElement>('li[data-kanban-item]')].find((item) => item.textContent?.trim() === id) as HTMLElement;
    const board = () => host.columns().map((column) => `${column.id}:${ids(column.items)}`).join(' ');
    const ghosts = () => [...document.body.children].filter((element) => element.tagName === 'LI').length;
    const change = async (update: (columns: readonly CyrKanbanColumn<Item>[]) => readonly CyrKanbanColumn<Item>[]) => {
      host.columns.update(update);
      await settle(fixture);
    };
    const drag = async (id: string, x: number, y: number) => {
      const rect = card(id).getBoundingClientRect();
      await pointer(fixture, card(id), 'pointerdown', rect.x + 50, rect.y + 20);
      await pointer(fixture, window, 'pointermove', x, y);
    };
    return { fixture, host, root, card, board, ghosts, change, drag };
  }

  beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined })));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('drops the card that was taken when the columns change during the drag', async () => {
    const { fixture, host, board, ghosts, change, drag } = await setup();
    await drag('A', 350, 10);
    expect(ghosts()).toBe(1);
    await change((columns) => columns.map((column) => (column.id === 'todo' ? { ...column, items: [{ id: 'N' }, ...column.items] } : column)));
    await pointer(fixture, window, 'pointerup', 350, 10);
    expect(host.moves).toEqual([{ item: { id: 'A' }, from: { column: 'todo', index: 1 }, to: { column: 'done', index: 0 } }]);
    expect(board()).toBe('todo:NBC done:AX');
    expect(ghosts()).toBe(0);
  });

  it('drops in the column it was over when another one is added before it', async () => {
    const { fixture, board, change, drag } = await setup();
    await drag('A', 350, 10);
    await change((columns) => [{ id: 'new', title: 'New', items: [] }, ...columns]);
    await pointer(fixture, window, 'pointerup', 350, 10);
    expect(board()).toBe('new: todo:BC done:AX');
  });

  it('moves nothing when the card or the column it was over is gone', async () => {
    const { fixture, host, board, ghosts, change, drag } = await setup();
    await drag('A', 350, 10);
    await change((columns) => columns.map((column) => ({ ...column, items: column.items.filter((item) => item.id !== 'A') })));
    expect(ghosts()).toBe(0);
    await pointer(fixture, window, 'pointermove', 350, 60);
    await pointer(fixture, window, 'pointerup', 350, 60);
    expect(board()).toBe('todo:BC done:X');

    await drag('B', 350, 10);
    await change((columns) => columns.filter((column) => column.id !== 'done'));
    await pointer(fixture, window, 'pointerup', 350, 10);
    expect(board()).toBe('todo:BC');
    expect(host.moves).toEqual([]);
  });

  it('leaves nothing behind when it is destroyed during a drag', async () => {
    const { fixture, host, ghosts, drag } = await setup();
    await drag('A', 350, 10);
    expect(document.body.style.cursor).toBe('grabbing');
    host.shown.set(false);
    await settle(fixture);
    expect(ghosts()).toBe(0);
    expect(document.body.style.cursor).toBe('');
    await pointer(fixture, window, 'pointerup', 350, 10);
    expect(host.moves).toEqual([]);
  });

  it('moves cards with the keyboard, also when the columns change meanwhile', async () => {
    const { fixture, card, board, change } = await setup();
    card('B').focus();
    await press(fixture, ' ');
    await press(fixture, 'ArrowRight');
    await change((columns) => columns.map((column) => ({ ...column, items: [{ id: `${column.id}-new` }, ...column.items] })));
    expect(document.activeElement).toBe(card('B'));
    await press(fixture, 'End');
    await press(fixture, ' ');
    expect(board()).toBe('todo:todo-newAC done:done-newXB');
    expect(document.activeElement).toBe(card('B'));
  });
});
