/** Errors a formula can produce, with the codes other spreadsheets use. */
export type CyrFormulaErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#N/A' | '#NUM!' | '#CIRC!' | '#ERROR!';

export class CyrFormulaError {
  constructor(readonly code: CyrFormulaErrorCode) {}
  toString(): string {
    return this.code;
  }
}

export type CyrScalar = number | string | boolean | null | CyrFormulaError;

const ERROR_CODES: readonly string[] = ['#DIV/0!', '#REF!', '#NAME?', '#VALUE!', '#N/A', '#NUM!', '#CIRC!', '#ERROR!'] satisfies CyrFormulaErrorCode[];

/** A value of a file, where an error is written as its code. */
export function readError(value: CyrScalar | undefined): CyrScalar {
  return typeof value === 'string' && ERROR_CODES.includes(value) ? new CyrFormulaError(value as CyrFormulaErrorCode) : (value ?? null);
}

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
/** The one formulas compare with, for every pair of texts. */
let common: Intl.Collator | undefined;

/** A comparer of texts, made once: making one for each comparison is what makes a long sort slow. */
export function textOrder(sensitivity: 'accent' | 'base' = 'accent', numeric = false): Intl.Collator {
  if (sensitivity === 'accent' && !numeric) return (common ??= new Intl.Collator(undefined, { sensitivity, numeric }));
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

// ---------------------------------------------------------------- work

/** The work of one calculation, in cells read: more than sheets of tens of thousands of rows ask for, and a few seconds at most. */
const MAX_WORK = 600_000_000;
/** What putting two texts in order costs next to reading a cell. */
const TEXT_ORDER_WORK = 20;
/** Texts up to this length count as any other cell. */
const SHORT_TEXT = 64;

/**
 * What is left of the work of a calculation. A small file can ask for any amount of it, with formulas over whole
 * columns or patterns over long texts: the ones that go past the limit give #NUM! instead of freezing the page.
 */
export class CyrWork {
  constructor(private left = MAX_WORK) {}

  /** Takes a part of it, before doing it; throws #NUM! when there is not enough left. */
  spend(amount: number): void {
    if (amount > this.left) throw new CyrFormulaError('#NUM!');
    this.left -= amount;
  }

  /** Takes what going over a long text costs. */
  spendText(text: string): void {
    if (text.length > SHORT_TEXT) this.spend(text.length >> 1);
  }
}

/**
 * Whether a text is equal to one that is already folded. Most are told apart by their length or their last letter,
 * without folding them.
 */
export function textTest(wanted: string, work: CyrWork): (text: string) => boolean {
  const plain = ASCII.test(wanted);
  const last = wanted.charCodeAt(wanted.length - 1);
  return (text) => {
    if (plain) {
      if (text.length !== wanted.length) return false;
      const end = text.charCodeAt(text.length - 1);
      // A letter of another alphabet can fold into one of these.
      if (end < 128 && end !== last && (end | 32) !== last) return false;
    }
    work.spend(4);
    work.spendText(text);
    return foldText(text) === wanted;
  };
}

/** Order of two values, as part of a calculation. */
export function orderWithin(work: CyrWork, a: CyrScalar, b: CyrScalar): number {
  if (typeof a === 'string' && typeof b === 'string') {
    work.spend(TEXT_ORDER_WORK);
    work.spendText(a);
    work.spendText(b);
  }
  return compareScalars(a, b);
}

const float = new Float64Array(1);
const halves = new Int32Array(float.buffer);

/** Some values, with their places when they are not one after the other, as one number: another value, or another order, gives another one. */
export function fingerprint(values: readonly CyrScalar[], work: CyrWork, places: ArrayLike<number> | null = null): number {
  let hash = 17;
  const mix = (n: number) => (hash = Math.imul(hash ^ n, 16_777_619));
  const mixNumber = (n: number) => {
    float[0] = n + 0;
    mix(halves[0]);
    mix(halves[1]);
  };
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    // Whether an empty cell is listed depends on how the range was read.
    if (value === null) continue;
    mixNumber(places ? places[i] : i);
    if (typeof value === 'number') mixNumber(value);
    else {
      const text = typeof value === 'string' ? value : `${value instanceof CyrFormulaError} ${value}`;
      work.spendText(text);
      mix(typeof value === 'string' ? 1 : 2);
      for (let c = 0; c < text.length; c++) mix(text.charCodeAt(c));
    }
  }
  return hash;
}

// ---------------------------------------------------------------- ranges

const isBlank = (value: CyrScalar) => value === null || value === '';

