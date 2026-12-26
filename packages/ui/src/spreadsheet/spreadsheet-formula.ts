import { MAX_COLS, MAX_ROWS, columnIndex, columnName, shiftSpan } from './spreadsheet-address';
import {
  CyrFormulaError,
  type CyrFormulaErrorCode,
  CyrLookupLine,
  CyrRangeValue,
  type CyrScalar,
  compareScalars,
  foldText,
  numberText,
  sameScalar,
} from './spreadsheet-values';

export { CyrFormulaError };
export type { CyrFormulaErrorCode, CyrScalar };

type Value = CyrScalar | CyrRangeValue;

/** What the evaluator needs from the workbook. */
export interface CyrFormulaContext {
  /** Value of a cell; `sheet` undefined means the sheet of the formula. Unknown sheet: #REF!. */
  cell(sheet: string | undefined, row: number, col: number): CyrScalar;
  /** The values of a range of a known sheet. */
  range(sheet: string | undefined, top: number, left: number, bottom: number, right: number): CyrRangeValue;
  hasSheet(sheet: string): boolean;
  now(): Date;
}

// ---------------------------------------------------------------- tokens

type TokenKind = 'num' | 'str' | 'bool' | 'ref' | 'func' | 'name' | 'op' | 'lparen' | 'rparen' | 'sep' | 'colon' | 'err' | 'ws';

interface Token {
  kind: TokenKind;
  text: string;
  /** For refs: the sheet as written (unquoted), and the parts of the address. */
  sheet?: string;
  sheetText?: string;
  row?: number;
  col?: number;
  absRow?: boolean;
  absCol?: boolean;
  /** For texts: the closing quote is missing. */
  open?: boolean;
}

/** The longest formula and the deepest nesting that are read, as other spreadsheets; past them a formula is an error. */
const MAX_FORMULA_LENGTH = 8192;
const MAX_DEPTH = 256;

const REF = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![A-Za-z0-9_(])/;
const QUOTED_SHEET = /^'((?:[^']|'')+)'!/;
const PLAIN_SHEET = /^([A-Za-z_][A-Za-z0-9_.]*)!/;
const NUMBER = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i;
const NAME = /^[A-Za-z_][A-Za-z0-9_.]*/;
const WORD_START = /[A-Za-z_]/;
const ERRORS: readonly CyrFormulaErrorCode[] = ['#DIV/0!', '#REF!', '#NAME?', '#VALUE!', '#N/A', '#NUM!', '#CIRC!', '#ERROR!'];

/** Splits a formula (without the leading `=`) into tokens, keeping every character so it can be rebuilt. */
function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const rest = input.slice(i);
    const ch = input[i];
    if (/\s/.test(ch)) {
      const ws = /^\s+/.exec(rest)![0];
      tokens.push({ kind: 'ws', text: ws });
      i += ws.length;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let value = '';
      while (j < input.length) {
        if (input[j] === '"') {
          if (input[j + 1] === '"') {
            value += '"';
            j += 2;
            continue;
          }
          break;
        }
        value += input[j++];
      }
      tokens.push({ kind: 'str', text: input.slice(i, j + 1), open: j >= input.length });
      i = j + 1;
      continue;
    }
    if (ch === '#') {
      const start = rest.slice(0, 8).toUpperCase();
      const code = ERRORS.find((item) => start.startsWith(item));
      if (code) {
        tokens.push({ kind: 'err', text: rest.slice(0, code.length) });
        i += code.length;
        continue;
      }
    }
    // A reference, maybe with its sheet: 'My sheet'!A1, Sheet2!B3, $C$4.
    const word = WORD_START.test(ch);
    const quoted = ch === "'" ? QUOTED_SHEET.exec(rest) : null;
    const plain = word ? PLAIN_SHEET.exec(rest) : null;
    const prefix = quoted ?? plain;
    const afterPrefix = prefix ? rest.slice(prefix[0].length) : rest;
    const ref = word || prefix || ch === '$' ? REF.exec(afterPrefix) : null;
    if (ref && (prefix || !/^[A-Za-z]{1,3}\d+\s*\(/.test(rest))) {
      const col = columnIndex(ref[2]);
      const row = Number(ref[4]) - 1;
      if (col >= 0 && row >= 0 && col < MAX_COLS && row < MAX_ROWS) {
        const text = (prefix ? prefix[0] : '') + ref[0];
        tokens.push({
          kind: 'ref',
          text,
          sheet: prefix ? (quoted ? quoted[1].replace(/''/g, "'") : plain![1]) : undefined,
          sheetText: prefix ? prefix[0].slice(0, -1) : undefined,
          row,
          col,
          absCol: ref[1] === '$',
          absRow: ref[3] === '$',
        });
        i += text.length;
        continue;
      }
    }
    const num = (ch >= '0' && ch <= '9') || ch === '.' ? NUMBER.exec(rest) : null;
    if (num) {
      tokens.push({ kind: 'num', text: num[0] });
      i += num[0].length;
      continue;
    }
    const name = word ? NAME.exec(rest) : null;
    if (name) {
      const upper = name[0].toUpperCase();
      const isCall = /^\s*\(/.test(rest.slice(name[0].length));
      tokens.push({ kind: isCall ? 'func' : upper === 'TRUE' || upper === 'FALSE' ? 'bool' : 'name', text: name[0] });
      i += name[0].length;
      continue;
    }
    const two = rest.slice(0, 2);
    if (two === '<=' || two === '>=' || two === '<>') {
      tokens.push({ kind: 'op', text: two });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>%'.includes(ch)) {
      tokens.push({ kind: 'op', text: ch });
    } else if (ch === '(') {
      tokens.push({ kind: 'lparen', text: ch });
    } else if (ch === ')') {
      tokens.push({ kind: 'rparen', text: ch });
    } else if (ch === ',' || ch === ';') {
      tokens.push({ kind: 'sep', text: ch });
    } else if (ch === ':') {
      tokens.push({ kind: 'colon', text: ch });
    } else {
      throw new SyntaxError(`Unexpected ${ch}`);
    }
    i += 1;
  }
  return tokens;
}

// ---------------------------------------------------------------- syntax tree

export type CyrFormulaNode =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'err'; v: CyrFormulaErrorCode }
  | { t: 'name'; v: string }
  | { t: 'ref'; sheet?: string; row: number; col: number }
  | { t: 'range'; sheet?: string; top: number; left: number; bottom: number; right: number }
  | { t: 'unary'; op: '-' | '+'; a: CyrFormulaNode }
  | { t: 'percent'; a: CyrFormulaNode }
  | { t: 'binary'; op: string; a: CyrFormulaNode; b: CyrFormulaNode }
  | { t: 'call'; name: string; args: CyrFormulaNode[] };

