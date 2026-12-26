import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrFunctionPlotComponent, type CyrSpreadsheetCell, type CyrSpreadsheetData, type CyrSpreadsheetSheet } from '@cyrvane/ui';
import { CyrWorkbook, type WbFormat, type WbSheet } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { parseAddress, parseRange } from '@cyrvane/ui/spreadsheet/spreadsheet-address';
import { closeParentheses } from '@cyrvane/ui/spreadsheet/spreadsheet-formula';
import { CyrLookupLine, compareScalars } from '@cyrvane/ui/spreadsheet/spreadsheet-values';
import { workbookToXlsx, zip } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx';
import { unzip, xlsxToData } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx-import';

const EN: WbFormat = { locale: 'en-US', currency: 'USD' };
const NOW = () => new Date(2026, 0, 15, 10, 20, 30);

type Values = Record<string, string | number | boolean | CyrSpreadsheetCell>;

function cellsOf(values: Values): Record<string, CyrSpreadsheetCell> {
  return Object.fromEntries(
    Object.entries(values).map(([address, value]) => [address, typeof value === 'object' ? value : typeof value === 'string' && value.startsWith('=') ? { formula: value } : { value }]),
  );
}

function sheetOf(name: string, values: Values, extra: Partial<CyrSpreadsheetSheet> = {}): CyrSpreadsheetSheet {
  return { id: name.toLowerCase(), name, cells: cellsOf(values), ...extra };
}

function open(...sheets: CyrSpreadsheetSheet[]): CyrWorkbook {
  return new CyrWorkbook({ sheets }, NOW);
}

function shown(wb: CyrWorkbook, address: string, sheet: WbSheet = wb.active): string {
  const { row, col } = parseAddress(address)!;
  return wb.display(sheet, row, col, EN);
}

function formula(wb: CyrWorkbook, address: string, sheet: WbSheet = wb.active): string | undefined {
  const { row, col } = parseAddress(address)!;
  return wb.cell(sheet, row, col)?.formula;
}

/** The result of one formula over some cells. */
function result(text: string, values: Values = {}): unknown {
  const wb = open(sheetOf('S', { ...values, Z1: text }));
  const value = wb.value(wb.active, 0, 25);
  return value && typeof value === 'object' ? value.code : value;
}

describe('spreadsheet numbers', () => {
  it('shows, edits, joins and exports common amounts without noise', () => {
    for (const amount of [361733.09, 262144.03, 279979.59, 1234567.89, 98765432.1, 0.07, 1.005, 123456789.12]) {
      const wb = open(sheetOf('S', { A1: amount, A2: '="Total "&A1' }));
      expect(shown(wb, 'A1')).toBe(String(amount));
      expect(wb.editText(wb.active, 0, 0, EN)).toBe(String(amount));
      expect(shown(wb, 'A2')).toBe(`Total ${amount}`);
      expect(wb.toDelimited(wb.active, null, ',', EN)).toBe(`${amount}\r\nTotal ${amount}`);
    }
  });

  it('hides the noise of binary arithmetic, and the sign of a zero', () => {
    const wb = open(sheetOf('S', { A1: 0, A2: '=0.1+0.2', A3: '=0.3-0.2-0.1', A4: { formula: '=A1*-1', style: { format: 'currency' } }, A5: '=A1*-1', A6: '=A2&""' }));
    expect(['A2', 'A3', 'A4', 'A5', 'A6'].map((address) => shown(wb, address))).toEqual(['0.3', '0', '$0.00', '0', '0.3']);
  });

  it('keeps whole numbers with all their digits', () => {
    const wb = open(sheetOf('S', { A1: 1234567890123456 }));
    expect([shown(wb, 'A1'), wb.editText(wb.active, 0, 0, EN)]).toEqual(['1234567890123456', '1234567890123456']);
  });

  it('continues a series of amounts without noise', () => {
    const wb = open(sheetOf('S', { A1: 262144.03, A2: 262144.06, B1: -0.3, B2: -0.2 }));
    wb.fill(wb.active, parseRange('A1:A2')!, parseRange('A1:A4')!, EN);
    wb.fill(wb.active, parseRange('B1:B2')!, parseRange('B1:B4')!, EN);
    expect([2, 3].map((row) => wb.value(wb.active, row, 0))).toEqual([262144.09, 262144.12]);
    expect([2, 3].map((row) => wb.value(wb.active, row, 1))).toEqual([-0.1, 0]);
  });
});

