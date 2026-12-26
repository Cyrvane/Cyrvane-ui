import {
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  TemplateRef,
  viewChild,
  type Signal,
} from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import type { CyrChartDatum, CyrChartFormat, CyrChartItemEvent, CyrChartLegendPosition, CyrChartTooltipContext } from './chart.models';
import { CyrChartPress } from './chart-press';
import { CyrLegendMemory } from './legend-memory';

let nextId = 0;

/** Point at a distance and an angle from a center; the angle starts at the top and turns clockwise. */
export function polar(cx: number, cy: number, radius: number, angle: number): [number, number] {
  return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
}

const fixed = (value: number) => Math.round(value * 100) / 100;

/**
 * Ring sector between two radii and two angles (radians). With `corner`, the shape is shrunk by
 * that amount: drawing it with a round-joined stroke of twice the corner gives rounded corners.
 */
export function sectorPath(cx: number, cy: number, inner: number, outer: number, start: number, end: number, corner = 0): string {
  let r0 = inner + corner;
  let r1 = outer - corner;
  if (r1 <= r0) {
    r0 = r1 = (inner + outer) / 2;
  }
  const middle = (start + end) / 2;
  const span = Math.max(0, end - start);
  const trimOuter = Math.min(span / 2, r1 > 0 ? corner / r1 : 0);
  const trimInner = Math.min(span / 2, r0 > 0 ? corner / r0 : 0);
  const a0 = Math.min(middle, start + trimOuter);
  const a1 = Math.max(middle, end - trimOuter);
  const b0 = Math.min(middle, start + trimInner);
  const b1 = Math.max(middle, end - trimInner);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const largeInner = b1 - b0 > Math.PI ? 1 : 0;
  const [x0, y0] = polar(cx, cy, r1, a0);
  const [x1, y1] = polar(cx, cy, r1, a1);
  if (r0 <= 0.5) {
    return `M${fixed(cx)},${fixed(cy)}L${fixed(x0)},${fixed(y0)}A${fixed(r1)},${fixed(r1)} 0 ${large} 1 ${fixed(x1)},${fixed(y1)}Z`;
  }
  const [x2, y2] = polar(cx, cy, r0, b1);
  const [x3, y3] = polar(cx, cy, r0, b0);
  return (
    `M${fixed(x0)},${fixed(y0)}A${fixed(r1)},${fixed(r1)} 0 ${large} 1 ${fixed(x1)},${fixed(y1)}` +
    `L${fixed(x2)},${fixed(y2)}A${fixed(r0)},${fixed(r0)} 0 ${largeInner} 0 ${fixed(x3)},${fixed(y3)}Z`
  );
}

/**
 * Slice of a pie or a ring, with gaps of the same width all along its sides and rounded corners:
 * `corner` on the outer edge, `innerCorner` on the inner one (0 leaves them sharp). Fill it with
 * `evenodd`, for a full ring.
 */
