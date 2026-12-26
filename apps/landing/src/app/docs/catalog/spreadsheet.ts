import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'spreadsheet',
  name: 'Spreadsheet',
  category: 'data',
  descriptionKey: 'components.spreadsheet.description',
  importStatement: `import { CyrSpreadsheetComponent, type CyrSpreadsheetData } from '@cyrvane/ui';`,
  selector: 'cyr-spreadsheet',
  usageHtml: `<cyr-spreadsheet ariaLabel="Budget" [data]="data" (dataChange)="save($event)" />`,
  api: [
    { name: 'data', type: `CyrSpreadsheetData | null`, defaultValue: `null`, descriptionKey: 'components.spreadsheet.api.data' },
    { name: 'readonly', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.spreadsheet.api.readonly' },
    { name: 'showToolbar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.spreadsheet.api.showToolbar' },
    { name: 'showFormulaBar', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.spreadsheet.api.showFormulaBar' },
    { name: 'showSheetTabs', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.spreadsheet.api.showSheetTabs' },
    { name: 'height', type: `string`, defaultValue: `'32rem'`, descriptionKey: 'components.spreadsheet.api.height' },
    { name: 'currency', type: `string`, defaultValue: `'USD'`, descriptionKey: 'components.spreadsheet.api.currency' },
    { name: 'fileName', type: `string`, defaultValue: `'spreadsheet'`, descriptionKey: 'components.spreadsheet.api.fileName' },
    { name: 'defaultColumnWidth', type: `number`, defaultValue: `100`, descriptionKey: 'components.spreadsheet.api.defaultColumnWidth' },
    { name: 'defaultRowHeight', type: `number`, defaultValue: `28`, descriptionKey: 'components.spreadsheet.api.defaultRowHeight' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.spreadsheet.api.ariaLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.spreadsheet.api.class' },
  ],
  emitters: [
    { name: 'cellsChange', parameters: 'CyrSpreadsheetCellsChangeEvent', descriptionKey: 'components.spreadsheet.emitters.cellsChange' },
    { name: 'dataChange', parameters: 'CyrSpreadsheetData', descriptionKey: 'components.spreadsheet.emitters.dataChange' },
    { name: 'selectionChange', parameters: 'CyrSpreadsheetSelection', descriptionKey: 'components.spreadsheet.emitters.selectionChange' },
  ],
  methods: [
    { name: 'getData', parameters: '', descriptionKey: 'components.spreadsheet.methods.getData' },
    { name: 'setCell', parameters: 'address: string, value: CyrSpreadsheetValue, sheetId?: string', descriptionKey: 'components.spreadsheet.methods.setCell' },
    { name: 'select', parameters: 'ref: string', descriptionKey: 'components.spreadsheet.methods.select' },
    { name: 'focus', parameters: '', descriptionKey: 'components.spreadsheet.methods.focus' },
    { name: 'undo', parameters: '', descriptionKey: 'components.spreadsheet.methods.undo' },
    { name: 'redo', parameters: '', descriptionKey: 'components.spreadsheet.methods.redo' },
    { name: 'toCsv', parameters: 'options?: { escapeFormulas?: boolean }', descriptionKey: 'components.spreadsheet.methods.toCsv' },
    { name: 'exportCsv', parameters: 'options?: { escapeFormulas?: boolean }', descriptionKey: 'components.spreadsheet.methods.exportCsv' },
    { name: 'exportXlsx', parameters: '', descriptionKey: 'components.spreadsheet.methods.exportXlsx' },
    { name: 'importCsv', parameters: 'text: string', descriptionKey: 'components.spreadsheet.methods.importCsv' },
    { name: 'importXlsx', parameters: 'file: ArrayBuffer | Blob', descriptionKey: 'components.spreadsheet.methods.importXlsx' },
  ],
  interfaces: [
    {
      name: 'CyrSpreadsheetSheet',
      descriptionKey: 'components.spreadsheet.interfaces.sheet.description',
      props: [
        { name: 'id', type: `string`, descriptionKey: 'components.spreadsheet.interfaces.sheet.id' },
        { name: 'name', type: `string`, descriptionKey: 'components.spreadsheet.interfaces.sheet.name' },
        { name: 'cells', type: `Record<string, CyrSpreadsheetCell>`, descriptionKey: 'components.spreadsheet.interfaces.sheet.cells' },
        { name: 'rowCount', type: `number | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.rowCount' },
        { name: 'columnCount', type: `number | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.columnCount' },
        { name: 'columnWidths', type: `Record<string, number> | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.columnWidths' },
        { name: 'rowHeights', type: `Record<number, number> | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.rowHeights' },
        { name: 'frozenRows', type: `number | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.frozenRows' },
        { name: 'frozenColumns', type: `number | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.frozenColumns' },
        { name: 'merges', type: `string[] | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.merges' },
        { name: 'conditionalFormats', type: `CyrSpreadsheetConditionalFormat[] | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.conditionalFormats' },
        { name: 'filterRange', type: `string | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.filterRange' },
        { name: 'filters', type: `Record<string, string[]> | undefined`, descriptionKey: 'components.spreadsheet.interfaces.sheet.filters' },
      ],
    },
    {
      name: 'CyrSpreadsheetCell',
      descriptionKey: 'components.spreadsheet.interfaces.cell.description',
      props: [
        { name: 'value', type: `string | number | boolean | null`, descriptionKey: 'components.spreadsheet.interfaces.cell.value' },
        { name: 'formula', type: `string | undefined`, descriptionKey: 'components.spreadsheet.interfaces.cell.formula' },
        { name: 'style', type: `CyrSpreadsheetCellStyle | undefined`, descriptionKey: 'components.spreadsheet.interfaces.cell.style' },
        { name: 'readonly', type: `boolean | undefined`, descriptionKey: 'components.spreadsheet.interfaces.cell.readonly' },
        { name: 'validation', type: `CyrSpreadsheetValidation | undefined`, descriptionKey: 'components.spreadsheet.interfaces.cell.validation' },
        { name: 'imported', type: `{ array?: readonly [number, number]; reads?: readonly string[] } | undefined`, descriptionKey: 'components.spreadsheet.interfaces.cell.imported' },
      ],
    },
    {
      name: 'CyrSpreadsheetCellStyle',
      descriptionKey: 'components.spreadsheet.interfaces.style.description',
      props: [
        { name: 'bold, italic, underline, strike', type: `boolean | undefined`, descriptionKey: 'components.spreadsheet.interfaces.style.text' },
        { name: 'align', type: `'left' | 'center' | 'right' | undefined`, descriptionKey: 'components.spreadsheet.interfaces.style.align' },
        { name: 'color, background', type: `string | undefined`, descriptionKey: 'components.spreadsheet.interfaces.style.colors' },
        { name: 'format', type: `'general' | 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'text'`, descriptionKey: 'components.spreadsheet.interfaces.style.format' },
        { name: 'decimals', type: `number | undefined`, descriptionKey: 'components.spreadsheet.interfaces.style.decimals' },
        { name: 'wrap', type: `boolean | undefined`, descriptionKey: 'components.spreadsheet.interfaces.style.wrap' },
        { name: 'borders', type: `{ top?: boolean; right?: boolean; bottom?: boolean; left?: boolean }`, descriptionKey: 'components.spreadsheet.interfaces.style.borders' },
      ],
    },
    {
      name: 'Formula functions',
      descriptionKey: 'components.spreadsheet.interfaces.functions.description',
      props: [
        { name: 'Math', type: `SUM, AVERAGE, MIN, MAX, MEDIAN, COUNT, COUNTA, COUNTBLANK, SUMPRODUCT, ROUND, ROUNDUP, ROUNDDOWN, INT, ABS, SIGN, SQRT, POWER, MOD, PI`, descriptionKey: 'components.spreadsheet.interfaces.functions.math' },
        { name: 'Logic', type: `IF, IFERROR, IFNA, AND, OR, NOT, TRUE, FALSE, ISBLANK, ISNUMBER, ISTEXT, ISERROR`, descriptionKey: 'components.spreadsheet.interfaces.functions.logic' },
        { name: 'Conditional', type: `SUMIF, SUMIFS, COUNTIF, COUNTIFS, AVERAGEIF`, descriptionKey: 'components.spreadsheet.interfaces.functions.conditional' },
        { name: 'Lookup', type: `VLOOKUP, XLOOKUP, INDEX, MATCH`, descriptionKey: 'components.spreadsheet.interfaces.functions.lookup' },
        { name: 'Text', type: `CONCAT, CONCATENATE, TEXTJOIN, LEFT, RIGHT, MID, LEN, UPPER, LOWER, PROPER, TRIM, SUBSTITUTE, VALUE`, descriptionKey: 'components.spreadsheet.interfaces.functions.text' },
        { name: 'Date', type: `TODAY, NOW, DATE, YEAR, MONTH, DAY, WEEKDAY, EOMONTH, EDATE, DAYS`, descriptionKey: 'components.spreadsheet.interfaces.functions.date' },
      ],
    },
  ],
  examples: [
    {
      id: 'preview',
      titleKey: 'components.spreadsheet.examples.preview.title',
      descriptionKey: 'components.spreadsheet.examples.preview.description',
      usageHtml: `<cyr-spreadsheet ariaLabel="Marketing budget" height="30rem" fileName="marketing-budget" [data]="budget" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSpreadsheetComponent, type CyrSpreadsheetCell, type CyrSpreadsheetCellsChangeEvent, type CyrSpreadsheetData } from '@cyrvane/ui';

@Component({
  selector: 'app-spreadsheet-budget-example',
  imports: [CyrSpreadsheetComponent],
  templateUrl: './spreadsheet-budget-example.html',
})
export class SpreadsheetBudgetExample {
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
      [\`A\${row}\`]: { value: name },
      [\`B\${row}\`]: { value: quarters[0], style: this.money },
      [\`C\${row}\`]: { value: quarters[1], style: this.money },
      [\`D\${row}\`]: { value: quarters[2], style: this.money },
      [\`E\${row}\`]: { value: quarters[3], style: this.money },
      [\`F\${row}\`]: { formula: \`=SUM(B\${row}:E\${row})\`, style: this.money },
      [\`G\${row}\`]: { formula: \`=F\${row}/$F$8\`, style: { format: 'percent', decimals: 1 } },
    };
  }
}
`,
      keyboard: [],
    },
    {
      id: 'large',
      titleKey: 'components.spreadsheet.examples.large.title',
      descriptionKey: 'components.spreadsheet.examples.large.description',
      usageHtml: `<cyr-spreadsheet ariaLabel="Orders" height="30rem" [data]="orders" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSpreadsheetComponent, type CyrSpreadsheetCell, type CyrSpreadsheetCellsChangeEvent, type CyrSpreadsheetData } from '@cyrvane/ui';

@Component({
  selector: 'app-spreadsheet-large-example',
  imports: [CyrSpreadsheetComponent],
  templateUrl: './spreadsheet-large-example.html',
})
export class SpreadsheetLargeExample {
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
      cells[\`A\${row}\`] = { value: \`#\${10000 + i}\` };
      cells[\`B\${row}\`] = { value: products[product] };
      cells[\`C\${row}\`] = { value: prices[product], style: { format: 'currency' } };
      cells[\`D\${row}\`] = { value: 1 + ((i * 13) % 9) };
      cells[\`E\${row}\`] = { formula: \`=C\${row}*D\${row}\`, style: { format: 'currency' } };
    }
    return { sheets: [{ id: 'orders', name: 'Orders', rowCount: 100000, columnCount: 200, frozenRows: 1, filterRange: \`A1:E\${count + 1}\`, cells }] };
  }
}
`,
      keyboard: [],
    },
    {
      id: 'validation',
      titleKey: 'components.spreadsheet.examples.validation.title',
      descriptionKey: 'components.spreadsheet.examples.validation.description',
      usageHtml: `<cyr-spreadsheet
  ariaLabel="Sprint tasks"
  height="24rem"
  [showToolbar]="false"
  [data]="tasks"
  (cellsChange)="log($event)"
/>
<p class="mt-3 text-sm text-muted-foreground" aria-live="polite">Last change: {{ lastChange() || 'none yet' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSpreadsheetComponent, type CyrSpreadsheetCell, type CyrSpreadsheetCellsChangeEvent, type CyrSpreadsheetData } from '@cyrvane/ui';

@Component({
  selector: 'app-spreadsheet-validation-example',
  imports: [CyrSpreadsheetComponent],
  templateUrl: './spreadsheet-validation-example.html',
})
export class SpreadsheetValidationExample {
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
    this.lastChange.set(change ? \`\${change.address} is now \${value}\` : '');
  }

  private task(row: number, id: string, name: string, status: string, hours: number): Record<string, CyrSpreadsheetCell> {
    return {
      [\`A\${row}\`]: { value: id, readonly: true, style: { color: 'var(--color-muted-foreground)' } },
      [\`B\${row}\`]: { value: name },
      [\`C\${row}\`]: { value: status, validation: this.status },
      [\`D\${row}\`]: { value: hours, validation: this.hours },
    };
  }
}
`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.spreadsheet.examples.readonly.title',
      descriptionKey: 'components.spreadsheet.examples.readonly.description',
      usageHtml: `<cyr-spreadsheet ariaLabel="Exchange rates" height="18rem" readonly [showSheetTabs]="false" [data]="rates" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrSpreadsheetComponent, type CyrSpreadsheetCell, type CyrSpreadsheetCellsChangeEvent, type CyrSpreadsheetData } from '@cyrvane/ui';

@Component({
  selector: 'app-spreadsheet-readonly-example',
  imports: [CyrSpreadsheetComponent],
  templateUrl: './spreadsheet-readonly-example.html',
})
export class SpreadsheetReadonlyExample {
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
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.spreadsheet.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowRight', descriptionKey: 'components.spreadsheet.accessibility.arrows' },
      { key: 'Shift+ArrowRight', descriptionKey: 'components.spreadsheet.accessibility.shiftArrows' },
      { key: 'Ctrl+ArrowRight', descriptionKey: 'components.spreadsheet.accessibility.ctrlArrows' },
      { key: 'Tab', descriptionKey: 'components.spreadsheet.accessibility.tab' },
      { key: 'Enter', descriptionKey: 'components.spreadsheet.accessibility.enter' },
      { key: 'F2', descriptionKey: 'components.spreadsheet.accessibility.f2' },
      { key: 'Escape', descriptionKey: 'components.spreadsheet.accessibility.escape' },
      { key: 'Delete', descriptionKey: 'components.spreadsheet.accessibility.delete' },
      { key: 'Ctrl+Enter', descriptionKey: 'components.spreadsheet.accessibility.ctrlEnter' },
      { key: 'Alt+Enter', descriptionKey: 'components.spreadsheet.accessibility.altEnter' },
      { key: 'Alt+ArrowDown', descriptionKey: 'components.spreadsheet.accessibility.altDown' },
      { key: 'Ctrl+C', descriptionKey: 'components.spreadsheet.accessibility.copy' },
      { key: 'Ctrl+V', descriptionKey: 'components.spreadsheet.accessibility.paste' },
      { key: 'Ctrl+Z', descriptionKey: 'components.spreadsheet.accessibility.undo' },
      { key: 'Ctrl+Y', descriptionKey: 'components.spreadsheet.accessibility.redo' },
      { key: 'Ctrl+B', descriptionKey: 'components.spreadsheet.accessibility.bold' },
      { key: 'Ctrl+D', descriptionKey: 'components.spreadsheet.accessibility.fillDown' },
      { key: 'Ctrl+A', descriptionKey: 'components.spreadsheet.accessibility.selectAll' },
      { key: 'Ctrl+Space', descriptionKey: 'components.spreadsheet.accessibility.selectColumn' },
      { key: 'Shift+Space', descriptionKey: 'components.spreadsheet.accessibility.selectRow' },
      { key: 'Home', descriptionKey: 'components.spreadsheet.accessibility.home' },
      { key: 'PageDown', descriptionKey: 'components.spreadsheet.accessibility.pageDown' },
      { key: 'Shift+F10', descriptionKey: 'components.spreadsheet.accessibility.menu' },
    ],
    buttonKeyboard: [],
  },
};
