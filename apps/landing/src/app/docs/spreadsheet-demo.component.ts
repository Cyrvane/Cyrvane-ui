// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrSpreadsheetComponent,
  type CyrSpreadsheetCell,
  type CyrSpreadsheetCellsChangeEvent,
  type CyrSpreadsheetData,
} from '@cyrvane/ui/spreadsheet/public-api';

@Component({
  selector: 'app-spreadsheet-budget-demo',
  imports: [CyrSpreadsheetComponent],
  template: `
    <cyr-spreadsheet ariaLabel="Marketing budget" height="30rem" fileName="marketing-budget" [data]="budget" />
  `,
})
export class SpreadsheetBudgetDemo {
  private readonly money = { format: 'currency', decimals: 0 } as const;
  private readonly head = { bold: true, background: 'var(--color-muted)', borders: { bottom: true } } as const;

  readonly budget: CyrSpreadsheetData = {
    sheets: [
      {
        id: 'budget',
        name: 'Budget',
        frozenRows: 1,
        frozenColumns: 1,
        columnWidths: { A: 180, F: 120, G: 110 },
        cells: {
          A1: { value: 'Channel', style: this.head },
          B1: { value: 'Q1', style: { ...this.head, align: 'right' } },
          C1: { value: 'Q2', style: { ...this.head, align: 'right' } },
          D1: { value: 'Q3', style: { ...this.head, align: 'right' } },
          E1: { value: 'Q4', style: { ...this.head, align: 'right' } },
          F1: { value: 'Year', style: { ...this.head, align: 'right' } },
          G1: { value: 'Share', style: { ...this.head, align: 'right' } },
          ...this.channel(2, 'Search ads', [12000, 13500, 12800, 16000]),
          ...this.channel(3, 'Social media', [8000, 9200, 9900, 11500]),
          ...this.channel(4, 'Newsletters', [2500, 2500, 3100, 3600]),
          ...this.channel(5, 'Events', [0, 15000, 4000, 22000]),
          ...this.channel(6, 'Content', [6000, 6400, 6400, 7200]),
          ...this.channel(7, 'Partners', [3000, 3500, 5200, 6100]),
          A8: { value: 'Total', style: { bold: true, borders: { top: true } } },
          B8: { formula: '=SUM(B2:B7)', style: { ...this.money, bold: true, borders: { top: true } } },
          C8: { formula: '=SUM(C2:C7)', style: { ...this.money, bold: true, borders: { top: true } } },
          D8: { formula: '=SUM(D2:D7)', style: { ...this.money, bold: true, borders: { top: true } } },
          E8: { formula: '=SUM(E2:E7)', style: { ...this.money, bold: true, borders: { top: true } } },
          F8: { formula: '=SUM(F2:F7)', style: { ...this.money, bold: true, borders: { top: true } } },
          G8: { formula: '=SUM(G2:G7)', style: { format: 'percent', decimals: 1, bold: true, borders: { top: true } } },
          A10: { value: 'Next year, with growth', style: { italic: true } },
          F10: { formula: '=F8*(1+Assumptions!B2)', style: { ...this.money, italic: true } },
        },
        conditionalFormats: [{ range: 'F2:F7', rule: { type: 'colorScale', minColor: 'transparent', maxColor: 'rgb(34 197 94 / 0.35)' } }],
      },
      {
        id: 'assumptions',
        name: 'Assumptions',
        columnWidths: { A: 180 },
        cells: {
          A1: { value: 'Assumption', style: this.head },
          B1: { value: 'Value', style: { ...this.head, align: 'right' } },
          A2: { value: 'Yearly growth' },
          B2: { value: 0.08, style: { format: 'percent' } },
        },
      },
    ],
  };

  private channel(row: number, name: string, quarters: number[]): Record<string, CyrSpreadsheetCell> {
    return {
      [`A${row}`]: { value: name },
      [`B${row}`]: { value: quarters[0], style: this.money },
      [`C${row}`]: { value: quarters[1], style: this.money },
      [`D${row}`]: { value: quarters[2], style: this.money },
      [`E${row}`]: { value: quarters[3], style: this.money },
      [`F${row}`]: { formula: `=SUM(B${row}:E${row})`, style: this.money },
      [`G${row}`]: { formula: `=F${row}/$F$8`, style: { format: 'percent', decimals: 1 } },
    };
  }
}

@Component({
  selector: 'app-spreadsheet-large-demo',
  imports: [CyrSpreadsheetComponent],
  template: `
    <cyr-spreadsheet ariaLabel="Orders" height="30rem" [data]="orders" />
  `,
})
export class SpreadsheetLargeDemo {
  readonly orders: CyrSpreadsheetData = this.build(20000);

  private build(count: number): CyrSpreadsheetData {
    const products = ['Desk lamp', 'Notebook', 'Backpack', 'Water bottle', 'Headphones', 'Mouse pad'];
    const prices = [39, 6, 59, 18, 89, 12];
    const bold = { bold: true, background: 'var(--color-muted)' };
    const cells: Record<string, CyrSpreadsheetCell> = {
      A1: { value: 'Order', style: bold },
      B1: { value: 'Product', style: bold },
      C1: { value: 'Price', style: { ...bold, align: 'right' } },
      D1: { value: 'Quantity', style: { ...bold, align: 'right' } },
      E1: { value: 'Total', style: { ...bold, align: 'right' } },
    };
    for (let i = 0; i < count; i++) {
      const row = i + 2;
      const product = (i * 7) % products.length;
      cells[`A${row}`] = { value: `#${10000 + i}` };
      cells[`B${row}`] = { value: products[product] };
      cells[`C${row}`] = { value: prices[product], style: { format: 'currency' } };
      cells[`D${row}`] = { value: 1 + ((i * 13) % 9) };
      cells[`E${row}`] = { formula: `=C${row}*D${row}`, style: { format: 'currency' } };
    }
    return { sheets: [{ id: 'orders', name: 'Orders', rowCount: 100000, columnCount: 200, frozenRows: 1, filterRange: `A1:E${count + 1}`, cells }] };
  }
}

