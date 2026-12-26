import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { LucideBell, LucideClock, LucideEllipsisVertical, LucideMail, LucidePencil, LucidePlus, LucideRepeat, LucideStethoscope, LucideTrash2, LucideUser, LucideX } from '@lucide/angular';
import {
  ConfirmationService,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCalendarComponent,
  CyrCheckboxComponent,
  CyrConfirmDialogComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrPopoverComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrCalendarEvent,
  type CyrCalendarEventChange,
  type CyrCalendarSlot,
  type CyrCalendarView,
} from '@ui';

type Status = 'Booked' | 'Checked in' | 'No-show';
type Repeat = 'none' | 'weekly' | 'biweekly' | 'monthly';

interface Reminder {
  id: number;
  method: 'Text' | 'Email';
  amount: number | null;
  unit: 'minutes' | 'hours' | 'days';
}

interface Visit {
  type: string;
  status: Status;
  notes: string;
  reminders: Reminder[];
  series?: number;
}

interface Practitioner {
  id: string;
  name: string;
  role: string;
  color: string;
}

interface Editor {
  id: string | number | null;
  patient: string;
  type: string;
  resource: string;
  day: Date | null;
  from: number;
  to: number;
  repeat: Repeat;
  notes: string;
  reminders: Reminder[];
}

type Appointment = CyrCalendarEvent<Visit>;

const KEY = 'calendar-week';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const DRAFT = 'draft';
const LAST_END = 1140;

const PRACTITIONERS: Practitioner[] = [
  { id: 'lee', name: 'Dr. Lee', role: 'Physiotherapist', color: '#2563eb' },
  { id: 'patel', name: 'Dr. Patel', role: 'Sports medicine', color: '#059669' },
  { id: 'rossi', name: 'M. Rossi', role: 'Massage therapist', color: '#d97706' },
];

const TYPES = [
  { name: 'First visit', minutes: 60 },
  { name: 'Follow-up', minutes: 30 },
  { name: 'Sports massage', minutes: 45 },
  { name: 'Shockwave therapy', minutes: 30 },
];

const PATIENTS = ['Ana Torres', 'Ben Okoro', 'Chloé Martin', 'Dev Shah', 'Eva Lind', 'Farid Haddad', 'Grace Kim', 'Hugo Silva', 'Iris Novak', 'Jon Berg'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'last'];

const clock = (minute: number) => `${Math.floor(minute / 60) % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${minute < 720 ? 'AM' : 'PM'}`;
const minuteOf = (date: Date) => date.getHours() * 60 + date.getMinutes();
const at = (day: Date, minute: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
/** The same weekday some months later, as the second Tuesday or the last Friday; a fifth one is the last. */
const sameWeekday = (date: Date, months: number) => {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1, 0, minuteOf(date));
  const day = 1 + ((date.getDay() - first.getDay() + 7) % 7) + Math.floor((date.getDate() - 1) / 7) * 7;
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(day > lastDay ? day - 7 : day);
  return first;
};
const overlaps = (a: { start: Date; end: Date }, b: { start: Date; end: Date }) => a.start < b.end && b.start < a.end;
const defaultReminders = (): Reminder[] => [{ id: 1, method: 'Text', amount: 1, unit: 'days' }];

/** Builds a week of visits around today, so the calendar always has something to show. */
const seed = (): Appointment[] => {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const plan: [number, string, number, number, number][] = [
    [0, 'lee', 540, 0, 60], [0, 'patel', 600, 1, 30], [0, 'rossi', 840, 2, 45],
    [1, 'lee', 510, 3, 30], [1, 'lee', 660, 4, 30], [1, 'patel', 780, 5, 60], [1, 'rossi', 960, 6, 45],
    [2, 'lee', 570, 7, 30], [2, 'patel', 570, 8, 30], [2, 'rossi', 600, 9, 45], [2, 'lee', 900, 0, 30],
    [3, 'patel', 480, 1, 60], [3, 'lee', 720, 2, 30], [3, 'rossi', 1020, 3, 45],
    [4, 'lee', 540, 4, 30], [4, 'patel', 690, 5, 30], [4, 'rossi', 780, 6, 45], [4, 'lee', 990, 7, 60],
  ];
  return plan.map(([day, who, minute, patient, minutes], index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day);
    return {
      id: index + 1,
      title: PATIENTS[patient],
      start: at(date, minute),
      end: at(date, minute + minutes),
      resource: who,
      color: PRACTITIONERS.find((item) => item.id === who)!.color,
      data: { type: TYPES.find((item) => item.minutes === minutes)?.name ?? 'Follow-up', status: 'Booked', notes: '', reminders: defaultReminders() },
    };
  });
};

