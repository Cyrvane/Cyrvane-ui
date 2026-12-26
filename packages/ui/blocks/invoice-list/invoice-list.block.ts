import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormField, form, min, required, submit, validate } from '@angular/forms/signals';
import { LucideEllipsis, LucidePlus, LucideSend, LucideX } from '@lucide/angular';
import {
  ConfirmationService,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrMeterGroupComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrMeterItem,
  type CyrTableColumn,
} from '@ui';

type State = 'Draft' | 'Sent' | 'Partial' | 'Paid' | 'Overdue' | 'Void';

interface Invoice {
  id: string;
  customer: string;
  email: string;
  issued: string;
  /** Days from today to the due date; negative when it is past. */
  due: number;
  total: number;
  paid: number;
  state: State;
  reminded?: string;
  /** When the customer first opened the invoice from the email. */
  viewed?: string;
}

const KEY = 'invoice-list';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const TODAY = new Date(2026, 11, 15);

const INVOICES: Invoice[] = [
  { id: 'INV-1048', customer: 'Northwind Traders', email: 'ap@northwind.example', issued: 'Dec 14', due: 30, total: 4820, paid: 0, state: 'Draft' },
  { id: 'INV-1047', customer: 'Bluebird Studio', email: 'hello@bluebird.example', issued: 'Dec 10', due: 25, total: 1250, paid: 0, state: 'Sent', viewed: 'Dec 11' },
  { id: 'INV-1046', customer: 'Harbor Logistics', email: 'billing@harbor.example', issued: 'Dec 2', due: 17, total: 9600, paid: 4800, state: 'Partial', viewed: 'Dec 3' },
  { id: 'INV-1045', customer: 'Greenleaf Market', email: 'accounts@greenleaf.example', issued: 'Nov 28', due: 13, total: 2310.5, paid: 0, state: 'Sent', viewed: 'Nov 29' },
  { id: 'INV-1044', customer: 'Summit Dental', email: 'office@summit.example', issued: 'Nov 15', due: -0, total: 780, paid: 0, state: 'Sent' },
  { id: 'INV-1043', customer: 'Orbit Labs', email: 'finance@orbit.example', issued: 'Nov 3', due: -12, total: 6400, paid: 0, state: 'Overdue', reminded: 'Reminded Dec 10', viewed: 'Nov 4' },
  { id: 'INV-1042', customer: 'Copper Kettle Café', email: 'owner@copperkettle.example', issued: 'Oct 30', due: -16, total: 540, paid: 0, state: 'Overdue' },
  { id: 'INV-1041', customer: 'Harbor Logistics', email: 'billing@harbor.example', issued: 'Oct 21', due: -25, total: 9600, paid: 9600, state: 'Paid' },
  { id: 'INV-1040', customer: 'Atlas Fitness', email: 'billing@atlas.example', issued: 'Oct 12', due: -34, total: 1980, paid: 0, state: 'Overdue', reminded: 'Reminded twice' },
  { id: 'INV-1039', customer: 'Northwind Traders', email: 'ap@northwind.example', issued: 'Oct 5', due: -41, total: 4820, paid: 4820, state: 'Paid' },
  { id: 'INV-1038', customer: 'Bluebird Studio', email: 'hello@bluebird.example', issued: 'Sep 28', due: -48, total: 1250, paid: 1250, state: 'Paid' },
  { id: 'INV-1037', customer: 'Pine & Co.', email: 'team@pine.example', issued: 'Sep 20', due: -56, total: 300, paid: 0, state: 'Void' },
];

const FILTERS = ['All', 'Draft', 'Unpaid', 'Overdue', 'Paid'] as const;
type Filter = (typeof FILTERS)[number];

const SEVERITY: Record<State, 'secondary' | 'info' | 'warn' | 'success' | 'danger' | 'contrast'> = {
  Draft: 'secondary',
  Sent: 'info',
  Partial: 'warn',
  Paid: 'success',
  Overdue: 'danger',
  Void: 'contrast',
};

