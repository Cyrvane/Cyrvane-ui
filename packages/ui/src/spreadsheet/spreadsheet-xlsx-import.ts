import { type CyrCellRange, MAX_COLS, MAX_ROWS, cellAddress, columnName, parseAddress, parseRange, rangeRef } from './spreadsheet-address';
import { dateSerial, formulaFromXlsx, formulaNames, formulaRefsLoose, shiftFormula } from './spreadsheet-formula';
import { MAX_DECIMALS } from './spreadsheet-workbook';
import type {
  CyrSpreadsheetCell,
  CyrSpreadsheetCellStyle,
  CyrSpreadsheetData,
  CyrSpreadsheetSheet,
} from './spreadsheet.models';

// ---------------------------------------------------------------- ZIP

/** The most a file may hold once inflated: a small archive can be made to expand without end. */
const MAX_INFLATED_BYTES = 128 * 1024 * 1024;

/**
 * Reads the files of a ZIP archive. Compressed entries are inflated with the browser's own decompressor.
 * Only the entries `wanted` accepts are read (all of them by default), and never more than
 * 128 MB in all: a bigger archive is refused.
 */
export async function unzip(data: ArrayBuffer, wanted: (name: string) => boolean = () => true): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(data);
  const view = new DataView(data);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('Not a ZIP file');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const files = new Map<string, Uint8Array>();
  const budget = { left: MAX_INFLATED_BYTES };
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('Broken ZIP directory');
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const offset = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    at += 46 + nameLength + extraLength + commentLength;
    if (!wanted(name)) continue;
    const raw = bytes.subarray(start, start + size);
    if (method === 0) {
      budget.left -= raw.length;
      if (budget.left < 0) throw new Error('The archive is too large');
      files.set(name, raw);
    } else if (method === 8) files.set(name, await inflate(raw, budget));
  }
  return files;
}

