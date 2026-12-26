import { MAX_COLS, keyPos } from './spreadsheet-address';
import { type CyrFormulaContext, evaluateFormula, formulaBlocked, formulaInputs, formulaRefsLoose, parseFormula } from './spreadsheet-formula';
import { CyrFormulaError, CyrRangeValue, type CyrScalar, CyrWork, fingerprint, readError } from './spreadsheet-values';

/** The part of a cell the calculation reads and writes. */
interface CalcCell {
  value: CyrScalar;
  formula?: string;
  computed?: CyrScalar;
  /** The formula is of a file: when it cannot be calculated here, it keeps the value it came with. */
  imported?: { reads?: readonly string[] };
  /** What the cells it reads held then, as one number; null when it could not be worked out. */
  inputs?: number | null;
}

interface CalcSheet {
  id: string;
  name: string;
  cells: Map<number, CalcCell>;
}

/** The cells of a column with a value or a formula, from top to bottom. */
interface ColumnCells {
  rows: number[];
  cells: CalcCell[];
  /** Their values, from when a big range needs them; each formula puts its result here. */
  values: CyrScalar[] | null;
}

/** A range some formula reads. Formulas that read the same one share it. */
interface Span {
  sheet: SheetIndex;
  top: number;
  left: number;
  bottom: number;
  right: number;
  users: Set<FormulaNode>;
  /** The run that found a change in it, and the one where all its formulas were computed. */
  hit: number;
  done: number;
  /** Listed in `wide`, and not by its columns. */
  wide: boolean;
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
  /** Finding what it waits for was more than this run can do. */
  over: boolean;
}

interface ColumnFormulas {
  byRow: Map<number, FormulaNode>;
  /** The formulas from top to bottom; null after a change, until they are needed. */
  sorted: FormulaNode[] | null;
  /** How many of the first ones have nothing left to compute in a run, and which run. */
  settled: number;
  run: number;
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
  /** How many places `spansByColumn` takes. */
  listed: number;
  context: CyrFormulaContext;
  /** The cells in use by column; null until a big range is read. */
  used: Map<number, ColumnCells> | null;
}

