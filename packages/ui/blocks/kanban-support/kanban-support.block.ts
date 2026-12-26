import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { LucideClock, LucideEllipsis, LucidePlus, LucideSend } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrKanbanColumnActionsDirective,
  CyrKanbanComponent,
  CyrKanbanItemDirective,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTextareaComponent,
  type CyrKanbanColumn,
  type CyrKanbanMoveEvent,
  type CyrKanbanOpenEvent,
} from '@ui';

type Priority = 'Urgent' | 'High' | 'Normal';

interface Message {
  id: number;
  from: 'customer' | 'agent';
  author: string;
  text: string;
  when: string;
}

interface Ticket {
  id: string;
  subject: string;
  customer: string;
  priority: Priority;
  /** Minutes left to answer within the agreed time. */
  left: number;
  agent: string;
  messages: readonly Message[];
}

const AGENTS = [
  { initials: 'AO', name: 'Ana Ortiz' },
  { initials: 'LM', name: 'Lucía Méndez' },
  { initials: 'TK', name: 'Tomás Klein' },
  { initials: 'JB', name: 'Jonas Berg' },
];
const PRIORITY_ORDER: Record<Priority, number> = { Urgent: 0, High: 1, Normal: 2 };
/** Minutes to answer that each priority gets when a ticket is created. */
const PRIORITY_TIME: Record<Priority, number> = { Urgent: 60, High: 240, Normal: 1440 };

let nextId = 1;
const id = () => nextId++;

function ask(customer: string, text: string, when: string): Message {
  return { id: id(), from: 'customer', author: customer, text, when };
}

/**
 * A support queue: search and a priority filter over the board, moves that apply to the whole queue, new tickets
 * that need a subject and a customer, stages that sort by time left or priority, and the conversation of each
 * ticket in a dialog, with a reply box and its priority, agent and state.
 */
