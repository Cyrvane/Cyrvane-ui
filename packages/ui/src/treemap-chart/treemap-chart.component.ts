import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { finite } from '../chart/chart-scale';
import { cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext, CyrTreemapNode } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Squarified layout: rectangles whose areas follow the values, as close to squares as it can. */
function squarify<T extends { value: number }>(items: readonly T[], area: Rect): (T & Rect)[] {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0 || area.width <= 0 || area.height <= 0) {
    return [];
  }
  const scale = (area.width * area.height) / total;
  const queue = [...items].filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
  const result: (T & Rect)[] = [];
  let { x, y, width, height } = area;
  const worst = (row: T[], side: number) => {
    const areas = row.map((item) => item.value * scale);
    const sum = areas.reduce((a, b) => a + b, 0);
    return Math.max((side * side * Math.max(...areas)) / (sum * sum), (sum * sum) / (side * side * Math.min(...areas)));
  };
  const place = (row: T[]) => {
    const sum = row.reduce((acc, item) => acc + item.value * scale, 0);
    if (width >= height) {
      const columnWidth = sum / height;
      let offset = y;
      for (const item of row) {
        const itemHeight = (item.value * scale) / columnWidth;
        result.push({ ...item, x, y: offset, width: columnWidth, height: itemHeight });
        offset += itemHeight;
      }
      x += columnWidth;
      width -= columnWidth;
    } else {
      const rowHeight = sum / width;
      let offset = x;
      for (const item of row) {
        const itemWidth = (item.value * scale) / rowHeight;
        result.push({ ...item, x: offset, y, width: itemWidth, height: rowHeight });
        offset += itemWidth;
      }
      y += rowHeight;
      height -= rowHeight;
    }
  };
  let row: T[] = [];
  while (queue.length > 0) {
    const side = Math.min(width, height);
    const next = queue[0];
    if (row.length === 0 || worst([...row, next], side) <= worst(row, side)) {
      row.push(next);
      queue.shift();
    } else {
      place(row);
      row = [];
    }
  }
  if (row.length > 0) {
    place(row);
  }
  return result;
}

const sumOf = (node: CyrTreemapNode): number =>
  node.children?.length ? node.children.reduce((sum, child) => sum + sumOf(child), 0) : Math.max(0, finite(node.value) ?? 0);

const textWidth = (text: string, size = 12) => text.length * size * 0.56;

interface Leaf {
  readonly index: number;
  readonly node: CyrTreemapNode;
  readonly group: number;
  readonly value: number;
  readonly color: string;
}

