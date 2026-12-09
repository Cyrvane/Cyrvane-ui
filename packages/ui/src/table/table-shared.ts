import type { CyrTableColumn, CyrTableFilter, CyrTableMatch } from './table.models';

/** Logic shared by Table and Tree Table: filter matching, text normalization and sorting. */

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

/** Order of two cell values: empty last, numbers and dates by value, text with the collator. */
export function cyrCompareValues(left: unknown, right: unknown, collator: Intl.Collator): number {
  if (left === right) {
    return 0;
  }
  if (left === null || left === undefined) {
    return 1;
  }
  if (right === null || right === undefined) {
    return -1;
  }
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() - right.getTime();
  }
  return collator.compare(String(left), String(right));
}

/** Filters with a value, as [column key, filter] pairs. */
export function cyrActiveFilters(filters: Readonly<Record<string, CyrTableFilter>>): [string, CyrTableFilter][] {
  return Object.entries(filters).filter(([, filter]) => filter && filter.value !== null && filter.value !== '');
}
