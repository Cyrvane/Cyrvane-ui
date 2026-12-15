import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { LucideDownload, LucidePackageCheck, LucideTruck, LucideX } from '@lucide/angular';
import {
  ConfirmationService,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrDatepickerComponent,
  CyrDrawerComponent,
  CyrInputTextComponent,
  CyrMultiSelectComponent,
  CyrSelectButtonComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTimelineComponent,
  CyrTimelineContentDirective,
  CyrToastComponent,
  CyrToastService,
  type CyrTableColumn,
} from '@ui';

type Channel = 'Online store' | 'Marketplace' | 'In store' | 'Phone';
type Payment = 'Paid' | 'Pending' | 'Refunded';
type Fulfillment = 'Unfulfilled' | 'Shipped' | 'Delivered' | 'Cancelled';
type Severity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

interface Line {
  product: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  date: Date;
  customer: string;
  email: string;
  city: string;
  channel: Channel;
  lines: readonly Line[];
  total: number;
  payment: Payment;
  fulfillment: Fulfillment;
  history: readonly { when: Date; text: string }[];
}

const CUSTOMERS = [
  ['Ana Ortiz', 'Madrid'],
  ['Tomás Klein', 'Berlin'],
  ['Lucía Méndez', 'Buenos Aires'],
  ['Jonas Berg', 'Oslo'],
  ['Mei Tanaka', 'Osaka'],
  ['Priya Shah', 'London'],
  ['Marco Rossi', 'Milan'],
  ['Sofia Lund', 'Stockholm'],
  ['Diego Ramos', 'Lima'],
  ['Emma Novak', 'Prague'],
] as const;
const PRODUCTS = [
  ['Linen shirt', 49],
  ['Canvas tote', 24],
  ['Wool beanie', 19],
  ['Leather belt', 39],
  ['Rain jacket', 129],
  ['Running socks', 12],
  ['Denim jacket', 89],
  ['Cotton tee', 22],
] as const;
const CHANNELS: Channel[] = ['Online store', 'Marketplace', 'In store', 'Phone'];
const STATES: Fulfillment[] = ['Unfulfilled', 'Shipped', 'Delivered', 'Cancelled'];

/** Sample orders, the same on every load: a request to the orders service replaces them. */
function sampleOrders(): Order[] {
  const today = new Date();
  return Array.from({ length: 42 }, (_, i) => {
    const [customer, city] = CUSTOMERS[(i * 7) % CUSTOMERS.length];
    const lines = Array.from({ length: (i % 3) + 1 }, (_, j) => {
      const [product, price] = PRODUCTS[(i + j * 3) % PRODUCTS.length];
      return { product, price, quantity: ((i + j) % 2) + 1 };
    });
    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - Math.floor(i / 2),
      9 + (i % 9),
      (i * 13) % 60,
    );
    const fulfillment: Fulfillment =
      i < 9 ? 'Unfulfilled' : i % 11 === 0 ? 'Cancelled' : i < 20 ? 'Shipped' : 'Delivered';
    const payment: Payment =
      fulfillment === 'Cancelled' ? 'Refunded' : i % 8 === 3 ? 'Pending' : 'Paid';
    const history = [{ when: date, text: 'Order placed' }];
    if (payment === 'Paid') history.push({ when: date, text: 'Payment captured' });
    if (fulfillment === 'Shipped' || fulfillment === 'Delivered')
      history.push({ when: date, text: 'Shipped with tracking' });
    if (fulfillment === 'Delivered') history.push({ when: date, text: 'Delivered' });
    if (fulfillment === 'Cancelled') history.push({ when: date, text: 'Cancelled and refunded' });
    return {
      id: `#${(1084 - i).toString()}`,
      date,
      customer,
      email: `${customer.split(' ')[0].toLowerCase()}@example.com`,
      city,
      channel: CHANNELS[(i * 5) % CHANNELS.length],
      lines,
      total,
      payment,
      fulfillment,
      history,
    };
  });
}

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });
const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const dayTime = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const PAYMENT_SEVERITY: Record<Payment, Severity> = {
  Paid: 'success',
  Pending: 'warn',
  Refunded: 'secondary',
};
const FULFILLMENT_SEVERITY: Record<Fulfillment, Severity> = {
  Unfulfilled: 'warn',
  Shipped: 'info',
  Delivered: 'success',
  Cancelled: 'secondary',
};

