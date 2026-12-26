import type { CyrSpreadsheetCell, CyrSpreadsheetSheet } from '@cyrvane/ui';
import { CyrWorkbook, parseDelimited, type WbFormat } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { parseAddress, parseRange } from '@cyrvane/ui/spreadsheet/spreadsheet-address';
import { formulaRefsLoose, shiftFormula } from '@cyrvane/ui/spreadsheet/spreadsheet-formula';

const EN: WbFormat = { locale: 'en-US', currency: 'USD' };
const NOW = () => new Date(2026, 0, 15);

type Values = Record<string, string | number | boolean>;

function sheetOf(name: string, values: Values, extra: Partial<CyrSpreadsheetSheet> = {}): CyrSpreadsheetSheet {
  const cells = Object.entries(values).map(([address, value]): [string, CyrSpreadsheetCell] => [address, typeof value === 'string' && value.startsWith('=') ? { formula: value } : { value }]);
  return { id: name.toLowerCase(), name, cells: Object.fromEntries(cells), ...extra };
}

const open = (...sheets: CyrSpreadsheetSheet[]) => new CyrWorkbook({ sheets }, NOW, EN);

function value(wb: CyrWorkbook, address: string, sheet = 0): unknown {
  const { row, col } = parseAddress(address)!;
  const found = wb.value(wb.sheets[sheet], row, col);
  return found && typeof found === 'object' ? found.code : found;
}

function formula(wb: CyrWorkbook, address: string, sheet = 0): string | undefined {
  const { row, col } = parseAddress(address)!;
  return wb.cell(wb.sheets[sheet], row, col)?.formula;
}

/** The result of one formula over some cells. */
const result = (text: string, values: Values = {}) => value(open(sheetOf('S', { ...values, Z99: text })), 'Z99');

/** The same numbers in every run, so a failure can be repeated. */
function randomizer(seed: number): (below: number) => number {
  return (below) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4_294_967_296) * below);
  };
}

/** Runs something that has to be quick, whatever the machine is doing. */
function quickly<T>(run: () => T, limit = 2000): T {
  const started = performance.now();
  const result = run();
  expect(performance.now() - started).toBeLessThan(limit);
  return result;
}

