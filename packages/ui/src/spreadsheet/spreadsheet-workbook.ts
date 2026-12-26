import {
  type CyrCellRange,
  MAX_COLS,
  MAX_ROWS,
  cellAddress,
  cellKey,
  columnIndex,
  columnName,
  keyPos,
  normalizeRange,
  parseAddress,
  parseRange,
  rangeContains,
  rangeRef,
  rangesIntersect,
  shiftSpan,
} from './spreadsheet-address';
import {
  CyrFormulaError,
  type CyrScalar,
  adjustFormula,
  dateSerial,
  formulaInputs,
  formulaReturnsDate,
  parseFormula,
  renameSheetInFormula,
  serialToDate,
  shiftFormula,
} from './spreadsheet-formula';
import { CyrRecalculation } from './spreadsheet-recalc';
import { cleanNumber, textOrder } from './spreadsheet-values';
import { cyrEscapeCsvFormula } from '../utils/csv';
import type {
  CyrSpreadsheetCell,
  CyrSpreadsheetCellChange,
  CyrSpreadsheetCellStyle,
  CyrSpreadsheetConditionalFormat,
  CyrSpreadsheetData,
  CyrSpreadsheetSheet,
  CyrSpreadsheetValidation,
  CyrSpreadsheetValue,
} from './spreadsheet.models';

/** A cell as the workbook keeps it. Never mutated: a change replaces the object. */
export interface WbCell {
  /** What the user entered, as a value (formulas keep their last result in `computed`). */
  value: CyrScalar;
  formula?: string;
  style?: CyrSpreadsheetCellStyle;
  readonly?: boolean;
  validation?: CyrSpreadsheetValidation;
  computed?: CyrScalar;
  /** The formula is of an .xlsx file and cannot be calculated here: `value` is the one the file has for it. */
  imported?: CyrSpreadsheetCell['imported'];
  /** What the cells it reads held then: see `CyrRecalculation`. */
  inputs?: number | null;
}

export interface WbSheet {
  id: string;
  name: string;
  cells: Map<number, WbCell>;
  rowCount: number;
  colCount: number;
  colWidths: Map<number, number>;
  rowHeights: Map<number, number>;
  frozenRows: number;
  frozenCols: number;
  merges: CyrCellRange[];
  conditional: CyrSpreadsheetConditionalFormat[];
  filterRange: CyrCellRange | null;
  /** Shown values per filtered column, as `filterKey` writes them. */
  filters: Map<number, Set<string>>;
  /** Rows hidden by the filters, recomputed after each change. */
  hiddenRows: Set<number>;
}

type SheetMeta = Omit<WbSheet, 'cells' | 'hiddenRows'>;

interface UndoEntry {
  cells: { sheet: string; key: number; before: WbCell | undefined; after: WbCell | undefined }[];
  metaBefore: SheetMeta[];
  metaAfter: SheetMeta[];
  activeBefore: string;
  activeAfter: string;
}

export interface WbFormat {
  locale: string | undefined;
  currency: string;
}

/** Cells to paste, with the rows they came from when a filter hid some in between. */
export interface WbOrigin {
  row: number;
  col: number;
  rows?: readonly number[];
}

export const DEFAULT_ROWS = 1000;
export const DEFAULT_COLS = 26;
export { MAX_COLS, MAX_ROWS };

/** The largest size of a row or a column, in pixels, and the most decimals a number shows. */
const MAX_LINE_SIZE = 5000;
export const MAX_DECIMALS = 30;
/** The most fields written as text: two cells in opposite corners of a sheet would ask for thousands of millions. */
const MAX_FIELDS = 50_000_000;
/** Past this many cells, only the part of a selection with something in it is copied. */
const MAX_COPIED = 5_000_000;
/** The most merged cells read from data; each one is looked at when the cells are drawn. */
const MAX_MERGES = 50_000;

let nextSheetId = 0;

/** A whole number inside some limits, whatever the data holds; `fallback` when it is not a number. */
function whole(value: unknown, min: number, max: number, fallback: number): number {
  const n = Math.trunc(Number(value ?? NaN));
  return Number.isNaN(n) ? fallback : Math.max(min, Math.min(max, n));
}

/** A size in pixels, or null when the data does not hold one. */
function lineSize(value: unknown): number | null {
  const n = Number(value);
  return value !== null && Number.isFinite(n) && n >= 0 ? Math.min(MAX_LINE_SIZE, n) : null;
}

/** What the data says of a formula of a file, with a size that fits in a sheet. */
function readImported({ array, reads }: NonNullable<CyrSpreadsheetCell['imported']>): CyrSpreadsheetCell['imported'] {
  if (!array && !reads) return PLAIN_IMPORTED;
  return {
    ...(Array.isArray(array) ? { array: [whole(array[0], 1, MAX_ROWS, 1), whole(array[1], 1, MAX_COLS, 1)] } : {}),
    ...(Array.isArray(reads) ? { reads: reads.filter((ref) => typeof ref === 'string') } : {}),
  };
}

const PLAIN_IMPORTED: CyrSpreadsheetCell['imported'] = {};

/** The merged ranges of the data that can be drawn: inside the sheet and without overlaps, which other spreadsheets do not allow either. */
function readMerges(refs: readonly string[], rowCount: number, colCount: number): CyrCellRange[] {
  const ranges = refs
    .slice(0, MAX_MERGES)
    .map((ref) => (typeof ref === 'string' ? parseRange(ref) : null))
    .filter((r): r is CyrCellRange => r !== null && r.top < rowCount && r.left < colCount)
    .map((r) => ({ ...r, bottom: Math.min(r.bottom, rowCount - 1), right: Math.min(r.right, colCount - 1) }))
    .filter((r) => r.top !== r.bottom || r.left !== r.right);
  if (ranges.length < 2) return ranges;
  // From top to bottom, each one is compared only with those that still reach its row.
  const kept = new Set<CyrCellRange>();
  let open: CyrCellRange[] = [];
  for (const range of [...ranges].sort((a, b) => a.top - b.top)) {
    open = open.filter((other) => other.bottom >= range.top);
    if (open.some((other) => rangesIntersect(other, range))) continue;
    open.push(range);
    kept.add(range);
  }
  return ranges.filter((range) => kept.has(range));
}

function cloneMeta(sheet: WbSheet | SheetMeta): SheetMeta {
  return {
    id: sheet.id,
    name: sheet.name,
    rowCount: sheet.rowCount,
    colCount: sheet.colCount,
    colWidths: new Map(sheet.colWidths),
    rowHeights: new Map(sheet.rowHeights),
    frozenRows: sheet.frozenRows,
    frozenCols: sheet.frozenCols,
    merges: sheet.merges.map((m) => ({ ...m })),
    conditional: [...sheet.conditional],
    filterRange: sheet.filterRange ? { ...sheet.filterRange } : null,
    filters: new Map([...sheet.filters].map(([k, v]) => [k, new Set(v)])),
  };
}

function isError(value: unknown): value is CyrFormulaError {
  return value instanceof CyrFormulaError;
}

/** The workbook behind the spreadsheet component: data, recalculation, operations and undo. */
export class CyrWorkbook {
  sheets: WbSheet[] = [];
  activeId = '';
  private undoStack: UndoEntry[] = [];
  private redoStack: UndoEntry[] = [];
  private tx: UndoEntry | null = null;
  private txTouched = new Map<string, number>();
  /** Cells written since the last recalculation, by sheet id. */
  private touched = new Map<string, Set<number>>();
  private readonly recalculation: CyrRecalculation;
  /** Lowest and highest value of each color scale, worked out once per recalculation. */
  private readonly scales = new Map<WbSheet, Map<CyrSpreadsheetConditionalFormat, { min: number; max: number }>>();
  /** Changes of the last transaction, for `cellsChange`. */
  lastChanges: { sheet: string; changes: CyrSpreadsheetCellChange[] }[] = [];
  /** Why the last paste or fill left some cells as they were; null when it wrote them all. */
  lastProblem: WbProblem | null = null;

  /** `format` is the one the filters of the data may have been written with. */
  constructor(data: CyrSpreadsheetData | null, now: () => Date = () => new Date(), format?: WbFormat) {
    this.recalculation = new CyrRecalculation(now);
    this.load(data, format);
  }

  // ------------------------------------------------------------ loading and saving

  load(data: CyrSpreadsheetData | null, format?: WbFormat): void {
    const sheets = data?.sheets?.length ? data.sheets : [{ id: 'sheet1', name: 'Sheet1', cells: {} }];
    this.sheets = sheets.map((sheet) => this.importSheet(sheet));
    const ids = new Set<string>();
    for (const sheet of this.sheets) {
      // Two sheets with one id would be read as the same sheet.
      const { id } = sheet;
      for (let n = 2; ids.has(sheet.id); n++) sheet.id = `${id}-${n}`;
      ids.add(sheet.id);
    }
    this.activeId = data?.activeSheet && this.sheets.some((s) => s.id === data.activeSheet) ? data.activeSheet : this.sheets[0].id;
    this.undoStack = [];
    this.redoStack = [];
    this.recalc();
    for (const sheet of this.sheets) {
      if (!sheet.filterRange || !sheet.filters.size) continue;
      this.readFilters(sheet, format);
      this.applyFilters(sheet);
    }
  }

  private importSheet(sheet: CyrSpreadsheetSheet): WbSheet {
    const cells = new Map<number, WbCell>();
    let maxRow = 0;
    let maxCol = 0;
    for (const [address, cell] of Object.entries(sheet.cells ?? {})) {
      const pos = parseAddress(address);
      if (!pos || !cell) continue;
      maxRow = Math.max(maxRow, pos.row);
      maxCol = Math.max(maxCol, pos.col);
      const formula = cell.formula ? String(cell.formula) : '';
      cells.set(cellKey(pos.row, pos.col), {
        value: cell.value ?? null,
        formula: formula ? (formula.startsWith('=') ? formula : '=' + formula) : undefined,
        style: cell.style,
        readonly: cell.readonly,
        validation: cell.validation,
        imported: formula && cell.imported ? readImported(cell.imported) : undefined,
      });
    }
    const colWidths = new Map<number, number>();
    for (const [letters, width] of Object.entries(sheet.columnWidths ?? {})) {
      const col = columnIndex(letters);
      const size = lineSize(width);
      if (col >= 0 && col < MAX_COLS && size !== null) colWidths.set(col, size);
    }
    const rowHeights = new Map<number, number>();
    for (const [number, height] of Object.entries(sheet.rowHeights ?? {})) {
      const row = Number(number) - 1;
      const size = lineSize(height);
      if (Number.isInteger(row) && row >= 0 && row < MAX_ROWS && size !== null) rowHeights.set(row, size);
    }
    const filters = new Map<number, Set<string>>();
    for (const [letters, shown] of Object.entries(sheet.filters ?? {})) {
      const col = columnIndex(letters);
      if (col >= 0) filters.set(col, new Set(shown));
    }
    nextSheetId++;
    const rowCount = whole(sheet.rowCount, maxRow + 1, MAX_ROWS, Math.max(DEFAULT_ROWS, maxRow + 1));
    const colCount = whole(sheet.columnCount, maxCol + 1, MAX_COLS, Math.max(DEFAULT_COLS, maxCol + 1));
    return {
      id: String(sheet.id || `sheet-${nextSheetId}`),
      name: String(sheet.name ?? ''),
      cells,
      rowCount,
      colCount,
      colWidths,
      rowHeights,
      frozenRows: whole(sheet.frozenRows, 0, rowCount - 1, 0),
      frozenCols: whole(sheet.frozenColumns, 0, colCount - 1, 0),
      merges: readMerges(sheet.merges ?? [], rowCount, colCount),
      conditional: [...(sheet.conditionalFormats ?? [])],
      filterRange: sheet.filterRange ? parseRange(sheet.filterRange) : null,
      filters,
      hiddenRows: new Set(),
    };
  }

