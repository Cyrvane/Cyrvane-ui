import { MAX_COLS, MAX_ROWS, columnIndex, columnName } from './spreadsheet-address';

/** Errors a formula can produce, with the codes other spreadsheets use. */
export type CyrFormulaErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#N/A' | '#NUM!' | '#CIRC!' | '#ERROR!';

export class CyrFormulaError {
  constructor(readonly code: CyrFormulaErrorCode) {}
  toString(): string {
    return this.code;
  }
}

export type CyrScalar = number | string | boolean | null | CyrFormulaError;

/** The values of a range, row by row. */
export class CyrRangeValue {
  constructor(readonly values: CyrScalar[][]) {}
}

type Value = CyrScalar | CyrRangeValue;

/** What the evaluator needs from the workbook. */
export interface CyrFormulaContext {
  /** Value of a cell; `sheet` undefined means the sheet of the formula. Unknown sheet: #REF!. */
  cell(sheet: string | undefined, row: number, col: number): CyrScalar;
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
}

const REF = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![A-Za-z0-9_(])/;
const QUOTED_SHEET = /^'((?:[^']|'')+)'!/;
const PLAIN_SHEET = /^([A-Za-z_][A-Za-z0-9_.]*)!/;
const NUMBER = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i;
const NAME = /^[A-Za-z_][A-Za-z0-9_.]*/;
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
      tokens.push({ kind: 'str', text: input.slice(i, j + 1) });
      i = j + 1;
      continue;
    }
    if (ch === '#') {
      const code = ERRORS.find((item) => rest.toUpperCase().startsWith(item));
      if (code) {
        tokens.push({ kind: 'err', text: rest.slice(0, code.length) });
        i += code.length;
        continue;
      }
    }
    // A reference, maybe with its sheet: 'My sheet'!A1, Sheet2!B3, $C$4.
    const quoted = QUOTED_SHEET.exec(rest);
    const plain = quoted ? null : PLAIN_SHEET.exec(rest);
    const prefix = quoted ?? plain;
    const afterPrefix = prefix ? rest.slice(prefix[0].length) : rest;
    const ref = REF.exec(afterPrefix);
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
    const num = NUMBER.exec(rest);
    if (num && /[\d.]/.test(ch)) {
      tokens.push({ kind: 'num', text: num[0] });
      i += num[0].length;
      continue;
    }
    const name = NAME.exec(rest);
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
      return { t: 'unary', op: token.text, a: this.unary() };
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
              args.push(this.expression(0));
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
        const inner = this.expression(0);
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

/** The cells and ranges a formula reads, to order the recalculation. */
export function formulaReferences(node: CyrFormulaNode | CyrFormulaError): (Extract<CyrFormulaNode, { t: 'ref' | 'range' }>)[] {
  const refs: (Extract<CyrFormulaNode, { t: 'ref' | 'range' }>)[] = [];
  const walk = (item: CyrFormulaNode): void => {
    switch (item.t) {
      case 'ref':
      case 'range':
        refs.push(item);
        break;
      case 'unary':
      case 'percent':
        walk(item.a);
        break;
      case 'binary':
        walk(item.a);
        walk(item.b);
        break;
      case 'call':
        item.args.forEach(walk);
        break;
    }
  };
  if (!(node instanceof CyrFormulaError)) {
    walk(node);
  }
  return refs;
}

/** Whether the formula returns a date, so its cell shows one when it has no format of its own. */
export function formulaReturnsDate(node: CyrFormulaNode | CyrFormulaError): boolean {
  return !(node instanceof CyrFormulaError) && node.t === 'call' && ['TODAY', 'NOW', 'DATE', 'EOMONTH', 'EDATE', 'WORKDAY'].includes(node.name);
}

// ---------------------------------------------------------------- evaluation

const DAY_MS = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);

/** A date as the serial number spreadsheets store: days since 1899-12-30, with the time as a fraction. */
export function dateToSerial(date: Date): number {
  return (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()) - EPOCH) / DAY_MS;
}

export function serialToDate(serial: number): Date {
  const utc = new Date(EPOCH + Math.round(serial * DAY_MS));
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds());
}

const err = (code: CyrFormulaErrorCode) => new CyrFormulaError(code);
const isErr = (value: unknown): value is CyrFormulaError => value instanceof CyrFormulaError;

/** The most cells a range can hold in a formula; a bigger one gives #NUM! instead of freezing the page. */
const MAX_RANGE_CELLS = 5_000_000;

