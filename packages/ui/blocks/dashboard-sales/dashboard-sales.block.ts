import { Component, computed, signal } from '@angular/core';
import {
  CyrBarChartComponent,
  CyrLineChartComponent,
  CyrPieChartComponent,
  CyrSelectButtonComponent,
  CyrStatCardComponent,
  CyrTableComponent,
  type CyrChartSeries,
  type CyrPieSlice,
  type CyrTableColumn,
} from '@ui';

type Period = 7 | 30 | 90;

interface TopProduct {
  name: string;
  units: number;
  revenue: number;
}

const DAY = 86_400_000;
const TODAY = Date.UTC(2026, 11, 15);

/** Deterministic daily sales, with a weekly rhythm and a slow climb. */
function dailySales(days: number, offset = 0): number[] {
  return Array.from({ length: days }, (_, i) => {
    const d = i + offset;
    const weekly = [0.82, 0.9, 0.95, 1, 1.12, 1.35, 1.2][d % 7];
    return Math.round((4200 + d * 18) * weekly + ((d * 37) % 11) * 60);
  });
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

@Component({
  selector: 'app-dashboard-sales-block',
  imports: [
    CyrBarChartComponent,
    CyrLineChartComponent,
    CyrPieChartComponent,
    CyrSelectButtonComponent,
    CyrStatCardComponent,
    CyrTableComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold">Sales overview</h2>
        <p class="text-sm text-muted-foreground">Store performance for the selected period.</p>
      </div>
      <cyr-select-button
        ariaLabel="Period"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [options]="periods"
        [(value)]="period"
      />
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <cyr-stat-card label="Revenue" changeLabel="vs previous period" [value]="fmt(kpis().revenue)" [change]="kpis().revenueChange" />
      <cyr-stat-card label="Orders" changeLabel="vs previous period" [value]="kpis().orders" [change]="kpis().ordersChange" />
      <cyr-stat-card label="Average order" changeLabel="vs previous period" [value]="fmt(kpis().average)" [change]="kpis().averageChange" />
      <cyr-stat-card label="Conversion" changeLabel="vs previous period" [value]="kpis().conversion + '%'" [change]="-0.4" />
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <section class="min-w-0 rounded-lg border border-border p-4 lg:col-span-2">
        <cyr-line-chart
          heading="Revenue by day"
          height="18rem"
          [description]="trendSummary()"
          [labels]="days()"
          [series]="trend()"
          [yAxis]="{ format: compact }"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-pie-chart
          heading="Revenue by channel"
          height="18rem"
          [innerRadius]="0.6"
          [centerLabel]="fmt(kpis().revenue)"
          [valueFormat]="currency"
          [description]="channelSummary()"
          [data]="channels()"
        />
      </section>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-bar-chart
          heading="Orders by weekday"
          height="16rem"
          legend="none"
          [labels]="weekdays"
          [series]="byWeekday()"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4">
        <h3 class="mb-3 font-medium">Best sellers</h3>
        <cyr-table caption="Best sellers" [columns]="productColumns" [rows]="products()" />
      </section>
    </div>
  `,
})
export class DashboardSalesBlock {
  protected readonly periods = [
    { label: '7 days', value: 7 },
    { label: '30 days', value: 30 },
    { label: '90 days', value: 90 },
  ];
  protected readonly period = signal<Period>(30);
  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly compact: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', notation: 'compact' };
  protected readonly currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 };

  private readonly current = computed(() => dailySales(this.period(), 90));
  private readonly previous = computed(() => dailySales(this.period(), 90 - this.period()));

  protected readonly days = computed(() =>
    this.current().map((_, i) => new Date(TODAY - (this.period() - 1 - i) * DAY)),
  );

  protected readonly trend = computed<CyrChartSeries[]>(() => [
    { name: 'This period', type: 'area', data: this.current() },
    { name: 'Previous period', data: this.previous(), dash: 'dashed', color: 'var(--color-muted-foreground)' },
  ]);

  protected readonly kpis = computed(() => {
    const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
    const revenue = sum(this.current());
    const before = sum(this.previous());
    const orders = Math.round(revenue / 68);
    const ordersBefore = Math.round(before / 66);
    const pct = (a: number, b: number) => Math.round(((a - b) / b) * 1000) / 10;
    return {
      revenue,
      revenueChange: pct(revenue, before),
      orders,
      ordersChange: pct(orders, ordersBefore),
      average: revenue / orders,
      averageChange: pct(revenue / orders, before / ordersBefore),
      conversion: 3.2,
    };
  });

  protected readonly channels = computed<CyrPieSlice[]>(() => {
    const total = this.kpis().revenue;
    return [
      { label: 'Online store', value: Math.round(total * 0.52) },
      { label: 'Marketplace', value: Math.round(total * 0.23) },
      { label: 'Retail', value: Math.round(total * 0.17) },
      { label: 'Wholesale', value: Math.round(total * 0.08) },
    ];
  });

  protected readonly byWeekday = computed<CyrChartSeries[]>(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    this.current().forEach((value, i) => {
      const day = (this.days()[i].getUTCDay() + 6) % 7;
      totals[day] += Math.round(value / 68);
    });
    return [{ name: 'Orders', type: 'bar', data: totals }];
  });

  protected readonly productColumns: CyrTableColumn<TopProduct>[] = [
    { key: 'name', header: 'Product' },
    { key: 'units', header: 'Units', align: 'right' },
    { key: 'revenue', header: 'Revenue', align: 'right', value: (row) => money.format(row.revenue) },
  ];

  protected readonly products = computed<TopProduct[]>(() => {
    const scale = this.period() / 30;
    return [
      ['Linen shirt', 412, 49],
      ['Canvas sneakers', 318, 79],
      ['Wool beanie', 290, 25],
      ['Leather tote', 144, 129],
      ['Denim jacket', 121, 98],
    ].map(([name, units, price]) => ({
      name: name as string,
      units: Math.round((units as number) * scale),
      revenue: Math.round((units as number) * scale) * (price as number),
    }));
  });

  protected readonly trendSummary = computed(
    () =>
      `Revenue for the last ${this.period()} days totals ${this.fmt(this.kpis().revenue)}, ${this.kpis().revenueChange}% against the previous period. Saturdays sell the most.`,
  );

  protected readonly channelSummary = computed(() =>
    this.channels()
      .map((slice) => `${slice.label} ${this.fmt(slice.value)}`)
      .join(', '),
  );

  protected fmt(value: number): string {
    return money.format(value);
  }
}