  /** The whole workbook as plain data, with computed values filled in. */
  toData(): CyrSpreadsheetData {
    return { sheets: this.sheets.map((sheet) => this.exportSheet(sheet)), activeSheet: this.activeId };
  }

  private exportSheet(sheet: WbSheet): CyrSpreadsheetSheet {
    const cells: Record<string, CyrSpreadsheetCell> = {};
    for (const [key, cell] of sheet.cells) {
      const { row, col } = keyPos(key);
      cells[cellAddress(row, col)] = this.exportCell(cell);
    }
    const columnWidths: Record<string, number> = {};
    sheet.colWidths.forEach((width, col) => (columnWidths[columnName(col)] = width));
    const rowHeights: Record<number, number> = {};
    sheet.rowHeights.forEach((height, row) => (rowHeights[row + 1] = height));
    const filters: Record<string, string[]> = {};
    sheet.filters.forEach((shown, col) => (filters[columnName(col)] = [...shown]));
    return {
      id: sheet.id,
      name: sheet.name,
      cells,
      rowCount: sheet.rowCount,
      columnCount: sheet.colCount,
      ...(sheet.colWidths.size ? { columnWidths } : {}),
      ...(sheet.rowHeights.size ? { rowHeights } : {}),
      ...(sheet.frozenRows ? { frozenRows: sheet.frozenRows } : {}),
      ...(sheet.frozenCols ? { frozenColumns: sheet.frozenCols } : {}),
      ...(sheet.merges.length ? { merges: sheet.merges.map(rangeRef) } : {}),
      ...(sheet.conditional.length ? { conditionalFormats: [...sheet.conditional] } : {}),
      ...(sheet.filterRange ? { filterRange: rangeRef(sheet.filterRange) } : {}),
      ...(sheet.filters.size ? { filters } : {}),
    };
  }

  exportCell(cell: WbCell | undefined): CyrSpreadsheetCell {
    if (!cell) return {};
    const value = cell.formula ? cell.computed : cell.value;
    return {
      ...(value !== null && value !== undefined ? { value: isError(value) ? value.code : value } : {}),
      ...(cell.formula ? { formula: cell.formula } : {}),
      ...(cell.formula && cell.imported ? { imported: cell.imported } : {}),
      ...(cell.style ? { style: cell.style } : {}),
      ...(cell.readonly ? { readonly: true } : {}),
      ...(cell.validation ? { validation: cell.validation } : {}),
    };
  }

  // ------------------------------------------------------------ reading

  get active(): WbSheet {
    return this.sheets.find((sheet) => sheet.id === this.activeId) ?? this.sheets[0];
  }

  sheetById(id: string): WbSheet | undefined {
    return this.sheets.find((sheet) => sheet.id === id);
  }

  sheetByName(name: string): WbSheet | undefined {
    const lower = name.toLowerCase();
    return this.sheets.find((sheet) => sheet.name.toLowerCase() === lower);
  }

  cell(sheet: WbSheet, row: number, col: number): WbCell | undefined {
    return sheet.cells.get(cellKey(row, col));
  }

  /** The value a formula sees in a cell. */
  value(sheet: WbSheet, row: number, col: number): CyrScalar {
    const cell = sheet.cells.get(cellKey(row, col));
    if (!cell) return null;
    if (cell.formula) return cell.computed ?? null;
    return cell.value;
  }

  /** The merge that covers a cell, if any. */
  mergeAt(sheet: WbSheet, row: number, col: number): CyrCellRange | undefined {
    return sheet.merges.find((m) => rangeContains(m, row, col));
  }

  /** What the cell shows: its value, formatted. */
  display(sheet: WbSheet, row: number, col: number, format: WbFormat): string {
    const cell = sheet.cells.get(cellKey(row, col));
    if (!cell) return '';
    const value = cell.formula ? cell.computed ?? null : cell.value;
    const shown = this.shownFormat(sheet, cell);
    return formatValue(value, shown.format ?? 'general', shown.decimals, format);
  }

  /** The number format a cell is shown with: its own, or the one its formula suggests. */
  shownFormat(sheet: WbSheet, cell: WbCell): Pick<CyrSpreadsheetCellStyle, 'format' | 'decimals'> {
    const { format, decimals } = cell.style ?? {};
    if (format || !cell.formula || typeof cell.computed !== 'number') return { format, decimals };
    const node = parseFormula(cell.formula);
    if (formulaReturnsDate(node)) return { format: 'date', decimals };
    // A formula without a format of its own shows its result like the first cell it reads, as other spreadsheets do.
    const first = formulaInputs(node).refs[0];
    const target = first && (first.sheet === undefined ? sheet : this.sheetByName(first.sheet));
    const source = target ? target.cells.get(cellKey(first.t === 'ref' ? first.row : first.top, first.t === 'ref' ? first.col : first.left))?.style : undefined;
    if (source?.format && ['currency', 'number', 'percent'].includes(source.format) && !cell.formula.includes('/') && (source.format !== 'percent' || !cell.formula.includes('*'))) {
      return { format: source.format, decimals: decimals ?? source.decimals };
    }
    return { format, decimals };
  }

  /** What the editor shows: the formula, or the value as typed. */
  editText(sheet: WbSheet, row: number, col: number, format: WbFormat): string {
    const cell = sheet.cells.get(cellKey(row, col));
    if (!cell) return '';
    if (cell.formula) return cell.formula;
    const value = cell.value;
    if (value === null) return '';
    if (typeof value === 'number' && (cell.style?.format === 'date' || cell.style?.format === 'datetime')) {
      return dateEditText(value, cell.style.format, format);
    }
    const typed = (n: number) => String(cleanNumber(n)).replace('.', decimalSeparator(format.locale));
    if (typeof value === 'number') return cell.style?.format === 'percent' ? `${typed(value * 100)}%` : typed(value);
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
    if (typeof value === 'string') {
      // Text that would be read back as something else ("00123", "TRUE", "=A1", a date) keeps its
      // apostrophe, so typing it again leaves it as it was.
      const again = readEntry(value, cell, format);
      return again.formula !== undefined || again.value !== value ? "'" + value : value;
    }
    return isError(value) ? value.code : String(value);
  }

  // ------------------------------------------------------------ recalculation

  /** Recomputes every formula. */
  recalc(): void {
    this.recalculation.all(this.sheets);
    this.recalculated();
  }

  /** Recomputes the formulas that depend on the cells written since the last time. */
  private refresh(): void {
    this.recalculation.changed(this.sheets, this.touched);
    this.recalculated();
  }

  private recalculated(): void {
    this.touched.clear();
    this.scales.clear();
    for (const sheet of this.sheets) this.applyFilters(sheet);
  }

  /** Writes a cell in its sheet (undefined deletes it), and remembers it for the recalculation. */
  private write(sheet: WbSheet, key: number, cell: WbCell | undefined): void {
    if (cell) sheet.cells.set(key, cell);
    else sheet.cells.delete(key);
    const keys = this.touched.get(sheet.id);
    if (keys) keys.add(key);
    else this.touched.set(sheet.id, new Set([key]));
  }

  // ------------------------------------------------------------ transactions and undo

  /** Runs changes as one undoable step. */
  transaction(fn: () => void): boolean {
    if (this.tx) {
      fn();
      return true;
    }
    this.tx = { cells: [], metaBefore: this.sheets.map(cloneMeta), metaAfter: [], activeBefore: this.activeId, activeAfter: this.activeId };
    this.txTouched.clear();
    try {
      fn();
    } finally {
      const entry = this.tx;
      this.tx = null;
      entry.metaAfter = this.sheets.map(cloneMeta);
      entry.activeAfter = this.activeId;
      const metaChanged = JSON.stringify(serializeMeta(entry.metaBefore)) !== JSON.stringify(serializeMeta(entry.metaAfter));
      if (entry.cells.length || metaChanged) {
        this.undoStack.push(entry);
        if (this.undoStack.length > 200) this.undoStack.shift();
        this.redoStack = [];
        this.refresh();
        this.collectChanges(entry, false);
      } else {
        // A cell written outside a transaction waits for the next one to be computed.
        if (this.touched.size) this.refresh();
        this.lastChanges = [];
      }
    }
    return true;
  }

  /** Writes a cell inside a transaction (undefined deletes it). */
  put(sheet: WbSheet, row: number, col: number, cell: WbCell | undefined): void {
    if (row < 0 || col < 0 || row >= MAX_ROWS || col >= MAX_COLS) return;
    const key = cellKey(row, col);
    const before = sheet.cells.get(key);
    const normalized = cell && isEmptyCell(cell) ? undefined : cell;
    if (before === normalized) return;
    this.write(sheet, key, normalized);
    if (this.tx) {
      const id = `${sheet.id}:${key}`;
      const at = this.txTouched.get(id);
      if (at === undefined) {
        this.txTouched.set(id, this.tx.cells.length);
        this.tx.cells.push({ sheet: sheet.id, key, before, after: normalized });
      } else {
        this.tx.cells[at].after = normalized;
      }
    }
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const entry = this.undoStack.pop();
    if (!entry) return false;
    this.applyEntry(entry, true);
    this.redoStack.push(entry);
    return true;
  }

  redo(): boolean {
    const entry = this.redoStack.pop();
    if (!entry) return false;
    this.applyEntry(entry, false);
    this.undoStack.push(entry);
    return true;
  }

