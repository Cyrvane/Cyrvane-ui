import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CYR_SPREADSHEET_FUNCTIONS,
  CYR_TEXTS_EN,
  CyrSpreadsheetComponent,
  provideCyrvaneUi,
  type CyrSpreadsheetData,
} from '@cyrvane/ui';
import { CyrWorkbook, type WbFormat, type WbSheet } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { closeParentheses, shiftFormula } from '@cyrvane/ui/spreadsheet/spreadsheet-formula';
import { workbookToXlsx } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx';
import { xlsxToData } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx-import';

const FORMAT: WbFormat = { locale: 'en-US', currency: 'USD' };

function book(data: CyrSpreadsheetData | null = null): { wb: CyrWorkbook; sheet: WbSheet } {
  const wb = new CyrWorkbook(data, () => new Date(2026, 0, 15));
  return { wb, sheet: wb.sheets[0] };
}

/** Types into cells by address, as a user would: `{ A1: '10', B1: '=A1*2' }`. */
function type(wb: CyrWorkbook, sheet: WbSheet, entries: Record<string, string>): void {
  for (const [address, text] of Object.entries(entries)) {
    const col = address.charCodeAt(0) - 65;
    const row = Number(address.slice(1)) - 1;
    wb.setFromInput(sheet, row, col, text, FORMAT);
  }
}

function value(wb: CyrWorkbook, sheet: WbSheet, address: string): unknown {
  const v = wb.value(sheet, Number(address.slice(1)) - 1, address.charCodeAt(0) - 65);
  return v && typeof v === 'object' && 'code' in v ? (v as { code: string }).code : v;
}

