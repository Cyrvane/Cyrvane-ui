import { Component, computed, inject, signal } from '@angular/core';
import { LucideBuilding2, LucideCalendar, LucideClock, LucideMail, LucideMapPin, LucidePhone, LucidePlus, LucideStickyNote, LucideTrendingUp } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrCopyComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type Kind = 'Note' | 'Call' | 'Email' | 'Meeting' | 'Stage';

interface Activity {
  id: number;
  kind: Kind;
  title: string;
  body?: string;
  by: string;
  when: string;
}

interface Deal {
  id: number;
  name: string;
  stage: string;
  value: number;
  close: string;
  probability: number;
}

interface Task {
  id: number;
  title: string;
  due: string;
  late?: boolean;
  done: boolean;
}

const KEY = 'crm-contact';
const STAGES = ['Lead', 'Qualified', 'Opportunity', 'Negotiation', 'Customer'];

const ACTIVITY: Activity[] = [
  { id: 6, kind: 'Email', title: 'Re: Pricing for 40 seats', body: 'Thanks, the annual option works for us. Can legal review the order form this week?', by: 'Dana Whitfield', when: 'Today, 9:14 AM' },
  { id: 5, kind: 'Call', title: 'Call, 22 minutes', body: 'Walked through SSO and the audit log. Their security review needs our latest report.', by: 'Avery Chen', when: 'Yesterday, 3:30 PM' },
  { id: 4, kind: 'Stage', title: 'Stage changed from Qualified to Opportunity', by: 'Avery Chen', when: 'Dec 9' },
  { id: 3, kind: 'Meeting', title: 'Demo with the operations team', body: '5 attendees. Most interest in automations and the reporting views.', by: 'Avery Chen', when: 'Dec 8' },
  { id: 2, kind: 'Note', title: 'Budget approved for Q1', body: 'Dana confirmed a budget of about $60k for the first year. Decision by the end of January.', by: 'Avery Chen', when: 'Dec 2' },
  { id: 1, kind: 'Email', title: 'Intro from the referral', by: 'Jordan Blake', when: 'Nov 20' },
];

const DEALS: Deal[] = [
  { id: 1, name: 'Platform, 40 seats annual', stage: 'Negotiation', value: 57600, close: 'Jan 31', probability: 70 },
  { id: 2, name: 'Onboarding package', stage: 'Proposal', value: 8500, close: 'Feb 15', probability: 40 },
];

const TASKS: Task[] = [
  { id: 1, title: 'Send the security report', due: 'Yesterday', late: true, done: false },
  { id: 2, title: 'Order form to legal', due: 'Dec 18', done: false },
  { id: 3, title: 'Book a call with their IT lead', due: 'Dec 22', done: false },
  { id: 4, title: 'Share the demo recording', due: 'Dec 9', done: true },
];

const money = (value: number) => `$${value.toLocaleString('en-US')}`;

/**
 * A customer record in a CRM: who they are and how to reach them, with their local time, the company,
 * the owner and the lifecycle stage, a timeline of emails, calls, meetings and notes filtered by kind,
 * a composer to log a note or a call, open deals with the weighted value, and tasks with late ones marked.
 */
