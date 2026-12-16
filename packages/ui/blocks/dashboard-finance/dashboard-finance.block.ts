import { Component, computed, signal } from '@angular/core';
import {
  CyrBadgeComponent,
  CyrBarChartComponent,
  CyrLineChartComponent,
  CyrPieChartComponent,
  CyrSelectComponent,
  CyrStatCardComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  type CyrChartSeries,
  type CyrPieSlice,
  type CyrTableColumn,
} from '@ui';

interface Receivable {
  invoice: string;
  client: string;
  due: string;
  daysOverdue: number;
  amount: number;
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const QUARTERS = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026'];

@Component({
  selector: 'app-dashboard-finance-block',
  imports: [
    CyrBadgeComponent,
    CyrBarChartComponent,
    CyrLineChartComponent,
    CyrPieChartComponent,
    CyrSelectComponent,
    CyrStatCardComponent,
    CyrTableCellDirective,
    CyrTableComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold">Finance</h2>
        <p class="text-sm text-muted-foreground">Income, spending and cash for the quarter.</p>
      </div>
      <cyr-select class="w-full sm:w-44" label="Quarter" [options]="quarters" [(value)]="quarter" />
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <cyr-stat-card label="Income" changeLabel="vs last quarter" [value]="fmt(totals().income)" [change]="5.4" />
      <cyr-stat-card label="Expenses" changeLabel="vs last quarter" [value]="fmt(totals().expenses)" [change]="2.1" [positiveIsGood]="false" />
      <cyr-stat-card label="Net profit" changeLabel="vs last quarter" [value]="fmt(totals().income - totals().expenses)" [change]="11.3" />
      <cyr-stat-card label="Overdue" [value]="fmt(overdueTotal())" [change]="-9.8" changeLabel="vs last quarter" [positiveIsGood]="false" />
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <section class="min-w-0 rounded-lg border border-border p-4 lg:col-span-2">
        <cyr-bar-chart
          heading="Income and expenses"
          height="18rem"
          [description]="'Income was higher than expenses in every month, ' + fmt(totals().income) + ' against ' + fmt(totals().expenses) + '.'"
          [labels]="months()"
          [series]="flows()"
          [yAxis]="{ format: compact }"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-pie-chart
          heading="Spending by category"
          height="18rem"
          [innerRadius]="0.6"
          [valueFormat]="currency"
          [centerLabel]="fmt(totals().expenses)"
          [description]="categorySummary()"
          [data]="categories()"
        />
      </section>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="min-w-0 rounded-lg border border-border p-4">
        <cyr-line-chart
          heading="Cash balance"
          height="16rem"
          legend="none"
          [description]="'Cash ends the quarter at ' + fmt(cash().at(-1)!) + ', above the reserve of $120K.'"
          [labels]="weeks"
          [series]="[{ name: 'Cash', type: 'area', data: cash() }]"
          [yAxis]="{ format: compact }"
          [annotations]="[{ type: 'line', value: 120000, label: 'Reserve', dash: 'dashed' }]"
        />
      </section>
      <section class="min-w-0 rounded-lg border border-border p-4">
        <h3 class="mb-3 font-medium">Overdue invoices</h3>
        <cyr-table #invoices caption="Overdue invoices" minWidth="30rem" [columns]="columns" [rows]="overdue">
          <ng-template cyrTableCell="daysOverdue" [cyrTableCellOf]="invoices" let-row>
            <cyr-badge [severity]="row.daysOverdue > 60 ? 'danger' : row.daysOverdue > 30 ? 'warn' : 'secondary'" [value]="row.daysOverdue + ' days'" />
          </ng-template>
        </cyr-table>
      </section>
    </div>
  `,
})
export class DashboardFinanceBlock {
  protected readonly quarters = QUARTERS;
  protected readonly quarter = signal(QUARTERS[3]);
  protected readonly weeks = Array.from({ length: 13 }, (_, i) => `W${i + 1}`);
  protected readonly compact: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', notation: 'compact' };
  protected readonly currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 };

  private readonly index = computed(() => QUARTERS.indexOf(this.quarter()));

  protected readonly months = computed(
    () => [['Jan', 'Feb', 'Mar'], ['Apr', 'May', 'Jun'], ['Jul', 'Aug', 'Sep'], ['Oct', 'Nov', 'Dec']][this.index()],
  );

  private readonly income = computed(() => [0, 1, 2].map((m) => 210_000 + this.index() * 14_000 + m * 6_500));
  private readonly expenses = computed(() => [0, 1, 2].map((m) => 162_000 + this.index() * 6_000 + ((m * 7) % 3) * 4_000));

  protected readonly flows = computed<CyrChartSeries[]>(() => [
    { name: 'Income', type: 'bar', data: this.income() },
    { name: 'Expenses', type: 'bar', data: this.expenses() },
  ]);

  protected readonly totals = computed(() => ({
    income: this.income().reduce((a, b) => a + b, 0),
    expenses: this.expenses().reduce((a, b) => a + b, 0),
  }));

  protected readonly categories = computed<CyrPieSlice[]>(() => {
    const total = this.totals().expenses;
    return [
      ['Payroll', 0.54],
      ['Software', 0.12],
      ['Marketing', 0.14],
      ['Rent', 0.11],
      ['Other', 0.09],
    ].map(([label, part]) => ({ label: label as string, value: Math.round(total * (part as number)) }));
  });

  protected readonly cash = computed(() =>
    this.weeks.map((_, w) => 140_000 + this.index() * 9_000 + w * 2_600 - (w % 4 === 3 ? 21_000 : 0)),
  );

  protected readonly columns: CyrTableColumn<Receivable>[] = [
    { key: 'invoice', header: 'Invoice' },
    { key: 'client', header: 'Client' },
    { key: 'due', header: 'Due' },
    { key: 'daysOverdue', header: 'Overdue' },
    { key: 'amount', header: 'Amount', align: 'right', value: (row) => money.format(row.amount) },
  ];

  protected readonly overdue: Receivable[] = [
    { invoice: 'INV-2291', client: 'Northwind Studio', due: 'Sep 30', daysOverdue: 76, amount: 18_400 },
    { invoice: 'INV-2340', client: 'Bluepeak Labs', due: 'Oct 28', daysOverdue: 48, amount: 9_250 },
    { invoice: 'INV-2377', client: 'Harbor & Co', due: 'Nov 14', daysOverdue: 31, amount: 6_900 },
    { invoice: 'INV-2402', client: 'Lumen Health', due: 'Nov 29', daysOverdue: 16, amount: 4_120 },
  ];

  protected readonly overdueTotal = computed(() => this.overdue.reduce((sum, row) => sum + row.amount, 0));

  protected readonly categorySummary = computed(() =>
    this.categories()
      .map((slice) => `${slice.label} ${this.fmt(slice.value)}`)
      .join(', '),
  );

  protected fmt(value: number): string {
    return money.format(value);
  }
}
