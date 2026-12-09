/**
 * - `chevron` (default): bordered buttons, with chevron icons.
 * - `label`: bordered buttons, with the previous and next words.
 * - `text`: buttons without border and chevron icons; the current page is highlighted.
 */
export type CyrPaginatorVariant = 'chevron' | 'label' | 'text';

export type CyrPaginatorSize = 'sm' | 'md' | 'lg';

export interface CyrPaginatorState {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
  /** Index of the first row of the page, starting at 0. */
  first: number;
}
