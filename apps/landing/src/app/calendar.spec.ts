import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrCalendarComponent, type CyrCalendarEvent, type CyrCalendarEventChange, type CyrCalendarSlot, type CyrCalendarView } from '@cyrvane/ui';

/** A week that starts on Sunday, December 13, 2026. */
const WEEK = new Date(2026, 11, 16);
const COLUMN = 100;
/** 30 minutes are 40 pixels. */
const HOUR = 80;

@Component({
  imports: [CyrCalendarComponent],
  template: `
    <cyr-calendar
      editable
      [events]="events()"
      [startHour]="startHour()"
      [endHour]="endHour()"
      [slotMinutes]="slotMinutes()"
      [showWeekends]="weekends()"
      [(view)]="view"
      [(date)]="date"
      (slotSelect)="slots.push($event)"
      (eventChange)="changes.push($event)"
      (eventClick)="clicks.push($event.id)"
    />
  `,
})
class Host {
  readonly events = signal<CyrCalendarEvent[]>([]);
  readonly startHour = signal(8);
  readonly endHour = signal(20);
  readonly slotMinutes = signal(30);
  readonly weekends = signal(true);
  readonly view = signal<CyrCalendarView>('week');
  readonly date = signal(WEEK);
  readonly slots: CyrCalendarSlot[] = [];
  readonly changes: CyrCalendarEventChange[] = [];
  readonly clicks: (string | number)[] = [];
}

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
const event = (id: string, start: Date, end: Date): CyrCalendarEvent => ({ id, title: id, start, end });

async function setup(changes: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  changes(host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const columns = () => Array.from(root.querySelectorAll<HTMLElement>('[role="group"]'));
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  /** Sends a pointer event at a day of the week (0 is Sunday) and an hour. There is no layout here: the box of the grid is given. */
  const pointer = (type: string, target: Element, column: number, hour: number, init: PointerEventInit = {}) => {
    const grid = columns()[0].parentElement!;
    const height = (host.endHour() - host.startHour()) * HOUR;
    grid.getBoundingClientRect = () => new DOMRect(0, 0, COLUMN * columns().length, height);
    grid.setPointerCapture = () => undefined;
    grid.releasePointerCapture = () => undefined;
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: 'mouse',
        clientX: column * COLUMN + COLUMN / 2,
        clientY: (hour - host.startHour()) * HOUR,
        ...init,
      }),
    );
    fixture.detectChanges();
  };
  const drag = (target: Element, from: [number, number], to: [number, number]) => {
    pointer('pointerdown', target, ...from);
    pointer('pointermove', target, ...to);
    pointer('pointerup', target, ...to);
  };
  const key = (target: Element, name: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
    fixture.detectChanges();
  };
  const change = () => {
    const last = host.changes.at(-1)!;
    return [last.start, last.end];
  };
  /** Where each event is in every column: top and height in hours. */
  const layout = () =>
    columns().map((column) =>
      Array.from(column.querySelectorAll<HTMLElement>('[data-event]'), (item) => {
        const hours = (value: string) => Math.round((parseFloat(value) / HOUR) * 10) / 10;
        return `${item.dataset['event']} ${hours(item.style.top)}+${hours(item.style.height)}`;
      }),
    );
  return { fixture, host, root, columns, find, pointer, drag, key, change, layout };
}

