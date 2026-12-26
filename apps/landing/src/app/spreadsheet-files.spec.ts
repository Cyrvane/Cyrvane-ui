import type { CyrSpreadsheetData } from '@cyrvane/ui';
import { CyrWorkbook, type WbFormat } from '@cyrvane/ui/spreadsheet/spreadsheet-workbook';
import { parseAddress } from '@cyrvane/ui/spreadsheet/spreadsheet-address';
import { workbookToXlsx, zip } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx';
import { unzip, xlsxToData } from '@cyrvane/ui/spreadsheet/spreadsheet-xlsx-import';

const EN: WbFormat = { locale: 'en-US', currency: 'USD' };
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006/relationships';

type Rows = Record<string, string>;

/** Cells of a file by address: `=A1*2 -> 10` is a formula with the value the file has for it. */
function sheetXml(cells: Rows): string {
  const rows = new Map<number, string[]>();
  for (const [address, content] of Object.entries(cells)) {
    const { row } = parseAddress(address)!;
    const [, formula, attributes = '', value] = /^=(.*?)(?: \{(.*)\})?(?: -> (.*))?$/.exec(content) ?? [];
    const result = formula === undefined ? content : value;
    const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const isText = result !== undefined && Number.isNaN(Number(result));
    const type = !isText ? '' : result.startsWith('#') ? ' t="e"' : ' t="str"';
    const cell = `<c r="${address}"${type}>${formula === undefined ? '' : `<f ${attributes}>${escape(formula)}</f>`}${result === undefined ? '' : `<v>${escape(result)}</v>`}</c>`;
    rows.set(row, [...(rows.get(row) ?? []), cell]);
  }
  return `<sheetData>${[...rows].sort((a, b) => a[0] - b[0]).map(([row, list]) => `<row r="${row + 1}">${list.join('')}</row>`).join('')}</sheetData>`;
}

/** An .xlsx file as a common program writes it, with sheets by name and any other part by its path. */
function xlsxFile(sheets: Record<string, Rows | string>, parts: Record<string, string> = {}, workbook = ''): ArrayBuffer {
  const names = Object.keys(sheets);
  const files: Record<string, string> = {
    '_rels/.rels': `<Relationships xmlns="${PACKAGE}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook ${MAIN}><sheets>${names.map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="s${i + 1}"/>`).join('')}</sheets>${workbook}</workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${PACKAGE}">${names.map((_, i) => `<Relationship Id="s${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="t" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="y" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    ...Object.fromEntries(names.map((name, i) => [`xl/worksheets/sheet${i + 1}.xml`, `<worksheet ${MAIN}>${typeof sheets[name] === 'string' ? sheets[name] : sheetXml(sheets[name] as Rows)}</worksheet>`])),
    ...parts,
  };
  const encoder = new TextEncoder();
  return zip(Object.entries(files).map(([name, text]) => ({ name, data: encoder.encode(text) }))).slice().buffer;
}

const open = async (file: ArrayBuffer) => new CyrWorkbook(await xlsxToData(file), undefined, EN);
const again = (wb: CyrWorkbook) => new CyrWorkbook(JSON.parse(JSON.stringify(wb.toData())) as CyrSpreadsheetData, undefined, EN);

/** What the cells of the first sheet show. */
function shown(wb: CyrWorkbook, ...addresses: string[]): string[] {
  return addresses.map((address) => {
    const { row, col } = parseAddress(address)!;
    return wb.display(wb.sheets[0], row, col, EN);
  });
}

function type(wb: CyrWorkbook, sheet: number, address: string, text: string): void {
  const { row, col } = parseAddress(address)!;
  wb.setFromInput(wb.sheets[sheet], row, col, text, EN);
}

/** The formulas a file has once written, with their attributes: `t="array" ref="A1": SUM(A1:A3)`. */
async function written(wb: CyrWorkbook): Promise<Record<string, string>> {
  const xml = new TextDecoder().decode((await unzip(workbookToXlsx(wb).slice().buffer)).get('xl/worksheets/sheet1.xml'));
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect(doc.querySelector('parsererror')).toBeNull();
  return Object.fromEntries(
    [...doc.querySelectorAll('f')].map((f) => [f.parentElement!.getAttribute('r')!, [...f.attributes].map((a) => `${a.name}="${a.value}"`).join(' ') + (f.attributes.length ? ': ' : '') + f.textContent]),
  );
}

