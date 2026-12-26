import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, CyrSpreadsheetComponent, provideCyrvaneUi, type CyrSpreadsheetData, type CyrSpreadsheetSheet } from '@cyrvane/ui';
import { CyrWorkbook, cssColor, type WbFormat } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { workbookToXlsx, zip } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx';
import { unzip, xlsxToData } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx-import';
import { cyrTryParseMath } from '@cyrvane/ui/math-expression/math-expression';
import { cyrEscapeCsvFormula } from '@cyrvane/ui/utils/csv';

const EN: WbFormat = { locale: 'en-US', currency: 'USD' };

/** An .xlsx file with a sheet of its own, as anyone could write it by hand. */
function xlsxFile(sheet: string, options: { styles?: string; workbook?: string; names?: string[] } = {}): ArrayBuffer {
  const main = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files: Record<string, string> = {
    '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook ${main}>${options.workbook ?? ''}<sheets>${(options.names ?? ['Data']).map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId1"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `<worksheet ${main}>${sheet}</worksheet>`,
    'xl/styles.xml': `<styleSheet ${main}>${options.styles ?? ''}</styleSheet>`,
  };
  const encoder = new TextEncoder();
  return zip(Object.entries(files).map(([name, text]) => ({ name, data: encoder.encode(text) }))).slice().buffer;
}

const book = (cells: CyrSpreadsheetSheet['cells'], extra: Partial<CyrSpreadsheetSheet> = {}) => new CyrWorkbook({ sheets: [{ id: 's', name: 'S', cells, ...extra }] });

/** Runs something that has to be quick, whatever the machine is doing. */
function quickly<T>(run: () => T): T {
  const started = performance.now();
  const result = run();
  expect(performance.now() - started).toBeLessThan(1500);
  return result;
}