export function insetSectorPath(
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  start: number,
  end: number,
  gap: number,
  corner: number,
  innerCorner = corner,
): string {
  const span = end - start;
  if (span >= Math.PI * 2 - 1e-6) {
    const ring = (r: number) => `M${fixed(cx)},${fixed(cy - r)}A${fixed(r)},${fixed(r)} 0 1 1 ${fixed(cx)},${fixed(cy + r)}A${fixed(r)},${fixed(r)} 0 1 1 ${fixed(cx)},${fixed(cy - r)}Z`;
    return ring(outer) + (inner > 0 ? ring(inner) : '');
  }
  const side = gap / 2;
  const at = (point: [number, number]) => `${fixed(point[0])},${fixed(point[1])}`;
  /**
   * Corner where a side meets a circle: `dir` 1 on the start side, -1 on the end side. Returns the
   * point on the side, the point on the circle and the angle of the latter, or null if it does not fit.
   */
  const bend = (radius: number, edge: number, dir: 1 | -1, out: boolean, c: number) => {
    const centre = out ? radius - c : radius + c;
    if (centre <= side + c) {
      return null;
    }
    const angle = edge + dir * Math.asin((side + c) / centre);
    const [px, py] = polar(cx, cy, centre, angle);
    const onSide: [number, number] = [px - c * dir * Math.cos(edge), py - c * dir * Math.sin(edge)];
    return { onSide, onCircle: polar(cx, cy, radius, angle), angle };
  };
  const fillet = (c: number, to: [number, number]) => (c > 0 ? `A${fixed(c)},${fixed(c)} 0 0 1 ${at(to)}` : `L${at(to)}`);

  for (const c of [corner, 0]) {
    const o1 = bend(outer, start, 1, true, c);
    const o2 = bend(outer, end, -1, true, c);
    if (!o1 || !o2 || o2.angle <= o1.angle) {
      continue;
    }
    const rim = `L${at(o1.onSide)}${fillet(c, o1.onCircle)}A${fixed(outer)},${fixed(outer)} 0 ${o2.angle - o1.angle > Math.PI ? 1 : 0} 1 ${at(o2.onCircle)}${fillet(c, o2.onSide)}`;
    // Where the two sides meet, on the middle line of the slice. Past half the circle they do not:
    // they run along the other slices, one on each side of the center.
    const wide = span > Math.PI;
    const apex = side / Math.sin(span / 2);
    if (wide || inner > apex) {
      const ci = Math.min(innerCorner, c);
      const i1 = bend(inner, start, 1, false, ci);
      const i2 = bend(inner, end, -1, false, ci);
      if (i1 && i2 && i2.angle > i1.angle) {
        return (
          `M${at(i1.onSide)}${rim}L${at(i2.onSide)}${fillet(ci, i2.onCircle)}` +
          `A${fixed(inner)},${fixed(inner)} 0 ${i2.angle - i1.angle > Math.PI ? 1 : 0} 0 ${at(i1.onCircle)}${fillet(ci, i1.onSide)}Z`
        );
      }
    }
    if (wide) {
      return `M${at(polar(cx, cy, side, start + Math.PI / 2))}${rim}L${at(polar(cx, cy, side, end - Math.PI / 2))}Z`;
    }
    if (apex < outer) {
      const ci = Math.min(innerCorner, c);
      const middle = start + span / 2;
      // A rounded tip: a circle that touches both sides, on the middle line.
      const reach = (side + ci) / Math.sin(span / 2);
      if (ci > 0 && span < Math.PI && reach < outer - c) {
        const [px, py] = polar(cx, cy, reach, middle);
        const t1: [number, number] = [px - ci * Math.cos(start), py - ci * Math.sin(start)];
        const t2: [number, number] = [px + ci * Math.cos(end), py + ci * Math.sin(end)];
        return `M${at(t1)}${rim}L${at(t2)}${fillet(ci, t1)}Z`;
      }
      return `M${at(polar(cx, cy, apex, middle))}${rim}Z`;
    }
  }
  // Thinner than its gap: the bare wedge, so it still shows and takes the pointer.
  const [x0, y0] = polar(cx, cy, outer, start);
  const [x1, y1] = polar(cx, cy, outer, end);
  return `M${at(polar(cx, cy, inner, start + span / 2))}L${fixed(x0)},${fixed(y0)}A${fixed(outer)},${fixed(outer)} 0 0 1 ${fixed(x1)},${fixed(y1)}Z`;
}

