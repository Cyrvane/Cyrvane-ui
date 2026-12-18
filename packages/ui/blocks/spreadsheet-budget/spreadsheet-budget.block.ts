import { Component, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideDownload } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrSpreadsheetComponent,
  CyrStatCardComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellStyle,
  type CyrSpreadsheetData,
} from '@ui';

const KEY = 'spreadsheet-budget';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const COLUMNS = ['C', 'D', 'E', 'F', 'G', 'H'];
const FIRST = 2;

/** Monthly budget and what was spent in each of the first six months, by category. */
const CATEGORIES: readonly [string, number, number[]][] = [
  ['Payroll', 42000, [41800, 41800, 42600, 42600, 43100, 43100]],
  ['Rent', 6500, [6500, 6500, 6500, 6500, 6500, 6500]],
  ['Software', 3200, [2950, 3010, 3240, 3380, 3460, 3510]],
  ['Marketing', 9000, [7400, 8800, 11200, 9600, 10400, 12100]],
  ['Travel', 2500, [900, 1700, 3200, 2100, 2800, 3900]],
  ['Equipment', 1800, [3400, 600, 400, 1200, 900, 2600]],
  ['Training', 1200, [0, 450, 1800, 0, 600, 1500]],
  ['Office supplies', 600, [520, 480, 610, 590, 640, 700]],
  ['Insurance', 1400, [1400, 1400, 1400, 1400, 1400, 1400]],
  ['Utilities', 900, [980, 940, 860, 790, 760, 820]],
];

const money: CyrSpreadsheetCellStyle = { format: 'currency', decimals: 0 };
const head: CyrSpreadsheetCellStyle = { bold: true, borders: { bottom: true } };
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function budget(): CyrSpreadsheetData {
  const last = FIRST + CATEGORIES.length - 1;
  const total = last + 1;
  const cells: Record<string, CyrSpreadsheetCell> = {
    A1: { value: 'Category', style: head },
    B1: { value: 'Monthly budget', style: { ...head, align: 'right' } },
    I1: { value: 'Spent', style: { ...head, align: 'right' } },
    J1: { value: 'Budget to date', style: { ...head, align: 'right' } },
    K1: { value: 'Left', style: { ...head, align: 'right' } },
    L1: { value: 'Used', style: { ...head, align: 'right' } },
    [`A${total}`]: { value: 'Total', style: { bold: true, borders: { top: true } }, readonly: true },
  };
  MONTHS.forEach((month, i) => (cells[`${COLUMNS[i]}1`] = { value: month, style: { ...head, align: 'right' } }));
  CATEGORIES.forEach(([name, monthly, spent], i) => {
    const row = FIRST + i;
    cells[`A${row}`] = { value: name };
    cells[`B${row}`] = { value: monthly, style: money, validation: { type: 'number', min: 0, message: 'The monthly budget is an amount of 0 or more.' } };
    spent.forEach((amount, m) => (cells[`${COLUMNS[m]}${row}`] = { value: amount, style: money, validation: { type: 'number', min: 0, message: 'Spending is an amount of 0 or more.' } }));
    cells[`I${row}`] = { formula: `=SUM(C${row}:H${row})`, style: money, readonly: true };
    cells[`J${row}`] = { formula: `=B${row}*COUNTA($C$1:$H$1)`, style: money, readonly: true };
    cells[`K${row}`] = { formula: `=J${row}-I${row}`, style: money, readonly: true };
    cells[`L${row}`] = { formula: `=IF(J${row}=0,0,I${row}/J${row})`, style: { format: 'percent', decimals: 0 }, readonly: true };
  });
  for (const column of ['B', ...COLUMNS, 'I', 'J', 'K']) {
    cells[`${column}${total}`] = { formula: `=SUM(${column}${FIRST}:${column}${last})`, style: { ...money, bold: true, borders: { top: true } }, readonly: true };
  }
  cells[`L${total}`] = { formula: `=IF(J${total}=0,0,I${total}/J${total})`, style: { format: 'percent', decimals: 0, bold: true, borders: { top: true } }, readonly: true };
  return {
    sheets: [
      {
        id: 'budget',
        name: 'Budget',
        frozenRows: 1,
        frozenColumns: 1,
        columnWidths: { A: 150, B: 120, I: 104, J: 120, K: 96, L: 72 },
        cells,
        conditionalFormats: [
          { range: `K${FIRST}:K${total}`, rule: { type: 'less', value: 0, style: { color: 'var(--color-destructive)', bold: true } } },
          { range: `L${FIRST}:L${last}`, rule: { type: 'greater', value: 1, style: { background: 'rgb(239 68 68 / 0.16)' } } },
        ],
      },
    ],
  };
}

