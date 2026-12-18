import { Component, afterNextRender, computed, signal, viewChild } from '@angular/core';
import {
  CyrLineChartComponent,
  CyrSelectButtonComponent,
  CyrSpreadsheetComponent,
  CyrStatCardComponent,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellStyle,
  type CyrSpreadsheetCellsChangeEvent,
  type CyrSpreadsheetData,
} from '@ui';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COLUMNS = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];

type Scenario = 'conservative' | 'base' | 'optimistic';

/** New customers in January, their monthly growth and the monthly churn of each scenario. */
const SCENARIOS: Record<Scenario, { newCustomers: number; growth: number; churn: number }> = {
  conservative: { newCustomers: 40, growth: 0.01, churn: 0.035 },
  base: { newCustomers: 60, growth: 0.04, churn: 0.025 },
  optimistic: { newCustomers: 80, growth: 0.06, churn: 0.018 },
};

const money: CyrSpreadsheetCellStyle = { format: 'currency', decimals: 0 };
const head: CyrSpreadsheetCellStyle = { bold: true, borders: { bottom: true } };
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compact = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(value);

function forecast(): CyrSpreadsheetData {
  const base = SCENARIOS.base;
  const assumptions: Record<string, CyrSpreadsheetCell> = {
    A1: { value: 'Assumption', style: head, readonly: true },
    B1: { value: 'Value', style: { ...head, align: 'right' }, readonly: true },
    C1: { value: 'Notes', style: head, readonly: true },
    A2: { value: 'Customers on Jan 1', readonly: true },
    B2: { value: 420, validation: { type: 'number', min: 0, integer: true } },
    A3: { value: 'New customers in January', readonly: true },
    B3: { value: base.newCustomers, validation: { type: 'number', min: 0, integer: true } },
    C3: { value: 'Grows every month by the rate below.', style: { color: 'var(--color-muted-foreground)' } },
    A4: { value: 'Monthly growth of new customers', readonly: true },
    B4: { value: base.growth, style: { format: 'percent', decimals: 1 }, validation: { type: 'number', min: -1, max: 1 } },
    A5: { value: 'Monthly churn', readonly: true },
    B5: { value: base.churn, style: { format: 'percent', decimals: 1 }, validation: { type: 'number', min: 0, max: 1 } },
    A6: { value: 'Price per month', readonly: true },
    B6: { value: 49, style: money, validation: { type: 'number', min: 0 } },
    A7: { value: 'Cost to win a customer', readonly: true },
    B7: { value: 180, style: money, validation: { type: 'number', min: 0 } },
  };
  const cells: Record<string, CyrSpreadsheetCell> = {
    A1: { value: 'Month', style: head, readonly: true },
    N1: { value: 'Year', style: { ...head, align: 'right' }, readonly: true },
    A2: { value: 'New customers', readonly: true },
    A3: { value: 'Lost customers', readonly: true },
    A4: { value: 'Customers', style: { bold: true }, readonly: true },
    A5: { value: 'Revenue', readonly: true },
    A6: { value: 'Marketing', readonly: true },
    A7: { value: 'Net', style: { bold: true, borders: { top: true } }, readonly: true },
  };
  COLUMNS.forEach((column, i) => {
    const prev = COLUMNS[i - 1];
    const before = prev ? `${prev}4` : 'Assumptions!$B$2';
    cells[`${column}1`] = { value: MONTHS[i], style: { ...head, align: 'right' }, readonly: true };
    cells[`${column}2`] = { formula: prev ? `=ROUND(${prev}2*(1+Assumptions!$B$4),0)` : '=Assumptions!$B$3', readonly: true };
    cells[`${column}3`] = { formula: `=ROUND(${before}*Assumptions!$B$5,0)`, readonly: true };
    cells[`${column}4`] = { formula: `=${before}+${column}2-${column}3`, style: { bold: true }, readonly: true };
    cells[`${column}5`] = { formula: `=${column}4*Assumptions!$B$6`, style: money, readonly: true };
    cells[`${column}6`] = { formula: `=${column}2*Assumptions!$B$7`, style: money, readonly: true };
    cells[`${column}7`] = { formula: `=${column}5-${column}6`, style: { ...money, bold: true, borders: { top: true } }, readonly: true };
  });
  cells['N2'] = { formula: '=SUM(B2:M2)', readonly: true };
  cells['N3'] = { formula: '=SUM(B3:M3)', readonly: true };
  cells['N4'] = { formula: '=M4', style: { bold: true }, readonly: true };
  cells['N5'] = { formula: '=SUM(B5:M5)', style: money, readonly: true };
  cells['N6'] = { formula: '=SUM(B6:M6)', style: money, readonly: true };
  cells['N7'] = { formula: '=SUM(B7:M7)', style: { ...money, bold: true, borders: { top: true } }, readonly: true };
  return {
    activeSheet: 'assumptions',
    sheets: [
      { id: 'assumptions', name: 'Assumptions', columnWidths: { A: 230, B: 110, C: 280 }, frozenRows: 1, cells: assumptions },
      {
        id: 'forecast',
        name: 'Forecast',
        frozenRows: 1,
        frozenColumns: 1,
        columnWidths: { A: 140, N: 110 },
        cells,
        conditionalFormats: [{ range: 'B7:N7', rule: { type: 'less', value: 0, style: { color: 'var(--color-destructive)' } } }],
      },
    ],
  };
}

