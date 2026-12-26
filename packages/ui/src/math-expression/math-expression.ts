/**
 * Parser of math expressions, written here with no dependencies and no `eval`: the text becomes a
 * tree of small functions that is fast to evaluate thousands of times, for plots and surfaces.
 *
 * Supports numbers (`2`, `1.5`, `.5`, `3e-2`), the operators `+ - * / % ^` and `!` (factorial),
 * `|x|` for the absolute value, implicit products (`2x`, `3(x + 1)`, `(x - 1)(x + 1)`, `2pi`),
 * constants (`pi`, `π`, `e`, `tau`, `τ`, `phi`, `φ`) and the functions of `CYR_MATH_FUNCTIONS`.
 * `^` binds right to left and above the unary minus: `-2^2` is -4 and `2^3^2` is 512.
 */

export type CyrMathErrorCode = 'empty' | 'unexpected' | 'end' | 'unknown' | 'arguments' | 'notFunction';

/** Error of a malformed expression, with where it happened (an index into the text). */
export class CyrMathError extends Error {
  constructor(
    readonly code: CyrMathErrorCode,
    /** The token or name at fault, if any. */
    readonly token: string,
    /** Index of the token in the text. */
    readonly position: number,
  ) {
    super(`${code}${token ? ` "${token}"` : ''} at ${position}`);
    this.name = 'CyrMathError';
  }
}

/** An expression ready to evaluate. */
export interface CyrMathExpression {
  readonly source: string;
  /** Free names of the expression (variables and parameters), in order of appearance. */
  readonly names: readonly string[];
  /** Value for the given names; missing names count as NaN. */
  evaluate(scope?: Readonly<Record<string, number>>): number;
}

interface MathFunction {
  readonly min: number;
  /** Most arguments; Infinity for variadic functions. */
  readonly max: number;
  readonly fn: (...args: number[]) => number;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    return NaN;
  }
  if (n > 170) {
    return Infinity;
  }
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

const one = (fn: (x: number) => number): MathFunction => ({ min: 1, max: 1, fn });

/** Functions an expression can call. */
export const CYR_MATH_FUNCTIONS: Readonly<Record<string, MathFunction>> = {
  sin: one(Math.sin),
  cos: one(Math.cos),
  tan: one(Math.tan),
  sec: one((x) => 1 / Math.cos(x)),
  csc: one((x) => 1 / Math.sin(x)),
  cot: one((x) => 1 / Math.tan(x)),
  asin: one(Math.asin),
  acos: one(Math.acos),
  atan: one(Math.atan),
  sinh: one(Math.sinh),
  cosh: one(Math.cosh),
  tanh: one(Math.tanh),
  asinh: one(Math.asinh),
  acosh: one(Math.acosh),
  atanh: one(Math.atanh),
  sqrt: one(Math.sqrt),
  cbrt: one(Math.cbrt),
  abs: one(Math.abs),
  exp: one(Math.exp),
  ln: one(Math.log),
  log2: one(Math.log2),
  log10: one(Math.log10),
  floor: one(Math.floor),
  ceil: one(Math.ceil),
  round: one(Math.round),
  trunc: one(Math.trunc),
  sign: one(Math.sign),
  // log(x) is base 10; log(x, b) is base b.
  log: { min: 1, max: 2, fn: (x, base) => (base === undefined ? Math.log10(x) : Math.log(x) / Math.log(base)) },
  pow: { min: 2, max: 2, fn: Math.pow },
  atan2: { min: 2, max: 2, fn: Math.atan2 },
  // The remainder that keeps the sign of the divisor, as in math: mod(-1, 3) is 2.
  mod: { min: 2, max: 2, fn: (a, b) => ((a % b) + b) % b },
  min: { min: 1, max: Infinity, fn: Math.min },
  max: { min: 1, max: Infinity, fn: Math.max },
  hypot: { min: 1, max: Infinity, fn: Math.hypot },
};

/** Constants an expression can use by name. */
export const CYR_MATH_CONSTANTS: Readonly<Record<string, number>> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  τ: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
  φ: (1 + Math.sqrt(5)) / 2,
};

type TokenKind = 'number' | 'name' | 'op' | '(' | ')' | ',' | '|' | 'end';

interface Token {
  readonly kind: TokenKind;
  readonly text: string;
  readonly position: number;
  readonly value?: number;
}