  private applyEntry(entry: UndoEntry, back: boolean): void {
    const meta = back ? entry.metaBefore : entry.metaAfter;
    const byId = new Map(this.sheets.map((sheet) => [sheet.id, sheet]));
    this.sheets = meta.map((m) => {
      const existing = byId.get(m.id);
      const restored = cloneMeta(m);
      return { ...restored, cells: existing?.cells ?? new Map(), hiddenRows: new Set<number>() };
    });
    const sheetById = new Map(this.sheets.map((sheet) => [sheet.id, sheet]));
    const list = back ? [...entry.cells].reverse() : entry.cells;
    for (const change of list) {
      const sheet = sheetById.get(change.sheet);
      if (!sheet) continue;
      this.write(sheet, change.key, back ? change.before : change.after);
    }
    // Sheets brought back by undo get their cells from the entry.
    this.activeId = back ? entry.activeBefore : entry.activeAfter;
    if (!this.sheetById(this.activeId)) this.activeId = this.sheets[0].id;
    this.refresh();
    this.collectChanges(entry, back);
  }

  private collectChanges(entry: UndoEntry, back: boolean): void {
    const bySheet = new Map<string, CyrSpreadsheetCellChange[]>();
    for (const change of entry.cells) {
      const { row, col } = keyPos(change.key);
      const before = back ? change.after : change.before;
      const after = back ? change.before : change.after;
      const list = bySheet.get(change.sheet) ?? [];
      list.push({ address: cellAddress(row, col), before: before ? this.exportCell(before) : null, after: after ? this.exportCell(after) : null });
      bySheet.set(change.sheet, list);
    }
    this.lastChanges = [...bySheet].map(([sheet, changes]) => ({ sheet, changes }));
  }

  // ------------------------------------------------------------ editing cells

  /**
   * Sets a cell from text typed by the user. Returns an error message when the validation rejects it.
   * Formats found in the text (percent, currency, date) become the cell's format when it has none.
   * The text the editor gave, confirmed without a change, leaves the cell as it was.
   */
  setFromInput(sheet: WbSheet, row: number, col: number, text: string, format: WbFormat): WbProblem | null {
    const current = this.cell(sheet, row, col);
    if (current?.readonly) return { kind: 'readonly', detail: [] };
    if (text === this.editText(sheet, row, col, format)) return null;
    return this.setEntry(sheet, row, col, readEntry(text, current, format), format);
  }

  /** Sets a cell to a value as it is, without going through the way a language writes it. */
  setValue(sheet: WbSheet, row: number, col: number, value: number | boolean, format: WbFormat): WbProblem | null {
    const current = this.cell(sheet, row, col);
    if (current?.readonly) return { kind: 'readonly', detail: [] };
    // What is typed in a cell with the text format is a text.
    if (current?.style?.format === 'text') return this.setEntry(sheet, row, col, { value: String(value) }, format);
    return this.setEntry(sheet, row, col, listEntry(current?.validation, String(value)) ?? { value }, format);
  }

  private setEntry(sheet: WbSheet, row: number, col: number, entry: WbEntry, format: WbFormat): WbProblem | null {
    const current = this.cell(sheet, row, col);
    const problem = validate(current?.validation, entry.formula ? null : entry.value, format);
    if (problem) return problem;
    this.transaction(() => this.put(sheet, row, col, enteredCell(current, entry)));
    return null;
  }

  /** The rows of a range a filter does not hide. */
  visibleRows(sheet: WbSheet, top: number, bottom: number): number[] {
    const rows: number[] = [];
    for (let row = top; row <= bottom; row++) if (!sheet.hiddenRows.has(row)) rows.push(row);
    return rows;
  }

  /** Empties the values of a range, keeping the formats. Read-only cells and rows hidden by a filter stay as they are. */
  clearRange(sheet: WbSheet, range: CyrCellRange, what: 'values' | 'all' = 'values'): void {
    this.transaction(() => {
      for (const [key, cell] of [...sheet.cells]) {
        const { row, col } = keyPos(key);
        if (!rangeContains(range, row, col) || cell.readonly || sheet.hiddenRows.has(row)) continue;
        this.put(sheet, row, col, what === 'all' ? undefined : { ...cell, value: null, formula: undefined, computed: undefined });
      }
    });
  }

  /** Applies a style change to every cell of a range on show. `undefined` values remove that part of the style. */
  styleRange(sheet: WbSheet, range: CyrCellRange, patch: Partial<CyrSpreadsheetCellStyle>): void {
    this.transaction(() => {
      for (let row = range.top; row <= range.bottom; row++) {
        if (sheet.hiddenRows.has(row)) continue;
        for (let col = range.left; col <= range.right; col++) {
          const cell = this.cell(sheet, row, col);
          const style: CyrSpreadsheetCellStyle = { ...cell?.style, ...patch };
          for (const key of Object.keys(style) as (keyof CyrSpreadsheetCellStyle)[]) if (style[key] === undefined) delete style[key];
          this.put(sheet, row, col, { value: null, ...cell, style: Object.keys(style).length ? style : undefined });
        }
      }
    });
  }

  // ------------------------------------------------------------ clipboard and fill

  /**
   * The part of a range worth copying: all of it, or where its values are when it takes a good part of a big sheet.
   * Null when that is still more than can be copied.
   */
  copyArea(sheet: WbSheet, range: CyrCellRange): CyrCellRange | null {
    const size = (area: CyrCellRange) => (area.bottom - area.top + 1) * (area.right - area.left + 1);
    if (size(range) <= MAX_COPIED) return range;
    const used = this.usedRange(sheet);
    if (!used || !rangesIntersect(used, range)) return { ...range, bottom: range.top, right: range.left };
    const area = { top: Math.max(range.top, used.top), left: Math.max(range.left, used.left), bottom: Math.min(range.bottom, used.bottom), right: Math.min(range.right, used.right) };
    return size(area) <= MAX_FIELDS ? area : null;
  }

  /** The cells of a range that are hidden under a merged one, with it. What is written there is never seen, but formulas would count it. */
  private coveredIn(sheet: WbSheet, area: CyrCellRange): Map<number, CyrCellRange> {
    const covered = new Map<number, CyrCellRange>();
    for (const merge of sheet.merges) {
      if (!rangesIntersect(merge, area)) continue;
      for (let row = Math.max(merge.top, area.top); row <= Math.min(merge.bottom, area.bottom); row++) {
        for (let col = Math.max(merge.left, area.left); col <= Math.min(merge.right, area.right); col++) {
          if (row !== merge.top || col !== merge.left) covered.set(cellKey(row, col), merge);
        }
      }
    }
    return covered;
  }

  /** Separates some merged cells, as part of what is being written over them. */
  private split(sheet: WbSheet, merges: ReadonlySet<CyrCellRange>): void {
    if (merges.size) sheet.merges = sheet.merges.filter((merge) => !merges.has(merge));
  }

  /** The cells of a range on show, to copy. */
  copyRange(sheet: WbSheet, range: CyrCellRange): (WbCell | undefined)[][] {
    return this.visibleRows(sheet, range.top, range.bottom).map((row) => {
      const line: (WbCell | undefined)[] = [];
      for (let col = range.left; col <= range.right; col++) line.push(this.cell(sheet, row, col));
      return line;
    });
  }

  /**
   * Pastes cells at a position. Formulas move their relative references by the distance from where they
   * were copied; `valuesOnly` pastes what they show. Grows the sheet when the paste does not fit.
   *
   * With `size`, the cells are repeated to fill that many rows and columns, each copy with its own distance.
   * Rows hidden by a filter are skipped. A cell keeps its own rule and its read-only mark: what it does not
   * accept is left out, and `lastProblem` says why. A merged cell takes one value: a block with a value for more
   * of its cells separates it, and a repeated one skips them.
   */
  paste(
    sheet: WbSheet,
    at: { row: number; col: number },
    grid: (WbCell | undefined)[][],
    origin: WbOrigin | null,
    options: { valuesOnly?: boolean; cut?: { sheet: WbSheet; range: CyrCellRange }; size?: { rows: number; cols: number }; format?: WbFormat } = {},
  ): CyrCellRange {
    const { valuesOnly, cut, size, format = PLAIN_FORMAT } = options;
    const source = (r: number) => origin?.rows?.[r] ?? (origin ? origin.row + r : r);
    this.lastProblem = null;
    return this.place(sheet, at, grid.length && (size?.rows ?? grid.length), size?.cols ?? longest(grid), (rows, covered) => {
      const separated = new Set<CyrCellRange>();
      const writes: { row: number; col: number; cell: WbCell | undefined }[] = [];
      const kept = new Set<number>();
      rows.forEach((row, n) => {
        const r = n % grid.length;
        const line = grid[r];
        const width = size?.cols ?? line.length;
        for (let i = 0; i < width && at.col + i < MAX_COLS; i++) {
          const c = i % line.length;
          const col = at.col + i;
          const cell = line[c];
          const under = covered.get(cellKey(row, col));
          if (under && size) continue;
          if (under && cell && (cell.formula || (cell.value !== null && cell.value !== ''))) separated.add(under);
          const target = this.cell(sheet, row, col);
          let next: WbCell | WbProblem | undefined;
          if (target?.readonly) next = { kind: 'readonly', detail: [] };
          else if (!cell) next = target?.validation && { value: null, validation: target.validation };
          else {
            const value = cell.formula ? cell.computed ?? null : cell.value;
            const formula = cell.formula && origin && !cut ? shiftFormula(cell.formula, row - source(r), col - (origin.col + c)) : cell.formula;
            const copy = valuesOnly ? { value: isError(value) ? value.code : value, style: cell.style } : cut ? { ...cell, formula } : copiedCell(cell, formula);
            next = this.accepted(target, copy, format);
          }
          if (isProblem(next)) {
            // A read-only cell is skipped without a word, as when it is cleared; a rule says what it accepts.
            if (next.kind !== 'readonly') this.lastProblem ??= next;
            kept.add(cellKey(source(r), (origin?.col ?? 0) + c));
          } else writes.push({ row, col, cell: next });
        }
      });
      if (cut) {
        // What was past the last row or column has no place to go either.
        const lines = origin?.rows ?? this.visibleRows(cut.sheet, cut.range.top, cut.range.bottom);
        lines.forEach((row, r) => {
          for (let col = cut.range.left; col <= cut.range.right; col++) {
            const cell = this.cell(cut.sheet, row, col);
            // A read-only cell is copied, not moved; and a cell stays where it was when the place
            // it goes to cannot be written, so it is never lost.
            if (!cell || cell.readonly || r >= rows.length || at.col + col - cut.range.left >= MAX_COLS || kept.has(cellKey(row, col))) continue;
            this.put(cut.sheet, row, col, cell.validation && { value: null, validation: cell.validation });
          }
        });
      }
      this.split(sheet, separated);
      for (const { row, col, cell } of writes) {
        const under = covered.get(cellKey(row, col));
        if (!under || separated.has(under)) this.put(sheet, row, col, cell);
      }
    });
  }

