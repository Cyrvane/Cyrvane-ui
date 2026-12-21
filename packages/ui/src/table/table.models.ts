export type CyrTableSortDirection = 'asc' | 'desc';

export interface CyrTableSort {
  key: string;
  direction: CyrTableSortDirection;
}

/** single: one column at a time. multiple: each click adds the column after the ones already sorted. */
export type CyrTableSortMode = 'single' | 'multiple';

export type CyrTableAlign = 'left' | 'center' | 'right';

export type CyrTableSelectionMode = 'none' | 'single' | 'multiple';

/** Kind of filter of a column. */
export type CyrTableFilterType = 'text' | 'number' | 'select';

/** How the filter value is compared with the cell. */
export type CyrTableMatch =
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte';

/** Filter of one column. An empty value ('' or null) does not filter. */
export interface CyrTableFilter {
  value: string | number | null;
  /** Defaults to contains for text and equals for number and select. */
  match?: CyrTableMatch;
}

/** Filters by column key. */
export type CyrTableFilters = Readonly<Record<string, CyrTableFilter>>;

/** row: a field under each header. menu: a button in each header that opens the field. */
export type CyrTableFilterDisplay = 'row' | 'menu';

export interface CyrTableFilterOption {
  label: string;
  value: string | number;
}

export interface CyrTableColumn<TRow = Record<string, unknown>> {
  /** Row property that is shown and sorted by. With a `cyrTableCell` template it may not exist on the row. */
  key: string;
  header: string;
  sortable?: boolean;
  align?: CyrTableAlign;
  /** CSS width (`'8rem'`, `'20%'`). Fixed columns need it to keep their place. */
  width?: string;
  /** Cell text when `row[key]` is not enough. Ignored if there is a template. */
  value?: (row: TRow) => string | number | null | undefined;
  /** Shows a filter for the column. */
  filter?: CyrTableFilterType;
  /** Choices of a select filter. Without them, the different values of the column. */
  filterOptions?: readonly CyrTableFilterOption[];
  filterPlaceholder?: string;
  /** Keeps the column in view when scrolling sideways, at the start or the end side. */
  fixed?: 'start' | 'end';
  /** Text of the column in the footer row. */
  footer?: string;
  /** Lets the column be edited with editMode cell or row, with this kind of field. */
  editor?: CyrTableEditor;
  /** Choices of a select editor. Without them, the different values of the column. */
  editorOptions?: readonly CyrTableFilterOption[];
  /** false leaves the column out of the CSV export, such as a column of buttons. */
  exportable?: boolean;
}

/** Header cell that spans several columns, in a row above the column headers. */
export interface CyrTableHeaderGroup {
  header: string;
  /** Number of columns it covers, counting only the visible ones. */
  span: number;
  align?: CyrTableAlign;
}

/** Editing: cell edits one cell at a time; row edits the editable cells of a row with save and cancel buttons. */
export type CyrTableEditMode = 'none' | 'cell' | 'row';

/** Kind of field used to edit a column. */
export type CyrTableEditor = 'text' | 'number' | 'select';

export interface CyrTableCellEditEvent<TRow = Record<string, unknown>> {
  row: TRow;
  key: string;
  value: unknown;
  previous: unknown;
}

export interface CyrTableRowEditEvent<TRow = Record<string, unknown>> {
  row: TRow;
  /** Only the values that changed, by column key. */
  changes: Record<string, unknown>;
}

/** Rows written by exportCsv and toCsv. */
export type CyrTableCsvRows = 'filtered' | 'page' | 'selected' | 'all';

export interface CyrTableCsvOptions {
  /** Defaults to filtered: every row that passes the search and filters, in the sorted order. */
  rows?: CyrTableCsvRows;
  /** Defaults to ','. */
  separator?: string;
  /** Defaults to 'table.csv'. */
  fileName?: string;
  /**
   * Writes an apostrophe before a text that a spreadsheet program would run as a formula (it starts
   * with `=`, `+`, `-` or `@`). True by default; set it to false when a program reads the file.
   */
  escapeFormulas?: boolean;
}

export interface CyrTableRowReorderEvent<TRow = Record<string, unknown>> {
  /** rows in the new order. */
  rows: TRow[];
  previousIndex: number;
  currentIndex: number;
}

export interface CyrTableRowContextMenuEvent<TRow = Record<string, unknown>> {
  row: TRow;
  event: MouseEvent;
}

/** Where the state of stateKey is saved. */
export type CyrTableStateStorage = 'local' | 'session';

/** State saved with stateKey. */
export interface CyrTableState {
  sort?: CyrTableSort | null;
  sorts?: readonly CyrTableSort[];
  filters?: CyrTableFilters;
  search?: string;
  page?: number;
  pageSize?: number;
  hiddenColumns?: readonly string[];
  columnWidths?: Readonly<Record<string, string>>;
  columnOrder?: readonly string[];
  collapsedGroups?: readonly unknown[];
}

/** How the loading state looks. */
export type CyrTableLoadingMode = 'overlay' | 'skeleton';