const PRECEDENCE: Record<string, number> = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };

class Parser {
  private index = 0;
  private depth = 0;
  constructor(private readonly tokens: Token[]) {}

  parse(): CyrFormulaNode {
    const node = this.expression(0);
    if (this.index < this.tokens.length) {
      throw new SyntaxError('Unexpected token');
    }
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private next(): Token {
    const token = this.tokens[this.index++];
    if (!token) {
      throw new SyntaxError('Unexpected end');
    }
    return token;
  }

  /** Reads what is one level deeper. Only nesting counts: a sum of a thousand terms is one level. */
  private nested(read: () => CyrFormulaNode): CyrFormulaNode {
    if (++this.depth > MAX_DEPTH) {
      throw new SyntaxError('Too many levels');
    }
    const node = read();
    this.depth--;
    return node;
  }

  private expression(minPrecedence: number): CyrFormulaNode {
    let left = this.unary();
    for (;;) {
      const token = this.peek();
      if (!token || token.kind !== 'op' || token.text === '%') {
        break;
      }
      const precedence = PRECEDENCE[token.text];
      if (precedence === undefined || precedence < minPrecedence) {
        break;
      }
      this.index++;
      // ^ is right associative in math, left in spreadsheets; left keeps their results.
      const right = this.expression(precedence + 1);
      left = { t: 'binary', op: token.text, a: left, b: right };
    }
    return left;
  }

  private unary(): CyrFormulaNode {
    const token = this.peek();
    if (token?.kind === 'op' && (token.text === '-' || token.text === '+')) {
      this.index++;
      return { t: 'unary', op: token.text, a: this.nested(() => this.unary()) };
    }
    return this.postfix();
  }

  private postfix(): CyrFormulaNode {
    let node = this.primary();
    while (this.peek()?.kind === 'op' && this.peek()!.text === '%') {
      this.index++;
      node = { t: 'percent', a: node };
    }
    return node;
  }

  private primary(): CyrFormulaNode {
    const token = this.next();
    switch (token.kind) {
      case 'num':
        return { t: 'num', v: Number(token.text) };
      case 'str':
        if (token.open) {
          throw new SyntaxError('Expected "');
        }
        return { t: 'str', v: token.text.slice(1, -1).replace(/""/g, '"') };
      case 'bool':
        return { t: 'bool', v: token.text.toUpperCase() === 'TRUE' };
      case 'err':
        return { t: 'err', v: token.text.toUpperCase() as CyrFormulaErrorCode };
      case 'name':
        return { t: 'name', v: token.text };
      case 'ref': {
        if (this.peek()?.kind === 'colon') {
          this.index++;
          const end = this.next();
          if (end.kind !== 'ref') {
            throw new SyntaxError('Expected a reference');
          }
          return {
            t: 'range',
            sheet: token.sheet,
            top: Math.min(token.row!, end.row!),
            bottom: Math.max(token.row!, end.row!),
            left: Math.min(token.col!, end.col!),
            right: Math.max(token.col!, end.col!),
          };
        }
        return { t: 'ref', sheet: token.sheet, row: token.row!, col: token.col! };
      }
      case 'func': {
        const open = this.next();
        if (open.kind !== 'lparen') {
          throw new SyntaxError('Expected (');
        }
        const args: CyrFormulaNode[] = [];
        if (this.peek()?.kind === 'rparen') {
          this.index++;
        } else {
          for (;;) {
            // An empty argument, as in IF(A1,,1), counts as blank.
            if (this.peek()?.kind === 'sep' || this.peek()?.kind === 'rparen') {
              args.push({ t: 'str', v: '' });
            } else {
              args.push(this.nested(() => this.expression(0)));
            }
            const after = this.next();
            if (after.kind === 'rparen') {
              break;
            }
            if (after.kind !== 'sep') {
              throw new SyntaxError('Expected , or )');
            }
          }
        }
        return { t: 'call', name: token.text.toUpperCase(), args };
      }
      case 'lparen': {
        const inner = this.nested(() => this.expression(0));
        if (this.next().kind !== 'rparen') {
          throw new SyntaxError('Expected )');
        }
        return inner;
      }
      default:
        throw new SyntaxError('Unexpected token');
    }
  }
}

const AST_CACHE = new Map<string, CyrFormulaNode | CyrFormulaError>();

/** Parses a formula, with or without its `=`. A syntax error gives `#ERROR!`; results are cached. */
export function parseFormula(formula: string): CyrFormulaNode | CyrFormulaError {
  const body = formula.startsWith('=') ? formula.slice(1) : formula;
  if (body.length > MAX_FORMULA_LENGTH) {
    return new CyrFormulaError('#ERROR!');
  }
  const cached = AST_CACHE.get(body);
  if (cached) {
    return cached;
  }
  let result: CyrFormulaNode | CyrFormulaError;
  try {
    result = new Parser(tokenize(body).filter((token) => token.kind !== 'ws')).parse();
  } catch {
    result = new CyrFormulaError('#ERROR!');
  }
  if (AST_CACHE.size > 20000) {
    AST_CACHE.clear();
  }
  AST_CACHE.set(body, result);
  return result;
}

export type CyrFormulaRef = Extract<CyrFormulaNode, { t: 'ref' | 'range' }>;

/** What a formula depends on. */
interface FormulaInputs {
  refs: readonly CyrFormulaRef[];
  /** Whether it reads the clock, so its result changes with nothing else changing. */
  volatile: boolean;
}

const NO_INPUTS: FormulaInputs = { refs: [], volatile: false };
const INPUTS = new WeakMap<CyrFormulaNode, FormulaInputs>();

/** The cells and ranges a formula reads, in the order they are written, and whether it reads the clock. */
export function formulaInputs(node: CyrFormulaNode | CyrFormulaError): FormulaInputs {
  if (node instanceof CyrFormulaError) return NO_INPUTS;
  const known = INPUTS.get(node);
  if (known) return known;
  const refs: CyrFormulaRef[] = [];
  let volatile = false;
  // A list of what is left to visit, not recursion: a long sum is a tree as deep as it is long.
  const left: CyrFormulaNode[] = [node];
  for (let item = left.pop(); item; item = left.pop()) {
    if (item.t === 'ref' || item.t === 'range') refs.push(item);
    else if (item.t === 'unary' || item.t === 'percent') left.push(item.a);
    else if (item.t === 'binary') left.push(item.b, item.a);
    else if (item.t === 'call') {
      volatile ||= item.name === 'NOW' || item.name === 'TODAY';
      for (let i = item.args.length - 1; i >= 0; i--) left.push(item.args[i]);
    }
  }
  const inputs = { refs, volatile };
  INPUTS.set(node, inputs);
  return inputs;
}

/** Whether the formula returns a date, so its cell shows one when it has no format of its own. */
export function formulaReturnsDate(node: CyrFormulaNode | CyrFormulaError): boolean {
  return !(node instanceof CyrFormulaError) && node.t === 'call' && ['TODAY', 'NOW', 'DATE', 'EOMONTH', 'EDATE', 'WORKDAY'].includes(node.name);
}

// ---------------------------------------------------------------- evaluation

const DAY_MS = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);

