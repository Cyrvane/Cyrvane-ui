import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { linearScale, niceStep } from '../chart/chart-scale';
import { cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartDash, CyrChartItemEvent, CyrChartTooltipContext } from '../chart/chart.models';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrMathErrorText } from '../math-expression/math-error-text';
import { cyrTryParseMath } from '../math-expression/math-expression';

/** A function of x to draw. */
export interface CyrPlotFunction {
  /** Expression of x, such as `x^2 - 2x`, or a function. */
  readonly expression: string | ((x: number) => number);
  /** Name in the legend and the tooltip. Default: `y = ` and the expression. */
  readonly name?: string;
  readonly color?: string;
  readonly dash?: CyrChartDash;
  /** Shades the area between the curve and the x axis: all of it, or from a to b, as an integral. */
  readonly fill?: boolean | readonly [number, number];
}

/** A marked point, such as a root or an intersection. */
export interface CyrPlotPoint {
  readonly x: number;
  readonly y: number;
  readonly label?: string;
  readonly color?: string;
}

/** The visible ranges of the plot. */
export interface CyrPlotView {
  readonly xDomain: readonly [number, number];
  readonly yDomain: readonly [number, number];
}

const DASHES: Record<CyrChartDash, string | null> = { solid: null, dashed: '7 5', dotted: '1.5 4' };
const fixed = (value: number) => Math.round(value * 10) / 10;

/** First two values of a range written as a list, or the fallback when they are not usable. */
function pair(range: readonly number[], fallback: readonly [number, number]): readonly [number, number] {
  const [a, b] = range;
  return Number.isFinite(a) && Number.isFinite(b) && a !== b ? [Math.min(a, b), Math.max(a, b)] : fallback;
}

/**
 * The round values of a range, one step apart, at most `limit`. Each one comes from its position, not from a
 * running sum: with a step smaller than what a number that large can hold, a sum would never reach the end.
 */
function gridValues(range: readonly [number, number], step: number, limit: number): number[] {
  const digits = Math.min(100, Math.max(0, -Math.floor(Math.log10(step)) + 2));
  const start = Math.ceil(range[0] / step) * step;
  const values: number[] = [];
  for (let i = 0; i < limit; i++) {
    const value = start + i * step;
    if (!(value <= range[1] + step * 1e-6)) {
      break;
    }
    const round = Number(value.toFixed(digits));
    // Steps that small give the same number several times; it is one line of the grid.
    if (round !== values[values.length - 1]) {
      values.push(round);
    }
  }
  return values;
}

interface Curve {
  readonly index: number;
  readonly name: string;
  readonly color: string;
  readonly dash: string | null;
  readonly evaluate: ((x: number) => number) | null;
  readonly fill?: boolean | readonly [number, number];
  readonly error: string | null;
}

/**
 * Plots functions of x on a grid with axes through the origin: drag to move, wheel or buttons to
 * zoom, and a cursor that reads the value of every function, also with the keyboard.
 */
