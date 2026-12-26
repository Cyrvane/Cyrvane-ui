/** Errors a formula can produce, with the codes other spreadsheets use. */
export type CyrFormulaErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#N/A' | '#NUM!' | '#CIRC!' | '#ERROR!';

export class CyrFormulaError {
  constructor(readonly code: CyrFormulaErrorCode) {}
  toString(): string {
    return this.code;
  }
}

export type CyrScalar = number | string | boolean | null | CyrFormulaError;

/**
 * A number without the noise of binary arithmetic (`0.1 + 0.2`, `361733.09` rounded in steps): it keeps the
 * 15 digits a number holds for sure. Whole numbers are left as they are.
 */
export function cleanNumber(n: number): number {
  return Number.isInteger(n) || !Number.isFinite(n) ? n : Number(n.toPrecision(15));
}

/** A number as it is written in a text: at most 10 decimals, and never a minus zero. */
export function numberText(n: number): string {
  return String(Number(cleanNumber(n).toFixed(10)) + 0);
}

// ---------------------------------------------------------------- comparing

const ASCII = /^[\x00-\x7f]*$/;

/** Text as formulas compare it: upper and lower case are the same letter; one with an accent is another. */
export function foldText(text: string): string {
  return ASCII.test(text) ? text.toLowerCase() : text.normalize('NFC').toLowerCase().replace(/ς/g, 'σ');
}

const collators = new Map<string, Intl.Collator>();

/** A comparer of texts, made once: making one for each comparison is what makes a long sort slow. */
export function textOrder(sensitivity: 'accent' | 'base' = 'accent', numeric = false): Intl.Collator {
  const key = sensitivity + numeric;
  let collator = collators.get(key);
  if (!collator) collators.set(key, (collator = new Intl.Collator(undefined, { sensitivity, numeric })));
  return collator;
}

const rank = (value: CyrScalar) => (typeof value === 'number' || value === null ? 0 : typeof value === 'string' ? 1 : 2);

/** An empty cell counts as what it is compared with: 0, an empty text or false. */
const filled = (value: CyrScalar, other: CyrScalar) =>
  value ?? (typeof other === 'string' ? '' : typeof other === 'boolean' ? false : 0);

/** Order of two values: numbers, then texts, then booleans. */
export function compareScalars(a: CyrScalar, b: CyrScalar): number {
  const av = filled(a, b);
  const bv = filled(b, a);
  if (rank(av) !== rank(bv)) return rank(av) - rank(bv);
  if (typeof av === 'string' && typeof bv === 'string') {
    if (av === bv) return 0;
    const fa = foldText(av);
    const fb = foldText(bv);
    return fa === fb ? 0 : textOrder().compare(av, bv) || (fa < fb ? -1 : 1);
  }
  return Number(av) - Number(bv);
}

/** Whether two values are equal, without working out their order. */
export function sameScalar(a: CyrScalar, b: CyrScalar): boolean {
  return typeof a === 'string' && typeof b === 'string' ? a === b || foldText(a) === foldText(b) : compareScalars(a, b) === 0;
}

// ---------------------------------------------------------------- ranges

const isBlank = (value: CyrScalar) => value === null || value === '';

/** The value a list is searched by, with texts folded; undefined for what is never found (empty cells and errors). */
function searchKey(value: CyrScalar): number | string | boolean | undefined {
  if (isBlank(value) || value instanceof CyrFormulaError) return undefined;
  return typeof value === 'string' ? foldText(value) : (value as number | boolean);
}

/** Where the values of one type are in a list, and which is the highest up to each of them. */
interface SortedIndex {
  at: number[];
  highest: number[];
}

/**
 * A row or a column the lookup functions search. The first search reads it value by value; from the second on
 * it keeps an index, so a sheet with thousands of lookups over the same table does not read it thousands of times.
 */
