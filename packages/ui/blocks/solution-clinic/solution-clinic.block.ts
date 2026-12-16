import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  LucideCalendarDays,
  LucideCalendarPlus,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideFileText,
  LucideHouse,
  LucideMessageSquare,
  LucideSettings,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCalendarComponent,
  CyrCheckboxComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarFooterComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrCalendarEvent,
  type CyrCalendarEventChange,
  type CyrCalendarSlot,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

type Status = 'Booked' | 'Waiting' | 'In room' | 'Done' | 'No-show';

interface Visit {
  patient: string;
  type: string;
  status: Status;
  /** Minute of the day the patient checked in. */
  arrived?: number;
  /** Minute of the day the patient went in. */
  called?: number;
  balance: number;
}

type Entry = { event: CyrCalendarEvent<Visit>; visit: Visit };

const ROOMS = [
  { id: 'lee', name: 'Dr. Lee' },
  { id: 'patel', name: 'Dr. Patel' },
  { id: 'rossi', name: 'M. Rossi' },
];
const COLORS: Record<string, string> = { lee: '#2563eb', patel: '#059669', rossi: '#d97706' };
const TYPES = [
  { label: 'Follow-up, 30 min', value: 'Follow-up', minutes: 30, copay: 25 },
  { label: 'First visit, 60 min', value: 'First visit', minutes: 60, copay: 40 },
  { label: 'Sports massage, 45 min', value: 'Sports massage', minutes: 45, copay: 0 },
  { label: 'Shockwave therapy, 30 min', value: 'Shockwave therapy', minutes: 30, copay: 15 },
];
const SEVERITY: Record<Status, 'secondary' | 'warn' | 'info' | 'success' | 'danger'> = { Booked: 'secondary', Waiting: 'warn', 'In room': 'info', Done: 'success', 'No-show': 'danger' };
const ICONS: Record<string, LucideIcon> = { desk: LucideHouse, schedule: LucideCalendarDays, patients: LucideUsers, messages: LucideMessageSquare, invoices: LucideFileText, settings: LucideSettings };

const today = (minute: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, minute);
};
const minuteOf = (date: Date) => date.getHours() * 60 + date.getMinutes();
const clock = (minute: number) => today(minute).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const PLAN: [string, number, number, string, string, Status, number][] = [
  ['lee', 540, 30, 'Ana Torres', 'Follow-up', 'Done', 0],
  ['patel', 570, 60, 'Ben Okoro', 'First visit', 'Done', 40],
  ['lee', 600, 30, 'Chloé Martin', 'Follow-up', 'Done', 0],
  ['rossi', 630, 45, 'Dev Shah', 'Sports massage', 'In room', 0],
  ['lee', 660, 30, 'Eva Lind', 'Follow-up', 'Waiting', 25],
  ['patel', 690, 30, 'Farid Haddad', 'Shockwave therapy', 'Waiting', 0],
  ['lee', 720, 60, 'Grace Kim', 'First visit', 'Booked', 0],
  ['rossi', 780, 45, 'Hugo Silva', 'Sports massage', 'Booked', 0],
  ['patel', 840, 30, 'Iris Novak', 'Follow-up', 'Booked', 15],
  ['lee', 900, 30, 'Jon Berg', 'Follow-up', 'Booked', 0],
];

const PATIENTS = ['Ana Torres', 'Ben Okoro', 'Chloé Martin', 'Dev Shah', 'Eva Lind', 'Farid Haddad', 'Grace Kim', 'Hugo Silva', 'Iris Novak', 'Jon Berg', 'Kara Diaz', 'Liam Ford'];

/**
 * The front desk of a clinic: the app's sidebar (a drawer on phones); today by practitioner, where any
 * visit opens with the action its state allows (check in, call in, check out, no-show) and can be moved
 * by dragging; the waiting room with how long each patient has waited; who is in a room; copays to
 * collect with the payment method; a patient search; and a new visit booked into a free slot.
 */