@Component({
  selector: 'cyr-function-plot',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: cyrChartShell(`
    <svg
      class="block size-full touch-none select-none"
      [class.cursor-grab]="!dragging()"
      [class.cursor-grabbing]="dragging()"
      [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height"
      aria-hidden="true"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerUp($event)"
      (pointerleave)="onPointerLeave()"
      (wheel)="onWheel($event)"
    >
      <defs>
        <clipPath [id]="id + '-clip'">
          <rect x="0" y="0" [attr.width]="view().width" [attr.height]="view().height" />
        </clipPath>
      </defs>
      @if (grid()) {
        <path [attr.d]="view().minor" class="stroke-border" stroke-width="1" opacity="0.45" fill="none" />
        <path [attr.d]="view().major" class="stroke-border" stroke-width="1" fill="none" />
      }
      <path [attr.d]="view().axes" class="stroke-muted-foreground" stroke-width="1.25" fill="none" />
      <g [attr.clip-path]="'url(#' + id + '-clip)'">
        @for (curve of plotted(); track curve.index) {
          @if (curve.area) {
            <path [attr.d]="curve.area" [attr.fill]="curve.color" fill-opacity="0.16" stroke="none" />
          }
          <path
            [attr.d]="curve.path"
            [attr.stroke]="curve.color"
            [attr.stroke-dasharray]="curve.dash"
            stroke-width="2.25"
            stroke-linejoin="round"
            stroke-linecap="round"
            fill="none"
          />
        }
        @for (point of marks(); track $index) {
          <circle [attr.cx]="point.x" [attr.cy]="point.y" r="4.5" [attr.fill]="point.color" class="stroke-background" stroke-width="2" />
          @if (point.label) {
            <text
              class="fill-foreground text-[11px] font-medium [paint-order:stroke]"
              stroke="var(--color-background)"
              stroke-width="3"
              stroke-linejoin="round"
              [attr.x]="point.x + 8"
              [attr.y]="point.y - 8"
            >{{ point.label }}</text>
          }
        }
        @if (cursor(); as c) {
          <line [attr.x1]="c.x" [attr.x2]="c.x" y1="0" [attr.y2]="view().height" class="stroke-muted-foreground" stroke-width="1" stroke-dasharray="3 3" />
          @for (dot of c.dots; track dot.index) {
            <circle [attr.cx]="c.x" [attr.cy]="dot.y" r="4.5" [attr.fill]="dot.color" class="stroke-background" stroke-width="2" />
          }
        }
      </g>
      @for (tick of view().xTicks; track tick.value) {
        <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="tick.at" [attr.y]="view().xLabelY" text-anchor="middle">{{ tick.text }}</text>
      }
      @for (tick of view().yTicks; track tick.value) {
        <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="view().yLabelX" [attr.y]="tick.at" text-anchor="end" dominant-baseline="central">{{ tick.text }}</text>
      }
    </svg>
    <div class="absolute start-2 top-2 flex gap-1">
      <button type="button" [class]="toolClasses" [attr.aria-label]="plotTexts().zoomIn" [title]="plotTexts().zoomIn" (click)="zoomBy(1 / 1.25)">
        <cyr-builtin-icon icon="plus" sizeClass="size-3.5" />
      </button>
      <button type="button" [class]="toolClasses" [attr.aria-label]="plotTexts().zoomOut" [title]="plotTexts().zoomOut" (click)="zoomBy(1.25)">
        <cyr-builtin-icon icon="minus" sizeClass="size-3.5" />
      </button>
      <button type="button" [class]="toolClasses" [attr.aria-label]="plotTexts().reset" [title]="plotTexts().reset" (click)="resetView()">
        <cyr-builtin-icon icon="refresh" sizeClass="size-3.5" />
      </button>
    </div>
    <div class="absolute inset-x-2 bottom-2" role="status">
      @if (errors().length > 0) {
        <ul class="m-0 flex list-none flex-col gap-1 p-0">
          @for (error of errors(); track error.index) {
            <li class="w-fit rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground shadow-sm">
              <span class="font-semibold">{{ error.name }}</span>: {{ error.text }}
            </li>
          }
        </ul>
      }
    </div>
  `),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrFunctionPlotComponent extends CyrChartShell {
  readonly functions = input.required<readonly CyrPlotFunction[]>();
  /** Values of the other names used by the expressions, such as `{ a: 2 }`. */
  readonly variables = input<Readonly<Record<string, number>>>({});
  /** Starting range of x. */
  readonly xDomain = input<readonly number[]>([-10, 10]);
  /** Starting range of y. Default: centered on 0, with the same units as x. */
  readonly yDomain = input<readonly number[] | undefined>(undefined);
  /** Marked points, such as roots or intersections. */
  readonly points = input<readonly CyrPlotPoint[]>([]);
  /** Shows the grid lines. */
  readonly grid = input(true, { transform: booleanAttribute });
  override readonly height = input('24rem');
  /** The visible ranges, after the user moves or zooms the plot. */
  readonly viewChange = output<CyrPlotView>();

  protected readonly plotTexts = computed(() => this.i18n.texts().functionPlot);
  protected override readonly texts = computed(() => ({ ...this.i18n.texts().chart, hint: this.i18n.texts().functionPlot.hint }));
  protected readonly toolClasses =
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-border bg-background/85 text-foreground shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring';
  protected readonly dragging = signal(false);
  /** x of the cursor that reads the functions, or null. */
  private readonly cursorX = signal<number | null>(null);
  private drag: { id: number; x: number; y: number; moved: boolean } | null = null;

  /** Ranges set by moving or zooming; y null keeps the same units as x. */
  private readonly ranges = linkedSignal<{ x: readonly [number, number]; y: readonly [number, number] | null }>(() => ({ x: pair(this.xDomain(), [-10, 10]), y: this.yDomain() ? pair(this.yDomain()!, [-10, 10]) : null }));

  private readonly curves = computed<Curve[]>(() => {
    const variables = this.variables();
    const names = ['x', ...Object.keys(variables)];
    return this.functions().map((fn, index) => {
      const color = fn.color ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length];
      const base = { index, color, dash: DASHES[fn.dash ?? 'solid'], fill: fn.fill };
      if (typeof fn.expression === 'function') {
        return { ...base, name: fn.name ?? `f${index + 1}`, evaluate: fn.expression, error: null };
      }
      const parsed = cyrTryParseMath(fn.expression, names);
      const name = fn.name ?? `y = ${fn.expression}`;
      if (!parsed.expression) {
        return { ...base, name, evaluate: null, error: cyrMathErrorText(this.i18n.texts().math, parsed.error) };
      }
      const expression = parsed.expression;
      const scope: Record<string, number> = { ...variables, x: 0 };
      return {
        ...base,
        name,
        error: null,
        evaluate: (x: number) => {
          scope['x'] = x;
          return expression.evaluate(scope);
        },
      };
    });
  });

  protected readonly errors = computed(() => this.curves().filter((curve) => curve.error).map((curve) => ({ index: curve.index, name: curve.name, color: curve.color, text: curve.error! })));

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() =>
    this.curves().map((curve) => ({ name: curve.name, color: curve.color, line: true, dash: curve.dash ?? undefined })),
  );
  /** The cursor is the only item: arrows move it along x. */
  protected readonly navigable = computed(() => [0]);

  /** Ranges in data units and the scales to pixels. */
  private readonly scales = computed(() => {
    const { width, height } = this.size();
    const { x, y } = this.ranges();
    const half = ((x[1] - x[0]) / Math.max(1, width)) * height / 2;
    const yRange: readonly [number, number] = y ?? [-half, half];
    return { width, height, x, y: yRange, sx: linearScale(x, [0, width]), sy: linearScale(yRange, [height, 0]) };
  });

  protected readonly view = computed(() => {
    const { width, height, x, y, sx, sy } = this.scales();
    const stepX = niceStep(x[1] - x[0], Math.max(2, width / 90));
    const stepY = niceStep(y[1] - y[0], Math.max(2, height / 64));
    const minorOf = (step: number) => {
      const lead = Math.round(step / Math.pow(10, Math.floor(Math.log10(step))));
      return step / (lead === 2 ? 4 : 5);
    };
    const values = (range: readonly [number, number], step: number) => gridValues(range, step, 400);
    const lines = (xs: number[], ys: number[]) =>
      xs.map((v) => `M${fixed(sx(v))},0V${height}`).join('') + ys.map((v) => `M0,${fixed(sy(v))}H${width}`).join('');
    const majorX = values(x, stepX);
    const majorY = values(y, stepY);
    // The axes go through the origin, or along the nearest edge when it is out of view.
    const axisY = Math.max(0, Math.min(height, sy(0)));
    const axisX = Math.max(0, Math.min(width, sx(0)));
    const xLabelY = Math.min(height - 6, Math.max(14, axisY + 15));
    const yLabelX = Math.max(30, Math.min(width - 4, axisX - 6));
    const format = (value: number) => this.format(value, { maximumFractionDigits: 6 });
    return {
      width,
      height,
      minor: lines(values(x, minorOf(stepX)), values(y, minorOf(stepY))),
      major: lines(majorX, majorY),
      axes: `M0,${fixed(axisY)}H${width}M${fixed(axisX)},0V${height}`,
      xLabelY,
      yLabelX,
      xTicks: majorX.filter((v) => v !== 0 && sx(v) > 12 && sx(v) < width - 12).map((v) => ({ value: v, at: sx(v), text: format(v) })),
      yTicks: majorY.filter((v) => v !== 0 && sy(v) > 10 && sy(v) < height - 10).map((v) => ({ value: v, at: sy(v), text: format(v) })),
      /** Step of the keyboard cursor: one minor division of the grid. */
      step: minorOf(stepX),
    };
  });

  /** Paths of the visible curves, broken where they jump (poles such as tan at π/2) or are undefined. */
  protected readonly plotted = computed(() => {
    const { width, height, x, sx, sy } = this.scales();
    const samples = Math.max(64, Math.round(width * 1.5));
    const clampY = (v: number) => Math.max(-height, Math.min(height * 2, v));
    const base = Math.max(0, Math.min(height, sy(0)));
    return this.curves()
      .filter((curve) => curve.evaluate && this.isVisible(curve.index))
      .map((curve) => {
        const f = curve.evaluate!;
        const runs: [number, number][][] = [];
        let run: [number, number][] = [];
        let last: { x: number; y: number } | null = null;
        for (let i = 0; i <= samples; i++) {
          const xv = x[0] + ((x[1] - x[0]) * i) / samples;
          const yv = f(xv);
          if (!Number.isFinite(yv)) {
            if (run.length) runs.push(run);
            run = [];
            last = null;
            continue;
          }
          const px = sx(xv);
          const py = sy(yv);
          if (last && Math.abs(py - last.y) > height * 0.5) {
            // A big step: a pole if the middle value is not between both ends.
            const mid = sy(f((xv + last.x) / 2));
            const low = Math.min(py, last.y) - 2;
            const high = Math.max(py, last.y) + 2;
            if (!Number.isFinite(mid) || mid < low || mid > high) {
              if (run.length) runs.push(run);
              run = [];
            }
          }
          run.push([px, clampY(py)]);
          last = { x: xv, y: py };
        }
        if (run.length) runs.push(run);
        const path = runs.map((points) => points.map(([px, py], i) => `${i ? 'L' : 'M'}${fixed(px)},${fixed(py)}`).join('')).join('');
        let area = '';
        if (curve.fill) {
          const [a, b] = curve.fill === true ? [-Infinity, Infinity] : [Math.min(...curve.fill), Math.max(...curve.fill)];
          const [pa, pb] = [sx(Math.max(a, x[0])), sx(Math.min(b, x[1]))];
          area = runs
            .map((points) => points.filter(([px]) => px >= pa - 0.01 && px <= pb + 0.01))
            .filter((points) => points.length > 1)
            .map((points) => `M${fixed(points[0][0])},${fixed(base)}` + points.map(([px, py]) => `L${fixed(px)},${fixed(py)}`).join('') + `L${fixed(points[points.length - 1][0])},${fixed(base)}Z`)
            .join('');
        }
        return { index: curve.index, color: curve.color, dash: curve.dash, path, area };
      });
  });

  protected readonly marks = computed(() => {
    const { sx, sy } = this.scales();
    return this.points().map((point, i) => ({ x: sx(point.x), y: sy(point.y), label: point.label, color: point.color ?? 'var(--color-foreground)', index: i }));
  });

  /** Values of the visible functions at x. */
  private valuesAt(x: number) {
    return this.curves()
      .filter((curve) => curve.evaluate && this.isVisible(curve.index))
      .map((curve) => ({ curve, y: curve.evaluate!(x) }));
  }

  protected readonly cursor = computed(() => {
    const x = this.cursorX();
    if (x === null || this.active() === null) {
      return null;
    }
    const { sx, sy, height } = this.scales();
    return {
      x: sx(x),
      dots: this.valuesAt(x)
        .filter(({ y }) => Number.isFinite(y) && sy(y) >= -10 && sy(y) <= height + 10)
        .map(({ curve, y }) => ({ index: curve.index, color: curve.color, y: sy(y) })),
    };
  });

  protected readonly table = computed(() => {
    const { x } = this.scales();
    const xs = gridValues(x, niceStep(x[1] - x[0], 10), 21);
    const curves = this.curves().filter((curve) => curve.evaluate && this.isVisible(curve.index));
    return {
      head: ['x', ...curves.map((curve) => curve.name)],
      rows: xs.map((xv) => [this.format(xv, undefined), ...curves.map((curve) => this.formatValue(curve.evaluate!(xv)))]),
    };
  });

  private formatValue(value: number): string {
    return Number.isFinite(value) ? this.format(value, { maximumFractionDigits: 4 }) : '—';
  }

  protected contextAt(): CyrChartTooltipContext | null {
    const x = this.cursorX();
    if (x === null) {
      return null;
    }
    return {
      $implicit: `x = ${this.format(x, { maximumFractionDigits: 4 })}`,
      index: 0,
      rows: this.valuesAt(x).map(({ curve, y }) => ({ name: curve.name, color: curve.color, value: this.formatValue(y), raw: {} })),
    };
  }

  protected anchorAt(): { x: number; y: number } {
    const { sx, sy, height } = this.scales();
    const x = this.cursorX() ?? 0;
    const first = this.valuesAt(x).find(({ y }) => Number.isFinite(y));
    return { x: sx(x), y: first ? Math.max(0, Math.min(height, sy(first.y))) : height / 2 };
  }

  protected itemEvent(): CyrChartItemEvent | null {
    const x = this.cursorX();
    const first = x === null ? undefined : this.valuesAt(x)[0];
    return x === null || !first ? null : { index: first.curve.index, label: first.curve.name, value: first.y };
  }

  private setRanges(x: readonly [number, number], y: readonly [number, number]): void {
    this.ranges.set({ x, y });
    this.viewChange.emit({ xDomain: x, yDomain: y });
  }

  /** Zooms around a point of the data (the middle by default); below 1 gets closer. */
  zoomBy(factor: number, at?: { x: number; y: number }): void {
    const { x, y } = this.scales();
    const cx = at?.x ?? (x[0] + x[1]) / 2;
    const cy = at?.y ?? (y[0] + y[1]) / 2;
    const scale = (range: readonly [number, number], c: number): [number, number] => [c - (c - range[0]) * factor, c + (range[1] - c) * factor];
    const nextX = scale(x, cx);
    // Keeps the view between a very close and a very far zoom.
    const span = nextX[1] - nextX[0];
    if (span < 1e-6 || span > 1e7) {
      return;
    }
    this.setRanges(nextX, scale(y, cy));
  }

  /** Moves the view by a share of its size. */
  panBy(dx: number, dy: number): void {
    const { x, y } = this.scales();
    const ox = (x[1] - x[0]) * dx;
    const oy = (y[1] - y[0]) * dy;
    this.setRanges([x[0] + ox, x[1] + ox], [y[0] + oy, y[1] + oy]);
  }

  /** Back to the starting ranges. */
  resetView(): void {
    this.ranges.set({ x: pair(this.xDomain(), [-10, 10]), y: this.yDomain() ? pair(this.yDomain()!, [-10, 10]) : null });
    const { x, y } = this.scales();
    this.viewChange.emit({ xDomain: x, yDomain: y });
  }

  private local(event: PointerEvent | WheelEvent): { px: number; py: number } {
    const rect = (event.currentTarget as Element).getBoundingClientRect();
    return { px: event.clientX - rect.left, py: event.clientY - rect.top };
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    const { width, height } = this.scales();
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) {
        return;
      }
      if (!drag.moved) {
        drag.moved = true;
        this.dragging.set(true);
        this.clearActive();
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
      this.panBy(-dx / width, dy / height);
      return;
    }
    const { px } = this.local(event);
    this.cursorX.set(this.scales().sx.domain[0] + (px / width) * (this.scales().x[1] - this.scales().x[0]));
    this.hover(0, event);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.drag?.id === event.pointerId) {
      const moved = this.drag.moved;
      this.drag = null;
      this.dragging.set(false);
      if (!moved && event.type === 'pointerup' && this.cursorX() !== null) {
        this.select(0);
      }
    }
  }

  protected onPointerLeave(): void {
    if (!this.drag) {
      this.clearActive();
    }
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    const { width, height, x, y } = this.scales();
    const { px, py } = this.local(event);
    this.zoomBy(Math.exp(event.deltaY * 0.0015), { x: x[0] + (px / width) * (x[1] - x[0]), y: y[1] - (py / height) * (y[1] - y[0]) });
  }

  protected override onFocus(): void {
    const { x } = this.scales();
    this.pointer.set(null);
    this.cursorX.set(0 >= x[0] && 0 <= x[1] ? 0 : (x[0] + x[1]) / 2);
    this.active.set(0);
  }

  protected override clearActive(): void {
    super.clearActive();
    this.cursorX.set(null);
  }

  protected override onKeydown(event: KeyboardEvent): void {
    // Ctrl and Cmd with +, - or 0 zoom the page, and Alt with an arrow goes back: they are not for the plot.
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const { x } = this.scales();
    const step = this.view().step;
    const pans: Record<string, [number, number]> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
    const zooms: Record<string, number> = { '+': 1 / 1.25, '=': 1 / 1.25, '-': 1.25, _: 1.25 };
    let handled = true;
    if (event.shiftKey && pans[event.key]) {
      this.panBy(...pans[event.key]);
    } else if (zooms[event.key]) {
      this.zoomBy(zooms[event.key]);
    } else if (event.key === '0') {
      this.resetView();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
      const current = this.cursorX() ?? 0;
      const next =
        event.key === 'Home' ? x[0] : event.key === 'End' ? x[1] : Math.round((current + (event.key === 'ArrowRight' ? step : -step)) / step) * step;
      this.pointer.set(null);
      this.cursorX.set(Math.max(x[0], Math.min(x[1], next)));
      this.active.set(0);
    } else if (event.key === 'Escape' && (this.active() !== null || this.cursorX() !== null)) {
      this.clearActive();
    } else if (event.key === 'Enter' && this.cursorX() !== null) {
      this.select(0);
    } else {
      handled = false;
    }
    if (handled) {
      event.preventDefault();
    }
  }
}
