import type { CyrTableColumn, CyrTableFilter, CyrTableMatch, CyrTableSort, CyrTableState } from './table.models';

/** Logic shared by Table and Tree Table: filter matching, text normalization, sorting, editing and saved state. */

export const CYR_TABLE_TEXT_MATCHES: readonly CyrTableMatch[] = ['contains', 'notContains', 'startsWith', 'endsWith', 'equals', 'notEquals'];
export const CYR_TABLE_NUMBER_MATCHES: readonly CyrTableMatch[] = ['equals', 'notEquals', 'lt', 'lte', 'gt', 'gte'];

/** Key of the translated label of each match, in the table texts. */
export const CYR_TABLE_MATCH_TEXT: Record<CyrTableMatch, string> = {
  contains: 'matchContains',
  notContains: 'matchNotContains',
  startsWith: 'matchStartsWith',
  endsWith: 'matchEndsWith',
  equals: 'matchEquals',
  notEquals: 'matchNotEquals',
  lt: 'matchLt',
  lte: 'matchLte',
  gt: 'matchGt',
  gte: 'matchGte',
};

/** Controls, and what floats over a row although it is declared in one of its cells. */
const ROW_CONTROLS =
  'button, a, input, select, textarea, label, summary, [contenteditable], [role="button"], [role="checkbox"], [role="switch"], ' +
  '[role="combobox"], [role="slider"], [role="tab"], dialog, [popover], [role="dialog"], [role="menu"], [role="listbox"]';

/** Whether a click on a row was for something inside it (a button, a link, its menu) and not for the row. */
export function cyrClickedControl(event: Event | undefined): boolean {
  const row = event?.currentTarget;
  const control = event?.target instanceof Element ? event.target.closest(ROW_CONTROLS) : null;
  return control !== null && row instanceof Element && row !== control && row.contains(control);
}

/**
 * Value of a number field while it is typed, or `undefined` when it is not a number yet: "1." on the
 * way to "1.5" reads as empty in some browsers, and taking it as such would delete what is typed.
 */
export function cyrTypedNumber(event: Event): string | undefined {
  const field = event.target as HTMLInputElement;
  return field.validity?.badInput === true ? undefined : field.value;
}

/** On leaving a number field with something that is not a number ("12.", "-"), it shows the value in use again. */
export function cyrSettleNumber(event: Event, value: string | number | null | undefined): void {
  const field = event.target as HTMLInputElement;
  if (field.validity?.badInput === true) {
    field.value = String(value ?? '');
  }
}

/** Lower case without accents, so "Cordoba" finds "Córdoba". */
export function cyrNormalizeText(value: string, locale?: string): string {
  return value.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '');
}

/** Whether a cell value passes a column filter. Text is compared with normalize. */
export function cyrMatchesFilter(
  raw: unknown,
  filter: CyrTableFilter,
  type: CyrTableColumn['filter'],
  normalize: (value: string) => string,
): boolean {
  const match = filter.match ?? (type === 'text' ? 'contains' : 'equals');
  if (type === 'number' || match === 'lt' || match === 'lte' || match === 'gt' || match === 'gte') {
    const cell = typeof raw === 'number' ? raw : Number(raw);
    const value = Number(filter.value);
    if (raw === null || raw === undefined || raw === '' || Number.isNaN(cell) || Number.isNaN(value)) {
      return match === 'notEquals';
    }
    switch (match) {
      case 'notEquals':
        return cell !== value;
      case 'lt':
        return cell < value;
      case 'lte':
        return cell <= value;
      case 'gt':
        return cell > value;
      case 'gte':
        return cell >= value;
      default:
        return cell === value;
    }
  }
  const cell = normalize(raw === null || raw === undefined ? '' : String(raw));
  const value = normalize(String(filter.value));
  switch (match) {
    case 'notContains':
      return !cell.includes(value);
    case 'startsWith':
      return cell.startsWith(value);
    case 'endsWith':
      return cell.endsWith(value);
    case 'equals':
      return cell === value;
    case 'notEquals':
      return cell !== value;
    default:
      return cell.includes(value);
  }
}