describe('spreadsheet engine', () => {
  it('evaluates arithmetic, functions and text', () => {
    const { wb, sheet } = book();
    type(wb, sheet, {
      A1: '10',
      A2: '20',
      A3: '30',
      B1: '=SUM(A1:A3)',
      B2: '=AVERAGE(A1:A3)*2+1',
      B3: '=IF(B1>50,"high","low")',
      B4: '=CONCAT("Total ",B1)',
      B5: '=ROUND(10/3,2)',
      B6: '=COUNTIF(A1:A3,">15")',
      B7: '=SUMIF(A1:A3,"<25")',
      B8: '=2^3&"!"',
    });
    expect(value(wb, sheet, 'B1')).toBe(60);
    expect(value(wb, sheet, 'B2')).toBe(41);
    expect(value(wb, sheet, 'B3')).toBe('high');
    expect(value(wb, sheet, 'B4')).toBe('Total 60');
    expect(value(wb, sheet, 'B5')).toBe(3.33);
    expect(value(wb, sheet, 'B6')).toBe(2);
    expect(value(wb, sheet, 'B7')).toBe(30);
    expect(value(wb, sheet, 'B8')).toBe('8!');
  });

  it('looks values up', () => {
    const { wb, sheet } = book();
    type(wb, sheet, {
      A1: 'North',
      B1: '100',
      A2: 'South',
      B2: '200',
      C1: '=VLOOKUP("South",A1:B2,2,FALSE)',
      C2: '=XLOOKUP("North",A1:A2,B1:B2)',
      C3: '=INDEX(B1:B2,MATCH("South",A1:A2,0))',
      C4: '=VLOOKUP("East",A1:B2,2,FALSE)',
      C5: '=IFNA(C4,"none")',
    });
    expect(value(wb, sheet, 'C1')).toBe(200);
    expect(value(wb, sheet, 'C2')).toBe(100);
    expect(value(wb, sheet, 'C3')).toBe(200);
    expect(value(wb, sheet, 'C4')).toBe('#N/A');
    expect(value(wb, sheet, 'C5')).toBe('none');
  });

  it('shows errors and detects circular references', () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: '=1/0', A2: '=NOPE(1)', A3: '="a"*2', B1: '=B2+1', B2: '=B1+1', C1: '=B1' });
    expect(value(wb, sheet, 'A1')).toBe('#DIV/0!');
    expect(value(wb, sheet, 'A2')).toBe('#NAME?');
    expect(value(wb, sheet, 'A3')).toBe('#VALUE!');
    expect(value(wb, sheet, 'B1')).toBe('#CIRC!');
    expect(value(wb, sheet, 'B2')).toBe('#CIRC!');
    expect(value(wb, sheet, 'C1')).toBe('#CIRC!');
  });

  it('recalculates the cells that depend on a change, across sheets', () => {
    const { wb, sheet } = book();
    wb.transaction(() => wb.addSheet('Rates'));
    const second = wb.sheets[1];
    type(wb, second, { A1: '0.1' });
    type(wb, sheet, { A1: '100', B1: '=A1*(1+Rates!A1)', C1: '=B1*2' });
    expect(value(wb, sheet, 'C1')).toBeCloseTo(220);
    type(wb, second, { A1: '0.5' });
    expect(value(wb, sheet, 'C1')).toBe(300);
    wb.transaction(() => wb.renameSheet(second, 'Tax rates'));
    expect(wb.cell(sheet, 0, 1)?.formula).toBe("=A1*(1+'Tax rates'!A1)");
    expect(value(wb, sheet, 'C1')).toBe(300);
  });

  it('shifts relative references and keeps absolute ones', () => {
    expect(shiftFormula('=A1+$B$1+B$2+$C3', 2, 1)).toBe('=B3+$B$1+C$2+$C5');
    expect(shiftFormula('=SUM(A1:A3)', -1, 0)).toBe('=SUM(#REF!)');
    expect(closeParentheses('=SUM(A1:A3')).toBe('=SUM(A1:A3)');
  });

  it('adjusts references when rows and columns are inserted or deleted', () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: '1', A2: '2', A3: '3', B1: '=SUM(A1:A3)', B2: '=A3' });
    wb.transaction(() => wb.shift(sheet, 'row', 1, 1));
    expect(wb.cell(sheet, 0, 1)?.formula).toBe('=SUM(A1:A4)');
    expect(wb.cell(sheet, 2, 1)?.formula).toBe('=A4');
    wb.transaction(() => wb.shift(sheet, 'row', 3, -1));
    expect(wb.cell(sheet, 2, 1)?.formula).toBe('=#REF!');
    expect(value(wb, sheet, 'B1')).toBe(3);
  });

  it('fills series and copies formulas with the fill handle', () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: '1', A2: '2', B1: '=A1*10', C1: 'Monday' });
    wb.transaction(() => wb.fill(sheet, { top: 0, left: 0, bottom: 1, right: 0 }, { top: 0, left: 0, bottom: 4, right: 0 }, FORMAT));
    wb.transaction(() => wb.fill(sheet, { top: 0, left: 1, bottom: 0, right: 1 }, { top: 0, left: 1, bottom: 4, right: 1 }, FORMAT));
    wb.transaction(() => wb.fill(sheet, { top: 0, left: 2, bottom: 0, right: 2 }, { top: 0, left: 2, bottom: 2, right: 2 }, FORMAT));
    expect(value(wb, sheet, 'A5')).toBe(5);
    expect(wb.cell(sheet, 4, 1)?.formula).toBe('=A5*10');
    expect(value(wb, sheet, 'B5')).toBe(50);
    expect(value(wb, sheet, 'C3')).toBe('Wednesday');
  });

  it('pastes tab-separated text and copies it back out', () => {
    const { wb, sheet } = book();
    wb.transaction(() => wb.pasteText(sheet, { row: 0, col: 0 }, 'Item\tPrice\r\nPen\t1.5\r\nBook\t12\r\n', FORMAT));
    type(wb, sheet, { C2: '=B2*2' });
    expect(value(wb, sheet, 'B3')).toBe(12);
    expect(value(wb, sheet, 'C2')).toBe(3);
    const text = wb.toDelimited(sheet, { top: 0, left: 0, bottom: 2, right: 1 }, '\t', FORMAT);
    expect(text.split(/\r?\n/)[1]).toBe('Pen\t1.5');
  });

  it('undoes and redoes every change', () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: '1' });
    type(wb, sheet, { A1: '2' });
    wb.transaction(() => wb.styleRange(sheet, { top: 0, left: 0, bottom: 0, right: 0 }, { bold: true }));
    expect(wb.cell(sheet, 0, 0)?.style?.bold).toBe(true);
    wb.undo();
    expect(wb.cell(sheet, 0, 0)?.style?.bold).toBeFalsy();
    wb.undo();
    expect(value(wb, sheet, 'A1')).toBe(1);
    wb.redo();
    expect(value(wb, sheet, 'A1')).toBe(2);
  });

  it('rejects entries that fail validation or hit a read-only cell', () => {
    const { wb, sheet } = book({
      sheets: [
        {
          id: 's1',
          name: 'Sheet1',
          cells: {
            A1: { value: null, validation: { type: 'list', options: ['Open', 'Done'] } },
            B1: { value: null, validation: { type: 'number', min: 0, max: 24 } },
            C1: { value: 'Fixed', readonly: true },
          },
        },
      ],
    });
    expect(wb.setFromInput(sheet, 0, 0, 'Maybe', FORMAT)?.kind).toBe('list');
    expect(wb.setFromInput(sheet, 0, 0, 'Done', FORMAT)).toBeNull();
    expect(wb.setFromInput(sheet, 0, 1, '30', FORMAT)?.kind).toBe('range');
    expect(wb.setFromInput(sheet, 0, 2, 'x', FORMAT)?.kind).toBe('readonly');
  });

  it('sorts a range under its header', () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: 'Name', A2: 'Carla', A3: 'Ana', A4: 'Bruno' });
    wb.transaction(() => wb.sort(sheet, { top: 0, left: 0, bottom: 3, right: 0 }, 0, true, true));
    expect([value(wb, sheet, 'A1'), value(wb, sheet, 'A2'), value(wb, sheet, 'A3'), value(wb, sheet, 'A4')]).toEqual([
      'Name',
      'Ana',
      'Bruno',
      'Carla',
    ]);
  });

  it('keeps values, formulas, styles and layout through an XLSX round trip', async () => {
    const { wb, sheet } = book();
    type(wb, sheet, { A1: 'Item', B1: 'Price', A2: 'Pen', B2: '1.5', B3: '=B2*2' });
    wb.transaction(() => {
      wb.styleRange(sheet, { top: 0, left: 0, bottom: 0, right: 1 }, { bold: true, background: '#fde68a' });
      wb.resize(sheet, 'col', 0, 180);
      wb.merge(sheet, { top: 4, left: 0, bottom: 4, right: 1 });
      wb.freeze(sheet, 1, 0);
    });
    const bytes = workbookToXlsx(wb);
    const data = await xlsxToData(bytes.slice().buffer);
    const read = data.sheets[0];
    expect(read.cells['A2'].value).toBe('Pen');
    expect(read.cells['B3'].formula).toBe('=B2*2');
    expect(read.cells['A1'].style?.bold).toBe(true);
    expect(read.cells['A1'].style?.background?.toLowerCase()).toBe('#fde68a');
    expect(read.columnWidths?.['A']).toBe(180);
    expect(read.merges).toEqual(['A5:B5']);
    expect(read.frozenRows).toBe(1);
  });

  it('lists the supported functions', () => {
    expect(CYR_SPREADSHEET_FUNCTIONS).toContain('SUMIFS');
    expect(CYR_SPREADSHEET_FUNCTIONS).toContain('IFERROR');
  });
});