/** Parts of a whole as nested rectangles: the area of each one follows its value, and groups hold their children. */
@Component({
  selector: 'cyr-treemap-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      <g class="cyr-treemap-in" [class.cyr-treemap-animate]="animate()">
        @for (group of view().groups; track group.index) {
          <rect [attr.x]="group.x" [attr.y]="group.y" [attr.width]="group.width" [attr.height]="group.height" [attr.rx]="view().radius + 2" [attr.fill]="group.tint" />
          @if (group.title) {
            <text class="fill-foreground text-xs font-semibold" [attr.x]="group.x + 8" [attr.y]="group.y + 14">{{ group.title }}</text>
          }
        }
        @for (tile of view().tiles; track tile.index) {
          <rect
            class="cursor-pointer transition-opacity duration-200 motion-reduce:transition-none"
            [attr.x]="tile.x"
            [attr.y]="tile.y"
            [attr.width]="tile.width"
            [attr.height]="tile.height"
            [attr.rx]="view().radius"
            [attr.fill]="tile.color"
            [attr.opacity]="active() !== null && active() !== tile.index ? 0.5 : 1"
            (pointermove)="hover(tile.index, $event)"
            (pointerleave)="clearActive()"
            (click)="press(tile.index, $event)"
          />
          @if (tile.label) {
            <rect class="pointer-events-none fill-background" fill-opacity="0.88" [attr.x]="tile.x + 4" [attr.y]="tile.y + 4" [attr.width]="tile.chip" [attr.height]="tile.value ? 32 : 18" rx="4" />
            <text class="pointer-events-none fill-foreground text-xs font-semibold" [attr.x]="tile.x + 9" [attr.y]="tile.y + 17">{{ tile.label }}</text>
            @if (tile.value) {
              <text class="pointer-events-none fill-muted-foreground text-[11px] tabular-nums" [attr.x]="tile.x + 9" [attr.y]="tile.y + 31">{{ tile.value }}</text>
            }
          }
        }
        @if (view().focus; as focus) {
          <rect class="pointer-events-none stroke-foreground" fill="none" stroke-width="2" [attr.x]="focus.x - 1" [attr.y]="focus.y - 1" [attr.width]="focus.width + 2" [attr.height]="focus.height + 2" [attr.rx]="view().radius + 1" />
        }
      </g>
    </svg>
  `),
  styles: [
    CYR_CHART_SHELL_STYLES,
    `
      .cyr-treemap-animate {
        animation: cyr-treemap-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
        transform-box: view-box;
        transform-origin: center;
      }

      @keyframes cyr-treemap-in {
        from {
          opacity: 0;
          transform: scale(0.96);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .cyr-treemap-animate {
          animation: none;
        }
      }
    `,
  ],
})
export class CyrTreemapChartComponent extends CyrChartShell {
  /** Nodes; the ones with children are groups. One level of groups is drawn. */
  readonly data = input.required<readonly CyrTreemapNode[]>();
  /** Gap between rectangles, in pixels. */
  readonly gap = input(3, { transform: numberAttribute });
  readonly tileRadius = input(4, { transform: numberAttribute });
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);

  private readonly grouped = computed(() => this.data().some((node) => node.children?.length));

  private readonly groupColors = computed(() => this.data().map((node, i) => cyrSafeColor(node.color) ?? CYR_CHART_PALETTE[i % CYR_CHART_PALETTE.length]));

  /** Leaves in order: the children of each group, or the top-level nodes. */
  private readonly leaves = computed<Leaf[]>(() => {
    const colors = this.groupColors();
    const result: Leaf[] = [];
    this.data().forEach((node, group) => {
      const children = node.children?.length ? node.children : [node];
      const ranked = [...children].sort((a, b) => sumOf(b) - sumOf(a));
      for (const child of children) {
        const rank = ranked.indexOf(child);
        const color = cyrSafeColor(child.color) ?? (children.length > 1 ? `color-mix(in oklab, ${colors[group]} ${100 - Math.min(48, rank * 12)}%, var(--color-background))` : colors[group]);
        result.push({ index: result.length, node: child, group, value: sumOf(child), color });
      }
    });
    return result;
  });

  private readonly total = computed(() => this.leaves().reduce((sum, leaf) => sum + (this.isVisible(leaf.group) ? leaf.value : 0), 0));

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() => this.data().map((node, i) => ({ name: node.label, color: this.groupColors()[i] })));

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const gap = Math.max(0, this.gap());
    const radius = Math.max(0, this.tileRadius());
    const visibleGroups = this.data()
      .map((node, index) => ({ index, value: sumOf(node), node }))
      .filter((group) => this.isVisible(group.index));
    const groups: { index: number; x: number; y: number; width: number; height: number; tint: string; title: string }[] = [];
    const tiles: { index: number; x: number; y: number; width: number; height: number; color: string; label: string; value: string; chip: number }[] = [];
    const leaves = this.leaves();
    const placeLeaves = (items: Leaf[], area: Rect) => {
      for (const tile of squarify(items, area)) {
        const w = Math.max(0, tile.width - gap);
        const h = Math.max(0, tile.height - gap);
        if (w < 1 || h < 1) {
          continue;
        }
        const name = tile.node.label;
        const fitsName = w >= textWidth(name) + 18 && h >= 26;
        const value = this.format(tile.value, this.valueFormat());
        const showValue = fitsName && h >= 42 && w >= textWidth(value, 11) + 18;
        tiles.push({
          index: tile.index,
          x: tile.x + gap / 2,
          y: tile.y + gap / 2,
          width: w,
          height: h,
          color: tile.color,
          label: fitsName ? name : '',
          value: showValue ? value : '',
          chip: Math.min(w - 8, Math.max(textWidth(name), showValue ? textWidth(value, 11) : 0) + 12),
        });
      }
    };
    if (this.grouped()) {
      for (const group of squarify(visibleGroups, { x: 0, y: 0, width, height })) {
        const x = group.x + gap / 2;
        const y = group.y + gap / 2;
        const w = Math.max(0, group.width - gap);
        const h = Math.max(0, group.height - gap);
        const color = this.groupColors()[group.index];
        const header = w >= textWidth(group.node.label) + 16 && h >= 60 ? 20 : 0;
        groups.push({ index: group.index, x, y, width: w, height: h, tint: `color-mix(in oklab, ${color} 14%, transparent)`, title: header ? group.node.label : '' });
        placeLeaves(
          leaves.filter((leaf) => leaf.group === group.index),
          { x: x + 3, y: y + header + 3, width: Math.max(0, w - 6), height: Math.max(0, h - header - 6) },
        );
      }
    } else {
      placeLeaves(
        leaves.filter((leaf) => this.isVisible(leaf.group)),
        { x: 0, y: 0, width, height },
      );
    }
    const active = this.active();
    return { width, height, radius, groups, tiles, focus: active !== null ? (tiles.find((tile) => tile.index === active) ?? null) : null };
  });

  /** Tiles in the order they are drawn, for the arrow keys. */
  protected readonly navigable = computed(() => this.view().tiles.map((tile) => tile.index));

  private share(value: number): string {
    const total = this.total();
    return new Intl.NumberFormat(this.i18n.locale(), { style: 'percent', maximumFractionDigits: 1 }).format(total > 0 ? value / total : 0);
  }

  protected readonly table = computed(() => {
    const grouped = this.grouped();
    const head = grouped ? ['', this.texts().group, this.texts().value, this.texts().share] : ['', this.texts().value, this.texts().share];
    const rows = this.leaves()
      .filter((leaf) => this.isVisible(leaf.group))
      .map((leaf) => {
        const cells = [this.format(leaf.value, this.valueFormat()), this.share(leaf.value)];
        return grouped ? [leaf.node.label, this.data()[leaf.group].label, ...cells] : [leaf.node.label, ...cells];
      });
    return { head, rows };
  });

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const leaf = this.leaves()[index];
    if (!leaf || !this.isVisible(leaf.group)) {
      return null;
    }
    const name = this.grouped() ? this.data()[leaf.group].label : this.texts().value;
    return {
      $implicit: leaf.node.label,
      index,
      rows: [{ name, color: leaf.color, value: `${this.format(leaf.value, this.valueFormat())} · ${this.share(leaf.value)}`, raw: { details: leaf.node.details } }],
    };
  }

  protected anchorAt(index: number): { x: number; y: number } {
    const tile = this.view().tiles.find((item) => item.index === index);
    return tile ? { x: tile.x + tile.width / 2, y: tile.y + 12 } : { x: 0, y: 0 };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const leaf = this.leaves()[index];
    return leaf ? { index, label: leaf.node.label, value: leaf.value } : null;
  }
}