/** A cell without a value to sort by: empty, not a number or not a date. */
function hasNoOrder(value: unknown): boolean {
  return value === null || value === undefined || Number.isNaN(value instanceof Date ? value.getTime() : value);
}

/**
 * Order of two cell values: numbers and dates by value, text with the collator. `factor` is 1 for
 * ascending and -1 for descending; the cells without a value go last in both.
 */
export function cyrCompareValues(left: unknown, right: unknown, collator: Intl.Collator, factor = 1): number {
  if (left === right) {
    return 0;
  }
  const leftEmpty = hasNoOrder(left);
  if (leftEmpty || hasNoOrder(right)) {
    return leftEmpty ? (hasNoOrder(right) ? 0 : 1) : -1;
  }
  if (typeof left === 'number' && typeof right === 'number') {
    return factor * (left - right);
  }
  if (left instanceof Date && right instanceof Date) {
    return factor * (left.getTime() - right.getTime());
  }
  return factor * collator.compare(String(left), String(right));
}

/** Filters with a value, as [column key, filter] pairs. */
export function cyrActiveFilters(filters: Readonly<Record<string, CyrTableFilter>>): [string, CyrTableFilter][] {
  return Object.entries(filters).filter(([, filter]) => filter && filter.value !== null && filter.value !== '');
}

/** Text of a value in its editor: a cell without a value opens an empty field. */
export function cyrEditorText(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

/**
 * Header cells with a key, in order. Only the ones of this table: a table inside a cell or an
 * expanded row can use the same keys.
 */
export function cyrTableHeaderCells(table: HTMLTableElement): HTMLElement[] {
  return [...(table.tHead?.rows ?? [])].flatMap((row) => [...row.cells]).filter((cell) => cell.matches('th[data-fixed-key]'));
}

/** First element of this table that matches, and not one of a table inside it. */
export function cyrOwnElement(table: HTMLTableElement, selector: string): HTMLElement | undefined {
  return [...table.querySelectorAll<HTMLElement>(selector)].find((element) => element.closest('table') === table);
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string';
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;
const isSort = (value: unknown): value is CyrTableSort =>
  isRecord(value) && isText(value['key']) && (value['direction'] === 'asc' || value['direction'] === 'desc');
const isFilter = (value: unknown): value is CyrTableFilter =>
  isRecord(value) &&
  (value['value'] === null || isText(value['value']) || typeof value['value'] === 'number') &&
  (value['match'] === undefined || (isText(value['match']) && Object.hasOwn(CYR_TABLE_MATCH_TEXT, value['match'])));

function listOf<T>(value: unknown, valid: (item: unknown) => item is T): readonly T[] | undefined {
  return Array.isArray(value) ? value.filter(valid) : undefined;
}

function recordOf<T>(value: unknown, valid: (item: unknown) => item is T): Readonly<Record<string, T>> | undefined {
  return isRecord(value) ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, T] => valid(entry[1]))) : undefined;
}

/** State saved by Table or Tree Table; expandedKeys only by the second. */
export interface CyrSavedTableState extends CyrTableState {
  expandedKeys?: readonly string[];
}

/**
 * Reads a saved state. What is in the storage may be old, or written by something else: each part is
 * taken only with the shape the table expects, so a broken one cannot leave it empty on every visit.
 */
export function cyrReadTableState(text: string | null | undefined): CyrSavedTableState {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    saved = null;
  }
  if (!isRecord(saved)) {
    return {};
  }
  const { sort, search, page, pageSize, collapsedGroups } = saved;
  return {
    sort: sort === null || isSort(sort) ? sort : undefined,
    sorts: listOf(saved['sorts'], isSort),
    filters: recordOf(saved['filters'], isFilter),
    search: isText(search) ? search : undefined,
    page: isCount(page) ? page : undefined,
    pageSize: isCount(pageSize) ? pageSize : undefined,
    hiddenColumns: listOf(saved['hiddenColumns'], isText),
    columnWidths: recordOf(saved['columnWidths'], isText),
    columnOrder: listOf(saved['columnOrder'], isText),
    collapsedGroups: Array.isArray(collapsedGroups) ? collapsedGroups : undefined,
    expandedKeys: listOf(saved['expandedKeys'], isText),
  };
}
