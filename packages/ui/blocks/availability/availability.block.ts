import { Component, computed, signal } from '@angular/core';
import { LucideCircleCheck, LucideCopy, LucidePlus, LucideTrash2 } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrDatepickerComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrToggleSwitchComponent,
} from '@ui';

interface Range {
  from: number;
  to: number;
}

interface Exception {
  id: number;
  date: Date;
  closed: boolean;
  range: Range;
  note: string;
}

interface Holiday {
  id: string;
  name: string;
  date: Date;
}

interface Schedule {
  week: Range[][];
  exceptions: Exception[];
  holidays: boolean;
  skipHolidays: string[];
  notice: string;
  advance: string;
  buffer: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIMES = Array.from({ length: 48 }, (_, i) => i * 30);
const clock = (minute: number) => `${Math.floor(minute / 60) % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${minute < 720 || minute === 1440 ? 'AM' : 'PM'}`;

const MONDAY = 1;

/** The next time a day of the year comes, today included. */
const next = (dayOf: (year: number) => Date): Date => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = dayOf(today.getFullYear());
  return date < today ? dayOf(today.getFullYear() + 1) : date;
};

/** A weekday of a month: the first one is 1, and 5 is the last one in every month. */
const nth = (year: number, month: number, weekday: number, count: number): Date => {
  const first = new Date(year, month, 1);
  const day = 1 + ((weekday - first.getDay() + 7) % 7) + (count - 1) * 7;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, day > lastDay ? day - 7 : day);
};