@Component({
  selector: 'app-solution-clinic-block',
  imports: [
    LucideCalendarPlus,
    LucideCreditCard,
    LucideDynamicIcon,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCalendarComponent,
    CyrCheckboxComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarFooterComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarNavIconDirective,
    CyrSidebarTriggerComponent,
    CyrToastComponent,
  ],
  host: { class: 'block h-[56rem] overflow-hidden bg-background text-foreground' },
  template: `
    <cyr-sidebar-layout class="h-full">
      <cyr-sidebar ariaLabel="Clinic" width="14rem">
        <cyr-sidebar-header>
          <span class="flex h-10 items-center gap-2 overflow-hidden">
            <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground" aria-hidden="true">R</span>
            <span class="min-w-0 truncate text-sm font-semibold group-data-[collapsed]/sidebar:opacity-0">Riverside Physio</span>
          </span>
        </cyr-sidebar-header>
        <cyr-sidebar-content>
          <cyr-sidebar-group>
            <cyr-sidebar-nav [items]="nav()" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item><svg [lucideIcon]="icon(item)" size="16" /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
        </cyr-sidebar-content>
        <cyr-sidebar-footer>
          <cyr-sidebar-nav [items]="footer" [(activeId)]="active">
            <ng-template cyrSidebarNavIcon let-item><svg [lucideIcon]="icon(item)" size="16" /></ng-template>
          </cyr-sidebar-nav>
          <span class="flex h-10 items-center gap-2 overflow-hidden px-1">
            <cyr-avatar size="sm" initials="JR" class="shrink-0" />
            <span class="min-w-0 group-data-[collapsed]/sidebar:opacity-0"><span class="block truncate text-sm font-medium">Jordan Reyes</span><span class="block truncate text-xs text-muted-foreground">Reception</span></span>
          </span>
        </cyr-sidebar-footer>
      </cyr-sidebar>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
          <cyr-sidebar-trigger />
          <span class="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden="true"></span>
          <span class="truncate text-sm font-medium">Front desk</span>
          <cyr-button class="ms-auto" ariaLabel="New visit" (pressed)="openBooking()"><svg lucideCalendarPlus size="16" aria-hidden="true" /><span class="hidden sm:inline">New visit</span></cyr-button>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <div class="mx-auto grid w-full max-w-6xl gap-6 p-4 sm:p-6">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 class="text-2xl font-semibold tracking-tight">Today</h2>
                <p class="mt-1 text-sm text-muted-foreground">{{ todayText }} · {{ clockText() }} · {{ counts().total }} visits</p>
              </div>
              <div class="relative w-full sm:w-72">
                <form role="search" (submit)="$event.preventDefault()">
                  <cyr-input-text icon="search" ariaLabel="Find a patient" placeholder="Find a patient" [(value)]="query" />
                </form>
                @if (query().trim()) {
                  <ul class="absolute inset-x-0 top-full z-10 mt-1 grid gap-0.5 rounded-lg border border-border bg-background p-1.5 text-sm shadow-lg" aria-label="Patients found" aria-live="polite">
                    @for (result of found(); track result.name) {
                      <li class="flex items-center gap-3 rounded-md px-2 py-1.5">
                        <cyr-avatar size="sm" [initials]="initials(result.name)" />
                        <span class="min-w-0 flex-1"><span class="block truncate font-medium">{{ result.name }}</span><span class="block truncate text-muted-foreground">{{ result.entry ? clock(minuteOf(result.entry.event.start)) + ' with ' + nameOf(result.entry.event.resource!) : 'No visit today' }}</span></span>
                        @if (result.entry?.visit?.status === 'Booked') {
                          <cyr-button size="sm" variant="outline" (pressed)="checkIn(result.entry!.event.id); query.set('')">Check in</cyr-button>
                        } @else if (result.entry) {
                          <cyr-badge size="sm" [severity]="severity[result.entry.visit.status]" [value]="result.entry.visit.status" />
                        } @else {
                          <cyr-button size="sm" variant="outline" (pressed)="openBooking(result.name); query.set('')">Book</cyr-button>
                        }
                      </li>
                    } @empty {
                      <li class="flex items-center justify-between gap-3 px-2 py-1.5 text-muted-foreground">No patient matches “{{ query() }}”.<cyr-button size="sm" variant="outline" (pressed)="openBooking(query()); query.set('')">New patient</cyr-button></li>
                    }
                  </ul>
                }
              </div>
            </div>

            <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
              <div class="bg-background p-4"><dt class="text-sm text-muted-foreground">Seen</dt><dd class="mt-1 text-xl font-semibold tabular-nums">{{ counts().done }}</dd></div>
              <div class="bg-background p-4"><dt class="text-sm text-muted-foreground">In the clinic</dt><dd class="mt-1 text-xl font-semibold tabular-nums">{{ counts().here }}</dd></div>
              <div class="bg-background p-4"><dt class="text-sm text-muted-foreground">Still to come</dt><dd class="mt-1 text-xl font-semibold tabular-nums">{{ counts().booked }}</dd></div>
              <div class="bg-background p-4"><dt class="text-sm text-muted-foreground">Collected today</dt><dd class="mt-1 text-xl font-semibold tabular-nums">\${{ collected() }}</dd></div>
            </dl>

            <div class="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
              <section class="order-2 min-w-0 xl:order-none" aria-labelledby="schedule-title">
                <h3 id="schedule-title" class="mb-3 font-semibold">Schedule</h3>
                <cyr-calendar view="day" height="34rem" [views]="['day']" [toolbar]="false" [editable]="true" [startHour]="8" [endHour]="18" [resources]="rooms" [events]="events()" (eventClick)="openVisit($event)" (eventChange)="move($event)" (slotSelect)="pickSlot($event)">
                  <ng-template #event let-item let-time="time" let-compact="compact">
                    <span class="truncate font-medium">{{ item.title }}</span>
                    @if (!compact) { <span class="truncate">{{ time }} · {{ item.data.status }}</span> }
                  </ng-template>
                </cyr-calendar>
                <p class="mt-2 text-xs text-muted-foreground">Select a visit to check in or out, drag it to another time, or select an empty slot to book.</p>
              </section>

              <div class="grid content-start gap-6">
                <section class="rounded-lg border border-border p-4" aria-labelledby="waiting-title">
                  <h3 id="waiting-title" class="flex items-center justify-between font-semibold">Waiting room <span class="text-xs font-normal text-muted-foreground">{{ waiting().length }} waiting</span></h3>
                  <ul class="mt-3 grid gap-3 text-sm" aria-live="polite">
                    @for (entry of waiting(); track entry.event.id) {
                      @let wait = minute() - (entry.visit.arrived ?? minute());
                      <li class="flex items-center gap-3">
                        <cyr-avatar size="sm" [initials]="initials(entry.visit.patient)" />
                        <span class="min-w-0 flex-1">
                          <span class="block truncate font-medium">{{ entry.visit.patient }}</span>
                          <span class="block truncate" [class]="wait > 15 ? 'text-red-700 dark:text-red-400' : 'text-muted-foreground'">{{ nameOf(entry.event.resource!) }} · waiting {{ wait }} min</span>
                        </span>
                        <cyr-button size="sm" [disabled]="busy(entry.event.resource!)" (pressed)="callIn(entry.event.id)">Call in</cyr-button>
                      </li>
                    } @empty {
                      <li class="text-muted-foreground">Nobody is waiting.</li>
                    }
                  </ul>
                  @if (inRoom().length) {
                    <h4 class="mt-4 border-t border-border pt-3 text-xs font-semibold text-muted-foreground">In a room</h4>
                    <ul class="mt-2 grid gap-3 text-sm">
                      @for (entry of inRoom(); track entry.event.id) {
                        <li class="flex items-center gap-3">
                          <cyr-avatar size="sm" [initials]="initials(entry.visit.patient)" />
                          <span class="min-w-0 flex-1"><span class="block truncate font-medium">{{ entry.visit.patient }}</span><span class="block truncate text-muted-foreground">{{ nameOf(entry.event.resource!) }} · since {{ clock(entry.visit.called ?? minuteOf(entry.event.start)) }}</span></span>
                          <cyr-button size="sm" variant="outline" (pressed)="checkOut(entry.event.id)">Check out</cyr-button>
                        </li>
                      }
                    </ul>
                  }
                </section>

                <section class="rounded-lg border border-border p-4" aria-labelledby="balance-title">
                  <h3 id="balance-title" class="flex items-center justify-between font-semibold">To collect <span class="text-xs font-normal tabular-nums text-muted-foreground">\${{ owed() }}</span></h3>
                  <ul class="mt-3 grid gap-3 text-sm">
                    @for (entry of balances(); track entry.event.id) {
                      <li class="flex items-center justify-between gap-3">
                        <span class="min-w-0"><span class="block truncate font-medium">{{ entry.visit.patient }}</span><span class="block truncate text-muted-foreground">\${{ entry.visit.balance }} copay · {{ entry.visit.status === 'Done' ? 'seen today' : entry.visit.status === 'Booked' ? 'arrives ' + clock(minuteOf(entry.event.start)) : entry.visit.status.toLowerCase() }}</span></span>
                        <cyr-button size="sm" variant="outline" (pressed)="openPayment(entry.event.id)"><svg lucideCreditCard size="14" aria-hidden="true" />Collect</cyr-button>
                      </li>
                    } @empty {
                      <li class="text-muted-foreground">Nothing to collect.</li>
                    }
                  </ul>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </cyr-sidebar-layout>

    <cyr-dialog width="26rem" [header]="selected()?.visit?.patient ?? 'Visit'" [visible]="!!selected()" (visibleChange)="!$event && selectedId.set(null)">
      @if (selected(); as entry) {
        <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
          <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt class="text-muted-foreground">Time</dt><dd>{{ clock(minuteOf(entry.event.start)) }} – {{ clock(minuteOf(entry.event.end)) }}</dd>
            <dt class="text-muted-foreground">With</dt><dd>{{ nameOf(entry.event.resource!) }}</dd>
            <dt class="text-muted-foreground">Visit</dt><dd>{{ entry.visit.type }}</dd>
            <dt class="text-muted-foreground">Status</dt><dd><cyr-badge size="sm" [severity]="severity[entry.visit.status]" [value]="entry.visit.status" /></dd>
            <dt class="text-muted-foreground">Copay</dt><dd>{{ entry.visit.balance ? '$' + entry.visit.balance + ' to collect' : 'Nothing to collect' }}</dd>
          </dl>
          <div class="flex flex-wrap justify-end gap-2">
            @switch (entry.visit.status) {
              @case ('Booked') {
                <cyr-button variant="ghost" (pressed)="noShow(entry.event.id)">Mark no-show</cyr-button>
                <cyr-button (pressed)="checkIn(entry.event.id)">Check in</cyr-button>
              }
              @case ('Waiting') { <cyr-button [disabled]="busy(entry.event.resource!)" (pressed)="callIn(entry.event.id)">Call in</cyr-button> }
              @case ('In room') { <cyr-button (pressed)="checkOut(entry.event.id)">Check out</cyr-button> }
              @default {
                @if (entry.visit.balance) { <cyr-button (pressed)="openPayment(entry.event.id)">Collect \${{ entry.visit.balance }}</cyr-button> }
                @else { <cyr-button variant="outline" (pressed)="selectedId.set(null)">Close</cyr-button> }
              }
            }
          </div>
        </div>
      }
    </cyr-dialog>

    <cyr-dialog width="26rem" header="Collect copay" [visible]="!!paying()" (visibleChange)="!$event && payingId.set(null)">
      @if (paying(); as entry) {
        <form class="grid grid-cols-[minmax(0,1fr)] gap-4" novalidate (submit)="collect($event, entry.event.id)">
          <p class="text-sm"><span class="font-medium">{{ entry.visit.patient }}</span> · {{ entry.visit.type }} with {{ nameOf(entry.event.resource!) }}</p>
          <p class="text-3xl font-semibold tabular-nums">\${{ entry.visit.balance }}<span class="ml-1 text-sm font-normal text-muted-foreground">copay</span></p>
          <cyr-select-button ariaLabel="Payment method" [allowEmpty]="false" [options]="methods" [(value)]="method" />
          <cyr-checkbox label="Email the receipt" [(value)]="emailReceipt" />
          <div class="flex justify-end gap-2">
            <cyr-button variant="ghost" (pressed)="payingId.set(null)">Cancel</cyr-button>
            <cyr-button type="submit">{{ method() === 'Card' ? 'Charge' : 'Record' }} \${{ entry.visit.balance }}</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>

    <cyr-dialog width="28rem" header="New visit" [(visible)]="booking">
      <form class="grid grid-cols-[minmax(0,1fr)] gap-4" novalidate (submit)="book($event)">
        <cyr-select label="Patient" placeholder="Search or type a name" [filter]="true" [editable]="true" [options]="patients" [(value)]="newPatient" />
        <cyr-select label="Visit" optionLabel="label" optionValue="value" [options]="types" [value]="newType()" (valueChange)="newType.set($event); newTime.set(null)" />
        <cyr-select label="With" optionLabel="name" optionValue="id" [options]="rooms" [value]="newRoom()" (valueChange)="newRoom.set($event); newTime.set(null)" />
        <div class="grid gap-2">
          <p id="slot-label" class="text-sm font-medium">Time <span class="font-normal text-muted-foreground">· {{ freeSlots().length }} free today</span></p>
          <div class="h-32 overflow-y-auto rounded-md border border-border p-2">
            @if (freeSlots().length) {
              <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-4" role="group" aria-labelledby="slot-label">
                @for (slot of freeSlots(); track slot.minute) {
                  <cyr-button size="sm" [fluid]="true" [variant]="newTime() === slot.minute ? 'primary' : 'outline'" [ariaPressed]="newTime() === slot.minute" (pressed)="newTime.set(slot.minute)">{{ slot.label }}</cyr-button>
                }
              </div>
            } @else {
              <p class="grid h-full place-items-center text-sm text-muted-foreground">{{ nameOf(newRoom()) }} has no free time left today.</p>
            }
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="booking.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [disabled]="!newPatient().trim() || newTime() === null">Book visit</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-toast key="solution-clinic" />
  `,
})
export class SolutionClinicBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly rooms = ROOMS;
  protected readonly types = TYPES;
  protected readonly patients = PATIENTS;
  protected readonly severity = SEVERITY;
  protected readonly methods = ['Card', 'Cash', 'Insurance'];
  protected readonly clock = clock;
  protected readonly minuteOf = minuteOf;
  protected readonly todayText = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  protected readonly footer: readonly MenuItem[] = [{ id: 'settings', label: 'Settings' }];

  protected readonly active = signal<string | undefined>('desk');
  protected readonly query = signal('');
  /** The time of the example, 11:40 AM, so waiting times read the same any time of day. */
  protected readonly minute = signal(700);
  protected readonly collected = signal(185);
  protected readonly selectedId = signal<string | number | null>(null);
  protected readonly payingId = signal<string | number | null>(null);
  protected readonly method = signal('Card');
  protected readonly emailReceipt = signal(true);
  protected readonly booking = signal(false);
  protected readonly newPatient = signal('');
  protected readonly newType = signal('Follow-up');
  protected readonly newRoom = signal('lee');
  protected readonly newTime = signal<number | null>(null);
  private sequence = PLAN.length;

  protected readonly events = signal<CyrCalendarEvent<Visit>[]>(
    PLAN.map(([room, start, length, patient, type, status, balance], index) => ({
      id: index + 1,
      title: patient,
      start: today(start),
      end: today(start + length),
      resource: room,
      editable: status === 'Booked',
      color: status === 'Done' ? 'var(--color-muted-foreground)' : COLORS[room],
      data: { patient, type, status, balance, arrived: status === 'Waiting' ? (patient === 'Eva Lind' ? 676 : 690) : undefined, called: status === 'In room' ? 632 : undefined },
    })),
  );

  protected readonly entries = computed<Entry[]>(() => this.events().map((event) => ({ event, visit: event.data! })));
  protected readonly waiting = computed(() => this.entries().filter((entry) => entry.visit.status === 'Waiting').sort((a, b) => (a.visit.arrived ?? 0) - (b.visit.arrived ?? 0)));
  protected readonly inRoom = computed(() => this.entries().filter((entry) => entry.visit.status === 'In room'));
  protected readonly balances = computed(() => this.entries().filter((entry) => entry.visit.balance > 0 && entry.visit.status !== 'No-show'));
  protected readonly owed = computed(() => this.balances().reduce((sum, entry) => sum + entry.visit.balance, 0));
  protected readonly selected = computed(() => this.entries().find((entry) => entry.event.id === this.selectedId()) ?? null);
  protected readonly paying = computed(() => this.entries().find((entry) => entry.event.id === this.payingId()) ?? null);
  protected readonly clockText = computed(() => clock(this.minute()));
  protected readonly nav = computed<readonly MenuItem[]>(() => [
    { id: 'desk', label: 'Front desk' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'patients', label: 'Patients' },
    { id: 'messages', label: 'Messages', badge: '2' },
    { id: 'invoices', label: 'Invoices' },
  ]);

  protected readonly counts = computed(() => {
    const list = this.entries();
    const of = (status: Status) => list.filter((entry) => entry.visit.status === status).length;
    return { total: list.length, done: of('Done'), here: of('Waiting') + of('In room'), booked: of('Booked') };
  });

  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return PATIENTS.filter((name) => name.toLowerCase().includes(query))
      .slice(0, 5)
      .map((name) => ({ name, entry: this.entries().find((item) => item.visit.patient === name) }));
  });

  /** Times today, from now on, when the chosen practitioner is free for the chosen visit. */
  protected readonly freeSlots = computed(() => {
    const length = TYPES.find((type) => type.value === this.newType())?.minutes ?? 30;
    const taken = this.entries().filter((entry) => entry.event.resource === this.newRoom() && entry.visit.status !== 'No-show');
    const slots: { label: string; minute: number }[] = [];
    for (let start = Math.ceil(this.minute() / 15) * 15; start + length <= 18 * 60; start += 15) {
      const clash = taken.some((entry) => start < minuteOf(entry.event.end) && start + length > minuteOf(entry.event.start));
      if (!clash) slots.push({ label: clock(start), minute: start });
    }
    return slots;
  });

  constructor() {
    const timer = setInterval(() => this.minute.update((value) => value + 1), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }

  protected initials(name: string): string {
    return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  }

  protected nameOf(id: string): string {
    return ROOMS.find((room) => room.id === id)?.name ?? '';
  }

  /** A practitioner already has someone in the room. */
  protected busy(room: string): boolean {
    return this.inRoom().some((entry) => entry.event.resource === room);
  }

  protected openVisit(event: CyrCalendarEvent): void {
    this.selectedId.set(event.id);
  }

  protected checkIn(id: string | number): void {
    const entry = this.find(id);
    this.update(id, { status: 'Waiting', arrived: this.minute() }, false);
    this.selectedId.set(null);
    this.toasts.show({ key: 'solution-clinic', title: `${entry.visit.patient} checked in`, description: `${this.nameOf(entry.event.resource!)} was told.`, severity: 'success', life: 3000 });
  }

  protected callIn(id: string | number): void {
    const entry = this.find(id);
    this.update(id, { status: 'In room', called: this.minute() }, false);
    this.selectedId.set(null);
    this.toasts.show({ key: 'solution-clinic', title: `${entry.visit.patient} called in`, description: `To ${this.nameOf(entry.event.resource!)}'s room.`, severity: 'success', life: 3000 });
  }

  protected checkOut(id: string | number): void {
    const entry = this.find(id);
    this.update(id, { status: 'Done' }, false, 'var(--color-muted-foreground)');
    this.selectedId.set(null);
    if (entry.visit.balance) {
      this.payingId.set(id);
    } else {
      this.toasts.show({ key: 'solution-clinic', title: `${entry.visit.patient} checked out`, description: 'Nothing to collect.', severity: 'success', life: 3000 });
    }
  }

  protected noShow(id: string | number): void {
    const entry = this.find(id);
    this.update(id, { status: 'No-show' }, false, 'var(--color-muted-foreground)');
    this.selectedId.set(null);
    this.toasts.show({ key: 'solution-clinic', title: `${entry.visit.patient} marked as no-show`, description: 'The slot is free to book again.', severity: 'info', life: 3000 });
  }

  protected openPayment(id: string | number): void {
    this.selectedId.set(null);
    this.method.set('Card');
    this.payingId.set(id);
  }

  protected collect(event: Event, id: string | number): void {
    event.preventDefault();
    const entry = this.find(id);
    this.collected.update((value) => value + entry.visit.balance);
    this.update(id, { balance: 0 });
    this.payingId.set(null);
    this.toasts.show({
      key: 'solution-clinic',
      title: `$${entry.visit.balance} collected`,
      description: `${entry.visit.patient}, ${this.method().toLowerCase()}${this.emailReceipt() ? ', receipt sent by email' : ''}.`,
      severity: 'success',
      life: 3000,
    });
  }

  protected move(change: CyrCalendarEventChange): void {
    const entry = this.find(change.event.id);
    const room = change.resource ?? entry.event.resource!;
    const clash = this.entries().some((item) => item.event.id !== entry.event.id && item.event.resource === room && item.visit.status !== 'No-show' && change.start < item.event.end && change.end > item.event.start);
    if (clash) {
      this.toasts.show({ key: 'solution-clinic', title: 'That time is taken', description: `${this.nameOf(room)} already has a visit then.`, severity: 'warn', life: 3000 });
      return;
    }
    this.events.update((list) => list.map((event) => (event.id === entry.event.id ? { ...event, start: change.start, end: change.end, resource: room, color: COLORS[room] } : event)));
    this.toasts.show({ key: 'solution-clinic', title: 'Visit moved', description: `${entry.visit.patient}, ${clock(minuteOf(change.start))} with ${this.nameOf(room)}. A text was sent.`, severity: 'success', life: 3000 });
  }

  protected pickSlot(slot: CyrCalendarSlot): void {
    this.openBooking('', slot.resource, minuteOf(slot.start));
  }

  protected openBooking(patient = '', room = 'lee', minute: number | null = null): void {
    this.newPatient.set(patient);
    this.newRoom.set(room);
    this.newType.set('Follow-up');
    this.newTime.set(null);
    this.booking.set(true);
    if (minute !== null && this.freeSlots().some((slot) => slot.minute === minute)) this.newTime.set(minute);
  }

  protected book(event: Event): void {
    event.preventDefault();
    const start = this.newTime();
    const patient = this.newPatient().trim();
    if (!patient || start === null) return;
    const type = TYPES.find((item) => item.value === this.newType())!;
    const room = this.newRoom();
    this.events.update((list) => [
      ...list,
      { id: ++this.sequence, title: patient, start: today(start), end: today(start + type.minutes), resource: room, editable: true, color: COLORS[room], data: { patient, type: type.value, status: 'Booked', balance: type.copay } },
    ]);
    this.booking.set(false);
    this.toasts.show({ key: 'solution-clinic', title: 'Visit booked', description: `${patient}, ${clock(start)} with ${this.nameOf(room)}. A confirmation text was sent.`, severity: 'success', life: 3500 });
  }

  private find(id: string | number): Entry {
    return this.entries().find((entry) => entry.event.id === id)!;
  }

  private update(id: string | number, change: Partial<Visit>, editable?: boolean, color?: string): void {
    this.events.update((list) =>
      list.map((event) => (event.id === id ? { ...event, ...(editable === undefined ? {} : { editable }), ...(color ? { color } : {}), data: { ...event.data!, ...change } } : event)),
    );
  }
}
