import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { extent, finite, stepDigits } from '../chart/chart-scale';
import { cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext, CyrHeatmapRange } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

/** Ends of the scale of colors. */
const DEFAULT_COLORS: readonly [string, string] = ['var(--color-muted)', CYR_CHART_PALETTE[0]];

export type CyrHeatmapValues = 'auto' | 'always' | 'never';

const textWidth = (text: string) => text.length * 6.6;

const CYR_CHART_FADE = `
  .cyr-chart-fade {
    animation: cyr-chart-fade 0.6s ease-out both;
  }

  @keyframes cyr-chart-fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cyr-chart-fade {
      animation: none;
    }
  }
`;

/** Grid of values colored by size: rows by columns, with a color scale or color bands. */
@Component({
  selector: 'cyr-heatmap-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      @if (view().gradient; as gradient) {
        <defs>
          <linearGradient [id]="id + '-scale'" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" [style.stop-color]="gradient.low" />
            <stop offset="100%" [style.stop-color]="gradient.high" />
          </linearGradient>
        </defs>
      }
      @for (row of view().rows; track $index) {
        <text class="fill-muted-foreground text-xs" [class.font-semibold]="activeRow() === $index" [class.fill-foreground]="activeRow() === $index" [attr.x]="view().left - 8" [attr.y]="row.y" text-anchor="end" dominant-baseline="central">{{ row.text }}</text>
      }
      @for (column of view().columns; track $index) {
        <text class="fill-muted-foreground text-xs" [class.font-semibold]="activeColumn() === column.index" [class.fill-foreground]="activeColumn() === column.index" [attr.x]="column.x" [attr.y]="view().bottom + 16" text-anchor="middle">{{ column.text }}</text>
      }
      <g [class.cyr-chart-fade]="animate()">
        @for (cell of view().cells; track cell.index) {
          <rect
            class="cursor-pointer transition-opacity duration-200 motion-reduce:transition-none"
            [attr.x]="cell.x"
            [attr.y]="cell.y"
            [attr.width]="cell.width"
            [attr.height]="cell.height"
            [attr.rx]="view().radius"
            [attr.fill]="cell.fill"
            [attr.stroke]="cell.empty ? 'var(--color-border)' : null"
            [attr.stroke-dasharray]="cell.empty ? '3 3' : null"
            [attr.opacity]="active() !== null && active() !== cell.index ? 0.55 : 1"
            (pointermove)="hover(cell.index, $event)"
            (pointerleave)="clearActive()"
            (click)="press(cell.index, $event)"
          />
          @if (cell.text) {
            <text
              class="pointer-events-none fill-foreground text-[11px] font-semibold tabular-nums [paint-order:stroke]"
              stroke="var(--color-background)"
              stroke-width="3"
              stroke-linejoin="round"
              [attr.x]="cell.x + cell.width / 2"
              [attr.y]="cell.y + cell.height / 2"
              text-anchor="middle"
              dominant-baseline="central"
            >{{ cell.text }}</text>
          }
        }
        @if (active() !== null && view().focus; as focus) {
          <rect class="pointer-events-none stroke-foreground" fill="none" stroke-width="2" [attr.x]="focus.x - 1" [attr.y]="focus.y - 1" [attr.width]="focus.width + 2" [attr.height]="focus.height + 2" [attr.rx]="view().radius + 1" />
        }
      </g>
      @if (view().gradient; as gradient) {
        <rect [attr.x]="gradient.x" [attr.y]="gradient.y" [attr.width]="gradient.width" height="8" rx="4" [attr.fill]="'url(#' + id + '-scale)'" />
        <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="gradient.x" [attr.y]="gradient.y + 22">{{ gradient.min }}</text>
        <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="gradient.x + gradient.width" [attr.y]="gradient.y + 22" text-anchor="end">{{ gradient.max }}</text>
        @if (gradient.marker !== null) {
          <circle [attr.cx]="gradient.marker" [attr.cy]="gradient.y + 4" r="6" fill="var(--color-background)" class="stroke-foreground" stroke-width="2" />
        }
      }
    </svg>
  `),
  styles: [CYR_CHART_SHELL_STYLES, CYR_CHART_FADE],
})
export class CyrHeatmapChartComponent extends CyrChartShell {
  /** Name of each column, left to right. */
  readonly xLabels = input.required<readonly string[]>();
  /** Name of each row, top to bottom. */
  readonly yLabels = input.required<readonly string[]>();
  /** Values by row and column: `data[row][column]`; null leaves the cell empty. */
  readonly data = input.required<readonly (readonly (number | null)[])[]>();
  /** Color bands; the legend toggles them. Without bands, a scale from the first color to the second. */
  readonly ranges = input<readonly CyrHeatmapRange[]>([]);
  /** Colors of the lowest and the highest value of the scale. */
  readonly colors = input<readonly [string, string]>(DEFAULT_COLORS);
  /** Ends of the scale. Default: the smallest and the largest value. */
  readonly min = input<number | undefined>(undefined);
  readonly max = input<number | undefined>(undefined);
  /** Values written in the cells: only where they fit (auto), always or never. */
  readonly values = input<CyrHeatmapValues>('auto');
  /** Gap between cells, in pixels. */
  readonly gap = input(2, { transform: numberAttribute });
  readonly cellRadius = input(3, { transform: numberAttribute });
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);

  private readonly cols = computed(() => this.xLabels().length);

  private readonly flat = computed(() => {
    const cols = this.cols();
    return this.yLabels().flatMap((_, row) => this.xLabels().map((__, col) => finite(this.data()[row]?.[col]))).slice(0, cols * this.yLabels().length);
  });

  private readonly bounds = computed(() => {
    const [smallest, largest] = extent(this.flat()) ?? [0, 0];
    const low = finite(this.min()) ?? Math.min(smallest, 0);
    const high = finite(this.max()) ?? largest;
    return { low, high: high > low ? high : low + 1 };
  });
  private readonly digits = computed(() => stepDigits((this.bounds().high - this.bounds().low) / 5));

  private valueText(value: number): string {
    return this.format(value, this.valueFormat(), this.digits());
  }

  /** Band of a value, or -1 without bands. */
  private bandOf(value: number): number {
    const ranges = this.ranges();
    if (ranges.length === 0) {
      return -1;
    }
    const index = ranges.findIndex((range) => value <= range.to);
    return index === -1 ? ranges.length - 1 : index;
  }

  private rangeColor(range: CyrHeatmapRange): string {
    return cyrSafeColor(range.color) ?? DEFAULT_COLORS[0];
  }

  private readonly ends = computed(() => DEFAULT_COLORS.map((color, i) => cyrSafeColor(this.colors()[i]) ?? color));

  private colorOf(value: number): string {
    const band = this.bandOf(value);
    if (band !== -1) {
      return this.rangeColor(this.ranges()[band]);
    }
    const { low, high } = this.bounds();
    const share = Math.round(Math.max(0, Math.min(1, (value - low) / (high - low))) * 100);
    const [from, to] = this.ends();
    return `color-mix(in oklab, ${to} ${share}%, ${from})`;
  }

  private shown(value: number | null): value is number {
    return value !== null && (this.bandOf(value) === -1 || this.isVisible(this.bandOf(value)));
  }

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() =>
    this.ranges().map((range, i) => ({ name: range.label ?? this.rangeText(i), color: this.rangeColor(range) })),
  );
  /** A band goes by where it ends: its name changes with the data when it has no label. */
  protected override readonly legendNames = computed(() => this.ranges().map((range) => ({ name: String(range.to) })));
  protected readonly navigable = computed(() => this.flat().flatMap((value, i) => (this.shown(value) ? [i] : [])));

  protected readonly activeRow = computed(() => {
    const index = this.active();
    return index === null ? null : Math.floor(index / Math.max(1, this.cols()));
  });
  protected readonly activeColumn = computed(() => {
    const index = this.active();
    return index === null ? null : index % Math.max(1, this.cols());
  });

  private rangeText(band: number): string {
    const ranges = this.ranges();
    const from = band === 0 ? this.bounds().low : ranges[band - 1].to;
    return `${this.valueText(from)} – ${this.valueText(ranges[band].to)}`;
  }

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const cols = Math.max(1, this.cols());
    const rows = this.yLabels();
    const scaleSpace = this.ranges().length === 0 && this.legend() !== 'none' ? 44 : 0;
    const left = Math.min(width / 3, Math.max(0, ...rows.map(textWidth)) + 12);
    const right = width - 4;
    const top = 4;
    const bottom = Math.max(top + 10, height - 24 - scaleSpace);
    const cellWidth = (right - left) / cols;
    const cellHeight = (bottom - top) / Math.max(1, rows.length);
    const gap = Math.max(0, Math.min(this.gap(), cellWidth / 3, cellHeight / 3));
    const mode = this.values();
    const widest = Math.max(0, ...this.flat().map((value) => (value === null ? 0 : textWidth(this.valueText(value)))));
    const writeValues = mode === 'always' || (mode === 'auto' && cellWidth - gap >= widest + 8 && cellHeight - gap >= 18);
    const cells = this.flat().map((value, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const shown = this.shown(value);
      return {
        index,
        x: left + col * cellWidth + gap / 2,
        y: top + row * cellHeight + gap / 2,
        width: Math.max(1, cellWidth - gap),
        height: Math.max(1, cellHeight - gap),
        fill: shown ? this.colorOf(value) : 'transparent',
        empty: !shown,
        text: shown && writeValues ? this.valueText(value) : '',
      };
    });
    const every = Math.max(1, Math.ceil((Math.max(0, ...this.xLabels().map(textWidth)) + 8) / cellWidth));
    const columns = this.xLabels()
      .map((text, index) => ({ text, index, x: left + (index + 0.5) * cellWidth }))
      .filter((column) => column.index % every === 0);
    const active = this.active();
    let gradient: { x: number; y: number; width: number; low: string; high: string; min: string; max: string; marker: number | null } | null = null;
    if (scaleSpace > 0) {
      const { low, high } = this.bounds();
      const barWidth = Math.min(260, right - left);
      const x = left + (right - left - barWidth) / 2;
      const value = active !== null ? this.flat()[active] : null;
      gradient = {
        x,
        y: bottom + 28,
        width: barWidth,
        low: this.ends()[0],
        high: this.ends()[1],
        min: this.valueText(low),
        max: this.valueText(high),
        marker: value === null || value === undefined ? null : x + Math.max(0, Math.min(1, (value - low) / (high - low))) * barWidth,
      };
    }
    return {
      width,
      height,
      left,
      bottom,
      radius: Math.max(0, Math.min(this.cellRadius(), cellWidth / 4, cellHeight / 4)),
      rows: rows.map((text, i) => ({ text, y: top + (i + 0.5) * cellHeight })),
      columns,
      cells,
      focus: active !== null ? (cells[active] ?? null) : null,
      gradient,
    };
  });

  protected readonly table = computed(() => ({
    head: ['', ...this.xLabels()],
    rows: this.yLabels().map((label, row) => [
      label,
      ...this.xLabels().map((_, col) => {
        const value = finite(this.data()[row]?.[col]);
        return value === null ? '' : this.valueText(value);
      }),
    ]),
  }));

  private cellLabel(index: number): string {
    const cols = Math.max(1, this.cols());
    return `${this.yLabels()[Math.floor(index / cols)] ?? ''} · ${this.xLabels()[index % cols] ?? ''}`;
  }

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const value = this.flat()[index];
    if (!this.shown(value ?? null)) {
      return null;
    }
    const band = this.bandOf(value!);
    const name = band === -1 ? this.texts().value : (this.ranges()[band].label ?? this.texts().value);
    return { $implicit: this.cellLabel(index), index, rows: [{ name, color: this.colorOf(value!), value: this.valueText(value!), raw: {} }] };
  }

  protected anchorAt(index: number): { x: number; y: number } {
    const cell = this.view().cells[index];
    return cell ? { x: cell.x + cell.width, y: cell.y + cell.height / 2 } : { x: 0, y: 0 };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const value = this.flat()[index];
    return value === null || value === undefined ? null : { index, label: this.cellLabel(index), value };
  }

  /** The arrows move through the grid: left and right in the row, up and down in the column. */
  protected override onKeydown(event: KeyboardEvent): void {
    const active = this.active();
    if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && active !== null) {
      event.preventDefault();
      const cols = Math.max(1, this.cols());
      const step = event.key === 'ArrowDown' ? cols : -cols;
      const order = new Set(this.navigable());
      for (let next = active + step; next >= 0 && next < this.flat().length; next += step) {
        if (order.has(next)) {
          this.pointer.set(null);
          this.active.set(next);
          break;
        }
      }
      return;
    }
    super.onKeydown(event);
  }
}