/** Spellings of the operators that people paste from other places. */
const ALIASES: Record<string, string> = { '×': '*', '·': '*', '⋅': '*', '÷': '/', '−': '-', '–': '-', '**': '^' };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const char = source[i];
    if (/\s/.test(char)) {
      i++;
      continue;
    }
    const number = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(i));
    if (number) {
      tokens.push({ kind: 'number', text: number[0], position: i, value: Number(number[0]) });
      i += number[0].length;
      continue;
    }
    const name = /^[A-Za-z_Ͱ-Ͽ][A-Za-z0-9_Ͱ-Ͽ]*/.exec(source.slice(i));
    if (name) {
      tokens.push({ kind: 'name', text: name[0], position: i });
      i += name[0].length;
      continue;
    }
    const pair = source.slice(i, i + 2);
    if (pair === '**') {
      tokens.push({ kind: 'op', text: '^', position: i });
      i += 2;
      continue;
    }
    const op = ALIASES[char] ?? char;
    if ('+-*/%^!'.includes(op)) {
      tokens.push({ kind: 'op', text: op, position: i });
    } else if (op === '(' || op === ')' || op === ',' || op === '|') {
      tokens.push({ kind: op, text: op, position: i });
    } else {
      throw new CyrMathError('unexpected', char, i);
    }
    i++;
  }
  tokens.push({ kind: 'end', text: '', position: source.length });
  return tokens;
}

type Node = (scope: Readonly<Record<string, number>>) => number;

/** The most levels an expression can nest (parentheses, signs, powers, factorials): far more than anyone writes by hand. */
const MAX_DEPTH = 200;

function operation(op: string, a: Node, b: Node): Node {
  switch (op) {
    case '+':
      return (s) => a(s) + b(s);
    case '-':
      return (s) => a(s) - b(s);
    case '*':
      return (s) => a(s) * b(s);
    case '/':
      return (s) => a(s) / b(s);
    default:
      return (s) => a(s) % b(s);
  }
}

/**
 * Computes a run of operations from left to right. A short one is a function inside another, the fastest; a long
 * one is a loop, because functions inside functions would run out of stack.
 */
function chain(first: Node, rest: readonly { op: string; node: Node }[]): Node {
  if (rest.length <= 8) {
    return rest.reduce((a, { op, node }) => operation(op, a, node), first);
  }
  return (s) => {
    let value = first(s);
    for (const { op, node } of rest) {
      const next = node(s);
      value = op === '+' ? value + next : op === '-' ? value - next : op === '*' ? value * next : op === '/' ? value / next : value % next;
    }
    return value;
  };
}

class Parser {
  private index = 0;
  private depth = 0;
  readonly names: string[] = [];

  constructor(
    private readonly tokens: Token[],
    /** Names the caller declares: a product of these may be written without `*` (`xy`). */
    private readonly known: ReadonlySet<string>,
  ) {}

  /** The token being read; a method, so a check before reading the next one does not stick. */
  private current(): Token {
    return this.tokens[this.index];
  }

  private next(): Token {
    return this.tokens[this.index++];
  }

  private fail(token = this.current()): never {
    throw token.kind === 'end' ? new CyrMathError('end', '', token.position) : new CyrMathError('unexpected', token.text, token.position);
  }

  private expect(kind: TokenKind): Token {
    if (this.current().kind !== kind) {
      this.fail();
    }
    return this.next();
  }

  parse(): Node {
    if (this.current().kind === 'end') {
      throw new CyrMathError('empty', '', 0);
    }
    const node = this.additive();
    if (this.current().kind !== 'end') {
      this.fail();
    }
    return node;
  }

  private additive(): Node {
    const first = this.multiplicative();
    const rest: { op: string; node: Node }[] = [];
    while (this.current().kind === 'op' && (this.current().text === '+' || this.current().text === '-')) {
      const op = this.next().text;
      rest.push({ op, node: this.multiplicative() });
    }
    return chain(first, rest);
  }

  /** True when the next token can start a factor written right after another: `2x`, `x(1 + x)`. */
  private startsFactor(): boolean {
    const kind = this.current().kind;
    return kind === 'number' || kind === 'name' || kind === '(';
  }

  private multiplicative(): Node {
    const first = this.unary();
    const rest: { op: string; node: Node }[] = [];
    for (;;) {
      const token = this.current();
      let op: string;
      if (token.kind === 'op' && (token.text === '*' || token.text === '/' || token.text === '%')) {
        op = this.next().text;
      } else if (this.startsFactor()) {
        op = '*';
      } else {
        return chain(first, rest);
      }
      rest.push({ op, node: this.unary() });
    }
  }

  /** Every way of nesting an expression goes through here, so this is where its levels are counted. */
  private unary(): Node {
    if (++this.depth > MAX_DEPTH) {
      this.fail();
    }
    const node = this.signed();
    this.depth--;
    return node;
  }

