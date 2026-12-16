import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrMenuComponent } from '../menu/menu.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  type CyrCalendarBusinessHours,
  type CyrCalendarEvent,
  type CyrCalendarEventChange,
  type CyrCalendarEventContext,
  type CyrCalendarResource,
  type CyrCalendarSlot,
  type CyrCalendarView,
} from './calendar.models';

interface Column {
  key: string;
  date: Date;
  resource?: string;
  label: string;
  sub?: string;
  today: boolean;
}

interface Placed {
  event: CyrCalendarEvent;
  top: number;
  height: number;
  left: number;
  width: number;
}

interface Drag {
  kind: 'select' | 'move' | 'resize';
  column: number;
  /** Minute of the day where the pointer went down. */
  from: number;
  to: number;
  toColumn: number;
  event?: CyrCalendarEvent;
  /** Minutes between the event start and the pointer, so the event does not jump. */
  offset: number;
  moved: boolean;
}

const SLOT_PX = 40;
const DAY_MS = 86_400_000;
let nextId = 0;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes());
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const minuteOf = (date: Date) => date.getHours() * 60 + date.getMinutes();
const atMinute = (day: Date, minute: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/**
 * A schedule of events by day, week or month, optionally split by people or rooms in the day view.
 * Free time is chosen by clicking or dragging (or Enter), and editable events move and resize with the
 * pointer or with Alt and the arrows. It reports the changes and leaves `events` to the page.
 */
@Component({
  selector: 'cyr-calendar',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrMenuComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    @if (toolbar()) {
      <div class="flex flex-wrap items-center justify-between gap-ui-2 pb-ui-3">
        <div class="flex items-center gap-ui-1">
          <button type="button" class="h-ui-control-md rounded-md border border-border px-ui-3 text-ui font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" (click)="goToday()">{{ t().today }}</button>
          <button type="button" class="grid size-ui-control-md place-items-center rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [attr.aria-label]="common().previous" (click)="shift(-1)">
            <cyr-builtin-icon icon="chevron-left" />
          </button>
          <button type="button" class="grid size-ui-control-md place-items-center rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [attr.aria-label]="common().next" (click)="shift(1)">
            <cyr-builtin-icon icon="chevron-right" />
          </button>
          <h2 class="ml-ui-2 text-ui-lg font-semibold" aria-live="polite">{{ title() }}</h2>
        </div>
        @if (views().length > 1) {
          <div>
          <button
            type="button"
            class="inline-flex h-ui-control-md items-center gap-ui-2 rounded-md border border-border px-ui-3 text-ui font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-haspopup="menu"
            [attr.aria-label]="t().view + ': ' + t()[view()]"
            (click)="viewMenu.toggle($event)"
          >{{ t()[view()] }}<cyr-builtin-icon icon="chevron-down" /></button>
          <cyr-menu #viewMenu popup [ariaLabel]="t().view" [items]="viewItems()" />
          </div>
        }
      </div>
    }

    @if (view() === 'month') {
      <div class="overflow-hidden rounded-lg border border-border" role="grid" [attr.aria-label]="title()">
        <div class="grid border-b border-border bg-muted/50" role="row" [style.grid-template-columns]="'repeat(' + weekdayNames().length + ', minmax(0, 1fr))'">
          @for (name of weekdayNames(); track $index) {
            <div class="px-ui-2 py-ui-1 text-center text-ui-sm font-medium text-muted-foreground" role="columnheader">{{ name }}</div>
          }
        </div>
        @for (week of monthWeeks(); track $index) {
          <div class="grid border-b border-border last:border-b-0" role="row" [style.grid-template-columns]="'repeat(' + weekdayNames().length + ', minmax(0, 1fr))'">
            @for (day of week; track day.getTime()) {
              @let items = eventsOn(day);
              @let outside = day.getMonth() !== date().getMonth();
              <div class="min-h-24 min-w-0 border-l border-border p-ui-1 first:border-l-0" [class.bg-muted/40]="outside" role="gridcell" (dblclick)="selectDay(day)">
                <button
                  type="button"
                  class="mb-ui-1 grid size-7 place-items-center rounded-full text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  [class.bg-primary]="isToday(day)"
                  [class.text-primary-foreground]="isToday(day)"
                  [class.text-muted-foreground]="outside && !isToday(day)"
                  [class.hover:bg-accent]="!isToday(day)"
                  [attr.tabindex]="sameDay(day, cursorDay()) ? 0 : -1"
                  [attr.aria-label]="longDate(day) + (items.length ? ', ' + format(t().eventCount, items.length) : '')"
                  [attr.data-day]="dayKey(day)"
                  (click)="openDay(day)"
                  (keydown)="monthKey($event, day)"
                >{{ day.getDate() }}</button>
                <ul class="grid gap-0.5">
                  @for (event of items.slice(0, 3); track event.id) {
                    <li>
                      <button
                        type="button"
                        class="block w-full truncate rounded px-ui-1 text-left text-ui-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        [style.background]="tint(event)"
                        (click)="eventClick.emit(event)"
                      >
                        @if (eventTemplate(); as tpl) {
                          <ng-container *ngTemplateOutlet="tpl; context: context(event, true)" />
                        } @else {
                          @if (!event.allDay) { <span class="font-normal">{{ shortTime(event.start) }} </span> }<span class="font-medium">{{ event.title }}</span>
                        }
                        <span class="sr-only">, {{ eventDetail(event) }}</span>
                      </button>
                    </li>
                  }
                  @if (items.length > 3) {
                    <li>
                      <button type="button" class="px-ui-1 text-ui-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" (click)="openDay(day)">{{ format(t().more, items.length - 3) }}</button>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        }
      </div>
    } @else if (view() === 'year') {
      <div class="grid gap-ui-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        @for (month of yearMonths(); track month.key) {
          <section class="min-w-0" [attr.aria-label]="month.name">
            <h3 class="mb-ui-1 text-ui-sm font-semibold">{{ month.name }}</h3>
            <div class="grid grid-cols-7 text-center text-ui-xs">
              @for (name of weekdayNarrow(); track $index) {
                <span class="py-0.5 text-muted-foreground" aria-hidden="true">{{ name }}</span>
              }
              @for (day of month.days; track $index) {
                @if (day) {
                  @let count = eventsOn(day).length;
                  <button
                    type="button"
                    class="relative mx-auto grid size-7 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    [class.bg-primary]="isToday(day)"
                    [class.text-primary-foreground]="isToday(day)"
                    [class.hover:bg-accent]="!isToday(day)"
                    [attr.aria-label]="longDate(day) + (count ? ', ' + format(t().eventCount, count) : '')"
                    (click)="openDay(day)"
                  >
                    {{ day.getDate() }}
                    @if (count && !isToday(day)) { <span class="absolute bottom-0.5 size-1 rounded-full bg-primary" aria-hidden="true"></span> }
                  </button>
                } @else {
                  <span aria-hidden="true"></span>
                }
              }
            </div>
          </section>
        }
      </div>
    } @else if (view() === 'agenda') {
      <div class="overflow-hidden rounded-lg border border-border">
        @for (group of agenda(); track group.key) {
          <div class="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-ui-3 border-b border-border p-ui-3 last:border-b-0 sm:grid-cols-[7rem_minmax(0,1fr)]">
            <div>
              <p class="text-ui-lg font-semibold" [class.text-primary]="isToday(group.date)">{{ group.date.getDate() }}</p>
              <p class="text-ui-xs text-muted-foreground">{{ group.label }}</p>
            </div>
            <ul class="grid content-start gap-0.5">
              @for (event of group.events; track event.id) {
                <li>
                  <button
                    type="button"
                    class="flex w-full flex-wrap items-center gap-x-ui-3 rounded-md px-ui-2 py-ui-1 text-left text-ui hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    [attr.data-event]="event.id"
                    (click)="eventClick.emit(event)"
                  >
                    <span class="size-2.5 shrink-0 rounded-full" [style.background]="color(event)" aria-hidden="true"></span>
                    <span class="w-40 shrink-0 text-ui-sm text-muted-foreground">{{ event.allDay ? t().allDay : timeRange(event.start, event.end) }}</span>
                    <span class="min-w-0 flex-1 truncate">
                      @if (eventTemplate(); as tpl) {
                        <ng-container *ngTemplateOutlet="tpl; context: context(event, true)" />
                      } @else {
                        {{ event.title }}
                      }
                    </span>
                    <span class="sr-only">, {{ eventDetail(event) }}</span>
                  </button>
                </li>
              }
            </ul>
          </div>
        } @empty {
          <p class="p-ui-6 text-center text-ui text-muted-foreground">{{ t().noEvents }}</p>
        }
      </div>
    } @else {
      <div class="overflow-hidden rounded-lg border border-border">
        <div class="grid border-b border-border bg-muted/50" [style.grid-template-columns]="gridColumns()">
          <div></div>
          @for (column of columns(); track column.key) {
            <div class="min-w-0 border-l border-border px-ui-2 py-ui-1 text-center">
              <p class="truncate text-ui-sm font-medium" [class.text-primary]="column.today">{{ column.label }}</p>
              @if (column.sub) { <p class="truncate text-ui-xs text-muted-foreground">{{ column.sub }}</p> }
            </div>
          }
        </div>

        @if (hasAllDay()) {
          <div class="grid border-b border-border" [style.grid-template-columns]="gridColumns()">
            <div class="px-ui-1 py-ui-1 text-right text-ui-xs text-muted-foreground">{{ t().allDay }}</div>
            @for (column of columns(); track column.key) {
              <div class="grid min-w-0 gap-0.5 border-l border-border p-0.5">
                @for (event of allDayIn(column); track event.id) {
                  <button type="button" class="truncate rounded px-ui-1 text-left text-ui-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" [style.background]="tint(event)" (click)="eventClick.emit(event)">{{ event.title }}<span class="sr-only">, {{ eventDetail(event) }}</span></button>
                }
              </div>
            }
          </div>
        }

        <div #scroller class="overflow-y-auto" [style.max-height]="height()">
          <div class="grid" [style.grid-template-columns]="gridColumns()">
            <div class="relative" [style.height.px]="bodyHeight()" aria-hidden="true">
              @for (hour of hours(); track hour) {
                <span class="absolute right-ui-1 -translate-y-1/2 text-ui-xs text-muted-foreground" [style.top.px]="(hour - startHour()) * 60 * ppm()">{{ hourLabel(hour) }}</span>
              }
            </div>
            <div
              #cols
              class="relative col-span-full col-start-2 grid touch-none select-none"
              [style.grid-template-columns]="'repeat(' + columns().length + ', minmax(0, 1fr))'"
              [style.height.px]="bodyHeight()"
              (pointerdown)="down($event)"
              (pointermove)="moveDrag($event)"
              (pointerup)="up($event)"
              (pointercancel)="drag.set(null)"
            >
              @for (column of columns(); track column.key; let c = $index) {
                <div class="relative min-w-0 border-l border-border" role="group" [attr.aria-label]="column.label + (column.sub ? ', ' + column.sub : '')">
                  @for (block of offHours(column); track $index) {
                    <div class="pointer-events-none absolute inset-x-0 bg-muted/60" [style.top.px]="block.top" [style.height.px]="block.height"></div>
                  }
                  @for (line of slotLines(); track line) {
                    <div class="pointer-events-none absolute inset-x-0 border-t" [class.border-border]="line % 60 === 0" [class.border-border/40]="line % 60 !== 0" [style.top.px]="line * ppm()"></div>
                  }
                  @for (item of placed()[c]; track item.event.id) {
                    @let ghost = drag()?.event?.id === item.event.id && drag()?.moved;
                    <div
                      class="absolute z-10 flex flex-col overflow-hidden rounded-md border-l-4 px-ui-1 py-0.5 text-ui-xs shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      [class.opacity-40]="ghost"
                      [class.cursor-grab]="canEdit(item.event)"
                      [style.top.px]="item.top"
                      [style.height.px]="item.height"
                      [style.left]="'calc(' + item.left * 100 + '% + 1px)'"
                      [style.width]="'calc(' + item.width * 100 + '% - 3px)'"
                      [style.background]="tint(item.event)"
                      [style.border-color]="color(item.event)"
                      role="button"
                      tabindex="0"
                      [attr.aria-describedby]="canEdit(item.event) ? hintId : null"
                      [attr.data-event]="item.event.id"
                      (keydown)="eventKey($event, item.event)"
                    >
                      @if (eventTemplate(); as tpl) {
                        <ng-container *ngTemplateOutlet="tpl; context: context(item.event, item.height < 36)" />
                      } @else {
                        <span class="truncate font-medium">{{ item.event.title }}</span>
                        @if (item.height >= 36) { <span class="truncate">{{ timeRange(item.event.start, item.event.end) }}</span> }
                      }
                      <span class="sr-only">, {{ eventDetail(item.event) }}</span>
                      @if (canEdit(item.event)) {
                        <span class="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize" data-resize="true" aria-hidden="true"></span>
                      }
                    </div>
                  }
                  @if (column.today && nowMinute() >= startHour() * 60 && nowMinute() <= endHour() * 60) {
                    <div class="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-red-500" [style.top.px]="(nowMinute() - startHour() * 60) * ppm()" aria-hidden="true">
                      <span class="absolute -left-1 -top-1.5 size-2.5 rounded-full bg-red-500"></span>
                    </div>
                  }
                </div>
              }

              @if (preview(); as box) {
                <div
                  class="pointer-events-none absolute z-30 rounded-md border-2 border-primary bg-primary/15 px-ui-1 text-ui-xs font-medium"
                  [style.top.px]="box.top"
                  [style.height.px]="box.height"
                  [style.left]="'calc(' + box.column + ' * 100% / ' + columns().length + ')'"
                  [style.width]="'calc(100% / ' + columns().length + ')'"
                >{{ box.label }}</div>
              }

              <div
                #cursor
                class="absolute z-0 rounded-sm outline-none ring-inset focus-visible:z-30 focus-visible:ring-2 focus-visible:ring-ring"
                tabindex="0"
                role="button"
                [attr.aria-label]="cursorLabel()"
                [attr.aria-describedby]="hintId"
                [style.top.px]="cursorSlot().row * slotMinutes() * ppm()"
                [style.height.px]="slotMinutes() * ppm()"
                [style.left]="'calc(' + cursorSlot().column + ' * 100% / ' + columns().length + ')'"
                [style.width]="'calc(100% / ' + columns().length + ')'"
                (keydown)="cursorKey($event)"
              ></div>
            </div>
          </div>
        </div>
      </div>
    }
    <p class="sr-only" [id]="hintId">{{ t().keyboardHint }}</p>
    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
  `,
})
export class CyrCalendarComponent {
  private readonly i18n = inject(CyrI18n);
  protected readonly t = computed(() => this.i18n.texts().calendar);
  protected readonly common = computed(() => this.i18n.texts().common);
  private readonly cols = viewChild<ElementRef<HTMLElement>>('cols');
  private readonly cursorEl = viewChild<ElementRef<HTMLElement>>('cursor');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly eventTemplate = contentChild<TemplateRef<CyrCalendarEventContext>>('event');

  readonly events = input<readonly CyrCalendarEvent[]>([]);
  readonly view = model<CyrCalendarView>('week');
  /** Any day inside the period shown. */
  readonly date = model<Date>(new Date());
  /** People or rooms. The day view shows one column for each. */
  readonly resources = input<readonly CyrCalendarResource[]>([]);
  readonly startHour = input(8, { transform: numberAttribute });
  readonly endHour = input(20, { transform: numberAttribute });
  readonly slotMinutes = input(30, { transform: numberAttribute });
  /** 0 is Sunday, 1 is Monday. */
  readonly weekStartsOn = input(0, { transform: numberAttribute });
  readonly editable = input(false, { transform: booleanAttribute });
  readonly businessHours = input<CyrCalendarBusinessHours | undefined>(undefined);
  /** Views offered in the toolbar. */
  readonly views = input<readonly CyrCalendarView[]>(['day', 'week', 'days', 'month', 'year', 'agenda']);
  /** Shows Saturday and Sunday in the week, 7 days and month views. The view menu turns it on and off. */
  readonly showWeekends = model(true);
  /** Days the agenda view lists from `date`. */
  readonly agendaDays = input(30, { transform: numberAttribute });
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** Maximum height of the scrolling time grid. */
  readonly height = input('36rem');
  readonly class = input('');

  readonly slotSelect = output<CyrCalendarSlot>();
  readonly eventClick = output<CyrCalendarEvent>();
  readonly eventChange = output<CyrCalendarEventChange>();

  protected readonly hintId = `cyr-calendar-hint-${nextId++}`;
  protected readonly sameDay = sameDay;
  protected readonly dayKey = dayKey;
  protected readonly format = cyrFormat;
  protected readonly drag = signal<Drag | null>(null);
  protected readonly announcement = signal('');
  protected readonly cursorSlot = signal({ column: 0, row: 2 });
  protected readonly cursorDay = signal(startOfDay(new Date()));
  private readonly now = signal(new Date());

  protected readonly viewItems = computed(() => [
    ...this.views().map((value) => ({ label: this.t()[value], icon: value === this.view() ? 'check' : 'circle', itemClass: value === this.view() ? '' : '[&_cyr-builtin-icon]:invisible', command: () => this.view.set(value) })),
    { separator: true },
    { label: this.t().showWeekends, icon: this.showWeekends() ? 'check' : 'circle', itemClass: this.showWeekends() ? '' : '[&_cyr-builtin-icon]:invisible', command: () => this.showWeekends.update((on) => !on) },
  ]);
  protected readonly hostClass = computed(() => cn('block text-ui', this.class()));
  protected readonly ppm = computed(() => SLOT_PX / this.slotMinutes());
  protected readonly bodyHeight = computed(() => (this.endHour() - this.startHour()) * 60 * this.ppm());
  protected readonly hours = computed(() => Array.from({ length: this.endHour() - this.startHour() }, (_, i) => this.startHour() + i).slice(1));
  protected readonly slotLines = computed(() => {
    const total = (this.endHour() - this.startHour()) * 60;
    return Array.from({ length: total / this.slotMinutes() }, (_, i) => i * this.slotMinutes()).slice(1);
  });
  protected readonly gridColumns = computed(() => `3.5rem repeat(${this.columns().length}, minmax(0, 1fr))`);
  protected readonly nowMinute = computed(() => minuteOf(this.now()));

  private readonly locale = computed(() => this.i18n.locale());

  protected readonly weekStart = computed(() => {
    const day = startOfDay(this.date());
    return addDays(day, -((day.getDay() - this.weekStartsOn() + 7) % 7));
  });

  protected readonly columns = computed<Column[]>(() => {
    const today = new Date();
    if (this.view() === 'day') {
      const day = startOfDay(this.date());
      if (this.resources().length) {
        return this.resources().map((resource) => ({ key: resource.id, date: day, resource: resource.id, label: resource.name, today: sameDay(day, today) }));
      }
      return [{ key: dayKey(day), date: day, label: this.weekdayLong(day), sub: this.shortDate(day), today: sameDay(day, today) }];
    }
    const start = this.view() === 'days' ? startOfDay(this.date()) : this.weekStart();
    return Array.from({ length: 7 }, (_, i) => addDays(start, i))
      .filter((day) => this.showWeekends() || (day.getDay() !== 0 && day.getDay() !== 6))
      .map((day) => ({ key: dayKey(day), date: day, label: `${this.weekdayShort(day)} ${day.getDate()}`, today: sameDay(day, today) }));
  });

  private readonly weekDays = computed(() => Array.from({ length: 7 }, (_, i) => addDays(this.weekStart(), i)));
  private readonly isShown = (day: Date) => this.showWeekends() || (day.getDay() !== 0 && day.getDay() !== 6);
  protected readonly weekdayNames = computed(() => this.weekDays().filter(this.isShown).map((day) => this.weekdayShort(day)));
  protected readonly weekdayNarrow = computed(() => this.weekDays().map((day) => new Intl.DateTimeFormat(this.locale(), { weekday: 'narrow' }).format(day)));

  protected readonly yearMonths = computed(() => {
    const year = this.date().getFullYear();
    return Array.from({ length: 12 }, (_, m) => {
      const first = new Date(year, m, 1);
      const lead = (first.getDay() - this.weekStartsOn() + 7) % 7;
      const length = new Date(year, m + 1, 0).getDate();
      const days: (Date | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length }, (_, d) => new Date(year, m, d + 1))];
      return { key: `${year}-${m}`, name: new Intl.DateTimeFormat(this.locale(), { month: 'long' }).format(first), days };
    });
  });

  protected readonly agenda = computed(() => {
    const start = startOfDay(this.date());
    return Array.from({ length: this.agendaDays() }, (_, i) => addDays(start, i))
      .map((date) => ({ key: dayKey(date), date, label: new Intl.DateTimeFormat(this.locale(), { weekday: 'short' }).format(date), events: this.eventsOn(date) }))
      .filter((group) => group.events.length);
  });

  protected readonly monthWeeks = computed(() => {
    const first = new Date(this.date().getFullYear(), this.date().getMonth(), 1);
    const start = addDays(first, -((first.getDay() - this.weekStartsOn() + 7) % 7));
    return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)).filter(this.isShown));
  });

  protected readonly title = computed(() => {
    const date = this.date();
    const locale = this.locale();
    if (this.view() === 'month') {
      return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
    }
    if (this.view() === 'day') {
      return new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(date);
    }
    if (this.view() === 'year') {
      return String(date.getFullYear());
    }
    if (this.view() === 'agenda') {
      return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).formatRange(startOfDay(date), addDays(startOfDay(date), this.agendaDays() - 1));
    }
    const start = this.view() === 'days' ? startOfDay(date) : this.weekStart();
    return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).formatRange(start, addDays(start, 6));
  });

  protected readonly hasAllDay = computed(() => this.columns().some((column) => this.allDayIn(column).length));

  /** Timed events of each column, with their place and the lanes they share when they overlap. */
  protected readonly placed = computed<Placed[][]>(() => {
    const ppm = this.ppm();
    const dayStart = this.startHour() * 60;
    const dayEnd = this.endHour() * 60;
    return this.columns().map((column) => {
      const list = this.events()
        .filter((event) => !event.allDay && sameDay(event.start, column.date) && (!column.resource || event.resource === column.resource))
        .sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
      const result: Placed[] = [];
      let cluster: { event: CyrCalendarEvent; lane: number }[] = [];
      let clusterEnd = 0;
      const flush = () => {
        const lanes = Math.max(1, ...cluster.map((item) => item.lane + 1));
        for (const { event, lane } of cluster) {
          const from = Math.max(dayStart, minuteOf(event.start));
          const to = Math.min(dayEnd, Math.max(from + 15, minuteOf(event.end) || 24 * 60));
          result.push({ event, top: (from - dayStart) * ppm, height: Math.max(18, (to - from) * ppm - 2), left: lane / lanes, width: 1 / lanes });
        }
        cluster = [];
      };
      for (const event of list) {
        const start = event.start.getTime();
        if (cluster.length && start >= clusterEnd) {
          flush();
        }
        const used = new Set(cluster.filter((item) => item.event.end.getTime() > start).map((item) => item.lane));
        let lane = 0;
        while (used.has(lane)) lane++;
        cluster.push({ event, lane });
        clusterEnd = Math.max(clusterEnd, event.end.getTime());
      }
      flush();
      return result;
    });
  });

  /** The box drawn while choosing time or moving an event. */
  protected readonly preview = computed(() => {
    const drag = this.drag();
    if (!drag || !drag.moved) {
      return null;
    }
    const range = this.dragRange(drag);
    const dayStart = this.startHour() * 60;
    const column = this.columns()[range.column];
    return {
      column: range.column,
      top: (range.start - dayStart) * this.ppm(),
      height: Math.max(18, (range.end - range.start) * this.ppm() - 2),
      label: `${drag.event?.title ? drag.event.title + ' · ' : ''}${this.timeRange(atMinute(column.date, range.start), atMinute(column.date, range.end))}`,
    };
  });

  protected readonly cursorLabel = computed(() => {
    const column = this.columns()[Math.min(this.cursorSlot().column, this.columns().length - 1)];
    if (!column) return '';
    const start = atMinute(column.date, this.startHour() * 60 + this.cursorSlot().row * this.slotMinutes());
    const where = column.resource ? `${column.label}, ` : '';
    return cyrFormat(this.t().slot, `${where}${this.longDate(column.date)}`, this.shortTime(start));
  });

  constructor() {
    afterNextRender(() => {
      const timer = setInterval(() => this.now.set(new Date()), 60_000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
      this.scrollToStart();
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  protected goToday(): void {
    this.date.set(new Date());
  }

  protected shift(by: number): void {
    const date = this.date();
    const view = this.view();
    if (view === 'month') {
      this.date.set(new Date(date.getFullYear(), date.getMonth() + by, 1));
    } else if (view === 'year') {
      this.date.set(new Date(date.getFullYear() + by, date.getMonth(), 1));
    } else {
      const step = view === 'week' || view === 'days' ? 7 : view === 'agenda' ? this.agendaDays() : 1;
      this.date.set(addDays(date, by * step));
    }
  }

  protected openDay(day: Date): void {
    this.date.set(day);
    if (this.views().includes('day')) {
      this.view.set('day');
    }
  }

  protected selectDay(day: Date): void {
    this.slotSelect.emit({ start: startOfDay(day), end: addDays(startOfDay(day), 1), allDay: true });
  }

  protected isToday(day: Date): boolean {
    return sameDay(day, this.now());
  }

  protected eventsOn(day: Date): CyrCalendarEvent[] {
    return this.events()
      .filter((event) => (event.allDay ? startOfDay(event.start) <= day && day < (sameDay(event.start, event.end) ? addDays(startOfDay(event.end), 1) : event.end) : sameDay(event.start, day)))
      .sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime());
  }

  protected allDayIn(column: Column): CyrCalendarEvent[] {
    return this.eventsOn(column.date).filter((event) => event.allDay && (!column.resource || event.resource === column.resource));
  }

  protected offHours(column: Column): { top: number; height: number }[] {
    const hours = this.businessHours();
    if (!hours) return [];
    const ppm = this.ppm();
    const start = this.startHour();
    const end = this.endHour();
    if (!hours.days.includes(column.date.getDay())) {
      return [{ top: 0, height: (end - start) * 60 * ppm }];
    }
    const blocks = [];
    if (hours.start > start) blocks.push({ top: 0, height: (hours.start - start) * 60 * ppm });
    if (hours.end < end) blocks.push({ top: (hours.end - start) * 60 * ppm, height: (end - hours.end) * 60 * ppm });
    return blocks;
  }

  protected color(event: CyrCalendarEvent): string {
    return event.color ?? 'var(--color-primary)';
  }

  protected tint(event: CyrCalendarEvent): string {
    return `color-mix(in oklab, ${this.color(event)} 18%, var(--color-background))`;
  }

  protected canEdit(event: CyrCalendarEvent): boolean {
    return this.editable() && event.editable !== false && !event.allDay;
  }

  protected context(event: CyrCalendarEvent, compact: boolean): CyrCalendarEventContext {
    return { $implicit: event, time: event.allDay ? this.t().allDay : this.timeRange(event.start, event.end), compact };
  }

  /** What the event does not show on screen: its resource, day and time, read after its visible text. */
  protected eventDetail(event: CyrCalendarEvent): string {
    const resource = this.resources().find((item) => item.id === event.resource)?.name;
    const when = event.allDay ? `${this.longDate(event.start)}, ${this.t().allDay}` : `${this.longDate(event.start)}, ${this.timeRange(event.start, event.end)}`;
    return [resource, when].filter(Boolean).join(', ');
  }

  protected hourLabel(hour: number): string {
    return new Intl.DateTimeFormat(this.locale(), { hour: 'numeric' }).format(new Date(2000, 0, 1, hour));
  }

  protected shortTime(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { hour: 'numeric', minute: '2-digit' }).format(date);
  }

  protected timeRange(start: Date, end: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { hour: 'numeric', minute: '2-digit' }).formatRange(start, end);
  }

  protected longDate(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'long', month: 'long', day: 'numeric' }).format(date);
  }

  private shortDate(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { month: 'short', day: 'numeric' }).format(date);
  }

  private weekdayShort(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'short' }).format(date);
  }

  private weekdayLong(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'long' }).format(date);
  }

  // Pointer

  protected down(event: PointerEvent): void {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const eventEl = target.closest<HTMLElement>('[data-event]');
    const point = this.pointAt(event);
    if (!point) return;
    if (eventEl) {
      const found = this.events().find((item) => String(item.id) === eventEl.dataset['event']);
      if (!found) return;
      if (!this.canEdit(found)) {
        this.drag.set({ kind: 'move', column: point.column, toColumn: point.column, from: point.minute, to: point.minute, event: found, offset: 0, moved: false });
        return;
      }
      const resize = !!target.closest('[data-resize]');
      this.drag.set({ kind: resize ? 'resize' : 'move', column: point.column, toColumn: point.column, from: point.minute, to: point.minute, event: found, offset: point.minute - minuteOf(found.start), moved: false });
    } else {
      const snapped = this.snap(point.minute, 'floor');
      this.drag.set({ kind: 'select', column: point.column, toColumn: point.column, from: snapped, to: snapped, event: undefined, offset: 0, moved: false });
    }
    this.cols()?.nativeElement.setPointerCapture(event.pointerId);
  }

  protected moveDrag(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag) return;
    const point = this.pointAt(event);
    if (!point) return;
    const moved = drag.moved || Math.abs(point.minute - drag.from) >= this.slotMinutes() / 2 || point.column !== drag.column;
    if (drag.event && !this.canEdit(drag.event)) return;
    this.drag.set({ ...drag, to: point.minute, toColumn: drag.kind === 'resize' ? drag.column : point.column, moved });
  }

  protected up(event: PointerEvent): void {
    const drag = this.drag();
    this.drag.set(null);
    if (!drag) return;
    this.cols()?.nativeElement.releasePointerCapture(event.pointerId);
    if (drag.event && !drag.moved) {
      this.eventClick.emit(drag.event);
      return;
    }
    const range = this.dragRange(drag);
    const column = this.columns()[range.column];
    const start = atMinute(column.date, range.start);
    const end = atMinute(column.date, range.end);
    if (drag.kind === 'select') {
      this.slotSelect.emit({ start, end, resource: column.resource, allDay: false });
    } else if (drag.event) {
      this.change(drag.event, start, end, column.resource ?? drag.event.resource);
    }
  }

  private pointAt(event: PointerEvent): { column: number; minute: number } | null {
    const box = this.cols()?.nativeElement.getBoundingClientRect();
    if (!box) return null;
    const count = this.columns().length;
    const column = Math.max(0, Math.min(count - 1, Math.floor(((event.clientX - box.left) / box.width) * count)));
    const minute = this.startHour() * 60 + Math.max(0, Math.min(box.height, event.clientY - box.top)) / this.ppm();
    return { column, minute };
  }

  private snap(minute: number, mode: 'round' | 'floor' = 'round'): number {
    const step = this.slotMinutes() >= 30 ? 15 : this.slotMinutes();
    return (mode === 'floor' ? Math.floor(minute / this.slotMinutes()) * this.slotMinutes() : Math.round(minute / step) * step);
  }

  private dragRange(drag: Drag): { column: number; start: number; end: number } {
    const min = this.startHour() * 60;
    const max = this.endHour() * 60;
    if (drag.kind === 'select') {
      const a = Math.min(drag.from, this.snap(drag.to, 'floor'));
      const b = Math.max(drag.from + this.slotMinutes(), this.snap(drag.to, 'floor') + this.slotMinutes());
      return { column: drag.column, start: Math.max(min, a), end: Math.min(max, b) };
    }
    const event = drag.event!;
    const length = minuteOf(event.end) - minuteOf(event.start);
    if (drag.kind === 'resize') {
      const end = Math.max(minuteOf(event.start) + 15, Math.min(max, this.snap(drag.to)));
      return { column: drag.column, start: minuteOf(event.start), end };
    }
    const start = Math.max(min, Math.min(max - length, this.snap(drag.to - drag.offset)));
    return { column: drag.toColumn, start, end: start + length };
  }

  private change(event: CyrCalendarEvent, start: Date, end: Date, resource?: string): void {
    if (start.getTime() === event.start.getTime() && end.getTime() === event.end.getTime() && resource === event.resource) return;
    this.eventChange.emit({ event, start, end, resource });
    this.announcement.set(cyrFormat(this.t().moved, event.title, `${this.longDate(start)}, ${this.timeRange(start, end)}`));
  }

  // Keyboard

  protected cursorKey(event: KeyboardEvent): void {
    const rows = ((this.endHour() - this.startHour()) * 60) / this.slotMinutes();
    const { column, row } = this.cursorSlot();
    const moves: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (moves[event.key]) {
      event.preventDefault();
      const [dc, dr] = moves[event.key];
      this.cursorSlot.set({ column: Math.max(0, Math.min(this.columns().length - 1, column + dc)), row: Math.max(0, Math.min(rows - 1, row + dr)) });
      this.scrollCursorIntoView();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      this.cursorSlot.set({ column, row: event.key === 'Home' ? 0 : rows - 1 });
      this.scrollCursorIntoView();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const target = this.columns()[column];
      const start = atMinute(target.date, this.startHour() * 60 + row * this.slotMinutes());
      this.slotSelect.emit({ start, end: new Date(start.getTime() + this.slotMinutes() * 60_000), resource: target.resource, allDay: false });
    }
  }

  protected eventKey(event: KeyboardEvent, item: CyrCalendarEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.eventClick.emit(item);
      return;
    }
    if (!event.altKey || !this.canEdit(item)) return;
    const step = this.slotMinutes() >= 30 ? 15 : this.slotMinutes();
    let start = item.start;
    let end = item.end;
    let resource = item.resource;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const by = (event.key === 'ArrowUp' ? -step : step) * 60_000;
      if (event.shiftKey) {
        end = new Date(Math.max(start.getTime() + step * 60_000, end.getTime() + by));
      } else {
        start = new Date(start.getTime() + by);
        end = new Date(end.getTime() + by);
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const by = event.key === 'ArrowLeft' ? -1 : 1;
      if (this.view() === 'day' && this.resources().length) {
        const index = this.resources().findIndex((r) => r.id === item.resource) + by;
        if (index < 0 || index >= this.resources().length) return;
        resource = this.resources()[index].id;
      } else {
        start = new Date(start.getTime() + by * DAY_MS);
        end = new Date(end.getTime() + by * DAY_MS);
      }
    } else {
      return;
    }
    event.preventDefault();
    if (minuteOf(start) < this.startHour() * 60 || (minuteOf(end) || 1440) > this.endHour() * 60) return;
    this.change(item, start, end, resource);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-event="${item.id}"]`)?.focus(), { injector: this.injector });
  }

  private readonly injector = inject(Injector);

  protected monthKey(event: KeyboardEvent, day: Date): void {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = addDays(day, moves[event.key]);
    this.cursorDay.set(next);
    if (next.getMonth() !== this.date().getMonth()) {
      this.date.set(next);
    }
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${dayKey(next)}"]`)?.focus(), { injector: this.injector });
  }

  private scrollCursorIntoView(): void {
    afterNextRender(() => this.cursorEl()?.nativeElement.scrollIntoView({ block: 'nearest' }), { injector: this.injector });
  }

  private scrollToStart(): void {
    const scroller = this.scroller()?.nativeElement;
    const now = this.nowMinute();
    if (scroller && now > this.startHour() * 60) {
      scroller.scrollTop = Math.max(0, (now - this.startHour() * 60 - 60) * this.ppm());
    }
  }
}