/** The date and time a clock shows, as the serial number spreadsheets store: days since 1899-12-30, with the time as a fraction. */
export function dateToSerial(date: Date): number {
  return dateSerial(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds());
}

/** The serial number of a date from its parts (`month` from 0). Days and months out of range move to the next or previous ones. */
export function dateSerial(year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0): number {
  return (Date.UTC(year, month, day, hours, minutes, seconds) - EPOCH) / DAY_MS;
}

/**
 * The date of a serial number, in the UTC fields of the result: read it with `getUTC…` or format it with
 * `timeZone: 'UTC'`. A local date would move the hours a time zone skips when its clocks change.
 */
export function serialToDate(serial: number): Date {
  return new Date(EPOCH + Math.round(serial * DAY_MS));
}

const err = (code: CyrFormulaErrorCode) => new CyrFormulaError(code);
const isErr = (value: unknown): value is CyrFormulaError => value instanceof CyrFormulaError;

/** The most cells a range can hold in a formula; a bigger one gives #NUM! instead of freezing the page. */
const MAX_RANGE_CELLS = 5_000_000;

/** The longest text a formula can give, the most a cell of an .xlsx file holds: a few formulas that double a text would fill the memory. */
const MAX_TEXT_LENGTH = 32_767;

/** A calculated value as the cells keep it: no NaN, no infinity, no minus zero and no endless text. */
function settle<T extends Value>(value: T): T | CyrFormulaError | number {
  if (typeof value === 'number') return Number.isFinite(value) ? value + 0 : err('#NUM!');
  return typeof value === 'string' && value.length > MAX_TEXT_LENGTH ? err('#VALUE!') : value;
}