  /** Pastes text from another program: tab-separated values, one row per line, read as if they were typed in each cell. */
  pasteText(sheet: WbSheet, at: { row: number; col: number }, text: string, format: WbFormat): CyrCellRange {
    const lines = parseDelimited(text, '\t');
    this.lastProblem = null;
    return this.place(sheet, at, lines.length, longest(lines), (rows, covered) => {
      const under = (r: number, c: number) => covered.get(cellKey(rows[r], at.col + c));
      const separated = new Set<CyrCellRange>();
      if (covered.size) rows.forEach((_, r) => lines[r].forEach((raw, c) => raw !== '' && under(r, c) && separated.add(under(r, c)!)));
      this.split(sheet, separated);
      rows.forEach((row, r) =>
        lines[r].forEach((raw, c) => {
          const col = at.col + c;
          const target = this.cell(sheet, row, col);
          const merge = under(r, c);
          if (col >= MAX_COLS || target?.readonly || (merge && !separated.has(merge))) return;
          const entry = readEntry(raw, target, format);
          const problem = validate(target?.validation, entry.formula ? null : entry.value, format);
          if (problem) this.lastProblem ??= problem;
          else this.put(sheet, row, col, enteredCell(target, entry));
        }),
      );
    });
  }

  /**
   * Makes room for a block of cells and calls `write` with its rows, the ones on show from `at` down, and the cells
   * hidden under merged ones. Returns the range it takes.
   */
  private place(
    sheet: WbSheet,
    at: { row: number; col: number },
    height: number,
    width: number,
    write: (rows: number[], covered: ReadonlyMap<number, CyrCellRange>) => void,
  ): CyrCellRange {
    const rows: number[] = [];
    for (let row = at.row; rows.length < height && row < MAX_ROWS; row++) if (!sheet.hiddenRows.has(row)) rows.push(row);
    const target = {
      top: rows[0] ?? at.row,
      left: at.col,
      bottom: rows[rows.length - 1] ?? at.row,
      right: Math.min(MAX_COLS - 1, at.col + Math.max(1, width) - 1),
    };
    if (!rows.length || !width) return target;
    this.transaction(() => {
      sheet.rowCount = Math.min(MAX_ROWS, Math.max(sheet.rowCount, target.bottom + 1));
      sheet.colCount = Math.min(MAX_COLS, Math.max(sheet.colCount, target.right + 1));
      write(rows, this.coveredIn(sheet, target));
    });
    return target;
  }

  /**
   * A copied cell as another cell takes it, or why it does not: the rule and the read-only mark belong to the
   * place, not to what is copied into it. A place without a rule takes the one of the copy.
   */
  private accepted(target: WbCell | undefined, cell: WbCell, format: WbFormat): WbCell | WbProblem {
    const next: WbCell = { ...cell, readonly: undefined, validation: target?.validation ?? cell.validation, computed: undefined };
    if (!target?.validation || next.formula || next.value === null || next.value === '') return next;
    const value = isError(next.value) ? next.value.code : next.value;
    const option =
      listEntry(target.validation, String(value), next.style?.format) ??
      listEntry(target.validation, formatValue(value, next.style?.format ?? 'general', next.style?.decimals, format), next.style?.format);
    if (option) return { ...next, value: option.value };
    return validate(target.validation, value, format) ?? next;
  }

  /**
   * Extends a range into a bigger one, continuing series (numbers, dates, text ending in a number, days, months).
   * Rows hidden by a filter and cells hidden under a merged one are skipped, and each cell keeps its rule, as when pasting.
   */
  fill(sheet: WbSheet, source: CyrCellRange, target: CyrCellRange, format: WbFormat): void {
    const vertical = target.left === source.left && target.right === source.right;
    const columns = (range: CyrCellRange) => Array.from({ length: range.right - range.left + 1 }, (_, i) => range.left + i);
    const all = vertical ? this.visibleRows(sheet, target.top, target.bottom) : columns(target);
    const lanes = vertical ? columns(source) : this.visibleRows(sheet, source.top, source.bottom);
    const [from, to] = vertical ? [source.top, source.bottom] : [source.left, source.right];
    const first = all.findIndex((pos) => pos >= from && pos <= to);
    if (first < 0) return;
    const length = all.filter((pos) => pos >= from && pos <= to).length;
    this.lastProblem = null;
    this.transaction(() => {
      sheet.rowCount = Math.min(MAX_ROWS, Math.max(sheet.rowCount, target.bottom + 1));
      sheet.colCount = Math.min(MAX_COLS, Math.max(sheet.colCount, target.right + 1));
      const covered = this.coveredIn(sheet, target);
      for (const lane of lanes) {
        const place = (pos: number) => (vertical ? { row: pos, col: lane } : { row: lane, col: pos });
        const seed = all.slice(first, first + length).map((pos) => ({ cell: this.cell(sheet, place(pos).row, place(pos).col), ...place(pos) }));
        const series = seriesOf(seed.map((item) => item.cell));
        all.forEach((pos, i) => {
          const offset = i - first;
          if (offset >= 0 && offset < length) return;
          const { row, col } = place(pos);
          const { cell, ...at } = seed[((offset % length) + length) % length];
          const current = this.cell(sheet, row, col);
          if (current?.readonly || covered.has(cellKey(row, col))) return;
          if (!cell) {
            this.put(sheet, row, col, current?.validation && { value: null, validation: current.validation });
            return;
          }
          const next = this.accepted(
            current,
            series
              ? { ...cell, value: series(offset), formula: undefined }
              : copiedCell(cell, cell.formula && shiftFormula(cell.formula, row - at.row, col - at.col)),
            format,
          );
          if (isProblem(next)) this.lastProblem ??= next;
          else this.put(sheet, row, col, next);
        });
      }
    });
  }

  // ------------------------------------------------------------ rows and columns

  /**
   * Whether deleting rows or columns (a negative `count`) would take a read-only cell that has to stay. In a table
   * whose column is read-only (a code, a result), its cells go with the row they are part of; the ones of a title
   * or of a total, next to cells that can be edited, do not. A column with read-only cells is never deleted.
   */
  locked(sheet: WbSheet, axis: 'row' | 'col', index: number, count: number): boolean {
    if (count >= 0) return false;
    for (const [key, cell] of sheet.cells) {
      if (!cell.readonly) continue;
      const { row, col } = keyPos(key);
      const p = axis === 'row' ? row : col;
      if (p < index || p >= index - count) continue;
      if (axis === 'col' || !(this.cell(sheet, row - 1, col)?.readonly || this.cell(sheet, row + 1, col)?.readonly)) return true;
    }
    return false;
  }

  /**
   * Inserts or deletes rows or columns (negative `count` deletes), moving cells and fixing every formula.
   * The ones that hold a read-only cell that has to stay are not deleted: the result says so.
   */
  shift(sheet: WbSheet, axis: 'row' | 'col', index: number, count: number): WbProblem | null {
    if (this.locked(sheet, axis, index, count)) return { kind: 'readonly', detail: [] };
    this.transaction(() => {
      const moved: [number, number, WbCell][] = [];
      for (const [key, cell] of [...sheet.cells]) {
        const { row, col } = keyPos(key);
        const p = axis === 'row' ? row : col;
        if (p < index) continue;
        this.put(sheet, row, col, undefined);
        if (count < 0 && p < index - count) continue;
        const np = p + count;
        moved.push(axis === 'row' ? [np, col, cell] : [row, np, cell]);
      }
      for (const [row, col, cell] of moved) this.put(sheet, row, col, cell);
      // Formulas everywhere that point at this sheet.
      this.rewriteFormulas((formula, other) => adjustFormula(formula, other.name, sheet.name, axis, index, count));
      const move = (map: Map<number, number>) => {
        const next = new Map<number, number>();
        map.forEach((value, p) => {
          if (p < index) next.set(p, value);
          else if (count > 0) next.set(p + count, value);
          else if (p >= index - count) next.set(p + count, value);
        });
        return next;
      };
      if (axis === 'row') {
        sheet.rowCount = Math.max(1, Math.min(MAX_ROWS, sheet.rowCount + count));
        sheet.rowHeights = move(sheet.rowHeights);
        if (sheet.frozenRows > index) sheet.frozenRows = Math.max(index, sheet.frozenRows + count);
      } else {
        sheet.colCount = Math.max(1, Math.min(MAX_COLS, sheet.colCount + count));
        sheet.colWidths = move(sheet.colWidths);
        if (sheet.frozenCols > index) sheet.frozenCols = Math.max(index, sheet.frozenCols + count);
        const filters = new Map<number, Set<string>>();
        sheet.filters.forEach((v, c) => {
          if (c < index) filters.set(c, v);
          else if (count > 0 || c >= index - count) filters.set(c + count, v);
        });
        sheet.filters = filters;
      }
      const moveRange = (range: CyrCellRange) => shiftRange(range, axis, index, count);
      sheet.merges = sheet.merges.map(moveRange).filter((r): r is CyrCellRange => r !== null && (r.top !== r.bottom || r.left !== r.right));
      sheet.filterRange = sheet.filterRange ? moveRange(sheet.filterRange) : null;
      sheet.conditional = sheet.conditional.flatMap((item) => {
        const range = parseRange(item.range);
        const next = range && moveRange(range);
        return range && !next ? [] : [next ? { ...item, range: rangeRef(next) } : item];
      });
    });
    return null;
  }

  /** Changes the formulas of every sheet; `next` gives the new text of each. */
  private rewriteFormulas(next: (formula: string, sheet: WbSheet) => string): void {
    for (const sheet of this.sheets) {
      for (const [key, cell] of [...sheet.cells]) {
        if (!cell.formula) continue;
        const formula = next(cell.formula, sheet);
        const before = cell.imported?.reads;
        const reads = before?.map((ref) => next(`=${ref}`, sheet).slice(1));
        if (formula === cell.formula && !reads?.some((ref, i) => ref !== before![i])) continue;
        const { row, col } = keyPos(key);
        this.put(sheet, row, col, { ...cell, formula, computed: undefined, ...(reads ? { imported: { ...cell.imported, reads } } : {}) });
      }
    }
  }

  resize(sheet: WbSheet, axis: 'row' | 'col', index: number, size: number | null): void {
    this.transaction(() => {
      const map = axis === 'row' ? sheet.rowHeights : sheet.colWidths;
      if (size === null) map.delete(index);
      else map.set(index, Math.round(size));
    });
  }