/**
 * The schedule of a clinic, worked like a desktop calendar: a quick card on free time to book with a
 * name, a card on each visit with edit, delete, a reminder and more actions, and a full editor for the
 * day, start and end, practitioner, repetition, reminders and notes. Visits also move and resize on the
 * grid, always checked against double booking, and the day view shows a column per practitioner.
 */
@Component({
  selector: 'app-calendar-week-block',
  imports: [
    LucideBell,
    LucideClock,
    LucideEllipsisVertical,
    LucideMail,
    LucidePencil,
    LucidePlus,
    LucideRepeat,
    LucideStethoscope,
    LucideTrash2,
    LucideUser,
    LucideX,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCalendarComponent,
    CyrCheckboxComponent,
    CyrConfirmDialogComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrPopoverComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside class="grid content-start gap-5">
        <div>
          <h2 class="text-xl font-semibold">Schedule</h2>
          <p class="text-sm text-muted-foreground">Riverside Physio · {{ todayCount() }} visits today</p>
        </div>
        <cyr-button [fluid]="true" (pressed)="openEditor(null)"><svg lucidePlus size="16" aria-hidden="true" />New appointment</cyr-button>
        <fieldset class="grid gap-2">
          <legend class="mb-1 text-sm font-medium">Practitioners</legend>
          @for (person of practitioners; track person.id) {
            <cyr-checkbox [value]="shown().includes(person.id)" (valueChange)="toggle(person.id, $event)">
              <span class="flex items-center gap-2 text-sm">
                <span class="size-2.5 rounded-full" [style.background]="person.color" aria-hidden="true"></span>
                <span>{{ person.name }} <span class="text-muted-foreground">· {{ person.role }}</span></span>
              </span>
            </cyr-checkbox>
          }
        </fieldset>
        <p class="text-xs text-muted-foreground">Click or drag on free time to book. Click a visit to see or change it, or drag it.</p>
      </aside>

      <cyr-calendar
        class="min-w-0"
        height="38rem"
        [editable]="true"
        [startHour]="7"
        [endHour]="19"
        [weekStartsOn]="1"
        [businessHours]="hours"
        [events]="visible()"
        [resources]="view() === 'day' ? resources() : []"
        [(view)]="view"
        [(date)]="date"
        (slotSelect)="quickCreate($event)"
        (eventClick)="quickView($event)"
        (eventChange)="move($event)"
      >
        <ng-template #event let-visit let-time="time" let-compact="compact">
          <span class="truncate font-medium" [class.italic]="visit.id === draftId">{{ visit.title }}</span>
          @if (!compact) {
            <span class="truncate">{{ time }}{{ visit.data?.type ? ' · ' + visit.data.type : '' }}</span>
          }
          @if (visit.data?.status && visit.data.status !== 'Booked') {
            <span class="truncate text-[0.65rem] font-semibold uppercase tracking-wide" [class.text-green-700]="visit.data.status === 'Checked in'" [class.text-destructive]="visit.data.status === 'No-show'">{{ visit.data.status }}</span>
          }
        </ng-template>
      </cyr-calendar>
    </div>

    <cyr-popover #createCard ariaLabel="New appointment" (onHide)="dropDraft()">
      <form class="relative grid w-80 max-w-[calc(100vw-2rem)] gap-3 pt-10" novalidate (submit)="saveQuick($event)">
        <cyr-input-text ariaLabel="Patient" placeholder="Patient name" [invalid]="quickTried() && !editor().patient.trim()" invalidText="Enter the patient's name." [value]="editor().patient" (valueChange)="patch({ patient: $event })" />
        <p class="flex items-start gap-2 text-sm"><svg lucideClock size="16" class="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />{{ editorWhen() }}</p>
        <p class="flex items-center gap-2 text-sm"><svg lucideUser size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ nameOf(editor().resource) }} · {{ editor().type }}</p>
        @if (clash(); as other) {
          <p class="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300" role="alert">{{ nameOf(editor().resource) }} already sees {{ other.title }} then.</p>
        }
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="moreOptions()">More options</cyr-button>
          <cyr-button type="submit" [disabled]="!!clash()">Save</cyr-button>
        </div>
        <cyr-button class="absolute right-0 top-0" size="icon" variant="ghost" ariaLabel="Close" (pressed)="createCard.hide()"><svg lucideX size="16" /></cyr-button>
      </form>
    </cyr-popover>

    <cyr-popover #viewCard [ariaLabel]="selected()?.title ?? 'Appointment'">
      @if (selected(); as visit) {
        <div class="grid w-80 max-w-[calc(100vw-2rem)] gap-3">
          <div class="flex justify-end gap-1">
            <cyr-button size="icon" variant="ghost" ariaLabel="Edit appointment" (pressed)="editSelected()"><svg lucidePencil size="16" /></cyr-button>
            <cyr-button size="icon" variant="ghost" ariaLabel="Delete appointment" (pressed)="remove(visit)"><svg lucideTrash2 size="16" /></cyr-button>
            <cyr-button size="icon" variant="ghost" ariaLabel="Send a reminder now" (pressed)="remindNow(visit)"><svg lucideMail size="16" /></cyr-button>
            <cyr-button size="icon" variant="ghost" ariaLabel="More actions" ariaHaspopup="menu" (pressed)="moreMenu.toggle($event)"><svg lucideEllipsisVertical size="16" /></cyr-button>
            <cyr-button size="icon" variant="ghost" ariaLabel="Close" (pressed)="viewCard.hide()"><svg lucideX size="16" /></cyr-button>
          </div>
          <div class="flex gap-3">
            <span class="mt-1.5 size-3 shrink-0 rounded" [style.background]="visit.color" aria-hidden="true"></span>
            <div class="min-w-0">
              <p class="text-lg font-medium">{{ visit.title }}</p>
              <p class="text-sm text-muted-foreground">{{ when(visit) }}</p>
              @if (visit.data!.series) { <p class="flex items-center gap-1 text-sm text-muted-foreground"><svg lucideRepeat size="12" aria-hidden="true" />Repeats, {{ seriesCount(visit) }} visits</p> }
            </div>
          </div>
          <p class="flex items-center gap-3 text-sm"><svg lucideStethoscope size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ visit.data!.type }} with {{ nameOf(visit.resource!) }}</p>
          @for (reminder of visit.data!.reminders; track reminder.id) {
            <p class="flex items-center gap-3 text-sm"><svg lucideBell size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ reminderText(reminder) }}</p>
          }
          @if (visit.data!.notes) {
            <p class="rounded-md bg-muted px-3 py-2 text-sm">{{ visit.data!.notes }}</p>
          }
          <p class="flex items-center gap-2 text-sm">Status <cyr-badge size="sm" [severity]="visit.data!.status === 'Checked in' ? 'success' : visit.data!.status === 'No-show' ? 'danger' : 'info'" [value]="visit.data!.status" /></p>
        </div>
      }
    </cyr-popover>
    <cyr-menu #moreMenu popup ariaLabel="More actions" [items]="moreItems()" />

    <cyr-dialog width="44rem" [header]="editor().id === null ? 'New appointment' : 'Edit appointment'" [(visible)]="editing">
      <form class="grid gap-5" novalidate (submit)="saveEditor($event)">
        <cyr-input-text label="Patient" [invalid]="editorTried() && !editor().patient.trim()" invalidText="Enter the patient's name." [value]="editor().patient" (valueChange)="patch({ patient: $event })" />
        <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8.5rem_auto_8.5rem] sm:items-end">
          <cyr-datepicker label="Day" [value]="editor().day" (valueChange)="patch({ day: $event })" />
          <cyr-select label="Start" optionLabel="label" optionValue="value" [options]="times" [value]="editor().from" (valueChange)="setFrom($event)" />
          <span class="hidden pb-2.5 text-sm text-muted-foreground sm:block" aria-hidden="true">to</span>
          <cyr-select label="End" optionLabel="label" optionValue="value" [options]="endTimes()" [value]="editor().to" (valueChange)="patch({ to: $event })" />
        </div>
        <cyr-select class="sm:max-w-sm" label="Repeat" optionLabel="label" optionValue="value" [options]="repeatOptions()" [disabled]="editor().id !== null" [helpText]="editor().id !== null ? 'To repeat, book a new appointment.' : editor().repeat === 'none' ? '' : 'Books the next 6 visits. Dates already taken are skipped.'" [value]="editor().repeat" (valueChange)="patch({ repeat: $event })" />

        <div class="grid gap-4 sm:grid-cols-2">
          <cyr-select label="Visit" optionLabel="label" optionValue="name" [options]="typeOptions" [value]="editor().type" (valueChange)="setType($event)" />
          <cyr-select label="Practitioner" optionLabel="name" optionValue="id" [options]="practitioners" [value]="editor().resource" (valueChange)="patch({ resource: $event })" />
        </div>

        <fieldset class="grid gap-2">
          <legend class="mb-1 text-sm font-medium">Reminders to the patient</legend>
          @for (reminder of editor().reminders; track reminder.id; let i = $index) {
            <div class="flex flex-wrap items-center gap-2">
              <cyr-select class="w-28" size="sm" [ariaLabel]="'Reminder ' + (i + 1) + ', how'" [options]="methods" [value]="reminder.method" (valueChange)="patchReminder(reminder.id, { method: $event })" />
              <cyr-input-number class="w-20" size="sm" [ariaLabel]="'Reminder ' + (i + 1) + ', amount'" [min]="1" [max]="60" [value]="reminder.amount" (valueChange)="patchReminder(reminder.id, { amount: $event })" />
              <cyr-select class="w-28" size="sm" [ariaLabel]="'Reminder ' + (i + 1) + ', unit'" [options]="units" [value]="reminder.unit" (valueChange)="patchReminder(reminder.id, { unit: $event })" />
              <span class="text-sm text-muted-foreground">before</span>
              <cyr-button size="icon" variant="ghost" [ariaLabel]="'Remove reminder ' + (i + 1)" (pressed)="removeReminder(reminder.id)"><svg lucideX size="16" /></cyr-button>
            </div>
          }
          @if (editor().reminders.length < 3) {
            <div><cyr-button size="sm" variant="ghost" (pressed)="addReminder()"><svg lucidePlus size="14" aria-hidden="true" />Add reminder</cyr-button></div>
          }
        </fieldset>

        <cyr-textarea label="Notes for the practitioner" [rows]="3" [value]="editor().notes" (valueChange)="patch({ notes: $event })" />

        @if (editorError(); as error) {
          <p class="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300" role="alert">{{ error }}</p>
        }
        <div class="flex flex-wrap justify-between gap-2">
          @if (editor().id !== null) {
            <cyr-button variant="ghost" (pressed)="removeById(editor().id!)"><svg lucideTrash2 size="16" aria-hidden="true" />Delete</cyr-button>
          } @else {
            <span></span>
          }
          <div class="flex gap-2">
            <cyr-button variant="ghost" (pressed)="editing.set(false)">Cancel</cyr-button>
            <cyr-button type="submit" [disabled]="!!editorError()">Save</cyr-button>
          </div>
        </div>
      </form>
    </cyr-dialog>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class CalendarWeekBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly createCard = viewChild.required<CyrPopoverComponent>('createCard');
  private readonly viewCard = viewChild.required<CyrPopoverComponent>('viewCard');

  protected readonly key = KEY;
  protected readonly draftId = DRAFT;
  protected readonly practitioners = PRACTITIONERS;
  protected readonly methods = ['Text', 'Email'];
  protected readonly units = ['minutes', 'hours', 'days'];
  protected readonly typeOptions = TYPES.map((type) => ({ name: type.name, label: `${type.name} · ${type.minutes} min` }));
  protected readonly times = Array.from({ length: 47 }, (_, i) => 420 + i * 15).map((value) => ({ value, label: clock(value) }));
  protected readonly hours = { days: [1, 2, 3, 4, 5], start: 8, end: 18 };

  protected readonly events = signal<Appointment[]>(seed());
  protected readonly view = signal<CyrCalendarView>(typeof window !== 'undefined' && window.innerWidth < 768 ? 'day' : 'week');
  protected readonly date = signal(new Date());
  protected readonly shown = signal(PRACTITIONERS.map((person) => person.id));
  protected readonly selectedId = signal<string | number | null>(null);
  protected readonly editing = signal(false);
  protected readonly editorTried = signal(false);
  protected readonly quickTried = signal(false);
  protected readonly editor = signal<Editor>(this.blank());
  private sequence = 1000;

  protected readonly visible = computed(() => this.events().filter((event) => this.shown().includes(event.resource!)));
  protected readonly resources = computed(() => PRACTITIONERS.filter((person) => this.shown().includes(person.id)));
  protected readonly selected = computed(() => this.events().find((event) => event.id === this.selectedId()) ?? null);
  protected readonly todayCount = computed(() => this.events().filter((event) => event.id !== DRAFT && event.start.toDateString() === new Date().toDateString()).length);
  protected readonly endTimes = computed(() => [...this.times, { value: LAST_END, label: clock(LAST_END) }].filter((time) => time.value > this.editor().from));

  protected readonly editorRange = computed(() => {
    const { day, from, to } = this.editor();
    const base = day ?? new Date();
    return { start: at(base, from), end: at(base, to) };
  });

  protected readonly editorWhen = computed(() => {
    const { start, end } = this.editorRange();
    return `${start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · ${clock(minuteOf(start))} – ${clock(minuteOf(end))}`;
  });

  protected readonly clash = computed(() => {
    const range = this.editorRange();
    const { id, resource } = this.editor();
    return this.events().find((event) => event.id !== DRAFT && event.id !== id && event.resource === resource && overlaps(event, range)) ?? null;
  });

  protected readonly editorError = computed(() => {
    const { from, to } = this.editor();
    if (to <= from) return 'The end must be after the start.';
    const other = this.clash();
    return other ? `${this.nameOf(this.editor().resource)} already sees ${other.title} at that time.` : '';
  });

  protected readonly repeatOptions = computed(() => {
    const day = this.editor().day ?? new Date();
    const weekday = day.toLocaleDateString('en-US', { weekday: 'long' });
    const nth = ORDINALS[Math.min(4, Math.floor((day.getDate() - 1) / 7))];
    return [
      { value: 'none', label: 'Does not repeat' },
      { value: 'weekly', label: `Weekly on ${weekday}` },
      { value: 'biweekly', label: `Every 2 weeks on ${weekday}` },
      { value: 'monthly', label: `Monthly on the ${nth} ${weekday}` },
    ];
  });

  protected readonly moreItems = computed(() => {
    const visit = this.selected();
    if (!visit) return [];
    return [
      { label: 'Duplicate next week', icon: 'copy', command: () => this.duplicate(visit) },
      { label: 'Print', icon: 'file', command: () => this.notify('Sent to the printer', `${visit.title}, ${this.when(visit)}`) },
      { separator: true },
      { label: 'Mark as checked in', icon: 'circle-check', disabled: visit.data!.status === 'Checked in', command: () => this.setStatus(visit, 'Checked in') },
      { label: 'Mark as no-show', icon: 'times', disabled: visit.data!.status === 'No-show', command: () => this.setStatus(visit, 'No-show') },
      { label: 'Back to booked', icon: 'undo', visible: visit.data!.status !== 'Booked', command: () => this.setStatus(visit, 'Booked') },
    ];
  });

  protected nameOf(id: string): string {
    return PRACTITIONERS.find((person) => person.id === id)?.name ?? '';
  }

  protected when(event: { start: Date; end: Date }): string {
    const day = event.start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return `${day} · ${clock(minuteOf(event.start))} – ${clock(minuteOf(event.end))}`;
  }

  protected reminderText(reminder: Reminder): string {
    const amount = reminder.amount ?? 1;
    const unit = amount === 1 ? reminder.unit.slice(0, -1) : reminder.unit;
    return `${reminder.method} ${amount} ${unit} before`;
  }

  protected seriesCount(visit: Appointment): number {
    return this.events().filter((event) => event.data?.series === visit.data?.series).length;
  }

  protected toggle(id: string, on: boolean): void {
    this.shown.update((list) => (on ? [...list, id] : list.filter((item) => item !== id)));
  }

  protected patch(change: Partial<Editor>): void {
    this.editor.update((value) => ({ ...value, ...change }));
    if (this.editor().id === null && !this.editing()) this.syncDraft();
  }

  protected setFrom(from: number): void {
    const length = this.editor().to - this.editor().from;
    this.patch({ from, to: Math.min(LAST_END, from + Math.max(15, length)) });
  }

  protected setType(type: string): void {
    const minutes = TYPES.find((item) => item.name === type)?.minutes ?? 30;
    this.patch({ type, to: Math.min(LAST_END, this.editor().from + minutes) });
  }

  protected patchReminder(id: number, change: Partial<Reminder>): void {
    this.editor.update((value) => ({ ...value, reminders: value.reminders.map((item) => (item.id === id ? { ...item, ...change } : item)) }));
  }

  protected addReminder(): void {
    this.editor.update((value) => ({ ...value, reminders: [...value.reminders, { id: ++this.sequence, method: 'Email', amount: 2, unit: 'hours' }] }));
  }

  protected removeReminder(id: number): void {
    this.editor.update((value) => ({ ...value, reminders: value.reminders.filter((item) => item.id !== id) }));
  }

  // Quick card on free time

  protected quickCreate(slot: CyrCalendarSlot): void {
    if (slot.allDay) {
      this.openEditor(null, { day: slot.start });
      return;
    }
    const minutes = Math.round((slot.end.getTime() - slot.start.getTime()) / 60_000);
    const type = TYPES.find((item) => item.minutes === minutes)?.name ?? (minutes >= 60 ? 'First visit' : 'Follow-up');
    this.quickTried.set(false);
    this.editor.set({ ...this.blank(), day: slot.start, from: minuteOf(slot.start), to: minuteOf(slot.end), resource: slot.resource ?? this.shown()[0] ?? 'lee', type });
    this.syncDraft();
    setTimeout(() => this.createCard().show(undefined, document.querySelector<HTMLElement>(`[data-event="${DRAFT}"]`)));
  }

  protected saveQuick(event: Event): void {
    event.preventDefault();
    this.quickTried.set(true);
    if (!this.editor().patient.trim() || this.clash()) return;
    this.commit();
    this.createCard().hide();
  }

  protected moreOptions(): void {
    this.editorTried.set(false);
    this.editing.set(true);
    this.createCard().hide();
  }

  protected dropDraft(): void {
    this.events.update((list) => list.filter((event) => event.id !== DRAFT));
  }

  private syncDraft(): void {
    const { start, end } = this.editorRange();
    const person = PRACTITIONERS.find((item) => item.id === this.editor().resource)!;
    const draft: Appointment = { id: DRAFT, title: this.editor().patient.trim() || '(New appointment)', start, end, resource: person.id, color: person.color, editable: false };
    this.events.update((list) => [...list.filter((event) => event.id !== DRAFT), draft]);
  }

  // Card on a visit

  protected quickView(event: CyrCalendarEvent): void {
    if (event.id === DRAFT) return;
    this.selectedId.set(event.id);
    setTimeout(() => this.viewCard().show(undefined, document.querySelector<HTMLElement>(`[data-event="${event.id}"]`) ?? document.activeElement));
  }

  protected editSelected(): void {
    const visit = this.selected();
    this.viewCard().hide();
    if (visit) this.openEditor(visit);
  }

  protected remindNow(visit: Appointment): void {
    this.viewCard().hide();
    this.notify('Reminder sent', `${visit.title} got a text about ${this.when(visit)}.`);
  }

  protected remove(visit: Appointment): void {
    this.viewCard().hide();
    // The card is gone, so the focus goes back to the visit in the calendar.
    this.removeById(visit.id, document.querySelector<HTMLElement>(`[data-event="${visit.id}"]`));
  }

  protected removeById(id: string | number, target?: HTMLElement | null): void {
    const visit = this.events().find((event) => event.id === id);
    if (!visit) return;
    this.confirmation.confirm({
      key: KEY,
      target: target ?? undefined,
      header: 'Delete this appointment?',
      message: `${visit.title}, ${this.when(visit)}. The patient gets a text with a link to book again.`,
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => {
        this.events.update((list) => list.filter((event) => event.id !== id));
        this.editing.set(false);
        this.notify('Appointment deleted', `${visit.title} gets a text with a link to book again.`, 'info');
      },
    });
  }

  private duplicate(visit: Appointment): void {
    this.viewCard().hide();
    const start = new Date(visit.start.getTime() + 7 * 86_400_000);
    this.openEditor(null, { patient: visit.title, type: visit.data!.type, resource: visit.resource!, day: start, from: minuteOf(visit.start), to: minuteOf(visit.end), notes: visit.data!.notes });
  }

  private setStatus(visit: Appointment, status: Status): void {
    this.events.update((list) => list.map((event) => (event.id === visit.id ? { ...event, data: { ...event.data!, status } } : event)));
  }

  // Full editor

  protected openEditor(visit: Appointment | null, preset: Partial<Editor> = {}): void {
    this.editorTried.set(false);
    this.dropDraft();
    if (visit) {
      this.editor.set({
        id: visit.id,
        patient: visit.title,
        type: visit.data!.type,
        resource: visit.resource!,
        day: visit.start,
        from: minuteOf(visit.start),
        to: minuteOf(visit.end),
        repeat: 'none',
        notes: visit.data!.notes,
        reminders: visit.data!.reminders.map((item) => ({ ...item })),
      });
    } else {
      this.editor.set({ ...this.blank(), resource: this.shown()[0] ?? 'lee', ...preset });
    }
    this.editing.set(true);
  }

  protected saveEditor(event: Event): void {
    event.preventDefault();
    this.editorTried.set(true);
    if (!this.editor().patient.trim() || this.editorError()) return;
    this.commit();
    this.editing.set(false);
  }

  private commit(): void {
    const value = this.editor();
    const person = PRACTITIONERS.find((item) => item.id === value.resource)!;
    const range = this.editorRange();
    const patient = value.patient.trim();
    const data = (status: Status, series?: number): Visit => ({ type: value.type, status, notes: value.notes, reminders: value.reminders, series });
    this.dropDraft();

    if (value.id !== null) {
      this.events.update((list) =>
        list.map((item) => (item.id === value.id ? { ...item, title: patient, ...range, resource: person.id, color: person.color, data: data(item.data!.status, item.data!.series) } : item)),
      );
      this.notify('Appointment updated', `${patient}, ${this.when(range)}. The patient is told by text.`);
      return;
    }

    const starts = [range.start];
    if (value.repeat !== 'none') {
      for (let i = 1; i < 6; i++) {
        if (value.repeat === 'monthly') {
          starts.push(sameWeekday(range.start, i));
          continue;
        }
        const next = new Date(range.start);
        next.setDate(next.getDate() + i * (value.repeat === 'weekly' ? 7 : 14));
        starts.push(next);
      }
    }
    const length = range.end.getTime() - range.start.getTime();
    const series = value.repeat === 'none' ? undefined : ++this.sequence;
    let skipped = 0;
    const created: Appointment[] = [];
    for (const start of starts) {
      const slot = { start, end: new Date(start.getTime() + length) };
      if (this.events().some((item) => item.resource === person.id && overlaps(item, slot))) {
        skipped++;
        continue;
      }
      created.push({ id: ++this.sequence, title: patient, ...slot, resource: person.id, color: person.color, data: data('Booked', series) });
    }
    this.events.update((list) => [...list, ...created]);
    this.notify(
      created.length > 1 ? `${created.length} appointments booked` : 'Appointment booked',
      `${patient} with ${person.name}${skipped ? `. ${skipped} dates were taken and skipped.` : '. A confirmation text was sent.'}`,
    );
  }

  protected move(change: CyrCalendarEventChange): void {
    const resource = change.resource ?? change.event.resource;
    const other = this.events().find((event) => event.id !== change.event.id && event.id !== DRAFT && event.resource === resource && overlaps(event, change));
    if (other) {
      this.notify('That time is taken', `${this.nameOf(resource!)} already sees ${other.title} then.`, 'danger');
      return;
    }
    const color = PRACTITIONERS.find((item) => item.id === resource)?.color;
    this.events.update((list) => list.map((event) => (event.id === change.event.id ? { ...event, start: change.start, end: change.end, resource, color } : event)));
    this.notify('Appointment moved', `${change.event.title}, ${this.when(change)}. The patient is told by text.`);
  }

  private blank(): Editor {
    return { id: null, patient: '', type: 'Follow-up', resource: 'lee', day: new Date(), from: 540, to: 570, repeat: 'none', notes: '', reminders: defaultReminders() };
  }

  private notify(title: string, description: string, severity: 'success' | 'info' | 'danger' = 'success'): void {
    this.toasts.show({ key: KEY, title, description, severity, life: 4000 });
  }
}