describe('spreadsheet functions', () => {
  const bands = { A1: 0, B1: 'low', A2: 100, B2: 'mid', A3: 200, B3: 'high' };

  it('skips empty cells, titles and errors when it looks up in a sorted list', () => {
    expect(result('=VLOOKUP(250,A1:B10,2)', bands)).toBe('high');
    expect(result('=VLOOKUP(150,A1:B10,2,TRUE)', bands)).toBe('mid');
    expect(result('=VLOOKUP(-1,A1:B10,2)', bands)).toBe('#N/A');
    expect(result('=MATCH(250,A1:A10,1)', bands)).toBe(3);
    expect(result('=MATCH(250,A1:A10)', { A1: 'From', A2: 100, A4: 200, A5: 300 })).toBe(4);
    expect(result('=MATCH("m",A1:A9)', { A1: 'a', A3: 'k', A4: 'p' })).toBe(3);
    expect(result('=MATCH(150,A1:A9,-1)', { A1: 300, A3: 200, A4: 100 })).toBe(3);
  });

  it('does not take an empty cell for a zero in an exact search', () => {
    expect(result('=MATCH(0,A1:A5,0)', { A1: 5, A3: 0 })).toBe(3);
    expect(result('=VLOOKUP(0,A1:B5,2,FALSE)', { A1: 5, B2: 'x' })).toBe('#N/A');
  });

  it('gives an empty cell, not an error, when that is what INDEX and XLOOKUP find', () => {
    expect(result('=INDEX(A1:B3,2,2)', { A1: 1 })).toBeNull();
    expect(result('=INDEX(A1:B3,4,1)', { A1: 1 })).toBe('#REF!');
    expect(result('=XLOOKUP("b",A1:A3,B1:B3,"none")', { A1: 'a', A2: 'b', B1: 1 })).toBeNull();
    expect(result('=XLOOKUP("z",A1:A3,B1:B3,"none")', { A1: 'a', A2: 'b', B1: 1 })).toBe('none');
  });

  it('reads the match and search modes of XLOOKUP', () => {
    const values = { A1: 30, A2: 10, A3: 20, A4: 10, B1: 'c', B2: 'a', B3: 'b', B4: 'last', C1: 'north', C2: 'south' };
    expect(result('=XLOOKUP(25,A1:A4,B1:B4,"none",-1)', values)).toBe('b');
    expect(result('=XLOOKUP(25,A1:A4,B1:B4,"none",1)', values)).toBe('c');
    expect(result('=XLOOKUP(10,A1:A4,B1:B4,"none",0,-1)', values)).toBe('last');
    expect(result('=XLOOKUP("s*",C1:C2,A1:A2,"none",2)', values)).toBe(10);
    expect(result('=XLOOKUP(10,A1:A4,B1:B4,"none",7)', values)).toBe('#VALUE!');
  });

  it('turns a calculation without a result into an error that IFERROR sees', () => {
    expect(result('=(-8)^(1/3)')).toBe('#NUM!');
    expect(result('=IFERROR((-8)^(1/3),0)')).toBe(0);
    expect(result('=IFERROR(10^400,"big")')).toBe('big');
    expect(result('=ISERROR(POWER(-8,0.5))')).toBe(true);
  });

  it('reads the optional values of WEEKDAY and SUBSTITUTE', () => {
    // 2026-12-21 is a Monday.
    expect([1, 2, 3, 11, 16, 17].map((type) => result(`=WEEKDAY(DATE(2026,12,21),${type})`))).toEqual([2, 1, 0, 1, 3, 2]);
    expect(result('=WEEKDAY(DATE(2026,12,21))')).toBe(2);
    expect(result('=WEEKDAY(DATE(2026,12,21),5)')).toBe('#NUM!');
    expect(result('=SUBSTITUTE("a-b-c-d","-","+",2)')).toBe('a-b+c-d');
    expect(result('=SUBSTITUTE("a-b-c-d","-","+",9)')).toBe('a-b-c-d');
    expect(result('=SUBSTITUTE("a-b-c-d","-","+")')).toBe('a+b+c+d');
    expect(result('=SUBSTITUTE("a-b","-","+",0)')).toBe('#VALUE!');
  });

  it('counts the empty cells of a range past the last row in use', () => {
    expect(result('=COUNTBLANK(A1:B1000)', { A1: 1, B3: 2 })).toBe(1998);
    expect(result('=COUNTIF(A1:A1000,"<>x")', { A1: 'x', A2: 'y' })).toBe(999);
    expect(result('=COUNTIFS(A1:A1000,"",B1:B1000,"")', { A1: 'x', B2: 'y' })).toBe(998);
    expect(result('=TEXTJOIN(",",FALSE,A1:A4)', { A1: 'x' })).toBe('x,,,');
  });

  it('refuses a text without its closing quote, and closes it when it is typed', () => {
    expect(result('="abc')).toBe('#ERROR!');
    expect(closeParentheses('=CONCAT("abc')).toBe('=CONCAT("abc")');
    expect(closeParentheses('="a)b"&(1')).toBe('="a)b"&(1)');
  });

  it('finds every circular reference, whatever the order the cells were written in', () => {
    const cells = { B1: '=C1+D1', C1: '=B1', D1: '=IFERROR(C1,7)', E1: '=IFERROR(B1,"loop")', F1: '=F1' };
    const read = (entries: [string, string][]) => {
      const wb = open(sheetOf('S', Object.fromEntries(entries)));
      return ['B1', 'C1', 'D1', 'E1', 'F1'].map((address) => shown(wb, address));
    };
    const entries = Object.entries(cells);
    expect(read(entries)).toEqual(['#CIRC!', '#CIRC!', '#CIRC!', 'loop', '#CIRC!']);
    expect(read([...entries].reverse())).toEqual(read(entries));
  });
});

