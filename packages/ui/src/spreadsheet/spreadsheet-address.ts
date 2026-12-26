/** A cell position, zero-based. */
export interface CyrCellPos {
  row: number;
  col: number;
}

/** The most rows and columns a sheet can have, as other spreadsheets. */
export const MAX_ROWS = 1_048_576;
export const MAX_COLS = 16_384;

/** A rectangle of cells, zero-based and inclusive. */
export interface CyrCellRange {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

/** 0 → A, 25 → Z, 26 → AA. */
export function columnName(col: number): string {
  let name = '';
  let n = col + 1;
  while (n > 0) {
    const rest = (n - 1) % 26;
    name = String.fromCharCode(65 + rest) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

/** A → 0, AA → 26. Returns -1 for anything else. */
export function columnIndex(name: string): number {
  if (!/^[A-Za-z]{1,3}$/.test(name)) {
    return -1;
  }
  let n = 0;
  for (const char of name.toUpperCase()) {
    n = n * 26 + (char.charCodeAt(0) - 64);
  }
  return n - 1;
}

export function cellAddress(row: number, col: number): string {
  return `${columnName(col)}${row + 1}`;
}

/** `B4` → { row: 3, col: 1 }. Dollar signs are ignored. */
export function parseAddress(address: string): CyrCellPos | null {
  const match = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/.exec(address.trim());
  if (!match) {
    return null;
  }
  const row = Number(match[2]) - 1;
  const col = columnIndex(match[1]);
  // An address past the last row or column is not a cell: its key would be the one of another cell.
  return row < 0 || col < 0 || row >= MAX_ROWS || col >= MAX_COLS ? null : { row, col };
}

/** `A1:C10`, `C10:A1` or `B4`, always returned with top-left first. */
export function parseRange(ref: string): CyrCellRange | null {
  const [first, second] = ref.split(':');
  const start = parseAddress(first);
  const end = second === undefined ? start : parseAddress(second);
  if (!start || !end) {
    return null;
  }
  return normalizeRange({ top: start.row, left: start.col, bottom: end.row, right: end.col });
}

export function rangeRef(range: CyrCellRange): string {
  const start = cellAddress(range.top, range.left);
  return range.top === range.bottom && range.left === range.right ? start : `${start}:${cellAddress(range.bottom, range.right)}`;
}

export function normalizeRange(range: CyrCellRange): CyrCellRange {
  return {
    top: Math.min(range.top, range.bottom),
    bottom: Math.max(range.top, range.bottom),
    left: Math.min(range.left, range.right),
    right: Math.max(range.left, range.right),
  };
}

export function rangeContains(range: CyrCellRange, row: number, col: number): boolean {
  return row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;
}

export function rangesIntersect(a: CyrCellRange, b: CyrCellRange): boolean {
  return a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom;
}

export function rangeSize(range: CyrCellRange): { rows: number; cols: number } {
  return { rows: range.bottom - range.top + 1, cols: range.right - range.left + 1 };
}

/**
 * A stretch of rows or columns after `count` of them are inserted at `index` (deleted, when negative):
 * it moves, grows or shrinks with its cells. Null when nothing of it is left.
 */
export function shiftSpan(start: number, end: number, index: number, count: number, limit: number): [number, number] | null {
  if (count > 0) {
    const first = start >= index ? start + count : start;
    return first >= limit ? null : [first, Math.min(limit - 1, end >= index ? end + count : end)];
  }
  const last = index - count - 1;
  if (start >= index && end <= last) return null;
  return [start > last ? start + count : Math.min(start, index), end > last ? end + count : Math.min(end, index - 1)];
}

/** Internal key of a cell, faster than its address. */
export function cellKey(row: number, col: number): number {
  return row * MAX_COLS + col;
}

export function keyPos(key: number): CyrCellPos {
  return { row: Math.floor(key / MAX_COLS), col: key % MAX_COLS };
}
