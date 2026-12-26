import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { cyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext } from '../chart/chart.models';
import {
  chart3dCategoryAxis,
  chart3dNumberAxis,
  CYR_CHART_3D_BODY,
  CYR_CHART_3D_SCALE,
  CyrChart3dBase,
  type Chart3dColorScale,
} from '../chart-3d/chart-3d-base';
import type { CyrChart3dAxis, CyrChart3dColorBy } from '../chart-3d/chart-3d.models';
import type { CyrChart3dDrawing } from '../chart-3d/chart-3d-renderer';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';

interface Bar {
  /** Position in the grid: row * columns + column. */
  readonly index: number;
  readonly row: number;
  readonly column: number;
  readonly value: number;
}

/**
 * A grid of bars in three dimensions: one per column and row of a table of values, drawn with
 * WebGL2. Colored along a ramp by their height, or by row with a legend that hides rows.
 */
@Component({
  selector: 'cyr-bar-3d-chart',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: cyrChartShell(CYR_CHART_3D_BODY),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrBar3dChartComponent extends CyrChart3dBase {
  /** Names along the width. */
  readonly columns = input.required<readonly string[]>();
  /** Names along the depth, from front to back. */
  readonly rows = input.required<readonly string[]>();
  /** One list per row, with a value per column; null leaves the cell empty. */
  readonly values = input.required<readonly (readonly (number | null)[])[]>();
  /** Title of the columns axis. */
  readonly columnsTitle = input('');
  /** Title of the rows axis. */
  readonly rowsTitle = input('');
  /** Axis of the values: title, range and format. */
  readonly valueAxis = input<CyrChart3dAxis | undefined>(undefined);
  readonly colorBy = input<CyrChart3dColorBy>('value');
  /** Colors of the ramp, from low to high, when the bars are colored by value. */
  readonly colorScale = input<readonly string[]>(CYR_CHART_3D_SCALE);
  /** Share of each cell the bar takes, from 0.2 to 1. */
  readonly barSize = input(0.7, { transform: numberAttribute });
  override readonly height = input('26rem');

  private rowColor(row: number): string {
    return CYR_CHART_PALETTE[row % CYR_CHART_PALETTE.length];
  }

  private readonly bars = computed<Bar[]>(() => {
    const columns = this.columns().length;
    const out: Bar[] = [];
    this.values().forEach((line, row) => {
      if (row >= this.rows().length) {
        return;
      }
      line?.forEach((value, column) => {
        if (column < columns && value !== null && Number.isFinite(value) && this.isVisible(row)) {
          out.push({ index: row * columns + column, row, column, value });
        }
      });
    });
    return out;
  });

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() =>
    this.colorBy() === 'series' ? this.rows().map((name, row) => ({ name, color: this.rowColor(row) })) : [],
  );
  protected readonly navigable = computed(() => this.bars().map((_, i) => i));

  protected readonly axes = computed(() => {
    const values = this.values().flat();
    const format = (value: number, style?: CyrChartFormat, digits?: number) => this.format(value, style, digits);
    // Bars stand on zero, so zero is always in the range; with nothing else in it, it goes up to 1.
    const flat = !values.some((value) => value && Number.isFinite(value));
    const range = chart3dNumberAxis(this.valueAxis(), [...values, 0, flat ? 1 : 0], this.texts().value, format);
    return [chart3dCategoryAxis(this.columns(), this.columnsTitle()), chart3dCategoryAxis(this.rows(), this.rowsTitle()), range] as const;
  });

  protected override readonly valueScale = computed<Chart3dColorScale | null>(() => {
    if (this.colorBy() !== 'value') {
      return null;
    }
    const axis = this.axes()[2];
    return { stops: this.colorScale(), min: axis.domain[0], max: axis.domain[1], title: axis.title, label: axis.label };
  });

  /** Half the width of a bar, in world units. */
  private readonly half = computed(() => {
    const cell = 2 / Math.max(1, this.columns().length, this.rows().length);
    return (cell * Math.max(0.2, Math.min(1, this.barSize()))) / 2;
  });

  /** Base and top of a bar in world units. */
  private ends(bar: Bar): { x: number; z: number; base: number; top: number } {
    const place = this.place();
    const axis = this.axes()[2];
    const zero = Math.max(axis.domain[0], Math.min(axis.domain[1], 0));
    return { x: place.x(bar.column), z: place.y(bar.row), base: place.z(zero), top: place.z(Math.max(axis.domain[0], Math.min(axis.domain[1], bar.value))) };
  }

  protected readonly drawing = computed<CyrChart3dDrawing>(() => {
    const bars = this.bars();
    const half = this.half();
    const axis = this.axes()[2];
    const span = axis.domain[1] - axis.domain[0] || 1;
    const byValue = this.colorBy() === 'value';
    const stops = this.colorScale();
    const data = new Float32Array(bars.length * 10);
    bars.forEach((bar, i) => {
      const { x, z, base, top } = this.ends(bar);
      // A sliver for a zero, so the cell still shows.
      const height = Math.max(0.004, Math.abs(top - base));
      const color = byValue ? this.ramp(stops, (bar.value - axis.domain[0]) / span) : this.rgba(this.rowColor(bar.row));
      data.set([x, Math.min(base, top) + height / 2, z, half * 2, height, half * 2, ...color], i * 10);
    });
    return { instances: { shape: 'box', data, count: bars.length } };
  });

  protected readonly items = computed(() => {
    const bars = this.bars();
    const half = this.half();
    const out = new Float32Array(bars.length * 7);
    bars.forEach((bar, i) => {
      const { x, z, base, top } = this.ends(bar);
      out.set([x, base, z, x, top, z, half], i * 7);
    });
    return out;
  });

  protected readonly table = computed(() => ({
    head: [this.rowsTitle(), ...this.columns()],
    rows: this.rows()
      .map((name, row) => ({ name, row }))
      .filter(({ row }) => this.isVisible(row))
      .map(({ name, row }) => [name, ...this.columns().map((_, column) => {
        const value = this.values()[row]?.[column];
        return value === null || value === undefined ? '' : this.axes()[2].label(value);
      })]),
  }));

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const bar = this.bars()[index];
    if (!bar) {
      return null;
    }
    const axis = this.axes()[2];
    const [r, g, b] = this.colorBy() === 'value' ? this.ramp(this.colorScale(), (bar.value - axis.domain[0]) / (axis.domain[1] - axis.domain[0] || 1)) : [0, 0, 0];
    const color = this.colorBy() === 'value' ? `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})` : this.rowColor(bar.row);
    return {
      $implicit: `${this.rows()[bar.row]} · ${this.columns()[bar.column]}`,
      index,
      rows: [{ name: axis.title, color, value: axis.label(bar.value), raw: {} }],
    };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const bar = this.bars()[index];
    return bar ? { index: bar.index, label: `${this.rows()[bar.row]} · ${this.columns()[bar.column]}`, value: bar.value } : null;
  }
}
