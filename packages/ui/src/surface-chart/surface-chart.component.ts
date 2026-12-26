import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { cyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext } from '../chart/chart.models';
import { chart3dNumberAxis, CYR_CHART_3D_BODY, CYR_CHART_3D_SCALE, CyrChart3dBase, type Chart3dColorScale } from '../chart-3d/chart-3d-base';
import type { CyrChart3dAxis, CyrSurfaceMode } from '../chart-3d/chart-3d.models';
import type { CyrChart3dDrawing } from '../chart-3d/chart-3d-renderer';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrMathErrorText } from '../math-expression/math-error-text';
import { cyrTryParseMath } from '../math-expression/math-expression';

/** The two ends of an axis, or the default ones when they are missing or are not numbers. */
const endsOf = (domain: readonly number[] | undefined, fallback: readonly [number, number]): readonly number[] =>
  domain && domain.length >= 2 && domain.every(Number.isFinite) ? domain : fallback;

interface Grid {
  readonly columns: number;
  readonly rows: number;
  readonly xs: readonly number[];
  readonly ys: readonly number[];
  /** Values row by row: z of (xs[i], ys[j]) at j * columns + i; NaN where undefined. */
  readonly z: Float64Array;
  readonly error: string | null;
}

/**
 * A surface z = f(x, y) in three dimensions, drawn with WebGL2: from a table of values, or from an
 * expression such as `sin(x) * cos(y)`. Filled with a color ramp by height, as a mesh of lines, or both.
 */
