// Live examples of the calendar page. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import { CyrCalendarComponent, type CyrCalendarEvent, type CyrCalendarEventChange, type CyrCalendarSlot } from '@cyrvane/ui';

/** A date this week, so the examples always have something to show. */
function at(dayOffset: number, hour: number, minute = 0): Date {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dayOffset, hour, minute);
}

/** A time today. */
function today(hour: number, minute = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
}

@Component({
  selector: 'app-calendar-basic-demo',
  imports: [CyrCalendarComponent],
  template: `
    <cyr-calendar class="w-full" height="28rem" [weekStartsOn]="1" [events]="events" />
  `,
})
export class CalendarBasicDemo {
  readonly events: CyrCalendarEvent[] = [
    { id: 1, title: 'Team standup', start: at(0, 9), end: at(0, 9, 30) },
    { id: 2, title: 'Design review', start: at(1, 11), end: at(1, 12, 30), color: '#7c3aed' },
    { id: 3, title: 'Lunch with Ana', start: at(2, 13), end: at(2, 14), color: '#059669' },
    { id: 4, title: 'Sprint planning', start: at(3, 10), end: at(3, 11, 30) },
    { id: 5, title: 'Release', start: at(4, 0), end: at(4, 0), allDay: true, color: '#d97706' },
    { id: 6, title: 'Interview', start: at(4, 15), end: at(4, 16), color: '#dc2626' },
  ];
}

@Component({
  selector: 'app-calendar-editable-demo',
  imports: [CyrCalendarComponent],
  template: `
    <cyr-calendar
      class="w-full"
      height="28rem"
      view="day"
      [views]="['day', 'week']"
      [editable]="true"
      [startHour]="8"
      [endHour]="18"
      [businessHours]="{ days: [1, 2, 3, 4, 5], start: 9, end: 17 }"
      [resources]="rooms"
      [events]="events()"
      (slotSelect)="book($event)"
      (eventChange)="move($event)"
    />
  `,
})
export class CalendarEditableDemo {
  readonly rooms = [
    { id: 'north', name: 'North room' },
    { id: 'south', name: 'South room' },
  ];
  readonly events = signal<CyrCalendarEvent[]>([
    { id: 1, title: 'Onboarding', start: today(9), end: today(10, 30), resource: 'north' },
    { id: 2, title: 'Client call', start: today(11), end: today(12), resource: 'south', color: '#059669' },
  ]);
  private next = 3;

  /** A new booking where the free time was chosen, unless the room is taken. */
  book(slot: CyrCalendarSlot): void {
    if (slot.allDay || this.taken(slot.start, slot.end, slot.resource)) return;
    this.events.update((list) => [...list, { id: this.next++, title: 'New booking', start: slot.start, end: slot.end, resource: slot.resource }]);
  }

  /** The calendar only reports the move; the page decides whether it fits. */
  move(change: CyrCalendarEventChange): void {
    if (this.taken(change.start, change.end, change.resource, change.event.id)) return;
    this.events.update((list) => list.map((event) => (event.id === change.event.id ? { ...event, start: change.start, end: change.end, resource: change.resource } : event)));
  }

  private taken(start: Date, end: Date, resource?: string, id?: string | number): boolean {
    return this.events().some((event) => event.id !== id && event.resource === resource && event.start < end && start < event.end);
  }
}

@Component({
  selector: 'app-calendar-views-demo',
  imports: [CyrCalendarComponent],
  template: `
    <cyr-calendar class="w-full" view="month" [views]="['month', 'agenda']" [weekStartsOn]="1" [events]="events" [(showWeekends)]="weekends">
      <ng-template #event let-item let-time="time">
        <span class="font-medium">{{ item.title }}</span>
        <span> · {{ time }}</span>
      </ng-template>
    </cyr-calendar>
  `,
})
export class CalendarViewsDemo {
  readonly weekends = signal(true);
  readonly events: CyrCalendarEvent[] = [
    { id: 1, title: 'Gym', start: at(0, 7), end: at(0, 8), color: '#059669' },
    { id: 2, title: 'Dentist', start: at(2, 16), end: at(2, 17), color: '#dc2626' },
    { id: 3, title: 'Book club', start: at(3, 19), end: at(3, 21) },
    { id: 4, title: 'Hiking trip', start: at(5, 0), end: at(6, 0), allDay: true, color: '#d97706' },
    { id: 5, title: 'Gym', start: at(7, 7), end: at(7, 8), color: '#059669' },
    { id: 6, title: 'Quarterly review', start: at(9, 10), end: at(9, 11, 30), color: '#7c3aed' },
  ];
}

@Component({
  selector: 'app-calendar-demo',
  imports: [CalendarBasicDemo, CalendarEditableDemo, CalendarViewsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('editable') { <app-calendar-editable-demo /> }
      @case ('views') { <app-calendar-views-demo /> }
      @default { <app-calendar-basic-demo /> }
    }
  `,
})
export class CalendarDemoComponent {
  readonly example = input('preview');
}
