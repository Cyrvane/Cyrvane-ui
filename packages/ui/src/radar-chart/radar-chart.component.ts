import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { extent, finite, stepDigits, valueDomain } from '../chart/chart-scale';
import { polar, sectorPath, cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartSeries, CyrChartTooltipContext } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

export type CyrRadarChartShape = 'polygon' | 'circle';

const DASHES: Record<string, string | null> = { solid: null, dashed: '6 4', dotted: '1.5 4' };

/** Several measures of one or more series on axes that start at the same center. */
@Component({
  selector: 'cyr-radar-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      @for (level of view().levels; track $index) {
        @if (shape() === 'circle') {
          <circle class="stroke-border" fill="none" [attr.cx]="view().cx" [attr.cy]="view().cy" [attr.r]="level.r" />
        } @else {
          <path class="stroke-border" fill="none" [attr.d]="level.d" />
        }
        <text class="fill-muted-foreground text-[10px] tabular-nums" [attr.x]="view().cx + 4" [attr.y]="view().cy - level.r - 3">{{ level.text }}</text>
      }
      @for (axis of view().axes; track axis.index) {
        <line
          [attr.x1]="view().cx"
          [attr.y1]="view().cy"
          [attr.x2]="axis.x"
          [attr.y2]="axis.y"
          [attr.class]="active() === axis.index ? 'stroke-muted-foreground' : 'stroke-border'"
          [attr.stroke-dasharray]="active() === axis.index ? '4 3' : null"
        />
        <text
          [attr.class]="active() === axis.index ? 'fill-foreground text-xs font-semibold' : 'fill-muted-foreground text-xs'"
          [attr.x]="axis.labelX"
          [attr.y]="axis.labelY"
          [attr.text-anchor]="axis.anchor"
          dominant-baseline="central"
        >{{ axis.label }}</text>
      }
      <g [class.cyr-chart-grow]="animate()">
        @for (shape of view().shapes; track shape.index) {
          <path [attr.d]="shape.d" [attr.fill]="shape.color" [attr.fill-opacity]="shape.opacity" [attr.stroke]="shape.color" stroke-width="2" stroke-linejoin="round" [attr.stroke-dasharray]="shape.dash" />
        }
        @if (markers()) {
          @for (dot of view().dots; track dot.key) {
            <circle [attr.cx]="dot.x" [attr.cy]="dot.y" [attr.r]="active() === dot.axis ? 5 : 3.5" [attr.fill]="dot.color" stroke="var(--color-background)" stroke-width="1.5" />
          }
        }
      </g>
      @for (axis of view().axes; track axis.index) {
        <path class="cursor-pointer" fill="transparent" [attr.d]="axis.hit" (pointermove)="hover(axis.index, $event)" (pointerleave)="clearActive()" (click)="press(axis.index, $event)" />
      }
    </svg>
  `),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrRadarChartComponent extends CyrChartShell {
  /** Name of each axis, clockwise from the top. */
  readonly axes = input.required<readonly string[]>();
  /** Series with one value per axis. */
  readonly series = input.required<readonly CyrChartSeries[]>();
  /** Value at the edge. Default: a round value over the largest one. */
  readonly max = input<number | undefined>(undefined);
  /** Number of grid rings. */
  readonly levels = input(4, { transform: numberAttribute });
  readonly shape = input<CyrRadarChartShape>('polygon');
  readonly markers = input(true, { transform: booleanAttribute });
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);

  private readonly items = computed(() =>
    this.series().map((series, index) => ({
      source: series,
      index,
      color: cyrSafeColor(series.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length],
      values: series.data.map((value) => finite(typeof value === 'object' ? value?.y : value)),
    })),
  );

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() =>
    this.items().map((item) => ({ name: item.source.name, color: item.color, line: true, dash: DASHES[item.source.dash ?? 'solid'] })),
  );
  protected readonly navigable = computed(() => this.axes().map((_, i) => i));

  private readonly top = computed(() => {
    const configured = finite(this.max());
    if (configured !== null && configured > 0) {
      return configured;
    }
    const values = this.items().flatMap((item) => (this.isVisible(item.index) ? item.values : []));
    return valueDomain(0, Math.max(0, extent(values)?.[1] ?? 0), this.levels()).domain[1];
  });
  private readonly digits = computed(() => stepDigits(this.top() / Math.max(1, this.levels())));

  private valueText(value: number): string {
    return this.format(value, this.valueFormat(), this.digits());
  }

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const axes = this.axes();
    const count = Math.max(3, axes.length);
    const step = (Math.PI * 2) / count;
    const widest = Math.max(0, ...axes.map((label) => label.length * 6.8));
    const radius = Math.max(20, Math.min(width / 2 - Math.min(widest, width / 4) - 14, height / 2 - 24));
    const cx = width / 2;
    const cy = height / 2;
    const top = this.top();
    const levelCount = Math.max(1, this.levels());
    const ring = (r: number) => Array.from({ length: count }, (_, i) => polar(cx, cy, r, i * step)).map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('') + 'Z';
    const levels = Array.from({ length: levelCount }, (_, i) => {
      const r = (radius * (i + 1)) / levelCount;
      return { r, d: ring(r), text: this.valueText((top * (i + 1)) / levelCount) };
    });
    const axisView = axes.map((label, index) => {
      const angle = index * step;
      const [x, y] = polar(cx, cy, radius, angle);
      const [labelX, labelY] = polar(cx, cy, radius + 14, angle);
      const sin = Math.sin(angle);
      return {
        index,
        label,
        x,
        y,
        labelX,
        labelY,
        anchor: Math.abs(sin) < 0.15 ? ('middle' as const) : sin > 0 ? ('start' as const) : ('end' as const),
        hit: sectorPath(cx, cy, 0, radius + 12, angle - step / 2, angle + step / 2),
      };
    });
    const shapes: { index: number; color: string; opacity: number; dash: string | null; d: string }[] = [];
    const dots: { key: string; x: number; y: number; color: string; axis: number }[] = [];
    for (const item of this.items()) {
      if (!this.isVisible(item.index)) {
        continue;
      }
      const points = axes.map((_, i) => polar(cx, cy, (Math.max(0, item.values[i] ?? 0) / top) * radius, i * step));
      shapes.push({
        index: item.index,
        color: item.color,
        opacity: item.source.opacity ?? 0.14,
        dash: DASHES[item.source.dash ?? 'solid'],
        d: points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('') + 'Z',
      });
      points.forEach(([x, y], axis) => {
        if (item.values[axis] !== null && item.values[axis] !== undefined) {
          dots.push({ key: `${item.index}-${axis}`, x, y, color: item.color, axis });
        }
      });
    }
    return { width, height, cx, cy, levels, axes: axisView, shapes, dots };
  });

  protected readonly table = computed(() => ({
    head: ['', ...this.items().map((item) => item.source.name)],
    rows: this.axes().map((axis, i) => [axis, ...this.items().map((item) => (item.values[i] === null ? '' : this.valueText(item.values[i] ?? 0)))]),
  }));

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const label = this.axes()[index];
    if (label === undefined) {
      return null;
    }
    const rows = this.items()
      .filter((item) => this.isVisible(item.index) && item.values[index] !== null && item.values[index] !== undefined)
      .map((item) => ({ name: item.source.name, color: item.color, value: this.valueText(item.values[index] ?? 0), raw: {} }));
    return rows.length ? { $implicit: label, rows, index } : null;
  }

  protected anchorAt(index: number): { x: number; y: number } {
    const axis = this.view().axes[index];
    return axis ? { x: axis.x, y: axis.y } : { x: this.view().cx, y: this.view().cy };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const label = this.axes()[index];
    if (label === undefined) {
      return null;
    }
    const value = this.items().reduce((sum, item) => sum + (this.isVisible(item.index) ? (item.values[index] ?? 0) : 0), 0);
    return { index, label, value };
  }
}