@Component({
  selector: 'app-crm-contact-block',
  imports: [
    LucideBuilding2,
    LucideCalendar,
    LucideClock,
    LucideMail,
    LucideMapPin,
    LucidePhone,
    LucidePlus,
    LucideStickyNote,
    LucideTrendingUp,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrCopyComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div class="flex min-w-0 items-center gap-4">
        <cyr-avatar size="xl" initials="DW" />
        <div class="min-w-0">
          <p class="text-sm text-muted-foreground">Contacts</p>
          <h2 class="truncate text-2xl font-semibold tracking-tight">Dana Whitfield</h2>
          <p class="text-sm text-muted-foreground">Head of Operations at Harbor Logistics</p>
          <p class="mt-2 flex flex-wrap gap-1.5">
            @for (tag of tags; track tag) { <span class="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{{ tag }}</span> }
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <cyr-button variant="outline"><svg lucideMail size="16" aria-hidden="true" />Email</cyr-button>
        <cyr-button variant="outline"><svg lucidePhone size="16" aria-hidden="true" />Call</cyr-button>
      </div>
    </header>

    <ol class="mt-6 grid grid-cols-5 overflow-hidden rounded-lg border border-border text-sm" aria-label="Lifecycle stage">
      @for (item of stages; track item; let i = $index) {
        @let current = item === stage();
        @let passed = stageIndex() > i;
        <li class="border-l border-border first:border-l-0">
          <cyr-button
            variant="ghost"
            [fluid]="true"
            buttonClass="!h-auto !rounded-none !py-2.5 !font-medium"
            [class.bg-primary]="current"
            [class.text-primary-foreground]="current"
            [class.bg-primary/10]="passed"
            [ariaPressed]="current"
            [ariaLabel]="item + (current ? ', current stage' : passed ? ', done' : '')"
            (pressed)="changeStage(item)"
          >{{ item }}</cyr-button>
        </li>
      }
    </ol>

    <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside class="grid content-start gap-4">
        <section class="grid gap-3 rounded-lg border border-border p-4 text-sm" aria-labelledby="crm-about">
          <h3 id="crm-about" class="font-semibold">About</h3>
          <div class="flex items-center gap-2">
            <svg lucideMail size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate">dana&#64;harbor.example</span>
            <cyr-copy ariaLabel="Copy the email" value="dana@harbor.example" />
          </div>
          <div class="flex items-center gap-2">
            <svg lucidePhone size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />
            <span class="min-w-0 flex-1">(503) 555-0142</span>
            <cyr-copy ariaLabel="Copy the phone" value="(503) 555-0142" />
          </div>
          <p class="flex items-center gap-2"><svg lucideMapPin size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />Portland, Oregon</p>
          <p class="flex items-center gap-2"><svg lucideClock size="16" class="shrink-0 text-muted-foreground" aria-hidden="true" />{{ localTime() }} local time</p>
          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-border pt-3">
            <dt class="text-muted-foreground">Owner</dt><dd>Avery Chen</dd>
            <dt class="text-muted-foreground">Source</dt><dd>Referral</dd>
            <dt class="text-muted-foreground">Last contact</dt><dd>Today</dd>
          </dl>
        </section>

        <section class="grid gap-2 rounded-lg border border-border p-4 text-sm" aria-labelledby="crm-company">
          <h3 id="crm-company" class="flex items-center gap-2 font-semibold"><svg lucideBuilding2 size="16" aria-hidden="true" />Harbor Logistics</h3>
          <p class="text-muted-foreground">Freight and warehousing · 420 employees · harbor.example</p>
          <p>3 other contacts · customer since 2024 on another product</p>
        </section>

        <section class="grid gap-2 rounded-lg border border-border p-4" aria-labelledby="crm-deals-summary">
          <h3 id="crm-deals-summary" class="flex items-center gap-2 text-sm font-semibold"><svg lucideTrendingUp size="16" aria-hidden="true" />Pipeline</h3>
          <p class="text-2xl font-semibold tabular-nums">{{ money(openValue()) }}</p>
          <p class="text-sm text-muted-foreground">{{ money(weighted()) }} weighted by probability</p>
        </section>
      </aside>

      <div class="min-w-0">
        <cyr-tabs ariaLabel="Contact record" [(selected)]="tab">
          <cyr-tab header="Activity">
            <div class="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-background" aria-hidden="true"><svg lucideCalendar size="18" /></span>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Next</p>
                <p class="font-medium">Contract review with Dana and their legal team</p>
                <p class="text-sm text-muted-foreground">Tomorrow, 10:00 – 10:45 AM · video call · 3 guests</p>
              </div>
              <div class="flex gap-2">
                <cyr-button size="sm" variant="outline">Reschedule</cyr-button>
                <cyr-button size="sm">Join</cyr-button>
              </div>
            </div>
            <form class="mt-4 grid gap-3 rounded-lg border border-border p-4" novalidate (submit)="log($event)">
              <cyr-select-button ariaLabel="What to log" [allowEmpty]="false" [options]="logKinds" [(value)]="logKind" />
              <cyr-textarea [ariaLabel]="logKind() === 'Note' ? 'Note' : 'What was said'" [rows]="3" [placeholder]="logKind() === 'Note' ? 'Write a note. Only your team sees it.' : 'Summary of the call'" [(value)]="logText" />
              <div class="flex justify-end">
                <cyr-button type="submit" [disabled]="!logText().trim()">{{ logKind() === 'Note' ? 'Add note' : 'Log call' }}</cyr-button>
              </div>
            </form>

            <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-semibold">Timeline</h3>
              <cyr-select class="w-40" size="sm" ariaLabel="Show" [options]="filters" [(value)]="filter" />
            </div>
            <ol class="mt-3 grid gap-0" aria-label="Timeline">
              @for (item of shown(); track item.id; let last = $last) {
                <li class="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                  <div class="flex flex-col items-center">
                    <span class="grid size-8 place-items-center rounded-full bg-muted" aria-hidden="true">
                      @switch (item.kind) {
                        @case ('Email') { <svg lucideMail size="14" /> }
                        @case ('Call') { <svg lucidePhone size="14" /> }
                        @case ('Meeting') { <svg lucideCalendar size="14" /> }
                        @case ('Stage') { <svg lucideTrendingUp size="14" /> }
                        @default { <svg lucideStickyNote size="14" /> }
                      }
                    </span>
                    @if (!last) { <span class="w-px flex-1 bg-border"></span> }
                  </div>
                  <div class="pb-5">
                    <p class="text-sm"><span class="font-medium">{{ item.title }}</span></p>
                    <p class="text-xs text-muted-foreground">{{ item.kind }} · {{ item.by }} · {{ item.when }}</p>
                    @if (item.body) {
                      <p class="mt-2 rounded-md bg-muted px-3 py-2 text-sm" [class.bg-amber-50]="item.kind === 'Note'" [class.dark:bg-amber-950/30]="item.kind === 'Note'">{{ item.body }}</p>
                    }
                  </div>
                </li>
              } @empty {
                <li class="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Nothing of this kind yet.</li>
              }
            </ol>
          </cyr-tab>

          <cyr-tab [header]="'Deals (' + deals.length + ')'">
            <ul class="mt-4 grid gap-3">
              @for (deal of deals; track deal.id) {
                <li class="grid gap-2 rounded-lg border border-border p-4">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <p class="font-medium">{{ deal.name }}</p>
                    <p class="font-semibold tabular-nums">{{ money(deal.value) }}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <cyr-badge size="sm" severity="info" [value]="deal.stage" />
                    <span>Closes {{ deal.close }} · {{ deal.probability }}% likely</span>
                  </div>
                  <div class="h-1.5 overflow-hidden rounded-full bg-muted" role="img" [attr.aria-label]="deal.probability + '% likely to close'">
                    <div class="h-full rounded-full bg-primary" [style.width.%]="deal.probability"></div>
                  </div>
                </li>
              }
            </ul>
            <cyr-button class="mt-3" variant="outline"><svg lucidePlus size="16" aria-hidden="true" />New deal</cyr-button>
          </cyr-tab>

          <cyr-tab [header]="'Tasks (' + openTasks() + ')'">
            <form class="mt-4 flex items-end gap-2" novalidate (submit)="addTask($event)">
              <cyr-input-text class="min-w-0 flex-1" label="New task" placeholder="What needs to happen next" [(value)]="taskText" />
              <cyr-select class="w-36" label="Due" [options]="dueOptions" [(value)]="taskDue" />
              <cyr-button type="submit" [disabled]="!taskText().trim()">Add</cyr-button>
            </form>
            <ul class="mt-4 divide-y divide-border rounded-lg border border-border">
              @for (task of tasks(); track task.id) {
                <li class="flex items-center justify-between gap-3 p-3">
                  <cyr-checkbox [value]="task.done" (valueChange)="toggleTask(task.id, $event)">
                    <span class="text-sm" [class.line-through]="task.done" [class.text-muted-foreground]="task.done">{{ task.title }}</span>
                  </cyr-checkbox>
                  <span class="shrink-0 text-xs" [class.text-destructive]="task.late && !task.done" [class.text-muted-foreground]="!task.late || task.done">{{ task.late && !task.done ? 'Late · ' : '' }}{{ task.due }}</span>
                </li>
              }
            </ul>
          </cyr-tab>
        </cyr-tabs>
      </div>
    </div>

    <cyr-toast [key]="key" />
  `,
})
export class CrmContactBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly key = KEY;
  protected readonly money = money;
  protected readonly stages = STAGES;
  protected readonly deals = DEALS;
  protected readonly logKinds = ['Note', 'Call'];
  protected readonly filters = ['Everything', 'Emails', 'Calls', 'Meetings', 'Notes'];
  protected readonly dueOptions = ['Today', 'Tomorrow', 'Next week'];

  protected readonly tab = signal(0);
  protected readonly tags = ['Decision maker', 'Champion', 'West coast'];
  protected readonly stageIndex = computed(() => STAGES.indexOf(this.stage()));
  protected readonly stage = signal('Opportunity');
  protected readonly activity = signal<readonly Activity[]>(ACTIVITY);
  protected readonly filter = signal('Everything');
  protected readonly logKind = signal('Note');
  protected readonly logText = signal('');
  protected readonly tasks = signal<readonly Task[]>(TASKS);
  protected readonly taskText = signal('');
  protected readonly taskDue = signal('Tomorrow');
  private sequence = 100;

  protected readonly localTime = computed(() =>
    new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }),
  );

  protected readonly shown = computed(() => {
    const kind = { Emails: 'Email', Calls: 'Call', Meetings: 'Meeting', Notes: 'Note' }[this.filter()];
    return kind ? this.activity().filter((item) => item.kind === kind) : this.activity();
  });

  protected readonly openValue = computed(() => DEALS.reduce((sum, deal) => sum + deal.value, 0));
  protected readonly weighted = computed(() => DEALS.reduce((sum, deal) => sum + (deal.value * deal.probability) / 100, 0));
  protected readonly openTasks = computed(() => this.tasks().filter((task) => !task.done).length);

  protected changeStage(stage: string): void {
    const before = this.stage();
    if (before === stage) return;
    this.stage.set(stage);
    this.activity.update((list) => [{ id: ++this.sequence, kind: 'Stage', title: `Stage changed from ${before} to ${stage}`, by: 'You', when: 'Just now' }, ...list]);
  }

  protected log(event: Event): void {
    event.preventDefault();
    const kind = this.logKind() as Kind;
    this.activity.update((list) => [
      { id: ++this.sequence, kind, title: kind === 'Call' ? 'Call logged' : 'Note', body: this.logText().trim(), by: 'You', when: 'Just now' },
      ...list,
    ]);
    this.logText.set('');
    this.filter.set('Everything');
  }

  protected addTask(event: Event): void {
    event.preventDefault();
    this.tasks.update((list) => [{ id: ++this.sequence, title: this.taskText().trim(), due: this.taskDue(), done: false }, ...list]);
    this.taskText.set('');
  }

  protected toggleTask(id: number, done: boolean): void {
    this.tasks.update((list) => list.map((task) => (task.id === id ? { ...task, done } : task)));
    if (done) {
      this.toasts.show({ key: KEY, title: 'Task done', description: this.tasks().find((task) => task.id === id)?.title ?? '', severity: 'success', life: 3000 });
    }
  }
}