/**
 * A sales forecast for the year: the assumptions live in one sheet and the monthly forecast in another that reads
 * them with formulas. A scenario switch writes a set of assumptions, and the chart and the figures above follow
 * every change of the sheets.
 */
@Component({
  selector: 'app-spreadsheet-forecast-block',
  imports: [CyrLineChartComponent, CyrSelectButtonComponent, CyrSpreadsheetComponent, CyrStatCardComponent],
  host: { class: 'flex h-[60rem] flex-col gap-4 overflow-y-auto bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold">Sales forecast</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Change the assumptions or pick a scenario. The forecast sheet and the chart follow.
        </p>
      </div>
      <cyr-select-button
        ariaLabel="Scenario"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [options]="scenarios"
        [value]="scenario()"
        (valueChange)="pick($event)"
      />
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <cyr-stat-card label="Revenue this year" [value]="usd(totals().revenue)" />
      <cyr-stat-card label="Net this year" [value]="usd(totals().net)" />
      <cyr-stat-card label="Customers in December" [value]="totals().customers.toLocaleString('en-US')" />
      <cyr-stat-card label="Customers lost" [value]="totals().lost.toLocaleString('en-US')" />
    </div>

    <section class="rounded-lg border border-border p-4">
      <cyr-line-chart
        heading="Revenue and net by month"
        height="13rem"
        [description]="chartText()"
        [labels]="months"
        [series]="series()"
        [yAxis]="{ format: compact }"
      />
    </section>

    <cyr-spreadsheet
      #sheet
      class="min-h-[22rem] flex-1"
      height="100%"
      ariaLabel="Sales forecast"
      fileName="sales-forecast"
      [data]="data"
      (dataChange)="current.set($event)"
      (cellsChange)="edited($event)"
    />
  `,
})
export class SpreadsheetForecastBlock {
  private readonly sheet = viewChild.required<CyrSpreadsheetComponent>('sheet');
  protected readonly data = forecast();
  protected readonly current = signal<CyrSpreadsheetData>(this.data);
  protected readonly scenario = signal<Scenario | null>('base');
  protected readonly months = MONTHS;
  protected readonly compact = compact;
  protected readonly scenarios = [
    { label: 'Conservative', value: 'conservative' },
    { label: 'Base', value: 'base' },
    { label: 'Optimistic', value: 'optimistic' },
  ];

  /** The values of a row of the forecast sheet, January to December. */
  private row(index: number): number[] {
    const cells = this.current().sheets.find((sheet) => sheet.id === 'forecast')?.cells ?? {};
    return COLUMNS.map((column) => {
      const value = cells[`${column}${index}`]?.value;
      return typeof value === 'number' ? value : 0;
    });
  }

  protected readonly series = computed(() => [
    { name: 'Revenue', data: this.row(5) },
    { name: 'Net', data: this.row(7) },
  ]);

  protected readonly totals = computed(() => {
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
    return { revenue: sum(this.row(5)), net: sum(this.row(7)), customers: this.row(4).at(-1) ?? 0, lost: sum(this.row(3)) };
  });

  protected readonly chartText = computed(() => {
    const revenue = this.row(5);
    return `Monthly revenue goes from ${usd.format(revenue[0])} in January to ${usd.format(revenue.at(-1) ?? 0)} in December.`;
  });

  constructor() {
    afterNextRender(() => this.current.set(this.sheet().getData()));
  }

  private applying = false;

  /** An assumption changed by hand no longer matches a scenario. */
  protected edited(event: CyrSpreadsheetCellsChangeEvent): void {
    if (this.applying || event.sheet !== 'assumptions') return;
    this.scenario.set(null);
  }

  protected usd(value: number): string {
    return usd.format(value);
  }

  /** Writes the assumptions of a scenario; they can be changed by hand afterwards, or undone. */
  protected pick(value: Scenario | null): void {
    if (!value) return;
    this.scenario.set(value);
    const scenario = SCENARIOS[value];
    const sheet = this.sheet();
    this.applying = true;
    sheet.setCell('B3', scenario.newCustomers, 'assumptions');
    sheet.setCell('B4', scenario.growth, 'assumptions');
    sheet.setCell('B5', scenario.churn, 'assumptions');
    this.applying = false;
  }
}