  /**
   * The block of data around a cell, bounded by empty rows and columns. Each side remembers the part of its next
   * line it has already seen empty, so a tall block is read once and not once per row.
   */
  regionAround(sheet: WbSheet, row: number, col: number): CyrCellRange {
    const range = { top: row, left: col, bottom: row, right: col };
    const filled = (r: number, c: number) => {
      const value = this.value(sheet, r, c);
      return value !== null && value !== '';
    };
    const sides = (['top', 'bottom', 'left', 'right'] as const).map((side) => ({ side, from: 0, to: -1 }));
    /** Whether the line next to a side has data; if so, the side takes it. */
    const grow = (item: (typeof sides)[number]): boolean => {
      const { side } = item;
      const rows = side === 'top' || side === 'bottom';
      const next = range[side] + (side === 'top' || side === 'left' ? -1 : 1);
      if (next < 0 || next >= (rows ? sheet.rowCount : sheet.colCount)) return false;
      const [start, end] = rows ? [range.left, range.right] : [range.top, range.bottom];
      for (let i = start; i <= end; i++) {
        if (i >= item.from && i <= item.to) {
          i = item.to;
          continue;
        }
        if (!(rows ? filled(next, i) : filled(i, next))) continue;
        range[side] = next;
        item.from = 0;
        item.to = -1;
        return true;
      }
      item.from = start;
      item.to = end;
      return false;
    };
    while (sides.map(grow).includes(true));
    return range;
  }

  /**
   * Whether the first row of a block of data holds its titles: the row of a filter or a frozen one, or a row of
   * texts that is told apart from the next one by its look or by the values below.
   */
  hasHeader(sheet: WbSheet, range: CyrCellRange, guess = true): boolean {
    if (range.top === range.bottom) return false;
    if (sheet.filterRange?.top === range.top || range.top < sheet.frozenRows) return true;
    if (!guess) return false;
    let differs = false;
    for (let col = range.left; col <= range.right; col++) {
      const title = this.cell(sheet, range.top, col);
      if (!title || title.formula || typeof title.value !== 'string' || title.value === '') return false;
      const below = this.cell(sheet, range.top + 1, col);
      const value = this.value(sheet, range.top + 1, col);
      const look = (style: CyrSpreadsheetCellStyle | undefined) => `${!!style?.bold} ${style?.background ?? ''}`;
      if ((value !== null && typeof value !== 'string') || look(title.style) !== look(below?.style)) differs = true;
    }
    return differs;
  }

  /**
   * Sorts the rows of a range by one of its columns. Formulas move their relative references with their row, and so
   * do merged cells: rows joined by one move together. The result says when a read-only cell stops the sort: its
   * place can only take the read-only cell of another row, as in a read-only column.
   */
  sort(sheet: WbSheet, range: CyrCellRange, col: number, ascending: boolean, hasHeader: boolean): WbProblem | null {
    const area = this.withMerges(sheet, { ...range, top: hasHeader ? range.top + 1 : range.top });
    // The merges that go up into the titles, or above the range, stay where they are with their rows.
    let top = area.top;
    for (let across; (across = sheet.merges.find((m) => m.top < top && m.bottom >= top && rangesIntersect(m, area))); ) top = across.bottom + 1;
    if (top >= area.bottom) return null;
    const merges = sheet.merges.filter((m) => m.top >= top && rangesIntersect(m, area));
    const joined = new Map<number, number>();
    for (const m of merges) joined.set(m.top, Math.max(joined.get(m.top) ?? 0, m.bottom));

    interface Block {
      from: number;
      rows: (WbCell | undefined)[][];
      key: CyrScalar;
    }
    const blocks: Block[] = [];
    for (let row = top; row <= area.bottom; ) {
      const block: Block = { from: row, rows: [], key: null };
      for (let end = row; row <= end; row++) {
        end = Math.max(end, joined.get(row) ?? row);
        const line: (WbCell | undefined)[] = [];
        for (let c = area.left; c <= area.right; c++) line.push(this.cell(sheet, row, c));
        block.rows.push(line);
        if (block.key === null || block.key === '') block.key = this.value(sheet, row, col);
      }
      blocks.push(block);
    }
    const order = textOrder('base', true);
    blocks.sort((a, b) => {
      // Empty cells go last whatever the order.
      if (a.key === null || a.key === '') return b.key === null || b.key === '' ? 0 : 1;
      if (b.key === null || b.key === '') return -1;
      const ka = isError(a.key) ? a.key.code : a.key;
      const kb = isError(b.key) ? b.key.code : b.key;
      const typeA = typeof ka === 'number' ? 0 : 1;
      const typeB = typeof kb === 'number' ? 0 : 1;
      const c = typeA !== typeB ? typeA - typeB : typeof ka === 'number' && typeof kb === 'number' ? ka - kb : order.compare(String(ka), String(kb));
      return ascending ? c : -c;
    });

    const writes: { row: number; col: number; cell: WbCell | undefined }[] = [];
    const moves = new Map<number, number>();
    let row = top;
    for (const block of blocks) {
      const distance = row - block.from;
      for (let i = 0; i < block.rows.length; i++, row++) {
        moves.set(block.from + i, distance);
        if (!distance) continue;
        for (let c = 0; c < block.rows[i].length; c++) {
          const cell = block.rows[i][c];
          if (this.cell(sheet, row, area.left + c)?.readonly && !cell?.readonly) return { kind: 'readonly', detail: [] };
          writes.push({ row, col: area.left + c, cell: cell?.formula ? { ...cell, formula: shiftFormula(cell.formula, distance, 0), computed: undefined } : cell });
        }
      }
    }
    this.transaction(() => {
      for (const item of writes) this.put(sheet, item.row, item.col, item.cell);
      const moving = new Set(merges);
      sheet.merges = sheet.merges.map((m) => (moving.has(m) ? { ...m, top: m.top + moves.get(m.top)!, bottom: m.bottom + moves.get(m.top)! } : m));
    });
    return null;
  }

  /** A range grown until it holds in full every merged cell it touches. */
  private withMerges(sheet: WbSheet, range: CyrCellRange): CyrCellRange {
    let result = range;
    for (let grew = true; grew; ) {
      grew = false;
      for (const m of sheet.merges) {
        if (!rangesIntersect(m, result) || (m.bottom <= result.bottom && m.left >= result.left && m.right <= result.right)) continue;
        result = { top: result.top, bottom: Math.max(result.bottom, m.bottom), left: Math.min(result.left, m.left), right: Math.max(result.right, m.right) };
        grew = true;
      }
    }
    return result;
  }

  /** Joins a range into one cell, unless that would empty a read-only cell: the result says so. */
  merge(sheet: WbSheet, range: CyrCellRange): WbProblem | null {
    if (range.top === range.bottom && range.left === range.right) return null;
    // Only the top-left cell keeps its value, as in other spreadsheets.
    const covered = [...sheet.cells].filter(([key]) => {
      const { row, col } = keyPos(key);
      return rangeContains(range, row, col) && (row !== range.top || col !== range.left);
    });
    if (covered.some(([, cell]) => cell.readonly)) return { kind: 'readonly', detail: [] };
    this.transaction(() => {
      sheet.merges = sheet.merges.filter((m) => !rangesIntersect(m, range));
      sheet.merges.push({ ...range });
      for (const [key, cell] of covered) {
        const { row, col } = keyPos(key);
        this.put(sheet, row, col, { ...cell, value: null, formula: undefined, computed: undefined });
      }
    });
    return null;
  }

  unmerge(sheet: WbSheet, range: CyrCellRange): void {
    this.transaction(() => (sheet.merges = sheet.merges.filter((m) => !rangesIntersect(m, range))));
  }

  freeze(sheet: WbSheet, rows: number, cols: number): void {
    this.transaction(() => {
      sheet.frozenRows = Math.max(0, Math.min(rows, sheet.rowCount - 1));
      sheet.frozenCols = Math.max(0, Math.min(cols, sheet.colCount - 1));
    });
  }

  // ------------------------------------------------------------ filters

  setFilterRange(sheet: WbSheet, range: CyrCellRange | null): void {
    this.transaction(() => {
      sheet.filterRange = range;
      sheet.filters = new Map();
    });
  }

  setFilter(sheet: WbSheet, col: number, shown: Set<string> | null): void {
    this.transaction(() => {
      const filters = new Map(sheet.filters);
      if (shown) filters.set(col, shown);
      else filters.delete(col);
      sheet.filters = filters;
    });
  }

  /**
   * Distinct values shown in a column of the filter range, for its list, with the keys of the values that look
   * like each one: with two decimals, 1.001 and 1.002 are one entry.
   */
  columnValues(sheet: WbSheet, col: number, format: WbFormat): { label: string; keys: Set<string> }[] {
    const labels = new Map<string, Set<string>>();
    this.filterRows(sheet, (row) => {
      const label = this.display(sheet, row, col, format);
      const key = filterKey(this.value(sheet, row, col));
      const keys = labels.get(label);
      if (keys) keys.add(key);
      else labels.set(label, new Set([key]));
    });
    const order = textOrder('accent', true);
    return [...labels].map(([label, keys]) => ({ label, keys })).sort((a, b) => order.compare(a.label, b.label));
  }

  /** Calls `each` with the rows of the filter range, below its titles. */
  private filterRows(sheet: WbSheet, each: (row: number) => void): void {
    if (!sheet.filterRange) return;
    for (let row = sheet.filterRange.top + 1; row <= Math.min(sheet.filterRange.bottom, sheet.rowCount - 1); row++) each(row);
  }

  private applyFilters(sheet: WbSheet): void {
    sheet.hiddenRows = new Set();
    if (!sheet.filters.size) return;
    this.filterRows(sheet, (row) => {
      for (const [col, shown] of sheet.filters) {
        if (shown.has(filterKey(this.value(sheet, row, col)))) continue;
        sheet.hiddenRows.add(row);
        break;
      }
    });
  }

  /**
   * Reads the filters of saved data. Up to version 0.5.0 they kept the text of the cells, written with the language
   * and the currency of whoever saved them; those are changed for the keys of the values that look that way here.
   * A filter over numbers whose texts match nothing was written in another language: it is dropped, because
   * showing every row is better than hiding them all.
   */
  private readFilters(sheet: WbSheet, format: WbFormat | undefined): void {
    const formats = format ? [format, PLAIN_FORMAT] : [PLAIN_FORMAT];
    for (const [col, saved] of [...sheet.filters]) {
      const present = new Set<string>();
      let numbers = false;
      this.filterRows(sheet, (row) => {
        const value = this.value(sheet, row, col);
        present.add(filterKey(value));
        numbers ||= typeof value === 'number';
      });
      const texts = new Set([...saved].filter((text) => !present.has(text)));
      if (!texts.size || !numbers) continue;
      const shown = new Set(saved);
      const read = new Set<string>();
      this.filterRows(sheet, (row) => {
        for (const item of formats) {
          const text = this.display(sheet, row, col, item);
          if (!texts.has(text)) continue;
          read.add(text);
          shown.add(filterKey(this.value(sheet, row, col)));
        }
      });
      for (const text of read) if (!present.has(text)) shown.delete(text);
      // A number written as such ("20") is a key, even when no cell has it any more.
      const formatted = [...saved].filter((text) => /\p{Nd}/u.test(text) && String(Number(text)) !== text);
      if (formatted.length && !formatted.some((text) => present.has(text) || read.has(text))) sheet.filters.delete(col);
      else sheet.filters.set(col, shown);
    }
  }