function toNumber(value: CyrScalar): number | CyrFormulaError {
  if (isErr(value)) return value;
  if (value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  const plain = value.replace(/,/g, '').trim();
  const percent = plain.length > 1 && plain.endsWith('%');
  const n = Number(percent ? plain.slice(0, -1) : plain);
  return Number.isFinite(n) ? (percent ? n / 100 : n) : err('#VALUE!');
}

function toText(value: CyrScalar): string | CyrFormulaError {
  if (isErr(value)) return value;
  if (value === null) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return numberText(value);
  return value;
}

function toBool(value: CyrScalar): boolean | CyrFormulaError {
  if (isErr(value)) return value;
  if (typeof value === 'boolean') return value;
  if (value === null || value === '') return false;
  if (typeof value === 'number') return value !== 0;
  const upper = value.toUpperCase();
  if (upper === 'TRUE') return true;
  if (upper === 'FALSE') return false;
  return err('#VALUE!');
}

/** A single value from an argument; a range gives its first cell. */
function scalar(value: Value): CyrScalar {
  return value instanceof CyrRangeValue ? value.at(0, 0) : value;
}

/** The values of an argument, without the empty cells at the end of a range. */
function cells(value: Value): readonly CyrScalar[] {
  return value instanceof CyrRangeValue ? value.values : [value];
}

const sizeOf = (value: Value) => (value instanceof CyrRangeValue ? value.size : 1);

/** The numbers of the arguments: from ranges only real numbers count; direct arguments are converted. */
function numbers(args: Value[]): number[] | CyrFormulaError {
  const out: number[] = [];
  for (const arg of args) {
    if (arg instanceof CyrRangeValue) {
      for (const item of arg.values) {
        if (typeof item === 'number') out.push(item);
        else if (isErr(item)) return item;
      }
    } else {
      if (arg === null) continue;
      const n = toNumber(arg);
      if (isErr(n)) return n;
      out.push(n);
    }
  }
  return out;
}

/**
 * A reader of patterns with wildcards: `*` is any run of characters and `?` any single one. The pieces between
 * the asterisks are looked for one after the other, without going back, so no pattern can make it slow.
 */
function wildcard(pattern: string): (text: string) => boolean {
  const pieces = foldText(pattern).split('*');
  const first = pieces[0];
  const last = pieces[pieces.length - 1];
  const middle = pieces.slice(1, -1).filter((piece) => piece !== '');
  const fits = (text: string, piece: string, at: number) => {
    for (let i = 0; i < piece.length; i++) if (piece[i] !== '?' && piece[i] !== text[at + i]) return false;
    return true;
  };
  const seek = (text: string, piece: string, from: number, end: number) => {
    if (!piece.includes('?')) {
      const at = text.indexOf(piece, from);
      return at + piece.length <= end ? at : -1;
    }
    for (let at = from; at + piece.length <= end; at++) if (fits(text, piece, at)) return at;
    return -1;
  };
  return (raw) => {
    const text = foldText(raw);
    if (pieces.length === 1) return text.length === first.length && fits(text, first, 0);
    let from = first.length;
    const end = text.length - last.length;
    if (from > end || !fits(text, first, 0) || !fits(text, last, end)) return false;
    for (const piece of middle) {
      const at = seek(text, piece, from, end);
      if (at < 0) return false;
      from = at + piece.length;
    }
    return true;
  };
}

/** Whether a value meets a criterion; `folded` is its text ready to compare, when it is at hand. */
type Criterion = (value: CyrScalar, folded?: string | null) => boolean;

/** A criterion of SUMIF and COUNTIF: ">5", "<>done", "a*", 10. */
function criterion(raw: CyrScalar): Criterion {
  if (typeof raw !== 'string') {
    return (value) => value !== null && !isErr(value) && compareScalars(value, raw) === 0;
  }
  const match = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(raw)!;
  const op = match[1] ?? '=';
  const operand = match[2];
  const asNumber = operand.trim() !== '' && Number.isFinite(Number(operand)) ? Number(operand) : null;
  if (asNumber !== null) {
    return (value) => {
      if (isErr(value)) return false;
      return typeof value === 'number' ? meets(op, value - asNumber) : op === '<>';
    };
  }
  if (/[*?]/.test(operand)) {
    const matches = wildcard(operand);
    return (value) => !isErr(value) && matches(value === null ? '' : String(value)) === (op !== '<>');
  }
  const wanted = foldText(operand);
  return (value, folded) => {
    if (isErr(value)) return false;
    if (op === '=' || op === '<>') {
      const same = value === null ? wanted === '' : typeof value === 'string' && (folded ?? foldText(value)) === wanted;
      return same === (op === '=');
    }
    return meets(op, compareScalars(value ?? '', operand));
  };
}

/** Reads an order (below, at or over 0) with a comparison operator. */
function meets(op: string, order: number): boolean {
  switch (op) {
    case '<': return order < 0;
    case '>': return order > 0;
    case '<=': return order <= 0;
    case '>=': return order >= 0;
    case '<>': return order !== 0;
    default: return order === 0;
  }
}

/** Calls `each` with the positions of an argument that meet a criterion. The empty cells past `length` are left out. */
function matching(value: Value, raw: CyrScalar, length: number, each: (index: number) => void): void {
  const test = criterion(raw);
  const list = cells(value);
  const folded = value instanceof CyrRangeValue ? value.folded() : undefined;
  const size = Math.min(length, sizeOf(value));
  for (let i = 0; i < size; i++) if (test(list[i] ?? null, folded?.[i])) each(i);
}

/** The numbers of `source` in the positions where `range` meets a criterion. */
function numbersWhere(range: Value, raw: CyrScalar, source: Value): number[] {
  const values = cells(source);
  const out: number[] = [];
  matching(range, raw, values.length, (i) => {
    const value = values[i];
    if (typeof value === 'number') out.push(value);
  });
  return out;
}

const total = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

function round(n: number, digits: number, mode: 'round' | 'up' | 'down'): number {
  const factor = 10 ** digits;
  const scaled = Math.abs(n) * factor;
  const r = mode === 'round' ? Math.round(scaled + 1e-9) : mode === 'up' ? Math.ceil(scaled - 1e-9) : Math.floor(scaled + 1e-9);
  return (Math.sign(n) * r) / factor;
}

type Fn = (args: Value[], ctx: CyrFormulaContext) => Value;

function aggregate(fn: (values: number[]) => number | CyrFormulaError): Fn {
  return (args) => {
    const values = numbers(args);
    return isErr(values) ? values : fn(values);
  };
}

function lineOf(value: Value): CyrLookupLine {
  return value instanceof CyrRangeValue ? value.line() : new CyrLookupLine([value], 1);
}

/** The positions that meet every pair of range and criterion from `start` on; `rest` counts the empty cells past `length` that do. */
function ifs(args: Value[], start: number, length: number): { indexes: number[]; rest: number } | CyrFormulaError {
  const size = sizeOf(args[start]);
  if (!(args[start] instanceof CyrRangeValue)) return err('#VALUE!');
  let reach = length;
  for (let i = start; i + 1 < args.length; i += 2) {
    if (sizeOf(args[i]) !== size) return err('#VALUE!');
    reach = Math.max(reach, cells(args[i]).length);
  }
  reach = Math.min(reach, size);
  const met = new Uint32Array(reach);
  let pairs = 0;
  let emptyMeets = true;
  for (let i = start; i + 1 < args.length; i += 2) {
    const raw = scalar(args[i + 1]);
    matching(args[i], raw, reach, (index) => met[index]++);
    emptyMeets &&= criterion(raw)(null);
    pairs++;
  }
  const indexes: number[] = [];
  met.forEach((count, index) => count === pairs && indexes.push(index));
  return { indexes, rest: emptyMeets ? size - reach : 0 };
}

const FUNCTIONS: Record<string, Fn> = {
  SUM: aggregate(total),
  AVERAGE: aggregate((v) => (v.length ? total(v) / v.length : err('#DIV/0!'))),
  MIN: aggregate((v) => v.reduce((a, b) => (b < a ? b : a), v[0] ?? 0)),
  MAX: aggregate((v) => v.reduce((a, b) => (b > a ? b : a), v[0] ?? 0)),
  MEDIAN: aggregate((v) => {
    if (!v.length) return err('#NUM!');
    const s = [...v].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }),
  COUNT: (args) => total(args.map((arg) => cells(arg).filter((v) => typeof v === 'number').length)),
  COUNTA: (args) => total(args.map(countFilled)),
  COUNTBLANK: (args) => total(args.map((arg) => sizeOf(arg) - countFilled(arg))),
  SUMPRODUCT: (args) => {
    const lists = args.map(cells);
    if (args.some((arg) => sizeOf(arg) !== sizeOf(args[0]))) return err('#VALUE!');
    const size = lists.length ? Math.min(...lists.map((list) => list.length)) : 0;
    let sum = 0;
    for (let i = 0; i < size; i++) {
      let product = 1;
      for (const list of lists) product *= typeof list[i] === 'number' ? (list[i] as number) : 0;
      sum += product;
    }
    return sum;
  },
  ROUND: ([n, d]) => num2(n, d ?? 0, (a, b) => round(a, b, 'round')),
  ROUNDUP: ([n, d]) => num2(n, d ?? 0, (a, b) => round(a, b, 'up')),
  ROUNDDOWN: ([n, d]) => num2(n, d ?? 0, (a, b) => round(a, b, 'down')),
  INT: ([n]) => num1(n, Math.floor),
  ABS: ([n]) => num1(n, Math.abs),
  SIGN: ([n]) => num1(n, Math.sign),
  SQRT: ([n]) => num1(n, (a) => (a < 0 ? err('#NUM!') : Math.sqrt(a))),
  POWER: ([a, b]) => num2(a, b, (x, y) => x ** y),
  MOD: ([a, b]) => num2(a, b, (x, y) => (y === 0 ? err('#DIV/0!') : x - y * Math.floor(x / y))),
  PI: () => Math.PI,
  AND: (args) => logic(args, (values) => values.every(Boolean)),
  OR: (args) => logic(args, (values) => values.some(Boolean)),
  NOT: ([v]) => {
    const b = toBool(scalar(v));
    return isErr(b) ? b : !b;
  },
  TRUE: () => true,
  FALSE: () => false,
  ISBLANK: ([v]) => scalar(v) === null,
  ISNUMBER: ([v]) => typeof scalar(v) === 'number',
  ISTEXT: ([v]) => typeof scalar(v) === 'string',
  ISERROR: ([v]) => isErr(scalar(v)),
  SUMIF: ([range, crit, sumRange]) => total(numbersWhere(range, scalar(crit), sumRange ?? range)),
  COUNTIF: ([range, crit]) => {
    const raw = scalar(crit);
    const inUse = cells(range).length;
    let count = criterion(raw)(null) ? sizeOf(range) - inUse : 0;
    matching(range, raw, inUse, () => count++);
    return count;
  },
  AVERAGEIF: ([range, crit, avgRange]) => {
    const picked = numbersWhere(range, scalar(crit), avgRange ?? range);
    return picked.length ? total(picked) / picked.length : err('#DIV/0!');
  },
  SUMIFS: (args) => {
    const sum = cells(args[0]);
    const met = ifs(args, 1, sum.length);
    return isErr(met) ? met : met.indexes.reduce<number>((t, i) => t + (typeof sum[i] === 'number' ? (sum[i] as number) : 0), 0);
  },
  COUNTIFS: (args) => {
    const met = ifs(args, 0, 0);
    return isErr(met) ? met : met.indexes.length + met.rest;
  },
  VLOOKUP: ([value, table, column, approximate]) => {
    if (!(table instanceof CyrRangeValue)) return err('#VALUE!');
    const index = toNumber(scalar(column));
    if (isErr(index)) return index;
    if (index < 1 || index >= table.cols + 1) return err('#REF!');
    const exact = approximate !== undefined && toBool(scalar(approximate)) === false;
    const key = scalar(value);
    if (isErr(key)) return key;
    const found = exact ? table.column().find(key) : table.column().findSorted(key, true);
    return found < 0 ? err('#N/A') : table.at(found, Math.trunc(index) - 1);
  },
  XLOOKUP: ([value, lookupRange, returnRange, notFound, match, search]) => {
    const keys = lineOf(lookupRange);
    const results = lineOf(returnRange);
    const key = scalar(value);
    const mode = match === undefined ? 0 : toNumber(scalar(match));
    const order = search === undefined ? 1 : toNumber(scalar(search));
    if (isErr(key)) return key;
    if (isErr(mode)) return mode;
    if (isErr(order)) return order;
    if (![-1, 0, 1, 2].includes(mode) || ![-2, -1, 1, 2].includes(order)) return err('#VALUE!');
    const i = mode === 0 && order > 0 ? keys.find(key) : searchLine(keys, key, mode, order < 0);
    if (i < 0) return notFound === undefined ? err('#N/A') : scalar(notFound);
    return i < results.length ? (results.values[i] ?? null) : err('#N/A');
  },
  INDEX: ([range, row, column]) => {
    if (!(range instanceof CyrRangeValue)) return scalar(range);
    const r = toNumber(scalar(row));
    const c = column === undefined ? 1 : toNumber(scalar(column));
    if (isErr(r)) return r;
    if (isErr(c)) return c;
    const across = range.rows === 1 && column === undefined;
    const rowIndex = across ? 1 : Math.trunc(r);
    const colIndex = Math.trunc(across ? r : c);
    if (!(rowIndex >= 1 && rowIndex <= range.rows && colIndex >= 1 && colIndex <= range.cols)) return err('#REF!');
    return range.at(rowIndex - 1, colIndex - 1);
  },
  MATCH: ([value, range, type]) => {
    const list = lineOf(range);
    const mode = type === undefined ? 1 : toNumber(scalar(type));
    if (isErr(mode)) return mode;
    const key = scalar(value);
    if (isErr(key)) return key;
    let found = -1;
    if (mode === 0) found = list.find(key);
    else if (mode > 0) found = list.findSorted(key, false);
    else {
      for (let i = 0; i < list.values.length; i++) {
        const item = list.values[i];
        if (!comparable(item, key)) continue;
        if (compareScalars(item, key) < 0) break;
        found = i;
      }
    }
    return found < 0 ? err('#N/A') : found + 1;
  },
  CONCAT: (args) => joinTexts(args, '', false),
  CONCATENATE: (args) => joinTexts(args, '', false),
  TEXTJOIN: ([delimiter, ignoreEmpty, ...rest]) => {
    const sep = toText(scalar(delimiter));
    if (isErr(sep)) return sep;
    return joinTexts(rest, sep, toBool(scalar(ignoreEmpty)) === true);
  },
  LEFT: ([v, n]) => str2(v, n ?? 1, (s, k) => s.slice(0, Math.max(0, k))),
  RIGHT: ([v, n]) => str2(v, n ?? 1, (s, k) => (k <= 0 ? '' : s.slice(-k))),
  MID: ([v, start, n]) => {
    const s = toText(scalar(v));
    const a = toNumber(scalar(start));
    const b = toNumber(scalar(n));
    if (isErr(s)) return s;
    if (isErr(a)) return a;
    if (isErr(b)) return b;
    return s.substr(Math.max(0, a - 1), Math.max(0, b));
  },
  LEN: ([v]) => str1(v, (s) => s.length),
  UPPER: ([v]) => str1(v, (s) => s.toUpperCase()),
  LOWER: ([v]) => str1(v, (s) => s.toLowerCase()),
  PROPER: ([v]) => str1(v, (s) => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())),
  TRIM: ([v]) => str1(v, (s) => s.trim().replace(/\s+/g, ' ')),
  SUBSTITUTE: ([v, from, to, instance]) => {
    const s = toText(scalar(v));
    const a = toText(scalar(from));
    const b = toText(scalar(to));
    const nth = instance === undefined ? null : toNumber(scalar(instance));
    if (isErr(s)) return s;
    if (isErr(a)) return a;
    if (isErr(b)) return b;
    if (isErr(nth)) return nth;
    if (nth !== null && nth < 1) return err('#VALUE!');
    if (a === '') return s;
    if (nth === null) {
      const pieces = s.split(a);
      return s.length + (pieces.length - 1) * (b.length - a.length) > MAX_TEXT_LENGTH ? err('#VALUE!') : pieces.join(b);
    }
    let at = s.indexOf(a);
    for (let i = 1; i < Math.trunc(nth) && at >= 0; i++) at = s.indexOf(a, at + a.length);
    return at < 0 ? s : s.slice(0, at) + b + s.slice(at + a.length);
  },
  VALUE: ([v]) => toNumber(scalar(v)),
  TODAY: (_, ctx) => Math.floor(dateToSerial(ctx.now())),
  NOW: (_, ctx) => dateToSerial(ctx.now()),
  DATE: ([y, m, d]) => {
    const parts = [y, m, d].map((item) => toNumber(scalar(item)));
    const bad = parts.find(isErr);
    if (bad) return bad;
    const [year, month, day] = parts as number[];
    return dateSerial(year, month - 1, day);
  },
  YEAR: ([v]) => num1(v, (n) => serialToDate(n).getUTCFullYear()),
  MONTH: ([v]) => num1(v, (n) => serialToDate(n).getUTCMonth() + 1),
  DAY: ([v]) => num1(v, (n) => serialToDate(n).getUTCDate()),
  WEEKDAY: ([v, type]) => num2(v, type ?? 1, (n, kind) => {
    const day = serialToDate(n).getUTCDay();
    // The type says which day starts the week: 1 and 17 Sunday, 2 and 11 Monday, and so on to 16, Saturday.
    if (kind === 3) return (day + 6) % 7;
    const start = kind === 1 || kind === 17 ? 0 : kind === 2 ? 1 : kind >= 11 && kind <= 16 ? Math.trunc(kind) - 10 : -1;
    return start < 0 ? err('#NUM!') : ((day - start + 7) % 7) + 1;
  }),
  EOMONTH: ([v, months]) => num2(v, months ?? 0, (n, k) => {
    const date = serialToDate(n);
    return dateSerial(date.getUTCFullYear(), date.getUTCMonth() + Math.trunc(k) + 1, 0);
  }),
  EDATE: ([v, months]) => num2(v, months ?? 0, (n, k) => {
    const date = serialToDate(n);
    const month = date.getUTCMonth() + Math.trunc(k);
    // The 31st of a month gives the last day of a shorter one, not a day of the month after it.
    const lastDay = serialToDate(dateSerial(date.getUTCFullYear(), month + 1, 0)).getUTCDate();
    return dateSerial(date.getUTCFullYear(), month, Math.min(date.getUTCDate(), lastDay));
  }),
  DAYS: ([end, start]) => num2(end, start, (a, b) => Math.floor(a) - Math.floor(b)),
};

