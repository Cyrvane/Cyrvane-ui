import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucideDownload, LucideUndo2 } from '@lucide/angular';
import {
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputTextComponent,
  CyrMultiSelectComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrStatCardComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTableExpansionDirective,
  CyrToastComponent,
  CyrToastService,
  type CyrTableColumn,
} from '@ui';

type Kind = 'Payment' | 'Refund' | 'Payout';
type Status = 'Succeeded' | 'Pending' | 'Failed';
type Method = 'Card' | 'Bank transfer' | 'Wallet';

interface Transaction {
  id: string;
  date: Date;
  kind: Kind;
  status: Status;
  method: Method;
  /** Last four digits of the card, or the bank of the transfer. */
  detail: string;
  customer: string;
  description: string;
  /** Positive for money in, negative for money out. */
  amount: number;
  fee: number;
  /** Amount already refunded, for payments. */
  refunded: number;
  /** Payment a refund belongs to. */
  source?: string;
  failure?: string;
}

const PEOPLE = [
  'Ana Ortiz',
  'Tomás Klein',
  'Lucía Méndez',
  'Jonas Berg',
  'Mei Tanaka',
  'Priya Shah',
  'Marco Rossi',
  'Sofia Lund',
];
const ITEMS = [
  'Annual plan',
  'Monthly plan',
  'Extra seats',
  'Onboarding package',
  'Monthly plan',
  'Annual plan',
];
const METHODS: Method[] = ['Card', 'Card', 'Wallet', 'Bank transfer'];
const FAILURES = ['Card declined by the bank', 'Not enough funds', 'Card expired'];
const REASONS = [
  'Requested by the customer',
  'Duplicate charge',
  'Fraudulent',
  'Service not delivered',
];

/** Sample movements, the same on every load: a request to the payments service replaces them. */
function sampleTransactions(): Transaction[] {
  const today = new Date();
  const list: Transaction[] = [];
  for (let i = 0; i < 34; i++) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - Math.floor(i / 2),
      8 + (i % 10),
      (i * 17) % 60,
    );
    if (i % 9 === 4) {
      const amount = -(1200 + i * 35);
      list.push({
        id: `po_${2400 - i}`,
        date,
        kind: 'Payout',
        status: i < 6 ? 'Pending' : 'Succeeded',
        method: 'Bank transfer',
        detail: 'Northbank ••0921',
        customer: 'Acme Inc.',
        description: 'Payout to the bank account',
        amount,
        fee: 0,
        refunded: 0,
      });
      continue;
    }
    const method = METHODS[i % METHODS.length];
    const amount = [29, 290, 58, 450, 29, 290][i % 6] + (i % 4) * 10;
    const status: Status = i % 11 === 7 ? 'Failed' : i < 3 ? 'Pending' : 'Succeeded';
    list.push({
      id: `pay_${5600 - i}`,
      date,
      kind: 'Payment',
      status,
      method,
      detail:
        method === 'Card'
          ? `Visa ••${4242 + i * 7}`.slice(0, 11)
          : method === 'Wallet'
            ? 'Digital wallet'
            : 'Northbank',
      customer: PEOPLE[(i * 3) % PEOPLE.length],
      description: ITEMS[i % ITEMS.length],
      amount,
      fee: status === 'Succeeded' ? Math.round(amount * 0.029 * 100) / 100 + 0.3 : 0,
      refunded: 0,
      failure: status === 'Failed' ? FAILURES[i % FAILURES.length] : undefined,
    });
  }
  return list;
}

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });
const dayTime = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const STATUS_SEVERITY: Record<Status, 'success' | 'warn' | 'danger'> = {
  Succeeded: 'success',
  Pending: 'warn',
  Failed: 'danger',
};

/**
 * The money movements of a business: totals that follow the filters, search, type, status, method and
 * date filters, each row expanded for its details (fees, net, the reason of a failure), refunds of a
 * payment in full or in part with a reason, and an export of what the filters show.
 */
