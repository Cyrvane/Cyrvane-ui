/** Sizes and offsets of the rows or the columns of a sheet, with a few custom sizes among many default ones. */
export class CyrSheetAxis {
  private readonly indexes: number[] = [];
  /** prefix[k]: sum of the size differences of indexes[0..k-1]. */
  private readonly prefix: number[] = [0];
  readonly total: number;

  constructor(
    readonly count: number,
    readonly defaultSize: number,
    sizes: ReadonlyMap<number, number>,
    hidden: ReadonlySet<number> | null,
  ) {
    const custom = new Map<number, number>();
    sizes.forEach((size, index) => index < count && custom.set(index, size));
    hidden?.forEach((index) => index < count && custom.set(index, 0));
    for (const index of [...custom.keys()].sort((a, b) => a - b)) {
      this.indexes.push(index);
      this.prefix.push(this.prefix[this.prefix.length - 1] + custom.get(index)! - defaultSize);
    }
    this.total = this.offset(count);
  }

  /** Index of the first custom entry at or after `index`. */
  private lowerBound(index: number): number {
    let lo = 0;
    let hi = this.indexes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.indexes[mid] < index) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  offset(index: number): number {
    return index * this.defaultSize + this.prefix[this.lowerBound(index)];
  }

  size(index: number): number {
    const at = this.lowerBound(index);
    return this.indexes[at] === index ? this.prefix[at + 1] - this.prefix[at] + this.defaultSize : this.defaultSize;
  }

  /** The index at a distance from the start; the last one past the end. */
  indexAt(position: number): number {
    if (position <= 0) return 0;
    let lo = 0;
    let hi = this.count - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.offset(mid) <= position) lo = mid;
      else hi = mid - 1;
    }
    // Skip hidden entries (size 0) that share the offset.
    while (lo < this.count - 1 && this.size(lo) === 0) lo++;
    return lo;
  }

  /** Next visible index from `index` in a direction, or `index` itself when there is none. */
  step(index: number, direction: 1 | -1, amount = 1): number {
    let current = index;
    let moved = 0;
    let next = index;
    while (moved < amount) {
      next += direction;
      if (next < 0 || next >= this.count) break;
      if (this.size(next) > 0) {
        current = next;
        moved++;
      }
    }
    return current;
  }
}