describe('whole columns and rows in formulas', () => {
  const table = { A1: 'Item', B1: 'Qty', C1: 'Price', A2: 'pen', B2: 2, C2: 1.5, A3: 'cup', B3: 3, C3: 4, A4: 'pen', B4: 5, C4: 1.5 };

  it('reads them, with or without a dollar sign, a sheet or spaces', () => {
    const cases: [string, unknown][] = [
      ['=SUM(B:B)', 10], ['=sum($b:$b)', 10], ['=SUM(B:C)', 17], ['=SUM(C:B)', 17], ['=SUM(B : C)', 17], ['=SUM(3:3)', 7], ['=SUM($2:4)', 17], ['=SUM(S!B:B)', 10], ["=SUM('S'!2:3)", 10.5],
      ['=COUNTA(A:C)', 12], ['=COUNTBLANK(D:D)', 1_048_576], ['=COUNTBLANK(1:1)', 16_381], ['=COUNTIF(A:A,"<>pen")', 1_048_574], ['=COUNTIFS(A:A,"pen",B:B,">2")', 1], ['=COUNTIFS(A:A,"",B:B,"")', 1_048_572],
      ['=SUMIF(A:A,"pen",B:B)', 7], ['=SUMIFS(B:B,A:A,"p*",C:C,1.5)', 7], ['=SUMPRODUCT(B:B,C:C)', 22.5], ['=AVERAGE(C:C)', 7 / 3],
      ['=VLOOKUP("cup",A:C,3,FALSE)', 4], ['=INDEX(C:C,MATCH("cup",A:A,0))', 4], ['=XLOOKUP("cup",A:A,B:B)', 3], ['=XLOOKUP("nil",A:A,B:B,"none",0,-1)', 'none'], ['=INDEX(2:2,1,1)', 'pen'], ['=TEXTJOIN(",",TRUE,A:A)', 'Item,pen,cup,pen'],
    ];
    for (const [text, expected] of cases) expect(result(text, table), text).toBe(expected);
  });

  it('does not take for one what is not', () => {
    for (const [text, expected] of [['=A:1', '#ERROR!'], ['=SUM(A:)', '#ERROR!'], ['=SUM(ZZZ:ZZZ)', '#ERROR!'], ['=SUM(0:3)', '#ERROR!'], ['=SUM(1:1048577)', '#ERROR!'], ['=SUM(1.5:3)', '#ERROR!'], ['=SUM(A:B1)', '#ERROR!']] as const) expect(result(text), text).toBe(expected);
  });

  it('follows them when columns or rows are inserted, deleted or copied', () => {
    const wb = open(sheetOf('S', { B1: 1, B2: 2, C1: 5, H1: '=SUM(B:B)', H2: '=SUM($B:C)', H3: '=SUM(1:1)', H4: '=SUM(2:$3)', H5: '=SUM(B1 : B2)' }), sheetOf('Two', { A1: '=SUM(S!B:B)+SUM(B:B)' }));
    const [sheet] = wb.sheets;
    const texts = (column: string) => [1, 2, 3, 4, 5].map((row) => formula(wb, `${column}${row}`));
    expect(value(wb, 'H1')).toBe(3);
    wb.shift(sheet, 'col', 1, 2);
    expect(texts('J')).toEqual(['=SUM(D:D)', '=SUM($D:E)', '=SUM(1:1)', '=SUM(2:$3)', '=SUM(D1 : D2)']);
    expect([formula(wb, 'A1', 1), value(wb, 'A1', 1)]).toEqual(['=SUM(S!D:D)+SUM(B:B)', 3]);
    wb.shift(sheet, 'col', 3, -1);
    expect(texts('I')).toEqual(['=SUM(#REF!)', '=SUM($D:D)', '=SUM(1:1)', '=SUM(2:$3)', '=SUM(#REF!)']);
    wb.undo();
    wb.shift(wb.sheets[0], 'row', 1, 1);
    expect(texts('J')).toEqual(['=SUM(D:D)', undefined, '=SUM($D:E)', '=SUM(1:1)', '=SUM(3:$4)']);
    expect([shiftFormula('=SUM(B:B,$B:C,1:1,$1:2)', 3, 1), shiftFormula('=SUM(A:A)', 5, -1)]).toEqual(['=SUM(C:C,$B:D,4:4,$1:5)', '=SUM(#REF!)']);
  });

  it('calculates again when any cell of them changes', () => {
    const wb = open(sheetOf('S', { A1: 1, C1: '=SUM(A:A)', C2: '=SUM(9:9)' }));
    wb.setFromInput(wb.active, 8, 0, '5', EN);
    expect([value(wb, 'C1'), value(wb, 'C2')]).toEqual([6, 5]);
    wb.setFromInput(wb.active, 700, 0, '10', EN);
    wb.clearRange(wb.active, parseRange('A1')!);
    expect(value(wb, 'C1')).toBe(15);
    // A formula inside the column it adds up reads itself.
    wb.setFromInput(wb.active, 3, 0, '=SUM(A:A)', EN);
    expect([value(wb, 'A4'), value(wb, 'C1')]).toEqual(['#CIRC!', '#CIRC!']);
  });

  it('reads sheet names in any language without quotes', () => {
    const names = ['Nómina', 'Año.2026', 'Übersicht', 'Лист1', '売上', 'النقد', 'हिन्दी'];
    const wb = open(...names.map((name, i) => sheetOf(name, { A1: i + 1 })), sheetOf('Main', Object.fromEntries(names.map((name, i) => [`A${i + 1}`, `=${name}!A1+SUM(${name.toUpperCase()}!A:A)`]))));
    expect(names.map((_, i) => value(wb, `A${i + 1}`, names.length))).toEqual([2, 4, 6, 8, 10, 12, 14]);
    wb.shift(wb.sheets[0], 'row', 0, 1);
    wb.renameSheet(wb.sheets[2], 'Kostenübersicht');
    expect([formula(wb, 'A1', 7), formula(wb, 'A3', 7)]).toEqual(['=Nómina!A2+SUM(NÓMINA!A:A)', '=Kostenübersicht!A1+SUM(Kostenübersicht!A:A)']);
    expect(result('=Señal*2')).toBe('#NAME?');
  });

  it('outlines them while a formula is typed, also before it is finished', () => {
    expect(formulaRefsLoose('=SUM(B:C,2:2,Año!A1')).toEqual([
      { sheet: undefined, top: 0, left: 1, bottom: 1_048_575, right: 2 },
      { sheet: undefined, top: 1, left: 0, bottom: 1, right: 16_383 },
      { sheet: 'Año', top: 0, left: 0, bottom: 0, right: 0 },
    ]);
  });

  it('gives over cells far apart what it gives over the same ones together', () => {
    const pick = randomizer(20261226);
    const texts = ['ab', 'AB', 'b?', 'é', 'É', 'north', '10', '', '#N/A'];
    const criteria = ['5', '">3"', '"<>5"', '"ab"', '"<>ab"', '"a*"', '"*b*"', '"?b"', '""', '"<>"', '">b"', '"é"', 'A1', 'TRUE'];
    const some = <T>(list: readonly T[]) => list[pick(list.length)];
    const column = () => some(['A', 'B', 'C']);
    const functions = [
      () => `${some(['SUM', 'AVERAGE', 'MIN', 'MAX', 'MEDIAN', 'COUNT', 'COUNTA', 'COUNTBLANK'])}(${column()}~)`,
      () => `COUNTIF(${column()}~,${some(criteria)})`,
      () => `SUMIF(${column()}~,${some(criteria)},${column()}~)`,
      () => `SUMIFS(${column()}~,${column()}~,${some(criteria)},${column()}~,${some(criteria)})`,
      () => `COUNTIFS(${column()}~,${some(criteria)},${column()}~,${some(criteria)})`,
      () => `SUMPRODUCT(${column()}~,${column()}~)`,
      () => `XLOOKUP(${some(criteria)},${column()}~,${column()}~,"none",${some([0, 1, -1, 2])},${some([1, -1])})`,
      () => `TEXTJOIN("-",TRUE,${column()}~)`,
    ];
    for (let round = 0; round < 150; round++) {
      const formulas = Array.from({ length: 12 }, () => some(functions)());
      const cells = Array.from({ length: 14 }, () => [column(), 1 + pick(9), some([() => pick(9), () => pick(9), () => some(texts), () => !!pick(2)])()] as const);
      // The rows that are far apart in one sheet are next to each other in the other.
      const build = (row: (n: number) => number) => {
        const values: Values = {};
        for (const [col, n, content] of cells) values[`${col}${row(n)}`] = content;
        const last = row(9);
        formulas.forEach((text, i) => (values[`F${i + 1}`] = '=' + text.replace(/([ABC])~/g, `$1$1:$1$${last}`)));
        return open(sheetOf('S', values));
      };
      const near = build((n) => n);
      const far = build((n) => 1 + (n - 1) * 900);
      const empty = 900 * 8 + 1 - 9;
      formulas.forEach((text, i) => {
        const [a, b] = [value(near, `F${i + 1}`), value(far, `F${i + 1}`)];
        // The empty rows between them count where empty cells do.
        if (typeof a === 'number' && typeof b === 'number' && /^COUNT(IF|IFS|BLANK)/.test(text)) expect([0, empty], text).toContain(b - a);
        else expect(b, `${text} ${JSON.stringify(cells)}`).toBe(a);
      });
    }
  });
});