interface Summary {
  budget: number;
  spent: number;
  left: number;
  over: string[];
}

/**
 * A six-month operating budget: spending per category and month against a monthly budget, with totals, what is
 * left and the share used worked out by formulas. Categories over budget turn red and are listed above the
 * sheet, the figures above follow every edit, and the sheet downloads as an XLSX file.
 */
@Component({
  selector: 'app-spreadsheet-budget-block',
  imports: [LucideDownload, CyrButtonComponent, CyrSpreadsheetComponent, CyrStatCardComponent, CyrToastComponent],
  host: { class: 'flex h-[48rem] flex-col gap-4 overflow-y-auto bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold">Budget</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Spending by category for January to June. Edit a budget or a month and every total follows.
        </p>
      </div>
      <cyr-button variant="outline" (pressed)="download()"><svg lucideDownload size="16" /> Download XLSX</cyr-button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <cyr-stat-card label="Budget to date" [value]="usd(summary().budget)" />
      <cyr-stat-card label="Spent" [value]="usd(summary().spent)" />
      <cyr-stat-card label="Left" [value]="usd(summary().left)" />
      <cyr-stat-card label="Over budget" [value]="summary().over.length + (summary().over.length === 1 ? ' category' : ' categories')" />
    </div>

    @if (summary().over.length) {
      <p class="-mt-1 text-sm text-muted-foreground">
        Over budget: <span class="font-medium text-foreground">{{ summary().over.join(', ') }}</span>
      </p>
    }

    <cyr-spreadsheet
      #sheet
      class="min-h-[22rem] flex-1"
      height="100%"
      ariaLabel="Operating budget"
      fileName="operating-budget"
      [showSheetTabs]="false"
      [data]="data"
      (dataChange)="read($event)"
    />
    <cyr-toast [key]="key" />
  `,
})
export class SpreadsheetBudgetBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly sheet = viewChild.required<CyrSpreadsheetComponent>('sheet');
  protected readonly key = KEY;
  protected readonly data = budget();
  private readonly current = signal<CyrSpreadsheetData>(this.data);

  protected readonly summary = computed<Summary>(() => {
    const cells = this.current().sheets[0].cells;
    const number = (address: string) => {
      const value = cells[address]?.value;
      return typeof value === 'number' ? value : 0;
    };
    const total = FIRST + CATEGORIES.length;
    const over: string[] = [];
    for (let row = FIRST; row < total; row++) {
      if (number(`I${row}`) > number(`J${row}`)) over.push(String(cells[`A${row}`]?.value ?? ''));
    }
    return { budget: number(`J${total}`), spent: number(`I${total}`), left: number(`K${total}`), over };
  });

  constructor() {
    // The seed data has no computed values yet; the sheet fills them in when it loads.
    afterNextRender(() => this.current.set(this.sheet().getData()));
  }

  protected usd(value: number): string {
    return usd.format(value);
  }

  protected read(data: CyrSpreadsheetData): void {
    this.current.set(data);
  }

  protected download(): void {
    this.sheet().exportXlsx();
    this.toasts.show({ key: KEY, title: 'Download started', description: 'operating-budget.xlsx, with its formulas and formats.', severity: 'success', life: 4000 });
  }
}
