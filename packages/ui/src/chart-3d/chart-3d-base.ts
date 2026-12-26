import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
  untracked,
  viewChild,
  type Signal,
} from '@angular/core';
import { axisDigits, extent, finite, niceDomain, ticksWithin } from '../chart/chart-scale';
import { CyrChartShell } from '../chart/chart-shell';
import type { CyrChartFormat } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';
import { GlContextLost } from '../viewer-3d/gl-context';
import { lookAt, multiply, perspective, type Mat4, type Vec3 } from '../viewer-3d/math';
import type { CyrChart3dAxis } from './chart-3d.models';
import { CyrChart3dRenderer, type CyrChart3dDrawing, type CyrChart3dLines } from './chart-3d-renderer';

const DEG = Math.PI / 180;
/** Half height of the box; its floor is 2 by 2. */
export const CYR_CHART_3D_HEIGHT = 0.8;
const H = CYR_CHART_3D_HEIGHT;
const FOV = 30 * DEG;
const MIN_PITCH = 2 * DEG;
const MAX_PITCH = 88 * DEG;

/** Default ramp of the charts colored by value: blue, teal, green, amber, orange. */
export const CYR_CHART_3D_SCALE: readonly string[] = [
  'var(--ui-chart-7, var(--chart-7, #3f78c9))',
  'var(--ui-chart-2, var(--chart-2, #1d8296))',
  'var(--ui-chart-5, var(--chart-5, #3f9061))',
  'var(--ui-chart-3, var(--chart-3, #b0862a))',
  // The warm end of the ramp: `--chart-1` is the primary color by default, which can be gray.
  'var(--ui-chart-1, #e0560f)',
];

export type Rgba = [number, number, number, number];

/** An axis as the base draws it: domain, ticks and how to write them. */
export interface Chart3dAxisView {
  readonly title: string;
  readonly domain: readonly [number, number];
  readonly ticks: readonly number[];
  readonly label: (value: number) => string;
}

/** Color ramp shown as a legend at the end of the drawing. */
export interface Chart3dColorScale {
  readonly stops: readonly string[];
  readonly min: number;
  readonly max: number;
  readonly title: string;
  readonly label: (value: number) => string;
}

export interface Chart3dLabel {
  readonly key: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  /** How the text sits on its point: centered, or ending or starting there. */
  readonly align: 'center' | 'end' | 'start';
  readonly title: boolean;
}

/**
 * Body of the 3D charts, inside the chart frame: the canvas, the axis texts over it, the ring of
 * the active item, the color legend and the view buttons.
 */
export const CYR_CHART_3D_BODY = `
  <div
    class="absolute inset-0 touch-none select-none"
    [class.cursor-grab]="!dragging()"
    [class.cursor-grabbing]="dragging()"
    (pointerdown)="onPointerDown($event)"
    (pointermove)="onPointerMove($event)"
    (pointerup)="onPointerUp($event)"
    (pointercancel)="onPointerUp($event)"
    (pointerleave)="onPointerLeave()"
    (click)="onClick($event)"
    (wheel)="onWheel($event)"
  >
    <canvas #canvas class="block size-full" aria-hidden="true"></canvas>
  </div>
  <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    @for (label of labels(); track label.key) {
      <span
        class="absolute whitespace-nowrap tabular-nums leading-none"
        [class]="label.title ? 'text-xs font-semibold text-foreground' : 'text-[11px] text-muted-foreground'"
        [style.left.px]="label.x"
        [style.top.px]="label.y"
        [style.transform]="label.align === 'center' ? 'translate(-50%, -50%)' : label.align === 'end' ? 'translate(-100%, -50%)' : 'translate(0, -50%)'"
      >{{ label.text }}</span>
    }
    @if (ring(); as ring) {
      <span
        class="absolute rounded-full border-2 border-foreground shadow-[0_0_0_2px_var(--color-background)]"
        [style.left.px]="ring.x - ring.r"
        [style.top.px]="ring.y - ring.r"
        [style.width.px]="ring.r * 2"
        [style.height.px]="ring.r * 2"
      ></span>
    }
    @if (colorLegend(); as legend) {
      <div class="absolute end-2 top-1/2 flex -translate-y-1/2 flex-col items-center gap-1.5 text-[11px] text-muted-foreground">
        @if (legend.title) {
          <span class="max-w-20 truncate font-semibold text-foreground">{{ legend.title }}</span>
        }
        <div class="flex items-stretch gap-1.5">
          <span class="w-2.5 rounded-sm" [style.background]="legend.gradient"></span>
          <span class="flex h-36 flex-col justify-between tabular-nums">
            <span>{{ legend.max }}</span>
            <span>{{ legend.mid }}</span>
            <span>{{ legend.min }}</span>
          </span>
        </div>
      </div>
    }
  </div>
  <p class="pointer-events-none absolute inset-x-4 top-1/2 m-0 -translate-y-1/2 text-center text-sm text-muted-foreground" role="status">{{ message() }}</p>
  <div class="absolute start-2 top-2 flex gap-1">
    <button type="button" [class]="toolClasses" [attr.aria-label]="texts3d().zoomIn" [title]="texts3d().zoomIn" (click)="zoomBy(1.2)">
      <cyr-builtin-icon icon="plus" sizeClass="size-3.5" />
    </button>
    <button type="button" [class]="toolClasses" [attr.aria-label]="texts3d().zoomOut" [title]="texts3d().zoomOut" (click)="zoomBy(1 / 1.2)">
      <cyr-builtin-icon icon="minus" sizeClass="size-3.5" />
    </button>
    <button type="button" [class]="toolClasses" [attr.aria-label]="texts3d().reset" [title]="texts3d().reset" (click)="resetView()">
      <cyr-builtin-icon icon="refresh" sizeClass="size-3.5" />
    </button>
  </div>
`;