describe('references that follow the sheet', () => {
  it('follows a sheet named with other capitals when rows are inserted or it is renamed', () => {
    const wb = open(sheetOf('Prices', { A1: 10, A2: 20, A3: 30 }), sheetOf('Main', { A1: '=prices!A2', A2: '=SUM(PRICES!A1:A3)' }));
    const main = wb.sheets[1];
    wb.shift(wb.sheets[0], 'row', 0, 1);
    expect([formula(wb, 'A1', main), shown(wb, 'A1', main), shown(wb, 'A2', main)]).toEqual(['=prices!A3', '20', '60']);
    wb.renameSheet(wb.sheets[0], 'New costs');
    expect([formula(wb, 'A1', main), shown(wb, 'A1', main), shown(wb, 'A2', main)]).toEqual(["='New costs'!A3", '20', '60']);
    wb.renameSheet(wb.sheets[0], 'Q1');
    expect([formula(wb, 'A1', main), shown(wb, 'A1', main)]).toEqual(["='Q1'!A3", '20']);
  });

  it('moves the ranges of conditional formats with their cells', () => {
    const rule = { type: 'greater', value: 10, style: { bold: true } } as const;
    const wb = open(sheetOf('S', { A1: 5, A2: 50, A3: 60 }, { conditionalFormats: [{ range: 'A2', rule }, { range: 'A1:A3', rule }] }));
    const ranges = () => wb.toData().sheets[0].conditionalFormats?.map((item) => item.range);
    wb.shift(wb.active, 'row', 0, 1);
    expect(ranges()).toEqual(['A3', 'A2:A4']);
    expect([wb.conditionalStyle(wb.active, 2, 0), wb.conditionalStyle(wb.active, 0, 0)]).toEqual([{ bold: true }, null]);
    wb.shift(wb.active, 'row', 2, -1);
    expect(ranges()).toEqual(['A2:A3']);
    wb.shift(wb.active, 'col', 0, 2);
    expect(ranges()).toEqual(['C2:C3']);
    wb.undo();
    wb.undo();
    expect(ranges()).toEqual(['A3', 'A2:A4']);
  });

  it('keeps a range written from its end when one of its rows is deleted', () => {
    const wb = open(sheetOf('S', { A1: 1, A2: 1, A3: 1, A10: 1, B3: '=SUM(A10:A1)', B4: '=SUM($A$3:A2)' }));
    wb.shift(wb.active, 'row', 0, -1);
    expect([formula(wb, 'B2'), shown(wb, 'B2'), formula(wb, 'B3')]).toEqual(['=SUM(A9:A1)', '3', '=SUM($A$2:A1)']);
  });

  it('gives #REF!, not another name, to a reference pushed out of the sheet', () => {
    const wb = open(sheetOf('S', { A1: '=B1048576', A2: '=SUM(B1:B1048576)' }));
    wb.shift(wb.active, 'row', 5, 1);
    expect([formula(wb, 'A1'), formula(wb, 'A2')]).toEqual(['=#REF!', '=SUM(B1:B1048576)']);
  });

  it('sorts merged cells with their rows', () => {
    const wb = open(sheetOf('S', { A1: 3, B1: 'three', A2: 1, B2: 'one', C3: 'second line', A4: 2, B4: 'two', C4: 'x' }, { merges: ['A2:A3', 'B4:C4'] }));
    wb.sort(wb.active, parseRange('A1:C4')!, 0, true, false);
    expect(wb.toData().sheets[0].merges).toEqual(['A1:A2', 'B3:C3']);
    expect(['A1', 'B1', 'C2', 'A3', 'B3', 'A4', 'B4'].map((address) => shown(wb, address))).toEqual(['1', 'one', 'second line', '2', 'two', '3', 'three']);
    wb.undo();
    expect(wb.toData().sheets[0].merges).toEqual(['A2:A3', 'B4:C4']);
  });

  it('finds the block of data around a cell, and its titles', () => {
    const wb = open(sheetOf('S', { B2: 'Name', C2: 'Price', B3: 'a', C3: 1, B4: 'b', D5: 'joined by a corner', C4: 2, C5: 3, F9: 'apart', H1: 'x', H2: 'y' }));
    const region = wb.regionAround(wb.active, 3, 1);
    expect(region).toEqual(parseRange('B2:D5'));
    expect(wb.hasHeader(wb.active, parseRange('B2:C5')!)).toBe(true);
    expect(wb.hasHeader(wb.active, parseRange('B3:C5')!)).toBe(false);
    expect(wb.hasHeader(wb.active, parseRange('H1:H2')!)).toBe(false);
  });
});

