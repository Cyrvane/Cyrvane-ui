import { Component, computed, inject, signal } from '@angular/core';
import {
  LucideBell,
  LucideBox,
  LucideChartColumn,
  LucideCircleAlert,
  LucideCircleCheck,
  LucideDynamicIcon,
  LucideExternalLink,
  LucideHouse,
  LucidePackage,
  LucideRotateCcw,
  LucideSearch,
  LucideSettings,
  LucideShoppingBag,
  LucideTag,
  LucideTrendingDown,
  LucideTrendingUp,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrKbdComponent,
  CyrCommandMenuComponent,
  CyrLineChartComponent,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarFooterComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrChartSeries,
  type CyrCommandMenuSelectEvent,
  type CyrSidebarNavIconContext,
  type CyrTableColumn,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

type OrderState = 'Paid' | 'Fulfilled' | 'Refunded' | 'Payment failed';

interface Order {
  id: string;
  customer: string;
  items: number;
  total: number;
  state: OrderState;
  ago: string;
}

const ORDERS: Order[] = [
  { id: '#1052', customer: 'Ana Torres', items: 2, total: 148, state: 'Paid', ago: '4 min ago' },
  { id: '#1051', customer: 'Ben Okoro', items: 1, total: 59, state: 'Paid', ago: '18 min ago' },
  { id: '#1050', customer: 'Chloé Martin', items: 3, total: 212.5, state: 'Payment failed', ago: '42 min ago' },
  { id: '#1049', customer: 'Dev Shah', items: 1, total: 89, state: 'Fulfilled', ago: '1 h ago' },
  { id: '#1048', customer: 'Eva Lind', items: 4, total: 301, state: 'Fulfilled', ago: '2 h ago' },
  { id: '#1047', customer: 'Farid Haddad', items: 1, total: 49, state: 'Refunded', ago: '3 h ago' },
];

const SEVERITY: Record<OrderState, 'info' | 'success' | 'secondary' | 'danger'> = { Paid: 'info', Fulfilled: 'success', Refunded: 'secondary', 'Payment failed': 'danger' };

const RANGES = {
  Today: { versus: '', conversion: ['3.1%', '+0.3 pts', true], labels: ['8 AM', '10 AM', '12 PM', '2 PM', '4 PM', '6 PM', '8 PM'], now: [180, 420, 980, 760, 640, 820, 360], before: [220, 380, 740, 690, 600, 700, 410] },
  '7 days': { versus: 'vs. prior 7 days', conversion: ['2.9%', '−0.2 pts', false], labels: [] as string[], now: [3900, 4300, 4100, 5200, 6900, 6100, 4160], before: [3600, 3900, 4200, 4800, 6100, 5900, 3880] },
  '30 days': { versus: 'vs. prior 30 days', conversion: ['2.7%', '+0.1 pts', true], labels: [] as string[], now: [26100, 31200, 33800, 29900, 34720], before: [24800, 27300, 30100, 28800, 31060] },
} as const;

type Range = keyof typeof RANGES;

const ICONS: Record<string, LucideIcon> = {
  home: LucideHouse,
  orders: LucideShoppingBag,
  products: LucideBox,
  customers: LucideUsers,
  discounts: LucideTag,
  analytics: LucideChartColumn,
  settings: LucideSettings,
};

/** Labels that end today, so the example reads right on any date. */
const DAY = 86_400_000;
const weekday = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short' });
const LAST_WEEK = Array.from({ length: 7 }, (_, i) => weekday(new Date(Date.now() - (6 - i) * DAY)));
const LAST_MONTH = Array.from({ length: 5 }, (_, i) => new Date(Date.now() - (4 - i) * 7 * DAY).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
const SAME_DAY = new Date().toLocaleDateString('en-US', { weekday: 'long' });

const money = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/**
 * The home of a store's admin: the app's sidebar (a drawer on phones), search and notifications, sales
 * for today, the week or the month against the period before, the tasks waiting now with the action that
 * clears each one (fulfil the paid orders, send a payment link, approve returns), the latest orders with
 * a filter, and stock to reorder in one click.
 */
@Component({
  selector: 'app-solution-store-block',
  imports: [
    LucideBell,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideDynamicIcon,
    LucideExternalLink,
    LucidePackage,
    LucideRotateCcw,
    LucideSearch,
    LucideTrendingDown,
    LucideTrendingUp,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCommandMenuComponent,
    CyrLineChartComponent,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarFooterComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarNavIconDirective,
    CyrSidebarTriggerComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrToastComponent,
  ],
  host: { class: 'block h-[52rem] overflow-hidden bg-background text-foreground' },
  template: `
    <cyr-sidebar-layout class="h-full">
      <cyr-sidebar ariaLabel="Store admin" width="14rem">
        <cyr-sidebar-header>
          <span class="flex h-10 items-center gap-2 overflow-hidden">
            <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground" aria-hidden="true">A</span>
            <span class="min-w-0 truncate text-sm font-semibold group-data-[collapsed]/sidebar:opacity-0">Acme Store</span>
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
            <cyr-avatar size="sm" initials="AC" class="shrink-0" />
            <span class="min-w-0 group-data-[collapsed]/sidebar:opacity-0"><span class="block truncate text-sm font-medium">Avery Chen</span><span class="block truncate text-xs text-muted-foreground">Owner</span></span>
          </span>
        </cyr-sidebar-footer>
      </cyr-sidebar>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
          <cyr-sidebar-trigger />
          <span class="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden="true"></span>
          <span class="truncate text-sm font-medium">Home</span>
          <div class="ms-auto flex items-center gap-1">
            <cyr-button variant="outline" ariaLabel="Search" buttonClass="text-muted-foreground" (pressed)="searching.set(true)">
              <svg lucideSearch size="16" aria-hidden="true" /><span class="hidden sm:inline">Search</span>
            </cyr-button>
            <span class="relative">
              <cyr-button size="icon" variant="ghost" [ariaLabel]="unread() ? 'Notifications, ' + unread() + ' new' : 'Notifications'" ariaHaspopup="menu" (pressed)="openNotifications($event, notifications)"><svg lucideBell size="18" /></cyr-button>
              @if (unread()) { <span class="pointer-events-none absolute right-1.5 top-1.5 size-2 rounded-full bg-red-600" aria-hidden="true"></span> }
            </span>
            <span class="hidden sm:contents"><cyr-button variant="ghost" (pressed)="viewStore()"><svg lucideExternalLink size="16" aria-hidden="true" />View store</cyr-button></span>
          </div>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <div class="mx-auto grid w-full max-w-6xl gap-6 p-4 sm:p-6">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 class="text-2xl font-semibold tracking-tight">Good morning, Avery</h2>
                <p class="mt-1 text-sm text-muted-foreground">{{ todayText }} · <span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full bg-green-600" aria-hidden="true"></span>23 people on the store now</span></p>
              </div>
              <cyr-select-button size="sm" ariaLabel="Period" [allowEmpty]="false" [options]="ranges" [(value)]="range" />
            </div>

            <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
              @for (kpi of kpis(); track kpi.label) {
                <div class="bg-background p-4">
                  <dt class="text-sm text-muted-foreground">{{ kpi.label }}</dt>
                  <dd class="mt-1 text-xl font-semibold tabular-nums">{{ kpi.value }}</dd>
                  <dd class="mt-0.5 flex items-center gap-1 text-xs tabular-nums" [class]="kpi.up ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'">
                    @if (kpi.up) { <svg lucideTrendingUp size="12" aria-hidden="true" /> } @else { <svg lucideTrendingDown size="12" aria-hidden="true" /> }
                    {{ kpi.change }} <span class="text-muted-foreground">{{ data().versus }}</span>
                  </dd>
                </div>
              }
            </dl>

            <div class="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <section class="min-w-0 rounded-lg border border-border p-4">
                <cyr-line-chart heading="Sales" height="16rem" [description]="chartSummary()" [labels]="data().labels" [series]="series()" [yAxis]="{ format: compact }" />
              </section>

              <section class="rounded-lg border border-border p-4" aria-labelledby="todo-title">
                <h3 id="todo-title" class="flex items-center justify-between font-semibold">To do <span class="text-xs font-normal text-muted-foreground">{{ tasks().length ? tasks().length + ' open' : '' }}</span></h3>
                <ul class="mt-3 grid gap-1 text-sm" aria-live="polite">
                  @for (task of tasks(); track task.id) {
                    <li class="flex items-center gap-3 rounded-md p-2">
                      <span class="grid size-8 shrink-0 place-items-center rounded-full" [class]="task.tone" aria-hidden="true">
                        @switch (task.id) {
                          @case ('ship') { <svg lucidePackage size="16" /> }
                          @case ('payment') { <svg lucideCircleAlert size="16" /> }
                          @default { <svg lucideRotateCcw size="16" /> }
                        }
                      </span>
                      <span class="min-w-0 flex-1"><span class="block font-medium">{{ task.title }}</span><span class="block truncate text-muted-foreground">{{ task.detail }}</span></span>
                      <cyr-button size="sm" variant="outline" (pressed)="resolve(task.id)">{{ task.action }}</cyr-button>
                    </li>
                  } @empty {
                    <li class="flex items-center gap-3 p-2 text-muted-foreground"><svg lucideCircleCheck size="20" class="shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />You’re all caught up.</li>
                  }
                </ul>
              </section>
            </div>

            <div class="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <section class="min-w-0" aria-labelledby="orders-title">
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 id="orders-title" class="font-semibold">Latest orders</h3>
                  <cyr-select-button size="sm" ariaLabel="Show orders" [allowEmpty]="false" [options]="filters" [(value)]="filter" />
                </div>
                <cyr-table #table caption="Latest orders" size="sm" minWidth="34rem" [columns]="columns" [rows]="shownOrders()" [emptyMessage]="filter() === 'To ship' ? 'Every paid order has shipped.' : 'No unpaid orders.'">
                  <ng-template cyrTableCell="total" [cyrTableCellOf]="table" let-order>{{ money(order.total) }}</ng-template>
                  <ng-template cyrTableCell="state" [cyrTableCellOf]="table" let-order><cyr-badge size="sm" [severity]="severity[order.state]" [value]="order.state" /></ng-template>
                </cyr-table>
              </section>

              <section class="rounded-lg border border-border p-4" aria-labelledby="stock-title">
                <h3 id="stock-title" class="font-semibold">Running low</h3>
                <ul class="mt-3 grid gap-3 text-sm">
                  @for (item of lowStock(); track item.name) {
                    <li class="flex items-center justify-between gap-3">
                      <span class="min-w-0"><span class="block truncate font-medium">{{ item.name }}</span><span class="block text-muted-foreground">{{ item.ordered ? 'Reorder placed, arrives ' + item.arrives : item.left + ' left · about ' + item.days + ' days' }}</span></span>
                      <cyr-button size="sm" variant="outline" [disabled]="item.ordered" (pressed)="reorder(item.name)">{{ item.ordered ? 'Ordered' : 'Reorder' }}</cyr-button>
                    </li>
                  }
                </ul>
              </section>
            </div>
          </div>
        </div>
      </div>
    </cyr-sidebar-layout>

    <cyr-command-menu ariaLabel="Search" placeholder="Search orders, products and pages" [items]="commands()" [(visible)]="searching" (select)="run($event)" />
    <cyr-menu #notifications popup ariaLabel="Notifications" [items]="notificationItems" />
    <cyr-toast key="solution-store" />
  `,
})
export class SolutionStoreBlock {
  private readonly toasts = inject(CyrToastService);

  protected readonly money = money;
  protected readonly severity = SEVERITY;
  protected readonly ranges = Object.keys(RANGES);
  protected readonly filters = ['All', 'To ship', 'Unpaid'];
  protected readonly todayText = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  protected readonly compact: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', notation: 'compact' };
  protected readonly columns: CyrTableColumn<Order>[] = [
    { key: 'id', header: 'Order', width: '5rem' },
    { key: 'customer', header: 'Customer' },
    { key: 'items', header: 'Items', align: 'right', width: '4rem' },
    { key: 'total', header: 'Total', align: 'right', width: '6rem' },
    { key: 'state', header: 'Status', width: '9rem' },
    { key: 'ago', header: 'Placed', width: '7rem' },
  ];
  protected readonly footer: readonly MenuItem[] = [{ id: 'settings', label: 'Settings' }];
  protected readonly notificationItems: MenuItem[] = [
    { label: 'New order #1052, $148', icon: 'bell' },
    { label: 'Payment failed on #1050', icon: 'warning' },
    { label: 'Ceramic mug is running low', icon: 'layers' },
  ];

  protected readonly active = signal<string | undefined>('home');
  protected readonly searching = signal(false);
  protected readonly range = signal<Range>('7 days');
  protected readonly filter = signal('All');
  protected readonly unread = signal(3);
  protected readonly orders = signal<Order[]>(ORDERS);
  /** Paid orders waiting to ship that are not in the latest six. */
  private readonly olderToShip = signal(4);
  private readonly done = signal<string[]>([]);
  protected readonly lowStock = signal([
    { name: 'Slim chinos, size 32', left: 6, days: 4, ordered: false, arrives: 'Dec 19' },
    { name: 'Ceramic mug', left: 4, days: 6, ordered: false, arrives: 'Dec 22' },
    { name: 'House beans 12 oz', left: 11, days: 7, ordered: false, arrives: 'Dec 18' },
  ]);

  protected readonly toShip = computed(() => this.orders().filter((order) => order.state === 'Paid').length + this.olderToShip());
  protected readonly nav = computed<readonly MenuItem[]>(() => [
    { id: 'home', label: 'Home' },
    { id: 'orders', label: 'Orders', badge: this.toShip() ? String(this.toShip()) : undefined },
    { id: 'products', label: 'Products' },
    { id: 'customers', label: 'Customers' },
    { id: 'discounts', label: 'Discounts' },
    { id: 'analytics', label: 'Analytics' },
  ]);

  protected readonly tasks = computed(() => {
    const list = [];
    if (this.toShip()) list.push({ id: 'ship', title: `${this.toShip()} orders to ship`, detail: 'Oldest paid 2 h ago', action: 'Fulfill', tone: 'bg-primary/10 text-primary' });
    if (!this.done().includes('payment')) list.push({ id: 'payment', title: '1 payment failed', detail: '#1050, Chloé Martin, $212.50', action: 'Send link', tone: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' });
    if (!this.done().includes('returns')) list.push({ id: 'returns', title: '2 returns to approve', detail: 'Both arrived at the warehouse', action: 'Approve', tone: 'bg-muted' });
    return list;
  });

  protected readonly shownOrders = computed(() => {
    const filter = this.filter();
    return this.orders().filter((order) => filter === 'All' || (filter === 'To ship' ? order.state === 'Paid' : order.state === 'Payment failed'));
  });

  protected readonly data = computed(() => {
    const range = RANGES[this.range()];
    if (this.range() === 'Today') return { ...range, versus: 'vs. last ' + SAME_DAY };
    return { ...range, labels: this.range() === '7 days' ? LAST_WEEK : LAST_MONTH };
  });
  protected readonly series = computed<CyrChartSeries[]>(() => [
    { name: this.range() === 'Today' ? 'Today' : 'This period', type: 'area', data: [...this.data().now] },
    { name: this.range() === 'Today' ? 'Last ' + SAME_DAY : 'Period before', data: [...this.data().before], dash: 'dashed', color: 'var(--color-muted-foreground)' },
  ]);

  protected readonly kpis = computed(() => {
    const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
    const now = sum(this.data().now);
    const before = sum(this.data().before);
    const pct = (a: number, b: number) => `${a >= b ? '+' : '−'}${Math.abs(Math.round(((a - b) / b) * 100))}%`;
    const orders = Math.round(now / 119);
    const ordersBefore = Math.round(before / 114);
    const [conversion, conversionChange, conversionUp] = this.data().conversion;
    return [
      { label: 'Sales', value: money(now), change: pct(now, before), up: now >= before },
      { label: 'Orders', value: orders.toLocaleString('en-US'), change: pct(orders, ordersBefore), up: orders >= ordersBefore },
      { label: 'Average order', value: money(Math.round((now / orders) * 100) / 100), change: pct(now / orders, before / ordersBefore), up: now / orders >= before / ordersBefore },
      { label: 'Conversion', value: conversion, change: conversionChange, up: conversionUp },
    ];
  });

  protected readonly chartSummary = computed(() => {
    const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
    return `Sales ${this.range() === 'Today' ? 'today' : 'in the last ' + this.range()}: ${money(sum(this.data().now))}, against ${money(sum(this.data().before))} ${this.range() === 'Today' ? 'last ' + SAME_DAY : 'in the period before'}.`;
  });

  protected icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }

  protected openNotifications(event: Event, menu: CyrMenuComponent): void {
    this.unread.set(0);
    menu.toggle(event);
  }

  protected resolve(id: string): void {
    if (id === 'ship') {
      const count = this.toShip();
      this.orders.update((list) => list.map((order) => (order.state === 'Paid' ? { ...order, state: 'Fulfilled' } : order)));
      this.olderToShip.set(0);
      this.toasts.show({ key: 'solution-store', title: `${count} orders fulfilled`, description: 'Labels are ready to print and customers got the tracking email.', severity: 'success', life: 4000 });
    } else if (id === 'payment') {
      this.done.update((list) => [...list, id]);
      this.toasts.show({ key: 'solution-store', title: 'Payment link sent', description: 'Chloé Martin can pay #1050 from the email. The order ships once paid.', severity: 'success', life: 4000 });
    } else {
      this.done.update((list) => [...list, id]);
      this.toasts.show({ key: 'solution-store', title: '2 returns approved', description: '$108 refunded to the original cards. Items are back in stock.', severity: 'success', life: 4000 });
    }
  }

  protected reorder(name: string): void {
    const item = this.lowStock().find((entry) => entry.name === name)!;
    this.lowStock.update((list) => list.map((entry) => (entry.name === name ? { ...entry, ordered: true } : entry)));
    this.toasts.show({ key: 'solution-store', title: 'Reorder placed', description: `${name} from the usual supplier, arriving ${item.arrives}.`, severity: 'success', life: 4000 });
  }

  protected readonly commands = computed<readonly MenuItem[]>(() => [
    { label: 'Orders', items: this.orders().map((order) => ({ id: 'order:' + order.id, label: `${order.id} · ${order.customer} · ${money(order.total)}` })) },
    { label: 'Products', items: this.lowStock().map((item) => ({ id: 'product:' + item.name, label: item.name })) },
    { label: 'Pages', items: [...this.nav(), ...this.footer].map(({ id, label }) => ({ id, label })) },
    { label: 'Actions', items: [{ id: 'new-product', label: 'Add a product' }, { id: 'new-discount', label: 'Create a discount' }, { id: 'new-order', label: 'Create an order' }] },
  ]);

  /** A page of the search opens it; an order shows it in the latest orders; an action would open its form. */
  protected run(event: CyrCommandMenuSelectEvent): void {
    const id = event.item.id ?? '';
    if (ICONS[id]) {
      this.active.set(id);
    } else if (id.startsWith('order:')) {
      const order = this.orders().find((item) => 'order:' + item.id === id)!;
      this.filter.set(order.state === 'Paid' ? 'To ship' : order.state === 'Payment failed' ? 'Unpaid' : 'All');
    }
  }

  protected viewStore(): void {
    window.open('https://shop.acme.example', '_blank', 'noopener');
  }
}