/** Parses a hex color (#rgb or #rrggbb), as found in the fallback of a CSS variable. */
function hex(color: string): Rgba | null {
  const match = /#([0-9a-f]{3}|[0-9a-f]{6})\b/i.exec(color);
  if (!match) {
    return null;
  }
  const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1];
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255).concat(1) as Rgba;
}

/** Axis of numbers: the user range, or a round one around the values. */
export function chart3dNumberAxis(
  axis: CyrChart3dAxis | undefined,
  values: readonly (number | null | undefined)[],
  fallback: string,
  format: (value: number, format?: CyrChartFormat, digits?: number) => string,
): Chart3dAxisView {
  const range = extent(values);
  const min = finite(axis?.min);
  const max = finite(axis?.max);
  const low = min ?? range?.[0] ?? 0;
  const high = max ?? range?.[1] ?? 1;
  const fixed = min !== null && max !== null && high > low;
  const nice = fixed ? { domain: [low, high] as [number, number], ticks: ticksWithin(low, high, 5) } : niceDomain(low, high, 5);
  const domain: [number, number] = [min ?? nice.domain[0], max ?? nice.domain[1]];
  const digits = axisDigits(nice);
  // The ticks are rounded to the decimals of their step, so the room for the ends follows it.
  const slack = (domain[1] - domain[0]) * 1e-9;
  return {
    title: axis?.title ?? fallback,
    domain,
    ticks: nice.ticks.filter((tick) => tick >= domain[0] - slack && tick <= domain[1] + slack),
    // A value that is not a number is read as an empty cell.
    label: (value) => (finite(value) === null ? '' : format(value, axis?.format, digits)),
  };
}

/** Axis of categories: one band per name, with the tick in its middle. */
export function chart3dCategoryAxis(names: readonly string[], title: string): Chart3dAxisView {
  return {
    title,
    domain: [-0.5, Math.max(0, names.length - 1) + 0.5],
    ticks: names.map((_, index) => index),
    label: (value) => names[Math.round(value)] ?? '',
  };
}

/**
 * Base of the 3D charts. The subclass says what the axes are and gives the drawing in world units
 * (a box 2 wide, 2 deep and 1.6 high, centered on the origin) with `place`; the base draws it with
 * WebGL2, writes the axes in HTML over it, turns the camera and finds the item under the pointer.
 */
@Directive()
export abstract class CyrChart3dBase extends CyrChartShell {
  /** Starting angle around the vertical axis, in degrees. */
  readonly yaw = input(35, { transform: numberAttribute });
  /** Starting height of the camera, in degrees above the floor. */
  readonly pitch = input(24, { transform: numberAttribute });