  // ------------------------------------------------------------ sheets

  /** Replaces every sheet with new data, as one step that can be undone. */
  replaceAll(data: CyrSpreadsheetData): void {
    this.transaction(() => {
      for (const sheet of this.sheets) {
        for (const key of [...sheet.cells.keys()]) {
          const { row, col } = keyPos(key);
          this.put(sheet, row, col, undefined);
        }
      }
      const stamp = Date.now().toString(36);
      const fresh = data.sheets.map((source, index) => {
        const sheet = this.importSheet({ ...source, id: `${source.id || 'sheet'}-${stamp}-${index}` });
        const cells = sheet.cells;
        sheet.cells = new Map();
        return { sheet, cells };
      });
      const activeIndex = Math.max(0, data.sheets.findIndex((source) => source.id === data.activeSheet));
      this.sheets = fresh.map((item) => item.sheet);
      this.activeId = this.sheets[activeIndex].id;
      for (const { sheet, cells } of fresh) {
        for (const [key, cell] of cells) {
          const { row, col } = keyPos(key);
          this.put(sheet, row, col, cell);
        }
      }
    });
  }

  addSheet(name: string): WbSheet {
    nextSheetId++;
    const sheet: WbSheet = {
      id: `sheet-${Date.now().toString(36)}-${nextSheetId}`,
      name,
      cells: new Map(),
      rowCount: DEFAULT_ROWS,
      colCount: DEFAULT_COLS,
      colWidths: new Map(),
      rowHeights: new Map(),
      frozenRows: 0,
      frozenCols: 0,
      merges: [],
      conditional: [],
      filterRange: null,
      filters: new Map(),
      hiddenRows: new Set(),
    };
    this.transaction(() => {
      this.sheets = [...this.sheets, sheet];
      this.activeId = sheet.id;
    });
    return sheet;
  }

  renameSheet(sheet: WbSheet, name: string): void {
    const from = sheet.name;
    if (!name.trim() || name === from) return;
    this.transaction(() => {
      sheet.name = name;
      this.rewriteFormulas((formula) => renameSheetInFormula(formula, from, name));
    });
  }

  deleteSheet(sheet: WbSheet): void {
    if (this.sheets.length < 2) return;
    this.transaction(() => {
      for (const [key] of [...sheet.cells]) {
        const { row, col } = keyPos(key);
        this.put(sheet, row, col, undefined);
      }
      const index = this.sheets.indexOf(sheet);
      this.sheets = this.sheets.filter((item) => item !== sheet);
      if (this.activeId === sheet.id) this.activeId = this.sheets[Math.max(0, index - 1)].id;
    });
  }

  moveSheet(sheet: WbSheet, to: number): void {
    this.transaction(() => {
      const list = this.sheets.filter((item) => item !== sheet);
      list.splice(Math.max(0, Math.min(to, list.length)), 0, sheet);
      this.sheets = list;
    });
  }

  // ------------------------------------------------------------ text formats

