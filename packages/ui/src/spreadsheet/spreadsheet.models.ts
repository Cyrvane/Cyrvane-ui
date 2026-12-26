/** A value stored in a cell, or computed by its formula. Dates are serial numbers (days since 1899-12-30). */
export type CyrSpreadsheetValue = string | number | boolean | null;

/** How a number is shown. The stored value does not change. */
export type CyrSpreadsheetNumberFormat = 'general' | 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'text';

export type CyrSpreadsheetAlign = 'left' | 'center' | 'right';

export interface CyrSpreadsheetCellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  align?: CyrSpreadsheetAlign;
  /** Any CSS color. */
  color?: string;
  /** Any CSS color. */
  background?: string;
  format?: CyrSpreadsheetNumberFormat;
  /** Decimals for the number, currency and percent formats. */
  decimals?: number;
  /** Wraps long text inside the cell instead of letting it overflow. */
  wrap?: boolean;
  /** Draws the borders of the cell. */
  borders?: { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean };
}

/** What a cell accepts. Entries that do not pass are rejected with a message. */
export type CyrSpreadsheetValidation =
  | { type: 'list'; options: readonly string[]; message?: string }
  | { type: 'number'; min?: number; max?: number; integer?: boolean; message?: string }
  | { type: 'date'; min?: string; max?: string; message?: string };

export interface CyrSpreadsheetCell {
  /** The value. For a formula, the last computed value (filled in by the component). */
  value?: CyrSpreadsheetValue;
  /** A formula, starting with `=`, such as `=SUM(A1:A10)`. */
  formula?: string;
  /**
   * Set on a formula of an .xlsx file that this component cannot calculate, such as one with a function it does not
   * have. The cell shows the `value` of the file until a cell the formula reads changes; then it shows an error. The
   * formula goes back to an .xlsx file as it came. `array` is the rows and columns an array formula fills, and `reads`
   * the cells behind the names and tables of the file that it uses, such as `Rates!$B$2`.
   */
  imported?: { array?: readonly [rows: number, columns: number]; reads?: readonly string[] };
  style?: CyrSpreadsheetCellStyle;
  readonly?: boolean;
  validation?: CyrSpreadsheetValidation;
}

/** A rectangle of cells, in A1 notation: `A1:C10`, or `B4` for a single cell. */
export type CyrSpreadsheetRangeRef = string;

export type CyrSpreadsheetConditionalRule =
  | { type: 'greater' | 'less' | 'equal' | 'notEqual'; value: number | string; style: CyrSpreadsheetCellStyle }
  | { type: 'between'; min: number; max: number; style: CyrSpreadsheetCellStyle }
  /** A background from `minColor` at the lowest value to `maxColor` at the highest. */
  | { type: 'colorScale'; minColor: string; maxColor: string };

export interface CyrSpreadsheetConditionalFormat {
  range: CyrSpreadsheetRangeRef;
  rule: CyrSpreadsheetConditionalRule;
}

export interface CyrSpreadsheetSheet {
  /** Stable id; the name can change. */
  id: string;
  name: string;
  /** Cells by address, such as `A1`. Empty cells are left out. */
  cells: Readonly<Record<string, CyrSpreadsheetCell>>;
  rowCount?: number;
  columnCount?: number;
  /** Widths in pixels by column letter, such as `{ A: 160 }`. */
  columnWidths?: Readonly<Record<string, number>>;
  /** Heights in pixels by row number, such as `{ 1: 40 }`. */
  rowHeights?: Readonly<Record<number, number>>;
  /** Rows kept in view at the top while scrolling. */
  frozenRows?: number;
  /** Columns kept in view at the left while scrolling. */
  frozenColumns?: number;
  /** Merged ranges, such as `A1:C1`. */
  merges?: readonly CyrSpreadsheetRangeRef[];
  conditionalFormats?: readonly CyrSpreadsheetConditionalFormat[];
  /** The range whose first row holds the headers of a filter, such as `A1:F200`. */
  filterRange?: CyrSpreadsheetRangeRef;
  /**
   * Values shown in each filtered column, by column letter; other rows are hidden. Each value is written without
   * its format, so it is the same in every language: `1234.5`, `46381` for a date, `TRUE`, or `''` for an empty cell.
   */
  filters?: Readonly<Record<string, readonly string[]>>;
}

export interface CyrSpreadsheetData {
  sheets: readonly CyrSpreadsheetSheet[];
  /** Id of the sheet on show. The first one by default. */
  activeSheet?: string;
}

/** A change to one cell, as `cellsChange` reports it. */
export interface CyrSpreadsheetCellChange {
  address: string;
  before: CyrSpreadsheetCell | null;
  after: CyrSpreadsheetCell | null;
}

export interface CyrSpreadsheetCellsChangeEvent {
  sheet: string;
  changes: readonly CyrSpreadsheetCellChange[];
}

/** Active cell and selected range, in A1 notation. */
/** Options of `toCsv` and `exportCsv`. */
export interface CyrSpreadsheetCsvOptions {
  /**
   * Writes an apostrophe before a text that another spreadsheet would run as a formula (it starts with
   * `=`, `+`, `-` or `@`). True by default; set it to false when a program reads the file.
   */
  escapeFormulas?: boolean;
}

export interface CyrSpreadsheetSelection {
  sheet: string;
  active: string;
  range: CyrSpreadsheetRangeRef;
}