describe('the work of a calculation', () => {
  it('counts the cells in use, and not the ones a range names', () => {
    const cells: Values = { A1048576: 1, XFD1: 2 };
    for (let i = 1; i <= 2000; i++) cells[`F${i}`] = `=SUM(A${i}:D1048576)`;
    cells['H1'] = `=SUM(${Array.from({ length: 500 }, (_, i) => `A${i + 1}:D1048576`).join(',')})`;
    const wb = quickly(() => open(sheetOf('S', cells), sheetOf('All', { A1: '=COUNTA(S!A:XFD)' })));
    expect([value(wb, 'F1'), value(wb, 'F2000'), value(wb, 'H1'), value(wb, 'A1', 1)]).toEqual([1, 1, 500, 2003]);
    quickly(() => wb.setFromInput(wb.sheets[0], 1_048_575, 0, '7', EN));
    expect([value(wb, 'F2000'), value(wb, 'H1')]).toEqual([7, 3500]);
  });

  it('stops the formulas past what a calculation can do, and answers with the others', () => {
    const cells: Values = {};
    for (let i = 1; i <= 60_000; i++) cells[`A${i}`] = i % 100;
    for (let i = 1; i <= 4000; i++) cells[`C${i}`] = `=MEDIAN(A${i}:A60000)`;
    cells['D1'] = '=A1+1';
    cells['D2'] = '=IFERROR(C4000,"hidden")';
    const wb = quickly(() => open(sheetOf('S', cells)), 15_000);
    expect(value(wb, 'C1')).toBe(49.5);
    expect(value(wb, 'C4000')).toBe('#NUM!');
    expect(value(wb, 'D1')).toBe(2);
    // An edit that does not touch them does not pay for them again.
    quickly(() => wb.setFromInput(wb.active, 0, 5, '=SUM(A:A)', EN));
    expect(value(wb, 'F1')).toBe(2_970_000);
  }, 40_000);

  it('keeps calculating the sheets with a formula in each of many rows', () => {
    const rows = 20_000;
    const cells: Values = {};
    for (let i = 1; i <= rows; i++) {
      Object.assign(cells, { [`A${i}`]: `c${i % 500}`, [`B${i}`]: 2, [`C${i}`]: `=SUM(B$1:B${i})`, [`D${i}`]: `=B${i}/SUM(B:B)`, [`E${i}`]: `=COUNTIF(A:A,A${i})`, [`F${i}`]: `=SUMIF(A:A,A${i},B:B)`, [`G${i}`]: `=SUM(C$1:C${i})` });
    }
    const wb = quickly(() => open(sheetOf('S', cells)), 15_000);
    expect(['C', 'D', 'E', 'F', 'G'].map((col) => value(wb, `${col}${rows}`))).toEqual([40_000, 1 / rows, 40, 80, rows * (rows + 1)]);
    quickly(() => wb.setFromInput(wb.active, 0, 1, '3', EN), 10_000);
    expect(['C', 'E', 'F', 'G'].map((col) => value(wb, `${col}${rows}`))).toEqual([40_001, 40, 80, rows * (rows + 2)]);
  }, 60_000);

  it('matches a pattern with thousands of question marks in one pass', () => {
    const cells: Values = { B1: `=COUNTIF(A1:A20,"*${'?'.repeat(4000)}x*")`, B2: `=COUNTIF(A1:A20,"*${'a?'.repeat(2000)}b*")`, B3: `=COUNTIF(A1:A21,"*${'?'.repeat(4000)}")` };
    for (let i = 1; i <= 20; i++) cells[`A${i}`] = 'a'.repeat(30_000 + i);
    cells['A21'] = 'short';
    expect(quickly(() => [1, 2, 3].map((n) => value(open(sheetOf('S', cells)), `B${n}`)))).toEqual([0, 0, 20]);
  });

  it('finds what a pattern with question marks between asterisks says', () => {
    const pick = randomizer(3);
    const letters = (n: number, from: string) => Array.from({ length: n }, () => from[pick(from.length)]).join('');
    for (let round = 0; round < 1500; round++) {
      const text = letters(pick(70), 'ab');
      const pattern = `*${letters(1 + pick(40), 'ab???')}*${letters(pick(4), 'a?')}`;
      const expected = new RegExp(`^${pattern.replace(/\*/g, '[^]*').replace(/\?/g, '[^]')}$`).test(text);
      expect(result(`=COUNTIF(A1,"${pattern}")`, { A1: text || 'c' }), `${text} ${pattern}`).toBe((text ? expected : new RegExp(`^${pattern.replace(/\*/g, '[^]*').replace(/\?/g, '[^]')}$`).test('c')) ? 1 : 0);
    }
  });
});

