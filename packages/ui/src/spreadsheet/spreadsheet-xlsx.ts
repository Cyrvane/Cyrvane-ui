import { MAX_COLS, MAX_ROWS, cellAddress, keyPos, rangeRef } from './spreadsheet-address';
import { CyrFormulaError, formulaToXlsx } from './spreadsheet-formula';
import { type CyrWorkbook, type WbCell, type WbSheet, safeDecimals } from './spreadsheet-workbook';
import { MAX_COLUMN_WIDTH, MAX_ROW_HEIGHT } from './spreadsheet-xlsx-import';
import type { CyrSpreadsheetCellStyle } from './spreadsheet.models';

// ---------------------------------------------------------------- ZIP (stored, no compression)

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Packs files into a ZIP archive without compression, which every reader of the format accepts. */
export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // A fixed date (1980-01-01) keeps the output the same for the same input.
  const dosTime = 0;
  const dosDate = (0 << 9) | (1 << 5) | 1;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, file.data.length, true);
    local.setUint32(22, file.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, file.data);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, dosTime, true);
    entry.setUint16(14, dosDate, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, file.data.length, true);
    entry.setUint32(24, file.data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + file.data.length;
  }
  const centralSize = central.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// ---------------------------------------------------------------- workbook XML

const esc = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Control characters, halves of a pair and the two last codes are not allowed in XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|\p{Surrogate}/gu, '');

/** The errors a cell of the format can hold; the others only exist in this component. */
const FILE_ERRORS = new Set(['#DIV/0!', '#REF!', '#NAME?', '#VALUE!', '#N/A', '#NUM!']);

/**
 * The name of each sheet in the file: without the signs the format does not take, at most 31 characters, and
 * each one different from the others (upper and lower case do not count).
 */
function fileNames(sheets: readonly WbSheet[]): Map<WbSheet, string> {
  const clean = (name: string) => name.replace(/[\\/?*[\]:\u0000-\u001F\uFFFE\uFFFF]/g, ' ').replace(/^'+|'+$/g, ' ').slice(0, 31).trim() || 'Sheet';
  // The names that can be kept as they are go first, so another one is not shortened into them.
  const taken = new Set(sheets.filter((sheet) => clean(sheet.name) === sheet.name).map((sheet) => sheet.name.toLowerCase()));
  const names = new Map<WbSheet, string>();
  const used = new Set<string>();
  for (const sheet of sheets) {
    const base = clean(sheet.name);
    let name = base;
    const free = () => !used.has(name.toLowerCase()) && (name === sheet.name || !taken.has(name.toLowerCase()));
    for (let n = 2; !free(); n++) name = `${base.slice(0, 31 - ` (${n})`.length).trimEnd()} (${n})`;
    used.add(name.toLowerCase());
    names.set(sheet, name);
  }
  return names;
}