/**
 * The orders of a store: search, a state filter with counts, channels and a date range, columns that can
 * be hidden, bulk actions on the selected orders (ship, export, cancel behind a confirmation) and the
 * details of an order in a drawer.
 */
@Component({
  selector: 'app-data-table-orders-block',
  imports: [
    LucideDownload,
    LucidePackageCheck,
    LucideTruck,
    LucideX,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDatepickerComponent,
    CyrDrawerComponent,
    CyrInputTextComponent,
    CyrMultiSelectComponent,
    CyrSelectButtonComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrTimelineComponent,
    CyrTimelineContentDirective,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Orders</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Orders from every channel in the last three weeks.
        </p>
      </div>
      <cyr-button outlined (click)="exportAll()"
        ><svg lucideDownload size="16" /> Export</cyr-button
      >
    </div>

    <cyr-select-button
      class="mt-4 block max-w-full overflow-x-auto"
      ariaLabel="Fulfillment"
      size="sm"
      optionLabel="label"
      optionValue="value"
      [allowEmpty]="false"
      [options]="stateOptions()"
      [(value)]="state"
    />

    <div class="mt-3 flex flex-wrap items-end gap-3">
      <cyr-input-text
        class="w-full sm:w-64"
        label="Search orders"
        type="search"
        placeholder="Order, customer or city"
        [debounce]="0"
        [(value)]="query"
      />
      <cyr-multi-select
        class="w-full sm:w-52"
        label="Channel"
        placeholder="All channels"
        [options]="channels"
        [(value)]="channelFilter"
      />
      <cyr-datepicker
        class="w-full sm:w-60"
        label="Date"
        placeholder="Any date"
        selectionMode="range"
        [readonlyInput]="true"
        [(value)]="range"
      />
      <cyr-multi-select
        class="w-full sm:w-52"
        label="Hidden columns"
        placeholder="None"
        optionLabel="label"
        optionValue="value"
        [options]="columnOptions"
        [(value)]="hidden"
      />
    </div>

    @if (selection().length > 0) {
      <div
        class="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2"
        role="region"
        aria-label="Selected orders"
      >
        <p class="me-auto text-sm font-medium">{{ selection().length }} selected</p>
        <cyr-button size="sm" outlined [disabled]="!canShip()" (click)="ship(selection())">
          <svg lucideTruck size="14" /> Mark as shipped
        </cyr-button>
        <cyr-button size="sm" outlined (click)="exportSelected()"
          ><svg lucideDownload size="14" /> Export</cyr-button
        >
        <cyr-button
          size="sm"
          outlined
          [disabled]="!canCancel()"
          (click)="confirmCancel(selection())"
          >Cancel</cyr-button
        >
        <cyr-button
          size="sm"
          variant="ghost"
          ariaLabel="Clear the selection"
          (click)="selection.set([])"
        >
          <svg lucideX size="14" />
        </cyr-button>
      </div>
    }

    <cyr-table
      #table
      class="mt-4"
      caption="Orders"
      selectionMode="multiple"
      minWidth="56rem"
      paginator
      [columns]="columns"
      [rows]="visible()"
      [search]="query()"
      [searchKeys]="['id', 'customer', 'city', 'email']"
      [pageSizeOptions]="[10, 20, 50]"
      [(sort)]="sort"
      [(selection)]="selection"
      [(hiddenColumns)]="hidden"
      emptyMessage="No orders match these filters."
      (rowClick)="open($event)"
    >
      <ng-template cyrTableCell="id" [cyrTableCellOf]="table" let-order>
        <span class="font-medium">{{ order.id }}</span>
      </ng-template>
      <ng-template cyrTableCell="date" [cyrTableCellOf]="table" let-order>
        <span class="whitespace-nowrap text-muted-foreground">{{ dateTime(order.date) }}</span>
      </ng-template>
      <ng-template cyrTableCell="customer" [cyrTableCellOf]="table" let-order>
        <span class="block font-medium">{{ order.customer }}</span>
        <span class="block text-xs text-muted-foreground">{{ order.city }}</span>
      </ng-template>
      <ng-template cyrTableCell="total" [cyrTableCellOf]="table" let-order>
        <span class="tabular-nums">{{ price(order.total) }}</span>
      </ng-template>
      <ng-template cyrTableCell="payment" [cyrTableCellOf]="table" let-order>
        <cyr-badge size="sm" [value]="order.payment" [severity]="paymentSeverity(order.payment)" />
      </ng-template>
      <ng-template cyrTableCell="fulfillment" [cyrTableCellOf]="table" let-order>
        <cyr-badge
          size="sm"
          [value]="order.fulfillment"
          [severity]="fulfillmentSeverity(order.fulfillment)"
        />
      </ng-template>
    </cyr-table>

    <cyr-drawer
      position="end"
      size="28rem"
      [header]="current() ? 'Order ' + current()!.id : ''"
      [(visible)]="drawerOpen"
    >
      @if (current(); as order) {
        <div class="grid gap-5 text-sm">
          <div class="flex flex-wrap gap-2">
            <cyr-badge [value]="order.payment" [severity]="paymentSeverity(order.payment)" />
            <cyr-badge
              [value]="order.fulfillment"
              [severity]="fulfillmentSeverity(order.fulfillment)"
            />
          </div>
          <section aria-labelledby="order-customer">
            <h3 id="order-customer" class="font-semibold">Customer</h3>
            <p class="mt-1">{{ order.customer }}</p>
            <p class="text-muted-foreground">{{ order.email }} · {{ order.city }}</p>
            <p class="text-muted-foreground">{{ order.channel }} · {{ dateTime(order.date) }}</p>
          </section>
          <section aria-labelledby="order-items">
            <h3 id="order-items" class="font-semibold">Items</h3>
            <ul class="mt-2 divide-y divide-border rounded-lg border border-border">
              @for (line of order.lines; track line.product) {
                <li class="flex items-center justify-between gap-3 px-3 py-2">
                  <span
                    >{{ line.product }}
                    <span class="text-muted-foreground">× {{ line.quantity }}</span></span
                  >
                  <span class="tabular-nums">{{ price(line.price * line.quantity) }}</span>
                </li>
              }
              <li class="flex items-center justify-between gap-3 px-3 py-2 font-semibold">
                <span>Total</span>
                <span class="tabular-nums">{{ price(order.total) }}</span>
              </li>
            </ul>
          </section>
          <section aria-labelledby="order-history">
            <h3 id="order-history" class="font-semibold">History</h3>
            <cyr-timeline class="mt-2" ariaLabel="Order history" [events]="historyOf(order)">
              <ng-template cyrTimelineContent let-event>
                <p>{{ event.text }}</p>
                <p class="text-xs text-muted-foreground">{{ event.when }}</p>
              </ng-template>
            </cyr-timeline>
          </section>
          <div class="flex flex-wrap justify-end gap-2">
            @if (order.fulfillment !== 'Cancelled' && order.fulfillment !== 'Delivered') {
              <cyr-button outlined (click)="confirmCancel([order])">Cancel order</cyr-button>
            }
            @if (order.fulfillment === 'Unfulfilled') {
              <cyr-button (click)="ship([order])"
                ><svg lucidePackageCheck size="16" /> Mark as shipped</cyr-button
              >
            }
          </div>
        </div>
      }
    </cyr-drawer>

    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    <cyr-confirm-dialog key="data-table-orders" />
    <cyr-toast key="data-table-orders" />
  `,
})
export class DataTableOrdersBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly table = viewChild.required<CyrTableComponent<Order>>('table');

  readonly orders = signal<readonly Order[]>(sampleOrders());
  readonly state = signal<Fulfillment | 'All'>('All');
  readonly query = signal('');
  readonly channelFilter = signal<Channel[]>([]);
  readonly range = signal<Date[]>([]);
  readonly hidden = signal<readonly string[]>([]);
  readonly sort = signal<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'date',
    direction: 'desc',
  });
  readonly selection = signal<readonly Order[]>([]);
  readonly drawerOpen = signal(false);
  readonly currentId = signal<string | null>(null);
  readonly announcement = signal('');

  readonly channels = CHANNELS;
  readonly columns: CyrTableColumn<Order>[] = [
    { key: 'id', header: 'Order', sortable: true, width: '6rem' },
    { key: 'date', header: 'Date', sortable: true, value: (order) => order.date.toISOString() },
    { key: 'customer', header: 'Customer', sortable: true },
    { key: 'channel', header: 'Channel', sortable: true },
    {
      key: 'items',
      header: 'Items',
      align: 'right',
      value: (order) => order.lines.reduce((n, line) => n + line.quantity, 0),
    },
    { key: 'total', header: 'Total', sortable: true, align: 'right' },
    { key: 'payment', header: 'Payment', sortable: true },
    { key: 'fulfillment', header: 'Fulfillment', sortable: true },
  ];
  readonly columnOptions = this.columns
    .filter((column) => column.key !== 'id')
    .map((column) => ({ label: column.header, value: column.key }));

  /** Orders that pass the state, channel and date filters; the table applies the search. */
  readonly visible = computed(() => {
    const state = this.state();
    const channels = this.channelFilter();
    const [from, to] = this.range();
    const end = to ?? from;
    return this.orders().filter(
      (order) =>
        (state === 'All' || order.fulfillment === state) &&
        (channels.length === 0 || channels.includes(order.channel)) &&
        (from === undefined || (order.date >= startOf(from) && order.date <= endOf(end))),
    );
  });

  readonly stateOptions = computed(() => {
    const orders = this.orders();
    const count = (state: Fulfillment) =>
      orders.filter((order) => order.fulfillment === state).length;
    return [
      { label: `All (${orders.length})`, value: 'All' },
      ...STATES.map((state) => ({ label: `${state} (${count(state)})`, value: state })),
    ];
  });

  readonly current = computed(
    () => this.orders().find((order) => order.id === this.currentId()) ?? null,
  );
  readonly canShip = computed(() =>
    this.selection().some((order) => order.fulfillment === 'Unfulfilled'),
  );
  readonly canCancel = computed(() =>
    this.selection().some(
      (order) => order.fulfillment === 'Unfulfilled' || order.fulfillment === 'Shipped',
    ),
  );

  price(value: number): string {
    return money.format(value);
  }

  dateTime(value: Date): string {
    return dayTime.format(value);
  }

  paymentSeverity(payment: Payment): Severity {
    return PAYMENT_SEVERITY[payment];
  }

  fulfillmentSeverity(state: Fulfillment): Severity {
    return FULFILLMENT_SEVERITY[state];
  }

  historyOf(order: Order): { text: string; when: string }[] {
    return order.history.map((event) => ({ text: event.text, when: day.format(event.when) }));
  }

  open(order: Order): void {
    this.currentId.set(order.id);
    this.drawerOpen.set(true);
  }

  ship(orders: readonly Order[]): void {
    const ids = new Set(
      orders.filter((order) => order.fulfillment === 'Unfulfilled').map((order) => order.id),
    );
    this.update(ids, (order) => ({
      ...order,
      fulfillment: 'Shipped',
      history: [...order.history, { when: new Date(), text: 'Shipped with tracking' }],
    }));
    this.done(`${ids.size} ${ids.size === 1 ? 'order' : 'orders'} marked as shipped`);
  }

  confirmCancel(orders: readonly Order[]): void {
    const cancellable = orders.filter(
      (order) => order.fulfillment === 'Unfulfilled' || order.fulfillment === 'Shipped',
    );
    const count = cancellable.length;
    this.confirmation.confirm({
      key: 'data-table-orders',
      header: count === 1 ? `Cancel order ${cancellable[0].id}?` : `Cancel ${count} orders?`,
      message: 'The customer gets a refund and an email. This cannot be undone.',
      acceptLabel: count === 1 ? 'Cancel order' : 'Cancel orders',
      rejectLabel: 'Keep',
      acceptButtonClass:
        'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => {
        const ids = new Set(cancellable.map((order) => order.id));
        this.update(ids, (order) => ({
          ...order,
          fulfillment: 'Cancelled',
          payment: 'Refunded',
          history: [...order.history, { when: new Date(), text: 'Cancelled and refunded' }],
        }));
        this.done(`${count} ${count === 1 ? 'order' : 'orders'} cancelled`);
      },
    });
  }

  exportAll(): void {
    this.table().exportCsv({ rows: 'filtered', fileName: 'orders.csv' });
    this.announcement.set('Orders exported');
  }

  exportSelected(): void {
    this.table().exportCsv({ rows: 'selected', fileName: 'orders-selected.csv' });
    this.announcement.set(`${this.selection().length} orders exported`);
  }

  private update(ids: ReadonlySet<string>, change: (order: Order) => Order): void {
    this.orders.update((orders) =>
      orders.map((order) => (ids.has(order.id) ? change(order) : order)),
    );
    // The selection keeps the same orders, with their new state.
    this.selection.update((selected) =>
      this.orders().filter((order) => selected.some((s) => s.id === order.id)),
    );
  }

  private done(message: string): void {
    this.toasts.show({ key: 'data-table-orders', title: message, severity: 'success', life: 3000 });
    this.announcement.set(message);
  }
}

function startOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);
}