describe('sheets with two cells in opposite corners', () => {
  const corners = () => open(sheetOf('S', { A1: 'first', C3: 5, XFD1048576: 'last' }));

  it('writes them as CSV without the empty cells between them', () => {
    const wb = corners();
    const text = quickly(() => wb.toDelimited(wb.active, null, ',', EN));
    const lines = parseDelimited(text, ',');
    expect(lines).toHaveLength(1_048_576);
    expect([lines[0], lines[1], lines[2], lines[1_048_575].length, lines[1_048_575][16_383]]).toEqual([['first'], [''], ['', '', '5'], 16_384, 'last']);
  });

  it('refuses to write more fields than a text can hold', () => {
    const cells = Object.fromEntries(Array.from({ length: 4000 }, (_, i) => [`XFD${i * 200 + 1}`, 1]));
    const wb = open(sheetOf('S', { A1: 1, ...cells }));
    quickly(() => expect(() => wb.toDelimited(wb.active, null, ',', EN)).toThrow(RangeError));
  });

  it('copies the part of a whole sheet that has something, and all of a smaller selection', () => {
    const wb = open(sheetOf('S', { B2: 1, C4: 2 }, { rowCount: 1_048_576, columnCount: 16_384 }));
    expect(wb.copyArea(wb.active, parseRange('A1:XFD1048576')!)).toEqual(parseRange('B2:C4'));
    expect(wb.copyArea(wb.active, parseRange('A1:Z1000')!)).toEqual(parseRange('A1:Z1000'));
    const far = corners();
    expect(far.copyArea(far.active, parseRange('A1:XFD1048576')!)).toBeNull();
  });
});
