import { Component, computed, signal } from '@angular/core';
import {
  CyrBadgeComponent,
  CyrBarChartComponent,
  CyrGaugeChartComponent,
  CyrHeatmapChartComponent,
  CyrLineChartComponent,
  CyrSelectComponent,
  CyrStatCardComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  type CyrChartSeries,
  type CyrGaugeThreshold,
  type CyrTableColumn,
} from '@ui';

interface LateOrder {
  id: string;
  customer: string;
  carrier: string;
  promised: string;
  daysLate: number;
}

const WAREHOUSES = ['All warehouses', 'North hub', 'South hub', 'Coastal'];

@Component({
  selector: 'app-dashboard-operations-block',
  imports: [
    CyrBadgeComponent,
    CyrBarChartComponent,
    CyrGaugeChartComponent,
    CyrHeatmapChartComponent,
    CyrLineChartComponent,
    CyrSelectComponent,
    CyrStatCardComponent,
    CyrTableCellDirective,
    CyrTableComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold">Fulfillment</h2>
        <p class="text-sm text-muted-foreground">Orders, shipping and returns over the last 14 days.</p>
      </div>
      <cyr-select class="w-full sm:w-52" label="Warehouse" [options]="warehouses" [(value)]="warehouse" />
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <cyr-stat-card label="Orders to ship" [value]="scaled(184)" [change]="6.1" changeLabel="vs last week" [positiveIsGood]="false" />
      <cyr-stat-card label="Late orders" [value]="lateOrders().length" [change]="-12.5" changeLabel="vs last week" [positiveIsGood]="false" />
      <cyr-stat-card label="Pick and pack" value="3.4 h" [change]="-8" changeLabel="median time" [positiveIsGood]="false" />
      <cyr-stat-card label="Return rate" value="4.8%" [change]="0.6" changeLabel="vs last week" [positiveIsGood]="false" />
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-gauge-chart
          heading="Shipped on time"
          height="14rem"
          [value]="onTime()"
          [thresholds]="onTimeZones"
          [valueFormat]="percent"
          [description]="'On-time rate is ' + onTime() + '%. The target is 95%.'"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4 lg:col-span-2">
        <cyr-line-chart
          heading="Hours from order to delivery"
          height="14rem"
          description="Preparation stays near 3 hours; carrier time rose on days 9 and 10 after a storm."
          [labels]="days"
          [series]="leadTime()"
          [annotations]="[{ type: 'line', value: 48, label: 'Promise 48 h', dash: 'dashed' }]"
        />
      </section>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-bar-chart
          heading="Returns by reason"
          height="16rem"
          legend="none"
          description="Wrong size leads returns, followed by damaged items."
          [labels]="reasons"
          [series]="returns()"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-heatmap-chart
          heading="Deliveries by region and weekday"
          height="16rem"
          description="Central and North receive most deliveries, with a peak on Tuesdays."
          [xLabels]="weekdays"
          [yLabels]="regions"
          [data]="deliveries()"
        />
      </section>
    </div>

    <section class="mt-4 min-w-0 rounded-lg border border-border p-4">
      <h3 class="mb-3 font-medium">Late orders</h3>
      <cyr-table #late caption="Late orders" minWidth="36rem" [columns]="lateColumns" [rows]="lateOrders()">
        <ng-template cyrTableCell="daysLate" [cyrTableCellOf]="late" let-row>
          <cyr-badge
            [severity]="row.daysLate > 2 ? 'danger' : 'warn'"
            [value]="row.daysLate + (row.daysLate === 1 ? ' day' : ' days')"
          />
        </ng-template>
      </cyr-table>
    </section>
  `,
})
export class DashboardOperationsBlock {
  protected readonly warehouses = WAREHOUSES;
  protected readonly warehouse = signal(WAREHOUSES[0]);
  protected readonly days = Array.from({ length: 14 }, (_, i) => `Dec ${i + 2}`);
  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  protected readonly regions = ['North', 'Central', 'South', 'West'];
  protected readonly reasons = ['Wrong size', 'Damaged', 'Not as described', 'Late', 'Changed mind'];
  protected readonly percent = (value: number) => `${value}%`;
  protected readonly onTimeZones: CyrGaugeThreshold[] = [
    { to: 85, color: 'var(--color-destructive)', label: 'Below target' },
    { to: 95, color: 'oklch(0.75 0.15 75)', label: 'Near target' },
    { to: 100, color: 'oklch(0.65 0.15 150)', label: 'On target' },
  ];

  /** Share of the total volume for the selected warehouse. */
  private readonly share = computed(() => [1, 0.45, 0.35, 0.2][WAREHOUSES.indexOf(this.warehouse())]);

  protected readonly onTime = computed(() => [92, 95, 89, 93][WAREHOUSES.indexOf(this.warehouse())]);

  protected readonly leadTime = computed<CyrChartSeries[]>(() => {
    const prep = this.days.map((_, i) => 3 + ((i * 7) % 5) / 4);
    const carrier = this.days.map((_, i) => (i === 8 || i === 9 ? 52 : 30 + ((i * 5) % 7)));
    return [
      { name: 'Preparation', type: 'area', stack: 'time', data: prep },
      { name: 'Carrier', type: 'area', stack: 'time', data: carrier },
    ];
  });

  protected readonly returns = computed<CyrChartSeries[]>(() => [
    { name: 'Returns', type: 'bar', data: [48, 31, 22, 14, 11].map((v) => Math.round(v * this.share())) },
  ]);

  protected readonly deliveries = computed(() =>
    this.regions.map((_, r) =>
      this.weekdays.map((_, d) => Math.round(([60, 95, 40, 30][r] + (d === 1 ? 25 : 0) - d * 3) * this.share())),
    ),
  );

  protected readonly lateColumns: CyrTableColumn<LateOrder>[] = [
    { key: 'id', header: 'Order' },
    { key: 'customer', header: 'Customer' },
    { key: 'carrier', header: 'Carrier' },
    { key: 'promised', header: 'Promised' },
    { key: 'daysLate', header: 'Delay', align: 'right' },
  ];

  private readonly allLate: LateOrder[] = [
    { id: '#10482', customer: 'Ana Ortiz', carrier: 'Express', promised: 'Dec 11', daysLate: 4 },
    { id: '#10497', customer: 'Jonas Berg', carrier: 'Ground', promised: 'Dec 12', daysLate: 3 },
    { id: '#10503', customer: 'Mei Tanaka', carrier: 'Ground', promised: 'Dec 13', daysLate: 2 },
    { id: '#10511', customer: 'Priya Shah', carrier: 'Express', promised: 'Dec 14', daysLate: 1 },
    { id: '#10520', customer: 'Marco Rossi', carrier: 'Freight', promised: 'Dec 14', daysLate: 1 },
  ];

  protected readonly lateOrders = computed(() => this.allLate.slice(0, Math.max(2, Math.round(5 * this.share()))));

  protected scaled(value: number): number {
    return Math.round(value * this.share());
  }
}