const WIDE_SPAN = 64;
/** The most places the ranges by column can take; past it they are only in `wide`. */
const MAX_LISTED = 4_000_000;
/** Ranges up to this size are read cell by cell. */
const SMALL_RANGE = 256;
/** Finding who depends on a change is given up past this many steps: computing everything takes less. */
const MAX_STEPS = 20_000_000;
/** With more changes than these, the cells in use are listed again instead of put in their place. */
const MAX_MOVES = 64;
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
  /** What this run can still do, for all its formulas. */
  private work = new CyrWork();
  private steps = 0;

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
        const node = this.link(index, key, cell);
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
      this.updateUsed(index, touched.get(sheet.id));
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
        const cell = index.sheet.cells.get(key);
        if (cell?.formula) mark(this.link(index, key, cell));
        else front.push({ sheet: index, key });
      }
    }
    this.volatile.forEach(mark);
    this.steps = 0;
    while (front.length) {
      const wave = front;
      front = [];
      this.readersOf(wave, mark);
      if (this.steps > MAX_STEPS) {
        this.all(sheets);
        return;
      }
    }
    this.compute(nodes);
  }

  // ------------------------------------------------------------ who reads what

  private signatureOf(sheets: readonly CalcSheet[]): string {
    return JSON.stringify(sheets.map((sheet) => [sheet.id, sheet.name.toLowerCase()]));
  }

  private createIndex(sheet: CalcSheet): SheetIndex {
    const work = () => this.work;
    const index: SheetIndex = {
      sheet,
      formulas: new Map(),
      columns: new Map(),
      readers: new Map(),
      spans: new Map(),
      spansByColumn: new Map(),
      wide: new Set(),
      listed: 0,
      used: null,
      context: {
        cell: (name, row, col) => {
          const target = this.resolve(index, name);
          return target ? this.value(target, row, col) : new CyrFormulaError('#REF!');
        },
        range: (name, top, left, bottom, right) => this.range(this.resolve(index, name) ?? index, top, left, bottom, right),
        hasSheet: (name) => this.byName.has(name.toLowerCase()),
        now: () => (this.moment ??= this.now()),
        get work() {
          return work();
        },
      },
    };
    return index;
  }

  private resolve(from: SheetIndex, name: string | undefined): SheetIndex | undefined {
    return name === undefined ? from : this.byName.get(name.toLowerCase());
  }

  private link(index: SheetIndex, key: number, cell: CalcCell): FormulaNode {
    const { row, col } = keyPos(key);
    const read = parseFormula(cell.formula!);
    const inputs = formulaInputs(read);
    // What a formula of a file reads is known even when the formula is not.
    const loose = (formula: string) => formulaRefsLoose(formula).map((ref) => ({ t: 'range', ...ref }) as const);
    const refs = [
      ...(read instanceof CyrFormulaError && cell.imported ? loose(cell.formula!) : inputs.refs),
      ...(cell.imported?.reads ?? []).flatMap((ref) => loose(`=${ref}`)),
    ];
    const node: FormulaNode = {
      sheet: index, key, row, col, points: [], spans: [], volatile: inputs.volatile,
      dirty: 0, seen: 0, order: 0, low: 0, open: false, loop: false, over: false,
    };
    index.formulas.set(key, node);
    this.count++;
    let column = index.columns.get(col);
    if (!column) index.columns.set(col, (column = { byRow: new Map(), sorted: null, settled: 0, run: 0 }));
    column.byRow.set(row, node);
    column.sorted = null;
    if (inputs.volatile) this.volatile.add(node);
    for (const ref of refs) {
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
      if (span.wide) target.wide.delete(span);
      else {
        target.listed -= span.right - span.left + 1;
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
    const wide = right - left >= WIDE_SPAN || sheet.listed > MAX_LISTED;
    span = { sheet, top, left, bottom, right, users: new Set(), hit: 0, done: 0, wide, values: null };
    sheet.spans.set(key, span);
    if (wide) sheet.wide.add(span);
    else {
      sheet.listed += right - left + 1;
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
          this.steps++;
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

  /** Whether this run has to compute a formula and has not yet. */
  private waits(node: FormulaNode): boolean {
    return node.dirty === this.run && (node.seen !== this.run || node.open);
  }

  /** The formulas a formula waits for, of the ones it reads. */
  private pending(node: FormulaNode): FormulaNode[] {
    const list: FormulaNode[] = [];
    const add = (other: FormulaNode | undefined) => {
      if (other && this.waits(other)) list.push(other);
    };
    for (const point of node.points) add(point.sheet.formulas.get(point.key));
    for (const span of node.spans) {
      // Another formula that reads it already waited for its formulas.
      if (span.done === this.run) continue;
      const { columns } = span.sheet;
      this.work.spend(Math.min(span.right - span.left + 1, columns.size));
      const visit = (column: ColumnFormulas) => {
        const sorted = (column.sorted ??= [...column.byRow.values()].sort((a, b) => a.row - b.row));
        if (column.run !== this.run) (column.settled = 0), (column.run = this.run);
        // The ranges of a running total start in the same row: what the one before waited for is not looked at again.
        while (column.settled < sorted.length && !this.waits(sorted[column.settled])) column.settled++;
        const from = Math.max(column.settled, lowerBound(sorted.length, (at) => sorted[at].row < span.top));
        const to = lowerBound(sorted.length, (at) => sorted[at].row <= span.bottom);
        this.work.spend(Math.max(0, to - from) * 2);
        for (let i = from; i < to; i++) add(sorted[i]);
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
    this.work = new CyrWork();
    let order = 0;
    const group: FormulaNode[] = [];
    const enter = (node: FormulaNode) => {
      node.seen = this.run;
      node.order = node.low = ++order;
      node.open = true;
      node.loop = false;
      node.over = false;
      group.push(node);
      let reads: FormulaNode[] = [];
      try {
        reads = this.pending(node);
      } catch {
        node.over = true;
      }
      return { node, reads, next: 0 };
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
        const members = [group.pop()!];
        while (members[members.length - 1] !== node) members.push(group.pop()!);
        if (node.loop || members.length > 1) this.computeCircle(members);
        else this.store(node, node.over ? new CyrFormulaError('#NUM!') : this.result(node, cellOf(node)));
        for (const member of members) {
          member.open = false;
          // Everything these ranges hold was reached from here, so it is computed by now.
          if (!member.over) for (const span of member.spans) span.done = this.run;
        }
      }
    }
    for (const span of this.shared) span.values = null;
    this.shared = [];
    this.sharedCells = 0;
    this.moment = null;
  }

  /** Writes the result of a formula. */
  private store(node: FormulaNode, value: CyrScalar): void {
    cellOf(node).computed = value;
    const column = node.sheet.used?.get(node.col);
    if (column?.values) column.values[lowerBound(column.rows.length, (i) => column.rows[i] < node.row)] = value;
  }

  /** Formulas that read each other: an error, but in a file that calculates them step by step, which has their values. */
  private computeCircle(members: readonly FormulaNode[]): void {
    const cells = members.map(cellOf);
    if (!cells.every((cell) => cell.imported && readError(cell.value) !== null)) {
      for (const member of members) this.store(member, new CyrFormulaError('#CIRC!'));
      return;
    }
    // What they read of each other is not a change in what the circle depends on.
    for (const member of members) this.store(member, null);
    const values = members.map((member, i) => this.fileValue(member, cells[i]));
    const kept = !values.includes(undefined);
    members.forEach((member, i) => {
      this.store(member, kept ? values[i]! : new CyrFormulaError('#CIRC!'));
      for (const span of member.spans) span.values = null;
    });
  }

  /** The result of a formula, or the value it came with when it is of a file and cannot be calculated here. */
  private result(node: FormulaNode, cell: CalcCell): CyrScalar {
    const { context } = node.sheet;
    const formula = parseFormula(cell.formula!);
    const blocked = cell.imported ? formulaBlocked(formula, context.hasSheet) : null;
    if (blocked) return this.fileValue(node, cell) ?? new CyrFormulaError(blocked);
    cell.imported = undefined;
    return evaluateFormula(formula, context);
  }

  /** The value a formula came with, which is right while the cells it reads hold what they held; after that, undefined. */
  private fileValue(node: FormulaNode, cell: CalcCell): CyrScalar | undefined {
    let inputs: number | null = null;
    try {
      inputs = this.inputsOf(node);
    } catch {
      // More than this run can read.
    }
    const first = cell.inputs === undefined;
    if (first) cell.inputs = inputs;
    const value = readError(cell.value);
    return value !== null && (first || (inputs !== null && inputs === cell.inputs)) ? value : undefined;
  }

  /** What the cells a formula reads hold, as one number. */
  private inputsOf(node: FormulaNode): number {
    const hashes = node.spans.map(({ sheet, top, left, bottom, right }) => {
      const range = this.range(sheet, top, left, bottom, right);
      let hash = range.results?.get('');
      if (hash === undefined) {
        this.work.spend(range.values.length * 2);
        hash = fingerprint(range.values, this.work, range.places);
        if (range.shared) (range.results ??= new Map()).set('', hash);
      }
      return hash;
    });
    return fingerprint([...node.points.map(({ sheet, key }) => valueOf(sheet.sheet.cells.get(key))), ...hashes], this.work);
  }

  private value(index: SheetIndex, row: number, col: number): CyrScalar {
    return valueOf(index.sheet.cells.get(row * MAX_COLS + col));
  }

  /** Lists the cells in use of a sheet by column, so a range over whole columns costs what they hold. */
  private usedOf(index: SheetIndex): Map<number, ColumnCells> {
    if (index.used) return index.used;
    const used = new Map<number, ColumnCells>();
    const unsorted = new Set<number>();
    for (const [key, cell] of index.sheet.cells) {
      if (!inUse(cell)) continue;
      const { row, col } = keyPos(key);
      let column = used.get(col);
      if (!column) used.set(col, (column = { rows: [], cells: [], values: null }));
      if (column.rows.length && column.rows[column.rows.length - 1] > row) unsorted.add(col);
      column.rows.push(row);
      column.cells.push(cell);
    }
    for (const col of unsorted) {
      const column = used.get(col)!;
      column.rows.sort((a, b) => a - b);
      column.cells = column.rows.map((row) => index.sheet.cells.get(row * MAX_COLS + col)!);
    }
    return (index.used = used);
  }

  /** Puts the cells that changed in the list of the ones in use, or leaves it to be made again when they are many. */
  private updateUsed(index: SheetIndex, keys: ReadonlySet<number> | undefined): void {
    if (!index.used || !keys) return;
    if (keys.size > MAX_MOVES) {
      index.used = null;
      return;
    }
    for (const key of keys) {
      const { row, col } = keyPos(key);
      const cell = index.sheet.cells.get(key);
      let column = index.used.get(col);
      if (!column) index.used.set(col, (column = { rows: [], cells: [], values: null }));
      const { rows, cells } = column;
      column.values = null;
      const at = lowerBound(rows.length, (i) => rows[i] < row);
      const known = rows[at] === row ? 1 : 0;
      if (inUse(cell)) {
        rows.splice(at, known, row);
        cells.splice(at, known, cell);
      } else if (known) {
        rows.splice(at, 1);
        cells.splice(at, 1);
      }
      if (!rows.length) index.used.delete(col);
    }
  }

  private range(index: SheetIndex, top: number, left: number, bottom: number, right: number): CyrRangeValue {
    const span = index.spans.get(this.spanKey(top, left, bottom, right));
    if (span?.values) return span.values;
    const size = (bottom - top + 1) * (right - left + 1);
    const result = size <= SMALL_RANGE ? this.readAll(index, top, left, bottom, right) : this.readUsed(index, top, left, bottom, right);
    // Its formulas are computed by now, so the values stay the same until the end of the run.
    if (span && span.users.size > 1 && this.sharedCells + result.values.length <= MAX_SHARED_CELLS) {
      result.shared = true;
      span.values = result;
      this.shared.push(span);
      this.sharedCells += result.values.length;
    }
    return result;
  }

  /** The values of some cells of a column, which are read once for all the ranges over it. */
  private valuesOf(column: ColumnCells, from: number, to: number): CyrScalar[] {
    // Copying them takes far less than going over them.
    this.work.spend((to - from) / 8);
    return (column.values ??= column.cells.map(valueOf)).slice(from, to);
  }

  private readAll(index: SheetIndex, top: number, left: number, bottom: number, right: number): CyrRangeValue {
    const rows = bottom - top + 1;
    const cols = right - left + 1;
    this.work.spend(rows * cols);
    const values: CyrScalar[] = [];
    for (let row = top; row <= bottom; row++) for (let col = left; col <= right; col++) values.push(this.value(index, row, col));
    return new CyrRangeValue(values, rows, cols, null, this.work);
  }

  /** The values of a big range, from the list of the cells in use. */
  private readUsed(index: SheetIndex, top: number, left: number, bottom: number, right: number): CyrRangeValue {
    const used = this.usedOf(index);
    const rows = bottom - top + 1;
    const cols = right - left + 1;
    this.work.spend(Math.min(cols, used.size) * 4);
    const parts: { column: ColumnCells; col: number; from: number; to: number }[] = [];
    let count = 0;
    let last = top - 1;
    const look = (col: number, column: ColumnCells) => {
      const from = lowerBound(column.rows.length, (i) => column.rows[i] < top);
      const to = lowerBound(column.rows.length, (i) => column.rows[i] <= bottom);
      if (from === to) return;
      parts.push({ column, col: col - left, from, to });
      count += to - from;
      last = Math.max(last, column.rows[to - 1]);
    };
    if (cols <= used.size) {
      for (let col = left; col <= right; col++) {
        const column = used.get(col);
        if (column) look(col, column);
      }
    } else for (const [col, column] of used) if (col >= left && col <= right) look(col, column);

    const area = (last - top + 1) * cols;
    if (area > count * 8 && area > SMALL_RANGE) {
      // A few cells far apart: only they are listed, each with its place.
      this.work.spend(count * 16);
      const places = new Float64Array(count);
      let at = 0;
      for (const { column, col, from, to } of parts) for (let i = from; i < to; i++) places[at++] = (column.rows[i] - top) * cols + col;
      if (parts.length > 1) places.sort();
      const values = Array.from(places, (place) => this.value(index, top + Math.floor(place / cols), left + (place % cols)));
      return new CyrRangeValue(values, rows, cols, places, this.work);
    }
    let values: CyrScalar[];
    if (area === count && parts.length === 1) values = this.valuesOf(parts[0].column, parts[0].from, parts[0].to);
    else {
      this.work.spend(area / 4 + count);
      values = new Array<CyrScalar>(area).fill(null);
      for (const { column, col, from, to } of parts) this.valuesOf(column, from, to).forEach((value, i) => (values[(column.rows[from + i] - top) * cols + col] = value));
    }
    return new CyrRangeValue(values, rows, cols, null, this.work);
  }
}

const cellOf = (node: FormulaNode) => node.sheet.sheet.cells.get(node.key)!;

/** The value a formula sees in a cell. */
function valueOf(cell: CalcCell | undefined): CyrScalar {
  return cell ? ((cell.formula ? cell.computed : cell.value) ?? null) : null;
}

/** Whether a cell has something a formula can read, and not only a format. */
function inUse(cell: CalcCell | undefined): cell is CalcCell {
  return !!cell && (!!cell.formula || (cell.value !== null && cell.value !== undefined));
}