/** A CSS color as the ARGB hex the format wants; null when it cannot be read. */
function argb(color: string | undefined): string | null {
  if (!color) return null;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (hex) {
    const value = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1];
    return 'FF' + value.toUpperCase();
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(color);
  if (rgb) return 'FF' + [rgb[1], rgb[2], rgb[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  return null;
}

function numFmt(style: CyrSpreadsheetCellStyle | undefined, currencySymbol: string): { id: number; code?: string } {
  const decimals = safeDecimals(style?.decimals);
  const zeros = (n: number) => (n > 0 ? '.' + '0'.repeat(n) : '');
  switch (style?.format) {
    case 'number':
      return { id: -1, code: `#,##0${zeros(decimals ?? 2)}` };
    case 'currency':
      return { id: -1, code: `"${currencySymbol}"#,##0${zeros(decimals ?? 2)}` };
    case 'percent':
      return { id: -1, code: `0${zeros(decimals ?? 0)}%` };
    case 'date':
      return { id: 14 };
    case 'datetime':
      return { id: 22 };
    case 'text':
      return { id: 49 };
    default:
      return decimals !== undefined ? { id: -1, code: `0${zeros(decimals)}` } : { id: 0 };
  }
}

/** Builds an .xlsx file from the workbook: values, formulas, styles, widths, merges and frozen panes. */
export function workbookToXlsx(workbook: CyrWorkbook, currencySymbol = '$'): Uint8Array {
  const encoder = new TextEncoder();
  const fonts: string[] = ['<font><sz val="11"/><name val="Calibri"/></font>'];
  const fills: string[] = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  const borders: string[] = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
  const numFmts: string[] = [];
  const xfs: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  const index = (list: string[], xml: string) => {
    const at = list.indexOf(xml);
    if (at >= 0) return at;
    list.push(xml);
    return list.length - 1;
  };
  const styleIds = new Map<string, number>();
  const styleOf = (sheet: WbSheet, cell: WbCell): number => {
    // A formula without a format of its own is written with the one it is shown with: a date is not a bare number.
    const shown = cell.formula ? workbook.shownFormat(sheet, cell) : undefined;
    const style = shown?.format ? { ...cell.style, ...shown } : cell.style;
    if (!style) return 0;
    const key = JSON.stringify(style);
    const known = styleIds.get(key);
    if (known !== undefined) return known;
    const color = argb(style.color);
    const font = `<font>${style.bold ? '<b/>' : ''}${style.italic ? '<i/>' : ''}${style.strike ? '<strike/>' : ''}${style.underline ? '<u/>' : ''}<sz val="11"/>${color ? `<color rgb="${color}"/>` : ''}<name val="Calibri"/></font>`;
    const background = argb(style.background);
    const fill = background ? `<fill><patternFill patternType="solid"><fgColor rgb="${background}"/><bgColor indexed="64"/></patternFill></fill>` : fills[0];
    const b = style.borders;
    const side = (name: string, on: boolean | undefined) => (on ? `<${name} style="thin"><color rgb="FF000000"/></${name}>` : `<${name}/>`);
    const border = b ? `<border>${side('left', b.left)}${side('right', b.right)}${side('top', b.top)}${side('bottom', b.bottom)}<diagonal/></border>` : borders[0];
    const fmt = numFmt(style, currencySymbol);
    let fmtId = fmt.id;
    if (fmt.code) {
      const xml = `formatCode="${esc(fmt.code)}"`;
      const existing = numFmts.findIndex((item) => item === xml);
      fmtId = 164 + (existing >= 0 ? existing : numFmts.push(xml) - 1);
    }
    const horizontal = style.align && ['left', 'center', 'right'].includes(style.align) ? style.align : undefined;
    const align = horizontal || style.wrap ? `<alignment${horizontal ? ` horizontal="${horizontal}"` : ''}${style.wrap ? ' wrapText="1"' : ''}/>` : '';
    const xf = `<xf numFmtId="${fmtId}" fontId="${index(fonts, font)}" fillId="${index(fills, fill)}" borderId="${index(borders, border)}" xfId="0"${fmtId ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1"${align ? ' applyAlignment="1">' + align + '</xf>' : '/>'}`;
    const id = index(xfs, xf);
    styleIds.set(key, id);
    return id;
  };

  const names = fileNames(workbook.sheets);
  const nameInFile = (name: string) => {
    const sheet = workbook.sheetByName(name);
    return sheet ? names.get(sheet)! : null;
  };

  const sheetXml = (sheet: WbSheet): string => {
    const rows = new Map<number, [number, WbCell][]>();
    for (const [key, cell] of sheet.cells) {
      const { row, col } = keyPos(key);
      const list = rows.get(row) ?? [];
      list.push([col, cell]);
      rows.set(row, list);
    }
    const data: string[] = [];
    for (const row of [...rows.keys()].sort((a, b) => a - b)) {
      const height = sheet.rowHeights.get(row);
      const cells = rows
        .get(row)!
        .sort((a, b) => a[0] - b[0])
        .map(([col, cell]) => {
          const ref = cellAddress(row, col);
          const s = styleOf(sheet, cell);
          const sAttr = s ? ` s="${s}"` : '';
          const formula = cell.formula ? formulaToXlsx(cell.formula, nameInFile, !!cell.imported) : null;
          // A formula typed here that cannot be read is kept as the text it was typed with.
          const value = cell.formula ? (formula === null ? cell.formula : cell.computed ?? null) : cell.value;
          const array = cell.imported?.array;
          const fills = array ? ` t="array" ref="${rangeRef({ top: row, left: col, bottom: Math.min(MAX_ROWS, row + array[0]) - 1, right: Math.min(MAX_COLS, col + array[1]) - 1 })}"` : '';
          const f = formula === null ? '' : `<f${fills}>${esc(formula)}</f>`;
          if (value instanceof CyrFormulaError) {
            return FILE_ERRORS.has(value.code) ? `<c r="${ref}"${sAttr} t="e">${f}<v>${value.code}</v></c>` : `<c r="${ref}"${sAttr}>${f}</c>`;
          }
          if (typeof value === 'number') return Number.isFinite(value) ? `<c r="${ref}"${sAttr}>${f}<v>${value}</v></c>` : `<c r="${ref}"${sAttr}/>`;
          if (typeof value === 'boolean') return `<c r="${ref}"${sAttr} t="b">${f}<v>${value ? 1 : 0}</v></c>`;
          if (typeof value === 'string' && value !== '') {
            return formula !== null
              ? `<c r="${ref}"${sAttr} t="str">${f}<v>${esc(value)}</v></c>`
              : `<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
          }
          return `<c r="${ref}"${sAttr}>${f}</c>`;
        })
        .join('');
      data.push(`<row r="${row + 1}"${height ? ` ht="${Math.min(MAX_ROW_HEIGHT, height * 0.75).toFixed(2)}" customHeight="1"` : ''}${sheet.hiddenRows.has(row) ? ' hidden="1"' : ''}>${cells}</row>`);
    }
    const cols = [...sheet.colWidths]
      .sort((a, b) => a[0] - b[0])
      .map(([col, width]) => `<col min="${col + 1}" max="${col + 1}" width="${Math.min(MAX_COLUMN_WIDTH, Math.max(0, width - 5) / 7).toFixed(2)}" customWidth="1"/>`)
      .join('');
    const frozen = sheet.frozenRows || sheet.frozenCols;
    const pane = frozen
      ? `<pane${sheet.frozenCols ? ` xSplit="${sheet.frozenCols}"` : ''}${sheet.frozenRows ? ` ySplit="${sheet.frozenRows}"` : ''} topLeftCell="${cellAddress(sheet.frozenRows, sheet.frozenCols)}" activePane="${sheet.frozenRows && sheet.frozenCols ? 'bottomRight' : sheet.frozenRows ? 'bottomLeft' : 'topRight'}" state="frozen"/>`
      : '';
    const merges = sheet.merges.length ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((m) => `<mergeCell ref="${rangeRef(m)}"/>`).join('')}</mergeCells>` : '';
    const filter = sheet.filterRange ? `<autoFilter ref="${rangeRef(sheet.filterRange)}"/>` : '';
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheetViews><sheetView workbookViewId="0"${sheet.id === workbook.activeId ? ' tabSelected="1"' : ''}>${pane}</sheetView></sheetViews>` +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      (cols ? `<cols>${cols}</cols>` : '') +
      `<sheetData>${data.join('')}</sheetData>` +
      filter +
      merges +
      '</worksheet>'
    );
  };

  const sheets = workbook.sheets.map(sheetXml);
  const definedNames = workbook.sheets
    .map((sheet, i) => (sheet.filterRange ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(names.get(sheet)!.replace(/'/g, "''"))}'!${rangeRef(sheet.filterRange).replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : ''))
    .join('');
  const activeIndex = Math.max(0, workbook.sheets.findIndex((sheet) => sheet.id === workbook.activeId));
  const files: { name: string; text: string }[] = [
    {
      name: '[Content_Types].xml',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
        '</Types>',
    },
    {
      name: '_rels/.rels',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<bookViews><workbookView activeTab="${activeIndex}"/></bookViews><sheets>` +
        workbook.sheets.map((sheet, i) => `<sheet name="${esc(names.get(sheet)!)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
        '</sheets>' +
        (definedNames ? `<definedNames>${definedNames}</definedNames>` : '') +
        '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
        `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    ...sheets.map((text, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text })),
  ];
  // Styles last: the sheets above registered them.
  files.splice(4, 0, {
    name: 'xl/styles.xml',
    text:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (numFmts.length ? `<numFmts count="${numFmts.length}">${numFmts.map((code, i) => `<numFmt numFmtId="${164 + i}" ${code}/>`).join('')}</numFmts>` : '') +
      `<fonts count="${fonts.length}">${fonts.join('')}</fonts>` +
      `<fills count="${fills.length}">${fills.join('')}</fills>` +
      `<borders count="${borders.length}">${borders.join('')}</borders>` +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>` +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  });
  return zip(files.map((file) => ({ name: file.name, data: encoder.encode(file.text) })));
}