  /** Axes in the order x (width), y (depth) and z (height). */
  protected abstract readonly axes: Signal<readonly [Chart3dAxisView, Chart3dAxisView, Chart3dAxisView]>;
  /** What the GPU draws, in world units. */
  protected abstract readonly drawing: Signal<CyrChart3dDrawing>;
  /**
   * Where each item is, for the pointer and the keyboard: 7 floats per item, the two ends of a
   * segment (the same point for a dot) and its radius, in world units.
   */
  protected abstract readonly items: Signal<Float32Array>;
  protected readonly valueScale: Signal<Chart3dColorScale | null> = signal(null);
  /** Items laid out in a grid: the arrows move by column and by row. */
  protected readonly grid: Signal<{ columns: number; rows: number } | null> = signal(null);
  /** Text in the middle of the drawing, such as an error. */
  protected readonly problem: Signal<string | null> = signal(null);

  protected readonly texts3d = computed(() => this.i18n.texts().chart3d);
  protected override readonly texts = computed(() => ({ ...this.i18n.texts().chart, hint: this.i18n.texts().chart3d.hint }));
  protected readonly toolClasses =
    'pointer-events-auto inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-border bg-background/85 text-foreground shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring';

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private renderer: CyrChart3dRenderer | null = null;
  private readonly unsupported = signal(false);
  /** Bumps when the theme changes, to read the colors again. */
  private readonly theme = signal(0);
  private readonly colors = new Map<string, Rgba>();
  private paint: CanvasRenderingContext2D | null = null;
  private frameRequest = 0;
  private grow = 1;
  private grown = false;
  private drag: { id: number; x: number; y: number; moved: boolean } | null = null;
  /** Item under the last press that did not turn the drawing. */
  private tapped: number | null = null;
  protected readonly dragging = signal(false);

  protected readonly orbit = linkedSignal(() => ({ yaw: this.yaw() * DEG, pitch: clampPitch(this.pitch() * DEG), zoom: 1 }));

  protected readonly message = computed(() => this.problem() ?? (this.unsupported() ? this.texts3d().unsupported : null));

  /** Maps a value of the data to world units, per axis. */
  protected readonly place = computed(() => {
    const [ax, ay, az] = this.axes();
    const unit = (domain: readonly [number, number]) => {
      const span = domain[1] - domain[0] || 1;
      return (value: number) => (value - domain[0]) / span;
    };
    const ux = unit(ax.domain);
    const uy = unit(ay.domain);
    const uz = unit(az.domain);
    return {
      x: (value: number) => ux(value) * 2 - 1,
      // The first rows are in front, the last ones at the back.
      y: (value: number) => 1 - uy(value) * 2,
      z: (value: number) => -H + uz(value) * 2 * H,
      point: (x: number, y: number, z: number): Vec3 => [ux(x) * 2 - 1, -H + uz(z) * 2 * H, 1 - uy(y) * 2],
    };
  });

  protected readonly camera = computed(() => {
    const { width, height } = this.size();
    const { yaw, pitch, zoom } = this.orbit();
    const aspect = width / Math.max(1, height);
    const t = Math.tan(FOV / 2);
    // Fits the box and its labels at the starting height, so turning does not change the size.
    const home = clampPitch(this.pitch() * DEG);
    const halfWidth = Math.SQRT2 * 1.16;
    const halfHeight = (H * Math.cos(home) + Math.SQRT2 * Math.sin(home)) * 1.1 + 0.12;
    const distance = (Math.max(halfHeight / t, halfWidth / (t * aspect)) + 0.9) / zoom;
    const eye: Vec3 = [distance * Math.cos(pitch) * Math.sin(yaw), distance * Math.sin(pitch), distance * Math.cos(pitch) * Math.cos(yaw)];
    const target: Vec3 = [0, -0.04, 0];
    const viewProjection = multiply(perspective(FOV, aspect, 0.05, 100), lookAt(eye, target, [0, 1, 0]));
    // Light from above and a little to the left of the camera.
    const back = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const right = normalize([back[2], 0, -back[0]]);
    const light = normalize([back[0] * 0.55 - right[0] * 0.35, back[1] * 0.55 + 0.9, back[2] * 0.55 - right[2] * 0.35]);
    return { eye, viewProjection, light, width, height, focal: height / 2 / t };
  });