/** The value a list is searched by, with texts folded; undefined for what is never found (empty cells and errors). */
function searchKey(value: CyrScalar, work: CyrWork): number | string | boolean | undefined {
  if (isBlank(value) || value instanceof CyrFormulaError) return undefined;
  if (typeof value !== 'string') return value as number | boolean;
  work.spend(4);
  work.spendText(value);
  return foldText(value);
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
    /** How many cells the line has; the ones without a value here are empty. */
    readonly length: number,
    /** The place of each value in the line, when there are empty cells left out between them. */
    private readonly places: ArrayLike<number> | null = null,
    private readonly work = new CyrWork(Infinity),
  ) {}

  /** Where in the line a value of the list is. */
  placeOf(index: number): number {
    return this.places ? this.places[index] : index;
  }

  /** The value at a place of the line. */
  at(place: number): CyrScalar {
    return this.values[indexOfPlace(this.places, place)] ?? null;
  }

  /** Place of the first value equal to `key`, or -1. An empty cell is only found by an empty key. */
  find(key: CyrScalar): number {
    if (isBlank(key)) {
      this.work.spend(this.values.length);
      for (let i = 0; i < this.values.length; i++) {
        const value = this.values[i];
        // A gap before this value is an empty cell too.
        if (this.placeOf(i) !== i || (!(value instanceof CyrFormulaError) && sameScalar(value, key))) return i;
      }
      return this.values.length < this.length ? this.values.length : -1;
    }
    const wanted = searchKey(key, this.work);
    if (wanted === undefined) return -1;
    if (!this.first && this.searches++ === 0) {
      const sameText = typeof wanted === 'string' ? textTest(wanted, this.work) : null;
      const at = this.values.findIndex((value) => (sameText ? typeof value === 'string' && sameText(value) : value === wanted));
      this.work.spend((at < 0 ? this.values.length : at) * 2);
      return at < 0 ? -1 : this.placeOf(at);
    }
    if (!this.first) {
      this.work.spend(this.values.length * 8);
      const first = new Map<number | string | boolean, number>();
      for (let i = 0; i < this.values.length; i++) {
        const value = searchKey(this.values[i], this.work);
        if (value !== undefined && !first.has(value)) first.set(value, this.placeOf(i));
      }
      this.first = first;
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
      this.work.spend(this.values.length);
      index = { at: [], highest: [] };
      for (let i = 0; i < this.values.length; i++) {
        const value = this.values[i];
        if (isBlank(value) || value instanceof CyrFormulaError || rank(value) !== type) continue;
        const top = index.highest[index.highest.length - 1];
        index.at.push(i);
        index.highest.push(top !== undefined && orderWithin(this.work, this.values[top], value) >= 0 ? top : i);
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
    const last = this.placeOf(at[low - 1]);
    if (firstEqual) {
      const equal = this.find(wanted);
      if (equal >= 0 && equal <= last) return equal;
    }
    return last;
  }
}

/** Index of the value that is at a place of a list with gaps, or -1. */
function indexOfPlace(places: ArrayLike<number> | null, place: number): number {
  if (!places) return place;
  let low = 0;
  let high = places.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (places[middle] < place) low = middle + 1;
    else high = middle;
  }
  return places[low] === place ? low : -1;
}

/**
 * The values of a range, row by row. The rows below the last one in use are not listed, and neither are the empty
 * cells between a few far apart (`places` says where each value is then): a formula over whole columns costs what
 * its data costs.
 */
export class CyrRangeValue {
  /** Whether several formulas read it, so what is worked out once serves them all. */
  shared = false;
  /** The results of the functions that only take this range, when it is shared. */
  results: Map<string, CyrScalar> | null = null;
  private equals: Map<number | string, number[]> | null = null;
  private columnLine: CyrLookupLine | null = null;
  private rowLine: CyrLookupLine | null = null;

  constructor(
    readonly values: readonly CyrScalar[],
    readonly rows: number,
    readonly cols: number,
    readonly places: ArrayLike<number> | null = null,
    readonly work = new CyrWork(Infinity),
  ) {}

  get size(): number {
    return this.rows * this.cols;
  }

  at(row: number, col: number): CyrScalar {
    return this.values[this.indexAt(row * this.cols + col)] ?? null;
  }

  /** Where in the range a value of the list is, counting its cells row by row. */
  placeOf(index: number): number {
    return this.places ? this.places[index] : index;
  }

  /** Index in the list of the value at a place; past the list, or -1, when it is empty. */
  indexAt(place: number): number {
    return indexOfPlace(this.places, place);
  }

  /** The indexes of the values equal to a number or a folded text: a formula in each row that asks for its equals does not go over the whole range each time. */
  equalTo(key: number | string): readonly number[] {
    if (!this.equals) {
      this.work.spend(this.values.length * 8);
      const equals = new Map<number | string, number[]>();
      for (let i = 0; i < this.values.length; i++) {
        const own = searchKey(this.values[i], this.work);
        if (own === undefined || typeof own === 'boolean') continue;
        const list = equals.get(own);
        if (list) list.push(i);
        else equals.set(own, [i]);
      }
      this.equals = equals;
    }
    return this.equals.get(key) ?? [];
  }

  /** The first column. */
  column(): CyrLookupLine {
    if (!this.columnLine) {
      const list: CyrScalar[] = [];
      if (this.places) {
        const rows: number[] = [];
        this.work.spend(this.values.length);
        for (let i = 0; i < this.values.length; i++) {
          if (this.places[i] % this.cols !== 0) continue;
          rows.push(this.places[i] / this.cols);
          list.push(this.values[i]);
        }
        this.columnLine = new CyrLookupLine(list, this.rows, rows, this.work);
      } else {
        for (let i = 0; i < this.values.length; i += this.cols) list.push(this.values[i]);
        this.columnLine = new CyrLookupLine(list, this.rows, null, this.work);
      }
    }
    return this.columnLine;
  }

  /** The row of a range of a single row, or its first column. */
  line(): CyrLookupLine {
    return this.rows === 1 ? (this.rowLine ??= new CyrLookupLine(this.values, this.cols, this.places, this.work)) : this.column();
  }
}