export class CyrLookupLine {
  private searches = 0;
  private first: Map<number | string | boolean, number> | null = null;
  private readonly sorted = new Map<number, SortedIndex>();

  constructor(
    readonly values: readonly CyrScalar[],
    /** How many cells the line has; the ones past `values` are empty. */
    readonly length: number,
  ) {}

  /** Index of the first value equal to `key`, or -1. An empty cell is only found by an empty key. */
  find(key: CyrScalar): number {
    if (isBlank(key)) {
      const at = this.values.findIndex((value) => !(value instanceof CyrFormulaError) && sameScalar(value, key));
      return at < 0 && this.values.length < this.length ? this.values.length : at;
    }
    const wanted = searchKey(key);
    if (wanted === undefined) return -1;
    if (!this.first && this.searches++ === 0) return this.values.findIndex((value) => searchKey(value) === wanted);
    if (!this.first) {
      this.first = new Map();
      for (let i = 0; i < this.values.length; i++) {
        const value = searchKey(this.values[i]);
        if (value !== undefined && !this.first.has(value)) this.first.set(value, i);
      }
    }
    return this.first.get(wanted) ?? -1;
  }

  /**
   * Position of `key` in a line sorted from low to high: the last value that is not over it, before the first one
   * that is; -1 when there is none. Empty cells, errors and values of another type are not part of the order.
   * With `firstEqual`, the first of several equal values.
   */
  findSorted(key: CyrScalar, firstEqual: boolean): number {
    if (key instanceof CyrFormulaError) return -1;
    const wanted = key ?? 0;
    const type = rank(wanted);
    let index = this.sorted.get(type);
    if (!index) {
      index = { at: [], highest: [] };
      for (let i = 0; i < this.values.length; i++) {
        const value = this.values[i];
        if (isBlank(value) || value instanceof CyrFormulaError || rank(value) !== type) continue;
        const top = index.highest[index.highest.length - 1];
        index.at.push(i);
        index.highest.push(top !== undefined && compareScalars(this.values[top], value) >= 0 ? top : i);
      }
      this.sorted.set(type, index);
    }
    // The highest value so far never goes down, so where it passes the key can be found by halves.
    const { at, highest } = index;
    let low = 0;
    let high = at.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (compareScalars(this.values[highest[middle]], wanted) > 0) high = middle;
      else low = middle + 1;
    }
    if (low === 0) return -1;
    if (firstEqual) {
      const equal = this.find(wanted);
      if (equal >= 0 && equal <= at[low - 1]) return equal;
    }
    return at[low - 1];
  }
}

/**
 * The values of a range, row by row. The rows below the last one in use are not listed: they are empty, so a
 * formula over a whole column costs what its data costs.
 */
export class CyrRangeValue {
  private foldedValues: readonly (string | null)[] | null = null;
  private columnLine: CyrLookupLine | null = null;
  private rowLine: CyrLookupLine | null = null;

  constructor(
    readonly values: readonly CyrScalar[],
    readonly rows: number,
    readonly cols: number,
  ) {}

  get size(): number {
    return this.rows * this.cols;
  }

  at(row: number, col: number): CyrScalar {
    return this.values[row * this.cols + col] ?? null;
  }

  /** The texts of the range ready to compare; null where there is another kind of value. */
  folded(): readonly (string | null)[] {
    return (this.foldedValues ??= this.values.map((value) => (typeof value === 'string' ? foldText(value) : null)));
  }

  /** The first column. */
  column(): CyrLookupLine {
    if (!this.columnLine) {
      const list: CyrScalar[] = [];
      for (let i = 0; i < this.values.length; i += this.cols) list.push(this.values[i]);
      this.columnLine = new CyrLookupLine(list, this.rows);
    }
    return this.columnLine;
  }

  /** The row of a range of a single row, or its first column. */
  line(): CyrLookupLine {
    return this.rows === 1 ? (this.rowLine ??= new CyrLookupLine(this.values, this.cols)) : this.column();
  }
}
