import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrCalendarComponent, type CyrCalendarEvent, type CyrCalendarEventChange, type CyrCalendarSlot, type CyrCalendarView } from '@cyrvane/ui';

const COLUMN = 100;
/** 30 minutes are 40 pixels. */
const HOUR = 80;
const at = (day: number, hour = 0, minute = 0) => new Date(2026, 5, day, hour, minute);

/** The week from Sunday, June 7 to Saturday, June 13, 2026. */
@Component({
  imports: [CyrCalendarComponent],
  template: `
    <cyr-calendar
      editable
      [style.direction]="direction()"
      [events]="events()"
      [view]="view()"
      [(date)]="date"
      (slotSelect)="slots.push($event)"
      (eventChange)="changes.push($event)"
    />
  `,
})
class HostComponent {
  readonly direction = signal('rtl');
  readonly view = signal<CyrCalendarView>('week');
  readonly date = signal(at(10));
  readonly events = signal<CyrCalendarEvent[]>([
    { id: 'monday', title: 'Monday', start: at(8, 10), end: at(8, 11) },
    { id: 'later', title: 'Later', start: at(8, 10, 30), end: at(8, 12) },
    { id: 'days', title: 'Days', start: at(10, 15), end: at(12, 11) },
  ]);
  readonly slots: CyrCalendarSlot[] = [];
  readonly changes: CyrCalendarEventChange[] = [];
}

for (const direction of ['ltr', 'rtl'] as const) {
  describe(`calendar written ${direction}`, () => {
    /** Middle of a column of the week, counted from the side where the text starts. */
    const middle = (column: number) => (direction === 'rtl' ? 6 - column : column) * COLUMN + COLUMN / 2;
    const [forward, back] = direction === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];

    async function setup() {
      const fixture = TestBed.createComponent(HostComponent);
      const host = fixture.componentInstance;
      host.direction.set(direction);
      document.body.append(fixture.nativeElement);
      fixture.detectChanges();
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
      const grid = () => find('[role="group"]').parentElement!;
      const pointer = (type: string, target: Element, column: number, hour: number) => {
        // There is no layout here: the box of the grid is given.
        grid().getBoundingClientRect = () => new DOMRect(0, 0, COLUMN * 7, 12 * HOUR);
        grid().setPointerCapture = () => undefined;
        grid().releasePointerCapture = () => undefined;
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, isPrimary: true, clientX: middle(column), clientY: (hour - 8) * HOUR }));
        fixture.detectChanges();
      };
      const press = async (target: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
        target.focus();
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
        fixture.detectChanges();
        await fixture.whenStable();
      };
      /** Share of the grid, or of the column, before an element. */
      const place = (element: HTMLElement) => Number(/[\d.]+(?=%)/.exec(element.style.getPropertyValue('inset-inline-start'))?.[0]);
      return { fixture, host, root, find, grid, pointer, press, place };
    }

    beforeEach(() => {
      Element.prototype.scrollIntoView ??= () => undefined;
    });
    afterEach(() => document.body.replaceChildren());

    it('chooses the slot under the pointer, and draws it there', async () => {
      const { host, grid, find, pointer, place } = await setup();
      pointer('pointerdown', grid().children[1], 1, 8.6);
      pointer('pointermove', grid(), 1, 9.6);
      expect(place(find('.pointer-events-none.border-primary'))).toBeCloseTo(100 / 7, 2);
      pointer('pointerup', grid(), 1, 9.6);
      expect(host.slots.map((slot) => [slot.start, slot.end])).toEqual([[at(8, 8, 30), at(8, 10)]]);
    });

    it('moves an event to the column under the pointer, also one of several days, and resizes it in its own', async () => {
      const { host, root, grid, find, pointer } = await setup();
      pointer('pointerdown', find('[data-event="monday"]'), 1, 10.25);
      pointer('pointermove', grid(), 4, 10.25);
      pointer('pointerup', grid(), 4, 10.25);
      const second = root.querySelectorAll('[data-event="days"]')[1];
      pointer('pointerdown', second, 4, 12);
      pointer('pointermove', grid(), 5, 12);
      pointer('pointerup', grid(), 5, 12);
      pointer('pointerdown', find('[data-event="monday"] [data-resize]'), 1, 11);
      pointer('pointermove', grid(), 1, 11.5);
      pointer('pointerup', grid(), 1, 11.5);
      expect(host.changes.map((change) => [change.event.id, change.start, change.end])).toEqual([
        ['monday', at(11, 10), at(11, 11)],
        ['days', at(11, 15), at(13, 11)],
        ['monday', at(8, 10), at(8, 11, 30)],
      ]);
    });

    it('places the events that share a time from the start of the column', async () => {
      const { find, place } = await setup();
      expect(place(find('[data-event="monday"]'))).toBe(0);
      expect(place(find('[data-event="later"]'))).toBe(50);
      expect(find('[data-event="later"]').style.left).toBe('');
    });

    it('goes with the arrows to the side they point', async () => {
      const { host, find, press, place } = await setup();
      const cursor = find('.z-0[role="button"]');
      await press(cursor, forward);
      await press(cursor, forward);
      await press(cursor, back);
      expect(place(cursor)).toBeCloseTo(100 / 7, 2);
      await press(cursor, 'Enter');
      expect(host.slots[0].start).toEqual(at(8, 9));
      await press(find('[data-event="monday"]'), forward, { altKey: true });
      await press(find('[data-event="monday"]'), back, { altKey: true });
      expect(host.changes.map((change) => change.start)).toEqual([at(9, 10), at(7, 10)]);
    });

    it('goes through the days of the month to the side the arrows point', async () => {
      const { fixture, host, find, press } = await setup();
      host.view.set('month');
      fixture.detectChanges();
      await press(find('[data-day="2026-5-10"]'), forward);
      expect((document.activeElement as HTMLElement).dataset['day']).toBe('2026-5-11');
      await press(document.activeElement as HTMLElement, back);
      await press(document.activeElement as HTMLElement, back);
      expect((document.activeElement as HTMLElement).dataset['day']).toBe('2026-5-9');
    });
  });
}
