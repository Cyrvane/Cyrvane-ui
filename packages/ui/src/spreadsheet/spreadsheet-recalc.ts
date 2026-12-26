import { MAX_COLS, keyPos } from './spreadsheet-address';
import { type CyrFormulaContext, evaluateFormula, formulaInputs, parseFormula } from './spreadsheet-formula';
import { CyrFormulaError, CyrRangeValue, type CyrScalar } from './spreadsheet-values';

/** The part of a cell the calculation reads and writes. */
interface CalcCell {
  value: CyrScalar;
  formula?: string;
  computed?: CyrScalar;
}

interface CalcSheet {
  id: string;
  name: string;
  cells: Map<number, CalcCell>;
}

/** A range some formula reads. Formulas that read the same one share it. */
interface Span {
  sheet: SheetIndex;
  top: number;
  left: number;
  bottom: number;
  right: number;
  users: Set<FormulaNode>;
  /** The run that found a change in it. */
  hit: number;
  /** Its values in this run, kept only when several formulas read them. */
  values: CyrRangeValue | null;
}

interface FormulaNode {
  sheet: SheetIndex;
  key: number;
  row: number;
  col: number;
  /** Single cells it reads. */
  points: { sheet: SheetIndex; key: number }[];
  spans: Span[];
  volatile: boolean;
  /** The run that has to compute it, and the one that visited it. */
  dirty: number;
  seen: number;
  /** Place in the visit, to find circular references. */
  order: number;
  low: number;
  open: boolean;
  loop: boolean;
}

interface ColumnFormulas {
  byRow: Map<number, FormulaNode>;
  /** The formulas from top to bottom; null after a change, until they are needed. */
  sorted: FormulaNode[] | null;
}

interface SheetIndex {
  sheet: CalcSheet;
  formulas: Map<number, FormulaNode>;
  columns: Map<number, ColumnFormulas>;
  /** Who reads each cell on its own. */
  readers: Map<number, FormulaNode | Set<FormulaNode>>;
  spans: Map<string, Span>;
  /** The ranges over each column; those over many columns are in `wide`. */
  spansByColumn: Map<number, Set<Span>>;
  wide: Set<Span>;
  context: CyrFormulaContext;
  /** Last row with a cell; -1 until it is needed. */
  lastRow: number;
}

const WIDE_SPAN = 64;
/** The most cells kept in shared ranges during a run. */
const MAX_SHARED_CELLS = 4_000_000;

/** Index of the first item at or after a value, in a list sorted by it. */
function lowerBound(length: number, before: (index: number) => boolean): number {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (before(middle)) low = middle + 1;
    else high = middle;
  }
  return low;
}

/**
 * Computes the formulas of a workbook in the order they depend on each other. It remembers which cells each
 * formula reads, so after a change it computes only the formulas that depend on it.
 */
export class CyrRecalculation {
  private indexes = new Map<string, SheetIndex>();
  private byName = new Map<string, SheetIndex>();
  /** Formulas that read the clock: computed in every run. */
  private readonly volatile = new Set<FormulaNode>();
  private count = 0;
  private signature = '';
  private run = 0;
  private sharedCells = 0;
  private shared: Span[] = [];
  private moment: Date | null = null;

  constructor(private readonly now: () => Date) {}

  /** Computes every formula. */
  all(sheets: readonly CalcSheet[]): void {
    this.signature = this.signatureOf(sheets);
    this.indexes = new Map();
    this.byName = new Map();
    this.volatile.clear();
    this.count = 0;
    for (const sheet of sheets) {
      const index = this.createIndex(sheet);
      this.indexes.set(sheet.id, index);
      this.byName.set(sheet.name.toLowerCase(), index);
    }
    const nodes: FormulaNode[] = [];
    this.run++;
    for (const index of this.indexes.values()) {
      for (const [key, cell] of index.sheet.cells) {
        if (!cell.formula) continue;
        const node = this.link(index, key, cell.formula);
        node.dirty = this.run;
        nodes.push(node);
      }
    }
    this.compute(nodes);
  }

  /** Computes the formulas that depend on the cells that changed, by sheet id. */
  changed(sheets: readonly CalcSheet[], touched: ReadonlyMap<string, ReadonlySet<number>>): void {
    let size = 0;
    for (const keys of touched.values()) size += keys.size;
    // Sheets that appear, go or change their name change what formulas read; and past some size it is quicker to start over.
    if (size > this.count + 1000 || this.signature !== this.signatureOf(sheets)) {
      this.all(sheets);
      return;
    }
    this.run++;
    for (const sheet of sheets) {
      const index = this.indexes.get(sheet.id)!;
      index.sheet = sheet;
      index.lastRow = -1;
    }
    const nodes: FormulaNode[] = [];
    let front: { sheet: SheetIndex; key: number }[] = [];
    const mark = (node: FormulaNode) => {
      if (node.dirty === this.run) return;
      node.dirty = this.run;
      nodes.push(node);
      front.push(node);
    };
    for (const [id, keys] of touched) {
      const index = this.indexes.get(id);
      if (!index) continue;
      for (const key of keys) {
        const known = index.formulas.get(key);
        if (known) this.unlink(known);
        const formula = index.sheet.cells.get(key)?.formula;
        if (formula) mark(this.link(index, key, formula));
        else front.push({ sheet: index, key });
      }
    }
    this.volatile.forEach(mark);
    while (front.length) {
      const wave = front;
      front = [];
      this.readersOf(wave, mark);
    }
    this.compute(nodes);
  }