  /**
   * The cells as delimited text. With `escapeFormulas`, a text that another spreadsheet would run as a
   * formula (it starts with `=`, `+`, `-` or `@`) is written with an apostrophe before it.
   *
   * With few cells far apart, each line ends at its last value and the empty rows are blank lines; past the most
   * fields that can be written, it throws.
   */
  toDelimited(
    sheet: WbSheet,
    range: CyrCellRange | null,
    delimiter: string,
    format: WbFormat,
    options: { escapeFormulas?: boolean } = {},
  ): string {
    const area = range ?? this.usedRange(sheet);
    if (!area) return '';
    const ends = (area.bottom - area.top + 1) * (area.right - area.left + 1) > MAX_FIELDS ? this.lineEnds(sheet, area) : null;
    const lines: string[] = [];
    for (let row = area.top; row <= area.bottom; row++) {
      if (sheet.hiddenRows.has(row)) continue;
      const fields: string[] = [];
      for (let col = area.left; col <= (ends ? (ends.get(row) ?? -1) : area.right); col++) {
        let text = this.display(sheet, row, col, format);
        // Numbers and dates are data; only what is text in the cell can be a formula elsewhere.
        if (options.escapeFormulas && typeof this.value(sheet, row, col) === 'string') text = cyrEscapeCsvFormula(text);
        fields.push(/["\n\r]/.test(text) || text.includes(delimiter) ? `"${text.replace(/"/g, '""')}"` : text);
      }
      lines.push(fields.join(delimiter));
    }
    return lines.join(delimiter === '\t' ? '\n' : '\r\n');
  }

  /** The last column with a value in each row of a range that has one. */
  private lineEnds(sheet: WbSheet, area: CyrCellRange): Map<number, number> {
    const ends = new Map<number, number>();
    for (const [key, cell] of sheet.cells) {
      if ((cell.value === null || cell.value === '') && !cell.formula) continue;
      const { row, col } = keyPos(key);
      if (rangeContains(area, row, col) && col > (ends.get(row) ?? -1)) ends.set(row, col);
    }
    let fields = 0;
    ends.forEach((end) => (fields += end - area.left + 1));
    if (fields > MAX_FIELDS) throw new RangeError('The sheet has too many cells to be written as text');
    return ends;
  }

  /** Replaces the content of a sheet with CSV text. */
  importDelimited(sheet: WbSheet, text: string, delimiter: string, format: WbFormat): void {
    const rows = parseDelimited(text, delimiter).slice(0, MAX_ROWS);
    let width = 0;
    for (const line of rows) width = Math.max(width, line.length);
    this.transaction(() => {
      for (const [key] of [...sheet.cells]) {
        const { row, col } = keyPos(key);
        this.put(sheet, row, col, undefined);
      }
      sheet.rowCount = Math.min(MAX_ROWS, Math.max(DEFAULT_ROWS, rows.length + 1));
      sheet.colCount = Math.min(MAX_COLS, Math.max(DEFAULT_COLS, width + 1));
      sheet.merges = [];
      sheet.filterRange = null;
      sheet.filters = new Map();
      rows.forEach((line, row) =>
        line.forEach((raw, col) => {
          if (raw === '') return;
          const parsed = parseInput(raw, format);
          this.put(sheet, row, col, { value: parsed.formula ? null : parsed.value, formula: parsed.formula, style: parsed.format ? { format: parsed.format } : undefined });
        }),
      );
    });
  }

  /** The smallest range that holds every non-empty cell. */
  usedRange(sheet: WbSheet): CyrCellRange | null {
    let range: CyrCellRange | null = null;
    for (const [key, cell] of sheet.cells) {
      if ((cell.value === null || cell.value === '') && !cell.formula) continue;
      const { row, col } = keyPos(key);
      range = range
        ? { top: Math.min(range.top, row), left: Math.min(range.left, col), bottom: Math.max(range.bottom, row), right: Math.max(range.right, col) }
        : { top: row, left: col, bottom: row, right: col };
    }
    return range;
  }

  /** Where Ctrl + an arrow lands: the edge of the block of data, as in other spreadsheets. */
  jump(sheet: WbSheet, row: number, col: number, dRow: number, dCol: number): { row: number; col: number } {
    const filled = (r: number, c: number) => {
      const v = this.value(sheet, r, c);
      return v !== null && v !== '';
    };
    const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < sheet.rowCount && c < sheet.colCount;
    let r = row;
    let c = col;
    const nextFilled = inside(r + dRow, c + dCol) && filled(r + dRow, c + dCol);
    if (filled(r, c) && nextFilled) {
      while (inside(r + dRow, c + dCol) && filled(r + dRow, c + dCol)) {
        r += dRow;
        c += dCol;
      }
      return { row: r, col: c };
    }
    r += dRow;
    c += dCol;
    while (inside(r, c) && !filled(r, c)) {
      r += dRow;
      c += dCol;
    }
    if (!inside(r, c)) {
      return { row: Math.max(0, Math.min(sheet.rowCount - 1, r - dRow)), col: Math.max(0, Math.min(sheet.colCount - 1, c - dCol)) };
    }
    return { row: r, col: c };
  }

  /** The lowest and the highest number of a color scale. */
  private scaleOf(sheet: WbSheet, item: CyrSpreadsheetConditionalFormat, range: CyrCellRange): { min: number; max: number } {
    // By sheet too: the copy of a sheet shares its formats, but not its numbers.
    let known = this.scales.get(sheet);
    if (!known) this.scales.set(sheet, (known = new Map()));
    let scale = known.get(item);
    if (scale) return scale;
    scale = { min: Infinity, max: -Infinity };
    for (const [key, cell] of sheet.cells) {
      const value = cell.formula ? cell.computed : cell.value;
      if (typeof value !== 'number') continue;
      const { row, col } = keyPos(key);
      if (!rangeContains(range, row, col)) continue;
      scale.min = Math.min(scale.min, value);
      scale.max = Math.max(scale.max, value);
    }
    known.set(item, scale);
    return scale;
  }

  /** The style a conditional format gives to a cell, merged over its own. */
  conditionalStyle(sheet: WbSheet, row: number, col: number): CyrSpreadsheetCellStyle | null {
    let result: CyrSpreadsheetCellStyle | null = null;
    for (const item of sheet.conditional) {
      const range = parseRange(item.range);
      if (!range || !rangeContains(range, row, col)) continue;
      const value = this.value(sheet, row, col);
      const rule = item.rule;
      if (rule.type === 'colorScale') {
        const low = cssColor(rule.minColor);
        const high = cssColor(rule.maxColor);
        if (typeof value !== 'number' || !low || !high) continue;
        const { min, max } = this.scaleOf(sheet, item, range);
        const t = max === min ? 0.5 : (value - min) / (max - min);
        result = { ...(result ?? {}), background: `color-mix(in oklab, ${high} ${Math.round(t * 100)}%, ${low})` };
        continue;
      }
      if (value === null || isError(value)) continue;
      let pass = false;
      if (rule.type === 'between') pass = typeof value === 'number' && value >= rule.min && value <= rule.max;
      else {
        const target = rule.value;
        const c = typeof value === 'number' && typeof target === 'number' ? value - target : textOrder('base').compare(String(value), String(target));
        pass = rule.type === 'greater' ? c > 0 : rule.type === 'less' ? c < 0 : rule.type === 'equal' ? c === 0 : c !== 0;
      }
      if (pass) result = { ...(result ?? {}), ...rule.style };
    }
    return result;
  }
}

function serializeMeta(list: SheetMeta[]): unknown {
  return list.map((m) => ({
    ...m,
    colWidths: [...m.colWidths],
    rowHeights: [...m.rowHeights],
    filters: [...m.filters].map(([k, v]) => [k, [...v]]),
  }));
}

function isEmptyCell(cell: WbCell): boolean {
  return (cell.value === null || cell.value === undefined || cell.value === '') && !cell.formula && !cell.style && !cell.readonly && !cell.validation;
}

/** The format of filters saved up to 0.5.0, whatever the one of the component was. */
const PLAIN_FORMAT: WbFormat = { locale: undefined, currency: 'USD' };

function longest(lines: readonly (readonly unknown[])[]): number {
  let length = 0;
  for (const line of lines) length = Math.max(length, line.length);
  return length;
}

/** What a filter keeps of a value: the value itself, so the filter is the same in every language and currency. */
export function filterKey(value: CyrScalar): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(cleanNumber(value) + 0);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  return isError(value) ? value.code : String(value);
}

/** Moves a range with the rows or columns inserted or deleted (negative `count`) around it. */
function shiftRange(range: CyrCellRange, axis: 'row' | 'col', index: number, count: number): CyrCellRange | null {
  const span = axis === 'row' ? shiftSpan(range.top, range.bottom, index, count, MAX_ROWS) : shiftSpan(range.left, range.right, index, count, MAX_COLS);
  if (!span) return null;
  return axis === 'row' ? { ...range, top: span[0], bottom: span[1] } : { ...range, left: span[0], right: span[1] };
}

/**
 * A color of the data that is safe to write in a style, or undefined. A workbook can come from someone else: a text
 * with more than a color in it could add its own rules, or make the browser ask a server for a picture.
 */
export function cssColor(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 200 && /^[\p{L}\p{N}_\s#%.,()/+*-]+$/u.test(value) && !/\/\*|(?:url|src|image|image-set|element|paint)\s*\(/i.test(value)
    ? value
    : undefined;
}

/** Decimals a number format can show, whatever the data asks for. */
export function safeDecimals(decimals: unknown): number | undefined {
  return decimals === undefined || decimals === null || !Number.isFinite(Number(decimals)) ? undefined : Math.max(0, Math.min(MAX_DECIMALS, Math.trunc(Number(decimals))));
}

// ---------------------------------------------------------------- input and display

interface LocaleInfo {
  decimal: string;
  group: string;
  grouped: RegExp | null;
  /** How the language writes a date: the order of its parts, the sign between them, and whether a space follows it. */
  order: ('day' | 'month' | 'year')[];
  dateSign: string;
  spacedDate: boolean;
  /** Its digits from 0 to 9, when they are not the usual ones. */
  digits: string | null;
  /** Its words for the two halves of the day. */
  morning: string;
  afternoon: string;
}

const localeCache = new Map<string, LocaleInfo>();

const CURRENCY_SIGNS = '$€£¥';

/**
 * An amount with a currency sign before or after it ("$ 12", "-€5", "12 €"), split into its sign
 * and its number. Read by position, not with a pattern: any text takes one pass.
 */
function moneyParts(text: string): { negative: boolean; amount: string } | null {
  const signed = text.startsWith('-') || text.startsWith('+');
  const negative = text.startsWith('-');
  const rest = signed ? text.slice(1) : text;
  const start = rest.trimStart();
  let amount = '';
  if (start.length > 1 && CURRENCY_SIGNS.includes(start[0])) {
    amount = start.slice(1).trimStart();
  } else if (rest.length > 1 && CURRENCY_SIGNS.includes(rest[rest.length - 1])) {
    amount = rest.slice(0, -1).trimEnd();
  }
  return amount.length > 0 ? { negative, amount } : null;
}

/** The marks that only set the direction of the text, which some languages write around dates and numbers. */
const DIRECTION_MARKS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

function localeInfo(locale: string | undefined): LocaleInfo {
  const key = locale ?? '';
  let info = localeCache.get(key);
  if (!info) {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
    const date = dateFormat(locale, 'date').formatToParts(new Date(Date.UTC(2026, 10, 25)));
    const order = date
      .filter((p) => p.type === 'day' || p.type === 'month' || p.type === 'year')
      .map((p) => p.type as 'day' | 'month' | 'year');
    const between = (date.find((p, i) => p.type === 'literal' && i > 0)?.value ?? '').replace(DIRECTION_MARKS, '');
    const dateSign = between.trim()[0];
    const digits = [...new Intl.NumberFormat(locale, { useGrouping: false }).format(9_876_543_210)].reverse().join('');
    const half = (hour: number) =>
      new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
        .formatToParts(new Date(Date.UTC(2026, 0, 1, hour)))
        .find((p) => p.type === 'dayPeriod')
        ?.value.trim()
        .toLowerCase() ?? '';
    const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';
    const group = parts.find((p) => p.type === 'group')?.value ?? ',';
    const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    info = {
      decimal,
      group,
      // A number with its thousands in groups of three: 1.234.567,8 or 1,234,567.8. A space as the
      // separator needs no pattern, because spaces are removed before reading the number.
      grouped: /\s/.test(group) || group === '' ? null : new RegExp(`^[-+]?\\d{1,3}(?:${literal(group)}\\d{3})+(?:${literal(decimal)}\\d*)?$`),
      order: order.length === 3 ? order : ['year', 'month', 'day'],
      dateSign: '/.-'.includes(dateSign ?? ' ') ? dateSign : '/',
      spacedDate: /^\.\s/.test(between),
      digits: digits === '0123456789' || digits.length !== 10 ? null : digits,
      morning: half(9),
      afternoon: half(21),
    };
    localeCache.set(key, info);
  }
  return info;
}

/** A text as it is read: with the usual digits, and without the marks that only set its direction. */
function plainText(text: string, info: LocaleInfo): string {
  const plain = text.replace(DIRECTION_MARKS, '');
  return info.digits ? plain.replace(/\p{Nd}/gu, (digit) => (info.digits!.includes(digit) ? String(info.digits!.indexOf(digit)) : digit)) : plain;
}

export function decimalSeparator(locale: string | undefined): string {
  return localeInfo(locale).decimal;
}

/** What a typed text means to a cell. `format` is the one the text was written with, if any. */
export interface WbEntry {
  value: CyrSpreadsheetValue;
  formula?: string;
  format?: CyrSpreadsheetCellStyle['format'];
}

/** The option of a list that a text names, or undefined. Options are texts: "21%", "001" or "2.0" are kept as they are written. */
function listEntry(rule: CyrSpreadsheetValidation | undefined, text: string, cellFormat?: CyrSpreadsheetCellStyle['format']): WbEntry | undefined {
  const wanted = text.trim().toLowerCase();
  if (rule?.type !== 'list' || wanted === '') return undefined;
  const option = rule.options.find((item) => item.trim().toLowerCase() === wanted);
  if (option === undefined) return undefined;
  if (cellFormat === 'text') return { value: option };
  // Whole options that are a number, or TRUE and FALSE, are that value, so formulas can use them.
  if (String(Number(option)) === option && Number.isFinite(Number(option))) return { value: Number(option) };
  const upper = option.toUpperCase();
  return { value: upper === 'TRUE' || upper === 'FALSE' ? upper === 'TRUE' : option };
}

/** Reads a text typed in a cell: one of the options of its list, or what `parseInput` makes of it. */
function readEntry(text: string, cell: WbCell | undefined, format: WbFormat): WbEntry {
  return listEntry(cell?.validation, text, cell?.style?.format) ?? parseInput(text, format, cell?.style?.format);
}

/** A copy of a cell with the formula it has in its new place, where the value a file gave to the first one means nothing. */
function copiedCell(cell: WbCell, formula: string | undefined): WbCell {
  return formula && cell.imported ? { ...cell, formula, value: null, inputs: undefined } : { ...cell, formula };
}

/** A cell after an entry. The format of the text becomes the one of the cell when it has none. */
function enteredCell(cell: WbCell | undefined, entry: WbEntry): WbCell {
  const style = entry.format && !cell?.style?.format ? { ...cell?.style, format: entry.format } : cell?.style;
  return { ...cell, value: entry.formula ? null : entry.value, formula: entry.formula, style, computed: undefined, imported: undefined, inputs: undefined };
}

/** Reads what the user typed: a formula, a number (with the locale's separators), a percent, an amount, a date or text. */
export function parseInput(text: string, format: WbFormat, cellFormat?: CyrSpreadsheetCellStyle['format']): WbEntry {
  const raw = text;
  const trimmed = raw.trim();
  if (trimmed === '') return { value: null };
  if (trimmed.startsWith('=') && trimmed.length > 1) return { value: null, formula: trimmed };
  if (raw.startsWith("'")) return { value: raw.slice(1) };
  if (cellFormat === 'text') return { value: raw };
  const upper = trimmed.toUpperCase();
  if (upper === 'TRUE' || upper === 'FALSE') return { value: upper === 'TRUE' };
  const info = localeInfo(format.locale);
  const toNumber = (s: string): number | null => {
    const compact = s.replace(/\s/g, '');
    let normalized = compact;
    if (info.grouped?.test(compact)) {
      // The thousands separator counts only where it groups three digits: in Spanish "1.234" is 1234,
      // and "3.14" is a number with a decimal point, as pasted from other places.
      normalized = compact.split(info.group).join('').replace(info.decimal, '.');
    } else if (info.decimal !== '.' && compact.includes(info.decimal)) {
      // Both a decimal comma and a point, out of the locale's grouping: not a number that can be trusted.
      if (compact.includes('.')) return null;
      normalized = compact.replace(info.decimal, '.');
    }
    // Each digit can be read in one way only, so a long text that is not a number is refused in one pass.
    if (!/^[-+]?(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?$/i.test(normalized)) return null;
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  };
  const plain = plainText(trimmed, info).trim();
  if (plain.endsWith('%') || plain.endsWith('٪')) {
    const n = toNumber(plain.slice(0, -1));
    if (n !== null) return { value: n / 100, format: 'percent' };
  }
  const money = moneyParts(plain);
  if (money) {
    const n = toNumber(money.amount);
    if (n !== null) return { value: money.negative ? -n : n, format: 'currency' };
  }
  const n = toNumber(plain);
  if (n !== null) return { value: n };
  const date = parseDate(plain, info);
  if (date !== null) return { value: date.serial, format: date.time ? 'datetime' : 'date' };
  return { value: raw };
}

/** The time at the end of a date, as a fraction of a day: "10:20", "10:20:30", "10.20 PM" or "下午10:20". */
function parseTime(text: string, info: LocaleInfo): number | null {
  const match = /^(\D*?)(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(\D*)$/.exec(text);
  if (!match) return null;
  let hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = Number(match[4] ?? 0);
  const half = (match[1] + match[5]).replace(/\s+/g, ' ').trim().toLowerCase();
  if (half) {
    const letters = half.replace(/[\s.]/g, '');
    const afternoon = half === info.afternoon || letters === 'pm';
    if ((!afternoon && half !== info.morning && letters !== 'am') || hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (afternoon ? 12 : 0);
  }
  return hours > 23 || minutes > 59 || seconds > 59 ? null : hours * 3600 + minutes * 60 + seconds;
}

function parseDate(text: string, info: LocaleInfo): { serial: number; time: boolean } | null {
  // No date is longer than this, and a short text cannot be slow to read.
  if (text.length > 60) return null;
  let parts: [number, number, number];
  let rest: string;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[ T](?=\d))/.exec(text);
  if (iso) {
    parts = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    rest = text.slice(iso[0].length);
  } else {
    // "25. 12. 2026" is a date only where the language writes it so.
    const local = (info.spacedDate ? /^(\d{1,4})(?:[/-]|\. ?)(\d{1,2})(?:[/-]|\. ?)(\d{1,4})\.?(?:$|[,،]? )/ : /^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})(?:$|[,،]? )/).exec(text.replace(/\s/g, ' '));
    if (!local) return null;
    const part = (type: 'day' | 'month' | 'year') => Number(local[info.order.indexOf(type) + 1]);
    parts = [part('year'), part('month'), part('day')];
    if (parts[0] < 100) parts[0] += 2000;
    rest = text.slice(local[0].length);
  }
  const [year, month, day] = parts;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const serial = dateSerial(year, month - 1, day);
  // The 31st of a month without one is not a date.
  if (serialToDate(serial).getUTCMonth() !== month - 1) return null;
  if (rest.trim() === '') return { serial, time: false };
  const time = parseTime(rest.trim(), info);
  return time === null ? null : { serial: dateSerial(year, month - 1, day, 0, 0, time), time: true };
}

/**
 * A date as the editor shows it: the way the cell does, when that text can be read back as the same moment.
 * Otherwise with the whole year and the time (languages with another calendar or other words), and as a last
 * resort in the order every language reads: 2026-12-25 10:20:30.
 */
export function dateEditText(value: number, kind: 'date' | 'datetime', format: WbFormat): string {
  const date = serialToDate(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const info = localeInfo(format.locale);
  const two = (n: number) => String(n).padStart(2, '0');
  const parts = { year: String(date.getUTCFullYear()), month: String(date.getUTCMonth() + 1), day: String(date.getUTCDate()) };
  const seconds = date.getUTCSeconds() ? `:${two(date.getUTCSeconds())}` : '';
  const hasTime = kind === 'datetime' || seconds !== '' || date.getUTCHours() > 0 || date.getUTCMinutes() > 0;
  const time = hasTime ? ` ${two(date.getUTCHours())}:${two(date.getUTCMinutes())}${seconds}` : '';
  const iso = `${parts.year.padStart(4, '0')}-${two(Number(parts.month))}-${two(Number(parts.day))}${time}`;
  const texts = [formatValue(value, hasTime ? 'datetime' : 'date', undefined, format), info.order.map((type) => parts[type]).join(info.dateSign) + time];
  const same = (text: string) => {
    const again = parseInput(text, format).value;
    // Less than a second apart: the text does not show the fractions.
    return typeof again === 'number' && Math.abs(again - value) < 0.999 / 86_400;
  };
  return texts.find(same) ?? iso;
}

const formats = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

/** A formatter, made once for each language and set of options: making one takes far longer than using it. */
function numberFormat(locale: string | undefined, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${options.style}|${options.currency}|${options.minimumFractionDigits}|${options.maximumFractionDigits}|${options.useGrouping}`;
  let formatter = formats.get(key) as Intl.NumberFormat | undefined;
  if (!formatter) formats.set(key, (formatter = new Intl.NumberFormat(locale, options)));
  return formatter;
}

function dateFormat(locale: string | undefined, kind: 'date' | 'datetime'): Intl.DateTimeFormat {
  const key = `${locale}|${kind}`;
  let formatter = formats.get(key) as Intl.DateTimeFormat | undefined;
  if (!formatter) {
    // Serial numbers have no time zone: they are the date and time that a clock shows.
    const parts: Intl.DateTimeFormatOptions = kind === 'date' ? { year: 'numeric', month: 'numeric', day: 'numeric' } : { dateStyle: 'short', timeStyle: 'short' };
    formats.set(key, (formatter = new Intl.DateTimeFormat(locale, { ...parts, timeZone: 'UTC' })));
  }
  return formatter;
}

/** Formats a value for display. */
export function formatValue(value: CyrScalar, kind: CyrSpreadsheetCellStyle['format'], decimals: number | undefined, format: WbFormat): string {
  if (value === null || value === undefined) return '';
  if (isError(value)) return value.code;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'string') return value;
  const { locale, currency } = format;
  const fixed = safeDecimals(decimals);
  const places = (standard: number) => ({ minimumFractionDigits: fixed ?? standard, maximumFractionDigits: fixed ?? standard });
  // Without the noise of binary arithmetic, and without a sign on a zero.
  const n = cleanNumber(value) + 0;
  switch (kind) {
    case 'number':
      return numberFormat(locale, places(2)).format(n);
    case 'currency':
      return numberFormat(locale, { style: 'currency', currency, ...places(2) }).format(n);
    case 'percent':
      return numberFormat(locale, { style: 'percent', minimumFractionDigits: fixed ?? 0, maximumFractionDigits: fixed ?? 2 }).format(n);
    case 'date':
    case 'datetime': {
      const date = serialToDate(value);
      return Number.isNaN(date.getTime()) ? String(value) : dateFormat(locale, kind).format(date);
    }
    case 'text':
      return String(n);
    default:
      return fixed !== undefined
        ? numberFormat(locale, { ...places(0), useGrouping: false }).format(n)
        : numberFormat(locale, { maximumFractionDigits: 10, useGrouping: false }).format(Number(n.toFixed(10)) + 0);
  }
}

/** Why an entry was rejected. `message` is the rule's own text, when it has one. */
export interface WbProblem {
  kind: 'list' | 'number' | 'integer' | 'range' | 'date' | 'readonly';
  message?: string;
  detail: string[];
}

function isProblem(value: WbCell | WbProblem | undefined): value is WbProblem {
  return value !== undefined && 'kind' in value;
}

/** Checks an entry against a cell's validation; returns the problem, or null. */
export function validate(rule: CyrSpreadsheetValidation | undefined, value: CyrSpreadsheetValue, format: WbFormat): WbProblem | null {
  if (!rule || value === null || value === '') return null;
  const fail = (kind: WbProblem['kind'], detail: string[] = []): WbProblem => ({ kind, message: rule.message, detail });
  switch (rule.type) {
    case 'list':
      return rule.options.some((option) => option.toLowerCase() === String(value).toLowerCase()) ? null : fail('list', [rule.options.join(', ')]);
    case 'number': {
      if (typeof value !== 'number') return fail('number');
      if (rule.integer && !Number.isInteger(value)) return fail('integer');
      if ((rule.min !== undefined && value < rule.min) || (rule.max !== undefined && value > rule.max)) {
        return fail('range', [formatValue(rule.min ?? -Infinity, 'general', undefined, format), formatValue(rule.max ?? Infinity, 'general', undefined, format)]);
      }
      return null;
    }
    case 'date': {
      if (typeof value !== 'number') return fail('date');
      const min = rule.min ? parseInput(rule.min, format).value : null;
      const max = rule.max ? parseInput(rule.max, format).value : null;
      if ((typeof min === 'number' && value < min) || (typeof max === 'number' && value > max)) {
        return fail('range', [typeof min === 'number' ? formatValue(min, 'date', undefined, format) : '…', typeof max === 'number' ? formatValue(max, 'date', undefined, format) : '…']);
      }
      return null;
    }
  }
}

/** Splits CSV or TSV text into rows of fields, with quoted fields as in RFC 4180. */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  row.push(field);
  rows.push(row);
  return rows;
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** The series a run of cells starts, as a function of the offset from its first cell; null when it is not one. */
function seriesOf(cells: (WbCell | undefined)[]): ((offset: number) => CyrSpreadsheetValue) | null {
  if (cells.some((cell) => !cell || cell.formula)) return null;
  const values = cells.map((cell) => cell!.value);
  if (values.every((v) => typeof v === 'number')) {
    const nums = values as number[];
    if (nums.length === 1) {
      // A single date continues day by day; a single number is copied.
      return cells[0]!.style?.format === 'date' ? (offset) => nums[0] + offset : null;
    }
    const step = (nums[nums.length - 1] - nums[0]) / (nums.length - 1);
    return (offset) => {
      const n = nums[0] + step * offset;
      // Next to the numbers it comes from, what is left of -0.3 + 0.3 is noise.
      return Math.abs(n) < Math.abs(nums[0]) * 1e-14 ? 0 : cleanNumber(n);
    };
  }
  if (values.every((v) => typeof v === 'string')) {
    const texts = values as string[];
    for (const list of [DAYS, MONTHS]) {
      const short = list.map((name) => name.slice(0, 3));
      const find = (s: string) => {
        const lower = s.toLowerCase();
        const i = list.indexOf(lower);
        return i >= 0 ? { i, names: list } : short.indexOf(lower) >= 0 ? { i: short.indexOf(lower), names: short } : null;
      };
      const first = find(texts[0]);
      if (first && texts.every((t) => find(t))) {
        const step = texts.length > 1 ? (find(texts[1])!.i - first.i + list.length) % list.length || 1 : 1;
        const capital = texts[0][0] === texts[0][0].toUpperCase();
        return (offset) => {
          const name = first.names[(((first.i + step * offset) % list.length) + list.length) % list.length];
          return capital ? name[0].toUpperCase() + name.slice(1) : name;
        };
      }
    }
    // Where the digits at the end start, read from the end: any text takes one pass.
    const digitsAt = (t: string) => {
      let at = t.length;
      while (at > 0 && t[at - 1] >= '0' && t[at - 1] <= '9') at--;
      return at;
    };
    const start = texts[0].slice(0, digitsAt(texts[0]));
    if (texts.every((t) => digitsAt(t) < t.length && t.slice(0, digitsAt(t)) === start)) {
      const nums = texts.map((t) => Number(t.slice(start.length)));
      const step = nums.length > 1 ? (nums[nums.length - 1] - nums[0]) / (nums.length - 1) : 1;
      return (offset) => `${start}${nums[0] + step * offset}`;
    }
  }
  return null;
}

export { normalizeRange, rangeRef, parseRange, cellAddress, columnName };