  /** Sides of the box away from the camera, where the grid goes; they change only when turning past a corner. */
  private readonly walls = computed(
    () => {
      const [x, , z] = this.camera().eye;
      return { x: x > 0 ? -1 : 1, z: z > 0 ? -1 : 1 };
    },
    { equal: (a, b) => a.x === b.x && a.z === b.z },
  );

  /** Grid on the floor and on the two back walls, and the edges of those faces. */
  private readonly guides = computed<CyrChart3dLines>(() => {
    const [ax, ay, az] = this.axes();
    const place = this.place();
    const { x: xb, z: zb } = this.walls();
    const grid = this.rgba('var(--color-border, #d4d4d8)');
    const edge = this.rgba('var(--color-muted-foreground, #71717a)');
    const positions: number[] = [];
    const colors: number[] = [];
    const line = (a: Vec3, b: Vec3, color: Rgba, alpha: number) => {
      positions.push(...a, ...b);
      colors.push(color[0], color[1], color[2], alpha, color[0], color[1], color[2], alpha);
    };
    for (const tick of ax.ticks) {
      const x = place.x(tick);
      line([x, -H, -1], [x, -H, 1], grid, 0.9);
      line([x, -H, zb], [x, H, zb], grid, 0.9);
    }
    for (const tick of ay.ticks) {
      const z = place.y(tick);
      line([-1, -H, z], [1, -H, z], grid, 0.9);
      line([xb, -H, z], [xb, H, z], grid, 0.9);
    }
    for (const tick of az.ticks) {
      const y = place.z(tick);
      line([-1, y, zb], [1, y, zb], grid, 0.9);
      line([xb, y, -1], [xb, y, 1], grid, 0.9);
    }
    const xf = -xb;
    const zf = -zb;
    // Floor outline, the back corner and the tops of the back walls.
    line([-1, -H, zf], [1, -H, zf], edge, 0.7);
    line([xf, -H, -1], [xf, -H, 1], edge, 0.7);
    line([-1, -H, zb], [1, -H, zb], edge, 0.5);
    line([xb, -H, -1], [xb, -H, 1], edge, 0.5);
    line([xb, -H, zb], [xb, H, zb], edge, 0.5);
    line([xb, -H, zf], [xb, H, zf], edge, 0.5);
    line([xf, -H, zb], [xf, H, zb], edge, 0.5);
    line([-1, H, zb], [1, H, zb], edge, 0.35);
    line([xb, H, -1], [xb, H, 1], edge, 0.35);
    return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
  });

  /** Screen point of a world point, with its distance to the camera. */
  protected project(point: readonly number[]): { x: number; y: number; depth: number } {
    const { viewProjection: m, width, height } = this.camera();
    return projectPoint(m, point[0], point[1], point[2], width, height);
  }

