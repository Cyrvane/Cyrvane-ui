import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { extent } from '../chart/chart-scale';
import { cyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext } from '../chart/chart.models';
import { chart3dNumberAxis, CYR_CHART_3D_BODY, CYR_CHART_3D_SCALE, CyrChart3dBase, type Chart3dColorScale } from '../chart-3d/chart-3d-base';
import type { CyrChart3dAxis, CyrChart3dColorBy, CyrScatter3dPoint, CyrScatter3dSeries } from '../chart-3d/chart-3d.models';
import type { CyrChart3dDrawing } from '../chart-3d/chart-3d-renderer';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrSafeColor } from '../utils/css-color';

/** Radius of a point at size 1, in world units (the floor is 2 wide). */
const BASE_RADIUS = 0.032;

interface Item {
  readonly series: number;
  readonly point: CyrScatter3dPoint;
  readonly color: string;
  /** False when a coordinate is not a number: the point keeps its place in the list, but is not drawn. */
  readonly placed: boolean;
}

/** Stands for a point of the data that is missing. */
const NOWHERE: CyrScatter3dPoint = { x: NaN, y: NaN, z: NaN };

/**
 * Points in three dimensions, drawn as shaded spheres with WebGL2. Drag to turn it, wheel or the
 * buttons to zoom; colored by series or along a ramp by their height.
 */
@Component({
  selector: 'cyr-scatter-3d-chart',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: cyrChartShell(CYR_CHART_3D_BODY),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrScatter3dChartComponent extends CyrChart3dBase {
  readonly series = input.required<readonly CyrScatter3dSeries[]>();
  readonly xAxis = input<CyrChart3dAxis | undefined>(undefined);
  readonly yAxis = input<CyrChart3dAxis | undefined>(undefined);
  readonly zAxis = input<CyrChart3dAxis | undefined>(undefined);
  /** Size of the points; 1 is the default size. */
  readonly pointSize = input(1, { transform: numberAttribute });
  readonly colorBy = input<CyrChart3dColorBy>('series');
  /** Colors of the ramp, from low to high, when the points are colored by value. */
  readonly colorScale = input<readonly string[]>(CYR_CHART_3D_SCALE);
  override readonly height = input('26rem');

  private readonly all = computed<Item[]>(() =>
    this.series().flatMap((series, index) => {
      const color = cyrSafeColor(series.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length];
      return series.data.map((given) => {
        const point = given ?? NOWHERE;
        return { series: index, point, color, placed: [point.x, point.y, point.z].every(Number.isFinite) };
      });
    }),
  );
  /** Points of the visible series, in the order of the data. */
  private readonly shown = computed(() => this.all().filter((item) => this.isVisible(item.series)));

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() =>
    this.colorBy() === 'series' ? this.series().map((series, index) => ({ name: series.name, color: cyrSafeColor(series.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length] })) : [],
  );
  protected readonly navigable = computed(() => this.shown().flatMap((item, index) => (item.placed ? [index] : [])));

  protected readonly axes = computed(() => {
    const items = this.all();
    const format = (value: number, style?: CyrChartFormat, digits?: number) => this.format(value, style, digits);
    return [
      chart3dNumberAxis(this.xAxis(), items.map((item) => item.point.x), 'x', format),
      chart3dNumberAxis(this.yAxis(), items.map((item) => item.point.y), 'y', format),
      chart3dNumberAxis(this.zAxis(), items.map((item) => item.point.z), 'z', format),
    ] as const;
  });

  private readonly radii = computed(() => {
    const largest = extent(this.all().map((item) => item.point.size))?.[1] ?? 0;
    const base = BASE_RADIUS * Math.max(0.1, this.pointSize());
    return ({ size }: CyrScatter3dPoint) => (largest > 0 && size !== undefined && Number.isFinite(size) ? base * (0.6 + 1.4 * Math.sqrt(Math.max(0, size) / largest)) : base);
  });

  protected override readonly valueScale = computed<Chart3dColorScale | null>(() => {
    if (this.colorBy() !== 'value') {
      return null;
    }
    const axis = this.axes()[2];
    return { stops: this.colorScale(), min: axis.domain[0], max: axis.domain[1], title: axis.title, label: axis.label };
  });

  protected readonly drawing = computed<CyrChart3dDrawing>(() => {
    const items = this.shown().filter((item) => item.placed);
    const place = this.place();
    const radius = this.radii();
    const [, , az] = this.axes();
    const byValue = this.colorBy() === 'value';
    const stops = this.colorScale();
    const span = az.domain[1] - az.domain[0] || 1;
    const data = new Float32Array(items.length * 10);
    items.forEach((item, i) => {
      const [x, y, z] = place.point(item.point.x, item.point.y, item.point.z);
      const r = radius(item.point);
      const color = byValue ? this.ramp(stops, (item.point.z - az.domain[0]) / span) : this.rgba(item.color);
      data.set([x, y, z, r, r, r, ...color], i * 10);
    });
    return { instances: { shape: 'sphere', data, count: items.length } };
  });

  protected readonly items = computed(() => {
    const items = this.shown();
    const place = this.place();
    const radius = this.radii();
    const out = new Float32Array(items.length * 7);
    items.forEach((item, i) => {
      const point = item.placed ? place.point(item.point.x, item.point.y, item.point.z) : [0, 0, 0];
      // A negative radius keeps the pointer off a point that is not drawn.
      out.set([...point, ...point, item.placed ? radius(item.point) : -100], i * 7);
    });
    return out;
  });

  protected readonly table = computed(() => {
    const [ax, ay, az] = this.axes();
    const several = this.series().length > 1;
    return {
      head: [several ? this.texts().group : '', ax.title, ay.title, az.title],
      rows: this.shown().map((item) => [
        item.point.label ?? this.series()[item.series].name,
        ax.label(item.point.x),
        ay.label(item.point.y),
        az.label(item.point.z),
      ]),
    };
  });

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const item = this.shown()[index];
    if (!item?.placed) {
      return null;
    }
    const [ax, ay, az] = this.axes();
    const series = this.series()[item.series];
    const color = this.colorBy() === 'value' ? this.colorAtValue(item.point.z) : item.color;
    const rows = [
      { name: ax.title, color, value: ax.label(item.point.x) },
      { name: ay.title, color, value: ay.label(item.point.y) },
      { name: az.title, color, value: az.label(item.point.z) },
    ];
    if (item.point.size !== undefined && Number.isFinite(item.point.size)) {
      rows.push({ name: this.texts().size, color, value: this.format(item.point.size, undefined) });
    }
    return {
      $implicit: item.point.label ? `${item.point.label} · ${series.name}` : series.name,
      index,
      rows: rows.map((row, i) => ({ ...row, raw: i === rows.length - 1 ? { details: item.point.details } : {} })),
    };
  }

  /** CSS color of a height on the ramp, for the tooltip swatch. */
  private colorAtValue(value: number): string {
    const [, , az] = this.axes();
    const [r, g, b] = this.ramp(this.colorScale(), (value - az.domain[0]) / (az.domain[1] - az.domain[0] || 1));
    return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const item = this.shown()[index];
    return item ? { index, label: item.point.label ?? this.series()[item.series].name, value: item.point.z } : null;
  }
}
