import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { extent, finite, stepDigits, valueDomain } from '../chart/chart-scale';
import { polar, sectorPath, cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartSeries, CyrChartTooltipContext } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

const DEG = Math.PI / 180;

/** Sectors of equal angle whose length shows their value; series are stacked from the center out. */
@Component({
  selector: 'cyr-polar-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      @for (level of view().levels; track $index) {
        <circle class="stroke-border" fill="none" [attr.cx]="view().cx" [attr.cy]="view().cy" [attr.r]="level" />
      }
      @for (sector of view().sectors; track sector.index) {
        <text
          [attr.class]="active() === sector.index ? 'fill-foreground text-xs font-semibold' : 'fill-muted-foreground text-xs'"
          [attr.x]="sector.labelX"
          [attr.y]="sector.labelY"
          [attr.text-anchor]="sector.anchor"
          dominant-baseline="central"
        >{{ sector.label }}</text>
      }
      <g [class.cyr-chart-grow]="animate()">
        @for (part of view().parts; track part.key) {
          <path
            class="transition-opacity duration-200 motion-reduce:transition-none"
            [attr.d]="part.d"
            [attr.fill]="part.color"
            [attr.stroke]="part.color"
            [attr.stroke-width]="view().corner * 2"
            stroke-linejoin="round"
            [attr.opacity]="active() !== null && active() !== part.sector ? 0.4 : 1"
          />
        }
      </g>
      @for (sector of view().sectors; track sector.index) {
        <path class="cursor-pointer" fill="transparent" [attr.d]="sector.hit" (pointermove)="hover(sector.index, $event)" (pointerleave)="clearActive()" (click)="press(sector.index, $event)" />
      }
      @if (view().center; as center) {
        <text class="pointer-events-none font-bold tabular-nums" fill="var(--color-primary)" [attr.font-size]="center.size" [attr.x]="view().cx" [attr.y]="view().cy + (center.label ? 0 : center.size * 0.35)" text-anchor="middle">{{ center.value }}</text>
        @if (center.label) {
          <text class="pointer-events-none fill-muted-foreground text-[11px]" [attr.x]="view().cx" [attr.y]="view().cy + 16" text-anchor="middle">{{ center.label }}</text>
        }
      }
    </svg>
  `),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrPolarChartComponent extends CyrChartShell {
  /** Name of each sector, clockwise from the top. */
  readonly labels = input.required<readonly string[]>();
  /** Series with one value per sector, stacked from the center out. */
  readonly series = input.required<readonly CyrChartSeries[]>();
  /** Hole in the middle as a share of the radius. */
  readonly innerRadius = input(0.22, { transform: numberAttribute });
  /** Gap between sectors, in degrees. */
  readonly padAngle = input(2, { transform: numberAttribute });
  readonly cornerRadius = input(3, { transform: numberAttribute });
  /** Value at the edge. Default: a round value over the largest total. */
  readonly max = input<number | undefined>(undefined);
  readonly levels = input(4, { transform: numberAttribute });
  /** Text in the hole: a big value and a label under it. Default: the total of the active sector. */
  readonly centerValue = input<string | undefined>(undefined);
  readonly centerLabel = input<string | undefined>(undefined);
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);

  private readonly items = computed(() =>
    this.series().map((series, index) => ({
      source: series,
      index,
      color: cyrSafeColor(series.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length],
      values: series.data.map((value) => finite(typeof value === 'object' ? value?.y : value) ?? 0),
    })),
  );

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() => this.items().map((item) => ({ name: item.source.name, color: item.color })));
  protected readonly navigable = computed(() => this.labels().map((_, i) => i));

  private totalAt(index: number): number {
    return this.items().reduce((sum, item) => sum + (this.isVisible(item.index) ? Math.max(0, item.values[index] ?? 0) : 0), 0);
  }

  private readonly top = computed(() => {
    const configured = finite(this.max());
    if (configured !== null && configured > 0) {
      return configured;
    }
    return valueDomain(0, extent(this.labels().map((_, i) => this.totalAt(i)))?.[1] ?? 0, this.levels()).domain[1];
  });
  private readonly digits = computed(() => stepDigits(this.top() / Math.max(1, this.levels())));

  private valueText(value: number): string {
    return this.format(value, this.valueFormat(), this.digits());
  }

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const labels = this.labels();
    const count = Math.max(1, labels.length);
    const step = (Math.PI * 2) / count;
    const widest = Math.max(0, ...labels.map((label) => label.length * 6.8));
    const radius = Math.max(24, Math.min(width / 2 - Math.min(widest, width / 4) - 16, height / 2 - 24));
    const cx = width / 2;
    const cy = height / 2;
    const inner = Math.max(0, Math.min(0.8, this.innerRadius())) * radius;
    const top = this.top();
    const scale = (value: number) => inner + (Math.min(value, top) / top) * (radius - inner);
    const corner = Math.max(0, this.cornerRadius());
    const pad = this.padAngle() * DEG;
    const levelCount = Math.max(1, this.levels());
    const levels = Array.from({ length: levelCount }, (_, i) => inner + ((radius - inner) * (i + 1)) / levelCount);
    const parts: { key: string; sector: number; color: string; d: string }[] = [];
    const sectors = labels.map((label, index) => {
      const start = index * step - step / 2 + pad / 2;
      const end = index * step + step / 2 - pad / 2;
      let sum = 0;
      for (const item of this.items()) {
        const value = Math.max(0, item.values[index] ?? 0);
        if (!this.isVisible(item.index) || value <= 0) {
          continue;
        }
        const r0 = scale(sum) + (sum > 0 ? 1.5 : 0);
        sum += value;
        const r1 = scale(sum);
        if (r1 - r0 > 1) {
          parts.push({ key: `${index}-${item.index}`, sector: index, color: item.color, d: sectorPath(cx, cy, r0, r1, start, end, Math.min(corner, (r1 - r0) / 4)) });
        }
      }
      const angle = index * step;
      const [labelX, labelY] = polar(cx, cy, radius + 14, angle);
      const sin = Math.sin(angle);
      return {
        index,
        label,
        labelX,
        labelY,
        anchor: Math.abs(sin) < 0.15 ? ('middle' as const) : sin > 0 ? ('start' as const) : ('end' as const),
        hit: sectorPath(cx, cy, inner, radius + 8, angle - step / 2, angle + step / 2),
        anchorPoint: polar(cx, cy, scale(sum), angle),
      };
    });
    let center: { value: string; label: string; size: number } | null = null;
    if (inner >= 28) {
      const active = this.active();
      const size = Math.max(14, Math.min(28, inner * 0.42));
      if (active !== null) {
        center = { value: this.valueText(this.totalAt(active)), label: labels[active] ?? '', size };
      } else if (this.centerValue()) {
        center = { value: this.centerValue()!, label: this.centerLabel() ?? '', size };
      }
    }
    return { width, height, cx, cy, corner, levels, parts, sectors, center };
  });

  protected readonly table = computed(() => ({
    head: ['', ...this.items().map((item) => item.source.name), this.texts().total],
    rows: this.labels().map((label, i) => [
      label,
      ...this.items().map((item) => this.valueText(item.values[i] ?? 0)),
      this.valueText(this.totalAt(i)),
    ]),
  }));

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const label = this.labels()[index];
    if (label === undefined) {
      return null;
    }
    const rows = this.items()
      .filter((item) => this.isVisible(item.index))
      .map((item) => ({ name: item.source.name, color: item.color, value: this.valueText(item.values[index] ?? 0), raw: {} }));
    rows.push({ name: this.texts().total, color: 'transparent', value: this.valueText(this.totalAt(index)), raw: {} });
    return { $implicit: label, rows, index };
  }

  protected anchorAt(index: number): { x: number; y: number } {
    const sector = this.view().sectors[index];
    return sector ? { x: sector.anchorPoint[0], y: sector.anchorPoint[1] } : { x: this.view().cx, y: this.view().cy };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const label = this.labels()[index];
    return label === undefined ? null : { index, label, value: this.totalAt(index) };
  }
}