function toNumber(value: CyrScalar): number | CyrFormulaError {
  if (isErr(value)) return value;
  if (value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  const n = Number(value.replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : err('#VALUE!');
}

function toText(value: CyrScalar): string | CyrFormulaError {
  if (isErr(value)) return value;
  if (value === null) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return String(Math.round(value * 1e10) / 1e10);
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
  if (value instanceof CyrRangeValue) {
    return value.values[0]?.[0] ?? null;
  }
  return value;
}

function cells(value: Value): CyrScalar[] {
  return value instanceof CyrRangeValue ? value.values.flat() : [value];
}

/** The numbers of the arguments: from ranges only real numbers count; direct arguments are converted. */
function numbers(args: Value[]): number[] | CyrFormulaError {
  const out: number[] = [];
  for (const arg of args) {
    if (arg instanceof CyrRangeValue) {
      for (const item of arg.values.flat()) {
        if (isErr(item)) return item;
        if (typeof item === 'number') out.push(item);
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

function compare(a: CyrScalar, b: CyrScalar): number {
  const rank = (v: CyrScalar) => (typeof v === 'number' || v === null ? 0 : typeof v === 'string' ? 1 : 2);
  const av = a === null ? (typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0) : a;
  const bv = b === null ? (typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0) : b;
  if (rank(av) !== rank(bv)) return rank(av) - rank(bv);
  // Upper and lower case are the same text; a letter with an accent is another letter.
  if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv, undefined, { sensitivity: 'accent' });
  return Number(av) - Number(bv);
}

/** A criterion of SUMIF and COUNTIF: ">5", "<>done", "a*", 10. */
function criterion(raw: CyrScalar): (value: CyrScalar) => boolean {
  if (typeof raw !== 'string') {
    return (value) => value !== null && !isErr(value) && compare(value, raw) === 0;
  }
  const match = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(raw)!;
  const op = match[1] ?? '=';
  const operand = match[2];
  const asNumber = operand.trim() !== '' && Number.isFinite(Number(operand)) ? Number(operand) : null;
  const pattern = asNumber === null && /[*?]/.test(operand)
    ? new RegExp('^' + operand.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i')
    : null;
  return (value) => {
    if (isErr(value)) return false;
    if (pattern) {
      const text = value === null ? '' : String(value);
      return op === '<>' ? !pattern.test(text) : pattern.test(text);
    }
    const target: CyrScalar = asNumber ?? operand;
    if (asNumber !== null && typeof value !== 'number') return op === '<>';
    const c = compare(value ?? (asNumber !== null ? null : ''), target);
    switch (op) {
      case '<': return c < 0;
      case '>': return c > 0;
      case '<=': return c <= 0;
      case '>=': return c >= 0;
      case '<>': return c !== 0;
      default: return c === 0;
    }
  };
}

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

function lookupColumn(range: Value): CyrScalar[] {
  return range instanceof CyrRangeValue ? (range.values.length === 1 ? range.values[0] : range.values.map((row) => row[0])) : [range];
}

function ifs(args: Value[], each: (matching: number[]) => Value, valueRangeFirst: boolean): Value {
  const start = valueRangeFirst ? 1 : 0;
  const base = args[start];
  if (!(base instanceof CyrRangeValue)) return err('#VALUE!');
  const size = base.values.flat().length;
  const ok = new Array<boolean>(size).fill(true);
  for (let i = start; i + 1 < args.length; i += 2) {
    const range = cells(args[i]);
    const test = criterion(scalar(args[i + 1]));
    if (range.length !== size) return err('#VALUE!');
    range.forEach((value, index) => (ok[index] = ok[index] && test(value)));
  }
  return each(ok.flatMap((pass, index) => (pass ? [index] : [])));
}

const FUNCTIONS: Record<string, Fn> = {
  SUM: aggregate((v) => v.reduce((a, b) => a + b, 0)),
  AVERAGE: aggregate((v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : err('#DIV/0!'))),
  MIN: aggregate((v) => v.reduce((a, b) => (b < a ? b : a), v[0] ?? 0)),
  MAX: aggregate((v) => v.reduce((a, b) => (b > a ? b : a), v[0] ?? 0)),
  MEDIAN: aggregate((v) => {
    if (!v.length) return err('#NUM!');
    const s = [...v].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }),
  COUNT: (args) => args.flatMap(cells).filter((v) => typeof v === 'number').length,
  COUNTA: (args) => args.flatMap(cells).filter((v) => v !== null && v !== '').length,
  COUNTBLANK: (args) => args.flatMap(cells).filter((v) => v === null || v === '').length,
  SUMPRODUCT: (args) => {
    const lists = args.map(cells);
    const size = lists[0]?.length ?? 0;
    if (lists.some((list) => list.length !== size)) return err('#VALUE!');
    let total = 0;
    for (let i = 0; i < size; i++) {
      let product = 1;
      for (const list of lists) product *= typeof list[i] === 'number' ? (list[i] as number) : 0;
      total += product;
    }
    return total;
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
  SUMIF: ([range, crit, sumRange]) => {
    const test = criterion(scalar(crit));
    const values = cells(range);
    const sums = sumRange ? cells(sumRange) : values;
    return values.reduce<number>((total, value, i) => total + (test(value) && typeof sums[i] === 'number' ? (sums[i] as number) : 0), 0);
  },
  COUNTIF: ([range, crit]) => cells(range).filter(criterion(scalar(crit))).length,
  AVERAGEIF: ([range, crit, avgRange]) => {
    const test = criterion(scalar(crit));
    const values = cells(range);
    const source = avgRange ? cells(avgRange) : values;
    const picked = values.flatMap((value, i) => (test(value) && typeof source[i] === 'number' ? [source[i] as number] : []));
    return picked.length ? picked.reduce((a, b) => a + b, 0) / picked.length : err('#DIV/0!');
  },
  SUMIFS: (args) => {
    const sum = cells(args[0]);
    return ifs(args, (indexes) => indexes.reduce<number>((t, i) => t + (typeof sum[i] === 'number' ? (sum[i] as number) : 0), 0), true);
  },
  COUNTIFS: (args) => ifs(args, (indexes) => indexes.length, false),
  VLOOKUP: ([value, table, column, approximate]) => {
    if (!(table instanceof CyrRangeValue)) return err('#VALUE!');
    const index = toNumber(scalar(column));
    if (isErr(index)) return index;
    if (index < 1 || index > (table.values[0]?.length ?? 0)) return err('#REF!');
    const exact = approximate !== undefined && toBool(scalar(approximate)) === false;
    const key = scalar(value);
    let found = -1;
    for (let r = 0; r < table.values.length; r++) {
      const c = compare(table.values[r][0], key);
      if (c === 0) { found = r; break; }
      if (!exact && c < 0) found = r;
      if (!exact && c > 0) break;
    }
    return found < 0 ? err('#N/A') : table.values[found][index - 1];
  },
  XLOOKUP: ([value, lookupRange, returnRange, notFound]) => {
    const keys = lookupColumn(lookupRange);
    const results = returnRange instanceof CyrRangeValue && returnRange.values.length === 1 ? returnRange.values[0] : lookupColumn(returnRange);
    const key = scalar(value);
    const i = keys.findIndex((item) => compare(item, key) === 0);
    return i < 0 ? (notFound === undefined ? err('#N/A') : scalar(notFound)) : (results[i] ?? err('#N/A'));
  },
  INDEX: ([range, row, column]) => {
    if (!(range instanceof CyrRangeValue)) return scalar(range);
    const r = toNumber(scalar(row));
    const c = column === undefined ? 1 : toNumber(scalar(column));
    if (isErr(r)) return r;
    if (isErr(c)) return c;
    const rowIndex = range.values.length === 1 && column === undefined ? 1 : r;
    const colIndex = range.values.length === 1 && column === undefined ? r : c;
    return range.values[rowIndex - 1]?.[colIndex - 1] ?? err('#REF!');
  },
  MATCH: ([value, range, type]) => {
    const list = lookupColumn(range);
    const mode = type === undefined ? 1 : toNumber(scalar(type));
    if (isErr(mode)) return mode;
    const key = scalar(value);
    if (mode === 0) {
      const i = list.findIndex((item) => compare(item, key) === 0);
      return i < 0 ? err('#N/A') : i + 1;
    }
    let found = -1;
    for (let i = 0; i < list.length; i++) {
      const c = compare(list[i], key);
      if (mode > 0 ? c <= 0 : c >= 0) found = i;
      else break;
    }
    return found < 0 ? err('#N/A') : found + 1;
  },
  CONCAT: (args) => text(args.flatMap(cells), (parts) => parts.join('')),
  CONCATENATE: (args) => text(args.flatMap(cells), (parts) => parts.join('')),
  TEXTJOIN: ([delimiter, ignoreEmpty, ...rest]) => {
    const sep = toText(scalar(delimiter));
    if (isErr(sep)) return sep;
    const skip = toBool(scalar(ignoreEmpty));
    return text(rest.flatMap(cells), (parts) => parts.filter((part) => !(skip === true && part === '')).join(sep));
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
  SUBSTITUTE: ([v, from, to]) => {
    const s = toText(scalar(v));
    const a = toText(scalar(from));
    const b = toText(scalar(to));
    if (isErr(s)) return s;
    if (isErr(a)) return a;
    if (isErr(b)) return b;
    return a === '' ? s : s.split(a).join(b);
  },
  VALUE: ([v]) => toNumber(scalar(v)),
  TODAY: (_, ctx) => Math.floor(dateToSerial(ctx.now())),
  NOW: (_, ctx) => dateToSerial(ctx.now()),
  DATE: ([y, m, d]) => {
    const parts = [y, m, d].map((item) => toNumber(scalar(item)));
    const bad = parts.find(isErr);
    if (bad) return bad;
    const [year, month, day] = parts as number[];
    return dateToSerial(new Date(year, month - 1, day));
  },
  YEAR: ([v]) => num1(v, (n) => serialToDate(n).getFullYear()),
  MONTH: ([v]) => num1(v, (n) => serialToDate(n).getMonth() + 1),
  DAY: ([v]) => num1(v, (n) => serialToDate(n).getDate()),
  WEEKDAY: ([v]) => num1(v, (n) => serialToDate(n).getDay() + 1),
  EOMONTH: ([v, months]) => num2(v, months ?? 0, (n, k) => {
    const date = serialToDate(n);
    return Math.floor(dateToSerial(new Date(date.getFullYear(), date.getMonth() + k + 1, 0)));
  }),
  EDATE: ([v, months]) => num2(v, months ?? 0, (n, k) => {
    const date = serialToDate(n);
    // The 31st of a month gives the last day of a shorter one, not a day of the month after it.
    const month = new Date(date.getFullYear(), date.getMonth() + Math.trunc(k), 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    month.setDate(Math.min(date.getDate(), lastDay));
    return Math.floor(dateToSerial(month));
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

function text(values: CyrScalar[], fn: (parts: string[]) => string): CyrScalar {
  const parts: string[] = [];
  for (const value of values) {
    const s = toText(value);
    if (isErr(s)) return s;
    parts.push(s);
  }
  return fn(parts);
}

function logic(args: Value[], fn: (values: boolean[]) => boolean): CyrScalar {
  const values: boolean[] = [];
  for (const value of args.flatMap(cells)) {
    if (value === null || (typeof value === 'string' && value === '')) continue;
    const b = toBool(value);
    if (isErr(b)) return b;
    values.push(b);
  }
  return fn(values);
}

/** Evaluates a parsed formula. Reads cells through the context; never throws. */
export function evaluateFormula(node: CyrFormulaNode | CyrFormulaError, ctx: CyrFormulaContext): CyrScalar {
  if (isErr(node)) return node;
  let result: CyrScalar;
  try {
    result = scalar(evaluate(node, ctx));
  } catch {
    // Nothing a formula holds may stop the recalculation of the others.
    return err('#VALUE!');
  }
  return typeof result === 'number' && !Number.isFinite(result) ? err('#NUM!') : result;
}

function evaluate(node: CyrFormulaNode, ctx: CyrFormulaContext): Value {
  switch (node.t) {
    case 'num':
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
    case 'range': {
      if (node.sheet !== undefined && !ctx.hasSheet(node.sheet)) return err('#REF!');
      if ((node.bottom - node.top + 1) * (node.right - node.left + 1) > MAX_RANGE_CELLS) return err('#NUM!');
      const rows: CyrScalar[][] = [];
      for (let r = node.top; r <= node.bottom; r++) {
        const row: CyrScalar[] = [];
        for (let c = node.left; c <= node.right; c++) row.push(ctx.cell(node.sheet, r, c));
        rows.push(row);
      }
      return new CyrRangeValue(rows);
    }
    case 'unary': {
      const n = toNumber(scalar(evaluate(node.a, ctx)));
      return isErr(n) ? n : node.op === '-' ? -n : n;
    }
    case 'percent': {
      const n = toNumber(scalar(evaluate(node.a, ctx)));
      return isErr(n) ? n : n / 100;
    }
    case 'binary':
      return binary(node.op, scalar(evaluate(node.a, ctx)), scalar(evaluate(node.b, ctx)));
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
      const fn = FUNCTIONS[node.name];
      if (!fn) return err('#NAME?');
      const args = node.args.map((arg) => evaluate(arg, ctx));
      try {
        return fn(args, ctx);
      } catch {
        return err('#VALUE!');
      }
    }
  }
}

function binary(op: string, a: CyrScalar, b: CyrScalar): CyrScalar {
  if (isErr(a)) return a;
  if (isErr(b)) return b;
  if (op === '&') {
    return (toText(a) as string) + (toText(b) as string);
  }
  if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
    const c = compare(a, b);
    switch (op) {
      case '=': return c === 0;
      case '<>': return c !== 0;
      case '<': return c < 0;
      case '>': return c > 0;
      case '<=': return c <= 0;
      default: return c >= 0;
    }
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

/** Rebuilds a formula after changing its references; `fn` returns the new text of each, or null for #REF!. */
function rewrite(formula: string, fn: (token: Token, pair: { start: Token; end: Token } | null) => [string | null, string | null] | string | null): string {
  if (!formula.startsWith('=')) return formula;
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
      out.push(token.text);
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
  return rewrite(formula, (token, pair) => {
    const move = (t: Token): string | null => {
      const row = t.row! + (t.absRow ? 0 : rows);
      const col = t.col! + (t.absCol ? 0 : cols);
      return row < 0 || col < 0 ? null : refText(t, row, col);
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
  const affects = (t: Token) => (t.sheet ?? formulaSheet) === changedSheet;
  const pos = (t: Token) => (axis === 'row' ? t.row! : t.col!);
  const place = (t: Token, p: number) => (axis === 'row' ? refText(t, p, t.col!) : refText(t, t.row!, p));
  return rewrite(formula, (token, pair) => {
    if (!affects(token)) return pair ? [pair.start.text, pair.end.text.replace(/^.*!/, '')] : token.text;
    if (!pair) {
      const p = pos(token);
      if (count > 0) return place(token, p >= index ? p + count : p);
      const removed = -count;
      if (p >= index && p < index + removed) return null;
      return place(token, p >= index + removed ? p - removed : p);
    }
    let a = pos(pair.start);
    let b = pos(pair.end);
    if (count > 0) {
      if (a >= index) a += count;
      if (b >= index) b += count;
    } else {
      const removed = -count;
      const end = index + removed - 1;
      if (a >= index && b <= end) return [null, null];
      if (a > end) a -= removed;
      else if (a >= index) a = index;
      if (b > end) b -= removed;
      else if (b >= index) b = index - 1;
    }
    const endToken = { ...pair.end, sheetText: undefined };
    return [place(pair.start, a), place(endToken, b)];
  });
}

/** Updates the references of a formula to a sheet that changed its name. */
export function renameSheetInFormula(formula: string, from: string, to: string): string {
  const quoted = /^[A-Za-z_][A-Za-z0-9_.]*$/.test(to) ? to : `'${to.replace(/'/g, "''")}'`;
  return rewrite(formula, (token, pair) => {
    const rename = (t: Token) => (t.sheet === from ? refText({ ...t, sheetText: quoted }, t.row!, t.col!) : t.text);
    return pair ? [rename(pair.start), pair.end.text] : rename(token);
  });
}

/** Whether a formula reads a sheet, by name. */
export function formulaMentionsSheet(formula: string, sheet: string): boolean {
  const node = parseFormula(formula);
  return formulaReferences(node).some((ref) => ref.sheet === sheet);
}

/** References written in a formula, even an unfinished one, for outlining them while it is typed. */
export function formulaRefsLoose(formula: string): { sheet?: string; top: number; left: number; bottom: number; right: number }[] {
  if (!formula.startsWith('=')) return [];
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

/** Adds the closing parentheses a formula is missing, as other spreadsheets do when it is saved. */
export function closeParentheses(formula: string): string {
  if (!formula.startsWith('=')) return formula;
  let depth = 0;
  let quoted = false;
  for (const char of formula) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === '(') depth++;
    else if (!quoted && char === ')') depth = Math.max(0, depth - 1);
  }
  return quoted ? formula : formula + ')'.repeat(depth);
}
