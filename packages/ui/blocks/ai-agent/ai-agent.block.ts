import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideBot,
  LucideCircleCheck,
  LucideDownload,
  LucideEllipsis,
  LucideFileSpreadsheet,
  LucideFileText,
  LucidePause,
  LucidePlay,
  LucideRotateCcw,
  LucideSquare,
} from '@lucide/angular';
import {
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrCodeBlockComponent,
  CyrCopyComponent,
  CyrDialogComponent,
  CyrMenuComponent,
  CyrPromptInputComponent,
  CyrSelectComponent,
  CyrSourcesComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  CyrToolComponent,
  CyrTraceComponent,
  CyrTraceContentDirective,
  CyrTraceItemComponent,
  type CyrPromptInputSubmitEvent,
  type CyrSource,
  type CyrToolState,
  type CyrTraceStatus,
} from '@ui';

type RunState = 'running' | 'paused' | 'waiting' | 'done' | 'stopped';

interface Step {
  id: string;
  label: string;
  /** Seconds the step takes once it starts. */
  seconds: number;
  result: string;
  tool: { name: string; icon: string; input: unknown; output: unknown };
  /** A file the step leaves in the workspace. */
  file?: { name: string; kind: 'csv' | 'md'; content: string };
}

interface Note {
  from: 'you' | 'agent';
  text: string;
}

interface Call {
  name: string;
  icon: string;
  input: unknown;
  output: unknown;
  at: string;
}

const LATE_CSV = 'order,customer,city,reason,new_date\n#1031,Marta Ruiz,Portland,Carrier delay,Dec 18\n#1034,Leo Park,Portland,Carrier delay,Dec 18\n#1036,Ana Silva,Portland,Carrier delay,Dec 18\n#1037,Tom Reed,Portland,Carrier delay,Dec 18\n#1038,Iris Chen,Seattle,Out of stock,Dec 20\n#1039,Sam Ortiz,Denver,Address issue,-';
const STOCK_CSV = 'product,size,on_hand,daily_sales,days_left\nSlim chinos,32,14,2.6,5\nCeramic mug,-,22,3.4,6';

const BASE_STEPS: Step[] = [
  { id: 'orders', label: 'Read last week’s orders', seconds: 2, result: '412 orders, $48,920 in sales, average order $118.70.', tool: { name: 'query_orders', icon: 'search', input: { from: '2026-12-08', to: '2026-12-14', status: 'paid' }, output: { orders: 412, sales: 48920, average: 118.7 } } },
  { id: 'compare', label: 'Compare with the week before', seconds: 2, result: 'Sales up 9%, orders up 4%, returns down from 6.1% to 4.8%.', tool: { name: 'compare_periods', icon: 'gauge', input: { metric: ['sales', 'orders', 'return_rate'], against: 'previous_week' }, output: { sales: '+9%', orders: '+4%', return_rate: '6.1% → 4.8%' } } },
  { id: 'late', label: 'Check late deliveries', seconds: 3, result: '6 late orders: 4 carrier delays in Portland, 1 out of stock, 1 address issue.', tool: { name: 'list_shipments', icon: 'route', input: { late: true, week: 50 }, output: { late: 6, by_reason: { carrier: 4, stock: 1, address: 1 } } }, file: { name: 'late-orders.csv', kind: 'csv', content: LATE_CSV } },
  { id: 'stock', label: 'Find products about to run out', seconds: 2, result: 'Slim chinos (size 32) and the ceramic mug have less than a week of stock.', tool: { name: 'forecast_stock', icon: 'layers', input: { horizon_days: 7 }, output: { at_risk: 2 } }, file: { name: 'low-stock.csv', kind: 'csv', content: STOCK_CSV } },
  { id: 'draft', label: 'Write the report', seconds: 4, result: 'A one-page summary with three actions for this week.', tool: { name: 'write_document', icon: 'file', input: { title: 'Weekly operations report', format: 'markdown' }, output: { words: 164 } } },
];

const RETURNS_STEP: Step = {
  id: 'returns',
  label: 'Break down returns by product',
  seconds: 2,
  result: '17 returns: Slim chinos 9 (size runs small), Linen shirt 5, others 3.',
  tool: { name: 'query_returns', icon: 'search', input: { week: 50, group_by: 'product' }, output: { total: 17, top: { 'Slim chinos': 9, 'Linen shirt': 5 } } },
};