describe('workbooks written by other programs', () => {
  const payroll = () =>
    xlsxFile({
      Resumen: { A1: '=Nómina!B2 -> 1500', B1: '=SUM(Nómina!B:B) -> 4500', C1: '=SUM(Nómina!$2:$3) -> 4500', D1: "=VLOOKUP(\"Leo\",'Año 2026'!$A:B,2,0) -> 7" },
      Nómina: { A1: 'Quién', B1: 'Pago', A2: 'Ana', B2: '1500', A3: 'Leo', B3: '3000' },
      'Año 2026': { A1: 'Leo', B1: '7' },
    });

  it('calculates the references to accented sheets and to whole columns and rows, and writes them back as they were', async () => {
    const wb = await open(payroll());
    expect(shown(wb, 'A1', 'B1', 'C1', 'D1')).toEqual(['1500', '4500', '4500', '7']);
    type(wb, 1, 'B4', '500');
    expect(shown(wb, 'B1', 'C1')).toEqual(['5000', '4500']);
    expect(wb.toData().sheets[0].cells['B1']).toEqual({ value: 5000, formula: '=SUM(Nómina!B:B)' });
    expect(await written(wb)).toEqual({ A1: 'Nómina!B2', B1: 'SUM(Nómina!B:B)', C1: 'SUM(Nómina!$2:$3)', D1: "VLOOKUP(\"Leo\",'Año 2026'!$A:B,2,0)" });
    expect(shown(await open(workbookToXlsx(wb).slice().buffer), 'A1', 'B1', 'C1', 'D1')).toEqual(['1500', '5000', '4500', '7']);
  });

  /** What this component does not calculate, each with the value of the file. */
  const foreign: Rows = {
    A1: '5', A2: '6', B1: '7', B2: '8',
    C1: '=_xlfn.IFS(A1>1,"yes",TRUE,"no") -> yes',
    C2: '=SUM({1,2;3,4})*A1 -> 50',
    C3: '=SUM(A1:A2*B1:B2) {t="array" ref="C3"} -> 83',
    C4: '=SUMPRODUCT((A1:A2=5)*B1:B2) -> 7',
    C5: '=_xlfn._xlws.FILTER(A1:A2,A1:A2>5) {t="array" ref="C5:C6"} -> 6',
    C7: '=[1]Rates!$B$2+A1 -> 9',
    C8: '=INDEX(A1:B2,0,2) -> 7',
    C9: '=MATCH("m*",E:E,0) -> 2',
    C10: '=IFERROR(NOPE(A1),0) -> 4',
    C11: '=NOPE(A2) -> #N/A',
    D1: '=C2+C4 -> 57',
    D2: '=SUM(1:1)-A1 -> 69',
    E2: 'melon',
  };
  const all = Object.keys(foreign).filter((address) => foreign[address].startsWith('='));
  const values = all.map((address) => foreign[address].split(' -> ')[1]);

  it('shows the values of the file for the formulas it cannot calculate, and formulas over them follow', async () => {
    const wb = await open(xlsxFile({ Main: foreign, Other: {} }));
    expect(shown(wb, ...all)).toEqual(values.map((value, i) => (all[i] === 'D2' ? '64' : value)));
    // Saved as data and opened again, they are the same.
    expect(shown(again(wb), ...all)).toEqual(shown(wb, ...all));
    // A whole calculation, as after adding a sheet, does not lose them either.
    wb.addSheet('More');
    expect(shown(wb, ...all.slice(0, 5))).toEqual(values.slice(0, 5));
  });

  it('writes every formula back as it came, calculated here or not', async () => {
    const wb = await open(xlsxFile({ Main: foreign }));
    const formulas = Object.fromEntries(all.map((address) => [address, foreign[address].slice(1).replace(/ -> .*$/, '').replace(/^(.*) \{(.*)\}$/, '$2: $1')]));
    expect(await written(wb)).toEqual(formulas);
    expect(await written(again(wb))).toEqual(formulas);
    // Also once the values are not the ones of the file any more.
    type(wb, 0, 'A1', '50');
    expect(await written(wb)).toEqual(formulas);
    expect(await written(again(wb))).toEqual(formulas);
  });

  it('shows an error, and not an old value, once a cell the formula reads changes; undoing it brings the value back', async () => {
    const wb = await open(xlsxFile({ Main: foreign }));
    const before = shown(wb, ...all);
    type(wb, 0, 'G9', 'a note somewhere else');
    expect(shown(wb, ...all)).toEqual(before);
    type(wb, 0, 'A1', '50');
    expect(shown(wb, 'C1', 'C2', 'C3', 'C4', 'C7', 'C8', 'C9', 'C10', 'D1')).toEqual(['#NAME?', '#ERROR!', '#VALUE!', '#VALUE!', '#ERROR!', '#VALUE!', '2', '#NAME?', '#ERROR!']);
    wb.undo();
    expect(shown(wb, ...all)).toEqual(before);
    wb.redo();
    expect(shown(wb, 'C1')).toEqual(['#NAME?']);
    type(wb, 0, 'A1', '5');
    expect(shown(wb, ...all)).toEqual(before);
  });

  it('moves the references of the formulas it cannot read when rows are inserted, and leaves the ones to other files', async () => {
    const wb = await open(xlsxFile({ Main: foreign }));
    wb.shift(wb.sheets[0], 'row', 0, 1);
    expect(shown(wb, 'C2', 'C3', 'C4', 'C8')).toEqual(['yes', '50', '83', '9']);
    expect(await written(wb)).toMatchObject({ C3: 'SUM({1,2;3,4})*A2', C4: 't="array" ref="C4": SUM(A2:A3*B2:B3)', C6: 't="array" ref="C6:C7": _xlfn._xlws.FILTER(A2:A3,A2:A3>5)', C8: '[1]Rates!$B$2+A2', D3: 'SUM(2:2)-A2' });
  });

  it('gives a copy of such a formula no value of its own', async () => {
    const wb = await open(xlsxFile({ Main: foreign }));
    const [sheet] = wb.sheets;
    const at = { top: 0, left: 2, bottom: 0, right: 2 };
    wb.paste(sheet, { row: 1, col: 6 }, wb.copyRange(sheet, at), { row: 0, col: 2 });
    expect([shown(wb, 'G2'), wb.cell(sheet, 1, 6)?.formula]).toEqual([['#NAME?'], '=_xlfn.IFS(E2>1,"yes",TRUE,"no")']);
    // Moved, it is the same formula.
    wb.paste(sheet, { row: 1, col: 7 }, wb.copyRange(sheet, at), { row: 0, col: 2 }, { cut: { sheet, range: at } });
    expect(shown(wb, 'H2')).toEqual(['yes']);
  });

  it('knows the cells behind the names and the tables of the file', async () => {
    const wb = await open(
      xlsxFile(
        {
          Main: { A1: '100', B1: '=A1*VAT -> 21', B2: '=SUM(Sales[Price]) -> 30', B3: '=COUNT(Sales) -> 4' },
          Data: { A1: 'Qty', B1: 'Price', C1: 'Total', A2: '1', B2: '20', C2: '=Sales[[#This Row],[Qty]]*2 -> 2', A3: '3', B3: '10', C3: '=Sales[[#This Row],[Qty]]*2 -> 6' },
          Rates: { A1: '0.21' },
        },
        {
          'xl/worksheets/_rels/sheet2.xml.rels': `<Relationships xmlns="${PACKAGE}"><Relationship Id="t" Type="${REL}/table" Target="../tables/table1.xml"/></Relationships>`,
          'xl/tables/table1.xml': `<table ${MAIN} id="1" name="Sales" displayName="Sales" ref="A1:C3"><tableColumns><tableColumn id="1" name="Qty"/><tableColumn id="2" name="Price"/><tableColumn id="3" name="Total"/></tableColumns></table>`,
        },
        '<definedNames><definedName name="vat">Rates!$A$1</definedName><definedName name="_xlnm.Print_Area" localSheetId="0">Main!$A$1</definedName></definedNames>',
      ),
    );
    const inTable = () => ['C2', 'C3'].map((address) => wb.display(wb.sheets[1], parseAddress(address)!.row, 2, EN));
    expect([shown(wb, 'B1', 'B2', 'B3'), inTable()]).toEqual([['21', '30', '4'], ['2', '6']]);
    type(wb, 2, 'A1', '0.1');
    expect(shown(wb, 'B1', 'B2')).toEqual(['#NAME?', '30']);
    wb.undo();
    // Only the formulas that read that column, or that row, stop having the value of the file.
    type(wb, 1, 'A2', '9');
    expect([shown(wb, 'B1', 'B2', 'B3'), inTable()]).toEqual([['21', '30', '#NAME?'], ['#ERROR!', '6']]);
    wb.undo();
    type(wb, 1, 'B3', '11');
    expect([shown(wb, 'B1', 'B2'), inTable()]).toEqual([['21', '#ERROR!'], ['2', '6']]);
    wb.undo();
    // The cells are followed when they move, and when their sheet changes its name.
    wb.shift(wb.sheets[2], 'row', 0, 2);
    wb.renameSheet(wb.sheets[2], 'Tipos de IVA');
    expect(shown(wb, 'B1')).toEqual(['21']);
    type(wb, 2, 'A3', '0.1');
    expect(shown(wb, 'B1')).toEqual(['#NAME?']);
    expect(await written(wb)).toMatchObject({ B1: 'A1*VAT', B2: 'SUM(Sales[Price])' });
  });

  it('keeps the values of a file that calculates formulas that read each other', async () => {
    const wb = await open(xlsxFile({ Main: { A1: '10', B1: '=A1+C1*0 -> 10', C1: '=B1/2 -> 5', D1: '=VLOOKUP(1,A:D,2,0) -> 7' } }));
    expect(shown(wb, 'B1', 'C1', 'D1')).toEqual(['10', '5', '7']);
    type(wb, 0, 'A1', '20');
    expect(shown(wb, 'B1', 'C1', 'D1')).toEqual(['#CIRC!', '#CIRC!', '#CIRC!']);
    wb.undo();
    expect(shown(wb, 'B1', 'C1', 'D1')).toEqual(['10', '5', '7']);
  });

  it('still writes as text a formula typed here that cannot be read', async () => {
    const wb = await open(xlsxFile({ Main: { A1: '=IFS2(1) -> 5' } }));
    type(wb, 0, 'A1', '=1+');
    type(wb, 0, 'A2', '=SUM({1,2})');
    type(wb, 0, 'A3', '=ifs(1,2)');
    expect(shown(wb, 'A1', 'A2', 'A3')).toEqual(['#ERROR!', '#ERROR!', '#NAME?']);
    expect(await written(wb)).toEqual({ A3: 'IFS(1,2)' });
    expect(await written(again(wb))).toEqual({ A3: 'IFS(1,2)' });
  });
});