@Component({
  selector: 'app-spreadsheet-validation-demo',
  imports: [CyrSpreadsheetComponent],
  template: `
    <cyr-spreadsheet
      ariaLabel="Sprint tasks"
      height="24rem"
      [showToolbar]="false"
      [data]="tasks"
      (cellsChange)="log($event)"
    />
    <p class="mt-3 text-sm text-muted-foreground" aria-live="polite">Last change: {{ lastChange() || 'none yet' }}</p>
  `,
})
export class SpreadsheetValidationDemo {
  readonly lastChange = signal('');
  private readonly status = { type: 'list', options: ['To do', 'In progress', 'Done'] } as const;
  private readonly hours = { type: 'number', min: 0, max: 40 } as const;
  private readonly head = { bold: true, background: 'var(--color-muted)' } as const;

  readonly tasks: CyrSpreadsheetData = {
    sheets: [
      {
        id: 'tasks',
        name: 'Sprint 14',
        frozenRows: 1,
        columnWidths: { A: 70, B: 240, C: 120, D: 90 },
        cells: {
          A1: { value: 'ID', style: this.head, readonly: true },
          B1: { value: 'Task', style: this.head, readonly: true },
          C1: { value: 'Status', style: this.head, readonly: true },
          D1: { value: 'Hours', style: { ...this.head, align: 'right' }, readonly: true },
          ...this.task(2, 'T-101', 'Sign-in with a magic link', 'Done', 6),
          ...this.task(3, 'T-102', 'Export the report as a file', 'In progress', 9),
          ...this.task(4, 'T-103', 'Empty state for the inbox', 'To do', 3),
          ...this.task(5, 'T-104', 'Keyboard shortcuts help', 'To do', 4),
          ...this.task(6, 'T-105', 'Fix the date picker on phones', 'In progress', 5),
          A8: { value: 'Total', style: { bold: true }, readonly: true },
          D8: { formula: '=SUM(D2:D6)', style: { bold: true }, readonly: true },
          C8: { formula: '=COUNTIF(C2:C6,"Done")&" of "&COUNTA(C2:C6)&" done"', readonly: true },
        },
      },
    ],
  };

  log(event: CyrSpreadsheetCellsChangeEvent): void {
    const change = event.changes[0];
    const value = change?.after?.value ?? '(empty)';
    this.lastChange.set(change ? `${change.address} is now ${value}` : '');
  }

  private task(row: number, id: string, name: string, status: string, hours: number): Record<string, CyrSpreadsheetCell> {
    return {
      [`A${row}`]: { value: id, readonly: true, style: { color: 'var(--color-muted-foreground)' } },
      [`B${row}`]: { value: name },
      [`C${row}`]: { value: status, validation: this.status },
      [`D${row}`]: { value: hours, validation: this.hours },
    };
  }
}

@Component({
  selector: 'app-spreadsheet-readonly-demo',
  imports: [CyrSpreadsheetComponent],
  template: `
    <cyr-spreadsheet ariaLabel="Exchange rates" height="18rem" readonly [showSheetTabs]="false" [data]="rates" />
  `,
})
export class SpreadsheetReadonlyDemo {
  private readonly head = { bold: true, background: 'var(--color-muted)' } as const;

  readonly rates: CyrSpreadsheetData = {
    sheets: [
      {
        id: 'rates',
        name: 'Rates',
        columnWidths: { A: 140 },
        cells: {
          A1: { value: 'Currency', style: this.head },
          B1: { value: 'Rate', style: { ...this.head, align: 'right' } },
          C1: { value: 'Change', style: { ...this.head, align: 'right' } },
          A2: { value: 'Euro' },
          B2: { value: 0.9213, style: { format: 'number', decimals: 4 } },
          C2: { value: 0.0042, style: { format: 'percent', decimals: 2 } },
          A3: { value: 'Pound' },
          B3: { value: 0.7861, style: { format: 'number', decimals: 4 } },
          C3: { value: -0.0018, style: { format: 'percent', decimals: 2 } },
          A4: { value: 'Yen' },
          B4: { value: 151.32, style: { format: 'number', decimals: 2 } },
          C4: { value: 0.0107, style: { format: 'percent', decimals: 2 } },
        },
        conditionalFormats: [
          { range: 'C2:C4', rule: { type: 'less', value: 0, style: { color: 'var(--color-destructive)' } } },
        ],
      },
    ],
  };
}

@Component({
  selector: 'app-spreadsheet-demo',
  imports: [SpreadsheetBudgetDemo, SpreadsheetLargeDemo, SpreadsheetValidationDemo, SpreadsheetReadonlyDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('large') {
        <app-spreadsheet-large-demo />
      }
      @case ('validation') {
        <app-spreadsheet-validation-demo />
      }
      @case ('readonly') {
        <app-spreadsheet-readonly-demo />
      }
      @default {
        <app-spreadsheet-budget-demo />
      }
    }
  `,
})
export class SpreadsheetDemoComponent {
  readonly example = input('preview');
}