/** Arguments a function cannot do without; with fewer it gives #VALUE!. The others take any number. */
const MIN_ARGS: Readonly<Record<string, number>> = {
  ROUND: 1, ROUNDUP: 1, ROUNDDOWN: 1, INT: 1, ABS: 1, SIGN: 1, SQRT: 1, POWER: 2, MOD: 2,
  NOT: 1, ISBLANK: 1, ISNUMBER: 1, ISTEXT: 1, ISERROR: 1,
  SUMIF: 2, COUNTIF: 2, AVERAGEIF: 2, SUMIFS: 3, COUNTIFS: 2,
  VLOOKUP: 3, XLOOKUP: 3, INDEX: 2, MATCH: 2,
  TEXTJOIN: 3, LEFT: 1, RIGHT: 1, MID: 3, LEN: 1, UPPER: 1, LOWER: 1, PROPER: 1, TRIM: 1, SUBSTITUTE: 3, VALUE: 1,
  DATE: 3, YEAR: 1, MONTH: 1, DAY: 1, WEEKDAY: 1, EOMONTH: 1, EDATE: 1, DAYS: 2,
  IF: 1, IFERROR: 1, IFNA: 1,
};

/** Names of the functions formulas can use, for the docs and suggestions. */
export const CYR_SPREADSHEET_FUNCTIONS: readonly string[] = [...Object.keys(FUNCTIONS), 'IF', 'IFERROR', 'IFNA'].sort();