describe('small files made to freeze the page', () => {
  /** Runs something that has to be quick, whatever the machine is doing. */
  async function quickly<T>(run: () => Promise<T>): Promise<T> {
    const started = performance.now();
    const result = await run();
    expect(performance.now() - started).toBeLessThan(3000);
    return result;
  }

  it('reads a number format of any length at once, however many cells use it', async () => {
    const formats = (code: string) => `<styleSheet ${MAIN}><numFmts><numFmt numFmtId="164" formatCode="${code}"/></numFmts><cellXfs>${'<xf numFmtId="164"/>'.repeat(20_000)}</cellXfs></styleSheet>`;
    const file = (code: string) => xlsxFile({ Main: '<sheetData><row><c s="19999"><v>1.5</v></c></row></sheetData>' }, { 'xl/styles.xml': formats(code) });
    for (const code of ['[$-'.repeat(100_000), '[Red'.repeat(100_000), '&quot;'.repeat(100_001), `[$-409]0.0${'0'.repeat(200_000)}`]) await quickly(() => open(file(code)));
    expect(shown(await open(file('[$-409]#,##0.000')), 'A1')).toEqual(['1.500']);
  });

  it('reads texts inside texts once', async () => {
    const nested = `<si>${'<t>'.repeat(300)}${'a'.repeat(50_000)}${'</t>'.repeat(300)}</si>`;
    const strings = `<sst ${MAIN}>${nested.repeat(40)}<si><t>plain</t></si><si><r><t>two </t></r><rPh sb="0" eb="1"><t>no</t></rPh><r><rPr><b/></rPr><t>runs</t></r></si></sst>`;
    const file = xlsxFile({ Main: '<sheetData><row><c t="s"><v>0</v></c><c t="s"><v>40</v></c><c t="s"><v>41</v></c><c t="inlineStr"><is><r><t>in</t></r><t>line</t></is></c></row></sheetData>' }, { 'xl/sharedStrings.xml': strings });
    const wb = await quickly(() => open(file));
    expect(wb.value(wb.sheets[0], 0, 0)).toHaveLength(32_767);
    expect(shown(wb, 'B1', 'C1', 'D1')).toEqual(['plain', 'two runs', 'inline']);
  });

  it('refuses a file with more tags than it can read, before reading them', async () => {
    // Stored without compression here; compressed, it takes some 40 KB.
    const file = xlsxFile({ Main: `<sheetData><row>${'<c/>'.repeat(10_100_000)}</row></sheetData>` });
    await quickly(() => expect(xlsxToData(file)).rejects.toThrow('too many cells'));
  }, 30_000);

  it('refuses a file that grows past what it can read once inflated', async () => {
    const part = new Uint8Array(65 * 1024 * 1024);
    const file = zip([{ name: 'xl/a.xml', data: part }, { name: 'xl/b.xml', data: part }]).buffer as ArrayBuffer;
    await quickly(() => expect(unzip(file)).rejects.toThrow('too large'));
    // The parts that are not read, such as pictures, do not count.
    expect((await unzip(file, (name) => name === 'xl/a.xml')).size).toBe(1);
  }, 30_000);
});