@Component({
  selector: 'cyr-surface-chart',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: cyrChartShell(CYR_CHART_3D_BODY),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrSurfaceChartComponent extends CyrChart3dBase {
  /** Heights as a table: one list per y, with a value per x. Ignored when there is an expression. */
  readonly values = input<readonly (readonly (number | null)[])[]>([]);
  /** Expression of x and y, such as `sin(x) * cos(y)`; see `cyrParseMath` for what it supports. */
  readonly expression = input('');
  /** Values of the other names of the expression, such as `{ a: 2 }`. */
  readonly variables = input<Readonly<Record<string, number>>>({});
  /** Range of x. Default: -3 to 3 for an expression, or the column numbers of the values. */
  readonly xDomain = input<readonly number[] | undefined>(undefined);
  /** Range of y. Default: -3 to 3 for an expression, or the row numbers of the values. */
  readonly yDomain = input<readonly number[] | undefined>(undefined);
  /** Cells per side when sampling an expression, from 4 to 120. */
  readonly resolution = input(40, { transform: numberAttribute });
  readonly mode = input<CyrSurfaceMode>('both');
  readonly xAxis = input<CyrChart3dAxis | undefined>(undefined);
  readonly yAxis = input<CyrChart3dAxis | undefined>(undefined);
  /** Axis of the heights: title, range (values outside it are cut) and format. */
  readonly zAxis = input<CyrChart3dAxis | undefined>(undefined);
  /** Colors of the ramp, from low to high. */
  readonly colorScale = input<readonly string[]>(CYR_CHART_3D_SCALE);
  override readonly height = input('26rem');

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() => []);

  private readonly data = computed<Grid>(() => {
    const source = this.expression().trim();
    if (source) {
      const variables = this.variables();
      const parsed = cyrTryParseMath(source, ['x', 'y', ...Object.keys(variables)]);
      const cells = Math.round(Math.max(4, Math.min(120, this.resolution())));
      const [x0, x1] = endsOf(this.xDomain(), [-3, 3]);
      const [y0, y1] = endsOf(this.yDomain(), [-3, 3]);
      const xs = Array.from({ length: cells + 1 }, (_, i) => x0 + ((x1 - x0) * i) / cells);
      const ys = Array.from({ length: cells + 1 }, (_, j) => y0 + ((y1 - y0) * j) / cells);
      const z = new Float64Array(xs.length * ys.length).fill(NaN);
      if (parsed.expression) {
        const scope: Record<string, number> = { ...variables, x: 0, y: 0 };
        ys.forEach((y, j) =>
          xs.forEach((x, i) => {
            scope['x'] = x;
            scope['y'] = y;
            const value = parsed.expression.evaluate(scope);
            z[j * xs.length + i] = Number.isFinite(value) ? value : NaN;
          }),
        );
      }
      return { columns: xs.length, rows: ys.length, xs, ys, z, error: parsed.error ? cyrMathErrorText(this.i18n.texts().math, parsed.error) : null };
    }
    const values = this.values();
    const rows = values.length;
    const columns = rows ? Math.max(...values.map((line) => line.length)) : 0;
    const [x0, x1] = endsOf(this.xDomain(), [0, Math.max(1, columns - 1)]);
    const [y0, y1] = endsOf(this.yDomain(), [0, Math.max(1, rows - 1)]);
    const xs = Array.from({ length: columns }, (_, i) => (columns > 1 ? x0 + ((x1 - x0) * i) / (columns - 1) : x0));
    const ys = Array.from({ length: rows }, (_, j) => (rows > 1 ? y0 + ((y1 - y0) * j) / (rows - 1) : y0));
    const z = new Float64Array(columns * rows).fill(NaN);
    values.forEach((line, j) =>
      line.forEach((value, i) => {
        z[j * columns + i] = value !== null && Number.isFinite(value) ? value : NaN;
      }),
    );
    return { columns, rows, xs, ys, z, error: null };
  });

  protected override readonly problem = computed(() => this.data().error);
  protected override readonly grid = computed(() => ({ columns: this.data().columns, rows: this.data().rows }));

  protected readonly navigable = computed(() => {
    const { z } = this.data();
    const out: number[] = [];
    z.forEach((value, index) => {
      if (!Number.isNaN(value)) {
        out.push(index);
      }
    });
    return out;
  });

  protected readonly axes = computed(() => {
    const { xs, ys, z } = this.data();
    const format = (value: number, style?: CyrChartFormat, digits?: number) => this.format(value, style, digits);
    const span = (values: readonly number[]) => (values.length ? [values[0], values[values.length - 1]] : []);
    return [
      chart3dNumberAxis({ min: xs[0], max: xs[xs.length - 1], ...this.xAxis() }, span(xs), 'x', format),
      chart3dNumberAxis({ min: ys[0], max: ys[ys.length - 1], ...this.yAxis() }, span(ys), 'y', format),
      chart3dNumberAxis(this.zAxis(), [...z], 'z', format),
    ] as const;
  });

  protected override readonly valueScale = computed<Chart3dColorScale | null>(() => {
    const axis = this.axes()[2];
    return this.data().z.length ? { stops: this.colorScale(), min: axis.domain[0], max: axis.domain[1], title: axis.title, label: axis.label } : null;
  });

  /** World position of each vertex: x, height, depth; NaN heights rest on the floor. */
  private readonly vertices = computed(() => {
    const { columns, rows, xs, ys, z } = this.data();
    const place = this.place();
    const [, , az] = this.axes();
    const out = new Float32Array(columns * rows * 3);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const k = j * columns + i;
        const value = z[k];
        const height = Number.isNaN(value) ? az.domain[0] : Math.max(az.domain[0], Math.min(az.domain[1], value));
        out.set([place.x(xs[i]), place.z(height), place.y(ys[j])], k * 3);
      }
    }
    return out;
  });

  protected readonly drawing = computed<CyrChart3dDrawing>(() => {
    const { columns, rows, z } = this.data();
    if (columns < 2 || rows < 2) {
      return {};
    }
    const positions = this.vertices();
    const [, , az] = this.axes();
    const span = az.domain[1] - az.domain[0] || 1;
    const stops = this.colorScale();
    const count = columns * rows;
    const colors = new Float32Array(count * 4);
    const normals = new Float32Array(count * 3);
    const at = (i: number, j: number, k: number) => positions[(j * columns + i) * 3 + k];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const k = j * columns + i;
        colors.set(this.ramp(stops, (z[k] - az.domain[0]) / span), k * 4);
        // Normal from the slopes along the two directions of the grid.
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(columns - 1, i + 1);
        const j0 = Math.max(0, j - 1);
        const j1 = Math.min(rows - 1, j + 1);
        const u = [at(i1, j, 0) - at(i0, j, 0), at(i1, j, 1) - at(i0, j, 1), at(i1, j, 2) - at(i0, j, 2)];
        const v = [at(i, j1, 0) - at(i, j0, 0), at(i, j1, 1) - at(i, j0, 1), at(i, j1, 2) - at(i, j0, 2)];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const length = Math.hypot(n[0], n[1], n[2]) || 1;
        normals.set([n[0] / length, n[1] / length, n[2] / length], k * 3);
      }
    }
    const mode = this.mode();
    const drawing: { mesh?: CyrChart3dDrawing['mesh']; lines?: CyrChart3dDrawing['lines'] } = {};
    const defined = (k: number) => !Number.isNaN(z[k]);
    if (mode !== 'wireframe') {
      const indices: number[] = [];
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < columns - 1; i++) {
          const a = j * columns + i;
          const b = a + 1;
          const c = a + columns;
          const d = c + 1;
          if (defined(a) && defined(b) && defined(c) && defined(d)) {
            indices.push(a, b, d, a, d, c);
          }
        }
      }
      drawing.mesh = { positions, normals, colors, indices: new Uint32Array(indices) };
    }
    // The mesh of lines: over a filled surface in a soft tone of the text, alone in the ramp colors.
    const ink = this.rgba('var(--color-foreground, #18181b)');
    const tone = (k: number): number[] => (mode === 'wireframe' ? [...colors.subarray(k * 4, k * 4 + 4)] : [ink[0], ink[1], ink[2], 0.22]);
    const every = mode === 'wireframe' ? 1 : Math.max(1, Math.round(Math.max(columns, rows) / 24));
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const segment = (a: number, b: number) => {
      if (defined(a) && defined(b)) {
        linePositions.push(...positions.subarray(a * 3, a * 3 + 3), ...positions.subarray(b * 3, b * 3 + 3));
        lineColors.push(...tone(a), ...tone(b));
      }
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const k = j * columns + i;
        if (i < columns - 1 && (j % every === 0 || j === rows - 1)) {
          segment(k, k + 1);
        }
        if (j < rows - 1 && (i % every === 0 || i === columns - 1)) {
          segment(k, k + columns);
        }
      }
    }
    drawing.lines = { positions: new Float32Array(linePositions), colors: new Float32Array(lineColors) };
    return drawing;
  });

  protected readonly items = computed(() => {
    const { columns, rows, z } = this.data();
    const positions = this.vertices();
    const radius = 1 / Math.max(1, columns - 1, rows - 1);
    const out = new Float32Array(columns * rows * 7);
    for (let k = 0; k < columns * rows; k++) {
      const point = positions.subarray(k * 3, k * 3 + 3);
      // A negative radius keeps the pointer off the holes.
      out.set([...point, ...point, Number.isNaN(z[k]) ? -100 : radius], k * 7);
    }
    return out;
  });

  /** The values at up to 11 by 11 points of the grid, for screen readers. */
  protected readonly table = computed(() => {
    const { columns, rows, xs, ys, z } = this.data();
    const [ax, ay, az] = this.axes();
    const pick = (count: number) => {
      const step = Math.max(1, Math.ceil((count - 1) / 10));
      const out: number[] = [];
      for (let k = 0; k < count; k += step) {
        out.push(k);
      }
      if (count > 0 && out[out.length - 1] !== count - 1) {
        out.push(count - 1);
      }
      return out;
    };
    const is = pick(columns);
    return {
      head: [`${ay.title} \\ ${ax.title}`, ...is.map((i) => ax.label(xs[i]))],
      rows: pick(rows).map((j) => [ay.label(ys[j]), ...is.map((i) => (Number.isNaN(z[j * columns + i]) ? '' : az.label(z[j * columns + i])))]),
    };
  });

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const { columns, xs, ys, z } = this.data();
    const value = z[index];
    if (value === undefined || Number.isNaN(value)) {
      return null;
    }
    const [ax, ay, az] = this.axes();
    const [r, g, b] = this.ramp(this.colorScale(), (value - az.domain[0]) / (az.domain[1] - az.domain[0] || 1));
    return {
      $implicit: `${ax.title} = ${ax.label(xs[index % columns])}, ${ay.title} = ${ay.label(ys[Math.floor(index / columns)])}`,
      index,
      rows: [{ name: az.title, color: `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`, value: az.label(value), raw: {} }],
    };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const context = this.contextAt(index);
    return context ? { index, label: context.$implicit, value: this.data().z[index] } : null;
  }
}