@Component({
  imports: [CyrSpreadsheetComponent],
  template: `<cyr-spreadsheet ariaLabel="Budget" [data]="data" (dataChange)="changed = $event" />`,
})
class Host {
  readonly sheet = viewChild.required(CyrSpreadsheetComponent);
  changed: CyrSpreadsheetData | null = null;
  data: CyrSpreadsheetData = {
    sheets: [{ id: 'b', name: 'Budget', rowCount: 50, columnCount: 6, cells: { A1: { value: 2 }, A2: { value: 3 }, A3: { value: null, formula: '=A1*A2' } } }],
  };
}

describe('CyrSpreadsheetComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-US' })] });
  });

  it('renders an accessible grid with the full row and column counts', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const grid: HTMLElement = fixture.nativeElement.querySelector('[role="grid"]');
    expect(grid.getAttribute('aria-label')).toBe('Budget');
    expect(grid.getAttribute('aria-rowcount')).toBe('51');
    expect(grid.getAttribute('aria-colcount')).toBe('6');
  });

  it('sets cells through its methods and returns the data', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const sheet = fixture.componentInstance.sheet();
    expect(sheet.getData().sheets[0].cells['A3'].value).toBe(6);
    sheet.setCell('A1', 10);
    expect(sheet.getData().sheets[0].cells['A3'].value).toBe(30);
    expect(sheet.toCsv().split(/\r?\n/).slice(0, 3)).toEqual(['10', '3', '30']);
    sheet.undo();
    expect(sheet.getData().sheets[0].cells['A3'].value).toBe(6);
  });
});