  /** Tick labels and titles of the three axes, thinned out where they would overlap. */
  protected readonly labels = computed<Chart3dLabel[]>(() => {
    const [ax, ay, az] = this.axes();
    const place = this.place();
    const { x: xb, z: zb } = this.walls();
    const xf = -xb;
    const zf = -zb;
    const out: Chart3dLabel[] = [];
    const along = (key: string, axis: Chart3dAxisView, at: (value: number) => Vec3, align: (x: number) => Chart3dLabel['align'], title: Vec3) => {
      const points = axis.ticks.map((tick) => {
        const screen = this.project(at(tick));
        return { tick, text: axis.label(tick), ...screen };
      });
      // Every n-th label, with n the smallest that keeps them apart.
      let step = 1;
      const fits = (n: number) => {
        for (let i = n; i < points.length; i += n) {
          const a = points[i - n];
          const b = points[i];
          const room = (a.text.length + b.text.length) * 3.2 + 8;
          if (Math.abs(a.x - b.x) < room && Math.abs(a.y - b.y) < 15) {
            return false;
          }
        }
        return true;
      };
      while (step < points.length && !fits(step)) {
        step++;
      }
      points.forEach((point, index) => {
        if (index % step === 0) {
          out.push({ key: `${key}-${point.tick}`, text: point.text, x: point.x, y: point.y, align: align(point.x), title: false });
        }
      });
      if (axis.title) {
        const screen = this.project(title);
        out.push({ key: `${key}-title`, text: axis.title, x: screen.x, y: screen.y, align: 'center', title: true });
      }
    };
    const center = this.project([0, -H, 0]);
    along('x', ax, (tick) => [place.x(tick), -H, zf * 1.13], () => 'center', [0, -H, zf * 1.38]);
    along('y', ay, (tick) => [xf * 1.13, -H, place.y(tick)], () => 'center', [xf * 1.38, -H, 0]);
    // The height goes on the side edge that is further to the left on the screen.
    const edges: [number, number][] = [
      [xb, zf],
      [xf, zb],
    ];
    const [ex, ez] = edges.reduce((best, candidate) => (this.project([candidate[0], 0, candidate[1]]).x < this.project([best[0], 0, best[1]]).x ? candidate : best));
    const left = this.project([ex, 0, ez]).x <= center.x;
    along('z', az, (tick) => [ex * 1.06, place.z(tick), ez * 1.06], () => (left ? 'end' : 'start'), [ex, H + 0.2, ez]);
    // Where the axes meet at a corner, a tick that touches a text already placed is left out.
    const kept: Chart3dLabel[] = [];
    const box = (label: Chart3dLabel) => {
      const width = label.text.length * (label.title ? 7 : 6.2) + 4;
      const left = label.align === 'center' ? label.x - width / 2 : label.align === 'end' ? label.x - width : label.x;
      return { left, right: left + width, top: label.y - 7, bottom: label.y + 7 };
    };
    for (const label of [...out.filter((item) => item.title), ...out.filter((item) => !item.title)]) {
      const a = box(label);
      const clear = kept.every((other) => {
        const b = box(other);
        return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
      });
      if (label.title || clear) {
        kept.push(label);
      }
    }
    return kept;
  });