function countFilled(value: Value): number {
  return cells(value).filter((v) => v !== null && v !== '').length;
}

/** Whether a value of a list takes part in a search by order: it has a value, of the type of the key. */
function comparable(value: CyrScalar, key: CyrScalar): boolean {
  return value !== null && value !== '' && !isErr(value) && typeof value === typeof (key ?? 0);
}

/** Position found by XLOOKUP: equal (0), or else the next lower (-1) or higher (1) value; 2 reads wildcards. */
function searchLine(line: CyrLookupLine, key: CyrScalar, mode: number, fromEnd: boolean): number {
  const { values } = line;
  const matches = mode === 2 && typeof key === 'string' ? wildcard(key) : null;
  let near = -1;
  for (let step = 0; step < values.length; step++) {
    const i = fromEnd ? values.length - 1 - step : step;
    const value = values[i];
    if (matches ? typeof value === 'string' && matches(value) : comparable(value, key) && sameScalar(value, key)) return i;
    if (Math.abs(mode) !== 1 || !comparable(value, key) || Math.sign(compareScalars(value, key)) !== mode) continue;
    if (near < 0 || Math.sign(compareScalars(value, values[near])) === -mode) near = i;
  }
  return near;
}

function num1(v: Value, fn: (n: number) => number | CyrFormulaError): CyrScalar {
  const n = toNumber(scalar(v));
  return isErr(n) ? n : fn(n);
}

function num2(a: Value, b: Value, fn: (x: number, y: number) => number | CyrFormulaError): CyrScalar {
  const x = toNumber(scalar(a));
  const y = toNumber(scalar(b));
  if (isErr(x)) return x;
  if (isErr(y)) return y;
  return fn(x, y);
}

function str1(v: Value, fn: (s: string) => CyrScalar): CyrScalar {
  const s = toText(scalar(v));
  return isErr(s) ? s : fn(s);
}

function str2(v: Value, n: Value, fn: (s: string, k: number) => string): CyrScalar {
  const s = toText(scalar(v));
  const k = toNumber(scalar(n));
  if (isErr(s)) return s;
  if (isErr(k)) return k;
  return fn(s, k);
}

/** Joins the texts of the arguments, and stops when the result would be too long for a cell. */
function joinTexts(args: Value[], separator: string, skipEmpty: boolean): CyrScalar {
  const parts: string[] = [];
  let length = 0;
  let empty = 0;
  for (const arg of args) {
    for (const value of cells(arg)) {
      const s = toText(value);
      if (isErr(s)) return s;
      if (skipEmpty && s === '') continue;
      length += s.length + (parts.length ? separator.length : 0);
      if (length > MAX_TEXT_LENGTH) return err('#VALUE!');
      parts.push(s);
    }
    // The empty cells at the end of a range still get their separators.
    if (separator === '' || skipEmpty) continue;
    empty = sizeOf(arg) - cells(arg).length;
    length += empty * separator.length;
    if (length > MAX_TEXT_LENGTH) return err('#VALUE!');
    for (let i = 0; i < empty; i++) parts.push('');
  }
  return parts.join(separator);
}

