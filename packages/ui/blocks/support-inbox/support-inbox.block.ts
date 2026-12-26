import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideArrowLeft, LucideLock, LucideMail, LucideMessageCircle, LucidePaperclip, LucideZap } from '@lucide/angular';
import {
  ConfirmationService,
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type Status = 'Open' | 'Pending' | 'Solved';
type Priority = 'Low' | 'Normal' | 'High' | 'Urgent';


interface Conversation {
  id: number;
  customer: string;
  email: string;
  subject: string;
  channel: 'Email' | 'Chat';
  status: Status;
  priority: Priority;
  assignee: string;
  /** Minutes until the reply is due; negative when late. */
  sla: number;
  unread: boolean;
  plan: string;
  messages: readonly Message[];
  tags: readonly string[];
  /** Another agent with the conversation open right now. */
  viewer?: string;
  /** Payments of the customer, shown when the conversation is about billing. */
  payments?: readonly { date: string; amount: string; state: string; flag?: boolean }[];
  refunded?: boolean;
}

interface Message {
  id: number;
  from: 'customer' | 'agent' | 'note';
  author: string;
  text: string;
  when: string;
  file?: string;
}

const KEY = 'support-inbox';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const ME = 'Avery Chen';
const AGENTS = ['Unassigned', 'Avery Chen', 'Jordan Blake', 'Priya Nair'];

const CONVERSATIONS: Conversation[] = [
  {
    id: 1, customer: 'Marta Ruiz', email: 'marta@bluebird.example', subject: 'Charged twice for December', channel: 'Email', status: 'Open', priority: 'Urgent', assignee: ME, sla: -25, unread: true, plan: 'Pro · 8 seats',
    tags: ['billing', 'refund'],
    viewer: 'Jordan Blake',
    payments: [
      { date: 'Dec 1, 9:00 AM', amount: '$120.00', state: 'Paid' },
      { date: 'Dec 1, 9:01 AM', amount: '$120.00', state: 'Paid', flag: true },
      { date: 'Nov 1', amount: '$120.00', state: 'Paid' },
    ],
    messages: [
      { id: 1, from: 'customer', author: 'Marta Ruiz', text: 'Hi, our card was charged twice on Dec 1, $120 each. Can you refund one of them? Our finance team is asking.', when: '9:02 AM', file: 'card-statement-dec.pdf' },
      { id: 3, from: 'customer', author: 'Marta Ruiz', text: 'Also, could the refund go to the same card? We closed the other one.', when: '9:05 AM' },
      { id: 2, from: 'note', author: 'Jordan Blake', text: 'Billing shows a retry after a timeout. Both went through. Safe to refund the second one.', when: '9:20 AM' },
    ],
  },
  {
    id: 2, customer: 'Leo Park', email: 'leo@orbit.example', subject: 'SSO setup fails with an error', channel: 'Chat', status: 'Open', priority: 'High', assignee: ME, sla: 45, unread: true, plan: 'Business · 60 seats',
    tags: ['sso', 'setup'],
    messages: [
      { id: 1, from: 'customer', author: 'Leo Park', text: 'Trying to connect our identity provider and I get "invalid audience". What value should go there?', when: '10:11 AM' },
    ],
  },
  {
    id: 3, customer: 'Sana Iqbal', email: 'sana@greenleaf.example', subject: 'How do I export last year’s reports?', channel: 'Email', status: 'Pending', priority: 'Normal', assignee: 'Priya Nair', sla: 300, unread: false, plan: 'Pro · 3 seats',
    tags: ['reports'],
    messages: [
      { id: 1, from: 'customer', author: 'Sana Iqbal', text: 'We need all 2025 reports as spreadsheets for the auditors.', when: 'Yesterday' },
      { id: 2, from: 'agent', author: 'Priya Nair', text: 'Go to Reports, choose the year in the period filter and use Export. Does that cover what the auditors need?', when: 'Yesterday' },
    ],
  },
  {
    id: 4, customer: 'Tom Becker', email: 'tom@atlas.example', subject: 'Feature request: dark mode on mobile', channel: 'Chat', status: 'Open', priority: 'Low', assignee: 'Unassigned', sla: 1200, unread: false, plan: 'Free',
    tags: ['feature request', 'mobile'],
    messages: [
      { id: 1, from: 'customer', author: 'Tom Becker', text: 'Love the app. Any plans for dark mode in the mobile version?', when: 'Mon' },
    ],
  },
  {
    id: 5, customer: 'Ines Moreau', email: 'ines@pine.example', subject: 'Can’t invite a new teammate', channel: 'Email', status: 'Open', priority: 'Normal', assignee: 'Unassigned', sla: 90, unread: true, plan: 'Pro · 10 seats',
    tags: ['members'],
    messages: [
      { id: 1, from: 'customer', author: 'Ines Moreau', text: 'The invite button is greyed out when I try to add Marc.', when: '8:40 AM' },
    ],
  },
  {
    id: 6, customer: 'Kenji Sato', email: 'kenji@harbor.example', subject: 'Export to spreadsheet cuts long notes', channel: 'Email', status: 'Open', priority: 'Normal', assignee: ME, sla: 210, unread: false, plan: 'Business · 120 seats',
    tags: ['bug', 'export'],
    messages: [
      { id: 1, from: 'customer', author: 'Kenji Sato', text: 'Notes longer than about 250 characters are cut off when we export tasks. Attaching an example.', when: '7:48 AM', file: 'export-example.xlsx' },
      { id: 2, from: 'agent', author: 'Avery Chen', text: 'Thanks Kenji, I can reproduce it. I have passed it to the team and will update you here.', when: '8:15 AM' },
    ],
  },
  {
    id: 7, customer: 'Rosa Lima', email: 'rosa@summit.example', subject: 'Change the billing email', channel: 'Chat', status: 'Solved', priority: 'Low', assignee: ME, sla: 0, unread: false, plan: 'Pro · 5 seats',
    tags: ['billing'],
    messages: [
      { id: 1, from: 'customer', author: 'Rosa Lima', text: 'Can invoices go to accounts@summit.example from now on?', when: 'Yesterday' },
      { id: 2, from: 'agent', author: 'Avery Chen', text: 'Done. The next invoice goes to accounts@summit.example.', when: 'Yesterday' },
    ],
  },
];

const MACROS = [
  { label: 'Refund confirmed', text: 'Hi {first_name}, I have refunded the duplicate charge. It shows on your statement in 5 to 10 business days. Sorry for the trouble.' },
  { label: 'Seats are full', text: 'Hi {first_name}, your plan has no free seats, which is why the invite is disabled. An admin can add seats in Settings, Billing.' },
  { label: 'Ask for a screenshot', text: 'Hi {first_name}, could you send a screenshot of the error, with the full message? It helps us find the cause faster.' },
];

const initials = (name: string) => name.split(' ').map((part) => part[0]).join('');

/**
 * A support inbox: conversations filtered by mine, unassigned or all with the time left to reply, the
 * thread with replies and internal notes told apart, saved replies, assignment, priority and status, and
 * who the customer is. On small screens the list and the thread take turns.
 */
@Component({
  selector: 'app-support-inbox-block',
  imports: [
    LucideArrowLeft,
    LucideLock,
    LucideMail,
    LucideMessageCircle,
    LucidePaperclip,
    LucideZap,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="grid h-[calc(100dvh-3rem)] min-h-[36rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-border md:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)_17rem]">
      <section class="flex min-h-0 flex-col border-border md:border-r" [class.hidden]="openId() !== null" [class.md:flex]="true" aria-labelledby="inbox-title">
        <div class="grid gap-3 border-b border-border p-3">
          <h2 id="inbox-title" class="font-semibold">Inbox</h2>
          <cyr-select-button ariaLabel="Show" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="views()" [(value)]="view" />
          <cyr-input-text icon="search" ariaLabel="Search conversations" placeholder="Search" [(value)]="query" />
        </div>
        <ul class="min-h-0 flex-1 overflow-y-auto" aria-label="Conversations">
          @for (item of list(); track item.id) {
            <li>
              <cyr-button variant="ghost" [fluid]="true" buttonClass="!h-auto !justify-start !rounded-none !border-b !border-border !p-3 !text-left" [ariaPressed]="item.id === openId()" [class.bg-muted]="item.id === openId()" (pressed)="open(item.id)">
                <span class="grid w-full min-w-0 gap-1">
                  <span class="flex items-center gap-2">
                    @if (item.unread) { <span class="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread"></span> }
                    <span class="min-w-0 flex-1 truncate" [class.font-semibold]="item.unread">{{ item.customer }}</span>
                    <span class="shrink-0 text-xs" [class]="slaClass(item)">{{ slaText(item) }}</span>
                  </span>
                  <span class="truncate text-sm font-normal" [class.text-muted-foreground]="!item.unread">{{ item.subject }}</span>
                  <span class="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                    @if (item.channel === 'Email') { <svg lucideMail size="12" aria-hidden="true" /> } @else { <svg lucideMessageCircle size="12" aria-hidden="true" /> }
                    {{ item.channel }} · {{ item.status }}
                    @if (item.priority === 'Urgent' || item.priority === 'High') {
                      <cyr-badge size="sm" [severity]="item.priority === 'Urgent' ? 'danger' : 'warn'" [value]="item.priority" />
                    }
                  </span>
                </span>
              </cyr-button>
            </li>
          } @empty {
            <li class="p-6 text-center text-sm text-muted-foreground">Nothing here. Nice work.</li>
          }
        </ul>
      </section>

      @if (current(); as convo) {
        <section class="flex min-h-0 flex-col" [class.hidden]="openId() === null" [class.md:flex]="true" [attr.aria-label]="convo.subject">
          <div class="flex flex-wrap items-center gap-2 border-b border-border p-3">
            <cyr-button class="md:hidden" size="icon" variant="ghost" ariaLabel="Back to the inbox" (pressed)="openId.set(null)"><svg lucideArrowLeft size="18" /></cyr-button>
            <div class="min-w-0 flex-1">
              <h3 class="truncate font-semibold">{{ convo.subject }}</h3>
              <p class="truncate text-xs text-muted-foreground">#{{ 4200 + convo.id }} · {{ convo.customer }} · {{ convo.channel }}</p>
              <p class="mt-1.5 flex flex-wrap items-center gap-1.5">
                @for (tag of convo.tags; track tag) { <span class="rounded bg-muted px-1.5 py-0.5 text-xs">{{ tag }}</span> }
                @if (convo.viewer) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300"><span class="size-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>{{ convo.viewer }} is viewing</span>
                }
              </p>
            </div>
            <cyr-select class="w-36" size="sm" ariaLabel="Assignee" [options]="agents" [value]="convo.assignee" (valueChange)="patch({ assignee: $event })" />
            <cyr-select class="w-28" size="sm" ariaLabel="Priority" [options]="priorities" [value]="convo.priority" (valueChange)="patch({ priority: $event })" />
          </div>

          <ol #thread class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-label="Messages">
            @for (message of convo.messages; track message.id) {
              @if (message.from === 'note') {
                <li class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
                  <p class="mb-1 flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300"><svg lucideLock size="12" aria-hidden="true" />Internal note · {{ message.author }} · {{ message.when }}</p>
                  <p>{{ message.text }}</p>
                </li>
              } @else {
                <li class="flex gap-3" [class.flex-row-reverse]="message.from === 'agent'">
                  <cyr-avatar size="sm" [initials]="initials(message.author)" />
                  <div class="max-w-[80%]">
                    <p class="mb-1 text-xs text-muted-foreground" [class.text-right]="message.from === 'agent'">{{ message.author }} · {{ message.when }}</p>
                    <p class="rounded-lg px-3 py-2 text-sm" [class]="message.from === 'agent' ? 'bg-primary text-primary-foreground' : 'bg-muted'">{{ message.text }}</p>
                    @if (message.file) {
                      <a class="mt-1.5 inline-flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()"><svg lucidePaperclip size="12" aria-hidden="true" />{{ message.file }}</a>
                    }
                  </div>
                </li>
              }
            }
          </ol>

          <form class="grid gap-2 border-t border-border p-3" [class.bg-amber-50]="mode() === 'Internal note'" [class.dark:bg-amber-950/20]="mode() === 'Internal note'" novalidate (submit)="send($event)">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <cyr-select-button size="sm" ariaLabel="Reply or note" [allowEmpty]="false" [options]="modes" [(value)]="mode" />
              <cyr-button size="sm" variant="ghost" ariaHaspopup="menu" (pressed)="macroMenu.toggle($event)"><svg lucideZap size="14" aria-hidden="true" />Saved replies</cyr-button>
            </div>
            <cyr-textarea [ariaLabel]="mode() === 'Reply' ? 'Reply to ' + convo.customer : 'Internal note'" [rows]="3" [placeholder]="mode() === 'Reply' ? 'Reply to ' + convo.customer + ' by ' + convo.channel.toLowerCase() : 'Only your team sees this'" [(value)]="draft" />
            <div class="flex flex-wrap items-center justify-end gap-2">
              @if (mode() === 'Reply') {
                <cyr-select class="w-44" size="sm" ariaLabel="Status after sending" [options]="statuses" [(value)]="after" />
              }
              <cyr-button type="submit" [disabled]="!draft().trim()">{{ mode() === 'Reply' ? 'Send' : 'Add note' }}</cyr-button>
            </div>
          </form>
        </section>

        <aside class="hidden min-h-0 overflow-y-auto border-l border-border p-4 text-sm xl:block" aria-label="Customer">
          <div class="flex items-center gap-3">
            <cyr-avatar [initials]="initials(convo.customer)" />
            <div class="min-w-0">
              <p class="truncate font-medium">{{ convo.customer }}</p>
              <p class="truncate text-muted-foreground">{{ convo.email }}</p>
            </div>
          </div>
          <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            <dt class="text-muted-foreground">Plan</dt><dd>{{ convo.plan }}</dd>
            <dt class="text-muted-foreground">Status</dt><dd>{{ convo.status }}</dd>
            <dt class="text-muted-foreground">Since</dt><dd>March 2024</dd>
            <dt class="text-muted-foreground">Tickets</dt><dd>4 before, all solved</dd>
          </dl>
          @if (convo.payments) {
            <h4 class="mt-6 font-medium">Payments</h4>
            <ul class="mt-2 grid gap-1.5">
              @for (payment of convo.payments; track $index) {
                <li class="flex items-center justify-between gap-2 rounded-md px-2 py-1.5" [class.bg-red-50]="payment.flag" [class.dark:bg-red-950/30]="payment.flag">
                  <span><span class="block">{{ payment.date }}</span>@if (payment.flag) { <span class="text-xs text-red-700 dark:text-red-400">Possible duplicate</span> }</span>
                  <span class="font-medium tabular-nums">{{ payment.amount }}</span>
                </li>
              }
            </ul>
            <cyr-button class="mt-2" size="sm" variant="outline" [disabled]="convo.refunded" (pressed)="refund(convo)">{{ convo.refunded ? 'Refunded $120.00' : 'Refund $120.00' }}</cyr-button>
          }
          <h4 class="mt-6 font-medium">Recent</h4>
          <ul class="mt-2 grid gap-2 text-muted-foreground">
            <li>Upgraded to Pro · Oct 2</li>
            <li>Asked about exports · Aug 14</li>
            <li>Rated support 5 of 5 · Aug 14</li>
          </ul>
        </aside>
      } @else {
        <div class="hidden place-items-center text-sm text-muted-foreground md:grid xl:col-span-2">Choose a conversation.</div>
      }
    </div>

    <cyr-menu #macroMenu popup ariaLabel="Saved replies" [items]="macroItems" />
    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class SupportInboxBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly injector = inject(Injector);
  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');

  protected readonly key = KEY;
  protected readonly initials = initials;
  protected readonly agents = AGENTS;
  protected readonly priorities: Priority[] = ['Low', 'Normal', 'High', 'Urgent'];
  protected readonly modes = ['Reply', 'Internal note'];
  protected readonly statuses = ['Send and keep open', 'Send as pending', 'Send and solve'];

  protected readonly conversations = signal<readonly Conversation[]>(CONVERSATIONS);
  protected readonly view = signal('mine');
  protected readonly query = signal('');
  protected readonly openId = signal<number | null>(typeof window !== 'undefined' && window.innerWidth < 768 ? null : 1);
  protected readonly mode = signal('Reply');
  protected readonly draft = signal('');
  protected readonly after = signal('Send and solve');
  private sequence = 100;

  protected readonly macroItems = MACROS.map((macro) => ({ label: macro.label, command: () => this.draft.set(macro.text.replace('{first_name}', this.current()?.customer.split(' ')[0] ?? 'there')) }));

  protected readonly views = computed(() => {
    const active = this.conversations().filter((item) => item.status !== 'Solved');
    return [
      { value: 'mine', label: `Mine ${active.filter((item) => item.assignee === ME).length}` },
      { value: 'unassigned', label: `Unassigned ${active.filter((item) => item.assignee === 'Unassigned').length}` },
      { value: 'all', label: 'All' },
    ];
  });

  protected readonly list = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.conversations()
      .filter((item) => {
        if (this.view() === 'mine') return item.assignee === ME && item.status !== 'Solved';
        if (this.view() === 'unassigned') return item.assignee === 'Unassigned' && item.status !== 'Solved';
        return true;
      })
      .filter((item) => !query || `${item.customer} ${item.subject}`.toLowerCase().includes(query))
      .sort((a, b) => a.sla - b.sla);
  });

  protected readonly current = computed(() => this.conversations().find((item) => item.id === this.openId()) ?? null);

  protected slaText(item: Conversation): string {
    if (item.status === 'Solved') return 'Solved';
    if (item.status === 'Pending') return 'Waiting';
    if (item.sla < 0) return `${-item.sla} min late`;
    return item.sla < 60 ? `${item.sla} min` : `${Math.round(item.sla / 60)} h`;
  }

  protected slaClass(item: Conversation): string {
    if (item.status !== 'Open') return 'text-muted-foreground';
    if (item.sla < 0) return 'font-medium text-red-700 dark:text-red-400';
    return item.sla < 60 ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground';
  }

  /** Shows the newest message once the thread has rendered it. */
  private scrollToEnd(): void {
    afterNextRender(() => {
      const thread = this.thread()?.nativeElement;
      thread?.scrollTo({ top: thread.scrollHeight });
    }, { injector: this.injector });
  }

  protected open(id: number): void {
    this.openId.set(id);
    this.draft.set('');
    this.scrollToEnd();
    this.mode.set('Reply');
    this.update(id, { unread: false });
  }

  protected patch(change: Partial<Conversation>): void {
    const id = this.openId();
    if (id !== null) {
      this.update(id, change);
    }
  }

  protected send(event: Event): void {
    event.preventDefault();
    const convo = this.current();
    if (!convo) return;
    const note = this.mode() === 'Internal note';
    const message: Message = { id: ++this.sequence, from: note ? 'note' : 'agent', author: ME, text: this.draft().trim(), when: 'Just now' };
    const status: Status = note ? convo.status : this.after() === 'Send and solve' ? 'Solved' : this.after() === 'Send as pending' ? 'Pending' : 'Open';
    this.update(convo.id, { messages: [...convo.messages, message], status, assignee: convo.assignee === 'Unassigned' ? ME : convo.assignee, sla: note ? convo.sla : 1440 });
    this.draft.set('');
    this.scrollToEnd();
    if (!note) {
      this.toasts.show({ key: KEY, title: status === 'Solved' ? 'Sent and solved' : 'Reply sent', description: `To ${convo.email}`, severity: 'success', life: 3000 });
    }
  }

  protected refund(convo: Conversation): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Refund $120.00 to ${convo.customer}?`,
      message: 'It goes back to the card ending 4242. This cannot be undone.',
      acceptLabel: 'Refund $120.00',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => {
        this.update(convo.id, { refunded: true });
        this.toasts.show({ key: KEY, title: 'Refund issued', description: '$120.00 back to the card ending 4242. It takes 5 to 10 business days.', severity: 'success', life: 4000 });
      },
    });
  }

  private update(id: number, change: Partial<Conversation>): void {
    this.conversations.update((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }
}
