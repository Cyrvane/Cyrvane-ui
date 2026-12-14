import { Component, computed, signal } from '@angular/core';
import {
  LucideBox,
  LucideChartLine,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideHouse,
  LucidePackage,
  LucideSettings,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrBreadcrumbComponent,
  CyrSidebarComponent,
  CyrSidebarContentComponent,
  CyrSidebarFooterComponent,
  CyrSidebarGroupComponent,
  CyrSidebarHeaderComponent,
  CyrSidebarLayoutComponent,
  CyrSidebarNavComponent,
  CyrSidebarNavIconDirective,
  CyrSidebarTriggerComponent,
  type CyrBreadcrumbItem,
  type CyrSidebarNavIconContext,
} from '@ui';

/** An item of the menus: what the library calls CyrMenuItem. */
type MenuItem = CyrSidebarNavIconContext['$implicit'];

/** The icon of each item of the menu, by id. */
const ICONS: Record<string, LucideIcon> = {
  dashboard: LucideHouse,
  orders: LucidePackage,
  products: LucideBox,
  customers: LucideUsers,
  analytics: LucideChartLine,
  billing: LucideCreditCard,
  settings: LucideSettings,
};

type Status = 'Paid' | 'Pending' | 'Refunded';

/** Application layout where the content sits in an inset panel over the color of the sidebar. */
@Component({
  selector: 'app-app-shell-inset-block',
  imports: [
    LucideDynamicIcon,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrBreadcrumbComponent,
    CyrSidebarComponent,
    CyrSidebarContentComponent,
    CyrSidebarFooterComponent,
    CyrSidebarGroupComponent,
    CyrSidebarHeaderComponent,
    CyrSidebarLayoutComponent,
    CyrSidebarNavComponent,
    CyrSidebarNavIconDirective,
    CyrSidebarTriggerComponent,
  ],
  host: {
    class:
      'block h-[44rem] overflow-hidden bg-sidebar text-foreground',
  },
  template: `
    <cyr-sidebar-layout class="h-full">
      <!-- The panel of the content marks the edge, so the sidebar has no border of its own. -->
      <cyr-sidebar ariaLabel="Main" class="[&>nav>div]:border-transparent">
        <cyr-sidebar-header>
          <div class="flex h-8 items-center gap-2 overflow-hidden whitespace-nowrap">
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
              aria-hidden="true"
              >T</span
            >
            <span
              class="truncate text-sm font-semibold transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
              >Tidewater Store</span
            >
          </div>
        </cyr-sidebar-header>

        <cyr-sidebar-content>
          <cyr-sidebar-group label="Store">
            <cyr-sidebar-nav [items]="store" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
          <cyr-sidebar-group label="Account">
            <cyr-sidebar-nav [items]="account" [(activeId)]="active">
              <ng-template cyrSidebarNavIcon let-item
                ><svg [lucideIcon]="icon(item)" size="16"
              /></ng-template>
            </cyr-sidebar-nav>
          </cyr-sidebar-group>
        </cyr-sidebar-content>

        <cyr-sidebar-footer>
          <div class="flex items-center gap-2 overflow-hidden whitespace-nowrap px-1 py-1">
            <cyr-avatar initials="LM" size="sm" class="shrink-0" />
            <span
              class="min-w-0 transition-opacity duration-200 motion-reduce:transition-none group-data-[collapsed]/sidebar:opacity-0"
            >
              <span class="block truncate text-sm font-medium">Lucía Méndez</span>
              <span class="block truncate text-xs text-muted-foreground">Store owner</span>
            </span>
          </div>
        </cyr-sidebar-footer>
      </cyr-sidebar>

      <div class="flex min-w-0 flex-1 flex-col p-2 md:ps-0">
        <div
          class="flex min-h-0 flex-1 flex-col overflow-hidden bg-background shadow-sm"
        >
          <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
            <cyr-sidebar-trigger />
            <span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>
            <cyr-breadcrumb class="min-w-0" ariaLabel="You are here" [items]="trail()" />
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <h2 class="text-xl font-semibold">{{ title() }}</h2>
            <p class="mt-1 text-sm text-muted-foreground">
              Sales of the last 7 days, updated a minute ago.
            </p>

            <dl class="mt-6 grid gap-4 sm:grid-cols-3">
              @for (stat of stats; track stat.label) {
                <div class="rounded-lg border border-border p-4">
                  <dt class="text-sm text-muted-foreground">{{ stat.label }}</dt>
                  <dd class="mt-1 text-2xl font-semibold tabular-nums">{{ stat.value }}</dd>
                </div>
              }
            </dl>

            <div class="mt-6 overflow-x-auto rounded-lg border border-border">
              <table class="w-full text-sm">
                <caption class="border-b border-border px-4 py-3 text-start font-medium">
                  Latest orders
                </caption>
                <thead class="text-xs text-muted-foreground">
                  <tr class="border-b border-border">
                    <th scope="col" class="px-4 py-2 text-start font-medium">Order</th>
                    <th scope="col" class="px-4 py-2 text-start font-medium">Customer</th>
                    <th scope="col" class="px-4 py-2 text-start font-medium">Status</th>
                    <th scope="col" class="px-4 py-2 text-end font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (order of orders; track order.id) {
                    <tr class="border-b border-border last:border-0">
                      <td class="px-4 py-3 font-medium">{{ order.id }}</td>
                      <td class="px-4 py-3">{{ order.customer }}</td>
                      <td class="px-4 py-3">
                        <cyr-badge [value]="order.status" [severity]="severity(order.status)" />
                      </td>
                      <td class="px-4 py-3 text-end tabular-nums">{{ order.total }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </cyr-sidebar-layout>
  `,
})
export class AppShellInsetBlock {
  readonly active = signal<string | undefined>('dashboard');

  readonly store: readonly MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'orders', label: 'Orders', badge: '14' },
    { id: 'products', label: 'Products' },
    { id: 'customers', label: 'Customers' },
    { id: 'analytics', label: 'Analytics' },
  ];
  readonly account: readonly MenuItem[] = [
    { id: 'billing', label: 'Billing' },
    { id: 'settings', label: 'Settings' },
  ];

  readonly stats = [
    { label: 'Revenue', value: '$12,480' },
    { label: 'Orders', value: '316' },
    { label: 'Average order', value: '$39.50' },
  ];
  readonly orders: readonly { id: string; customer: string; status: Status; total: string }[] = [
    { id: '#4821', customer: 'Marta Ruiz', status: 'Paid', total: '$86.00' },
    { id: '#4820', customer: 'Jonas Berg', status: 'Pending', total: '$42.50' },
    { id: '#4819', customer: 'Priya Nair', status: 'Paid', total: '$129.90' },
    { id: '#4818', customer: 'Diego Sosa', status: 'Refunded', total: '$18.00' },
  ];

  readonly title = computed(
    () =>
      [...this.store, ...this.account].find((item) => item.id === this.active())?.label ??
      'Dashboard',
  );
  readonly trail = computed<readonly CyrBreadcrumbItem[]>(() => [
    { label: 'Tidewater Store' },
    { label: this.title() },
  ]);

  icon(item: MenuItem): LucideIcon {
    return ICONS[item.id ?? ''] ?? LucideHouse;
  }

  severity(status: Status): 'success' | 'warn' | 'secondary' {
    return status === 'Paid' ? 'success' : status === 'Pending' ? 'warn' : 'secondary';
  }
}