describe('recalculation', () => {
  /** The same numbers in every run, so a failure can be repeated. */
  function randomizer(seed: number): (below: number) => number {
    return (below) => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4_294_967_296) * below);
    };
  }

  const values = (wb: CyrWorkbook) =>
    wb.sheets.map((sheet) => ({
      name: sheet.name,
      hidden: [...sheet.hiddenRows],
      cells: [...sheet.cells].sort((a, b) => a[0] - b[0]).map(([key, cell]) => [key, cell.formula ?? '', cell.formula ? String(cell.computed) : cell.value]),
    }));

  const saved = (wb: CyrWorkbook) => JSON.stringify(wb.toData().sheets.map((sheet) => ({ ...sheet, cells: Object.entries(sheet.cells).sort(([a], [b]) => (a < b ? -1 : 1)) })));

  it('computes after each change what a whole recalculation would, and undoes and redoes it all', () => {
    const pick = randomizer(20261225);
    const words = ['north', 'South', 'éa', 'EA', 'ea', '10', ''];
    const cell = () => `${pick(4) ? '' : '$'}${'ABCDE'[pick(5)]}${pick(4) ? '' : '$'}${1 + pick(8)}`;
    const from = () => ['', '', '', 'Other!', 'other!', "'My sheet'!", 'Gone!'][pick(7)];
    const argument = () => [() => from() + cell(), () => String(pick(20)), () => `"${words[pick(words.length)]}"`][pick(3)]();
    const shapes = [
      () => `SUM(${from()}${cell()}:${cell()})`,
      () => `${argument()}+${argument()}`,
      () => `VLOOKUP(${argument()},${from()}$A$1:$C$8,${1 + pick(3)},${pick(2) ? 'FALSE' : 'TRUE'})`,
      () => `MATCH(${argument()},$A$1:$A$8,${pick(3) - 1})`,
      () => `XLOOKUP(${argument()},$A$1:$A$8,$B$1:$B$8,"none")`,
      () => `COUNTIF($A$1:$C$8,${argument()})`,
      () => `SUMIF($A$1:$A$8,${argument()},$C$1:$C$8)`,
      () => `IFERROR(${argument()}/${argument()},"bad")`,
      () => `IF(${argument()}>${argument()},${argument()},${argument()})`,
      () => `TODAY()+${argument()}`,
      () => `INDEX(${cell()}:${cell()},${1 + pick(3)},1)&${argument()}`,
    ];
    const entry = () => (pick(3) ? [String(pick(40)), words[pick(words.length)], '10%', ''][pick(4)] : `=${shapes[pick(shapes.length)]()}`);
    const cells = () => Object.fromEntries(Array.from({ length: 24 }, () => [`${'ABCDE'[pick(5)]}${1 + pick(8)}`, entry()]));

    for (let round = 0; round < 60; round++) {
      const wb = open(
        sheetOf('Main', cells(), { rowCount: 12, columnCount: 8, merges: pick(2) ? ['A1:B2'] : [], filterRange: 'A1:C8', filters: pick(2) ? { A: ['1', '2', 'north', ''] } : undefined }),
        sheetOf('Other', cells()),
        sheetOf('My sheet', cells()),
      );
      const start = saved(wb);
      for (let step = 0; step < 12; step++) {
        const sheet = wb.sheets[pick(wb.sheets.length)];
        const [top, left] = [pick(8), pick(5)];
        const range = { top, left, bottom: top + pick(4), right: left + pick(3) };
        const at = { row: pick(8), col: pick(5) };
        const origin = { row: range.top, col: range.left, rows: wb.visibleRows(sheet, range.top, range.bottom) };
        const actions = [
          () => wb.setFromInput(sheet, at.row, at.col, entry(), EN),
          () => wb.setFromInput(sheet, at.row, at.col, entry(), EN),
          () => wb.clearRange(sheet, range),
          () => wb.paste(sheet, at, wb.copyRange(sheet, range), origin, { size: pick(2) ? { rows: 1 + pick(4), cols: 1 + pick(3) } : undefined }),
          () => wb.paste(sheet, at, wb.copyRange(sheet, range), origin, { cut: { sheet, range } }),
          () => wb.fill(sheet, range, { ...range, bottom: range.bottom + 1 + pick(3) }, EN),
          () => wb.shift(sheet, pick(2) ? 'row' : 'col', pick(6), pick(2) ? 1 : -1),
          () => wb.sort(sheet, range, range.left, !!pick(2), false),
          () => (pick(2) ? wb.merge(sheet, range) : wb.unmerge(sheet, range)),
          () => wb.setFilter(sheet, pick(3), pick(2) ? new Set(['1', 'north', '']) : null),
          () => wb.renameSheet(sheet, ['Other', 'My sheet', `N${pick(9)}`][pick(3)]),
          () => (pick(2) ? wb.addSheet(['Gone', 'Extra'][pick(2)]) : wb.deleteSheet(sheet)),
          () => wb.undo(),
        ];
        const action = pick(actions.length);
        actions[action]();
        const quick = values(wb);
        wb.recalc();
        expect(quick, `round ${round}, step ${step}, action ${action}`).toEqual(values(wb));
        expect(values(new CyrWorkbook(wb.toData(), NOW)), `round ${round}, step ${step}, loaded again`).toEqual(quick);
      }
      const end = saved(wb);
      let undone = 0;
      while (wb.undo()) undone++;
      expect(saved(wb)).toBe(start);
      while (undone--) wb.redo();
      expect(saved(wb)).toBe(end);
    }
  });

  it('searches with its index as it would value by value', () => {
    const pick = randomizer(7);
    const kinds = [() => pick(9), () => pick(9), () => ['a', 'B', 'b', 'é', 'z', 'Z'][pick(6)], () => null, () => !!pick(2)];
    for (let round = 0; round < 3000; round++) {
      const list = Array.from({ length: pick(12) }, () => kinds[pick(kinds.length)]());
      if (pick(2)) list.sort(compareScalars);
      const line = new CyrLookupLine(list, list.length);
      for (let search = 0; search < 3; search++) {
        const key = kinds[pick(3)]();
        const same = (value: unknown) => typeof value === typeof key;
        expect(line.find(key)).toBe(list.findIndex((value) => same(value) && compareScalars(value, key) === 0));
        let last = -1;
        for (let i = 0; i < list.length; i++) {
          if (!same(list[i])) continue;
          if (compareScalars(list[i], key) > 0) break;
          last = i;
        }
        expect(line.findSorted(key, false)).toBe(last);
      }
    }
  });

  it('stays quick with thousands of lookups, a long column and a wide filter', () => {
    const rows = 3000;
    const values: Values = {};
    for (let row = 1; row <= rows; row++) {
      Object.assign(values, { [`A${row}`]: `k${rows - row + 1}`, [`B${row}`]: `=VLOOKUP(A${row},$F$1:$G$${rows},2,FALSE)`, [`F${row}`]: `k${row}`, [`G${row}`]: row });
    }
    const started = performance.now();
    const wb = open(sheetOf('S', values));
    expect(shown(wb, 'B1')).toBe(String(rows));
    for (let i = 0; i < 50; i++) wb.setFromInput(wb.active, i, 9, 'x', EN);
    expect(wb.regionAround(wb.active, 5, 0)).toEqual(parseRange(`A1:B${rows}`));
    wb.setFromInput(wb.active, 0, 6, '99', EN);
    expect(shown(wb, `B${rows}`)).toBe('99');
    // Before, one edit alone took seconds.
    expect(performance.now() - started).toBeLessThan(3000);
  });
});