function logic(args: Value[], fn: (values: boolean[]) => boolean): CyrScalar {
  const values: boolean[] = [];
  for (const arg of args) {
    for (const value of cells(arg)) {
      if (value === null || value === '') continue;
      const b = toBool(value);
      if (isErr(b)) return b;
      values.push(b);
    }
  }
  return fn(values);
}

/** Evaluates a parsed formula. Reads cells through the context; never throws. */
export function evaluateFormula(node: CyrFormulaNode | CyrFormulaError, ctx: CyrFormulaContext): CyrScalar {
  if (isErr(node)) return node;
  try {
    return scalar(evaluate(node, ctx));
  } catch {
    // Nothing a formula holds may stop the recalculation of the others.
    return err('#VALUE!');
  }
}

function evaluate(node: CyrFormulaNode, ctx: CyrFormulaContext): Value {
  if (node.t !== 'binary' && node.t !== 'percent') return operand(node, ctx);
  // A long sum is a chain on its left side, as deep as it is long: it is walked down and back, not recursed into.
  const chain: (typeof node)[] = [];
  let start: CyrFormulaNode = node;
  while (start.t === 'binary' || start.t === 'percent') {
    chain.push(start);
    start = start.a;
  }
  let value = scalar(operand(start, ctx));
  for (let i = chain.length - 1; i >= 0; i--) {
    const step = chain[i];
    if (step.t === 'binary') {
      value = settle(binary(step.op, value, scalar(evaluate(step.b, ctx))));
    } else {
      const n = toNumber(value);
      value = isErr(n) ? n : settle(n / 100);
    }
  }
  return value;
}

function operand(node: CyrFormulaNode, ctx: CyrFormulaContext): Value {
  switch (node.t) {
    case 'num':
      return settle(node.v);
    case 'str':
    case 'bool':
      return node.v;
    case 'err':
      return err(node.v);
    case 'name':
      return err('#NAME?');
    case 'ref':
      if (node.sheet !== undefined && !ctx.hasSheet(node.sheet)) return err('#REF!');
      return ctx.cell(node.sheet, node.row, node.col);
    case 'range':
      if (node.sheet !== undefined && !ctx.hasSheet(node.sheet)) return err('#REF!');
      if ((node.bottom - node.top + 1) * (node.right - node.left + 1) > MAX_RANGE_CELLS) return err('#NUM!');
      return ctx.range(node.sheet, node.top, node.left, node.bottom, node.right);
    case 'unary': {
      const n = toNumber(scalar(evaluate(node.a, ctx)));
      return isErr(n) ? n : settle(node.op === '-' ? -n : n);
    }
    case 'call': {
      if (node.args.length < (MIN_ARGS[node.name] ?? 0)) return err('#VALUE!');
      // These three only evaluate the branch they need.
      if (node.name === 'IF') {
        const test = toBool(scalar(evaluate(node.args[0] ?? { t: 'bool', v: false }, ctx)));
        if (isErr(test)) return test;
        const branch = test ? node.args[1] : node.args[2];
        return branch ? evaluate(branch, ctx) : test;
      }
      if (node.name === 'IFERROR' || node.name === 'IFNA') {
        const first = scalar(evaluate(node.args[0], ctx));
        const fallback = node.name === 'IFERROR' ? isErr(first) : isErr(first) && first.code === '#N/A';
        return fallback ? evaluate(node.args[1] ?? { t: 'str', v: '' }, ctx) : first;
      }
      const fn = Object.hasOwn(FUNCTIONS, node.name) ? FUNCTIONS[node.name] : undefined;
      if (!fn) return err('#NAME?');
      const args = node.args.map((arg) => evaluate(arg, ctx));
      try {
        return settle(fn(args, ctx));
      } catch {
        return err('#VALUE!');
      }
    }
    default:
      return evaluate(node, ctx);
  }
}

function binary(op: string, a: CyrScalar, b: CyrScalar): CyrScalar {
  if (isErr(a)) return a;
  if (isErr(b)) return b;
  switch (op) {
    case '&': return (toText(a) as string) + (toText(b) as string);
    case '=': return sameScalar(a, b);
    case '<>': return !sameScalar(a, b);
    case '<':
    case '>':
    case '<=':
    case '>=': return meets(op, compareScalars(a, b));
  }
  const x = toNumber(a);
  const y = toNumber(b);
  if (isErr(x)) return x;
  if (isErr(y)) return y;
  switch (op) {
    case '+': return x + y;
    case '-': return x - y;
    case '*': return x * y;
    case '/': return y === 0 ? err('#DIV/0!') : x / y;
    default: return x ** y;
  }
}

// ---------------------------------------------------------------- rewriting references

function refText(token: Token, row: number, col: number): string {
  return `${token.sheetText !== undefined ? token.sheetText + '!' : ''}${token.absCol ? '$' : ''}${columnName(col)}${token.absRow ? '$' : ''}${row + 1}`;
}

/** Whether two sheet names are the same sheet: upper and lower case do not count. */
const sameSheet = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const quoteSheet = (name: string) => `'${name.replace(/'/g, "''")}'`;

/** A sheet name as a formula writes it: in quotes, unless it is a plain word that cannot be read as a cell. */
function sheetPrefix(name: string): string {
  return /^[A-Za-z_][A-Za-z0-9_.]*$/.test(name) && !/^([A-Za-z]{1,3}\d+|R\d*C\d*|R|C|TRUE|FALSE)$/i.test(name) ? name : quoteSheet(name);
}

/**
 * Rebuilds a formula after changing its references; `fn` returns the new text of each, or null for #REF!.
 * `other` can change the rest of its parts.
 */
function rewrite(
  formula: string,
  fn: (token: Token, pair: { start: Token; end: Token } | null) => [string | null, string | null] | string | null,
  other: (token: Token) => string = (token) => token.text,
): string {
  if (!formula.startsWith('=') || formula.length > MAX_FORMULA_LENGTH + 1) return formula;
  let tokens: Token[];
  try {
    tokens = tokenize(formula.slice(1));
  } catch {
    return formula;
  }
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind !== 'ref') {
      out.push(other(token));
      continue;
    }
    const colon = tokens[i + 1]?.kind === 'colon' && tokens[i + 2]?.kind === 'ref';
    if (colon) {
      const end = tokens[i + 2];
      const result = fn(token, { start: token, end });
      const [a, b] = Array.isArray(result) ? result : [result, result];
      out.push(a === null || b === null ? '#REF!' : `${a}:${b}`);
      i += 2;
    } else {
      const result = fn(token, null);
      out.push((Array.isArray(result) ? result[0] : result) ?? '#REF!');
    }
  }
  return '=' + out.join('');
}