describe('spreadsheets that come from someone else', () => {
  describe('files with impossible numbers', () => {
    const columns = (min: string, max: string, width = '10') => `<cols><col min="${min}" max="${max}" width="${width}"/></cols><sheetData/>`;

    it('opens a file whose column numbers are out of range', async () => {
      const cases: [string, string, number][] = [
        ['9007199254740992', '9007199254740992', 0],
        ['1', '9007199254740992', 201],
        ['5', 'Infinity', 201],
        ['16384', '99999', 1],
        ['-5', '3', 0],
        ['0', '3', 0],
        ['1.5', '3', 0],
        ['none', '3', 0],
      ];
      for (const [min, max, count] of cases) {
        const { sheets } = await xlsxToData(xlsxFile(columns(min, max)));
        expect(Object.keys(sheets[0].columnWidths ?? {}).length, `${min} to ${max}`).toBe(count);
      }
    });

    it('keeps sizes, rows, panes and merged cells inside what a sheet can have', async () => {
      const { sheets } = await xlsxToData(
        xlsxFile(
          '<sheetViews><sheetView><pane xSplit="1e18" ySplit="-3" state="frozen"/></sheetView></sheetViews>' +
            '<cols><col min="1" max="1" width="1e300"/><col min="2" max="2" width="-4"/></cols>' +
            '<sheetData><row r="1e9" ht="20" customHeight="1"/><row r="-3" ht="20" customHeight="1"/><row r="2" ht="1e300" customHeight="1"/><row r="3" ht="x" customHeight="1"/></sheetData>' +
            '<mergeCells><mergeCell ref="A1:XFD1048576"/><mergeCell ref="B2:C3"/><mergeCell ref="A0:B2"/></mergeCells>',
        ),
      );
      const wb = new CyrWorkbook({ sheets });
      const [sheet] = wb.sheets;
      expect([...sheet.colWidths]).toEqual([[0, 1790]]);
      expect([...sheet.rowHeights]).toEqual([[1, 546]]);
      expect([sheet.frozenRows, sheet.frozenCols]).toEqual([0, 25]);
      expect(wb.toData().sheets[0].merges).toEqual(['A1:Z1000']);
    });

    it('opens a file with a style, a format or an active sheet that does not exist', async () => {
      const file = xlsxFile('<sheetData><row r="1"><c r="A1" s="1"><v>1</v></c><c r="B1" s="99999"><v>2</v></c><c r="C1" s="-1"><v>x</v></c></row></sheetData>', {
        styles: `<numFmts count="1"><numFmt numFmtId="164" formatCode="0.${'0'.repeat(101)}"/></numFmts><cellXfs count="2"><xf numFmtId="1e99" fontId="-4" fillId="1e30" borderId="x"/><xf numFmtId="164"/></cellXfs>`,
        workbook: '<bookViews><workbookView activeTab="-1"/></bookViews>',
      });
      const wb = new CyrWorkbook(await xlsxToData(file));
      expect(wb.display(wb.active, 0, 0, EN)).toBe(`1.${'0'.repeat(30)}`);
      expect(wb.display(wb.active, 0, 1, EN)).toBe('2');
      expect(wb.display(wb.active, 0, 2, EN)).toBe('x');
    });

    it('does not read one part of the file again for every sheet that names it', async () => {
      const { sheets } = await xlsxToData(xlsxFile('<sheetData/>', { names: ['One', 'Two', 'Three'] }));
      expect(sheets.length).toBe(1);
    });

    it('stops copying a long shared formula, and keeps the values the file has', async () => {
      const formula = 'A1+'.repeat(2700) + 'A1';
      const rows = Array.from({ length: 3000 }, (_, i) => `<row r="${i + 2}"><c r="B${i + 2}"><f t="shared" si="0"/><v>7</v></c></row>`).join('');
      const { sheets } = await xlsxToData(xlsxFile(`<sheetData><row r="1"><c r="B1"><f t="shared" si="0" ref="B1:B3001">${formula}</f><v>1</v></c></row>${rows}</sheetData>`));
      const copies = Object.values(sheets[0].cells).filter((cell) => cell.formula);
      expect(copies.length * formula.length).toBeLessThan(17 * 1024 * 1024);
      expect(sheets[0].cells['B3001']).toEqual({ value: 7 });
    }, 30_000);

    it('reads saved data with numbers that make no sense', () => {
      const wb = book(
        { A1: { value: 1, style: { format: 'number', decimals: 1e9 } }, A2: { value: 1, style: { decimals: NaN } }, A3: { value: 1, style: { format: 'currency', decimals: -2 } } },
        { rowCount: 1e308, columnCount: NaN, frozenRows: Infinity, frozenColumns: -1, columnWidths: { A: 1e300, B: NaN, C: -1 }, rowHeights: { 1: Infinity, 2: -5 }, merges: ['A1:XFD1048576', 'B2:C3', 'nothing'] },
      );
      expect([wb.active.rowCount, wb.active.colCount, wb.active.frozenRows, wb.active.frozenCols]).toEqual([1_048_576, 26, 1_048_575, 0]);
      expect([...wb.active.colWidths]).toEqual([[0, 5000]]);
      expect(wb.active.rowHeights.size).toBe(0);
      expect(wb.active.merges.length).toBe(1);
      expect([0, 1, 2].map((row) => wb.display(wb.active, row, 0, EN))).toEqual([`1.${'0'.repeat(30)}`, '1', '$1']);
      expect(() => workbookToXlsx(wb)).not.toThrow();
    });
  });

  describe('formulas made to be slow', () => {
    it('counts with any number of wildcards at once', () => {
      for (const stars of [7, 100, 2000]) {
        const wb = book({ A1: { value: 'a'.repeat(3000) }, B1: { formula: `=COUNTIF(A1,"${'*a'.repeat(stars)}*b")` }, C1: { formula: `=COUNTIF(A1,"${'*a'.repeat(stars)}*")` } });
        quickly(() => wb.recalc());
        expect([wb.value(wb.active, 0, 1), wb.value(wb.active, 0, 2)]).toEqual([0, 1]);
      }
    });

    it('matches wildcards as before', () => {
      const texts = ['north', 'NORTHWEST', 'south', 'n', '', 'a.b', 'a+b', 'n*h', 'Ñandú'];
      const cells = Object.fromEntries(texts.map((value, i) => [`A${i + 1}`, { value }]));
      const count = (pattern: string) => {
        const wb = book({ ...cells, B1: { formula: `=COUNTIF(A1:A9,"${pattern}")` } });
        return wb.value(wb.active, 0, 1);
      };
      expect(['north*', '*th', '?', '*o*t*', 'n?rth', 'a.?', 'a?b', '*', '<>n*', 'n*h', 'ñ*ú', '**h**', 'x*'].map(count)).toEqual([2, 2, 1, 3, 1, 1, 2, 9, 5, 2, 1, 4, 0]);
    });

    const long = `=1${'+1'.repeat(20_000)}`;
    const deep = `=${'('.repeat(3000)}1${')'.repeat(3000)}`;

    it('gives an error for a formula too long or too deep, and keeps the rest of the workbook working', () => {
      for (const formula of [long, deep, `=${'-'.repeat(5000)}1`, `=${'ABS('.repeat(1500)}1${')'.repeat(1500)}`]) {
        const wb = book({ A1: { value: 1 } });
        wb.setFromInput(wb.active, 1, 0, formula, EN);
        expect(wb.display(wb.active, 1, 0, EN)).toBe('#ERROR!');
        wb.setFromInput(wb.active, 2, 0, '=A1+1', EN);
        expect(wb.display(wb.active, 2, 0, EN)).toBe('2');
        wb.undo();
        wb.shift(wb.active, 'row', 0, 1);
        // A workbook saved with it opens too.
        const saved = new CyrWorkbook(wb.toData());
        expect(saved.display(saved.active, 2, 0, EN)).toBe('#ERROR!');
        expect(saved.display(saved.active, 1, 0, EN)).toBe('1');
      }
    });

    it('still calculates a sum of a thousand terms and sixty nested functions', () => {
      const wb = book({ A1: { value: 1 }, B1: { formula: `=${Array(1500).fill('A1').join('+')}` }, C1: { formula: `=${'IF(A1=1,'.repeat(60)}7${')'.repeat(60)}` } });
      expect([wb.value(wb.active, 0, 1), wb.value(wb.active, 0, 2)]).toEqual([1500, 7]);
    });

    it('stops texts that grow without end', () => {
      const cells: Record<string, { value?: string; formula?: string }> = { A1: { value: 'x'.repeat(1000) }, B1: { formula: '=SUBSTITUTE(A5,"x",A5)' }, C1: { formula: '=TEXTJOIN(A5,FALSE,A1:A100000)' } };
      for (let row = 2; row <= 60; row++) cells[`A${row}`] = { formula: `=A${row - 1}&A${row - 1}` };
      const wb = quickly(() => book(cells));
      expect(wb.value(wb.active, 4, 0)).toHaveLength(16_000);
      expect([wb.display(wb.active, 59, 0, EN), wb.display(wb.active, 0, 1, EN), wb.display(wb.active, 0, 2, EN)]).toEqual(['#VALUE!', '#VALUE!', '#VALUE!']);
    });

    it('works out a color scale over a whole sheet from the cells it has', () => {
      const wb = book({ A1: { value: 0 }, A2: { value: 10 }, C9: { value: 20 } }, { conditionalFormats: [{ range: 'A1:XFD1048576', rule: { type: 'colorScale', minColor: 'white', maxColor: 'red' } }] });
      expect(quickly(() => wb.conditionalStyle(wb.active, 1, 0))).toEqual({ background: 'color-mix(in oklab, red 50%, white)' });
    });

    it('works out a color scale for each sheet, also when two share it', () => {
      const item = { range: 'A1:A2', rule: { type: 'colorScale', minColor: 'white', maxColor: 'red' } } as const;
      const sheet = (id: string, low: number, high: number) => ({ id, name: id, cells: { A1: { value: low }, A2: { value: high } }, conditionalFormats: [item] });
      const wb = new CyrWorkbook({ sheets: [sheet('a', 0, 5), sheet('b', 5, 10)] });
      expect(wb.sheets.map((entry) => wb.conditionalStyle(entry, 1, 0)?.background)).toEqual(['color-mix(in oklab, red 100%, white)', 'color-mix(in oklab, red 100%, white)']);
      expect(wb.conditionalStyle(wb.sheets[1], 0, 0)?.background).toBe('color-mix(in oklab, red 0%, white)');
      wb.setFromInput(wb.sheets[1], 1, 0, '20', EN);
      expect(wb.conditionalStyle(wb.sheets[1], 1, 0)?.background).toBe('color-mix(in oklab, red 100%, white)');
    });

    it('answers with an error, not an exception, to a math expression too deep', () => {
      for (const source of ['('.repeat(20_000) + 'x', '-'.repeat(20_000) + 'x', 'x^'.repeat(20_000) + 'x', '3' + '!'.repeat(20_000), '|'.repeat(20_000)]) {
        expect(cyrTryParseMath(source, ['x']).error?.code).toBe('unexpected');
      }
      expect(cyrTryParseMath('x' + '+x'.repeat(20_000), ['x']).expression?.evaluate({ x: 1 })).toBe(20_001);
      expect(cyrTryParseMath(`${'('.repeat(150)}x${')'.repeat(150)}`, ['x']).expression?.evaluate({ x: 3 })).toBe(3);
    });
  });

  describe('colors with more than a color', () => {
    const hostile = 'red;position:fixed;background-image:url(https://evil.example/p.png)';

    it('takes any CSS color, and nothing else', () => {
      for (const color of ['red', '#fde68a', 'rgb(34 197 94 / 0.35)', 'rgba(1, 2, 3, .5)', 'hsl(120deg 50% 50%)', 'var(--color-muted)', 'color-mix(in oklab, red 20%, var(--x))', 'oklch(0.7 0.1 200)', 'transparent']) {
        expect(cssColor(color)).toBe(color);
      }
      for (const color of [hostile, 'url(//evil.example/p.png)', 'URL (x)', 'image-set("a" 1x)', 'red/*', 'red}', 'var(--x, url(a))', '\\75rl(x)', 'red !important', 'r'.repeat(300), 5, null, { toString: () => 'red' }]) {
        expect(cssColor(color)).toBeUndefined();
      }
    });

    it('does not write them in the style of a cell', async () => {
      TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en-US' })] });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500);
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

      @Component({ imports: [CyrSpreadsheetComponent], template: `<cyr-spreadsheet [data]="data()" />` })
      class Host {
        readonly data = signal<CyrSpreadsheetData>({
          sheets: [
            {
              id: 's',
              name: 'S',
              cells: {
                A1: { value: `a long text that goes over the next cells ${'x'.repeat(40)}`, style: { background: hostile, color: hostile, align: `left;${hostile}` as 'left' } },
                A2: { value: 1 },
                A3: { value: 2 },
                A4: { value: 'fine', style: { background: '#fde68a', color: 'rgb(1, 2, 3)' } },
              },
              conditionalFormats: [
                { range: 'A2:A3', rule: { type: 'colorScale', minColor: hostile, maxColor: 'red' } },
                { range: 'A3', rule: { type: 'greater', value: 0, style: { background: hostile } } },
              ],
            },
          ],
        });
      }
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const cells = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="gridcell"]')].filter((cell) => cell.textContent?.trim());
      expect(cells.length).toBe(4);
      expect((fixture.nativeElement as HTMLElement).innerHTML).not.toMatch(/evil|position:\s*fixed/);
      expect([cells[3].style.backgroundColor, cells[3].style.color]).toEqual(['rgb(253, 230, 138)', 'rgb(1, 2, 3)']);
      vi.restoreAllMocks();
    });

    it('does not write them in an .xlsx file', async () => {
      const wb = book({ A1: { value: 1, style: { align: 'left"/><evil a="' as 'left', background: hostile } } });
      const files = await unzip(workbookToXlsx(wb).slice().buffer);
      expect([...files.values()].map((file) => new TextDecoder().decode(file)).join('')).not.toContain('evil');
    });
  });

  it('checks a text for CSV in one pass, and still knows a number', () => {
    quickly(() => {
      for (const start of ['-', '-1', '-$', '+1.', '-$1']) cyrEscapeCsvFormula(`${start}${' '.repeat(400_000)}x`);
    });
    for (const number of ['-5', '+1,234.50', '-$5.00', '- $ 5.00', '-5 %', '-5 €', '-1 234,5', '-€ 1.234,5']) expect(cyrEscapeCsvFormula(number)).toBe(number);
    for (const formula of ['-1+1', '=1', '-$', '-', '+cmd', '-5 % 5', '-5%%', '-$$5']) expect(cyrEscapeCsvFormula(formula)).toBe(`'${formula}`);
  });
});