const REPORT_START = [
  '# Weekly operations report, Dec 8 to Dec 14',
  'Sales were **$48,920** from 412 orders, 9% more than the week before. Returns fell to 4.8%, the lowest this quarter, after the size guide changes.',
  'Six orders arrived late. Four were held by the carrier in Portland and now show Thursday; one waits for stock and one has an address we could not confirm.',
];
const REPORT_RETURNS = 'Of the 17 returns, 9 were Slim chinos, most saying the size runs small. The size guide for that product should say so.';
const REPORT_END = [
  '## This week',
  '1. Reorder Slim chinos in size 32 and the ceramic mug before Friday.',
  '2. Email the four delayed customers with the new date and free shipping on their next order.',
  '3. Call the customer of order #1039 to confirm the address.',
];

const SOURCES: CyrSource[] = [
  { url: 'https://admin.example.com/orders?week=50', title: 'Orders, week 50', description: '412 orders' },
  { url: 'https://admin.example.com/inventory/low-stock', title: 'Low stock', description: '2 products under 7 days' },
  { url: 'https://admin.example.com/shipments/late', title: 'Late shipments', description: '6 orders' },
];

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * An agent workspace: the task as a conversation (the request, the plan with each step's state, notes
 * you send while it works and its answers, an approval before anything leaves the app) next to what it
 * produces (the report as it is written, every tool call with its input and output, the files it made).
 * Pause, stop and run again; time, steps and cost; a schedule and the permissions it runs with.
 */