@Component({
  selector: 'app-kanban-support-block',
  imports: [
    FormField,
    LucideClock,
    LucideEllipsis,
    LucidePlus,
    LucideSend,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrKanbanColumnActionsDirective,
    CyrKanbanComponent,
    CyrKanbanItemDirective,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Support queue</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Escalated tickets, by state. The clock shows the time left to answer.
        </p>
      </div>
      <cyr-button (click)="startTicket()"><svg lucidePlus size="16" /> New ticket</cyr-button>
    </div>

    <div class="mt-4 flex flex-wrap items-end gap-3">
      <cyr-input-text
        class="w-full sm:w-64"
        label="Search tickets"
        type="search"
        [debounce]="0"
        [(value)]="query"
      />
      <cyr-select-button ariaLabel="Priority" [options]="priorities" [(value)]="priority" />
      <p class="text-sm text-muted-foreground sm:ms-auto" aria-live="polite">
        {{ shownCount() }} of {{ allCount() }} tickets
      </p>
    </div>
    <p class="sr-only" aria-live="polite">{{ status() }}</p>

    <cyr-kanban
      class="mt-6"
      ariaLabel="Support queue"
      [columns]="visible()"
      [itemLabel]="label"
      [trackBy]="key"
      (moved)="move($event)"
      (itemOpen)="open($event)"
    >
      <ng-template cyrKanbanItem let-ticket>
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-xs text-muted-foreground">{{ ticket.id }}</span>
          <cyr-badge [value]="ticket.priority" [severity]="severity(ticket.priority)" size="sm" />
        </div>
        <p class="mt-2 text-sm font-medium">{{ ticket.subject }}</p>
        <p class="mt-0.5 text-xs text-muted-foreground">
          {{ ticket.customer }} · {{ ticket.messages.length }} messages
        </p>
        <div class="mt-3 flex items-center justify-between gap-2">
          <span
            class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums"
            [class]="
              ticket.left < 60
                ? 'bg-destructive-solid text-destructive-foreground'
                : 'bg-muted text-muted-foreground'
            "
          >
            <svg lucideClock size="12" />{{ time(ticket.left) }} left
          </span>
          <cyr-avatar [initials]="ticket.agent" size="sm" />
        </div>
      </ng-template>
      <ng-template cyrKanbanColumnActions let-column>
        <cyr-button
          variant="ghost"
          size="icon"
          buttonClass="size-7 text-muted-foreground"
          ariaHaspopup="menu"
          [ariaLabel]="'Sort ' + column.title"
          (pressed)="openMenu($event, column.id)"
        >
          <svg lucideEllipsis size="16" />
        </cyr-button>
      </ng-template>
    </cyr-kanban>

    <cyr-menu #stateMenu popup ariaLabel="Sort the state" [items]="sortItems" />

    <cyr-dialog width="30rem" header="New ticket" [(visible)]="creating">
      <form class="grid gap-4" novalidate (submit)="addTicket($event)">
        <cyr-input-text label="Subject" fluid [formField]="draft.subject" />
        <cyr-input-text label="Customer" fluid [formField]="draft.customer" />
        <cyr-textarea
          label="What does the customer need?"
          fluid
          [rows]="3"
          [formField]="draft.message"
        />
        <cyr-select-button
          ariaLabel="Priority of the ticket"
          [options]="levels"
          [formField]="draft.priority"
        />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="creating.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Add ticket</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog
      width="46rem"
      [header]="selected() ? selected()!.id + ' ' + selected()!.subject : ''"
      [(visible)]="detailsOpen"
    >
      @if (selected(); as ticket) {
        <div class="grid gap-6 md:grid-cols-[1fr_13rem]">
          <section aria-labelledby="conversation-title">
            <h3 id="conversation-title" class="sr-only">Conversation</h3>
            <ol class="grid max-h-80 gap-3 overflow-y-auto pe-1">
              @for (message of ticket.messages; track message.id) {
                <li class="flex gap-3" [class.flex-row-reverse]="message.from === 'agent'">
                  <cyr-avatar [initials]="initialsOf(message.author)" size="sm" class="shrink-0" />
                  <div
                    class="max-w-[80%] rounded-lg px-3 py-2 text-sm"
                    [class]="
                      message.from === 'agent' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    "
                  >
                    <p class="text-xs font-medium opacity-80">
                      {{ message.author }} · {{ message.when }}
                    </p>
                    <p class="mt-1">{{ message.text }}</p>
                  </div>
                </li>
              }
            </ol>
            <form class="mt-4 grid gap-2" novalidate (submit)="sendReply($event)">
              <cyr-textarea label="Reply" fluid [rows]="3" [formField]="reply.text" />
              <cyr-button class="justify-self-end" type="submit"
                ><svg lucideSend size="16" /> Send reply</cyr-button
              >
            </form>
          </section>
          <aside class="grid content-start gap-4" aria-label="Ticket settings">
            <cyr-select
              label="State"
              fluid
              [options]="stateOptions()"
              optionLabel="title"
              optionValue="id"
              [value]="stateOf(ticket.id)"
              (valueChange)="moveTo($event)"
            />
            <cyr-select
              label="Priority"
              fluid
              [options]="levels"
              [value]="ticket.priority"
              (valueChange)="setPriority($event)"
            />
            <cyr-select
              label="Agent"
              fluid
              [options]="agents"
              optionLabel="name"
              optionValue="initials"
              [value]="ticket.agent"
              (valueChange)="patch({ agent: $event })"
            />
            <p class="text-sm text-muted-foreground">
              Customer: <span class="font-medium text-foreground">{{ ticket.customer }}</span>
            </p>
          </aside>
        </div>
      }
    </cyr-dialog>
  `,
})
export class KanbanSupportBlock {
  private readonly stateMenu = viewChild.required<CyrMenuComponent>('stateMenu');

  readonly priorities = ['All', 'Urgent', 'High', 'Normal'];
  readonly levels: Priority[] = ['Urgent', 'High', 'Normal'];
  readonly agents = AGENTS;
  readonly priority = signal('All');
  readonly query = signal('');
  readonly status = signal('');

  /** The whole queue. The board shows a filtered copy of it. */
  private readonly queue = signal<CyrKanbanColumn<Ticket>[]>([
    {
      id: 'new',
      title: 'New',
      items: [
        {
          id: 'T-4821',
          subject: 'Charged twice for June',
          customer: 'Marta Ruiz',
          priority: 'Urgent',
          left: 35,
          agent: 'AO',
          messages: [
            ask(
              'Marta Ruiz',
              'My card shows two charges of $86 for June. Please refund one.',
              '25 min ago',
            ),
          ],
        },
        {
          id: 'T-4824',
          subject: 'Cannot export reports',
          customer: 'Bluepeak Labs',
          priority: 'High',
          left: 190,
          agent: 'TK',
          messages: [
            ask(
              'Bluepeak Labs',
              'The export button spins and never downloads the file.',
              '50 min ago',
            ),
          ],
        },
      ],
    },
    {
      id: 'working',
      title: 'Working on it',
      items: [
        {
          id: 'T-4810',
          subject: 'Login loops on mobile',
          customer: 'Marlow Health',
          priority: 'Urgent',
          left: 50,
          agent: 'LM',
          messages: [
            ask(
              'Marlow Health',
              'After signing in on the phone, the app sends us back to the sign in page.',
              '2 h ago',
            ),
            {
              id: id(),
              from: 'agent',
              author: 'Lucía Méndez',
              text: 'Thanks. Which phone and browser do you use?',
              when: '1 h ago',
            },
            ask('Marlow Health', 'An iPhone with the default browser.', '40 min ago'),
          ],
        },
        {
          id: 'T-4815',
          subject: 'Invoice address is wrong',
          customer: 'Pine & Oak',
          priority: 'Normal',
          left: 600,
          agent: 'AO',
          messages: [ask('Pine & Oak', 'Our new address is not on the June invoice.', 'Yesterday')],
        },
      ],
    },
    {
      id: 'waiting',
      title: 'Waiting on customer',
      items: [
        {
          id: 'T-4799',
          subject: 'Plan upgrade did not apply',
          customer: 'Harbor Freight Co.',
          priority: 'High',
          left: 320,
          agent: 'JB',
          messages: [
            ask('Harbor Freight Co.', 'We paid for 40 seats but still see 25.', 'Yesterday'),
          ],
        },
      ],
    },
    {
      id: 'solved',
      title: 'Solved',
      items: [
        {
          id: 'T-4788',
          subject: 'Reset two-factor',
          customer: 'Diego Sosa',
          priority: 'Normal',
          left: 1440,
          agent: 'TK',
          messages: [ask('Diego Sosa', 'I lost my phone and cannot sign in.', '2 days ago')],
        },
      ],
    },
  ]);

  private matches(ticket: Ticket): boolean {
    const query = this.query().trim().toLowerCase();
    const priority = this.priority();
    return (
      (priority === 'All' || ticket.priority === priority) &&
      (query === '' ||
        `${ticket.id} ${ticket.subject} ${ticket.customer}`.toLowerCase().includes(query))
    );
  }

  readonly visible = computed(() =>
    this.queue().map((column) => ({
      ...column,
      items: column.items.filter((ticket) => this.matches(ticket)),
    })),
  );
  readonly allCount = computed(() =>
    this.queue().reduce((sum, column) => sum + column.items.length, 0),
  );
  readonly shownCount = computed(() =>
    this.visible().reduce((sum, column) => sum + column.items.length, 0),
  );
  readonly stateOptions = computed(() => this.queue().map(({ id, title }) => ({ id, title })));

  readonly label = (ticket: Ticket) => `${ticket.id} ${ticket.subject}`;
  readonly key = (ticket: Ticket) => ticket.id;

  /** A move on the filtered board, applied to the whole queue: the ticket goes before the one it was dropped above. */
  move(event: CyrKanbanMoveEvent<Ticket>): void {
    const shown = this.visible().find((column) => column.id === event.to.column)?.items ?? [];
    const before = shown.filter((ticket) => ticket.id !== event.item.id)[event.to.index];
    this.place(event.item.id, event.to.column, before?.id);
  }

  /** Puts a ticket in a state, before another ticket or at the end. */
  private place(ticketId: string, state: string, beforeId?: string): void {
    const ticket = this.find(ticketId);
    if (!ticket) return;
    this.queue.update((queue) =>
      queue.map((column) => {
        const items = column.items.filter((item) => item.id !== ticketId);
        if (column.id === state) {
          const index =
            beforeId === undefined ? -1 : items.findIndex((item) => item.id === beforeId);
          items.splice(index < 0 ? items.length : index, 0, ticket);
        }
        return { ...column, items };
      }),
    );
    this.status.set(`${ticketId} moved to ${this.titleOf(state)}.`);
  }

  private titleOf(state: string | null): string {
    return this.queue().find((column) => column.id === state)?.title ?? '';
  }

  // Sorting ---------------------------------------------------------------------

  private readonly menuState = signal<string | null>(null);
  readonly sortItems = [
    { label: 'Least time left first', command: () => this.sortState((a, b) => a.left - b.left) },
    {
      label: 'Highest priority first',
      command: () =>
        this.sortState((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]),
    },
  ];

  openMenu(event: Event, state: string): void {
    this.menuState.set(state);
    this.stateMenu().toggle(event);
  }

  private sortState(compare: (a: Ticket, b: Ticket) => number): void {
    const state = this.menuState();
    this.queue.update((queue) =>
      queue.map((column) =>
        column.id === state ? { ...column, items: [...column.items].sort(compare) } : column,
      ),
    );
    this.status.set(`${this.titleOf(state)} sorted.`);
  }

  // New ticket ------------------------------------------------------------------

  readonly creating = signal(false);
  private readonly model = signal({
    subject: '',
    customer: '',
    message: '',
    priority: 'Normal' as Priority,
  });
  readonly draft = form(this.model, (path) => {
    required(path.subject, { message: 'Enter the subject.' });
    required(path.customer, { message: 'Enter the customer.' });
    required(path.message, { message: 'Write what the customer needs.' });
  });
  private next = 4830;

  startTicket(): void {
    this.model.set({ subject: '', customer: '', message: '', priority: 'Normal' });
    this.draft().reset();
    this.creating.set(true);
  }

  addTicket(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { subject, customer, message, priority } = this.model();
      const ticket: Ticket = {
        id: `T-${this.next++}`,
        subject: subject.trim(),
        customer: customer.trim(),
        priority,
        left: PRIORITY_TIME[priority],
        agent: 'AO',
        messages: [ask(customer.trim(), message.trim(), 'Just now')],
      };
      this.queue.update((queue) =>
        queue.map((column) =>
          column.id === 'new' ? { ...column, items: [ticket, ...column.items] } : column,
        ),
      );
      this.creating.set(false);
      this.status.set(`${ticket.id} added to New.`);
      return undefined;
    });
  }

  // Details ---------------------------------------------------------------------

  private readonly openId = signal<string | null>(null);
  readonly detailsOpen = signal(false);
  readonly selected = computed(() => this.find(this.openId()));

  private find(ticketId: string | null): Ticket | undefined {
    return this.queue()
      .flatMap((column) => column.items)
      .find((ticket) => ticket.id === ticketId);
  }

  open(event: CyrKanbanOpenEvent<Ticket>): void {
    this.openId.set(event.item.id);
    this.replyModel.set({ text: '' });
    this.reply().reset();
    this.detailsOpen.set(true);
  }

  stateOf(ticketId: string): string {
    return (
      this.queue().find((column) => column.items.some((ticket) => ticket.id === ticketId))?.id ?? ''
    );
  }

  patch(values: Partial<Ticket>): void {
    const ticketId = this.openId();
    this.queue.update((queue) =>
      queue.map((column) => ({
        ...column,
        items: column.items.map((ticket) =>
          ticket.id === ticketId ? { ...ticket, ...values } : ticket,
        ),
      })),
    );
  }

  setPriority(priority: Priority): void {
    this.patch({ priority });
  }

  moveTo(state: string): void {
    const ticketId = this.openId();
    if (ticketId && state && state !== this.stateOf(ticketId)) this.place(ticketId, state);
  }

  private readonly replyModel = signal({ text: '' });
  readonly reply = form(this.replyModel, (path) =>
    required(path.text, { message: 'Write the reply first.' }),
  );

  /** Sends the reply and waits on the customer, as the ticket is now on their side. */
  sendReply(event: Event): void {
    event.preventDefault();
    void submit(this.reply, async () => {
      const ticket = this.selected();
      if (!ticket) return undefined;
      const agent = AGENTS.find((item) => item.initials === ticket.agent)?.name ?? 'Support';
      this.patch({
        messages: [
          ...ticket.messages,
          {
            id: id(),
            from: 'agent',
            author: agent,
            text: this.replyModel().text.trim(),
            when: 'Just now',
          },
        ],
      });
      if (this.stateOf(ticket.id) !== 'solved') this.place(ticket.id, 'waiting');
      this.replyModel.set({ text: '' });
      this.reply().reset();
      this.status.set(`Reply sent to ${ticket.customer}.`);
      return undefined;
    });
  }

  // Display helpers ---------------------------------------------------------------

  initialsOf(name: string): string {
    return name
      .split(/\s+/)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  severity(priority: Priority): 'danger' | 'warn' | 'secondary' {
    return priority === 'Urgent' ? 'danger' : priority === 'High' ? 'warn' : 'secondary';
  }

  time(minutes: number): string {
    return minutes < 60
      ? `${minutes} min`
      : minutes < 1440
        ? `${Math.round(minutes / 60)} h`
        : `${Math.round(minutes / 1440)} d`;
  }
}