/** Moves the relative references of a formula, as when copying or filling it `rows` down and `cols` right. */
export function shiftFormula(formula: string, rows: number, cols: number): string {
  if (rows === 0 && cols === 0) return formula;
  return rewrite(formula, (token, pair) => {
    const move = (t: Token): string | null => {
      const row = t.row! + (t.absRow ? 0 : rows);
      const col = t.col! + (t.absCol ? 0 : cols);
      return row < 0 || col < 0 || row >= MAX_ROWS || col >= MAX_COLS ? null : refText(t, row, col);
    };
    return pair ? [move(pair.start), move(pair.end)] : move(token);
  });
}

/**
 * Updates a formula after rows or columns are inserted or deleted in a sheet: references move with their
 * cells, ranges grow or shrink, and a reference to a deleted cell becomes #REF!.
 */
export function adjustFormula(
  formula: string,
  formulaSheet: string,
  changedSheet: string,
  axis: 'row' | 'col',
  index: number,
  count: number,
): string {
  const affects = (t: Token) => sameSheet(t.sheet ?? formulaSheet, changedSheet);
  const limit = axis === 'row' ? MAX_ROWS : MAX_COLS;
  const pos = (t: Token) => (axis === 'row' ? t.row! : t.col!);
  const place = (t: Token, p: number) => (axis === 'row' ? refText(t, p, t.col!) : refText(t, t.row!, p));
  return rewrite(formula, (token, pair) => {
    if (!affects(token)) return pair ? [pair.start.text, pair.end.text.replace(/^.*!/, '')] : token.text;
    const a = pos(token);
    const b = pair ? pos(pair.end) : a;
    const moved = shiftSpan(Math.min(a, b), Math.max(a, b), index, count, limit);
    if (!moved) return null;
    if (!pair) return place(token, moved[0]);
    const endToken = { ...pair.end, sheetText: undefined };
    // A range written from its end (A10:A1) stays that way.
    return a <= b ? [place(token, moved[0]), place(endToken, moved[1])] : [place(token, moved[1]), place(endToken, moved[0])];
  });
}

/** Updates the references of a formula to a sheet that changed its name. */
export function renameSheetInFormula(formula: string, from: string, to: string): string {
  const sheetText = sheetPrefix(to);
  return rewrite(formula, (token, pair) => {
    const rename = (t: Token) => (t.sheet !== undefined && sameSheet(t.sheet, from) ? refText({ ...t, sheetText }, t.row!, t.col!) : t.text);
    return pair ? [rename(pair.start), pair.end.text] : rename(token);
  });
}

/** Functions an .xlsx file writes with a prefix, because they came after the format. */
const PREFIXED = new Set(['XLOOKUP', 'TEXTJOIN', 'CONCAT', 'IFNA', 'DAYS']);

/**
 * A formula as an .xlsx file writes it, without the `=`: commas between arguments, the prefix of the newer
 * functions, and the name each sheet has in the file (`sheetName` gives null for one that does not exist).
 * Null for a formula that cannot be read, which would make the file one that other programs have to repair.
 */
export function formulaToXlsx(formula: string, sheetName: (name: string) => string | null): string | null {
  if (parseFormula(formula) instanceof CyrFormulaError) return null;
  const inFile = (t: Token): string | null => {
    if (t.sheet === undefined) return t.text;
    const name = sheetName(t.sheet);
    return name === null ? null : refText({ ...t, sheetText: quoteSheet(name) }, t.row!, t.col!);
  };
  return rewrite(
    formula,
    (token, pair) => (pair ? [inFile(pair.start), refText({ ...pair.end, sheetText: undefined }, pair.end.row!, pair.end.col!)] : inFile(token)),
    (token) => {
      if (token.kind === 'sep') return ',';
      if (token.kind === 'func') return (PREFIXED.has(token.text.toUpperCase()) ? '_xlfn.' : '') + token.text.toUpperCase();
      // The two codes only this component has.
      if (token.kind === 'err') return /^#(CIRC|ERROR)!$/i.test(token.text) ? '#VALUE!' : token.text.toUpperCase();
      return token.text;
    },
  ).slice(1);
}

/** A formula of an .xlsx file as it is typed: without the prefixes the format gives to newer functions. Texts are left as they are. */
export function formulaFromXlsx(formula: string): string {
  return formula.replace(/"(?:[^"]|"")*"|_xl(?:fn|ws)\.(?=[A-Za-z_])/g, (match) => (match.startsWith('"') ? match : ''));
}

/** Whether a formula reads a sheet, by name. */
export function formulaMentionsSheet(formula: string, sheet: string): boolean {
  return formulaInputs(parseFormula(formula)).refs.some((ref) => ref.sheet !== undefined && sameSheet(ref.sheet, sheet));
}

/** References written in a formula, even an unfinished one, for outlining them while it is typed. */
export function formulaRefsLoose(formula: string): { sheet?: string; top: number; left: number; bottom: number; right: number }[] {
  if (!formula.startsWith('=') || formula.length > MAX_FORMULA_LENGTH) return [];
  let tokens: Token[];
  try {
    tokens = tokenize(formula.slice(1)).filter((token) => token.kind !== 'ws');
  } catch {
    return [];
  }
  const refs: { sheet?: string; top: number; left: number; bottom: number; right: number }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind !== 'ref') continue;
    const end = tokens[i + 1]?.kind === 'colon' && tokens[i + 2]?.kind === 'ref' ? tokens[i + 2] : token;
    if (end !== token) i += 2;
    refs.push({
      sheet: token.sheet,
      top: Math.min(token.row!, end.row!),
      bottom: Math.max(token.row!, end.row!),
      left: Math.min(token.col!, end.col!),
      right: Math.max(token.col!, end.col!),
    });
  }
  return refs;
}

/** Adds the closing quote and parentheses a formula is missing, as other spreadsheets do when it is saved. */
export function closeParentheses(formula: string): string {
  if (!formula.startsWith('=')) return formula;
  let depth = 0;
  let quoted = false;
  for (const char of formula) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === '(') depth++;
    else if (!quoted && char === ')') depth = Math.max(0, depth - 1);
  }
  return formula + (quoted ? '"' : '') + ')'.repeat(depth);
}