@Component({
  selector: 'app-data-table-transactions-block',
  imports: [
    FormField,
    LucideDownload,
    LucideUndo2,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputTextComponent,
    CyrMultiSelectComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrStatCardComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrTableExpansionDirective,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Transactions</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Payments, refunds and payouts. Expand a row to see its details.
        </p>
      </div>
      <cyr-button outlined (click)="exportCsv()"
        ><svg lucideDownload size="16" /> Export</cyr-button
      >
    </div>

    <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <cyr-stat-card label="Gross volume" [value]="price(totals().gross)" />
      <cyr-stat-card label="Refunded" [value]="price(totals().refunds)" />
      <cyr-stat-card label="Fees" [value]="price(totals().fees)" />
      <cyr-stat-card label="Net" [value]="price(totals().net)" />
    </div>

    <div class="mt-4 flex flex-wrap items-end gap-3">
      <cyr-input-text
        class="w-full sm:w-60"
        label="Search"
        type="search"
        placeholder="ID, customer or description"
        [debounce]="0"
        [(value)]="query"
      />
      <cyr-multi-select
        class="w-full sm:w-44"
        label="Type"
        placeholder="All types"
        [options]="kinds"
        [(value)]="kindFilter"
      />
      <cyr-select class="w-full sm:w-44" label="Method" [options]="methods" [(value)]="method" />
      <cyr-datepicker
        class="w-full sm:w-60"
        label="Date"
        placeholder="Any date"
        selectionMode="range"
        [readonlyInput]="true"
        [(value)]="range"
      />
      <cyr-select-button
        ariaLabel="Status"
        [allowEmpty]="false"
        [options]="statuses"
        [(value)]="status"
      />
    </div>

    <cyr-table
      #table
      class="mt-4"
      caption="Transactions"
      minWidth="56rem"
      paginator
      [columns]="columns"
      [rows]="visible()"
      [search]="query()"
      [searchKeys]="['id', 'customer', 'description']"
      [pageSizeOptions]="[10, 25, 50]"
      [(sort)]="sort"
      [(expandedKeys)]="expanded"
      emptyMessage="No transactions match these filters."
    >
      <ng-template cyrTableCell="id" [cyrTableCellOf]="table" let-tx>
        <span class="font-mono text-xs">{{ tx.id }}</span>
      </ng-template>
      <ng-template cyrTableCell="date" [cyrTableCellOf]="table" let-tx>
        <span class="whitespace-nowrap text-muted-foreground">{{ when(tx.date) }}</span>
      </ng-template>
      <ng-template cyrTableCell="customer" [cyrTableCellOf]="table" let-tx>
        <span class="block font-medium">{{ tx.customer }}</span>
        <span class="block text-xs text-muted-foreground">{{ tx.description }}</span>
      </ng-template>
      <ng-template cyrTableCell="method" [cyrTableCellOf]="table" let-tx>
        <span class="block">{{ tx.method }}</span>
        <span class="block text-xs text-muted-foreground">{{ tx.detail }}</span>
      </ng-template>
      <ng-template cyrTableCell="status" [cyrTableCellOf]="table" let-tx>
        <span class="flex flex-wrap gap-1">
          <cyr-badge size="sm" [value]="tx.status" [severity]="statusSeverity(tx.status)" />
          @if (tx.refunded > 0) {
            <cyr-badge
              size="sm"
              severity="secondary"
              [value]="tx.refunded >= tx.amount ? 'Refunded' : 'Partly refunded'"
            />
          }
        </span>
      </ng-template>
      <ng-template cyrTableCell="amount" [cyrTableCellOf]="table" let-tx>
        <span
          class="tabular-nums font-medium"
          [class]="tx.amount < 0 ? 'text-red-700 dark:text-red-400' : ''"
          >{{ price(tx.amount) }}</span
        >
      </ng-template>
      <ng-template cyrTableExpansion [cyrTableExpansionOf]="table" let-tx>
        <div class="grid gap-4 py-1 text-sm sm:grid-cols-[1fr_auto]">
          <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt class="text-muted-foreground">Type</dt>
            <dd>{{ tx.kind }}{{ tx.source ? ' of ' + tx.source : '' }}</dd>
            <dt class="text-muted-foreground">Amount</dt>
            <dd class="tabular-nums">{{ price(tx.amount) }}</dd>
            <dt class="text-muted-foreground">Fee</dt>
            <dd class="tabular-nums">{{ price(-tx.fee) }}</dd>
            <dt class="text-muted-foreground">Net</dt>
            <dd class="tabular-nums font-medium">{{ price(tx.amount - tx.fee) }}</dd>
            @if (tx.refunded > 0) {
              <dt class="text-muted-foreground">Refunded</dt>
              <dd class="tabular-nums">{{ price(tx.refunded) }}</dd>
            }
            @if (tx.failure) {
              <dt class="text-muted-foreground">Failure</dt>
              <dd class="text-red-700 dark:text-red-400">{{ tx.failure }}</dd>
            }
          </dl>
          @if (refundable(tx) > 0) {
            <div class="self-end">
              <cyr-button size="sm" outlined ariaHaspopup="dialog" (click)="startRefund(tx)">
                <svg lucideUndo2 size="14" /> Refund
              </cyr-button>
            </div>
          }
        </div>
      </ng-template>
    </cyr-table>

    <cyr-dialog
      width="28rem"
      [header]="refunding() ? 'Refund ' + refunding()!.id : 'Refund'"
      [visible]="refunding() !== null"
      (visibleChange)="!$event && refunding.set(null)"
    >
      @if (refunding(); as tx) {
        <form class="grid gap-4" novalidate (submit)="refund($event)">
          <p class="text-sm text-muted-foreground">
            {{ tx.customer }} paid {{ price(tx.amount) }}. Up to {{ price(refundable(tx)) }} can be
            refunded.
          </p>
          <cyr-input-number
            label="Amount"
            fluid
            mode="currency"
            currency="USD"
            locale="en-US"
            [formField]="draft.amount"
          />
          <cyr-select label="Reason" fluid [options]="reasons" [formField]="draft.reason" />
          <p class="text-sm text-muted-foreground">
            The money reaches the customer in 5 to 10 business days. The fee is not returned.
          </p>
          <div class="flex justify-end gap-2">
            <cyr-button text (click)="refunding.set(null)">Cancel</cyr-button>
            <cyr-button type="submit">Refund {{ price(model().amount ?? 0) }}</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>

    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    <cyr-toast key="data-table-transactions" />
  `,
})
export class DataTableTransactionsBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly table = viewChild.required<CyrTableComponent<Transaction>>('table');

  readonly kinds: Kind[] = ['Payment', 'Refund', 'Payout'];
  readonly methods = ['All methods', 'Card', 'Bank transfer', 'Wallet'];
  readonly statuses = ['All', 'Succeeded', 'Pending', 'Failed'];
  readonly reasons = REASONS;

  readonly transactions = signal<readonly Transaction[]>(sampleTransactions());
  readonly query = signal('');
  readonly kindFilter = signal<Kind[]>([]);
  readonly method = signal('All methods');
  readonly status = signal('All');
  readonly range = signal<Date[]>([]);
  readonly sort = signal<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'date',
    direction: 'desc',
  });
  readonly expanded = signal<readonly unknown[]>([]);
  readonly refunding = signal<Transaction | null>(null);
  readonly announcement = signal('');
  private sequence = 1;

  readonly columns: CyrTableColumn<Transaction>[] = [
    { key: 'id', header: 'ID', width: '8rem' },
    { key: 'date', header: 'Date', sortable: true, value: (tx) => tx.date.toISOString() },
    { key: 'customer', header: 'Customer', sortable: true },
    { key: 'kind', header: 'Type', sortable: true, width: '7rem' },
    { key: 'method', header: 'Method' },
    { key: 'status', header: 'Status', sortable: true },
    { key: 'amount', header: 'Amount', sortable: true, align: 'right', width: '8rem' },
  ];

  /** Rows that pass every filter but the search, which the table applies. */
  readonly visible = computed(() => {
    const kinds = this.kindFilter();
    const [from, to] = this.range();
    const end = to ?? from;
    return this.transactions().filter(
      (tx) =>
        (kinds.length === 0 || kinds.includes(tx.kind)) &&
        (this.method() === 'All methods' || tx.method === this.method()) &&
        (this.status() === 'All' || tx.status === this.status()) &&
        (from === undefined ||
          (tx.date >= new Date(from.getFullYear(), from.getMonth(), from.getDate()) &&
            tx.date <= new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59))),
    );
  });

  /** Totals of the succeeded movements that the filters show. */
  readonly totals = computed(() => {
    const done = this.visible().filter((tx) => tx.status === 'Succeeded');
    const gross = done
      .filter((tx) => tx.kind === 'Payment')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const refunds = done
      .filter((tx) => tx.kind === 'Refund')
      .reduce((sum, tx) => sum - tx.amount, 0);
    const fees = done.reduce((sum, tx) => sum + tx.fee, 0);
    return { gross, refunds, fees, net: gross - refunds - fees };
  });

  readonly model = signal({ amount: null as number | null, reason: '' });
  readonly draft = form(this.model, (path) => {
    required(path.amount, { message: 'Write the amount to refund.' });
    required(path.reason, { message: 'Choose a reason.' });
    validate(path.amount, ({ value }) => {
      const tx = this.refunding();
      const amount = value() ?? 0;
      if (amount <= 0) {
        return { kind: 'positive', message: 'The amount has to be above zero.' };
      }
      return tx !== null && amount > this.refundable(tx)
        ? { kind: 'max', message: `No more than ${this.price(this.refundable(tx))}.` }
        : undefined;
    });
  });

  price(value: number): string {
    return money.format(value);
  }

  when(value: Date): string {
    return dayTime.format(value);
  }

  statusSeverity(status: Status): 'success' | 'warn' | 'danger' {
    return STATUS_SEVERITY[status];
  }

  refundable(tx: Transaction): number {
    return tx.kind === 'Payment' && tx.status === 'Succeeded'
      ? Math.round((tx.amount - tx.refunded) * 100) / 100
      : 0;
  }

  startRefund(tx: Transaction): void {
    this.model.set({ amount: this.refundable(tx), reason: '' });
    this.draft().reset();
    this.refunding.set(tx);
  }

  refund(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const tx = this.refunding();
      const amount = this.model().amount ?? 0;
      if (tx === null) {
        return;
      }
      const refund: Transaction = {
        id: `re_${900 + this.sequence++}`,
        date: new Date(),
        kind: 'Refund',
        status: 'Pending',
        method: tx.method,
        detail: tx.detail,
        customer: tx.customer,
        description: this.model().reason,
        amount: -amount,
        fee: 0,
        refunded: 0,
        source: tx.id,
      };
      this.transactions.update((list) => [
        refund,
        ...list.map((item) =>
          item.id === tx.id ? { ...item, refunded: item.refunded + amount } : item,
        ),
      ]);
      this.refunding.set(null);
      const message = `${this.price(amount)} refunded to ${tx.customer}`;
      this.toasts.show({
        key: 'data-table-transactions',
        title: message,
        severity: 'success',
        life: 3000,
      });
      this.announcement.set(message);
    });
  }

  exportCsv(): void {
    this.table().exportCsv({ rows: 'filtered', fileName: 'transactions.csv' });
    this.announcement.set('Transactions exported');
  }
}
