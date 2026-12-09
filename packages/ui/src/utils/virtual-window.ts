import { type ScrollerOptions } from './models';

/** Slice of a virtual list that is rendered, with the height of the spacers before and after. */
export interface CyrVirtualWindow {
  first: number;
  last: number;
  before: number;
  after: number;
}

/** Default height of a list option (py-ui-2 plus one line of text). */
export const CYR_VIRTUAL_ITEM_SIZE = 36;

/** Height of each item: the direct one, the scroller options' one or the default value. */
export function resolveVirtualItemSize(direct: number | undefined, options: ScrollerOptions | undefined): number {
  if (direct !== undefined && direct > 0) {
    return direct;
  }
  if (options !== undefined && options.itemSize !== undefined && options.itemSize > 0) {
    return options.itemSize;
  }
  return CYR_VIRTUAL_ITEM_SIZE;
}

/**
 * Calculates which items of a fixed-height list fit in the visible area, plus a margin
 * above and below so scrolling does not show gaps.
 */
export function resolveVirtualWindow(
  total: number,
  itemSize: number,
  scrollTop: number,
  viewportHeight: number,
  overscan = 6,
): CyrVirtualWindow {
  if (total === 0) {
    return { first: 0, last: 0, before: 0, after: 0 };
  }
  const visible = Math.ceil(viewportHeight / itemSize);
  const first = Math.max(0, Math.min(total - 1, Math.floor(scrollTop / itemSize) - overscan));
  const last = Math.min(total, first + visible + overscan * 2);
  return { first, last, before: first * itemSize, after: (total - last) * itemSize };
}

/**
 * Scrolls the container the minimum needed for item `index` to be visible.
 * Returns the new scrollTop.
 */
export function scrollVirtualIndexIntoView(viewport: HTMLElement, index: number, itemSize: number, paddingTop = 0): number {
  const top = index * itemSize + paddingTop;
  const bottom = top + itemSize;
  if (top < viewport.scrollTop) {
    viewport.scrollTop = top;
  } else if (bottom > viewport.scrollTop + viewport.clientHeight) {
    viewport.scrollTop = bottom - viewport.clientHeight;
  }
  return viewport.scrollTop;
}
