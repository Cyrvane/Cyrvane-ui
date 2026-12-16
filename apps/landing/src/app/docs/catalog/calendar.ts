import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'calendar',
  name: 'Calendar',
  category: 'data',
  descriptionKey: 'components.calendar.description',
  importStatement: `import { CyrCalendarComponent, type CyrCalendarEvent } from '@cyrvane/ui';`,
  selector: 'cyr-calendar',
  usageHtml: `<cyr-calendar [events]="events" [(view)]="view" [(date)]="date" />`,
  api: [
    { name: 'events', type: `readonly CyrCalendarEvent[]`, defaultValue: `[]`, descriptionKey: 'components.calendar.api.events' },
    { name: 'view', type: `CyrCalendarView`, defaultValue: `'week'`, descriptionKey: 'components.calendar.api.view' },
    { name: 'date', type: `Date`, defaultValue: `new Date()`, descriptionKey: 'components.calendar.api.date' },
    { name: 'views', type: `readonly CyrCalendarView[]`, defaultValue: `['day', 'week', 'days', 'month', 'year', 'agenda']`, descriptionKey: 'components.calendar.api.views' },
    { name: 'resources', type: `readonly CyrCalendarResource[]`, defaultValue: `[]`, descriptionKey: 'components.calendar.api.resources' },
    { name: 'startHour', type: `number`, defaultValue: `8`, descriptionKey: 'components.calendar.api.startHour' },
    { name: 'endHour', type: `number`, defaultValue: `20`, descriptionKey: 'components.calendar.api.endHour' },
    { name: 'slotMinutes', type: `number`, defaultValue: `30`, descriptionKey: 'components.calendar.api.slotMinutes' },
    { name: 'weekStartsOn', type: `number`, defaultValue: `0`, descriptionKey: 'components.calendar.api.weekStartsOn' },
    { name: 'showWeekends', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.calendar.api.showWeekends' },
    { name: 'agendaDays', type: `number`, defaultValue: `30`, descriptionKey: 'components.calendar.api.agendaDays' },
    { name: 'editable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.calendar.api.editable' },
    { name: 'businessHours', type: `CyrCalendarBusinessHours | undefined`, defaultValue: `undefined`, descriptionKey: 'components.calendar.api.businessHours' },
    { name: 'toolbar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.calendar.api.toolbar' },
    { name: 'height', type: `string`, defaultValue: `'36rem'`, descriptionKey: 'components.calendar.api.height' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.calendar.api.class' },
  ],
  templates: [
    { name: '#event', type: `CyrCalendarEventContext`, descriptionKey: 'components.calendar.templates.event' },
  ],
  emitters: [
    { name: 'slotSelect', parameters: 'CyrCalendarSlot', descriptionKey: 'components.calendar.emitters.slotSelect' },
    { name: 'eventClick', parameters: 'CyrCalendarEvent', descriptionKey: 'components.calendar.emitters.eventClick' },
    { name: 'eventChange', parameters: 'CyrCalendarEventChange', descriptionKey: 'components.calendar.emitters.eventChange' },
  ],
  interfaces: [
    {
      name: 'CyrCalendarEvent<TData>',
      descriptionKey: 'components.calendar.interfaces.event',
      props: [
        { name: 'id', type: `string | number`, descriptionKey: 'components.calendar.interfaces.id' },
        { name: 'title', type: `string`, descriptionKey: 'components.calendar.interfaces.title' },
        { name: 'start', type: `Date`, descriptionKey: 'components.calendar.interfaces.start' },
        { name: 'end', type: `Date`, descriptionKey: 'components.calendar.interfaces.end' },
        { name: 'resource', type: `string | undefined`, descriptionKey: 'components.calendar.interfaces.resource' },
        { name: 'color', type: `string | undefined`, descriptionKey: 'components.calendar.interfaces.color' },
        { name: 'allDay', type: `boolean | undefined`, descriptionKey: 'components.calendar.interfaces.allDay' },
        { name: 'editable', type: `boolean | undefined`, descriptionKey: 'components.calendar.interfaces.editable' },
        { name: 'data', type: `TData | undefined`, descriptionKey: 'components.calendar.interfaces.data' },
      ],
    },
    {
      name: 'CyrCalendarSlot',
      descriptionKey: 'components.calendar.interfaces.slot',
      props: [
        { name: 'start', type: `Date`, descriptionKey: 'components.calendar.interfaces.slotStart' },
        { name: 'end', type: `Date`, descriptionKey: 'components.calendar.interfaces.slotEnd' },
        { name: 'resource', type: `string | undefined`, descriptionKey: 'components.calendar.interfaces.slotResource' },
        { name: 'allDay', type: `boolean`, descriptionKey: 'components.calendar.interfaces.slotAllDay' },
      ],
    },
    {
      name: 'CyrCalendarEventChange',
      descriptionKey: 'components.calendar.interfaces.change',
      props: [
        { name: 'event', type: `CyrCalendarEvent`, descriptionKey: 'components.calendar.interfaces.changeEvent' },
        { name: 'start', type: `Date`, descriptionKey: 'components.calendar.interfaces.changeStart' },
        { name: 'end', type: `Date`, descriptionKey: 'components.calendar.interfaces.changeEnd' },
        { name: 'resource', type: `string | undefined`, descriptionKey: 'components.calendar.interfaces.changeResource' },
      ],
    },
    {
      name: 'CyrCalendarBusinessHours',
      descriptionKey: 'components.calendar.interfaces.hours',
      props: [
        { name: 'days', type: `readonly number[]`, descriptionKey: 'components.calendar.interfaces.hoursDays' },
        { name: 'start', type: `number`, descriptionKey: 'components.calendar.interfaces.hoursStart' },
        { name: 'end', type: `number`, descriptionKey: 'components.calendar.interfaces.hoursEnd' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.calendar.examples.basic.title',
      descriptionKey: 'components.calendar.examples.basic.description',
      usageHtml: `<cyr-calendar class="w-full" height="28rem" [weekStartsOn]="1" [events]="events" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCalendarComponent, type CyrCalendarEvent } from '@cyrvane/ui';

/** A date this week, so the examples always have something to show. */
function at(dayOffset: number, hour: number, minute = 0): Date {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dayOffset, hour, minute);
}

@Component({
  selector: 'app-calendar-basic-example',
  imports: [CyrCalendarComponent],
  templateUrl: './calendar-basic-example.html',
})
export class CalendarBasicExample {
  readonly events: CyrCalendarEvent[] = [
    { id: 1, title: 'Team standup', start: at(0, 9), end: at(0, 9, 30) },
    { id: 2, title: 'Design review', start: at(1, 11), end: at(1, 12, 30), color: '#7c3aed' },
    { id: 3, title: 'Lunch with Ana', start: at(2, 13), end: at(2, 14), color: '#059669' },
    { id: 4, title: 'Sprint planning', start: at(3, 10), end: at(3, 11, 30) },
    { id: 5, title: 'Release', start: at(4, 0), end: at(4, 0), allDay: true, color: '#d97706' },
    { id: 6, title: 'Interview', start: at(4, 15), end: at(4, 16), color: '#dc2626' },
  ];
}`,
      keyboard: [],
    },
    {
      id: 'editable',
      titleKey: 'components.calendar.examples.editable.title',
      descriptionKey: 'components.calendar.examples.editable.description',
      usageHtml: `<cyr-calendar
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
/>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCalendarComponent, type CyrCalendarEvent, type CyrCalendarEventChange, type CyrCalendarSlot } from '@cyrvane/ui';

/** A time today. */
function today(hour: number, minute = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
}

@Component({
  selector: 'app-calendar-editable-example',
  imports: [CyrCalendarComponent],
  templateUrl: './calendar-editable-example.html',
})
export class CalendarEditableExample {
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
}`,
      keyboard: [],
    },
    {
      id: 'views',
      titleKey: 'components.calendar.examples.views.title',
      descriptionKey: 'components.calendar.examples.views.description',
      usageHtml: `<cyr-calendar class="w-full" view="month" [views]="['month', 'agenda']" [weekStartsOn]="1" [events]="events" [(showWeekends)]="weekends">
  <ng-template #event let-item let-time="time">
    <span class="font-medium">{{ item.title }}</span>
    <span> · {{ time }}</span>
  </ng-template>
</cyr-calendar>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCalendarComponent, type CyrCalendarEvent } from '@cyrvane/ui';

/** A date this week, so the examples always have something to show. */
function at(dayOffset: number, hour: number, minute = 0): Date {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dayOffset, hour, minute);
}

@Component({
  selector: 'app-calendar-views-example',
  imports: [CyrCalendarComponent],
  templateUrl: './calendar-views-example.html',
})
export class CalendarViewsExample {
  readonly weekends = signal(true);
  readonly events: CyrCalendarEvent[] = [
    { id: 1, title: 'Gym', start: at(0, 7), end: at(0, 8), color: '#059669' },
    { id: 2, title: 'Dentist', start: at(2, 16), end: at(2, 17), color: '#dc2626' },
    { id: 3, title: 'Book club', start: at(3, 19), end: at(3, 21) },
    { id: 4, title: 'Hiking trip', start: at(5, 0), end: at(6, 0), allDay: true, color: '#d97706' },
    { id: 5, title: 'Gym', start: at(7, 7), end: at(7, 8), color: '#059669' },
    { id: 6, title: 'Quarterly review', start: at(9, 10), end: at(9, 11, 30), color: '#7c3aed' },
  ];
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.calendar.accessibility.screenReader',
    keyboard: [
      { key: 'Arrows', descriptionKey: 'components.calendar.accessibility.arrows' },
      { key: 'Home / End', descriptionKey: 'components.calendar.accessibility.homeEnd' },
      { key: 'Enter / Space', descriptionKey: 'components.calendar.accessibility.enter' },
      { key: 'Alt + Arrows', descriptionKey: 'components.calendar.accessibility.altArrows' },
      { key: 'Shift + Alt + Up / Down', descriptionKey: 'components.calendar.accessibility.shiftAltArrows' },
    ],
    buttonKeyboard: [],
  },
};
