/** `days` is 7 days from `date`; `agenda` lists the events of the coming days. */
export type CyrCalendarView = 'day' | 'week' | 'days' | 'month' | 'year' | 'agenda';

export interface CyrCalendarEvent<TData = unknown> {
  id: string | number;
  title: string;
  start: Date;
  end: Date;
  /** Id of the resource (person, room) the event belongs to. */
  resource?: string;
  /** CSS color of the event. Without it, the primary color. */
  color?: string;
  allDay?: boolean;
  /** `false` keeps this event in place even when the calendar is editable. */
  editable?: boolean;
  data?: TData;
}

export interface CyrCalendarResource {
  id: string;
  name: string;
}

/** Free time chosen by clicking, dragging or pressing Enter on the grid. */
export interface CyrCalendarSlot {
  start: Date;
  end: Date;
  resource?: string;
  allDay: boolean;
}

/** An event moved or resized. The calendar does not change `events`: apply it or not. */
export interface CyrCalendarEventChange<TData = unknown> {
  event: CyrCalendarEvent<TData>;
  start: Date;
  end: Date;
  resource?: string;
}

/** Working hours. Time outside them is shaded. `days` uses 0 for Sunday. */
export interface CyrCalendarBusinessHours {
  days: readonly number[];
  start: number;
  end: number;
}

export interface CyrCalendarEventContext<TData = unknown> {
  $implicit: CyrCalendarEvent<TData>;
  /** Time range as text, such as "9:00 – 9:30 AM". */
  time: string;
  /** `true` when the event is short or shown in the month view. */
  compact: boolean;
}
