import { Component, computed, signal } from '@angular/core';
import {
  CyrBarChartComponent,
  CyrComboChartComponent,
  CyrHeatmapChartComponent,
  CyrSelectButtonComponent,
  CyrStatCardComponent,
  type CyrChartSeries,
  type CyrHeatmapRange,
} from '@ui';

type Plan = 'all' | 'team' | 'business';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-dashboard-saas-block',
  imports: [CyrBarChartComponent, CyrComboChartComponent, CyrHeatmapChartComponent, CyrSelectButtonComponent, CyrStatCardComponent],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold">Subscriptions</h2>
        <p class="text-sm text-muted-foreground">Growth, revenue and retention in 2026.</p>
      </div>
      <cyr-select-button
        ariaLabel="Plan"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [options]="plans"
        [(value)]="plan"
      />
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <cyr-stat-card label="Monthly recurring revenue" changeLabel="vs November" [value]="fmt(mrr().at(-1)!)" [change]="4.2" />
      <cyr-stat-card label="Active users" changeLabel="vs November" [value]="scaled(18420).toLocaleString('en-US')" [change]="6.8" />
      <cyr-stat-card label="Churn" changeLabel="vs November" value="2.1%" [change]="-0.3" [positiveIsGood]="false" />
      <cyr-stat-card label="Trial to paid" changeLabel="vs November" value="18.6%" [change]="1.4" />
    </div>

    <section class="mt-4 min-w-0 rounded-lg border border-border p-4">
      <cyr-combo-chart
        heading="Recurring revenue and customers"
        height="18rem"
        [description]="'Recurring revenue grew every month and reached ' + fmt(mrr().at(-1)!) + ' in December.'"
        [labels]="months"
        [series]="growth()"
        [yAxis]="{ format: compact }"
      />
    </section>

    <div class="mt-4 grid gap-4 lg:grid-cols-5">
      <section class="min-w-0 rounded-lg border border-border p-4 lg:col-span-3">
        <cyr-heatmap-chart
          heading="Retention by signup month"
          height="18rem"
          values="always"
          description="Each row is a signup cohort; cells show the share still active after each month. About 70% stay after three months."
          [xLabels]="cohortMonths"
          [yLabels]="cohorts"
          [data]="retention()"
          [ranges]="retentionRanges"
          [valueFormat]="percent"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4 lg:col-span-2">
        <cyr-bar-chart
          heading="Signup funnel"
          height="18rem"
          legend="none"
          description="Of 10,000 visitors, 2,400 started a trial and 450 became paying customers."
          [labels]="steps"
          [series]="funnel()"
        />
      </section>
    </div>
  `,
})
export class DashboardSaasBlock {
  protected readonly plans = [
    { label: 'All plans', value: 'all' },
    { label: 'Team', value: 'team' },
    { label: 'Business', value: 'business' },
  ];
  protected readonly plan = signal<Plan>('all');
  protected readonly months = MONTHS;
  protected readonly cohorts = MONTHS.slice(6).map((m) => `${m} 2026`);
  protected readonly cohortMonths = ['Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'];
  protected readonly steps = ['Visited', 'Signed up', 'Trial', 'Activated', 'Paid'];
  protected readonly compact: Intl.NumberFormatOptions = { notation: 'compact' };
  protected readonly percent = (value: number) => `${value}%`;
  protected readonly retentionRanges: CyrHeatmapRange[] = [
    { to: 60, color: 'oklch(0.85 0.06 250)', label: 'Below 60%' },
    { to: 75, color: 'oklch(0.7 0.12 250)', label: '60 to 75%' },
    { to: 100, color: 'oklch(0.52 0.16 250)', label: 'Above 75%' },
  ];

  private readonly share = computed(() => ({ all: 1, team: 0.62, business: 0.38 })[this.plan()]);

  protected readonly mrr = computed(() => MONTHS.map((_, i) => Math.round((84_000 + i * 5_200 + i * i * 180) * this.share())));

  protected readonly growth = computed<CyrChartSeries[]>(() => [
    { name: 'Recurring revenue', type: 'bar', data: this.mrr() },
    { name: 'Customers', type: 'line', axis: 'right', data: this.mrr().map((v) => Math.round(v / 59)) },
  ]);

  protected readonly retention = computed(() =>
    this.cohorts.map((_, c) =>
      this.cohortMonths.map((_, m) => (m < this.cohorts.length - c ? Math.round(100 - m * 9 - c * 1.5 + (this.plan() === 'business' ? 6 : 0)) : null)),
    ),
  );

  protected readonly funnel = computed<CyrChartSeries[]>(() => [
    { name: 'People', type: 'bar', data: [10_000, 4_100, 2_400, 1_150, 450].map((v) => Math.round(v * this.share())) },
  ]);

  protected scaled(value: number): number {
    return Math.round(value * this.share());
  }

  protected fmt(value: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  }
}