@Component({
  selector: 'app-ai-agent-block',
  imports: [
    LucideBot,
    LucideCircleCheck,
    LucideDownload,
    LucideEllipsis,
    LucideFileSpreadsheet,
    LucideFileText,
    LucidePause,
    LucidePlay,
    LucideRotateCcw,
    LucideSquare,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrCodeBlockComponent,
    CyrCopyComponent,
    CyrDialogComponent,
    CyrMenuComponent,
    CyrPromptInputComponent,
    CyrSelectComponent,
    CyrSourcesComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrToastComponent,
    CyrToggleSwitchComponent,
    CyrToolComponent,
    CyrTraceComponent,
    CyrTraceContentDirective,
    CyrTraceItemComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex h-[46rem] w-full flex-col overflow-hidden rounded-xl border border-border">
      <header class="flex items-center gap-3 border-b border-border px-3 py-3 sm:px-4">
        <span class="hidden size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary sm:grid" aria-hidden="true"><svg lucideBot size="18" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="flex min-w-0 items-center gap-2 font-semibold"><span class="truncate"><span class="sm:hidden">Weekly report</span><span class="hidden sm:inline">Weekly operations report</span></span><cyr-badge class="shrink-0" size="sm" [severity]="badge().severity" [value]="badge().label" /></h2>
          <p class="truncate text-xs text-muted-foreground"><span class="hidden sm:inline">{{ scheduleNote() }}</span><span class="tabular-nums sm:hidden">{{ clock() }} · {{ doneCount() }} of {{ steps().length + 1 }} steps · \${{ cost() }}</span></p>
        </div>
        <dl class="hidden shrink-0 items-center gap-4 text-xs md:flex">
          <div><dt class="text-muted-foreground">Time</dt><dd class="font-semibold tabular-nums">{{ clock() }}</dd></div>
          <div><dt class="text-muted-foreground">Steps</dt><dd class="font-semibold tabular-nums">{{ doneCount() }} / {{ steps().length + 1 }}</dd></div>
          <div><dt class="text-muted-foreground">Cost</dt><dd class="font-semibold tabular-nums">\${{ cost() }}</dd></div>
        </dl>
        <div class="flex shrink-0 items-center gap-1">
          @if (state() === 'running') {
            <cyr-button size="sm" variant="outline" ariaLabel="Pause" (pressed)="pause()"><svg lucidePause size="14" aria-hidden="true" /><span class="hidden sm:inline">Pause</span></cyr-button>
          } @else if (state() === 'paused') {
            <cyr-button size="sm" variant="outline" ariaLabel="Resume" (pressed)="resume()"><svg lucidePlay size="14" aria-hidden="true" /><span class="hidden sm:inline">Resume</span></cyr-button>
          }
          @if (active()) {
            <cyr-button size="sm" variant="ghost" ariaLabel="Stop" (pressed)="stop()"><svg lucideSquare size="14" aria-hidden="true" /><span class="hidden sm:inline">Stop</span></cyr-button>
          } @else {
            <cyr-button size="sm" variant="outline" ariaLabel="Run again" (pressed)="restart()"><svg lucideRotateCcw size="14" aria-hidden="true" /><span class="hidden sm:inline">Run again</span></cyr-button>
          }
          <cyr-button size="icon" variant="ghost" ariaLabel="Task options" ariaHaspopup="menu" (pressed)="taskMenu.toggle($event)"><svg lucideEllipsis size="18" /></cyr-button>
        </div>
      </header>

      <div class="flex gap-1 border-b border-border p-1 lg:hidden" role="group" aria-label="View">
        <cyr-button class="flex-1" size="sm" [fluid]="true" [variant]="pane() === 'task' ? 'secondary' : 'ghost'" [ariaPressed]="pane() === 'task'" (pressed)="pane.set('task')">Task</cyr-button>
        <cyr-button class="flex-1" size="sm" [fluid]="true" [variant]="pane() === 'work' ? 'secondary' : 'ghost'" [ariaPressed]="pane() === 'work'" (pressed)="pane.set('work')">Workspace</cyr-button>
      </div>

      <div class="flex min-h-0 flex-1">
        <section class="min-w-0 flex-1 flex-col border-border lg:flex lg:w-[26rem] lg:flex-none lg:border-r" [class.flex]="pane() === 'task'" [class.hidden]="pane() !== 'task'" aria-label="Task">
          <div #thread class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <ol class="grid gap-4" aria-label="Conversation with the agent">
              <li class="ml-auto max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-sm">Every Monday, put together last week’s operations report: sales against the week before, late deliveries and products about to run out. Email it to the ops team.</li>
              <li class="text-sm leading-relaxed">I’ll read last week’s orders and compare them with the week before, check late shipments and stock, then write the report. I’ll ask you before emailing anyone.</li>
              <li class="rounded-xl border border-border p-3">
                <p class="mb-2 flex items-center justify-between text-sm font-medium">Plan <span class="text-xs font-normal text-muted-foreground tabular-nums">{{ doneCount() }} of {{ steps().length + 1 }} done</span></p>
                <cyr-trace ariaLabel="Plan">
                  @for (step of steps(); track step.id; let i = $index) {
                    <cyr-trace-item [label]="step.label" [status]="statusOf(i)" [detail]="detailOf(i)">
                      <ng-template cyrTraceContent>{{ step.result }}</ng-template>
                    </cyr-trace-item>
                  }
                  <cyr-trace-item label="Email the ops team" [status]="emailStatus()" [detail]="emailDetail()" />
                </cyr-trace>
              </li>
              @for (note of notes(); track $index) {
                @if (note.from === 'you') {
                  <li class="ml-auto max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-sm">{{ note.text }}</li>
                } @else {
                  <li class="text-sm leading-relaxed">{{ note.text }}</li>
                }
              }
              @if (emailState() !== 'input-streaming') {
                <li class="grid gap-2">
                  <cyr-tool
                    name="send_email"
                    icon="external-link"
                    [state]="emailState()"
                    [approved]="emailApproved()"
                    [input]="{ to: 'ops-team@acme.example', subject: 'Weekly operations report, Dec 8 to Dec 14', attachments: fileNames() }"
                    [output]="emailState() === 'output-available' ? { sent: true, recipients: 6 } : undefined"
                    approvalTitle="Email the report to the ops team?"
                    approvalDescription="6 people get it at ops-team@acme.example, with the two files. Emails cannot be unsent."
                    (approve)="approveEmail(true)"
                    (deny)="approveEmail(false)"
                  />
                  @if (emailState() === 'approval-requested') {
                    <cyr-checkbox label="Always allow this agent to email the ops team" [(value)]="alwaysAllow" />
                  }
                </li>
              }
              @if (state() === 'done') {
                <li class="flex gap-2 text-sm leading-relaxed">
                  <svg lucideCircleCheck size="16" class="mt-0.5 shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
                  <span role="status">{{ emailApproved() ? 'Done. The report is in the ops team’s inbox, and the files are in the workspace.' : 'Done. The report is ready in the workspace; I did not email it.' }}</span>
                </li>
              } @else if (state() === 'stopped') {
                <li class="text-sm text-muted-foreground"><span role="status">Stopped. Nothing was emailed. Run it again to start over.</span></li>
              }
            </ol>
          </div>
          <div class="border-t border-border p-3">
            <cyr-prompt-input [placeholder]="active() ? 'Add a note while it works' : 'Ask for a change'" [(value)]="draft" (submitted)="steer($event)" />
            <p class="mt-1.5 text-xs text-muted-foreground">{{ active() ? 'Notes are picked up after the current step.' : 'The agent can make mistakes. Check the report before acting on it.' }}</p>
          </div>
        </section>

        <section class="min-w-0 flex-1 flex-col lg:flex" [class.flex]="pane() === 'work'" [class.hidden]="pane() !== 'work'" aria-label="Workspace">
          <cyr-tabs class="flex min-h-0 flex-1 flex-col [&_[role=tablist]]:px-3 [&_[role=tabpanel]]:min-h-0 [&_[role=tabpanel]]:flex-1 [&_[role=tabpanel]]:overflow-y-auto" ariaLabel="Workspace" [(selected)]="tab">
            <cyr-tab header="Report">
              <div class="mx-auto grid w-full max-w-2xl gap-4 p-5">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-xs text-muted-foreground" aria-live="polite">{{ reportNote() }}</p>
                  <div class="flex gap-1">
                    <cyr-copy size="md" variant="ghost" label="Copy" copiedLabel="Copied" [value]="reportText()" [disabled]="!reportReady()" />
                    <cyr-button size="sm" variant="ghost" [disabled]="!reportReady()" (pressed)="download('weekly-report.md', reportText())"><svg lucideDownload size="14" aria-hidden="true" />Download</cyr-button>
                  </div>
                </div>
                <article class="min-h-96 rounded-lg border border-border p-6 text-sm leading-relaxed" [attr.aria-busy]="writing()">
                  @for (line of reportLines(); track $index) {
                    @if (line.startsWith('# ')) {
                      <h3 class="mb-3 text-lg font-semibold">{{ line.slice(2) }}</h3>
                    } @else if (line.startsWith('## ')) {
                      <h4 class="mb-2 mt-4 font-semibold">{{ line.slice(3) }}</h4>
                    } @else if (line.includes('**')) {
                      <p class="mb-3">{{ line.split('**')[0] }}<strong>{{ line.split('**')[1] }}</strong>{{ line.split('**')[2] }}</p>
                    } @else {
                      <p class="mb-2">{{ line }}</p>
                    }
                  } @empty {
                    <p class="text-muted-foreground">The report appears here once the agent starts writing.</p>
                  }
                  @if (writing()) { <span class="inline-block h-4 w-1.5 animate-pulse bg-foreground motion-reduce:animate-none" aria-hidden="true"></span> }
                </article>
                @if (reportReady()) { <cyr-sources [sources]="sources" /> }
              </div>
            </cyr-tab>
            <cyr-tab [header]="'Activity (' + calls().length + ')'">
              <ol class="mx-auto grid w-full max-w-2xl gap-3 p-5" aria-label="Tool calls">
                @for (call of calls(); track $index) {
                  <li class="grid gap-1">
                    <span class="text-xs text-muted-foreground tabular-nums">{{ call.at }}</span>
                    <cyr-tool [name]="call.name" [icon]="call.icon" state="output-available" [input]="call.input" [output]="call.output" />
                  </li>
                } @empty {
                  <li class="text-sm text-muted-foreground">Tool calls show here as the agent makes them.</li>
                }
              </ol>
            </cyr-tab>
            <cyr-tab [header]="'Files (' + files().length + ')'">
              <div class="mx-auto grid w-full max-w-2xl gap-3 p-5">
                @for (file of files(); track file.name) {
                  <div class="grid gap-2 rounded-lg border border-border p-3">
                    <div class="flex items-center gap-3">
                      <span class="grid size-9 shrink-0 place-items-center rounded-md bg-muted" aria-hidden="true">
                        @if (file.kind === 'csv') { <svg lucideFileSpreadsheet size="16" /> } @else { <svg lucideFileText size="16" /> }
                      </span>
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium">{{ file.name }}</p>
                        <p class="text-xs text-muted-foreground">{{ rows(file.content) }} rows · {{ file.content.length }} bytes</p>
                      </div>
                      <cyr-button size="sm" variant="ghost" [ariaExpanded]="preview() === file.name" (pressed)="preview.set(preview() === file.name ? null : file.name)">{{ preview() === file.name ? 'Hide' : 'Preview' }}</cyr-button>
                      <cyr-button size="icon" variant="ghost" [ariaLabel]="'Download ' + file.name" (pressed)="download(file.name, file.content)"><svg lucideDownload size="16" /></cyr-button>
                    </div>
                    @if (preview() === file.name) {
                      <cyr-code-block size="sm" [language]="file.kind" [code]="file.content" maxHeight="14rem" />
                    }
                  </div>
                } @empty {
                  <p class="text-sm text-muted-foreground">Files the agent creates show here.</p>
                }
              </div>
            </cyr-tab>
          </cyr-tabs>
        </section>
      </div>
    </div>

    <cyr-menu #taskMenu popup ariaLabel="Task options" [items]="menuItems" />

    <cyr-dialog width="28rem" header="Schedule" [(visible)]="scheduling">
      <form class="grid grid-cols-[minmax(0,1fr)] gap-4" novalidate (submit)="saveSchedule($event)">
        <cyr-toggle-switch label="Run on a schedule" [(value)]="scheduled" />
        <div class="grid gap-4 sm:grid-cols-2">
          <cyr-select label="Repeat" [options]="repeats" [disabled]="!scheduled()" [(value)]="repeat" />
          <cyr-select label="At" [options]="times" [disabled]="!scheduled()" [(value)]="time" />
        </div>
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="scheduling.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Save</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="30rem" header="Permissions" [(visible)]="permissions">
      <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
        <p class="text-sm text-muted-foreground">What this agent can do without asking you first. It can always read orders, shipments and stock.</p>
        <cyr-toggle-switch label="Email the ops team" [(value)]="alwaysAllow" />
        <cyr-toggle-switch label="Change orders and stock" [(value)]="canEdit" />
        <cyr-toggle-switch label="Email customers" [(value)]="canEmailCustomers" />
        <div class="flex justify-end"><cyr-button (pressed)="permissions.set(false)">Done</cyr-button></div>
      </div>
    </cyr-dialog>

    <cyr-toast key="ai-agent" />
  `,
})
export class AiAgentBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly injector = inject(Injector);
  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');

  protected readonly sources = SOURCES;
  protected readonly repeats = ['Every day', 'Every Monday', 'Every weekday', 'First day of the month'];
  protected readonly times = ['7:00 AM', '8:00 AM', '9:00 AM', '12:00 PM', '6:00 PM'];
  protected readonly menuItems = [
    { label: 'Schedule…', icon: 'calendar', command: () => this.scheduling.set(true) },
    { label: 'Permissions…', icon: 'lock', command: () => this.permissions.set(true) },
    { separator: true },
    { label: 'Copy link to this run', icon: 'copy', command: () => this.copyLink() },
  ];

  protected readonly steps = signal<Step[]>([...BASE_STEPS]);
  protected readonly state = signal<RunState>('running');
  /** Index of the step running now; steps().length means the email. */
  protected readonly current = signal(0);
  private readonly stepElapsed = signal(0);
  protected readonly elapsed = signal(0);
  protected readonly written = signal(0);
  protected readonly notes = signal<Note[]>([]);
  protected readonly calls = signal<Call[]>([]);
  protected readonly emailState = signal<CyrToolState>('input-streaming');
  protected readonly emailApproved = signal<boolean | undefined>(undefined);
  protected readonly alwaysAllow = signal(false);
  protected readonly canEdit = signal(false);
  protected readonly canEmailCustomers = signal(false);
  protected readonly pane = signal<'task' | 'work'>('task');
  protected readonly tab = signal(0);
  protected readonly preview = signal<string | null>(null);
  protected readonly draft = signal('');
  protected readonly scheduling = signal(false);
  protected readonly permissions = signal(false);
  protected readonly scheduled = signal(true);
  protected readonly repeat = signal('Every Monday');
  protected readonly time = signal('8:00 AM');
  /** Set when a note asked for the returns breakdown, so the report includes it. */
  private readonly withReturns = signal(false);

  protected readonly active = computed(() => ['running', 'paused', 'waiting'].includes(this.state()));
  protected readonly doneCount = computed(() => Math.min(this.current(), this.steps().length) + (['output-available', 'output-denied'].includes(this.emailState()) ? 1 : 0));
  protected readonly clock = computed(() => `${Math.floor(this.elapsed() / 60)}:${pad(this.elapsed() % 60)}`);
  protected readonly cost = computed(() => (this.calls().length * 0.014 + this.written() * 0.001).toFixed(3));
  protected readonly files = computed(() => this.steps().slice(0, this.current()).flatMap((step) => (step.file ? [step.file] : [])));
  protected readonly fileNames = computed(() => this.files().map((file) => file.name));
  protected readonly scheduleNote = computed(() => (this.scheduled() ? `${this.repeat()} at ${this.time()} · this run started at 8:00 AM` : 'Runs only when you start it'));

  private readonly fullReport = computed(() => [...REPORT_START, ...(this.withReturns() ? [REPORT_RETURNS] : []), ...REPORT_END]);
  protected readonly reportLines = computed(() => this.fullReport().slice(0, this.written()));
  protected readonly reportReady = computed(() => this.written() >= this.fullReport().length);
  protected readonly reportText = computed(() => this.fullReport().join('\n\n'));
  protected readonly writing = computed(() => this.state() === 'running' && this.steps()[this.current()]?.id === 'draft');
  protected readonly reportNote = computed(() => {
    if (this.reportReady()) return 'Finished · 1 page';
    if (this.writing()) return 'Writing…';
    return this.state() === 'stopped' ? 'Stopped before writing' : 'Waiting for the data';
  });

  protected readonly badge = computed(() => {
    switch (this.state()) {
      case 'running':
        return { label: 'Running', severity: 'info' as const };
      case 'paused':
        return { label: 'Paused', severity: 'secondary' as const };
      case 'waiting':
        return { label: 'Needs approval', severity: 'warn' as const };
      case 'stopped':
        return { label: 'Stopped', severity: 'danger' as const };
      default:
        return { label: 'Done', severity: 'success' as const };
    }
  });

  protected readonly emailStatus = computed<CyrTraceStatus>(() => {
    const email = this.emailState();
    if (email === 'output-available') return 'done';
    if (email === 'output-denied') return this.emailApproved() === false ? 'done' : 'error';
    return email === 'approval-requested' ? 'running' : 'pending';
  });

  protected readonly emailDetail = computed(() => {
    const email = this.emailState();
    if (email === 'approval-requested') return 'Waiting for you';
    if (email === 'output-available') return 'Sent';
    if (email === 'output-denied') return this.emailApproved() === false ? 'Skipped' : 'Stopped';
    return this.alwaysAllow() ? 'Allowed' : 'Asks first';
  });

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected statusOf(index: number): CyrTraceStatus {
    if (index < this.current()) return 'done';
    if (index === this.current()) return this.state() === 'stopped' ? 'error' : this.state() === 'running' ? 'running' : 'pending';
    return 'pending';
  }

  protected detailOf(index: number): string | undefined {
    if (index < this.current()) return `${this.steps()[index].seconds} s`;
    if (index === this.current()) return this.state() === 'stopped' ? 'Stopped' : this.state() === 'paused' ? 'Paused' : undefined;
    return undefined;
  }

  protected rows(content: string): number {
    return content.split('\n').length - 1;
  }

  protected pause(): void {
    this.state.set('paused');
  }

  protected resume(): void {
    this.state.set('running');
  }

  protected stop(): void {
    this.state.set('stopped');
    if (this.emailState() === 'approval-requested') this.emailState.set('output-denied');
  }

  protected restart(): void {
    this.steps.set([...BASE_STEPS]);
    this.withReturns.set(false);
    this.current.set(0);
    this.stepElapsed.set(0);
    this.elapsed.set(0);
    this.written.set(0);
    this.notes.set([]);
    this.calls.set([]);
    this.preview.set(null);
    this.emailState.set('input-streaming');
    this.emailApproved.set(undefined);
    this.state.set('running');
  }

  protected approveEmail(approved: boolean): void {
    this.emailApproved.set(approved);
    this.emailState.set(approved ? 'output-available' : 'output-denied');
    if (approved) this.log({ name: 'send_email', icon: 'external-link', input: { to: 'ops-team@acme.example', attachments: this.fileNames() }, output: { sent: true, recipients: 6 } });
    this.state.set('done');
    this.toEnd();
  }

  /** A note sent while the agent works, or a change asked for after it finished. */
  protected steer(event: CyrPromptInputSubmitEvent): void {
    const text = event.text.trim();
    if (!text) return;
    this.draft.set('');
    this.notes.update((list) => [...list, { from: 'you', text }]);
    this.toEnd();
    if (!/return/i.test(text) || this.withReturns()) {
      this.reply(this.active() ? 'Noted. I’ll keep that in mind for the report.' : 'I can change what this report covers. Try asking for another breakdown, like returns by product.');
      return;
    }
    this.withReturns.set(true);
    const draft = this.steps().findIndex((step) => step.id === 'draft');
    this.steps.update((list) => [...list.slice(0, draft), RETURNS_STEP, ...list.slice(draft)]);
    if (this.active() && this.current() < draft) {
      this.reply('Got it. I added a step to break down returns by product before I write the report.');
      return;
    }
    // Already writing or finished: go back to the new step and write the report again.
    this.current.set(draft);
    this.stepElapsed.set(0);
    this.written.set(0);
    this.emailState.set('input-streaming');
    this.emailApproved.set(undefined);
    this.state.set('running');
    this.reply('Sure. I’ll break down returns by product and write the report again, then ask before emailing it.');
  }

  protected saveSchedule(event: Event): void {
    event.preventDefault();
    this.scheduling.set(false);
    this.toasts.show({
      key: 'ai-agent',
      title: this.scheduled() ? 'Schedule saved' : 'Schedule turned off',
      description: this.scheduled() ? `Next run: ${this.repeat().toLowerCase()} at ${this.time()}.` : 'Run it yourself when you need it.',
      severity: 'success',
      life: 3000,
    });
  }

  protected download(name: string, content: string): void {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  private copyLink(): void {
    void navigator.clipboard?.writeText('https://admin.acme.example/agents/weekly-report/runs/2412');
    this.toasts.show({ key: 'ai-agent', title: 'Link copied', severity: 'success', life: 2500 });
  }

  private reply(text: string): void {
    setTimeout(() => {
      this.notes.update((list) => [...list, { from: 'agent', text }]);
      this.toEnd();
    }, 700);
  }

  private log(call: Omit<Call, 'at'>): void {
    const seconds = this.elapsed();
    this.calls.update((list) => [...list, { ...call, at: `8:${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)} AM` }]);
  }

  private toEnd(): void {
    afterNextRender(() => {
      const el = this.thread()?.nativeElement;
      el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }, { injector: this.injector });
  }

  private tick(): void {
    if (this.state() !== 'running') return;
    this.elapsed.update((value) => value + 1);
    const index = this.current();
    const steps = this.steps();
    if (index >= steps.length) return;
    if (steps[index].id === 'draft') this.written.update((value) => Math.min(this.fullReport().length, value + 2));
    this.stepElapsed.update((value) => value + 1);
    if (this.stepElapsed() < steps[index].seconds) return;
    this.stepElapsed.set(0);
    this.log(steps[index].tool);
    this.current.set(index + 1);
    if (index + 1 < steps.length) return;
    this.written.set(this.fullReport().length);
    if (this.alwaysAllow()) {
      this.approveEmail(true);
    } else {
      this.emailState.set('approval-requested');
      this.state.set('waiting');
      this.toEnd();
    }
  }
}