describe('spreadsheet files', () => {
  /** An .xlsx file with one sheet written by hand. */
  function xlsxFile(sheet: string, styles = '', workbook = ''): ArrayBuffer {
    const main = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const files = {
      '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `<workbook ${main}>${workbook}<sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
      'xl/worksheets/sheet1.xml': `<worksheet ${main}>${sheet}</worksheet>`,
      'xl/styles.xml': `<styleSheet ${main}>${styles}</styleSheet>`,
    };
    const encoder = new TextEncoder();
    return zip(Object.entries(files).map(([name, text]) => ({ name, data: encoder.encode(text) }))).slice().buffer;
  }

  const read = async (sheet: string, styles?: string, workbook?: string) => new CyrWorkbook(await xlsxToData(xlsxFile(sheet, styles, workbook)), NOW);

  it('reads the formats that carry a language, a color or a condition', async () => {
    const formats: [string, object | undefined][] = [
      ['[$-409]d\\-mmm\\-yy;@', { format: 'date' }],
      ['[$-F800]dddd\\,\\ mmmm\\ dd\\,\\ yyyy', { format: 'date' }],
      ['[$-409]m/d/yy\\ h:mm\\ AM/PM;@', { format: 'datetime' }],
      ['[$-409]#,##0.00', { format: 'number', decimals: 2 }],
      ['[Red]General', undefined],
      ['[Red]0.0%', { format: 'percent', decimals: 1 }],
      ['[$€-2]\\ #,##0.00', { format: 'currency', decimals: 2 }],
      ['&quot;$&quot;#,##0', { format: 'currency', decimals: 0 }],
      ['#,##0.00_);[Red]\\(#,##0.00\\)', { format: 'number', decimals: 2 }],
      ['0&quot; days&quot;', { format: 'number', decimals: 0 }],
      ['yyyy\\-mm\\-dd', { format: 'date' }],
      ['@', { format: 'text' }],
    ];
    const styles = `<numFmts>${formats.map(([code], i) => `<numFmt numFmtId="${164 + i}" formatCode="${code}"/>`).join('')}</numFmts><cellXfs>${formats.map((_, i) => `<xf numFmtId="${164 + i}"/>`).join('')}</cellXfs>`;
    const wb = await read(`<sheetData><row r="1">${formats.map((_, i) => `<c s="${i}"><v>46381.5</v></c>`).join('')}</row></sheetData>`, styles);
    formats.forEach(([code, style], col) => expect(wb.cell(wb.active, 0, col)?.style, code).toEqual(style));
    expect(shown(wb, 'A1')).toBe('12/25/2026');
  });

  it('reads the functions the format writes with a prefix, but not in texts', async () => {
    const wb = await read(
      '<sheetData><row r="1"><c r="A1"><v>1</v></c><c r="B1"><f>_xlfn.XLOOKUP(1,A1:A1,A1:A1)</f></c><c r="C1"><f>_xlfn.TEXTJOIN(&quot;_xlfn.&quot;,TRUE,A1,A1)</f></c><c r="D1"><f>_xlfn.IFNA(NA_,_xlfn.CONCAT(A1,2))</f></c></row></sheetData>',
    );
    expect(formula(wb, 'B1')).toBe('=XLOOKUP(1,A1:A1,A1:A1)');
    expect([shown(wb, 'B1'), shown(wb, 'C1'), formula(wb, 'D1')]).toEqual(['1', '1_xlfn.1', '=IFNA(NA_,CONCAT(A1,2))']);
  });

  it('moves the dates of a file that counts from 1904, and only the dates', async () => {
    const wb = await read(
      '<sheetData><row r="1"><c r="A1" s="1"><v>44919</v></c><c r="B1" s="2"><v>0.5</v></c><c r="C1"><v>7</v></c></row></sheetData>',
      '<cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="20"/></cellXfs>',
      '<workbookPr date1904="1"/>',
    );
    expect([shown(wb, 'A1'), wb.value(wb.active, 0, 1), wb.value(wb.active, 0, 2)]).toEqual(['12/25/2026', 0.5, 7]);
  });

  it('reads cells without an address, dates written as text and numbers that are not', async () => {
    const wb = await read('<sheetData><row><c><v>1</v></c><c><v>2</v></c></row><row><c/><c><v>3</v></c><c r="F2"><v>4</v></c><c><v>5</v></c></row><row r="9"><c t="d"><v>2026-12-25T10:30:00Z</v></c><c><v>abc</v></c></row></sheetData>');
    expect(Object.fromEntries(Object.entries(wb.toData().sheets[0].cells).map(([address, cell]) => [address, cell.value]))).toEqual({ A1: 1, B1: 2, B2: 3, F2: 4, G2: 5, A9: 46381.4375, B9: 'abc' });
    expect(shown(wb, 'A9')).toMatch(/^12\/25\/26, 10:30\sAM$/);
  });

  const names = ['Sales by region and product 2025', 'Sales by region and product 2026', 'Q1/Q2', 'Q1 Q2', 'Q1'];
  const exported = () =>
    open(
      ...names.map((name, i) => sheetOf(name, { A1: i + 1 })),
      sheetOf('Totals', {
        A1: "='Q1/Q2'!A1",
        A2: "='sales by region and product 2026'!A1",
        A3: "='Q1 Q2'!A1+Q1!A1",
        A4: '=textjoin(",";TRUE;A1:A3)',
        A5: '=1+',
        A6: '=A6',
        A7: '=TODAY()',
        A8: 'a\uFFFFb\ud800c\u0001😀',
        A9: '=Gone!A1:B2',
        A10: '=DAYS(5,2)&CONCAT("A;B",1)&IFNA(A9,"x")',
        A11: '=IFERROR(A5,"wrong")',
      }),
    );
  const part = async (wb: CyrWorkbook, name: string) => new TextDecoder().decode((await unzip(workbookToXlsx(wb).slice().buffer)).get(name));

  it('writes each sheet with a name of its own, and the formulas with those names', async () => {
    const wb = exported();
    const book = await part(wb, 'xl/workbook.xml');
    const written = [...book.matchAll(/<sheet name="([^"]*)"/g)].map((match) => match[1]);
    expect(written).toEqual(['Sales by region and product 202', 'Sales by region and product (2)', 'Q1 Q2 (2)', 'Q1 Q2', 'Q1', 'Totals']);
    expect(Math.max(...written.map((name) => name.length))).toBeLessThanOrEqual(31);
    const sheet = await part(wb, 'xl/worksheets/sheet6.xml');
    const formulas = [...sheet.matchAll(/<c r="(\w+)"[^>]*>(?:<f>([^<]*)<\/f>)?/g)].map((match) => [match[1], match[2]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&')]);
    expect(Object.fromEntries(formulas)).toEqual({
      A1: "'Q1 Q2 (2)'!A1",
      A2: "'Sales by region and product (2)'!A1",
      A3: "'Q1 Q2'!A1+'Q1'!A1",
      A4: '_xlfn.TEXTJOIN(",",TRUE,A1:A3)',
      A5: undefined,
      A6: 'A6',
      A7: 'TODAY()',
      A8: undefined,
      A9: '#REF!',
      A10: '_xlfn.DAYS(5,2)&_xlfn.CONCAT("A;B",1)&_xlfn.IFNA(A9,"x")',
      A11: 'IFERROR(A5,"wrong")',
    });
  });

  it('writes parts that are valid: no codes of its own, no characters XML does not take, dates with their format', async () => {
    const wb = exported();
    const sheet = await part(wb, 'xl/worksheets/sheet6.xml');
    expect(new DOMParser().parseFromString(sheet, 'application/xml').querySelector('parsererror')).toBeNull();
    expect(sheet).toContain('<c r="A5" t="inlineStr"><is><t xml:space="preserve">=1+</t></is></c>');
    expect(sheet).not.toMatch(/<v>#(CIRC|ERROR)!/);
    expect(sheet).toContain('>abc😀</t>');
    const styles = new DOMParser().parseFromString(await part(wb, 'xl/styles.xml'), 'application/xml');
    const used = Number(/<c r="A7" s="(\d+)"/.exec(sheet)?.[1]);
    expect(styles.querySelector('cellXfs')?.children[used].getAttribute('numFmtId')).toBe('14');
  });

  it('gives the same results when it opens the file it wrote', async () => {
    const wb = exported();
    const again = new CyrWorkbook(await xlsxToData(workbookToXlsx(wb).slice().buffer), NOW);
    const show = (book: CyrWorkbook) => ['A1', 'A2', 'A3', 'A4', 'A6', 'A7', 'A9', 'A10'].map((address) => shown(book, address, book.sheets[5]));
    expect(show(wb)).toEqual(['3', '2', '9', '3,2,9', '#CIRC!', '1/15/2026', '#REF!', '#REF!']);
    expect(show(again)).toEqual(show(wb));
  });
});

describe('function plot', () => {
  @Component({ imports: [CyrFunctionPlotComponent], template: `<cyr-function-plot [functions]="functions" [xDomain]="domain()" />` })
  class Host {
    readonly functions = [{ expression: 'x' }];
    readonly domain = signal([-10, 10]);
  }

  async function plot(domain: number[]) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.domain.set(domain);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      element.querySelector<HTMLElement>('[tabindex="0"]')!.dispatchEvent(event);
      return event.defaultPrevented;
    };
    return { element, press };
  }

  it('finishes its grid when the steps are smaller than what the numbers can hold', async () => {
    for (const [start, span] of [[1.7e12, 0.001], [1e9, 1e-6], [1e16, 10], [-1.7e12, 0.001], [0, 1e-200]]) {
      const { element } = await plot([start, start + span]);
      expect(element.querySelectorAll('svg path').length).toBeGreaterThan(2);
    }
  });

  it('leaves the shortcuts of the browser alone, and keeps its own keys', async () => {
    const { press } = await plot([-10, 10]);
    for (const key of ['+', '=', '-', '0']) {
      expect([press(key, { ctrlKey: true }), press(key, { metaKey: true }), press(key)]).toEqual([false, false, true]);
    }
    expect([press('ArrowLeft', { altKey: true }), press('ArrowLeft'), press('ArrowLeft', { shiftKey: true })]).toEqual([false, true, true]);
  });
});