const upcomingHolidays = (): Holiday[] =>
  [
    { id: 'christmas', name: 'Christmas Day', date: next((year) => new Date(year, 11, 25)) },
    { id: 'new-year', name: 'New Year’s Day', date: next((year) => new Date(year, 0, 1)) },
    { id: 'mlk', name: 'Martin Luther King Jr. Day', date: next((year) => nth(year, 0, MONDAY, 3)) },
    { id: 'presidents', name: 'Presidents’ Day', date: next((year) => nth(year, 1, MONDAY, 3)) },
    { id: 'memorial', name: 'Memorial Day', date: next((year) => nth(year, 4, MONDAY, 5)) },
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

const initial = (): Schedule => ({
  week: [
    [{ from: 540, to: 780 }, { from: 840, to: 1080 }],
    [{ from: 540, to: 780 }, { from: 840, to: 1080 }],
    [{ from: 540, to: 780 }, { from: 840, to: 1080 }],
    [{ from: 540, to: 780 }, { from: 840, to: 1200 }],
    [{ from: 540, to: 1020 }],
    [{ from: 600, to: 840 }],
    [],
  ],
  exceptions: [
    { id: 1, date: next((year) => new Date(year, 11, 24)), closed: false, range: { from: 540, to: 780 }, note: 'Christmas Eve, mornings only' },
    { id: 2, date: next((year) => new Date(year, 11, 31)), closed: true, range: { from: 540, to: 1020 }, note: 'Team day' },
  ],
  holidays: true,
  skipHolidays: [],
  notice: '4 hours',
  advance: '60 days',
  buffer: '10 minutes',
});

const clone = (value: Schedule): Schedule => ({
  ...value,
  week: value.week.map((day) => day.map((range) => ({ ...range }))),
  exceptions: value.exceptions.map((item) => ({ ...item, range: { ...item.range } })),
  skipHolidays: [...value.skipHolidays],
});

const same = (a: Schedule, b: Schedule) =>
  JSON.stringify({ ...a, exceptions: a.exceptions.map((item) => ({ ...item, date: item.date.getTime() })) }) ===
  JSON.stringify({ ...b, exceptions: b.exceptions.map((item) => ({ ...item, date: item.date.getTime() })) });

/**
 * When someone can be booked: hours for each day of the week with several ranges, copied to the other
 * days, with overlapping or reversed ranges marked; days with other hours or closed; public holidays
 * closed with the ones to work; booking rules for notice, how far ahead and a break between visits; a
 * summary of the coming week; and the same bar for unsaved changes as the settings pages.
 */
@Component({
  selector: 'app-availability-block',
  imports: [
    LucideCircleCheck,
    LucideCopy,
    LucidePlus,
    LucideTrash2,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrDatepickerComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrToggleSwitchComponent,
  ],
  host: { class: 'block bg-background p-4 pb-24 text-foreground sm:p-6 sm:pb-24' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <header>
        <h2 class="text-2xl font-semibold tracking-tight">Availability</h2>
        <p class="mt-1 text-sm text-muted-foreground">When clients can book you. Times are in Pacific Time.</p>
      </header>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="hours-title">
        <div>
          <h3 id="hours-title" class="font-semibold">Weekly hours</h3>
          <p class="mt-1 text-sm text-muted-foreground">Add a second range for a lunch break.</p>
          <p class="mt-3 text-sm text-muted-foreground"><span class="font-medium text-foreground">{{ weeklyHours() }}</span>&nbsp;hours a week</p>
        </div>
        <ul class="divide-y divide-border rounded-lg border border-border">
          @for (name of days; track name; let d = $index) {
            @let ranges = schedule().week[d];
            <li class="grid grid-cols-[minmax(0,1fr)] gap-3 p-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <cyr-toggle-switch [label]="name" [value]="ranges.length > 0" (valueChange)="setOpen(d, $event)" />
              <div class="grid gap-2">
                @for (range of ranges; track $index; let r = $index) {
                  @let error = rangeError(d, r);
                  <div class="flex flex-wrap items-center gap-2">
                    <cyr-select class="w-32" size="sm" [ariaLabel]="name + ', range ' + (r + 1) + ', start'" optionLabel="label" optionValue="value" [options]="times" [invalid]="!!error" [value]="range.from" (valueChange)="setRange(d, r, { from: $event })" />
                    <span class="text-sm text-muted-foreground" aria-hidden="true">–</span>
                    <cyr-select class="w-32" size="sm" [ariaLabel]="name + ', range ' + (r + 1) + ', end'" optionLabel="label" optionValue="value" [options]="endTimes" [invalid]="!!error" [value]="range.to" (valueChange)="setRange(d, r, { to: $event })" />
                    <cyr-button size="icon" variant="ghost" [ariaLabel]="'Remove range ' + (r + 1) + ' of ' + name" (pressed)="removeRange(d, r)"><svg lucideTrash2 size="16" /></cyr-button>
                    @if (r === ranges.length - 1) {
                      <cyr-button size="icon" variant="ghost" [ariaLabel]="'Add a range to ' + name" (pressed)="addRange(d)"><svg lucidePlus size="16" /></cyr-button>
                      <cyr-button size="icon" variant="ghost" [ariaLabel]="'Copy the hours of ' + name + ' to every open day'" (pressed)="copyToAll(d)"><svg lucideCopy size="16" /></cyr-button>
                    }
                    @if (error) {
                      <p class="w-full text-sm text-destructive" role="alert">{{ error }}</p>
                    }
                  </div>
                } @empty {
                  <p class="py-1 text-sm text-muted-foreground">Closed</p>
                }
              </div>
            </li>
          }
        </ul>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="exceptions-title">
        <div>
          <h3 id="exceptions-title" class="font-semibold">Exceptions</h3>
          <p class="mt-1 text-sm text-muted-foreground">Days with other hours, or closed. They replace the weekly hours.</p>
        </div>
        <div class="grid gap-3">
          <ul class="divide-y divide-border rounded-lg border border-border">
            @for (item of sortedExceptions(); track item.id) {
              @let error = exceptionError(item);
              <li class="flex flex-wrap items-center gap-3 p-4">
                <div class="min-w-0 flex-1 basis-56">
                  <p class="font-medium">{{ longDate(item.date) }}</p>
                  <p class="text-sm text-muted-foreground">{{ item.closed ? 'Closed' : clock(item.range.from) + ' – ' + clock(item.range.to) }}{{ item.note ? ' · ' + item.note : '' }}</p>
                </div>
                <cyr-select-button size="sm" [ariaLabel]="'Hours on ' + longDate(item.date)" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="exceptionKinds" [value]="item.closed" (valueChange)="patchException(item.id, { closed: $event })" />
                @if (!item.closed) {
                  <div class="flex items-center gap-2">
                    <cyr-select class="w-32" size="sm" [ariaLabel]="'Start, ' + longDate(item.date)" optionLabel="label" optionValue="value" [options]="times" [invalid]="!!error" [value]="item.range.from" (valueChange)="patchException(item.id, { range: { from: $event, to: item.range.to } })" />
                    <cyr-select class="w-32" size="sm" [ariaLabel]="'End, ' + longDate(item.date)" optionLabel="label" optionValue="value" [options]="endTimes" [invalid]="!!error" [value]="item.range.to" (valueChange)="patchException(item.id, { range: { from: item.range.from, to: $event } })" />
                  </div>
                }
                <cyr-button size="icon" variant="ghost" [ariaLabel]="'Remove the exception on ' + longDate(item.date)" (pressed)="removeException(item.id)"><svg lucideTrash2 size="16" /></cyr-button>
                @if (error) {
                  <p class="w-full text-sm text-destructive" role="alert">{{ error }}</p>
                }
              </li>
            } @empty {
              <li class="p-4 text-sm text-muted-foreground">No exceptions.</li>
            }
          </ul>
          <div class="flex flex-wrap items-end gap-2">
            <cyr-datepicker class="w-48" label="Add a day" [min]="today" [(value)]="newDate" />
            <cyr-button variant="outline" [disabled]="!newDate()" (pressed)="addException()">Add exception</cyr-button>
          </div>
          @if (dateError()) {
            <p class="text-sm text-destructive" role="alert">{{ dateError() }}</p>
          }
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="holidays-title">
        <div>
          <h3 id="holidays-title" class="font-semibold">Public holidays</h3>
          <p class="mt-1 text-sm text-muted-foreground">United States. Untick the ones you work.</p>
        </div>
        <div class="grid gap-3 rounded-lg border border-border p-4">
          <cyr-toggle-switch label="Closed on public holidays" [value]="schedule().holidays" (valueChange)="patch({ holidays: $event })" />
          @if (schedule().holidays) {
            <ul class="grid gap-2">
              @for (holiday of holidays; track holiday.id) {
                <li class="flex items-center justify-between gap-3">
                  <cyr-checkbox [label]="holiday.name" [value]="!schedule().skipHolidays.includes(holiday.id)" (valueChange)="toggleHoliday(holiday.id, $event)" />
                  <span class="text-sm text-muted-foreground">{{ shortDate(holiday.date) }}</span>
                </li>
              }
            </ul>
          }
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="rules-title">
        <div>
          <h3 id="rules-title" class="font-semibold">Booking rules</h3>
          <p class="mt-1 text-sm text-muted-foreground">Apply to every service.</p>
        </div>
        <div class="grid gap-4 sm:grid-cols-3">
          <cyr-select label="Minimum notice" helpText="No same-hour surprises." [options]="notices" [value]="schedule().notice" (valueChange)="patch({ notice: $event })" />
          <cyr-select label="Book up to" helpText="How far ahead." [options]="advances" [value]="schedule().advance" (valueChange)="patch({ advance: $event })" />
          <cyr-select label="Break between visits" helpText="Time to clean up." [options]="buffers" [value]="schedule().buffer" (valueChange)="patch({ buffer: $event })" />
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="preview-title">
        <div>
          <h3 id="preview-title" class="font-semibold">Next 7 days</h3>
          <p class="mt-1 text-sm text-muted-foreground">What clients see, with your exceptions and holidays.</p>
        </div>
        <ul class="grid gap-1.5 rounded-lg border border-border p-4 text-sm">
          @for (row of nextWeek(); track row.date.getTime()) {
            <li class="flex flex-wrap justify-between gap-x-4">
              <span class="font-medium">{{ shortDate(row.date) }}</span>
              <span [class.text-muted-foreground]="row.closed">{{ row.text }}</span>
            </li>
          }
        </ul>
      </section>
    </div>

    @if (dirty() || saved()) {
      <div class="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 backdrop-blur" role="region" aria-label="Unsaved changes">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          @if (saved() && !dirty()) {
            <p class="flex items-center gap-2 text-sm" role="status"><svg lucideCircleCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" />Changes saved</p>
          } @else {
            <p class="text-sm" role="status">{{ hasErrors() ? 'Fix the hours marked in red to save' : 'You have unsaved changes' }}</p>
            <div class="flex gap-2">
              <cyr-button variant="ghost" [disabled]="saving()" (pressed)="discard()">Discard</cyr-button>
              <cyr-button [loading]="saving()" [disabled]="hasErrors()" (pressed)="save()">Save changes</cyr-button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class AvailabilityBlock {
  protected readonly days = DAYS;
  protected readonly holidays = upcomingHolidays();
  protected readonly clock = clock;
  protected readonly times = TIMES.map((value) => ({ value, label: clock(value) }));
  protected readonly endTimes = [...TIMES.slice(1), 1440].map((value) => ({ value, label: value === 1440 ? 'Midnight' : clock(value) }));
  protected readonly exceptionKinds = [
    { label: 'Other hours', value: false },
    { label: 'Closed', value: true },
  ];
  protected readonly notices = ['None', '1 hour', '4 hours', '1 day', '2 days'];
  protected readonly advances = ['14 days', '30 days', '60 days', '90 days', '6 months'];
  protected readonly buffers = ['None', '5 minutes', '10 minutes', '15 minutes', '30 minutes'];
  protected readonly today = new Date();

  private readonly savedSchedule = signal(initial());
  protected readonly schedule = signal(clone(this.savedSchedule()));
  protected readonly newDate = signal<Date | null>(null);
  protected readonly dateError = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  private sequence = 10;

  protected readonly dirty = computed(() => !same(this.schedule(), this.savedSchedule()));
  protected readonly hasErrors = computed(
    () => this.schedule().week.some((ranges, d) => ranges.some((_, r) => this.rangeError(d, r))) || this.schedule().exceptions.some((item) => this.exceptionError(item)),
  );
  protected readonly sortedExceptions = computed(() => [...this.schedule().exceptions].sort((a, b) => a.date.getTime() - b.date.getTime()));
  protected readonly weeklyHours = computed(() => {
    const minutes = this.schedule().week.flat().reduce((sum, range) => sum + Math.max(0, range.to - range.from), 0);
    return Math.round((minutes / 60) * 10) / 10;
  });

  protected readonly nextWeek = computed(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const exception = this.schedule().exceptions.find((item) => item.date.toDateString() === date.toDateString());
      const holiday = this.schedule().holidays && this.holidays.find((item) => item.date.toDateString() === date.toDateString() && !this.schedule().skipHolidays.includes(item.id));
      if (exception) {
        return { date, closed: exception.closed, text: exception.closed ? `Closed · ${exception.note || 'exception'}` : `${clock(exception.range.from)} – ${clock(exception.range.to)} · exception` };
      }
      if (holiday) {
        return { date, closed: true, text: `Closed · ${holiday.name}` };
      }
      const ranges = this.schedule().week[(date.getDay() + 6) % 7];
      return { date, closed: !ranges.length, text: ranges.length ? ranges.map((range) => `${clock(range.from)} – ${clock(range.to)}`).join(', ') : 'Closed' };
    });
  });

  protected rangeError(day: number, index: number): string {
    const ranges = this.schedule().week[day];
    const range = ranges[index];
    if (range.to <= range.from) return 'The end must be after the start.';
    const clash = ranges.findIndex((other, i) => i !== index && range.from < other.to && other.from < range.to);
    return clash >= 0 && clash < index ? `Overlaps range ${clash + 1}.` : '';
  }

  protected exceptionError(item: Exception): string {
    return !item.closed && item.range.to <= item.range.from ? 'The end must be after the start.' : '';
  }

  protected setOpen(day: number, open: boolean): void {
    this.updateWeek(day, () => (open ? [{ from: 540, to: 1020 }] : []));
  }

  protected setRange(day: number, index: number, change: Partial<Range>): void {
    this.updateWeek(day, (ranges) => ranges.map((range, i) => (i === index ? { ...range, ...change } : range)));
  }

  protected addRange(day: number): void {
    this.updateWeek(day, (ranges) => {
      const last = ranges[ranges.length - 1];
      const from = Math.min(1380, (last?.to ?? 480) + 60);
      return [...ranges, { from, to: Math.min(1440, from + 120) }];
    });
  }

  protected removeRange(day: number, index: number): void {
    this.updateWeek(day, (ranges) => ranges.filter((_, i) => i !== index));
  }

  protected copyToAll(day: number): void {
    const source = this.schedule().week[day];
    this.schedule.update((value) => ({ ...value, week: value.week.map((ranges, d) => (d === day || !ranges.length ? ranges : source.map((range) => ({ ...range })))) }));
  }

  protected addException(): void {
    const date = this.newDate();
    if (!date) return;
    if (this.schedule().exceptions.some((item) => item.date.toDateString() === date.toDateString())) {
      this.dateError.set(`${this.longDate(date)} already has an exception.`);
      return;
    }
    this.dateError.set('');
    this.schedule.update((value) => ({ ...value, exceptions: [...value.exceptions, { id: ++this.sequence, date, closed: true, range: { from: 540, to: 1020 }, note: '' }] }));
    this.newDate.set(null);
  }

  protected patchException(id: number, change: Partial<Exception>): void {
    this.schedule.update((value) => ({ ...value, exceptions: value.exceptions.map((item) => (item.id === id ? { ...item, ...change } : item)) }));
  }

  protected removeException(id: number): void {
    this.schedule.update((value) => ({ ...value, exceptions: value.exceptions.filter((item) => item.id !== id) }));
  }

  protected toggleHoliday(id: string, closed: boolean): void {
    this.schedule.update((value) => ({ ...value, skipHolidays: closed ? value.skipHolidays.filter((item) => item !== id) : [...value.skipHolidays, id] }));
  }

  protected patch(change: Partial<Schedule>): void {
    this.schedule.update((value) => ({ ...value, ...change }));
  }

  protected discard(): void {
    this.schedule.set(clone(this.savedSchedule()));
  }

  protected async save(): Promise<void> {
    // What is on the screen now; a change made while it is saved stays unsaved.
    const schedule = clone(this.schedule());
    this.saving.set(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    this.savedSchedule.set(schedule);
    this.saving.set(false);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }

  protected longDate(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  protected shortDate(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  private updateWeek(day: number, change: (ranges: Range[]) => Range[]): void {
    this.schedule.update((value) => ({ ...value, week: value.week.map((ranges, d) => (d === day ? change(ranges) : ranges)) }));
  }
}
