import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideArrowLeft, LucideCheck, LucideCircleAlert, LucideClock, LucideX } from '@lucide/angular';
import {
  CyrAttachmentComponent,
  CyrAttachmentGroupComponent,
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrSelectButtonComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type State = 'Pending' | 'Approved' | 'Rejected' | 'Changes requested';
type StepState = 'done' | 'current' | 'waiting' | 'rejected' | 'skipped';

interface Step {
  role: string;
  who: string;
  state: StepState;
  when?: string;
}

interface Comment {
  id: number;
  who: string;
  text: string;
  when: string;
}

interface Request {
  id: number;
  kind: 'Expense' | 'Purchase';
  title: string;
  requester: string;
  team: string;
  amount: number;
  category: string;
  submitted: string;
  budgetLeft: number;
  /** Budget of the category for the quarter. */
  budget: number;
  state: State;
  steps: readonly Step[];
  files: readonly { name: string; size: string }[];
  comments: readonly Comment[];
  flags: readonly string[];
}

const KEY = 'approvals';
const ME = 'Avery Chen';
/** Longer than the wait between the two clicks of a double click. */
const PAUSE = 600;

const REQUESTS: Request[] = [
  {
    id: 311, kind: 'Purchase', title: '12 laptops for the new support hires', requester: 'Jordan Blake', team: 'Support', amount: 21480, category: 'Hardware', submitted: 'Today, 8:30 AM', budgetLeft: 18000, budget: 32500, state: 'Pending',
    steps: [
      { role: 'Team lead', who: 'Priya Nair', state: 'done', when: 'Today, 9:05 AM' },
      { role: 'Finance', who: ME, state: 'current' },
      { role: 'CFO, over $10,000', who: 'Morgan Lee', state: 'waiting' },
    ],
    files: [{ name: 'quote-laptops.pdf', size: '214 KB' }, { name: 'hiring-plan-q1.xlsx', size: '48 KB' }],
    comments: [{ id: 1, who: 'Priya Nair', text: 'Needed before the Jan 6 start date. The quote is valid until Dec 20.', when: 'Today, 9:05 AM' }],
    flags: ['$3,480 over what is left of the Hardware budget for Q4.'],
  },
  {
    id: 309, kind: 'Expense', title: 'Client dinner in Seattle', requester: 'Tomás Ortega', team: 'Sales', amount: 386.4, category: 'Meals', submitted: 'Yesterday', budgetLeft: 4200, budget: 9000, state: 'Pending',
    steps: [
      { role: 'Team lead', who: 'Dana Fox', state: 'done', when: 'Yesterday' },
      { role: 'Finance', who: ME, state: 'current' },
    ],
    files: [{ name: 'receipt-dinner.jpg', size: '1.2 MB' }],
    comments: [],
    flags: ['$96.40 a person, above the $75 limit for meals. 4 people attended.'],
  },
  {
    id: 305, kind: 'Expense', title: 'Conference ticket, design summit', requester: 'Mei Tanaka', team: 'Design', amount: 899, category: 'Training', submitted: 'Dec 11', budgetLeft: 6000, budget: 12000, state: 'Pending',
    steps: [
      { role: 'Team lead', who: 'Avery Chen', state: 'done', when: 'Dec 11' },
      { role: 'Finance', who: ME, state: 'current' },
    ],
    files: [{ name: 'invoice-summit.pdf', size: '88 KB' }],
    comments: [],
    flags: [],
  },
  {
    id: 298, kind: 'Purchase', title: 'Annual license for the survey tool', requester: 'Sam Okafor', team: 'Research', amount: 2400, category: 'Software', submitted: 'Dec 4', budgetLeft: 9000, budget: 20000, state: 'Approved',
    steps: [
      { role: 'Team lead', who: 'Priya Nair', state: 'done', when: 'Dec 4' },
      { role: 'Finance', who: ME, state: 'done', when: 'Dec 5' },
    ],
    files: [{ name: 'quote-survey.pdf', size: '120 KB' }],
    comments: [],
    flags: [],
  },
];

const money = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const initials = (name: string) => name.split(' ').map((part) => part[0]).join('');

/**
 * Approvals of expenses and purchases: requests waiting on you first, the approval chain by levels where
 * large amounts add the CFO, policy warnings such as an exceeded budget or a meal over the limit, receipts
 * and quotes attached, comments, and approve, ask for changes or reject with a reason.
 */
@Component({
  selector: 'app-approvals-block',
  imports: [
    LucideArrowLeft,
    LucideCheck,
    LucideCircleAlert,
    LucideClock,
    LucideX,
    CyrAttachmentComponent,
    CyrAttachmentGroupComponent,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrSelectButtonComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section class="min-w-0" [class.hidden]="mobileDetail()" [class.lg:block]="true" aria-labelledby="approvals-title">
        <h2 id="approvals-title" class="text-2xl font-semibold tracking-tight">Approvals</h2>
        <p class="mt-1 text-sm text-muted-foreground">{{ waiting().length }} waiting on you · {{ money(waitingTotal()) }}</p>
        <cyr-select-button class="mt-4 block" ariaLabel="Show" [allowEmpty]="false" [options]="views" [(value)]="view" />
        <ul class="mt-4 grid gap-2">
          @for (request of shown(); track request.id) {
            <li>
              <cyr-button variant="outline" [fluid]="true" buttonClass="!h-auto !justify-start !p-3 !text-left" [ariaPressed]="request.id === selectedId()" [class.ring-2]="request.id === selectedId()" [class.ring-primary]="request.id === selectedId()" [class.rounded-md]="true" (pressed)="select(request.id)">
                <span class="grid w-full min-w-0 gap-1">
                  <span class="flex items-start justify-between gap-2">
                    <span class="min-w-0 truncate font-medium">{{ request.title }}</span>
                    <span class="shrink-0 font-semibold tabular-nums">{{ money(request.amount) }}</span>
                  </span>
                  <span class="flex flex-wrap items-center gap-2 text-xs font-normal text-muted-foreground">
                    {{ request.kind }} · {{ request.requester }} · {{ request.submitted }}
                    @if (request.flags.length && request.state === 'Pending') {
                      <span class="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"><svg lucideCircleAlert size="12" aria-hidden="true" />Check policy</span>
                    }
                  </span>
                </span>
              </cyr-button>
            </li>
          } @empty {
            <li class="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">You are all caught up.</li>
          }
        </ul>
      </section>

      @if (selected(); as request) {
        <article class="min-w-0 rounded-xl border border-border" [class.hidden]="!mobileDetail()" [class.lg:block]="true" [attr.aria-label]="request.title">
          <div class="flex flex-wrap items-start gap-3 border-b border-border p-5">
            <cyr-button class="lg:hidden" size="icon" variant="ghost" ariaLabel="Back to the list" (pressed)="mobileDetail.set(false)"><svg lucideArrowLeft size="18" /></cyr-button>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-muted-foreground">{{ request.kind }} #{{ request.id }} · {{ request.category }}</p>
              <h3 #title class="text-xl font-semibold outline-none" tabindex="-1">{{ request.title }}</h3>
              <p class="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><cyr-avatar size="sm" [initials]="initials(request.requester)" />{{ request.requester }}, {{ request.team }} · {{ request.submitted }}</p>
            </div>
            <div class="text-right">
              <p class="text-2xl font-semibold tabular-nums">{{ money(request.amount) }}</p>
              <cyr-badge size="sm" [severity]="severity(request.state)" [value]="request.state" />
            </div>
          </div>

          <div class="grid gap-6 p-5">
            @if (request.flags.length) {
              <ul class="grid gap-2">
                @for (flag of request.flags; track flag) {
                  <li class="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"><svg lucideCircleAlert size="16" class="mt-0.5 shrink-0" aria-hidden="true" />{{ flag }}</li>
                }
              </ul>
            }

            <section class="grid gap-2" aria-labelledby="approval-budget">
              @let used = request.budget - request.budgetLeft;
              @let over = request.amount > request.budgetLeft;
              <div class="flex flex-wrap items-baseline justify-between gap-2">
                <h4 id="approval-budget" class="text-sm font-semibold">{{ request.category }} budget, Q4</h4>
                <p class="text-sm text-muted-foreground">{{ money(request.budget) }} for {{ request.team }}</p>
              </div>
              <div class="flex h-3 overflow-hidden rounded-full bg-muted" role="img" [attr.aria-label]="money(used) + ' used, this request ' + money(request.amount) + ', ' + (over ? money(request.amount - request.budgetLeft) + ' over' : money(request.budgetLeft - request.amount) + ' left after it')">
                <div class="h-full bg-muted-foreground/60" [style.width.%]="(used / request.budget) * 100"></div>
                <div class="h-full" [class]="over ? 'bg-destructive' : 'bg-primary'" [style.width.%]="((over ? request.budgetLeft : request.amount) / request.budget) * 100"></div>
              </div>
              <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                <li class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-muted-foreground/60" aria-hidden="true"></span>Used {{ money(used) }}</li>
                <li class="flex items-center gap-1.5"><span class="size-2 rounded-full" [class]="over ? 'bg-destructive' : 'bg-primary'" aria-hidden="true"></span>This request {{ money(request.amount) }}</li>
                <li class="flex items-center gap-1.5" [class.text-destructive]="over">{{ over ? money(request.amount - request.budgetLeft) + ' over budget' : money(request.budgetLeft - request.amount) + ' left after it' }}</li>
              </ul>
            </section>

            <section aria-labelledby="approval-chain">
              <h4 id="approval-chain" class="mb-3 text-sm font-semibold">Approval chain</h4>
              <ol class="grid gap-0">
                @for (step of request.steps; track step.role; let last = $last) {
                  <li class="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <div class="flex flex-col items-center">
                      <span class="grid size-8 place-items-center rounded-full border-2" [class]="stepClass(step.state)" aria-hidden="true">
                        @switch (step.state) {
                          @case ('done') { <svg lucideCheck size="14" /> }
                          @case ('rejected') { <svg lucideX size="14" /> }
                          @case ('current') { <svg lucideClock size="14" /> }
                        }
                      </span>
                      @if (!last) { <span class="w-0.5 flex-1" [class]="step.state === 'done' ? 'bg-green-600' : 'bg-border'"></span> }
                    </div>
                    <div class="pb-4">
                      <p class="text-sm font-medium">{{ step.role }} · {{ step.who === me ? 'You' : step.who }}</p>
                      <p class="text-xs text-muted-foreground">{{ stepText(step) }}</p>
                    </div>
                  </li>
                }
              </ol>
            </section>

            <section aria-labelledby="approval-files">
              <h4 id="approval-files" class="mb-3 text-sm font-semibold">Attachments</h4>
              <cyr-attachment-group ariaLabel="Attachments">
                @for (file of request.files; track file.name) {
                  <cyr-attachment [name]="file.name" [description]="file.size" href="#" />
                }
              </cyr-attachment-group>
            </section>

            <section aria-labelledby="approval-comments">
              <h4 id="approval-comments" class="mb-3 text-sm font-semibold">Comments</h4>
              <ul class="grid gap-3">
                @for (comment of request.comments; track comment.id) {
                  <li class="flex gap-3">
                    <cyr-avatar size="sm" [initials]="initials(comment.who)" />
                    <div class="min-w-0">
                      <p class="text-xs text-muted-foreground"><span class="font-medium text-foreground">{{ comment.who }}</span> · {{ comment.when }}</p>
                      <p class="text-sm">{{ comment.text }}</p>
                    </div>
                  </li>
                } @empty {
                  <li class="text-sm text-muted-foreground">No comments yet.</li>
                }
              </ul>
              <form class="mt-3 grid gap-2" novalidate (submit)="comment($event)">
                <cyr-textarea ariaLabel="Comment" [rows]="2" placeholder="Ask a question or add context" [(value)]="draft" />
                <div class="flex justify-end"><cyr-button type="submit" variant="outline" size="sm" [disabled]="!draft().trim()">Comment</cyr-button></div>
              </form>
            </section>
          </div>

          @if (myTurn()) {
            <div class="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-border bg-background p-4">
              <cyr-button variant="ghost" [disabled]="justDecided()" (pressed)="openDecision('Rejected')">Reject</cyr-button>
              <cyr-button variant="outline" [disabled]="justDecided()" (pressed)="openDecision('Changes requested')">Request changes</cyr-button>
              <cyr-button [disabled]="justDecided()" (pressed)="approve()"><svg lucideCheck size="16" aria-hidden="true" />Approve{{ request.amount > 10000 ? ' and send to CFO' : '' }}</cyr-button>
            </div>
          }
        </article>
      }
    </div>

    <cyr-dialog width="30rem" [header]="deciding() === 'Rejected' ? 'Reject this request?' : 'Request changes'" [(visible)]="decisionOpen">
      <form class="grid gap-4" novalidate (submit)="decide($event)">
        <p class="text-sm text-muted-foreground">{{ deciding() === 'Rejected' ? 'The requester is told why. They can submit a new request.' : 'It goes back to the requester to edit and submit again.' }}</p>
        <cyr-textarea label="Reason" [rows]="3" [invalid]="reasonError()" invalidText="Write a reason so they know what to do." [(value)]="reason" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="decisionOpen.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [variant]="deciding() === 'Rejected' ? 'destructive' : 'primary'">{{ deciding() === 'Rejected' ? 'Reject' : 'Send back' }}</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-toast [key]="key" />
  `,
})
export class ApprovalsBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly injector = inject(Injector);
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');

  protected readonly key = KEY;
  protected readonly me = ME;
  protected readonly money = money;
  protected readonly initials = initials;
  protected readonly views = ['Waiting on me', 'All'];

  protected readonly requests = signal<readonly Request[]>(REQUESTS);
  protected readonly view = signal('Waiting on me');
  protected readonly selectedId = signal(311);
  protected readonly mobileDetail = signal(false);
  protected readonly draft = signal('');
  protected readonly decisionOpen = signal(false);
  protected readonly deciding = signal<State>('Rejected');
  protected readonly reason = signal('');
  protected readonly reasonError = signal(false);
  /** On for a moment after a decision: the next request takes the place of this one, under the same pointer. */
  protected readonly justDecided = signal(false);
  private decidingId = 0;
  private sequence = 100;

  protected readonly waiting = computed(() => this.requests().filter((request) => this.isMine(request)));
  protected readonly waitingTotal = computed(() => this.waiting().reduce((sum, request) => sum + request.amount, 0));
  protected readonly shown = computed(() => (this.view() === 'All' ? this.requests() : this.waiting()));
  protected readonly selected = computed(() => this.requests().find((request) => request.id === this.selectedId()) ?? null);
  protected readonly myTurn = computed(() => {
    const request = this.selected();
    return !!request && this.isMine(request);
  });

  protected severity(state: State): 'info' | 'success' | 'danger' | 'warn' {
    return state === 'Approved' ? 'success' : state === 'Rejected' ? 'danger' : state === 'Changes requested' ? 'warn' : 'info';
  }

  protected stepClass(state: StepState): string {
    switch (state) {
      case 'done':
        return 'border-green-600 bg-green-600 text-white';
      case 'rejected':
        return 'border-destructive-solid bg-destructive-solid text-destructive-foreground';
      case 'current':
        return 'border-primary text-primary';
      default:
        return 'border-border text-muted-foreground';
    }
  }

  protected stepText(step: Step): string {
    switch (step.state) {
      case 'done':
        return `Approved · ${step.when}`;
      case 'rejected':
        return `Rejected · ${step.when}`;
      case 'current':
        return step.who === ME ? 'Waiting on you' : 'Reviewing now';
      case 'skipped':
        return 'Not needed';
      default:
        return 'Next, after the step above';
    }
  }

  protected select(id: number): void {
    this.selectedId.set(id);
    this.mobileDetail.set(true);
    this.draft.set('');
  }

  protected approve(): void {
    const request = this.selected();
    if (!request || !this.canDecide(request)) return;
    let next = false;
    const steps = request.steps.map((step) => {
      if (step.state === 'current') return { ...step, state: 'done' as StepState, when: 'Just now' };
      if (step.state === 'waiting' && !next) {
        next = true;
        return { ...step, state: 'current' as StepState };
      }
      return step;
    });
    this.update(request.id, { steps, state: next ? 'Pending' : 'Approved' });
    this.toasts.show({ key: KEY, title: next ? 'Approved, sent to the next level' : 'Approved', description: next ? `${steps.find((step) => step.state === 'current')?.who} reviews it next.` : `${request.requester} is told, and it goes to payment.`, severity: 'success', life: 4000 });
    this.moveOn();
  }

  protected openDecision(state: State): void {
    this.decidingId = this.selectedId();
    this.deciding.set(state);
    this.reason.set('');
    this.reasonError.set(false);
    this.decisionOpen.set(true);
  }

  protected decide(event: Event): void {
    event.preventDefault();
    if (!this.reason().trim()) {
      this.reasonError.set(true);
      return;
    }
    const request = this.requests().find((item) => item.id === this.decidingId);
    if (!request || !this.canDecide(request)) return;
    const rejected = this.deciding() === 'Rejected';
    const steps = request.steps.map((step) => (step.state === 'current' ? { ...step, state: (rejected ? 'rejected' : 'waiting') as StepState, when: 'Just now' } : step));
    this.update(request.id, {
      state: this.deciding(),
      steps,
      comments: [...request.comments, { id: ++this.sequence, who: ME, text: this.reason().trim(), when: 'Just now' }],
    });
    this.decisionOpen.set(false);
    this.toasts.show({ key: KEY, title: rejected ? 'Request rejected' : 'Sent back for changes', description: `${request.requester} sees your reason.`, severity: rejected ? 'danger' : 'info', life: 4000 });
    this.moveOn();
  }

  protected comment(event: Event): void {
    event.preventDefault();
    const request = this.selected()!;
    this.update(request.id, { comments: [...request.comments, { id: ++this.sequence, who: ME, text: this.draft().trim(), when: 'Just now' }] });
    this.draft.set('');
  }

  private moveOn(): void {
    const next = this.waiting()[0];
    if (next && this.view() !== 'All') {
      this.selectedId.set(next.id);
      this.draft.set('');
    }
    this.justDecided.set(true);
    setTimeout(() => this.justDecided.set(false), PAUSE);
    // The buttons are off or gone: the focus goes to the request that is now on the screen.
    afterNextRender(() => this.title()?.nativeElement.focus(), { injector: this.injector });
  }

  private canDecide(request: Request): boolean {
    return !this.justDecided() && this.isMine(request);
  }

  private isMine(request: Request): boolean {
    return request.state === 'Pending' && request.steps.some((step) => step.state === 'current' && step.who === ME);
  }

  private update(id: number, change: Partial<Request>): void {
    this.requests.update((list) => list.map((request) => (request.id === id ? { ...request, ...change } : request)));
  }
}