/** Open arc along a circle, for strokes. */
export function arcPath(cx: number, cy: number, radius: number, start: number, end: number): string {
  const [x0, y0] = polar(cx, cy, radius, start);
  const [x1, y1] = polar(cx, cy, radius, end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M${fixed(x0)},${fixed(y0)}A${fixed(radius)},${fixed(radius)} 0 ${large} 1 ${fixed(x1)},${fixed(y1)}`;
}

export interface CyrChartLegendEntry {
  readonly name: string;
  readonly color: string;
  readonly line?: boolean;
  readonly dash?: string | null;
}

/** Tooltip of the shell: what to show and where, in pixels of the frame. */
interface TooltipState {
  readonly context: CyrChartTooltipContext;
  readonly left: number;
  readonly top: number;
  readonly flip: boolean;
}

/**
 * Figure of a chart with a free drawing: title, legend, focusable frame, tooltip, live region and
 * data table. `body` is the SVG of the chart.
 */
export function cyrChartShell(body: string): string {
  return `
    <figure [class]="rootClasses()">
      @if (heading() || description()) {
        <figcaption class="flex flex-col gap-1 text-center">
          @if (heading()) {
            <span class="text-base font-semibold text-foreground">{{ heading() }}</span>
          }
          @if (description()) {
            <span class="text-sm text-muted-foreground">{{ description() }}</span>
          }
        </figcaption>
      }
      @if (legend() === 'top' && legendItems().length > 0) {
        <ng-container *ngTemplateOutlet="legendTpl" />
      }
      <div
        #frame
        class="relative w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        [style.height]="height()"
        [attr.tabindex]="interactive ? 0 : null"
        [attr.role]="meter() ? 'meter' : 'group'"
        [attr.aria-roledescription]="meter() ? null : texts().chart"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="interactive ? id + '-hint' : null"
        [attr.aria-valuemin]="meter()?.min"
        [attr.aria-valuemax]="meter()?.max"
        [attr.aria-valuenow]="meter()?.now"
        [attr.aria-valuetext]="meter()?.text"
        (keydown)="onKeydown($event)"
        (mousedown)="pressed.start()"
        (focus)="onFocus()"
        (blur)="clearActive()"
      >
        ${body}
        @if (tooltip() && tooltipState(); as state) {
          <div
            class="pointer-events-none absolute z-10 min-w-40 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
            [style.left.px]="state.left"
            [style.top.px]="state.top"
            [style.transform]="state.flip ? 'translateX(-100%)' : null"
            aria-hidden="true"
          >
            @if (tooltipTemplate(); as template) {
              <ng-container *ngTemplateOutlet="template; context: state.context" />
            } @else {
              <p class="mb-1.5 font-medium text-muted-foreground">{{ state.context.$implicit }}</p>
              <ul class="flex flex-col gap-1">
                @for (row of state.context.rows; track $index) {
                  <li class="flex items-center gap-2">
                    <span class="size-2.5 shrink-0 rounded-sm" [style.background]="row.color"></span>
                    <span class="me-auto">{{ row.name }}</span>
                    <span class="font-semibold tabular-nums">{{ row.value }}</span>
                  </li>
                  @if (row.total) {
                    <li class="flex items-center justify-between gap-2 ps-4.5 text-muted-foreground">
                      <span>{{ texts().total }}</span>
                      <span class="font-semibold tabular-nums text-popover-foreground">{{ row.total }}</span>
                    </li>
                  }
                  @for (detail of details(row.raw); track detail[0]) {
                    <li class="flex items-center justify-between gap-2 ps-4.5 text-muted-foreground">
                      <span>{{ detail[0] }}</span>
                      <span class="font-semibold tabular-nums text-popover-foreground">{{ detail[1] }}</span>
                    </li>
                  }
                }
              </ul>
            }
          </div>
        }
      </div>
      @if (legend() === 'bottom' && legendItems().length > 0) {
        <ng-container *ngTemplateOutlet="legendTpl" />
      }

      @if (interactive) {
        <p [id]="id + '-hint'" class="sr-only">{{ texts().hint }}</p>
      }
      <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
      @if (table().rows.length > 0) {
        <!-- A table ignores the 1px box of sr-only, so a wrapper clips it. -->
        <div class="sr-only">
          <table>
            <caption>{{ dataCaption() }}</caption>
            <thead>
              <tr>
                @for (cell of table().head; track $index) {
                  <th scope="col">{{ cell }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of table().rows; track $index) {
                <tr>
                  <th scope="row">{{ row[0] }}</th>
                  @for (cell of row.slice(1); track $index) {
                    <td>{{ cell }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </figure>

    <ng-template #legendTpl>
      <ul class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        @for (item of legendItems(); track item.index) {
          <li>
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-md px-1.5 py-0.5 text-sm font-medium text-foreground transition-opacity outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              [class.opacity-45]="!item.visible"
              [attr.aria-pressed]="item.visible"
              [attr.aria-label]="toggleLabel(item.name)"
              (click)="toggle(item.index)"
            >
              @if (item.line) {
                <svg class="h-2 w-4" viewBox="0 0 16 8" aria-hidden="true">
                  <line x1="1" y1="4" x2="15" y2="4" [attr.stroke]="item.color" stroke-width="2.5" stroke-linecap="round" [attr.stroke-dasharray]="item.dash" />
                </svg>
              } @else {
                <span class="size-3 rounded-[3px]" [style.background]="item.color" aria-hidden="true"></span>
              }
              {{ item.name }}
            </button>
          </li>
        }
      </ul>
    </ng-template>
  `;
}

export const CYR_CHART_SHELL_STYLES = `
  .cyr-chart-grow {
    animation: cyr-chart-grow 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
    transform-box: view-box;
    transform-origin: center;
  }

  @keyframes cyr-chart-grow {
    from {
      opacity: 0;
      transform: scale(0.85) rotate(-12deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cyr-chart-grow {
      animation: none;
    }
  }
`;

/**
 * Base of the charts with a free drawing (pie, gauge, radar, polar). The subclass draws the SVG and
 * says what the legend, the keyboard, the tooltip and the data table show.
 */
@Directive({ host: { class: 'block' } })
export abstract class CyrChartShell {
  /** Title shown above the chart; also its accessible name. */
  readonly heading = input<string | undefined>(undefined);
  readonly description = input<string | undefined>(undefined);
  /** Accessible name when there is no heading. */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly legend = input<CyrChartLegendPosition>('bottom');
  /** CSS height of the drawing. */
  readonly height = input('20rem');
  readonly tooltip = input(true, { transform: booleanAttribute });
  /** Grows the drawing on the first render, unless the user prefers reduced motion. */
  readonly animate = input(true, { transform: booleanAttribute });
  readonly class = input('');

  /** Click on an item (slice, axis or sector), or Enter on the active one. */
  readonly itemClick = output<CyrChartItemEvent>();

  /** Custom tooltip: `<ng-template #tooltip let-title let-rows="rows">`. */
  readonly tooltipTemplate = contentChild<TemplateRef<CyrChartTooltipContext>>('tooltip');

  protected readonly id = `cyr-chart-${nextId++}`;
  protected readonly i18n = inject(CyrI18n);
  protected readonly texts = computed(() => this.i18n.texts().chart);
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly destroyRef = inject(DestroyRef);

  /** Size of the frame in pixels; the SVG uses the same units. */
  protected readonly size = signal({ width: 480, height: 320 });
  protected readonly active = signal<number | null>(null);
  /** Pointer position in the frame, or null for the keyboard. */
  protected readonly pointer = signal<{ x: number; y: number } | null>(null);

  protected readonly pressed = new CyrChartPress();

  /** False for charts that only show a value (gauge): the frame takes no focus. */
  protected readonly interactive: boolean = true;

  protected abstract readonly legendEntries: Signal<readonly CyrChartLegendEntry[]>;
  /** Items the arrow keys move through, in order. */
  protected abstract readonly navigable: Signal<readonly number[]>;
  protected abstract readonly table: Signal<{ head: string[]; rows: string[][] }>;
  protected abstract contextAt(index: number): CyrChartTooltipContext | null;
  /** Where the tooltip of an item goes when it is reached with the keyboard. */
  protected abstract anchorAt(index: number): { x: number; y: number };
  protected abstract itemEvent(index: number): CyrChartItemEvent | null;

  /** What each legend entry goes by when the data changes: its name. */
  protected readonly legendNames: Signal<readonly { readonly name: string }[]> = computed(() => this.legendEntries());
  private readonly toggled = new CyrLegendMemory();
  /** Legend visibility per entry; new data keeps what the user hid. */
  protected readonly visibility = linkedSignal(() => this.toggled.apply(this.legendNames()));

  constructor() {
    afterNextRender(() => {
      const element = this.frame().nativeElement;
      const measure = () => {
        const rect = element.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          this.size.set({ width: Math.round(rect.width), height: Math.round(rect.height) });
        }
      };
      measure();
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
  }

  /** Accessible value of a meter, for charts that show a single value. */
  protected readonly meter = computed<{ min: number; max: number; now: number; text: string } | null>(() => null);

  protected readonly rootClasses = computed(() => cn('m-0 flex w-full flex-col gap-4', this.class()));
  protected readonly label = computed(() => this.heading() ?? this.ariaLabel() ?? this.texts().chart);
  protected readonly dataCaption = computed(() => cyrFormat(this.texts().data, this.label()));

  protected readonly legendItems = computed(() => {
    const visibility = this.visibility();
    return this.legendEntries().map((entry, index) => ({ ...entry, index, visible: visibility[index] ?? true }));
  });

  protected isVisible(index: number): boolean {
    return this.visibility()[index] ?? true;
  }

  /** A value as text; `digits` are its decimals when there is no format. */
  protected format(value: number, format: CyrChartFormat | undefined, digits = 2): string {
    if (typeof format === 'function') {
      return format(value);
    }
    return new Intl.NumberFormat(this.i18n.locale(), format ?? { maximumFractionDigits: digits }).format(value);
  }

  protected details(datum: CyrChartDatum): [string, string][] {
    return Object.entries(datum.details ?? {}).map(([key, value]) => [key, typeof value === 'number' ? this.format(value, undefined) : value]);
  }

  protected readonly tooltipState = computed<TooltipState | null>(() => {
    const index = this.active();
    if (index === null) {
      return null;
    }
    const context = this.contextAt(index);
    if (!context) {
      return null;
    }
    const { width, height } = this.size();
    const point = this.pointer() ?? this.anchorAt(index);
    const flip = point.x + 16 + 200 > width;
    return { context, flip, left: flip ? point.x - 16 : point.x + 16, top: Math.max(0, Math.min(height - 100, point.y - 24)) };
  });

  protected readonly announcement = computed(() => {
    const state = this.tooltipState();
    if (!state) {
      return '';
    }
    const rows = state.context.rows.map((row) => `${row.name}: ${row.value}${row.total ? ` (${this.texts().total}: ${row.total})` : ''}`);
    return `${state.context.$implicit}. ${rows.join(', ')}`;
  });

  protected toggleLabel(name: string): string {
    return cyrFormat(this.texts().toggle, name);
  }

  toggle(index: number): void {
    this.visibility.update((current) => current.map((value, i) => (i === index ? !value : value)));
    this.toggled.keep(this.legendNames(), index, this.visibility()[index]);
  }

  /** Pointer over an item: makes it active and follows the pointer with the tooltip. */
  protected hover(index: number, event: MouseEvent): void {
    const rect = this.frame().nativeElement.getBoundingClientRect();
    this.pointer.set({ x: event.clientX - rect.left, y: event.clientY - rect.top });
    this.active.set(index);
  }

  /** Click on an item. A tap sends no move over it before, and leaves it before the click. */
  protected press(index: number, event: MouseEvent): void {
    if (event.clientX !== 0 || event.clientY !== 0) {
      this.hover(index, event);
    }
    this.select(index);
  }

  protected select(index: number): void {
    const event = this.itemEvent(index);
    if (event) {
      this.itemClick.emit(event);
    }
  }

  protected clearActive(): void {
    this.active.set(null);
    this.pointer.set(null);
  }

  protected onFocus(): void {
    if (this.interactive && !this.pressed.active) {
      this.pointer.set(null);
      this.active.set(this.navigable()[0] ?? null);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.interactive) {
      return;
    }
    if (event.key === 'Escape') {
      if (this.active() !== null) {
        // Used to hide the values: a dialog that holds the chart does not close too.
        event.preventDefault();
      }
      this.clearActive();
      return;
    }
    const active = this.active();
    if (event.key === 'Enter' && active !== null) {
      this.select(active);
      return;
    }
    const order = this.navigable();
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key) || order.length === 0) {
      return;
    }
    event.preventDefault();
    this.pointer.set(null);
    const position = active === null ? -1 : order.indexOf(active);
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? order.length - 1 : (position + (forward ? 1 : -1) + order.length) % order.length;
    this.active.set(order[active === null && !forward ? order.length - 1 : next]);
  }
}