  // ------------------------------------------------------------ who reads what

  private signatureOf(sheets: readonly CalcSheet[]): string {
    return JSON.stringify(sheets.map((sheet) => [sheet.id, sheet.name.toLowerCase()]));
  }

  private createIndex(sheet: CalcSheet): SheetIndex {
    const index: SheetIndex = {
      sheet,
      formulas: new Map(),
      columns: new Map(),
      readers: new Map(),
      spans: new Map(),
      spansByColumn: new Map(),
      wide: new Set(),
      lastRow: -1,
      context: {
        cell: (name, row, col) => {
          const target = this.resolve(index, name);
          return target ? this.value(target, row, col) : new CyrFormulaError('#REF!');
        },
        range: (name, top, left, bottom, right) => this.range(this.resolve(index, name) ?? index, top, left, bottom, right),
        hasSheet: (name) => this.byName.has(name.toLowerCase()),
        now: () => (this.moment ??= this.now()),
      },
    };
    return index;
  }

  private resolve(from: SheetIndex, name: string | undefined): SheetIndex | undefined {
    return name === undefined ? from : this.byName.get(name.toLowerCase());
  }

  private link(index: SheetIndex, key: number, formula: string): FormulaNode {
    const { row, col } = keyPos(key);
    const inputs = formulaInputs(parseFormula(formula));
    const node: FormulaNode = {
      sheet: index, key, row, col, points: [], spans: [], volatile: inputs.volatile,
      dirty: 0, seen: 0, order: 0, low: 0, open: false, loop: false,
    };
    index.formulas.set(key, node);
    this.count++;
    let column = index.columns.get(col);
    if (!column) index.columns.set(col, (column = { byRow: new Map(), sorted: null }));
    column.byRow.set(row, node);
    column.sorted = null;
    if (inputs.volatile) this.volatile.add(node);
    for (const ref of inputs.refs) {
      const target = this.resolve(index, ref.sheet);
      if (!target) continue;
      if (ref.t === 'ref') {
        const cell = ref.row * MAX_COLS + ref.col;
        const readers = target.readers.get(cell);
        if (readers === undefined) target.readers.set(cell, node);
        else if (readers instanceof Set) readers.add(node);
        else if (readers !== node) target.readers.set(cell, new Set([readers, node]));
        node.points.push({ sheet: target, key: cell });
      } else {
        const span = this.spanOf(target, ref.top, ref.left, ref.bottom, ref.right);
        span.users.add(node);
        node.spans.push(span);
      }
    }
    return node;
  }

  private unlink(node: FormulaNode): void {
    const { sheet } = node;
    sheet.formulas.delete(node.key);
    this.count--;
    const column = sheet.columns.get(node.col)!;
    column.byRow.delete(node.row);
    column.sorted = null;
    this.volatile.delete(node);
    for (const point of node.points) {
      const readers = point.sheet.readers.get(point.key);
      if (readers instanceof Set) readers.delete(node);
      else if (readers === node) point.sheet.readers.delete(point.key);
    }
    for (const span of node.spans) {
      span.users.delete(node);
      if (span.users.size) continue;
      const target = span.sheet;
      target.spans.delete(this.spanKey(span.top, span.left, span.bottom, span.right));
      target.wide.delete(span);
      if (span.right - span.left < WIDE_SPAN) {
        for (let col = span.left; col <= span.right; col++) target.spansByColumn.get(col)?.delete(span);
      }
    }
  }

  private spanKey(top: number, left: number, bottom: number, right: number): string {
    return `${top}:${left}:${bottom}:${right}`;
  }

  private spanOf(sheet: SheetIndex, top: number, left: number, bottom: number, right: number): Span {
    const key = this.spanKey(top, left, bottom, right);
    let span = sheet.spans.get(key);
    if (span) return span;
    span = { sheet, top, left, bottom, right, users: new Set(), hit: 0, values: null };
    sheet.spans.set(key, span);
    if (right - left >= WIDE_SPAN) sheet.wide.add(span);
    else {
      for (let col = left; col <= right; col++) {
        const list = sheet.spansByColumn.get(col);
        if (list) list.add(span);
        else sheet.spansByColumn.set(col, new Set([span]));
      }
    }
    return span;
  }