  private signed(): Node {
    if (this.current().kind === 'op' && (this.current().text === '-' || this.current().text === '+')) {
      const op = this.next().text;
      const operand = this.unary();
      return op === '-' ? (s) => -operand(s) : operand;
    }
    return this.power();
  }

  private power(): Node {
    const base = this.postfix();
    if (this.current().kind === 'op' && this.current().text === '^') {
      this.next();
      // Right to left, and the exponent may carry its own sign: 2^-1.
      const exponent = this.unary();
      return (s) => Math.pow(base(s), exponent(s));
    }
    return base;
  }

  private postfix(): Node {
    let node = this.primary();
    for (let count = 1; this.current().kind === 'op' && this.current().text === '!'; count++) {
      if (count > MAX_DEPTH) {
        this.fail();
      }
      this.next();
      const inner = node;
      node = (s) => factorial(inner(s));
    }
    return node;
  }

  private primary(): Node {
    const token = this.current();
    switch (token.kind) {
      case 'number': {
        this.next();
        const value = token.value!;
        return () => value;
      }
      case '(': {
        this.next();
        const inner = this.additive();
        this.expect(')');
        return inner;
      }
      case '|': {
        this.next();
        const inner = this.additive();
        this.expect('|');
        return (s) => Math.abs(inner(s));
      }
      case 'name':
        return this.name();
      default:
        return this.fail();
    }
  }

  private name(): Node {
    const token = this.next();
    const name = token.text;
    // Own names only: "constructor" or "toString" are in every object, and are not functions of the language.
    const fn = Object.hasOwn(CYR_MATH_FUNCTIONS, name) ? CYR_MATH_FUNCTIONS[name] : undefined;
    if (fn) {
      if (this.current().kind !== '(') {
        throw new CyrMathError('arguments', name, token.position);
      }
      this.next();
      const args: Node[] = [];
      if (this.current().kind !== ')') {
        args.push(this.additive());
        while (this.current().kind === ',') {
          this.next();
          args.push(this.additive());
        }
      }
      this.expect(')');
      if (args.length < fn.min || args.length > fn.max) {
        throw new CyrMathError('arguments', name, token.position);
      }
      const call = fn.fn;
      if (args.length === 1) {
        const [a] = args;
        return (s) => call(a(s));
      }
      return (s) => call(...args.map((arg) => arg(s)));
    }
    if (this.current().kind === '(' && !this.known.has(name) && !Object.hasOwn(CYR_MATH_CONSTANTS, name)) {
      throw new CyrMathError('notFunction', name, token.position);
    }
    return this.reference(name, token.position);
  }

  /** A constant or a free name; an unknown run of known letters is their product: `xy` is `x * y`. */
  private reference(name: string, position: number): Node {
    if (Object.hasOwn(CYR_MATH_CONSTANTS, name)) {
      const value = CYR_MATH_CONSTANTS[name];
      return () => value;
    }
    if (this.known.size > 0 && !this.known.has(name)) {
      const letters = [...name];
      if (letters.length > 1 && letters.every((letter) => this.known.has(letter) || Object.hasOwn(CYR_MATH_CONSTANTS, letter))) {
        const factors = letters.map((letter) => this.reference(letter, position));
        return (s) => factors.reduce((product, factor) => product * factor(s), 1);
      }
      throw new CyrMathError('unknown', name, position);
    }
    if (!this.names.includes(name)) {
      this.names.push(name);
    }
    return (s) => {
      const value = Object.hasOwn(s, name) ? s[name] : undefined;
      return typeof value === 'number' ? value : NaN;
    };
  }
}

/**
 * Parses an expression. With `names`, only those names (and the constants) are allowed, and a
 * run of them may be written without `*`; without it, any name is a free variable.
 * Throws a `CyrMathError` when the text is not a valid expression.
 */
export function cyrParseMath(source: string, names?: readonly string[]): CyrMathExpression {
  const parser = new Parser(tokenize(source), new Set(names ?? []));
  const node = parser.parse();
  return {
    source,
    names: parser.names,
    evaluate: (scope = {}) => node(scope),
  };
}

/** Like `cyrParseMath`, but returns the error instead of throwing it. */
export function cyrTryParseMath(source: string, names?: readonly string[]): { expression: CyrMathExpression; error: null } | { expression: null; error: CyrMathError } {
  try {
    return { expression: cyrParseMath(source, names), error: null };
  } catch (error) {
    if (error instanceof CyrMathError) {
      return { expression: null, error };
    }
    throw error;
  }
}