/** Inflates an entry piece by piece, and stops as soon as the archive goes over its budget. */
async function inflate(raw: Uint8Array, budget: { left: number }): Promise<Uint8Array> {
  const reader = new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    budget.left -= value.length;
    if (budget.left < 0) {
      await reader.cancel();
      throw new Error('The archive is too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

// ---------------------------------------------------------------- XML helpers

/**
 * The most tags a file may have, some two million cells with a value. What reading a file takes depends on them and
 * not on its size, because a tag can be of four letters.
 */
const MAX_TAGS = 10_000_000;

/** Reads the parts of an archive as documents, and stops before one that would go over the limit of tags. */
class XmlParts {
  private tagsLeft = MAX_TAGS;

  constructor(private readonly files: Map<string, Uint8Array>) {}

  read(path: string): Document | null {
    const file = this.files.get(path.replace(/^\//, ''));
    if (!file) return null;
    // Every tag starts with this sign, which a text can only have written in another way.
    for (let i = 0; i < file.length; i++) if (file[i] === 0x3c) this.tagsLeft--;
    if (this.tagsLeft < 0) throw new Error('The file has too many cells');
    return new DOMParser().parseFromString(new TextDecoder().decode(file), 'application/xml');
  }
}

function all(parent: Document | Element, name: string): Element[] {
  return Array.from(parent.getElementsByTagNameNS('*', name));
}

function first(parent: Document | Element, name: string): Element | null {
  return parent.getElementsByTagNameNS('*', name)[0] ?? null;
}

function own(parent: Element, name: string): Element[] {
  return Array.from(parent.children).filter((child) => child.localName === name);
}

/** The most characters a cell holds in the format; one text of the file can be in thousands of cells. */
const MAX_CELL_TEXT = 32_767;

/** The text of a string item, joining its formatted runs: only the texts that are in their place, since one inside another would be read twice. */
function text(element: Element): string {
  let out = '';
  for (const child of element.children) {
    const texts = child.localName === 't' ? [child] : child.localName === 'r' ? own(child, 't') : [];
    for (const item of texts) out += item.textContent ?? '';
    if (out.length >= MAX_CELL_TEXT) break;
  }
  return out.slice(0, MAX_CELL_TEXT);
}

/** An ARGB color as CSS; pure black and white are left out so the theme decides (and dark mode stays readable). */
function color(element: Element | null): string | undefined {
  const rgb = element?.getAttribute('rgb');
  if (!rgb || rgb.length < 6) return undefined;
  const hex = rgb.slice(-6).toLowerCase();
  if (hex === '000000' || hex === 'ffffff') return undefined;
  return `#${hex}`;
}

// ---------------------------------------------------------------- styles

const DATE_FORMATS = new Set([14, 15, 16, 17, 27, 30, 36, 50, 57]);
const DATETIME_FORMATS = new Set([18, 19, 20, 21, 22, 45, 46, 47]);

type NumberFormat = Pick<CyrSpreadsheetCellStyle, 'format' | 'decimals'>;

/** The most characters a number format has in the format; past it the patterns that read one could take forever. */
const MAX_FORMAT_CODE = 255;

/** Reads a format code, such as `#,##0.00`, `[$-409]d-mmm-yy` or `[Red]0%`: its first section, without texts, colors or conditions. */
function formatOfCode(code: string): NumberFormat {
  // `[$€-2]` is a currency; `[$-409]` only says the language of a date.
  const money = /[$€£¥]|\[\$[^\]-]/.test(code.replace(/\[\$-[^\]]*\]/g, ''));
  const clean = code
    .replace(/"[^"]*"/g, '')
    .replace(/[\\_*]./g, '')
    // The brackets that stay are the ones of a length of time: [h]:mm.
    .replace(/\[(?!(?:h+|m+|s+)\])[^\]]*\]/gi, '')
    .split(';')[0];
  const places = /\.([0#?]+)/.exec(clean);
  const decimals = places ? Math.min(MAX_DECIMALS, places[1].length) : 0;
  if (clean.includes('%')) return { format: 'percent', decimals };
  if (money) return { format: 'currency', decimals };
  const date = clean.replace(/general/gi, '').replace(/am\/pm|a\/p/gi, 'h');
  if (/[ydmhs]/i.test(date)) return { format: /[hs]/i.test(date) ? 'datetime' : 'date' };
  if (clean.trim() === '@') return { format: 'text' };
  if (/[#0?]/.test(clean)) return { format: 'number', decimals };
  return {};
}

/** Whether a format shows a day, and not only a time: those dates move with the first day of the file. */
function showsDay(id: number, code: string | undefined): boolean {
  if (code === undefined) return DATE_FORMATS.has(id) || id === 22;
  const { format } = formatOfCode(code);
  return format === 'date' || (format === 'datetime' && /[yd]/i.test(code.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')));
}

function formatOf(id: number, code: string | undefined): NumberFormat {
  if (code !== undefined) return formatOfCode(code);
  if (id === 1) return { format: 'number', decimals: 0 };
  if (id === 2 || id === 4) return { format: 'number', decimals: 2 };
  if (id === 3) return { format: 'number', decimals: 0 };
  if (id >= 5 && id <= 8) return { format: 'currency', decimals: id >= 7 ? 2 : 0 };
  if (id === 9) return { format: 'percent', decimals: 0 };
  if (id === 10) return { format: 'percent', decimals: 2 };
  if (id === 44) return { format: 'currency', decimals: 2 };
  if (DATE_FORMATS.has(id)) return { format: 'date' };
  if (DATETIME_FORMATS.has(id)) return { format: 'datetime' };
  if (id === 49) return { format: 'text' };
  return {};
}

/** The style of a cell, and whether its number is a day. */
interface CellFormat {
  style: CyrSpreadsheetCellStyle | undefined;
  day: boolean;
}

/** The most cell styles of the format; the cells with another one have none. */
const MAX_CELL_STYLES = 65_536;

/** What a font of the file gives to a cell. */
function fontStyle(font: Element): CyrSpreadsheetCellStyle {
  const style: CyrSpreadsheetCellStyle = {};
  const flag = (name: string) => {
    const element = own(font, name)[0];
    return !!element && element.getAttribute('val') !== '0' && element.getAttribute('val') !== 'false' && element.getAttribute('val') !== 'none';
  };
  if (flag('b')) style.bold = true;
  if (flag('i')) style.italic = true;
  if (flag('u')) style.underline = true;
  if (flag('strike')) style.strike = true;
  const textColor = color(own(font, 'color')[0] ?? null);
  if (textColor) style.color = textColor;
  return style;
}

function fillStyle(fill: Element): CyrSpreadsheetCellStyle {
  const pattern = first(fill, 'patternFill');
  const background = pattern?.getAttribute('patternType') === 'solid' ? color(first(pattern, 'fgColor')) : undefined;
  return background ? { background } : {};
}

function borderStyle(border: Element): CyrSpreadsheetCellStyle {
  const sides = (['top', 'right', 'bottom', 'left'] as const).filter((name) => own(border, name)[0]?.getAttribute('style'));
  return sides.length ? { borders: Object.fromEntries(sides.map((name) => [name, true])) } : {};
}

/** Reads each part of the styles once, whatever the number of cell styles that name it. */
function once<K, V>(read: (key: K) => V): (key: K) => V {
  const known = new Map<K, V>();
  return (key) => {
    if (!known.has(key)) known.set(key, read(key));
    return known.get(key)!;
  };
}

function readStyles(doc: Document | null): CellFormat[] {
  if (!doc) return [];
  const codes = new Map(all(doc, 'numFmt').map((fmt) => [Number(fmt.getAttribute('numFmtId')), fmt.getAttribute('formatCode')?.slice(0, MAX_FORMAT_CODE) ?? '']));
  const part = (name: string, list: string, read: (element: Element) => CyrSpreadsheetCellStyle) => {
    const elements = all(doc, name).filter((element) => element.parentElement?.localName === list);
    return once((id: number) => (elements[id] ? read(elements[id]) : {}));
  };
  const font = part('font', 'fonts', fontStyle);
  const fill = part('fill', 'fills', fillStyle);
  const border = part('border', 'borders', borderStyle);
  const format = once((id: number) => ({ ...formatOf(id, codes.get(id)) }));
  const day = once((id: number) => showsDay(id, codes.get(id)));
  const xfs = first(doc, 'cellXfs');
  if (!xfs) return [];
  return own(xfs, 'xf').slice(0, MAX_CELL_STYLES).map((xf) => {
    const id = (name: string) => Number(xf.getAttribute(name) ?? 0);
    const numFmt = id('numFmtId');
    const style: CyrSpreadsheetCellStyle = { ...format(numFmt), ...font(id('fontId')), ...fill(id('fillId')), ...border(id('borderId')) };
    const alignment = own(xf, 'alignment')[0];
    const horizontal = alignment?.getAttribute('horizontal');
    if (horizontal === 'left' || horizontal === 'center' || horizontal === 'right') style.align = horizontal;
    if (alignment?.getAttribute('wrapText') === '1' || alignment?.getAttribute('wrapText') === 'true') style.wrap = true;
    return { style: Object.keys(style).length ? style : undefined, day: day(numFmt) };
  });
}

// ---------------------------------------------------------------- workbook

/** The largest column width, in characters, and row height, in points, of the format. */
export const MAX_COLUMN_WIDTH = 255;
export const MAX_ROW_HEIGHT = 409.5;

/** The most characters the shared formulas of a file can take once written in each of their cells, with the cells behind their names. */
const MAX_SHARED_FORMULAS = 16 * 1024 * 1024;
/** Formulas up to this length do not count: a sheet has them in each of its rows, and the limit is for the long ones. */
const SHORT_FORMULA = 100;

/** Days between the first day of the files that count from 1904 and the one of the others. */
const DAYS_TO_1904 = 1462;

/** A number of the file inside some limits, or null: the file can hold any number, or none at all. */
function bounded(text: string | null, min: number, max: number): number | null {
  const n = text === null || text.trim() === '' ? NaN : Number(text);
  return Number.isNaN(n) || n < min ? null : Math.min(max, n);
}

/** A row or column number of the file, from 1; null when it is not one. */
function position(text: string | null, max: number): number | null {
  const n = Number(text);
  return text !== null && Number.isInteger(n) && n >= 1 && n <= max ? n : null;
}

/** An ISO date as a serial number, or null. */
function isoSerial(text: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?Z?$/.exec(text.trim());
  if (!match) return null;
  const [year, month, day, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return dateSerial(year, month - 1, day, hours, minutes, seconds);
}

function resolve(base: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/').slice(0, -1);
  for (const piece of target.split('/')) {
    if (piece === '..') parts.pop();
    else if (piece !== '.') parts.push(piece);
  }
  return parts.join('/');
}

function relationships(parts: XmlParts, path: string): Map<string, string> {
  const folder = path.split('/').slice(0, -1).join('/');
  const name = path.split('/').pop();
  const doc = parts.read(`${folder}/_rels/${name}.rels`);
  const map = new Map<string, string>();
  for (const rel of doc ? all(doc, 'Relationship') : []) map.set(rel.getAttribute('Id') ?? '', resolve(path, rel.getAttribute('Target') ?? ''));
  return map;
}

/**
 * Reads an .xlsx file into spreadsheet data: values, formulas, number formats, text styles, colors,
 * borders, alignment, column widths, row heights, merged cells, frozen panes and filters. Charts, pictures,
 * comments and conditional formats are left out.
 */
export async function xlsxToData(file: ArrayBuffer): Promise<CyrSpreadsheetData> {
  // Only the parts a workbook is read from; pictures and other media are left compressed.
  const parts = new XmlParts(await unzip(file, (name) => /\.(xml|rels)$/i.test(name)));
  const root = parts.read('_rels/.rels');
  const workbookPath =
    (root && all(root, 'Relationship').find((rel) => rel.getAttribute('Type')?.endsWith('/officeDocument'))?.getAttribute('Target')?.replace(/^\//, '')) ||
    'xl/workbook.xml';
  const workbook = parts.read(workbookPath);
  if (!workbook) throw new Error('No workbook');
  const rels = relationships(parts, workbookPath);
  const relType = (suffix: string) => {
    const doc = parts.read(`${workbookPath.split('/').slice(0, -1).join('/')}/_rels/${workbookPath.split('/').pop()}.rels`);
    const rel = doc ? all(doc, 'Relationship').find((item) => item.getAttribute('Type')?.endsWith(suffix)) : undefined;
    return rel ? resolve(workbookPath, rel.getAttribute('Target') ?? '') : null;
  };
  const sharedPath = relType('/sharedStrings');
  const shared = sharedPath ? parts.read(sharedPath) : null;
  const strings = shared ? own(shared.documentElement, 'si').map(text) : [];
  const stylesPath = relType('/styles');
  const styles = readStyles(stylesPath ? parts.read(stylesPath) : null);
  const activeTab = Number(first(workbook, 'workbookView')?.getAttribute('activeTab') ?? 0);
  const from1904 = first(workbook, 'workbookPr')?.getAttribute('date1904');
  const context: ReadContext = {
    strings,
    styles,
    firstDay: from1904 === '1' || from1904 === 'true' ? DAYS_TO_1904 : 0,
    sharedLeft: MAX_SHARED_FORMULAS,
    places: new Map(),
  };

  const sheets: CyrSpreadsheetSheet[] = [];
  const read = new Set<string>();
  const entries: { name: string; path: string; index: number }[] = [];
  all(workbook, 'sheet').forEach((entry, index) => {
    const id = entry.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') ?? entry.getAttribute('r:id') ?? '';
    const path = rels.get(id);
    // Each sheet has a part of its own: a file that names one part thousands of times would take thousands of times its size.
    if (!path || read.has(path)) return;
    read.add(path);
    entries.push({ name: entry.getAttribute('name') ?? `Sheet${index + 1}`, path, index });
  });
  for (const { name, path } of entries) readTables(parts, path, name, read, context.places);
  readNames(workbook, context.places);
  for (const { name, path, index } of entries) {
    const doc = parts.read(path);
    if (doc) sheets.push(readSheet(doc, `xlsx-${index + 1}`, name, index, context));
  }
  if (!sheets.length) throw new Error('No sheets');
  return { sheets, activeSheet: (sheets[Math.min(activeTab, sheets.length - 1)] ?? sheets[0]).id };
}

const PLAIN_FORMULA: CyrSpreadsheetCell['imported'] = {};

/** An array formula, with the rows and columns of the range it fills. */
function arrayFormula(ref: string | null): CyrSpreadsheetCell['imported'] {
  const range = parseRange(ref ?? '');
  return { array: range ? [range.bottom - range.top + 1, range.right - range.left + 1] : [1, 1] };
}

/** What the sheets of a file share. */
interface ReadContext {
  strings: string[];
  styles: CellFormat[];
  /** Days to add to the dates of the file. */
  firstDay: number;
  /** Characters left for the shared formulas. */
  sharedLeft: number;
  /** The cells behind the names and the tables of the file, by name; `2:rate` is a name of the third sheet only. */
  places: Map<string, Place[]>;
}

/** Some cells a name stands for: a reference, or a table, which can be read by rows and by columns. */
interface Place {
  sheet?: string;
  range: CyrCellRange;
  /** The place of each column of a table, by its title. */
  columns?: Map<string, number>;
}

/** The most cells of names and tables kept for one formula. */
const MAX_READS = 50;

/** Reads where the tables of a sheet are. */
function readTables(parts: XmlParts, path: string, sheet: string, read: Set<string>, places: ReadContext['places']): void {
  for (const target of relationships(parts, path).values()) {
    if (read.has(target) || !/\/tables\/[^/]+\.xml$/i.test(target)) continue;
    read.add(target);
    const table = parts.read(target)?.documentElement;
    const range = parseRange(table?.getAttribute('ref') ?? '');
    const name = table?.getAttribute('displayName') ?? table?.getAttribute('name');
    if (!table || !range || !name) continue;
    const columns = new Map(all(table, 'tableColumn').map((column, i) => [(column.getAttribute('name') ?? '').toLowerCase(), i]));
    places.set(name.toLowerCase(), [{ sheet, range, columns }]);
  }
}

/** Reads the cells the names of a workbook stand for; the ones the format keeps for itself start with `_xlnm.`. */
function readNames(workbook: Document, places: ReadContext['places']): void {
  for (const element of all(workbook, 'definedName')) {
    const name = element.getAttribute('name') ?? '';
    const only = element.getAttribute('localSheetId');
    if (!name || name.startsWith('_xlnm.')) continue;
    const refs = formulaRefsLoose(`=${element.textContent ?? ''}`).slice(0, MAX_READS);
    places.set((only === null ? '' : `${only}:`) + name.toLowerCase(), refs.map(({ sheet, ...range }) => ({ sheet, range })));
  }
}

/** The cells a formula reads through names and tables, as references; undefined when there are none. */
function placesRead(formula: string, row: number, sheetIndex: number, context: ReadContext): string[] | undefined {
  const { places } = context;
  if (!places.size) return undefined;
  const reads = new Set<string>();
  for (const { name, part } of formulaNames(formula)) {
    const key = name.toLowerCase();
    // What is in brackets after a table: the titles of some columns, and `#This Row` for the row of the formula. A sign before a character makes it part of the title.
    const words = Array.from(part.matchAll(/\[((?:[^[\]']|'.)+)\]/g), (match) => match[1].replace(/'(.)/g, '$1').toLowerCase());
    for (const { sheet, range, columns } of places.get(`${sheetIndex}:${key}`) ?? places.get(key) ?? []) {
      const area = { ...range };
      const named = words.flatMap((word) => columns?.get(word) ?? []);
      if (named.length) (area.left = range.left + Math.min(...named)), (area.right = range.left + Math.max(...named));
      if (words.includes('#this row') && row >= range.top && row <= range.bottom) (area.top = row), (area.bottom = row);
      if (sheet !== undefined && reads.size < MAX_READS) reads.add(`'${sheet.replace(/'/g, "''")}'!${rangeRef(area)}`);
    }
  }
  for (const ref of reads) context.sharedLeft -= ref.length;
  return reads.size && context.sharedLeft >= 0 ? [...reads] : undefined;
}

function readSheet(doc: Document, id: string, name: string, sheetIndex: number, context: ReadContext): CyrSpreadsheetSheet {
  const { strings, styles } = context;
  const cells: Record<string, CyrSpreadsheetCell> = {};
  const masters = new Map<string, { formula: string; row: number; col: number }>();
  const rowHeights: Record<number, number> = {};
  let maxRow = 0;
  let maxCol = 0;
  let rowNumber = 0;
  for (const row of all(doc, 'row')) {
    // The position of a row or a cell can be left out: it is the one after the last.
    const number = row.hasAttribute('r') ? position(row.getAttribute('r'), MAX_ROWS) : rowNumber + 1;
    if (number === null || number > MAX_ROWS) continue;
    rowNumber = number;
    const height = row.getAttribute('customHeight') === '1' ? bounded(row.getAttribute('ht'), 0, MAX_ROW_HEIGHT) : null;
    if (height !== null) rowHeights[rowNumber] = Math.round(height / 0.75);
    let next = { row: rowNumber - 1, col: 0 };
    for (let c = row.firstElementChild; c; c = c.nextElementSibling) {
      if (c.localName !== 'c') continue;
      const address = c.getAttribute('r');
      const pos = address === null ? next : parseAddress(address);
      if (!pos || pos.col >= MAX_COLS) continue;
      next = { row: pos.row, col: pos.col + 1 };
      const type = c.getAttribute('t') ?? 'n';
      let v: Element | undefined;
      let f: Element | undefined;
      for (let child = c.firstElementChild; child; child = child.nextElementSibling) {
        if (child.localName === 'v') v ??= child;
        else if (child.localName === 'f') f ??= child;
      }
      const raw = v?.textContent?.slice(0, MAX_CELL_TEXT) ?? null;
      const format = styles[Number(c.getAttribute('s') ?? 0)];
      const cell: CyrSpreadsheetCell = {};
      let isoDate = false;
      if (type === 's' && raw !== null) cell.value = strings[Number(raw)] ?? '';
      else if (type === 'inlineStr') cell.value = text(own(c, 'is')[0] ?? c);
      else if (type === 'b') cell.value = raw === '1' || raw === 'true';
      else if (type === 'str' || type === 'e') cell.value = raw ?? '';
      else if (type === 'd' && raw !== null) {
        const serial = isoSerial(raw);
        isoDate = serial !== null;
        cell.value = serial ?? raw;
      } else if (raw !== null && raw !== '') {
        const n = Number(raw);
        cell.value = Number.isFinite(n) ? n + (format?.day ? context.firstDay : 0) : raw;
      }
      if (f) {
        const si = f.getAttribute('si');
        const body = f.textContent ?? '';
        if (body) {
          cell.formula = '=' + formulaFromXlsx(body);
          if (f.getAttribute('t') === 'shared' && si !== null) masters.set(si, { formula: cell.formula, ...pos });
        } else if (si !== null && masters.has(si)) {
          const master = masters.get(si)!;
          context.sharedLeft -= Math.max(0, master.formula.length - SHORT_FORMULA);
          // Past the limit a cell keeps the value the file has for it.
          if (context.sharedLeft >= 0) cell.formula = shiftFormula(master.formula, pos.row - master.row, pos.col - master.col);
        }
        // The first calculation takes it from the ones that can be calculated.
        if (cell.formula) {
          cell.imported = f.getAttribute('t') === 'array' ? arrayFormula(f.getAttribute('ref')) : PLAIN_FORMULA;
          const reads = placesRead(cell.formula, pos.row, sheetIndex, context);
          if (reads) cell.imported = { ...cell.imported, reads };
        }
      }
      if (format?.style) cell.style = format.style;
      if (isoDate && !cell.style?.format) cell.style = { ...cell.style, format: Number.isInteger(cell.value) ? 'date' : 'datetime' };
      if (cell.value === undefined && !cell.formula && !cell.style) continue;
      cells[cellAddress(pos.row, pos.col)] = cell;
      maxRow = Math.max(maxRow, pos.row);
      maxCol = Math.max(maxCol, pos.col);
    }
  }
  const columnWidths: Record<string, number> = {};
  let columnsLeft = MAX_COLS;
  for (const col of all(doc, 'col')) {
    const width = bounded(col.getAttribute('width'), 0, MAX_COLUMN_WIDTH);
    if (!width || col.getAttribute('customWidth') === '0') continue;
    const min = position(col.getAttribute('min'), MAX_COLS);
    if (min === null) continue;
    const max = Math.min(bounded(col.getAttribute('max'), min, MAX_COLS) ?? min, min + 200);
    // Columns are not repeated in a file; one that repeats them does not get more than a sheet has.
    for (let i = min; i <= max && columnsLeft > 0; i++, columnsLeft--) columnWidths[columnName(i - 1)] = Math.round(width * 7 + 5);
  }
  const pane = first(doc, 'pane');
  const frozen = pane?.getAttribute('state') === 'frozen' || pane?.getAttribute('state') === 'frozenSplit';
  const merges = all(doc, 'mergeCell')
    .map((merge) => merge.getAttribute('ref') ?? '')
    .filter((ref) => parseRange(ref));
  const filter = first(doc, 'autoFilter')?.getAttribute('ref') ?? undefined;
  const frozenLines = (name: string, max: number) => (frozen ? Math.round(bounded(pane!.getAttribute(name), 0, max - 1) ?? 0) : 0);
  const frozenRows = frozenLines('ySplit', MAX_ROWS);
  const frozenColumns = frozenLines('xSplit', MAX_COLS);
  return {
    id,
    name,
    cells,
    rowCount: Math.max(1000, maxRow + 50),
    columnCount: Math.max(26, maxCol + 5),
    ...(Object.keys(columnWidths).length ? { columnWidths } : {}),
    ...(Object.keys(rowHeights).length ? { rowHeights } : {}),
    ...(frozenRows ? { frozenRows } : {}),
    ...(frozenColumns ? { frozenColumns } : {}),
    ...(merges.length ? { merges } : {}),
    ...(filter && parseRange(filter) ? { filterRange: filter } : {}),
  };
}