  /** Marks the formulas that read any of some cells. */
  private readersOf(cells: readonly { sheet: SheetIndex; key: number }[], mark: (node: FormulaNode) => void): void {
    const groups = new Map<SheetIndex, Map<number, number[]>>();
    for (const { sheet, key } of cells) {
      const readers = sheet.readers.get(key);
      if (readers instanceof Set) readers.forEach(mark);
      else if (readers) mark(readers);
      if (!sheet.spans.size) continue;
      const { row, col } = keyPos(key);
      let columns = groups.get(sheet);
      if (!columns) groups.set(sheet, (columns = new Map()));
      const rows = columns.get(col);
      if (rows) rows.push(row);
      else columns.set(col, [row]);
    }
    for (const [sheet, columns] of groups) {
      for (const [col, rows] of columns) {
        rows.sort((a, b) => a - b);
        const check = (span: Span) => {
          if (span.hit === this.run || col < span.left || col > span.right) return;
          const next = rows[lowerBound(rows.length, (i) => rows[i] < span.top)];
          if (next === undefined || next > span.bottom) return;
          span.hit = this.run;
          span.users.forEach(mark);
        };
        sheet.spansByColumn.get(col)?.forEach(check);
        sheet.wide.forEach(check);
      }
    }
  }

  // ------------------------------------------------------------ computing

  /** The formulas a formula waits for: those it reads that this run has to compute and has not yet. */
  private pending(node: FormulaNode): FormulaNode[] {
    const list: FormulaNode[] = [];
    const add = (other: FormulaNode | undefined) => {
      if (other && other.dirty === this.run && (other.seen !== this.run || other.open)) list.push(other);
    };
    for (const point of node.points) add(point.sheet.formulas.get(point.key));
    for (const span of node.spans) {
      const { columns } = span.sheet;
      const visit = (column: ColumnFormulas) => {
        const sorted = (column.sorted ??= [...column.byRow.values()].sort((a, b) => a.row - b.row));
        for (let i = lowerBound(sorted.length, (at) => sorted[at].row < span.top); i < sorted.length && sorted[i].row <= span.bottom; i++) add(sorted[i]);
      };
      if (span.right - span.left < columns.size) {
        for (let col = span.left; col <= span.right; col++) {
          const column = columns.get(col);
          if (column) visit(column);
        }
      } else {
        for (const [col, column] of columns) if (col >= span.left && col <= span.right) visit(column);
      }
    }
    return list;
  }

  /**
   * Computes formulas after those they read, without recursion. The ones that read each other in a circle are
   * found together (they are the groups of the graph where each one can be reached from the others), so which
   * cells show #CIRC! does not depend on the order they were written in.
   */
  private compute(nodes: readonly FormulaNode[]): void {
    let order = 0;
    const group: FormulaNode[] = [];
    const enter = (node: FormulaNode) => {
      node.seen = this.run;
      node.order = node.low = ++order;
      node.open = true;
      node.loop = false;
      group.push(node);
      return { node, reads: this.pending(node), next: 0 };
    };
    for (const root of nodes) {
      if (root.seen === this.run) continue;
      const path = [enter(root)];
      while (path.length) {
        const step = path[path.length - 1];
        const { node } = step;
        if (step.next < step.reads.length) {
          const read = step.reads[step.next++];
          if (read === node) node.loop = true;
          else if (read.seen !== this.run) path.push(enter(read));
          else if (read.open) node.low = Math.min(node.low, read.order);
          continue;
        }
        path.pop();
        const parent = path[path.length - 1]?.node;
        if (parent) parent.low = Math.min(parent.low, node.low);
        if (node.low !== node.order) continue;
        const circle = node.loop || group[group.length - 1] !== node;
        for (let member = group.pop(); member; member = member === node ? undefined : group.pop()) {
          member.open = false;
          const cell = member.sheet.sheet.cells.get(member.key)!;
          cell.computed = circle ? new CyrFormulaError('#CIRC!') : evaluateFormula(parseFormula(cell.formula!), member.sheet.context);
        }
      }
    }
    for (const span of this.shared) span.values = null;
    this.shared = [];
    this.sharedCells = 0;
    this.moment = null;
  }

  private value(index: SheetIndex, row: number, col: number): CyrScalar {
    const cell = index.sheet.cells.get(row * MAX_COLS + col);
    if (!cell) return null;
    return (cell.formula ? cell.computed : cell.value) ?? null;
  }

  private range(index: SheetIndex, top: number, left: number, bottom: number, right: number): CyrRangeValue {
    const span = index.spans.get(this.spanKey(top, left, bottom, right));
    if (span?.values) return span.values;
    if (index.lastRow < 0) {
      let last = 0;
      for (const key of index.sheet.cells.keys()) if (key > last) last = key;
      index.lastRow = Math.floor(last / MAX_COLS);
    }
    const values: CyrScalar[] = [];
    const end = Math.min(bottom, index.lastRow);
    for (let row = top; row <= end; row++) for (let col = left; col <= right; col++) values.push(this.value(index, row, col));
    const result = new CyrRangeValue(values, bottom - top + 1, right - left + 1);
    // Its formulas are computed by now, so the values stay the same until the end of the run.
    if (span && span.users.size > 1 && this.sharedCells + values.length <= MAX_SHARED_CELLS) {
      span.values = result;
      this.shared.push(span);
      this.sharedCells += values.length;
    }
    return result;
  }
}