  /** Screen positions of the items for the current camera: x1, y1, x2, y2, depth and radius each. */
  private readonly screenItems = computed(() => {
    const items = this.items();
    const { viewProjection: m, width, height, focal } = this.camera();
    const count = items.length / 7;
    const out = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const o = i * 7;
      const a = projectPoint(m, items[o], items[o + 1], items[o + 2], width, height);
      const b = projectPoint(m, items[o + 3], items[o + 4], items[o + 5], width, height);
      out.set([a.x, a.y, b.x, b.y, b.depth, (items[o + 6] * focal) / Math.max(0.01, b.depth)], i * 6);
    }
    return out;
  });

  /** Item under a screen point: the nearest to the camera among those it touches. */
  protected hitTest(x: number, y: number): number | null {
    const screen = this.screenItems();
    let best: number | null = null;
    let bestDepth = Infinity;
    for (let i = 0; i < screen.length / 6; i++) {
      const o = i * 6;
      const reach = screen[o + 5] + 3;
      if (distanceToSegment(x, y, screen[o], screen[o + 1], screen[o + 2], screen[o + 3]) <= reach && screen[o + 4] < bestDepth) {
        best = i;
        bestDepth = screen[o + 4];
      }
    }
    return best;
  }

  /** Ring around the active item. */
  protected readonly ring = computed(() => {
    const index = this.active();
    const screen = this.screenItems();
    if (index === null || index * 6 >= screen.length) {
      return null;
    }
    const o = index * 6;
    return { x: screen[o + 2], y: screen[o + 3], r: Math.max(6, Math.min(28, screen[o + 5] + 4)) };
  });

  protected anchorAt(index: number): { x: number; y: number } {
    const screen = this.screenItems();
    return index * 6 < screen.length ? { x: screen[index * 6 + 2], y: screen[index * 6 + 3] } : { x: this.size().width / 2, y: this.size().height / 2 };
  }

  protected readonly colorLegend = computed(() => {
    const scale = this.valueScale();
    if (!scale) {
      return null;
    }
    return {
      title: scale.title,
      gradient: `linear-gradient(to top, ${scale.stops.map((stop) => cyrSafeColor(stop) ?? 'transparent').join(', ')})`,
      min: scale.label(scale.min),
      mid: scale.label((scale.min + scale.max) / 2),
      max: scale.label(scale.max),
    };
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      if (!this.start(canvas)) {
        return;
      }
      // The browser can take the context away (a page with many canvases, the graphics card restarting)
      // and give it back empty: the chart is drawn again then.
      const lost = (event: Event) => {
        event.preventDefault();
        this.renderer = null;
      };
      const restored = () => {
        this.start(canvas);
        this.redraw();
      };
      canvas.addEventListener('webglcontextlost', lost);
      canvas.addEventListener('webglcontextrestored', restored);
      const document = canvas.ownerDocument;
      this.paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      // A theme change repaints with the new colors.
      const view = document.defaultView;
      const refresh = () => {
        this.colors.clear();
        this.theme.update((n) => n + 1);
      };
      const observer = view?.MutationObserver ? new view.MutationObserver(refresh) : null;
      observer?.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
      const scheme = view?.matchMedia?.('(prefers-color-scheme: dark)');
      scheme?.addEventListener('change', refresh);
      destroyRef.onDestroy(() => {
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', restored);
        observer?.disconnect();
        scheme?.removeEventListener('change', refresh);
      });
      refresh();
      this.redraw();
    });
    effect(() => {
      const drawing = this.drawing();
      untracked(() => {
        if (this.renderer) {
          this.renderer.setDrawing(drawing);
          this.startGrow();
          this.schedule();
        }
      });
    });
    effect(() => {
      const guides = this.guides();
      untracked(() => {
        this.renderer?.setGuides(guides);
        this.schedule();
      });
    });
    effect(() => {
      this.camera();
      untracked(() => this.schedule());
    });
    destroyRef.onDestroy(() => {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.frameRequest);
      }
      this.renderer?.dispose();
      this.renderer = null;
    });
  }

  /** Makes the renderer of the canvas. False where there is no WebGL2; true also while its context is lost. */
  private start(canvas: HTMLCanvasElement): boolean {
    try {
      this.renderer = new CyrChart3dRenderer(canvas);
    } catch (error) {
      if (!(error instanceof GlContextLost)) {
        this.unsupported.set(true);
        return false;
      }
    }
    return true;
  }

  /** Gives a new renderer everything there is to draw. */
  private redraw(): void {
    untracked(() => {
      this.renderer?.setDrawing(this.drawing());
      this.renderer?.setGuides(this.guides());
    });
    this.startGrow();
    this.schedule();
  }

  /** Color of a CSS value as RGBA from 0 to 1; it follows the theme. */
  protected rgba(color: string): Rgba {
    this.theme();
    const cached = this.colors.get(color);
    if (cached) {
      return cached;
    }
    let value = hex(color) ?? ([0.5, 0.5, 0.5, 1] as Rgba);
    const paint = this.paint;
    if (paint) {
      // The page resolves the variables; the 2D canvas turns any color syntax into bytes.
      const probe = this.host.nativeElement.ownerDocument.createElement('span');
      probe.style.color = color;
      this.host.nativeElement.append(probe);
      const resolved = getComputedStyle(probe).color;
      probe.remove();
      paint.clearRect(0, 0, 1, 1);
      paint.fillStyle = '#000';
      paint.fillStyle = resolved;
      paint.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
      value = [r / 255, g / 255, b / 255, a / 255];
    }
    this.colors.set(color, value);
    return value;
  }

  /** Color of a share (0 to 1) along a ramp of CSS colors. */
  protected ramp(stops: readonly string[], t: number): Rgba {
    const colors = stops.map((stop) => this.rgba(stop));
    if (colors.length === 0) {
      return [0.5, 0.5, 0.5, 1];
    }
    const at = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0)) * (colors.length - 1);
    const i = Math.min(colors.length - 2, Math.floor(at));
    if (i < 0) {
      return colors[0];
    }
    const f = at - i;
    return colors[i].map((c, k) => c + (colors[i + 1][k] - c) * f) as Rgba;
  }

  private startGrow(): void {
    if (this.grown || this.items().length === 0) {
      return;
    }
    this.grown = true;
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!this.animate() || reduce || !view) {
      return;
    }
    const start = view.performance.now();
    const step = (time: number) => {
      const t = Math.min(1, (time - start) / 900);
      this.grow = 1 - Math.pow(1 - t, 3);
      this.draw();
      if (t < 1) {
        view.requestAnimationFrame(step);
      }
    };
    this.grow = 0;
    view.requestAnimationFrame(step);
  }

  private schedule(): void {
    if (!this.renderer || this.frameRequest) {
      return;
    }
    this.frameRequest = requestAnimationFrame(() => {
      this.frameRequest = 0;
      this.draw();
    });
  }

  private draw(): void {
    const renderer = this.renderer;
    if (!renderer) {
      return;
    }
    const canvas = this.canvas().nativeElement;
    const camera = this.camera();
    const ratio = Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1, 2);
    const width = Math.max(1, Math.round(camera.width * ratio));
    const height = Math.max(1, Math.round(camera.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    renderer.render({ viewProjection: camera.viewProjection, eye: camera.eye, light: camera.light, floor: -H, grow: this.grow, width, height });
  }

  rotate(dYaw: number, dPitch: number): void {
    this.orbit.update((o) => ({ ...o, yaw: o.yaw + dYaw, pitch: clampPitch(o.pitch + dPitch) }));
  }

  zoomBy(factor: number): void {
    this.orbit.update((o) => ({ ...o, zoom: Math.max(0.5, Math.min(4, o.zoom * factor)) }));
  }

  /** Back to the starting angles and size. */
  resetView(): void {
    this.orbit.set({ yaw: this.yaw() * DEG, pitch: clampPitch(this.pitch() * DEG), zoom: 1 });
  }

  private point(event: PointerEvent): { x: number; y: number } {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    this.tapped = null;
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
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
      this.rotate(-dx * 0.008, dy * 0.008);
      return;
    }
    const { x, y } = this.point(event);
    const index = this.hitTest(x, y);
    if (index === null) {
      this.clearActive();
    } else {
      this.hover(index, event);
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    this.drag = null;
    this.dragging.set(false);
    if (!drag.moved && event.type === 'pointerup') {
      const { x, y } = this.point(event);
      const index = this.hitTest(x, y);
      if (index !== null) {
        this.tapped = index;
        this.select(index);
      }
    }
  }

  /** A finger leaves the drawing before its click: the item it pressed shows its values again. */
  protected onClick(event: MouseEvent): void {
    if (this.tapped !== null) {
      this.hover(this.tapped, event);
    }
  }

  protected onPointerLeave(): void {
    if (!this.drag) {
      this.clearActive();
    }
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomBy(Math.exp(-event.deltaY * 0.0015));
  }

  protected override onKeydown(event: KeyboardEvent): void {
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [0.12, 0],
      ArrowRight: [-0.12, 0],
      ArrowUp: [0, 0.08],
      ArrowDown: [0, -0.08],
    };
    if (event.shiftKey && turns[event.key]) {
      event.preventDefault();
      this.rotate(...turns[event.key]);
      return;
    }
    const views: Record<string, () => void> = {
      '+': () => this.zoomBy(1.2),
      '=': () => this.zoomBy(1.2),
      '-': () => this.zoomBy(1 / 1.2),
      _: () => this.zoomBy(1 / 1.2),
      '0': () => this.resetView(),
    };
    if (views[event.key]) {
      event.preventDefault();
      views[event.key]();
      return;
    }
    const grid = this.grid();
    const active = this.active();
    const moves: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (grid && active !== null && moves[event.key]) {
      event.preventDefault();
      this.pointer.set(null);
      const [dc, dr] = moves[event.key];
      const column = Math.max(0, Math.min(grid.columns - 1, (active % grid.columns) + dc));
      const row = Math.max(0, Math.min(grid.rows - 1, Math.floor(active / grid.columns) + dr));
      this.active.set(row * grid.columns + column);
      return;
    }
    super.onKeydown(event);
  }
}

function clampPitch(pitch: number): number {
  return Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch));
}

function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

function projectPoint(m: Mat4, x: number, y: number, z: number, width: number, height: number): { x: number; y: number; depth: number } {
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1e-6;
  return { x: ((cx / w + 1) / 2) * width, y: ((1 - cy / w) / 2) * height, depth: w };
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
