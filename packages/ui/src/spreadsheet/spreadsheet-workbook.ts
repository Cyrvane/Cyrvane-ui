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
} from './spreadsheet-address';
import {
  CyrFormulaError,
  type CyrScalar,
  adjustFormula,
  dateToSerial,
  evaluateFormula,
  formulaReferences,
  formulaReturnsDate,
  parseFormula,
  renameSheetInFormula,
  serialToDate,
  shiftFormula,
} from './spreadsheet-formula';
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
  /** Shown values per filtered column. */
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

export const DEFAULT_ROWS = 1000;
export const DEFAULT_COLS = 26;
export { MAX_COLS, MAX_ROWS };

let nextSheetId = 0;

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
  /** Changes of the last transaction, for `cellsChange`. */
  lastChanges: { sheet: string; changes: CyrSpreadsheetCellChange[] }[] = [];

  constructor(data: CyrSpreadsheetData | null, private now: () => Date = () => new Date()) {
    this.load(data);
  }

  // ------------------------------------------------------------ loading and saving

  load(data: CyrSpreadsheetData | null): void {
    const sheets = data?.sheets?.length ? data.sheets : [{ id: 'sheet1', name: 'Sheet1', cells: {} }];
    this.sheets = sheets.map((sheet) => this.importSheet(sheet));
    this.activeId = data?.activeSheet && this.sheets.some((s) => s.id === data.activeSheet) ? data.activeSheet : this.sheets[0].id;
    this.undoStack = [];
    this.redoStack = [];
    this.recalc();
  }

  private importSheet(sheet: CyrSpreadsheetSheet): WbSheet {
    const cells = new Map<number, WbCell>();
    let maxRow = 0;
    let maxCol = 0;
    for (const [address, cell] of Object.entries(sheet.cells ?? {})) {
      const pos = parseAddress(address);
      if (!pos) continue;
      maxRow = Math.max(maxRow, pos.row);
      maxCol = Math.max(maxCol, pos.col);
      cells.set(cellKey(pos.row, pos.col), {
        value: cell.value ?? null,
        formula: cell.formula ? (cell.formula.startsWith('=') ? cell.formula : '=' + cell.formula) : undefined,
        style: cell.style,
        readonly: cell.readonly,
        validation: cell.validation,
      });
    }
    const colWidths = new Map<number, number>();
    for (const [letters, width] of Object.entries(sheet.columnWidths ?? {})) {
      const col = columnIndex(letters);
      if (col >= 0) colWidths.set(col, width);
    }
    const rowHeights = new Map<number, number>();
    for (const [row, height] of Object.entries(sheet.rowHeights ?? {})) rowHeights.set(Number(row) - 1, height);
    const filters = new Map<number, Set<string>>();
    for (const [letters, shown] of Object.entries(sheet.filters ?? {})) {
      const col = columnIndex(letters);
      if (col >= 0) filters.set(col, new Set(shown));
    }
    nextSheetId++;
    return {
      id: sheet.id || `sheet-${nextSheetId}`,
      name: sheet.name,
      cells,
      rowCount: Math.min(MAX_ROWS, Math.max(sheet.rowCount ?? DEFAULT_ROWS, maxRow + 1)),
      colCount: Math.min(MAX_COLS, Math.max(sheet.columnCount ?? DEFAULT_COLS, maxCol + 1)),
      colWidths,
      rowHeights,
      frozenRows: sheet.frozenRows ?? 0,
      frozenCols: sheet.frozenColumns ?? 0,
      merges: (sheet.merges ?? []).map(parseRange).filter((r): r is CyrCellRange => r !== null),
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
    const style = cell.style;
    let kind = style?.format;
    let decimals = style?.decimals;
    if (!kind && cell.formula && typeof value === 'number') {
      const node = parseFormula(cell.formula);
      if (formulaReturnsDate(node)) kind = 'date';
      else {
        // A formula without a format of its own shows its result like the first cell it reads, as other spreadsheets do.
        const first = formulaReferences(node)[0];
        const target = first && (first.sheet === undefined ? sheet : this.sheetByName(first.sheet));
        const source = target ? target.cells.get(cellKey(first.t === 'ref' ? first.row : first.top, first.t === 'ref' ? first.col : first.left))?.style : undefined;
        if (source?.format && ['currency', 'number', 'percent'].includes(source.format) && !cell.formula.includes('/') && (source.format !== 'percent' || !cell.formula.includes('*'))) {
          kind = source.format;
          decimals ??= source.decimals;
        }
      }
    }
    return formatValue(value, kind ?? 'general', decimals, format);
  }

  /** What the editor shows: the formula, or the value as typed. */
  editText(sheet: WbSheet, row: number, col: number, format: WbFormat): string {
    const cell = sheet.cells.get(cellKey(row, col));
    if (!cell) return '';
    if (cell.formula) return cell.formula;
    const value = cell.value;
    if (value === null) return '';
    if (typeof value === 'number' && (cell.style?.format === 'date' || cell.style?.format === 'datetime')) {
      return formatValue(value, cell.style.format, undefined, format);
    }
    if (typeof value === 'number' && cell.style?.format === 'percent') return `${round10(value * 100)}%`;
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
    if (typeof value === 'number') return String(round10(value)).replace('.', decimalSeparator(format.locale));
    if (typeof value === 'string') {
      // Text that would be read back as something else ("00123", "TRUE", "=A1", a date) keeps its
      // apostrophe, so confirming the editor without a change leaves it as it was.
      const again = parseInput(value, format, cell.style?.format);
      return again.formula !== undefined || again.value !== value ? "'" + value : value;
    }
    return isError(value) ? value.code : String(value);
  }

  // ------------------------------------------------------------ recalculation

  /** Recomputes every formula in dependency order, without recursion, and marks circular references. */
  recalc(): void {
    const sheetOfName = new Map(this.sheets.map((sheet) => [sheet.name.toLowerCase(), sheet]));
    const formulaKeys = new Map<WbSheet, number[]>();
    for (const sheet of this.sheets) {
      const keys: number[] = [];
      for (const [key, cell] of sheet.cells) if (cell.formula) keys.push(key);
      formulaKeys.set(sheet, keys);
    }
    // 1 = on the stack, 2 = done
    const state = new Map<WbCell, 1 | 2>();
    const inCycle = new Set<WbCell>();
    const resolve = (sheet: WbSheet, name: string | undefined) => (name === undefined ? sheet : sheetOfName.get(name.toLowerCase()));

    const dependencies = (sheet: WbSheet, cell: WbCell): WbCell[] => {
      const deps: WbCell[] = [];
      for (const ref of formulaReferences(parseFormula(cell.formula!))) {
        const target = resolve(sheet, ref.sheet);
        if (!target) continue;
        if (ref.t === 'ref') {
          const dep = target.cells.get(cellKey(ref.row, ref.col));
          if (dep?.formula) deps.push(dep);
        } else {
          // Walk whichever is smaller: the cells of the range or the formulas of the sheet.
          const keys = formulaKeys.get(target) ?? [];
          const area = (ref.bottom - ref.top + 1) * (ref.right - ref.left + 1);
          if (area < keys.length) {
            for (let row = ref.top; row <= ref.bottom; row++) {
              for (let col = ref.left; col <= ref.right; col++) {
                const dep = target.cells.get(cellKey(row, col));
                if (dep?.formula) deps.push(dep);
              }
            }
          } else {
            for (const key of keys) {
              const { row, col } = keyPos(key);
              if (row >= ref.top && row <= ref.bottom && col >= ref.left && col <= ref.right) deps.push(target.cells.get(key)!);
            }
          }
        }
      }
      return deps;
    };
    const owner = new Map<WbCell, WbSheet>();
    for (const [sheet, keys] of formulaKeys) for (const key of keys) owner.set(sheet.cells.get(key)!, sheet);

    const compute = (cell: WbCell) => {
      const sheet = owner.get(cell)!;
      if (inCycle.has(cell)) {
        cell.computed = new CyrFormulaError('#CIRC!');
        return;
      }
      cell.computed = evaluateFormula(parseFormula(cell.formula!), {
        cell: (name, row, col) => {
          const target = resolve(sheet, name);
          return target ? this.value(target, row, col) : new CyrFormulaError('#REF!');
        },
        hasSheet: (name) => sheetOfName.has(name.toLowerCase()),
        now: this.now,
      });
    };

    for (const [sheet, keys] of formulaKeys) {
      for (const key of keys) {
        const start = sheet.cells.get(key)!;
        if (state.get(start) === 2) continue;
        const stack: { cell: WbCell; deps: WbCell[] | null; i: number }[] = [{ cell: start, deps: null, i: 0 }];
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (top.deps === null) {
            state.set(top.cell, 1);
            top.deps = dependencies(owner.get(top.cell)!, top.cell);
          }
          if (top.i < top.deps.length) {
            const dep = top.deps[top.i++];
            const seen = state.get(dep);
            if (seen === 1) {
              // Every cell on the stack from the dependency up is part of the loop.
              const from = stack.findIndex((frame) => frame.cell === dep);
              for (let i = from; i < stack.length; i++) inCycle.add(stack[i].cell);
            } else if (seen === undefined) {
              stack.push({ cell: dep, deps: null, i: 0 });
            }
            continue;
          }
          compute(top.cell);
          state.set(top.cell, 2);
          stack.pop();
        }
      }
    }
    for (const sheet of this.sheets) this.applyFilters(sheet);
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
        this.recalc();
        this.collectChanges(entry, false);
      } else {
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
    if (normalized) sheet.cells.set(key, normalized);
    else sheet.cells.delete(key);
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
      const cell = back ? change.before : change.after;
      if (cell) sheet.cells.set(change.key, cell);
      else sheet.cells.delete(change.key);
    }
    // Sheets brought back by undo get their cells from the entry.
    this.activeId = back ? entry.activeBefore : entry.activeAfter;
    if (!this.sheetById(this.activeId)) this.activeId = this.sheets[0].id;
    this.recalc();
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
   */
  setFromInput(sheet: WbSheet, row: number, col: number, text: string, format: WbFormat): WbProblem | null {
    const current = this.cell(sheet, row, col);
    if (current?.readonly) return { kind: 'readonly', detail: [] };
    const parsed = parseInput(text, format, current?.style?.format);
    const problem = validate(current?.validation, parsed.formula ? null : parsed.value, format);
    if (problem) return problem;
    const style = parsed.format && !current?.style?.format ? { ...current?.style, format: parsed.format } : current?.style;
    this.transaction(() =>
      this.put(sheet, row, col, { ...current, value: parsed.formula ? null : parsed.value, formula: parsed.formula, style, computed: undefined }),
    );
    return null;
  }

  /** Empties the values of a range, keeping the formats. */
  clearRange(sheet: WbSheet, range: CyrCellRange, what: 'values' | 'all' = 'values'): void {
    this.transaction(() => {
      for (const [key, cell] of [...sheet.cells]) {
        const { row, col } = keyPos(key);
        if (!rangeContains(range, row, col) || cell.readonly) continue;
        this.put(sheet, row, col, what === 'all' ? undefined : { ...cell, value: null, formula: undefined, computed: undefined });
      }
    });
  }

  /** Applies a style change to every cell of a range. `undefined` values remove that part of the style. */
  styleRange(sheet: WbSheet, range: CyrCellRange, patch: Partial<CyrSpreadsheetCellStyle>): void {
    this.transaction(() => {
      for (let row = range.top; row <= range.bottom; row++) {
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

  /** The cells of a range, to copy. */
  copyRange(sheet: WbSheet, range: CyrCellRange): (WbCell | undefined)[][] {
    const rows: (WbCell | undefined)[][] = [];
    for (let row = range.top; row <= range.bottom; row++) {
      const line: (WbCell | undefined)[] = [];
      for (let col = range.left; col <= range.right; col++) line.push(this.cell(sheet, row, col));
      rows.push(line);
    }
    return rows;
  }

  /**
   * Pastes cells at a position. Formulas move their relative references by the distance from where they
   * were copied; `valuesOnly` pastes what they show. Grows the sheet when the paste does not fit.
   */
  paste(
    sheet: WbSheet,
    at: { row: number; col: number },
    grid: (WbCell | undefined)[][],
    origin: { row: number; col: number } | null,
    options: { valuesOnly?: boolean; cut?: { sheet: WbSheet; range: CyrCellRange } } = {},
  ): CyrCellRange {
    const target = {
      top: at.row,
      left: at.col,
      bottom: Math.min(MAX_ROWS - 1, at.row + grid.length - 1),
      right: Math.min(MAX_COLS - 1, at.col + (grid[0]?.length ?? 1) - 1),
    };
    this.transaction(() => {
      if (options.cut) {
        const { sheet: from, range } = options.cut;
        for (let row = range.top; row <= range.bottom; row++) {
          for (let col = range.left; col <= range.right; col++) {
            // A read-only cell is copied, not moved; and a cell stays where it was when the place
            // it goes to cannot be written, so it is never lost.
            if (this.cell(from, row, col)?.readonly) continue;
            const line = grid[row - range.top];
            const lands = line !== undefined && col - range.left < line.length;
            if (lands && this.cell(sheet, at.row + row - range.top, at.col + col - range.left)?.readonly) continue;
            this.put(from, row, col, undefined);
          }
        }
      }
      sheet.rowCount = Math.min(MAX_ROWS, Math.max(sheet.rowCount, target.bottom + 1));
      sheet.colCount = Math.min(MAX_COLS, Math.max(sheet.colCount, target.right + 1));
      grid.forEach((line, r) =>
        line.forEach((cell, c) => {
          const row = at.row + r;
          const col = at.col + c;
          if (this.cell(sheet, row, col)?.readonly) return;
          if (!cell) {
            this.put(sheet, row, col, undefined);
            return;
          }
          if (options.valuesOnly) {
            const value = cell.formula ? cell.computed ?? null : cell.value;
            this.put(sheet, row, col, { value: isError(value) ? value.code : value, style: cell.style });
            return;
          }
          const formula = cell.formula && origin && !options.cut ? shiftFormula(cell.formula, row - (origin.row + r), col - (origin.col + c)) : cell.formula;
          this.put(sheet, row, col, { ...cell, formula, computed: undefined });
        }),
      );
    });
    return target;
  }

  /** Pastes text from another program: tab-separated values, one row per line. */
  pasteText(sheet: WbSheet, at: { row: number; col: number }, text: string, format: WbFormat): CyrCellRange {
    const rows = parseDelimited(text, '\t');
    const grid = rows.map((line) =>
      line.map((raw) => {
        if (raw === '') return undefined;
        const parsed = parseInput(raw, format);
        return { value: parsed.formula ? null : parsed.value, formula: parsed.formula, style: parsed.format ? { format: parsed.format } : undefined } satisfies WbCell;
      }),
    );
    return this.paste(sheet, at, grid, null);
  }

  /** Extends a range into a bigger one, continuing series (numbers, dates, text ending in a number, days, months). */
  fill(sheet: WbSheet, source: CyrCellRange, target: CyrCellRange, format: WbFormat): void {
    const vertical = target.left === source.left && target.right === source.right;
    this.transaction(() => {
      sheet.rowCount = Math.min(MAX_ROWS, Math.max(sheet.rowCount, target.bottom + 1));
      sheet.colCount = Math.min(MAX_COLS, Math.max(sheet.colCount, target.right + 1));
      const lanes = vertical ? source.right - source.left + 1 : source.bottom - source.top + 1;
      for (let lane = 0; lane < lanes; lane++) {
        const seed: { cell: WbCell | undefined; row: number; col: number }[] = [];
        const length = vertical ? source.bottom - source.top + 1 : source.right - source.left + 1;
        for (let i = 0; i < length; i++) {
          const row = vertical ? source.top + i : source.top + lane;
          const col = vertical ? source.left + lane : source.left + i;
          seed.push({ cell: this.cell(sheet, row, col), row, col });
        }
        const series = seriesOf(seed.map((item) => item.cell));
        const total = vertical ? target.bottom - target.top + 1 : target.right - target.left + 1;
        const start = vertical ? target.top : target.left;
        const sourceStart = vertical ? source.top : source.left;
        for (let i = 0; i < total; i++) {
          const pos = start + i;
          if (pos >= sourceStart && pos < sourceStart + length) continue;
          const row = vertical ? pos : source.top + lane;
          const col = vertical ? source.left + lane : pos;
          const offset = pos - sourceStart;
          const from = seed[((offset % length) + length) % length];
          if (this.cell(sheet, row, col)?.readonly) continue;
          if (series) {
            this.put(sheet, row, col, { ...from.cell, value: series(offset), formula: undefined, computed: undefined });
          } else if (from.cell?.formula) {
            this.put(sheet, row, col, { ...from.cell, formula: shiftFormula(from.cell.formula, row - from.row, col - from.col), computed: undefined });
          } else {
            this.put(sheet, row, col, from.cell ? { ...from.cell } : undefined);
          }
        }
      }
    });
    void format;
  }

  // ------------------------------------------------------------ rows and columns

  /** Inserts or deletes rows or columns (negative `count` deletes), moving cells and fixing every formula. */
  shift(sheet: WbSheet, axis: 'row' | 'col', index: number, count: number): void {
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
      for (const other of this.sheets) {
        for (const [key, cell] of [...other.cells]) {
          if (!cell.formula) continue;
          const next = adjustFormula(cell.formula, other.name, sheet.name, axis, index, count);
          if (next !== cell.formula) {
            const { row, col } = keyPos(key);
            this.put(other, row, col, { ...cell, formula: next, computed: undefined });
          }
        }
      }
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
      const shiftRange = (range: CyrCellRange): CyrCellRange | null => {
        const [a, b] = axis === 'row' ? [range.top, range.bottom] : [range.left, range.right];
        let start = a;
        let end = b;
        if (count > 0) {
          if (start >= index) start += count;
          if (end >= index) end += count;
        } else {
          const last = index - count - 1;
          if (start >= index && end <= last) return null;
          if (start > last) start += count;
          else if (start >= index) start = index;
          if (end > last) end += count;
          else if (end >= index) end = index - 1;
        }
        return axis === 'row' ? { ...range, top: start, bottom: end } : { ...range, left: start, right: end };
      };
      sheet.merges = sheet.merges.map(shiftRange).filter((r): r is CyrCellRange => r !== null && (r.top !== r.bottom || r.left !== r.right));
      sheet.filterRange = sheet.filterRange ? shiftRange(sheet.filterRange) : null;
    });
  }

  resize(sheet: WbSheet, axis: 'row' | 'col', index: number, size: number | null): void {
    this.transaction(() => {
      const map = axis === 'row' ? sheet.rowHeights : sheet.colWidths;
      if (size === null) map.delete(index);
      else map.set(index, Math.round(size));
    });
  }

  /** Sorts the rows of a range by one of its columns. Formulas move their relative references with their row. */
  sort(sheet: WbSheet, range: CyrCellRange, col: number, ascending: boolean, hasHeader: boolean): void {
    const top = hasHeader ? range.top + 1 : range.top;
    if (top >= range.bottom) return;
    const rows: { from: number; cells: (WbCell | undefined)[]; key: CyrScalar }[] = [];
    for (let row = top; row <= range.bottom; row++) {
      const cells: (WbCell | undefined)[] = [];
      for (let c = range.left; c <= range.right; c++) cells.push(this.cell(sheet, row, c));
      rows.push({ from: row, cells, key: this.value(sheet, row, col) });
    }
    rows.sort((a, b) => {
      // Empty cells go last whatever the order.
      if (a.key === null || a.key === '') return b.key === null || b.key === '' ? 0 : 1;
      if (b.key === null || b.key === '') return -1;
      const ka = isError(a.key) ? a.key.code : a.key;
      const kb = isError(b.key) ? b.key.code : b.key;
      const typeA = typeof ka === 'number' ? 0 : 1;
      const typeB = typeof kb === 'number' ? 0 : 1;
      const c = typeA !== typeB ? typeA - typeB : typeof ka === 'number' && typeof kb === 'number' ? ka - kb : String(ka).localeCompare(String(kb), undefined, { numeric: true, sensitivity: 'base' });
      return ascending ? c : -c;
    });
    this.transaction(() => {
      rows.forEach((item, i) => {
        const row = top + i;
        item.cells.forEach((cell, c) => {
          const col = range.left + c;
          this.put(sheet, row, col, cell?.formula ? { ...cell, formula: shiftFormula(cell.formula, row - item.from, 0), computed: undefined } : cell);
        });
      });
    });
  }

  merge(sheet: WbSheet, range: CyrCellRange): void {
    if (range.top === range.bottom && range.left === range.right) return;
    this.transaction(() => {
      sheet.merges = sheet.merges.filter((m) => !rangesIntersect(m, range));
      sheet.merges.push({ ...range });
      // Only the top-left cell keeps its value, as in other spreadsheets.
      for (let row = range.top; row <= range.bottom; row++) {
        for (let col = range.left; col <= range.right; col++) {
          if (row === range.top && col === range.left) continue;
          const cell = this.cell(sheet, row, col);
          if (cell) this.put(sheet, row, col, { ...cell, value: null, formula: undefined, computed: undefined });
        }
      }
    });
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

  /** Distinct values shown in a column of the filter range, for its list. */
  columnValues(sheet: WbSheet, col: number, format: WbFormat): string[] {
    if (!sheet.filterRange) return [];
    const values = new Set<string>();
    for (let row = sheet.filterRange.top + 1; row <= sheet.filterRange.bottom; row++) values.add(this.display(sheet, row, col, format));
    return [...values].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  private applyFilters(sheet: WbSheet): void {
    sheet.hiddenRows = new Set();
    if (!sheet.filterRange || !sheet.filters.size) return;
    const format: WbFormat = { locale: undefined, currency: 'USD' };
    for (let row = sheet.filterRange.top + 1; row <= sheet.filterRange.bottom; row++) {
      for (const [col, shown] of sheet.filters) {
        if (!shown.has(this.display(sheet, row, col, format))) {
          sheet.hiddenRows.add(row);
          break;
        }
      }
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
      for (const other of this.sheets) {
        for (const [key, cell] of [...other.cells]) {
          if (!cell.formula) continue;
          const next = renameSheetInFormula(cell.formula, from, name);
          if (next !== cell.formula) {
            const { row, col } = keyPos(key);
            this.put(other, row, col, { ...cell, formula: next, computed: undefined });
          }
        }
      }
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
    const lines: string[] = [];
    for (let row = area.top; row <= area.bottom; row++) {
      if (sheet.hiddenRows.has(row) && range === null) continue;
      const fields: string[] = [];
      for (let col = area.left; col <= area.right; col++) {
        let text = this.display(sheet, row, col, format);
        // Numbers and dates are data; only what is text in the cell can be a formula elsewhere.
        if (options.escapeFormulas && typeof this.value(sheet, row, col) === 'string') text = cyrEscapeCsvFormula(text);
        fields.push(/["\n\r]/.test(text) || text.includes(delimiter) ? `"${text.replace(/"/g, '""')}"` : text);
      }
      lines.push(fields.join(delimiter));
    }
    return lines.join(delimiter === '\t' ? '\n' : '\r\n');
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

  /** The style a conditional format gives to a cell, merged over its own. */
  conditionalStyle(sheet: WbSheet, row: number, col: number): CyrSpreadsheetCellStyle | null {
    let result: CyrSpreadsheetCellStyle | null = null;
    for (const item of sheet.conditional) {
      const range = parseRange(item.range);
      if (!range || !rangeContains(range, row, col)) continue;
      const value = this.value(sheet, row, col);
      const rule = item.rule;
      if (rule.type === 'colorScale') {
        if (typeof value !== 'number') continue;
        let min = Infinity;
        let max = -Infinity;
        for (let r = range.top; r <= range.bottom; r++) {
          for (let c = range.left; c <= range.right; c++) {
            const v = this.value(sheet, r, c);
            if (typeof v === 'number') {
              min = Math.min(min, v);
              max = Math.max(max, v);
            }
          }
        }
        const t = max === min ? 0.5 : (value - min) / (max - min);
        result = { ...(result ?? {}), background: `color-mix(in oklab, ${rule.maxColor} ${Math.round(t * 100)}%, ${rule.minColor})` };
        continue;
      }
      if (value === null || isError(value)) continue;
      let pass = false;
      if (rule.type === 'between') pass = typeof value === 'number' && value >= rule.min && value <= rule.max;
      else {
        const target = rule.value;
        const c = typeof value === 'number' && typeof target === 'number' ? value - target : String(value).localeCompare(String(target), undefined, { sensitivity: 'base' });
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

const round10 = (n: number) => Math.round(n * 1e10) / 1e10;

// ---------------------------------------------------------------- input and display

const separatorCache = new Map<string, { decimal: string; group: string; grouped: RegExp | null; order: ('day' | 'month' | 'year')[] }>();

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

function localeInfo(locale: string | undefined) {
  const key = locale ?? '';
  let info = separatorCache.get(key);
  if (!info) {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
    const order = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(new Date(2026, 10, 25))
      .filter((p) => p.type === 'day' || p.type === 'month' || p.type === 'year')
      .map((p) => p.type as 'day' | 'month' | 'year');
    const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';
    const group = parts.find((p) => p.type === 'group')?.value ?? ',';
    const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    info = {
      decimal,
      group,
      // A number with its thousands in groups of three: 1.234.567,8 or 1,234,567.8. A space as the
      // separator needs no pattern, because spaces are removed before reading the number.
      grouped: /\s/.test(group) || group === '' ? null : new RegExp(`^[-+]?\\d{1,3}(?:${literal(group)}\\d{3})+(?:${literal(decimal)}\\d*)?$`),
      order,
    };
    separatorCache.set(key, info);
  }
  return info;
}

export function decimalSeparator(locale: string | undefined): string {
  return localeInfo(locale).decimal;
}

/** Reads what the user typed: a formula, a number (with the locale's separators), a percent, an amount, a date or text. */
export function parseInput(
  text: string,
  format: WbFormat,
  cellFormat?: CyrSpreadsheetCellStyle['format'],
): { value: CyrSpreadsheetValue; formula?: string; format?: CyrSpreadsheetCellStyle['format'] } {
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
  const percent = /^(.*)%$/.exec(trimmed);
  if (percent) {
    const n = toNumber(percent[1]);
    if (n !== null) return { value: n / 100, format: 'percent' };
  }
  const money = moneyParts(trimmed);
  if (money) {
    const n = toNumber(money.amount);
    if (n !== null) return { value: money.negative ? -n : n, format: 'currency' };
  }
  const n = toNumber(trimmed);
  if (n !== null) return { value: n };
  const date = parseDate(trimmed, info.order);
  if (date !== null) return { value: date.serial, format: date.time ? 'datetime' : 'date' };
  return { value: raw };
}

function parseDate(text: string, order: ('day' | 'month' | 'year')[]): { serial: number; time: boolean } | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(text);
  let y: number;
  let m: number;
  let d: number;
  let hh = 0;
  let mm = 0;
  let ss = 0;
  let time = false;
  if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    if (iso[4] !== undefined) {
      [hh, mm, ss] = [Number(iso[4]), Number(iso[5]), Number(iso[6] ?? 0)];
      time = true;
    }
  } else {
    const local = /^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})$/.exec(text);
    if (!local) return null;
    const parts = [Number(local[1]), Number(local[2]), Number(local[3])];
    const byType: Record<string, number> = {};
    order.forEach((type, i) => (byType[type] = parts[i]));
    [y, m, d] = [byType['year'], byType['month'], byType['day']];
    if (y < 100) y += 2000;
  }
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d, hh, mm, ss);
  if (date.getMonth() !== m - 1) return null;
  return { serial: dateToSerial(date), time };
}

/** Formats a value for display. */
export function formatValue(value: CyrScalar, kind: CyrSpreadsheetCellStyle['format'], decimals: number | undefined, format: WbFormat): string {
  if (value === null || value === undefined) return '';
  if (isError(value)) return value.code;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'string') return value;
  const locale = format.locale;
  switch (kind) {
    case 'number':
      return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals ?? 2, maximumFractionDigits: decimals ?? 2 }).format(value);
    case 'currency':
      return new Intl.NumberFormat(locale, { style: 'currency', currency: format.currency, minimumFractionDigits: decimals ?? 2, maximumFractionDigits: decimals ?? 2 }).format(value);
    case 'percent':
      return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: decimals ?? 0, maximumFractionDigits: decimals ?? 2 }).format(value);
    case 'date':
      return serialToDate(value).toLocaleDateString(locale);
    case 'datetime':
      return serialToDate(value).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });
    case 'text':
      return String(value);
    default:
      return decimals !== undefined
        ? new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false }).format(value)
        : new Intl.NumberFormat(locale, { maximumFractionDigits: 10, useGrouping: false }).format(round10(value));
  }
}

/** Checks an entry against a cell's validation; returns the message to show, or null. */
/** Why an entry was rejected. `message` is the rule's own text, when it has one. */
export interface WbProblem {
  kind: 'list' | 'number' | 'integer' | 'range' | 'date' | 'readonly';
  message?: string;
  detail: string[];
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
    return (offset) => round10(nums[0] + step * offset);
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
    const numbered = texts.map((t) => /^(.*?)(\d+)$/.exec(t));
    if (numbered.every((m) => m && m[1] === numbered[0]![1])) {
      const nums = numbered.map((m) => Number(m![2]));
      const step = nums.length > 1 ? (nums[nums.length - 1] - nums[0]) / (nums.length - 1) : 1;
      return (offset) => `${numbered[0]![1]}${nums[0] + step * offset}`;
    }
  }
  return null;
}

export { normalizeRange, rangeRef, parseRange, cellAddress, columnName };