const money = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const cents = (value: number) => Math.round(value * 100) / 100;
const open = (invoice: Invoice) => ['Sent', 'Partial', 'Overdue'].includes(invoice.state);
/** Late and with something left to pay, whether or not part of it was paid. */
const overdue = (invoice: Invoice) => open(invoice) && invoice.due < 0;
const balance = (invoice: Invoice) => cents(invoice.total - invoice.paid);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The invoices of a business: what is outstanding, overdue and collected, filters by state with counts,
 * search by customer or number, the due date as days left or late, partial payments with the balance, a
 * menu per invoice to send, remind, record a payment, duplicate or void, and reminders for the selection.
 */
@Component({
  selector: 'app-invoice-list-block',
  imports: [
    FormField,
    LucideEllipsis,
    LucidePlus,
    LucideSend,
    LucideX,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrDrawerComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrMeterGroupComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight">Invoices</h2>
        <p class="mt-1 text-sm text-muted-foreground">{{ invoices().length }} invoices · amounts in US dollars</p>
      </div>
      <cyr-button><svg lucidePlus size="16" aria-hidden="true" />New invoice</cyr-button>
    </header>

    <dl class="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
      <div class="bg-background p-4">
        <dt class="text-sm text-muted-foreground">Outstanding</dt>
        <dd class="mt-1 text-xl font-semibold tabular-nums">{{ money(stats().outstanding) }}</dd>
        <dd class="text-xs text-muted-foreground">{{ stats().openCount }} invoices</dd>
      </div>
      <div class="bg-background p-4">
        <dt class="text-sm text-muted-foreground">Overdue</dt>
        <dd class="mt-1 text-xl font-semibold tabular-nums text-destructive">{{ money(stats().overdue) }}</dd>
        <dd class="text-xs text-muted-foreground">{{ stats().overdueCount }} invoices</dd>
      </div>
      <div class="bg-background p-4">
        <dt class="text-sm text-muted-foreground">Collected in 90 days</dt>
        <dd class="mt-1 text-xl font-semibold tabular-nums">{{ money(stats().collected) }}</dd>
        <dd class="text-xs text-green-700 dark:text-green-400">+18% on the period before</dd>
      </div>
      <div class="bg-background p-4">
        <dt class="text-sm text-muted-foreground">Average time to pay</dt>
        <dd class="mt-1 text-xl font-semibold tabular-nums">23 days</dd>
        <dd class="text-xs text-muted-foreground">Terms are net 30</dd>
      </div>
    </dl>

    <section class="mt-4 grid gap-2 rounded-lg border border-border p-4" aria-labelledby="aging-title">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="aging-title" class="text-sm font-medium">Unpaid by age</h3>
        <p class="text-xs text-muted-foreground">How long unpaid invoices have been due</p>
      </div>
      <cyr-meter-group labelPosition="none" [max]="stats().outstanding" [values]="aging()" />
      <ul class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        @for (bucket of aging(); track bucket.label) {
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full" [style.background]="bucket.color" aria-hidden="true"></span><span class="text-muted-foreground">{{ bucket.label }}</span><span class="font-medium tabular-nums">{{ money(bucket.value) }}</span></li>
        }
      </ul>
    </section>

    <div class="mt-6 flex flex-wrap items-end gap-3">
      <cyr-select-button class="max-w-full overflow-x-auto" ariaLabel="Show" [allowEmpty]="false" [options]="filterOptions()" optionLabel="label" optionValue="value" [(value)]="filter" />
      <cyr-input-text class="min-w-0 flex-1 sm:max-w-xs sm:flex-none" icon="search" placeholder="Customer or number" ariaLabel="Search invoices" [(value)]="query" />
    </div>

    @if (selected().length) {
      <div class="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-2" role="region" aria-label="Selection">
        <span class="text-sm font-medium">{{ selected().length }} selected</span>
        <cyr-button size="sm" variant="outline" [disabled]="!selectionOverdue().length" (pressed)="remind(selectionOverdue())">
          <svg lucideSend size="14" aria-hidden="true" />Remind {{ selectionOverdue().length }} overdue
        </cyr-button>
        <cyr-button size="icon" variant="ghost" ariaLabel="Clear the selection" (pressed)="selection.set([])"><svg lucideX size="14" /></cyr-button>
      </div>
    }

    <cyr-table
      #table
      class="mt-4"
      caption="Invoices"
      selectionMode="multiple"
      minWidth="56rem"
      emptyMessage="No invoices match. Try another filter."
      [columns]="columns"
      [rows]="visible()"
      [selection]="selected()"
      (selectionChange)="selection.set($event)"
    >
      <ng-template cyrTableCell="id" [cyrTableCellOf]="table" let-invoice>
        <span class="font-mono text-sm font-medium">{{ invoice.id }}</span>
      </ng-template>
      <ng-template cyrTableCell="customer" [cyrTableCellOf]="table" let-invoice>
        <cyr-button variant="link" buttonClass="!h-auto !px-0 !py-0 !font-medium !text-foreground" [ariaLabel]="'Open ' + invoice.id + ', ' + invoice.customer" (pressed)="$event.stopPropagation(); openDetail(invoice)">{{ invoice.customer }}</cyr-button>
        <span class="block text-xs text-muted-foreground">{{ invoice.email }}</span>
      </ng-template>
      <ng-template cyrTableCell="due" [cyrTableCellOf]="table" let-invoice>
        <span class="block">{{ dueDate(invoice) }}</span>
        <span class="block text-xs" [class]="dueClass(invoice)">{{ dueText(invoice) }}</span>
      </ng-template>
      <ng-template cyrTableCell="total" [cyrTableCellOf]="table" let-invoice>
        <span class="block tabular-nums">{{ money(invoice.total) }}</span>
        @if (invoice.state === 'Partial') {
          <span class="block text-xs text-muted-foreground tabular-nums">{{ money(balance(invoice)) }} left</span>
        }
      </ng-template>
      <ng-template cyrTableCell="state" [cyrTableCellOf]="table" let-invoice>
        <cyr-badge size="sm" [value]="invoice.state" [severity]="severity[invoice.state]" />
      </ng-template>
      <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-invoice>
        <span class="flex justify-end">
          <cyr-button size="icon" variant="ghost" ariaHaspopup="menu" [ariaLabel]="'Actions for ' + invoice.id" (pressed)="$event.stopPropagation(); openMenu($event, invoice)">
            <svg lucideEllipsis size="16" />
          </cyr-button>
        </span>
      </ng-template>
    </cyr-table>

    <cyr-menu #rowMenu popup ariaLabel="Invoice actions" [items]="rowItems()" />

    <cyr-drawer position="end" size="28rem" [header]="detail()?.id ?? ''" [(visible)]="detailOpen">
      @if (detail(); as invoice) {
        <div class="grid gap-6">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-medium">{{ invoice.customer }}</p>
              <p class="text-sm text-muted-foreground">{{ invoice.email }}</p>
            </div>
            <cyr-badge [value]="invoice.state" [severity]="severity[invoice.state]" />
          </div>
          <dl class="grid grid-cols-3 gap-3 rounded-lg bg-muted p-4 text-sm">
            <div><dt class="text-muted-foreground">Amount</dt><dd class="mt-0.5 font-semibold tabular-nums">{{ money(invoice.total) }}</dd></div>
            <div><dt class="text-muted-foreground">Balance</dt><dd class="mt-0.5 font-semibold tabular-nums">{{ money(balance(invoice)) }}</dd></div>
            <div><dt class="text-muted-foreground">Due</dt><dd class="mt-0.5 font-semibold">{{ dueDate(invoice) }}</dd></div>
          </dl>
          <div class="flex flex-wrap gap-2">
            @if (open(invoice)) {
              <cyr-button size="sm" (pressed)="openPayment(invoice)">Record a payment</cyr-button>
              <cyr-button size="sm" variant="outline" (pressed)="remind([invoice])"><svg lucideSend size="14" aria-hidden="true" />Send a reminder</cyr-button>
            }
            <cyr-button size="sm" variant="ghost" (pressed)="done('Download started', invoice.id + '.pdf')">Download PDF</cyr-button>
          </div>
          <section aria-labelledby="history-title">
            <h4 id="history-title" class="mb-3 text-sm font-semibold">History</h4>
            <ol class="grid gap-0">
              @for (step of history(invoice); track $index; let last = $last) {
                <li class="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3">
                  <div class="flex flex-col items-center">
                    <span class="mt-1 size-2.5 rounded-full" [class]="step.tone" aria-hidden="true"></span>
                    @if (!last) { <span class="w-px flex-1 bg-border"></span> }
                  </div>
                  <div class="pb-4 text-sm">
                    <p class="font-medium">{{ step.title }}</p>
                    <p class="text-muted-foreground">{{ step.detail }}</p>
                  </div>
                </li>
              }
            </ol>
          </section>
        </div>
      }
    </cyr-drawer>

    <cyr-dialog width="28rem" [header]="'Record a payment for ' + (paying()?.id ?? '')" [(visible)]="recording">
      @if (paying(); as invoice) {
        <form class="grid gap-4" novalidate (submit)="record($event)">
          <p class="text-sm text-muted-foreground">{{ invoice.customer }} owes {{ money(balance(invoice)) }} of {{ money(invoice.total) }}.</p>
          <cyr-input-number label="Amount" mode="currency" currency="USD" locale="en-US" helpText="Less than the balance records a partial payment." [formField]="paymentForm.amount" />
          <cyr-datepicker label="Received on" [formField]="paymentForm.date" />
          <cyr-select label="Method" [options]="methods" [formField]="paymentForm.method" />
          <div class="flex justify-end gap-2">
            <cyr-button variant="ghost" (pressed)="recording.set(false)">Cancel</cyr-button>
            <cyr-button type="submit">Record payment</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class InvoiceListBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly rowMenu = viewChild.required<CyrMenuComponent>('rowMenu');

  protected readonly key = KEY;
  protected readonly money = money;
  protected readonly severity = SEVERITY;
  protected readonly methods = ['Bank transfer', 'Card', 'Check', 'Cash'];
  protected readonly columns: CyrTableColumn<Invoice>[] = [
    { key: 'id', header: 'Number', sortable: true, width: '8rem' },
    { key: 'customer', header: 'Customer', sortable: true },
    { key: 'issued', header: 'Issued', width: '7rem' },
    { key: 'due', header: 'Due', sortable: true, width: '9rem' },
    { key: 'total', header: 'Amount', sortable: true, align: 'right', width: '9rem' },
    { key: 'state', header: 'Status', width: '7rem' },
    { key: 'actions', header: 'Actions', align: 'right', width: '5rem' },
  ];

  protected readonly invoices = signal<readonly Invoice[]>(INVOICES);
  protected readonly open = open;
  protected readonly balance = balance;
  protected readonly detailOpen = signal(false);
  private readonly detailId = signal('');
  protected readonly detail = computed(() => this.invoices().find((invoice) => invoice.id === this.detailId()) ?? null);

  protected readonly aging = computed<CyrMeterItem[]>(() => {
    const buckets = [
      { label: 'Not due yet', test: (due: number) => due >= 0, color: '#16a34a' },
      { label: '1–30 days late', test: (due: number) => due < 0 && due >= -30, color: '#f59e0b' },
      { label: '31–60 days late', test: (due: number) => due < -30 && due >= -60, color: '#ea580c' },
      { label: 'Over 60 days', test: (due: number) => due < -60, color: '#dc2626' },
    ];
    const unpaid = this.invoices().filter(open);
    return buckets.map((bucket) => ({ label: bucket.label, color: bucket.color, value: cents(unpaid.filter((invoice) => bucket.test(invoice.due)).reduce((sum, invoice) => sum + balance(invoice), 0)) }));
  });
  protected readonly filter = signal<Filter>('All');
  protected readonly query = signal('');
  protected readonly selection = signal<readonly Invoice[]>([]);
  /** The selected invoices as they are now: a payment or a deletion after selecting them counts. */
  protected readonly selected = computed(() => {
    const ids = new Set(this.selection().map((invoice) => invoice.id));
    return this.invoices().filter((invoice) => ids.has(invoice.id));
  });
  protected readonly menuInvoice = signal<Invoice | null>(null);
  protected readonly paying = signal<Invoice | null>(null);
  protected readonly recording = signal(false);
  protected readonly payment = signal({ amount: 0 as number | null, date: TODAY as Date | null, method: 'Bank transfer' });
  protected readonly paymentForm = form(this.payment, (path) => {
    required(path.amount, { message: 'Enter the amount received.' });
    min(path.amount, 0.01, { message: 'Enter an amount above zero.' });
    validate(path.amount, ({ value }) => {
      const invoice = this.paying();
      return invoice && (value() ?? 0) > balance(invoice) + 0.001 ? { kind: 'over', message: 'More than the balance. Record the rest as a credit.' } : undefined;
    });
    required(path.date, { message: 'Choose the date.' });
  });

  protected readonly filterOptions = computed(() =>
    FILTERS.map((value) => ({ value, label: `${value} ${this.invoices().filter((invoice) => this.matches(invoice, value)).length}` })),
  );

  protected readonly visible = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.invoices().filter(
      (invoice) => this.matches(invoice, this.filter()) && (!query || invoice.customer.toLowerCase().includes(query) || invoice.id.toLowerCase().includes(query)),
    );
  });

  protected readonly stats = computed(() => {
    const list = this.invoices();
    const unpaid = list.filter(open);
    const late = list.filter(overdue);
    return {
      outstanding: cents(unpaid.reduce((sum, invoice) => sum + balance(invoice), 0)),
      openCount: unpaid.length,
      overdue: cents(late.reduce((sum, invoice) => sum + balance(invoice), 0)),
      overdueCount: late.length,
      collected: cents(list.reduce((sum, invoice) => sum + invoice.paid, 0)),
    };
  });

  protected readonly selectionOverdue = computed(() => this.selected().filter(overdue));

  protected readonly rowItems = computed(() => {
    const invoice = this.menuInvoice();
    if (!invoice) {
      return [];
    }
    return [
      { label: 'Send', visible: invoice.state === 'Draft', command: () => this.send(invoice) },
      { label: 'Send a reminder', icon: 'bell', visible: overdue(invoice), command: () => this.remind([invoice]) },
      { label: 'Record a payment', visible: open(invoice), command: () => this.openPayment(invoice) },
      { label: 'Download PDF', icon: 'download', visible: invoice.state !== 'Draft', command: () => this.done('Download started', `${invoice.id}.pdf`) },
      { label: 'Duplicate', icon: 'copy', command: () => this.duplicate(invoice) },
      { separator: true, visible: invoice.state !== 'Paid' && invoice.state !== 'Void' },
      { label: invoice.state === 'Draft' ? 'Delete draft' : 'Void', icon: 'trash', visible: invoice.state !== 'Paid' && invoice.state !== 'Void', command: () => this.voidInvoice(invoice) },
    ];
  });

  protected dueDate(invoice: Invoice): string {
    const date = new Date(TODAY);
    date.setDate(date.getDate() + invoice.due);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  protected dueText(invoice: Invoice): string {
    if (invoice.state === 'Paid') {
      return 'Paid';
    }
    if (invoice.state === 'Void' || invoice.state === 'Draft') {
      return invoice.state === 'Draft' ? 'Not sent' : 'Voided';
    }
    if (invoice.due === 0) {
      return 'Due today';
    }
    const late = invoice.due < 0;
    const text = late ? `${-invoice.due} days late` : `In ${invoice.due} days`;
    const seen = invoice.state === 'Sent' ? (invoice.viewed ? `Viewed ${invoice.viewed}` : 'Not opened yet') : invoice.reminded;
    return seen ? `${text} · ${seen}` : text;
  }

  protected dueClass(invoice: Invoice): string {
    if (overdue(invoice)) {
      return 'text-red-700 dark:text-red-400';
    }
    if (open(invoice) && invoice.due <= 3) {
      return 'text-amber-800 dark:text-amber-400';
    }
    return 'text-muted-foreground';
  }

  protected openDetail(invoice: Invoice): void {
    this.detailId.set(invoice.id);
    this.detailOpen.set(true);
  }

  /** What happened to the invoice, oldest first, built from what the list knows. */
  protected history(invoice: Invoice): { title: string; detail: string; tone: string }[] {
    const steps = [{ title: 'Created', detail: invoice.issued + ' by Avery Chen', tone: 'bg-muted-foreground' }];
    if (invoice.state === 'Draft') return [...steps, { title: 'Not sent yet', detail: 'Only your team can see it.', tone: 'bg-border' }];
    steps.push({ title: 'Sent', detail: invoice.issued + ' to ' + invoice.email, tone: 'bg-blue-600' });
    if (invoice.viewed) steps.push({ title: 'Viewed by the customer', detail: invoice.viewed + ', from the email link', tone: 'bg-blue-600' });
    if (invoice.reminded) steps.push({ title: 'Reminder sent', detail: invoice.reminded.replace('Reminded ', ''), tone: 'bg-amber-500' });
    if (invoice.paid > 0 && invoice.paid < invoice.total) steps.push({ title: 'Partial payment', detail: money(invoice.paid) + ' by bank transfer', tone: 'bg-green-600' });
    if (invoice.state === 'Paid') steps.push({ title: 'Paid in full', detail: money(invoice.total) + ' by bank transfer', tone: 'bg-green-600' });
    if (invoice.state === 'Void') steps.push({ title: 'Voided', detail: 'The customer was told.', tone: 'bg-destructive' });
    if (overdue(invoice)) steps.push({ title: 'Overdue', detail: -invoice.due + ' days late', tone: 'bg-destructive' });
    return steps;
  }

  protected openMenu(event: Event, invoice: Invoice): void {
    this.menuInvoice.set(invoice);
    this.rowMenu().toggle(event);
  }

  protected openPayment(invoice: Invoice): void {
    this.paying.set(invoice);
    this.payment.set({ amount: balance(invoice), date: TODAY, method: 'Bank transfer' });
    this.recording.set(true);
  }

  protected record(event: Event): void {
    event.preventDefault();
    void submit(this.paymentForm, async () => {
      const invoice = this.paying()!;
      const paid = cents(invoice.paid + (this.payment().amount ?? 0));
      const state: State = paid >= invoice.total ? 'Paid' : 'Partial';
      this.update(invoice.id, { paid, state });
      this.recording.set(false);
      this.done(state === 'Paid' ? `${invoice.id} is paid` : 'Partial payment recorded', state === 'Paid' ? 'A receipt went to the customer.' : `${money(invoice.total - paid)} left to collect.`);
      return undefined;
    });
  }

  protected async send(invoice: Invoice): Promise<void> {
    await wait(400);
    this.update(invoice.id, { state: 'Sent' });
    this.done(`${invoice.id} sent`, `Emailed to ${invoice.email}.`);
  }

  protected remind(list: readonly Invoice[]): void {
    for (const invoice of list) {
      this.update(invoice.id, { reminded: 'Reminded today' });
    }
    this.selection.set([]);
    this.done(list.length === 1 ? 'Reminder sent' : `${list.length} reminders sent`, list.map((invoice) => invoice.customer).join(', '));
  }

  protected duplicate(invoice: Invoice): void {
    const next = Math.max(...this.invoices().map((item) => Number(item.id.slice(4)))) + 1;
    this.invoices.update((list) => [{ ...invoice, id: `INV-${next}`, issued: 'Dec 15', due: 30, paid: 0, state: 'Draft', reminded: undefined, viewed: undefined }, ...list]);
    this.done('Draft created', `INV-${next} copies the items of ${invoice.id}.`);
  }

  protected voidInvoice(invoice: Invoice): void {
    const draft = invoice.state === 'Draft';
    this.confirmation.confirm({
      key: KEY,
      header: draft ? `Delete ${invoice.id}?` : `Void ${invoice.id}?`,
      message: draft
        ? 'The draft was never sent, so nothing reaches the customer.'
        : `${invoice.customer} is told it no longer needs to be paid. The number stays used so the sequence has no gaps.`,
      acceptLabel: draft ? 'Delete' : 'Void invoice',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () =>
        draft ? this.invoices.update((list) => list.filter((item) => item.id !== invoice.id)) : this.update(invoice.id, { state: 'Void' }),
    });
  }

  private matches(invoice: Invoice, filter: Filter): boolean {
    switch (filter) {
      case 'Draft':
        return invoice.state === 'Draft';
      case 'Unpaid':
        return open(invoice);
      case 'Overdue':
        return overdue(invoice);
      case 'Paid':
        return invoice.state === 'Paid';
      default:
        return true;
    }
  }

  private update(id: string, change: Partial<Invoice>): void {
    this.invoices.update((list) => list.map((invoice) => (invoice.id === id ? { ...invoice, ...change } : invoice)));
  }

  protected done(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