beforeEach(() => {
  // jsdom has no layout to scroll.
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('cyr-calendar: moving events', () => {
  it('keeps the length of an event that ends at midnight', async () => {
    const { find, drag, change } = await setup((host) => {
      host.endHour.set(24);
      host.events.set([event('late', at(16, 22), at(17, 0))]);
    });
    drag(find('[data-event="late"]'), [3, 22.25], [3, 20.25]);
    expect(change()).toEqual([at(16, 20), at(16, 22)]);
  });

  it('keeps the length of an event that ends the next day', async () => {
    const { find, drag, change } = await setup((host) => host.events.set([event('night', at(14, 18), at(15, 9))]));
    drag(find('[data-event="night"]'), [1, 18.25], [6, 18.25]);
    expect(change()).toEqual([at(19, 18), at(20, 9)]);
  });

  it('moves and resizes it from its second day', async () => {
    const { columns, root, drag, change } = await setup((host) => host.events.set([event('night', at(14, 18), at(15, 9))]));
    const second = columns()[2].querySelector('[data-event="night"]')!;
    drag(second, [2, 8.25], [4, 8.25]);
    expect(change()).toEqual([at(16, 18), at(17, 9)]);
    const edges = root.querySelectorAll('[data-resize]');
    expect(edges.length).toBe(1);
    drag(edges[0], [2, 9], [2, 11]);
    expect(change()).toEqual([at(14, 18), at(15, 11)]);
  });

  it('only changes the day of an event that starts before the hours shown', async () => {
    const { find, drag, change } = await setup((host) => host.events.set([event('early', at(15, 7), at(15, 9))]));
    drag(find('[data-event="early"]'), [2, 8.25], [3, 8.25]);
    expect(change()).toEqual([at(16, 7), at(16, 9)]);
  });

  it('chooses the slot that was clicked when the slots do not divide the hour', async () => {
    const { host, columns, drag } = await setup((h) => h.slotMinutes.set(45));
    // 45 minutes are 40 pixels: the second slot goes from 40 to 80.
    drag(columns()[0], [0, 8.75], [0, 8.75]);
    expect([host.slots[0].start, host.slots[0].end]).toEqual([at(13, 8, 45), at(13, 9, 30)]);
  });
});

describe('cyr-calendar: events of several days', () => {
  const events = [
    event('trip', at(14, 10), at(16, 11)),
    event('early', at(17, 6), at(17, 7)),
    event('late', at(17, 21), at(17, 22)),
    event('dawn', at(18, 7), at(18, 9)),
    event('gala', at(19, 18), at(20, 0)),
  ];

  it('draws them on each day, cut to the hours shown, and leaves out the ones outside them', async () => {
    const { layout } = await setup((host) => host.events.set(events));
    expect(layout()).toEqual([[], ['trip 2+10'], ['trip 0+12'], ['trip 0+3'], [], ['dawn 0+1'], ['gala 10+2']]);
  });

  it('shows them on each day of the month, and not on the day that starts when they end', async () => {
    const { host, fixture, root } = await setup((h) => h.events.set(events));
    host.view.set('month');
    fixture.detectChanges();
    const days = Array.from(root.querySelectorAll('[role="gridcell"]'))
      .filter((cell) => /trip|gala/.test(cell.textContent))
      .map((cell) => cell.querySelector('[data-day]')!.textContent.trim());
    expect(days).toEqual(['14', '15', '16', '19']);
  });
});

describe('cyr-calendar: touch', () => {
  const touch = { pointerType: 'touch' };

  it('does not choose time while the finger scrolls', async () => {
    vi.useFakeTimers();
    const { host, columns, pointer, root } = await setup();
    const [column] = columns();
    expect(column.parentElement!.className).not.toContain('touch-none');
    pointer('pointerdown', column, 0, 12, touch);
    pointer('pointermove', column, 0, 11, touch);
    vi.advanceTimersByTime(1000);
    pointer('pointercancel', column, 0, 11, touch);
    column.click();
    expect(host.slots).toEqual([]);
    expect(root.querySelector('.border-primary')).toBeNull();
  });

  it('chooses a slot with a tap, and opens an event', async () => {
    const { host, columns, find, pointer } = await setup((h) => h.events.set([event('call', at(14, 10), at(14, 11))]));
    const [column] = columns();
    pointer('pointerdown', column, 0, 12.25, touch);
    pointer('pointerup', column, 0, 12.25, touch);
    // The browser only sends the click when the tap did not stop a scroll.
    expect(host.slots).toEqual([]);
    column.click();
    expect(host.slots.map((slot) => slot.start)).toEqual([at(13, 12)]);
    const call = find('[data-event="call"]');
    pointer('pointerdown', call, 1, 10.25, touch);
    pointer('pointerup', call, 1, 10.25, touch);
    call.click();
    expect(host.clicks).toEqual(['call']);
  });

  it('drags after a long press, and holds the scroll meanwhile', async () => {
    vi.useFakeTimers();
    const { host, columns, find, pointer, change } = await setup((h) => h.events.set([event('call', at(14, 10, 5), at(14, 11, 5))]));
    const [column] = columns();
    const scrolls = () => column.dispatchEvent(new Event('touchmove', { bubbles: true, cancelable: true }));
    pointer('pointerdown', column, 0, 12.25, touch);
    expect(scrolls()).toBe(true);
    vi.advanceTimersByTime(500);
    expect(scrolls()).toBe(false);
    pointer('pointermove', column, 0, 13.25, touch);
    pointer('pointerup', column, 0, 13.25, touch);
    expect(host.slots.map((slot) => [slot.start, slot.end])).toEqual([[at(13, 12), at(13, 13, 30)]]);

    const call = find('[data-event="call"]');
    pointer('pointerdown', call, 1, 10.5, touch);
    vi.advanceTimersByTime(500);
    pointer('pointerup', call, 1, 10.5, touch);
    expect(host.changes).toEqual([]);
    expect(host.clicks).toEqual([]);
    pointer('pointerdown', call, 1, 10.5, touch);
    vi.advanceTimersByTime(500);
    pointer('pointermove', call, 2, 12.5, touch);
    pointer('pointerup', call, 2, 12.5, touch);
    expect(change()).toEqual([at(15, 12), at(15, 13)]);
  });
});

describe('cyr-calendar: keyboard', () => {
  const stops = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('[data-day][tabindex="0"]'), (day) => day.dataset['day']);

  it('has always one day of the month that Tab reaches', async () => {
    const { host, fixture, root, find, key } = await setup((h) => h.view.set('month'));
    expect(stops(root).length).toBe(1);
    host.date.set(new Date(2031, 3, 20));
    fixture.detectChanges();
    expect(stops(root)).toEqual(['2031-3-20']);
    key(find('[data-day="2031-3-20"]'), 'ArrowRight');
    expect(stops(root)).toEqual(['2031-3-21']);
    // The 1st is a Sunday, which is not shown.
    host.weekends.set(false);
    host.date.set(new Date(2031, 5, 1));
    fixture.detectChanges();
    expect(stops(root)).toEqual(['2031-5-2']);
    key(find('[data-day="2031-5-6"]'), 'ArrowRight');
    expect(stops(root)).toEqual(['2031-5-9']);
  });

  it('keeps the chosen slot inside a view with fewer columns', async () => {
    const { host, fixture, root, key } = await setup();
    const cursor = () => root.querySelector<HTMLElement>('[role="button"][tabindex="0"]:not([data-event])')!;
    for (let step = 0; step < 4; step += 1) {
      key(cursor(), 'ArrowRight');
    }
    host.view.set('day');
    fixture.detectChanges();
    expect(cursor().style.getPropertyValue('inset-inline-start')).toContain('calc(0');
    key(cursor(), 'Enter');
    expect(host.slots.map((slot) => slot.start)).toEqual([at(16, 9)]);
  });

  it('moves an event by days with the same time on the clock', async () => {
    // Days on both sides of the clock changes of most time zones.
    for (const [year, month] of [[2026, 2], [2026, 9], [2026, 10], [2026, 3]]) {
      const { find, key, change, fixture } = await setup((host) => {
        host.date.set(new Date(year, month, 1));
        host.view.set('days');
        host.events.set([event('call', new Date(year, month, 1, 9), new Date(year, month, 1, 10))]);
      });
      for (let day = 1; day < 31; day += 1) {
        const from = new Date(year, month, day, 9);
        fixture.componentInstance.date.set(from);
        fixture.componentInstance.events.set([event('call', from, new Date(year, month, day, 10))]);
        fixture.detectChanges();
        key(find('[data-event="call"]'), 'ArrowRight', { altKey: true });
        expect(change()).toEqual([new Date(year, month, day + 1, 9), new Date(year, month, day + 1, 10)]);
      }
      fixture.destroy();
      document.body.replaceChildren();
    }
  });

  it('does not move an event out of the hours shown', async () => {
    const { host, find, key, change } = await setup((h) => h.events.set([event('first', at(16, 8), at(16, 9)), event('night', at(17, 18), at(18, 9))]));
    key(find('[data-event="first"]'), 'ArrowUp', { altKey: true });
    expect(host.changes).toEqual([]);
    key(find('[data-event="night"]'), 'ArrowUp', { altKey: true });
    expect(change()).toEqual([at(17, 17, 45), at(18, 8, 45)]);
  });
});
