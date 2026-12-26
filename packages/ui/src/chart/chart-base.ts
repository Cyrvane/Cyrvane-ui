import {
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { cn } from '../utils/cn';
import { cyrSafeColor } from '../utils/css-color';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { CYR_CHART_SYNC } from './chart-sync';
import {
  areaPath,
  axisDigits,
  extent,
  finite,
  isTime,
  linePath,
  linearScale,
  niceDomain,
  ticksWithin,
  timeOf,
  timeTickLabel,
  timeTicks,
  valueDomain,
  type CyrLinearScale,
} from './chart-scale';
import { CyrChartPress } from './chart-press';
import { CyrLegendMemory } from './legend-memory';
import type {
  CyrChartAnnotation,
  CyrChartDash,
  CyrChartDatum,
  CyrChartFormat,
  CyrChartLegendPosition,
  CyrChartPointEvent,
  CyrChartSeries,
  CyrChartSeriesType,
  CyrChartTooltipContext,
  CyrChartTooltipMode,
  CyrChartTooltipRow,
  CyrChartValue,
  CyrChartXAxis,
  CyrChartXType,
  CyrChartYAxis,
} from './chart.models';

/** Palette for series without a color: distinct hues that keep contrast in light and dark themes. */
export const CYR_CHART_PALETTE: readonly string[] = [
  'var(--ui-chart-1, var(--chart-1, var(--primary, #e0560f)))',
  'var(--ui-chart-2, var(--chart-2, #1d8296))',
  'var(--ui-chart-3, var(--chart-3, #b0862a))',
  'var(--ui-chart-4, var(--chart-4, #7c5cc4))',
  'var(--ui-chart-5, var(--chart-5, #3f9061))',
  'var(--ui-chart-6, var(--chart-6, #c43d6b))',
  'var(--ui-chart-7, var(--chart-7, #3f78c9))',
  'var(--ui-chart-8, var(--chart-8, #9a7454))',
];
const POSITIVE = 'var(--ui-chart-positive, #2f9a62)';
const NEGATIVE = 'var(--ui-chart-negative, #d0433a)';
const DASHES: Record<CyrChartDash, string | null> = { solid: null, dashed: '6 4', dotted: '1.5 4' };

let nextId = 0;

interface Series {
  readonly source: CyrChartSeries;
  readonly index: number;
  readonly type: CyrChartSeriesType;
  readonly color: string;
  readonly axis: 'left' | 'right';
  readonly data: readonly (CyrChartDatum | null)[];
  readonly visible: boolean;
}

interface Bar {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly color: string;
  readonly series: number;
  readonly index: number;
}

interface Text {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly anchor: 'start' | 'middle' | 'end';
}

interface Callout {
  readonly x: number;
  readonly y: number;
  readonly boxX: number;
  readonly boxY: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly detail?: string;
  readonly color: string;
}

/** Approximate width of a text in the 12px font of the ticks. */
const textWidth = (text: string, size = 12) => text.length * size * 0.56;

/** The numbers of a value that place it or give it its size. */
const MEASURES = ['y', 'low', 'high', 'open', 'close', 'size'] as const;

function toDatum(value: CyrChartValue | undefined): CyrChartDatum | null {
  if (value === null || value === undefined) {
    return null;
  }
  // A value that is not a number (NaN, Infinity) is a gap, like null: one of them must not take
  // the scale of the whole chart with it.
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { y: value } : null;
  }
  const wrong = MEASURES.filter((key) => value[key] !== undefined && !Number.isFinite(value[key]) && !(key === 'y' && value.y === null));
  return wrong.length === 0 ? value : { ...value, ...Object.fromEntries(wrong.map((key) => [key, undefined])) };
}

/** Values of a waterfall, where a total without a value takes the one the steps before it add up to. */
function withTotals(data: readonly (CyrChartDatum | null)[]): (CyrChartDatum | null)[] {
  let running = 0;
  return data.map((datum) => {
    if (!datum) {
      return datum;
    }
    running = datum.total ? (datum.y ?? running) : running + (datum.y ?? 0);
    return datum.total && datum.y !== running ? { ...datum, y: running } : datum;
  });
}

/** A range to draw an axis with: without valid values (no data, a date that is not one) it is 0 to 1. */
function rangeOf(min: number | null | undefined, max: number | null | undefined): [number, number] {
  return typeof min === 'number' && typeof max === 'number' ? [min, max] : [0, 1];
}

/** Template shared by the cartesian charts. */
export const CYR_CHART_TEMPLATE = `
    <figure [class]="rootClasses()">
      @if (heading() || description()) {
        <figcaption class="flex flex-col gap-1 text-center">
          @if (heading()) {
            <span [id]="id + '-title'" class="text-base font-semibold text-foreground">{{ heading() }}</span>
          }
          @if (description()) {
            <span class="text-sm text-muted-foreground">{{ description() }}</span>
          }
        </figcaption>
      }
      @if (legend() === 'top') {
        <ng-container *ngTemplateOutlet="legendTpl" />
      }
      <div
        #frame
        class="relative w-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md"
        tabindex="0"
        role="group"
        [style.height]="height()"
        [attr.aria-roledescription]="texts().chart"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="id + '-hint'"
        (keydown)="onKeydown($event)"
        (mousedown)="pressed.start()"
        (focus)="onFocus()"
        (blur)="clearActive()"
      >
        <svg class="block size-full overflow-visible select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" dir="ltr" aria-hidden="true">
          <defs>
            @for (gradient of view().gradients; track gradient.id) {
              <linearGradient [id]="gradient.id" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" [attr.stop-color]="gradient.color" [attr.stop-opacity]="gradient.opacity" />
                <stop offset="100%" [attr.stop-color]="gradient.color" stop-opacity="0.02" />
              </linearGradient>
            }
            <clipPath [id]="id + '-clip'">
              <rect [attr.x]="view().left" [attr.y]="view().top - 8" [attr.width]="view().right - view().left" [attr.height]="view().bottom - view().top + 16" />
            </clipPath>
          </defs>

          @for (band of view().bands; track $index) {
            <rect [attr.x]="band.x" [attr.y]="band.y" [attr.width]="band.width" [attr.height]="band.height" [attr.fill]="band.color" fill-opacity="0.08" />
            @if (band.label) {
              <text class="fill-muted-foreground text-[11px]" [attr.x]="band.x + 6" [attr.y]="band.labelY">{{ band.label }}</text>
            }
          }

          @for (tick of view().yTicks; track tick.y) {
            @if (yAxis().grid !== false) {
              <line class="stroke-border" [attr.x1]="view().left" [attr.x2]="view().right" [attr.y1]="tick.y" [attr.y2]="tick.y" stroke-width="1" />
            }
            <text class="fill-muted-foreground text-xs" [attr.x]="view().left - 8" [attr.y]="tick.y" text-anchor="end" dominant-baseline="middle">{{ tick.text }}</text>
          }
          @for (tick of view().y2Ticks; track tick.y) {
            <text class="fill-muted-foreground text-xs" [attr.x]="view().right + 8" [attr.y]="tick.y" dominant-baseline="middle">{{ tick.text }}</text>
          }
          @for (tick of view().xTicks; track tick.x) {
            @if (view().xGrid) {
              <line class="stroke-border" [attr.x1]="tick.x" [attr.x2]="tick.x" [attr.y1]="view().top" [attr.y2]="view().bottom" stroke-width="1" />
            }
            <text
              class="fill-muted-foreground text-xs"
              [attr.x]="tick.x"
              [attr.y]="view().bottom + (view().tilt ? 12 : 18)"
              [attr.text-anchor]="tick.anchor"
              [attr.transform]="view().tilt ? 'rotate(-35 ' + tick.x + ' ' + (view().bottom + 12) + ')' : null"
            >{{ tick.text }}</text>
          }
          <line class="stroke-border" [attr.x1]="view().left" [attr.x2]="view().right" [attr.y1]="view().bottom" [attr.y2]="view().bottom" stroke-width="1" />
          @for (title of view().axisTitles; track title.key) {
            <text class="fill-muted-foreground text-xs font-medium" [attr.transform]="title.transform" text-anchor="middle">{{ title.text }}</text>
          }

          <g [attr.clip-path]="'url(#' + id + '-clip)'" [class.cyr-chart-reveal]="animate()">
            @for (area of view().areas; track area.key) {
              <path [attr.d]="area.d" [attr.fill]="area.fill" stroke="none" />
            }
            @for (link of view().connectors; track $index) {
              <line class="stroke-muted-foreground" [attr.x1]="link.x1" [attr.x2]="link.x2" [attr.y1]="link.y" [attr.y2]="link.y" stroke-width="1" stroke-dasharray="3 3" />
            }
            @for (bar of view().bars; track bar.key) {
              <rect
                class="transition-opacity"
                [attr.x]="bar.x"
                [attr.y]="bar.y"
                [attr.width]="bar.width"
                [attr.height]="bar.height"
                [attr.rx]="bar.radius"
                [attr.fill]="bar.color"
                [attr.fill-opacity]="active() !== null && active() !== bar.index ? 0.45 : 1"
              />
            }
            @for (candle of view().candles; track candle.key) {
              <g class="transition-opacity" [attr.opacity]="active() !== null && active() !== candle.index ? 0.45 : 1">
                <line [attr.x1]="candle.x" [attr.x2]="candle.x" [attr.y1]="candle.y1" [attr.y2]="candle.y2" [attr.stroke]="candle.color" stroke-width="1.25" />
                <rect [attr.x]="candle.x - candle.width / 2" [attr.y]="candle.bodyY" [attr.width]="candle.width" [attr.height]="candle.bodyHeight" [attr.rx]="candle.radius" [attr.fill]="candle.color" />
              </g>
            }
            @for (line of view().lines; track line.key) {
              <path [attr.d]="line.d" fill="none" [attr.stroke]="line.color" [attr.stroke-width]="line.width" [attr.stroke-dasharray]="line.dash" stroke-linecap="round" stroke-linejoin="round" />
            }
            @for (dot of view().dots; track dot.key) {
              <circle
                [attr.cx]="dot.x"
                [attr.cy]="dot.y"
                [attr.r]="dot.r"
                [attr.fill]="dot.color"
                [attr.fill-opacity]="dot.opacity"
                [attr.stroke]="dot.bubble ? dot.color : 'var(--color-background)'"
                [attr.stroke-width]="dot.bubble ? 1 : 2"
              />
            }
          </g>

          @for (rule of view().rules; track $index) {
            <line [attr.x1]="rule.x1" [attr.x2]="rule.x2" [attr.y1]="rule.y1" [attr.y2]="rule.y2" [attr.stroke]="rule.color" stroke-width="1.25" [attr.stroke-dasharray]="rule.dash" />
            @if (rule.label) {
              <text class="text-[11px] font-medium" [attr.fill]="rule.color" [attr.x]="rule.labelX" [attr.y]="rule.labelY" [attr.text-anchor]="rule.anchor">{{ rule.label }}</text>
            }
          }

          @for (tag of view().tags; track $index) {
            <g class="transition-transform duration-300 ease-out motion-reduce:transition-none" [style.transform]="'translateY(' + tag.y + 'px)'">
              <rect class="fill-popover" [attr.x]="tag.x" y="-10" [attr.width]="tag.width" height="20" rx="5" [attr.stroke]="tag.color" stroke-width="1.5" />
              <circle [attr.cx]="tag.x + 8" cy="0" r="3" [attr.fill]="tag.color" />
              <text class="fill-popover-foreground text-[11px] font-semibold tabular-nums" [attr.x]="tag.x + 15" y="0" dominant-baseline="central">{{ tag.label }}</text>
            </g>
          }

          @if (hover(); as hover) {
            @if (hover.x !== null) {
              <line
                class="cyr-chart-glide stroke-muted-foreground"
                x1="0"
                x2="0"
                [attr.y1]="view().top"
                [attr.y2]="view().bottom"
                stroke-width="1"
                stroke-dasharray="4 4"
                [style.transform]="'translateX(' + hover.x + 'px)'"
              />
            }
            @for (dot of hover.dots; track dot.key) {
              <circle
                class="cyr-chart-glide"
                cx="0"
                cy="0"
                [attr.r]="dot.r"
                [attr.fill]="dot.color"
                stroke="var(--color-background)"
                stroke-width="2"
                [style.transform]="'translate(' + dot.x + 'px, ' + dot.y + 'px)'"
              />
            }
          }

          @for (callout of view().callouts; track $index) {
            <circle [attr.cx]="callout.x" [attr.cy]="callout.y" r="4.5" [attr.fill]="callout.color" stroke="var(--color-background)" stroke-width="2" />
            <line [attr.x1]="callout.x" [attr.y1]="callout.y" [attr.x2]="callout.boxX + 10" [attr.y2]="callout.boxY + callout.height / 2" [attr.stroke]="callout.color" stroke-width="1" stroke-dasharray="2 3" />
            <rect class="fill-popover stroke-border" [attr.x]="callout.boxX" [attr.y]="callout.boxY" [attr.width]="callout.width" [attr.height]="callout.height" rx="8" />
            <circle [attr.cx]="callout.boxX + 12" [attr.cy]="callout.boxY + 13" r="3.5" [attr.fill]="callout.color" />
            <text class="fill-popover-foreground text-xs font-semibold" [attr.x]="callout.boxX + 21" [attr.y]="callout.boxY + 17">{{ callout.label }}</text>
            @if (callout.detail) {
              <text class="text-[11px] font-medium" [attr.fill]="callout.color" [attr.x]="callout.boxX + 21" [attr.y]="callout.boxY + 32">{{ callout.detail }}</text>
            }
          }

          @for (label of seriesLabels(); track label.key) {
            <path class="cyr-chart-glide" fill="none" [attr.stroke]="label.color" stroke-width="1" stroke-opacity="0.7" [style.d]="label.link" />
          }
          @for (label of seriesLabels(); track label.key) {
            <g class="cyr-chart-glide" [style.transform]="'translate(' + label.left + 'px, ' + label.y + 'px)'">
              <rect class="fill-popover" x="0" y="-10" [attr.width]="label.width" height="20" rx="5" [attr.stroke]="label.color" stroke-width="1.5" />
              <circle cx="9" cy="0" r="3.5" [attr.fill]="label.color" />
              <text class="fill-popover-foreground text-[11px] font-semibold tabular-nums" x="17" y="0" dominant-baseline="central">{{ label.text }}</text>
            </g>
          }
          @if (axisMarks(); as marks) {
            @if (marks.y; as mark) {
              <g class="cyr-chart-trail" [style.transform]="'translateY(' + mark.y + 'px)'">
                <rect class="fill-popover stroke-border" [attr.x]="view().left - mark.width - 4" y="-10" [attr.width]="mark.width" height="20" rx="4" />
                <text class="fill-popover-foreground text-[11px] font-semibold tabular-nums" [attr.x]="view().left - 4 - mark.width / 2" y="0" text-anchor="middle" dominant-baseline="central">{{ mark.text }}</text>
              </g>
            }
            <g class="cyr-chart-glide" [style.transform]="'translateX(' + marks.x.left + 'px)'">
              <rect class="fill-popover stroke-border" x="0" [attr.y]="view().bottom + 4" [attr.width]="marks.x.width" height="20" rx="4" />
              <text class="fill-popover-foreground text-[11px] font-semibold" [attr.x]="marks.x.width / 2" [attr.y]="view().bottom + 14" text-anchor="middle" dominant-baseline="central">{{ marks.x.text }}</text>
            </g>
          }

          <rect
            class="fill-transparent"
            [class.cursor-pointer]="clickable()"
            [attr.x]="view().left"
            [attr.y]="view().top"
            [attr.width]="view().right - view().left"
            [attr.height]="view().bottom - view().top"
            (pointermove)="onPointer($event)"
            (pointerleave)="clearActive()"
            (click)="onPlotClick($event)"
          />
        </svg>
        @if (tooltip() && !labelMode() && tooltipState(); as state) {
          <div
            class="cyr-chart-glide pointer-events-none absolute top-0 left-0 z-10 min-w-40 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
            [style.transform]="'translate(' + state.left + 'px, ' + state.top + 'px)' + (state.flip ? ' translateX(-100%)' : '')"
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
      @if (legend() === 'bottom') {
        <ng-container *ngTemplateOutlet="legendTpl" />
      }

      <p [id]="id + '-hint'" class="sr-only">{{ texts().hint }}</p>
      <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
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

export const CYR_CHART_STYLES = `
    .cyr-chart-reveal {
      animation: cyr-chart-reveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes cyr-chart-reveal {
      from {
        clip-path: inset(0 100% 0 0);
      }
      to {
        clip-path: inset(0 0 0 0);
      }
    }

    /*
     * The crosshair, the labels and the panel glide to the hovered slot and slow down as they arrive;
     * a new slot picks the motion up from where it is. --ui-chart-glide sets how long it takes.
     */
    .cyr-chart-glide {
      transition:
        transform var(--ui-chart-glide, 550ms) cubic-bezier(0.16, 1, 0.3, 1),
        d var(--ui-chart-glide, 550ms) cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* The value beside the Y axis trails the pointer a little. */
    .cyr-chart-trail {
      transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-chart-reveal {
        animation: none;
      }

      .cyr-chart-glide,
      .cyr-chart-trail {
        transition: none;
      }
    }
  `;

/**
 * Engine of the cartesian charts: lines, areas, ranges, bars, waterfalls and bubbles on one or two
 * value axes, with a legend, a tooltip, annotations and a data table for screen readers. Each chart
 * component extends it with its own default series type.
 */
@Directive({ host: { class: 'block' } })
export abstract class CyrChartBase {
  /** Type of the series that do not set one. */
  protected abstract readonly defaultType: CyrChartSeriesType;

  readonly series = input.required<readonly CyrChartSeries[]>();
  /** One label per slot of the X axis: texts, numbers or dates. */
  readonly labels = input<readonly (string | number | Date)[]>([]);
  readonly xAxis = input<CyrChartXAxis>({});
  readonly yAxis = input<CyrChartYAxis>({});
  /** Right axis, for the series with `axis: 'right'`. */
  readonly y2Axis = input<CyrChartYAxis>({});
  readonly annotations = input<readonly CyrChartAnnotation[]>([]);
  /** Title shown above the chart; also its accessible name. */
  readonly heading = input<string | undefined>(undefined);
  readonly description = input<string | undefined>(undefined);
  /** Accessible name when there is no heading. */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly legend = input<CyrChartLegendPosition>('top');
  /** CSS height of the plot. */
  readonly height = input('20rem');
  readonly tooltip = input(true, { transform: booleanAttribute });
  /** How the hovered values show: a label beside each line, one panel, or `auto` (labels for lines and areas). */
  readonly tooltipMode = input<CyrChartTooltipMode>('auto');
  /** Corner radius of the bars, in pixels. */
  readonly barRadius = input(4, { transform: numberAttribute });
  /** Share of each slot taken by its bars, from 0.1 to 1. */
  readonly barWidth = input(0.7, { transform: numberAttribute });
  /** Draws the data from left to right on the first render. */
  readonly animate = input(true, { transform: booleanAttribute });
  readonly class = input('');

  /** Click on a bar or a bubble, or Enter on the active value. */
  readonly pointClick = output<CyrChartPointEvent>();

  /** Custom tooltip: `<ng-template #tooltip let-title let-rows="rows">`. */
  readonly tooltipTemplate = contentChild<TemplateRef<CyrChartTooltipContext>>('tooltip');

  protected readonly id = `cyr-chart-${nextId++}`;
  private readonly i18n = inject(CyrI18n);
  protected readonly texts = computed(() => this.i18n.texts().chart);
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');

  private readonly size = signal({ width: 640, height: 320 });
  private readonly toggled = new CyrLegendMemory();
  /** Visibility per series index; the legend toggles it, and new data keeps what it shows and hides. */
  private readonly visibility = linkedSignal(() => this.toggled.apply(this.series()));
  /** Active slot (index mode) or active point key (scatter mode). */
  protected readonly active = signal<number | null>(null);
  private readonly activePoint = signal<{ series: number; index: number } | null>(null);
  private readonly pointerY = signal<number | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sync = inject(CYR_CHART_SYNC, { optional: true });
  /** True while the active slot comes from another chart of the sync group. */
  private readonly remote = signal(false);

  constructor() {
    const sync = this.sync;
    if (sync) {
      effect(() => {
        const { source, index } = sync.state();
        untracked(() => {
          if (source !== null && source !== this.id && !this.pointMode()) {
            this.remote.set(index !== null);
            this.pointerY.set(null);
            this.active.set(index !== null && index < this.count() ? index : null);
          }
        });
      });
      effect(() => {
        const index = this.active();
        untracked(() => {
          if (!this.remote()) {
            sync.publish(this.id, index);
          }
        });
      });
    }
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

  protected readonly rootClasses = computed(() => cn('m-0 flex w-full flex-col gap-4', this.class()));
  protected readonly label = computed(() => this.heading() ?? this.ariaLabel() ?? this.texts().chart);
  protected readonly dataCaption = computed(() => cyrFormat(this.texts().data, this.label()));

  private readonly normalized = computed<Series[]>(() => {
    const visibility = this.visibility();
    return this.series().map((source, index) => ({
      source,
      index,
      type: source.type ?? this.defaultType,
      color: cyrSafeColor(source.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length],
      axis: source.axis ?? 'left',
      data: (source.type ?? this.defaultType) === 'waterfall' ? withTotals(source.data.map(toDatum)) : source.data.map(toDatum),
      visible: visibility[index] ?? true,
    }));
  });

  private readonly xType = computed<CyrChartXType>(() => {
    const configured = this.xAxis().type;
    if (configured) {
      return configured;
    }
    const first = this.labels().find((label) => label !== null && label !== undefined);
    if (first instanceof Date) {
      return 'time';
    }
    const series = this.normalized();
    if (series.length > 0 && series.every((item) => item.type === 'scatter')) {
      return 'linear';
    }
    return 'category';
  });

  /** Scatter charts track the nearest point; the rest track the nearest slot. */
  private readonly pointMode = computed(() => {
    const visible = this.normalized().filter((series) => series.visible);
    return visible.length > 0 && visible.every((series) => series.type === 'scatter');
  });

  private readonly count = computed(() =>
    Math.max(this.labels().length, ...this.normalized().map((series) => series.data.length), 0),
  );

  private format(value: number, format: CyrChartFormat | undefined, digits = 2): string {
    if (typeof format === 'function') {
      return format(value);
    }
    return new Intl.NumberFormat(this.i18n.locale(), format ?? { maximumFractionDigits: digits }).format(value);
  }

  /** Number of a value of the X axis, or NaN when it has none (a date that is not one). */
  private xOf(value: unknown): number {
    const x = timeOf(value);
    return this.xType() !== 'time' || isTime(x) ? x : NaN;
  }

  /** Bottom and top of each value: stacks add up, waterfalls run a total. */
  private readonly extents = computed(() => {
    const series = this.normalized();
    const count = this.count();
    const result = new Map<number, ([number, number] | null)[]>();
    const positive = new Map<string, number[]>();
    const negative = new Map<string, number[]>();
    for (const item of series) {
      const values: ([number, number] | null)[] = [];
      if (item.type === 'waterfall') {
        let running = 0;
        for (let i = 0; i < count; i++) {
          const datum = item.data[i];
          if (!datum || datum.y === null || datum.y === undefined) {
            values.push(null);
            continue;
          }
          if (datum.total) {
            running = datum.y;
            values.push([0, running]);
          } else {
            values.push([running, running + datum.y]);
            running += datum.y;
          }
        }
      } else if (item.type === 'range' || item.type === 'candle') {
        for (let i = 0; i < count; i++) {
          const datum = item.data[i];
          values.push(datum && datum.low !== undefined && datum.high !== undefined ? [datum.low, datum.high] : null);
        }
      } else if (item.source.stack && (item.type === 'bar' || item.type === 'area') && item.visible) {
        const key = `${item.axis}:${item.source.stack}`;
        const up = positive.get(key) ?? new Array<number>(count).fill(0);
        const down = negative.get(key) ?? new Array<number>(count).fill(0);
        positive.set(key, up);
        negative.set(key, down);
        for (let i = 0; i < count; i++) {
          const y = item.data[i]?.y;
          if (y === null || y === undefined) {
            values.push(null);
          } else if (y >= 0 || item.type === 'area') {
            values.push([up[i], up[i] + y]);
            up[i] += y;
          } else {
            values.push([down[i], down[i] + y]);
            down[i] += y;
          }
        }
      } else {
        for (let i = 0; i < count; i++) {
          const y = item.data[i]?.y;
          values.push(y === null || y === undefined ? null : [0, y]);
        }
      }
      result.set(item.index, values);
    }
    return result;
  });

  private domainFor(axis: 'left' | 'right', config: CyrChartYAxis, plotHeight: number): { domain: [number, number]; ticks: number[] } | null {
    const series = this.normalized().filter((item) => item.visible && item.axis === axis);
    if (series.length === 0 && axis === 'right') {
      return null;
    }
    let min = Infinity;
    let max = -Infinity;
    const extents = this.extents();
    for (const item of series) {
      const zero = item.type === 'bar' || item.type === 'waterfall' || item.type === 'area';
      for (const extent of extents.get(item.index) ?? []) {
        if (!extent) {
          continue;
        }
        const [from, to] = extent;
        const spread = zero || item.type === 'range' || item.type === 'candle';
        const low = spread ? Math.min(from, to) : to;
        const high = spread ? Math.max(from, to) : to;
        min = Math.min(min, low);
        max = Math.max(max, high);
      }
    }
    for (const note of this.annotations()) {
      const onAxis = (note.axis ?? 'y') === (axis === 'left' ? 'y' : 'y2');
      const value = note.type === 'line' ? note.value : note.type === 'point' ? note.y : null;
      if (onAxis && typeof value === 'number' && Number.isFinite(value)) {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    if (min === Infinity) {
      min = 0;
      max = 1;
    }
    const count = config.ticks ?? Math.max(2, Math.min(8, Math.round(plotHeight / 56)));
    const from = finite(config.min);
    const to = finite(config.max);
    if (from !== null || to !== null) {
      const low = from ?? min;
      const high = to ?? (max === low ? low + 1 : max);
      return { domain: [low, high], ticks: ticksWithin(low, high, count) };
    }
    return valueDomain(min, max, count);
  }

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const series = this.normalized();
    const visible = series.filter((item) => item.visible);
    const labels = this.labels();
    const count = this.count();
    const xType = this.xType();
    const xAxis = this.xAxis();
    const yAxis = this.yAxis();
    const y2Axis = this.y2Axis();
    const locale = this.i18n.locale();
    const extents = this.extents();

    // First pass: the domains with a provisional height, to measure the tick labels.
    const roughPlot = height - 40;
    const left = this.domainFor('left', yAxis, roughPlot) ?? niceDomain(0, 1);
    const right = this.domainFor('right', y2Axis, roughPlot);
    const digits = { left: axisDigits(left), right: right ? axisDigits(right) : 2, x: 2 };
    const leftTexts = left.ticks.map((tick) => this.format(tick, yAxis.format, digits.left));
    const rightTexts = right?.ticks.map((tick) => this.format(tick, y2Axis.format, digits.right)) ?? [];

    const marginLeft = Math.ceil(Math.max(0, ...leftTexts.map((text) => textWidth(text)))) + 14 + (yAxis.title ? 20 : 0);
    // Tags of line annotations sit right of the plot, so they take room there.
    const tagWidth = Math.max(0, ...this.annotations().map((note) => (note.type === 'line' && note.tag && note.label ? textWidth(note.label, 11) + 26 : 0)));
    const marginRight = right
      ? Math.ceil(Math.max(0, ...rightTexts.map((text) => textWidth(text)))) + 14 + (y2Axis.title ? 20 : 0)
      : Math.max(16, tagWidth + 8);
    // Category labels that do not fit side by side are tilted when there are few of them, or thinned out.
    const categoryTexts = xType === 'category' ? Array.from({ length: count }, (_, i) => this.labelText(i)) : [];
    const widestCategory = Math.max(0, ...categoryTexts.map((text) => textWidth(text)));
    const categorySlot = (width - marginLeft - marginRight) / Math.max(1, count);
    const tilt = xType === 'category' && widestCategory + 10 > categorySlot && count <= 12;
    const margin = {
      left: marginLeft,
      right: marginRight,
      top: 12,
      bottom: 28 + (tilt ? Math.ceil(widestCategory * 0.57) : 0) + (xAxis.title ? 20 : 0),
    };
    const plot = { left: margin.left, right: Math.max(margin.left + 10, width - margin.right), top: margin.top, bottom: Math.max(margin.top + 10, height - margin.bottom) };
    const plotWidth = plot.right - plot.left;

    const yLeft = linearScale(left.domain, [plot.bottom, plot.top]);
    const yRight = right ? linearScale(right.domain, [plot.bottom, plot.top]) : yLeft;
    const yOf = (axis: 'left' | 'right') => (axis === 'right' ? yRight : yLeft);

    // X positions.
    const slot = plotWidth / Math.max(1, count);
    let xScale: CyrLinearScale | null = null;
    let xTicks: { x: number; text: string; anchor: 'start' | 'middle' | 'end' }[] = [];
    let timeUnit: ReturnType<typeof timeTicks>['unit'] = 'day';
    const pad = slot / 2;
    const given = (value: number | Date | undefined) => (value === undefined ? null : finite(this.xOf(value)));
    if (xType === 'time') {
      // A point without a label can bring its own date.
      const dates = series.flatMap((item) => item.data.map((datum, i) => labels[i] ?? datum?.x));
      const times = extent([...labels, ...dates].map((date) => this.xOf(date)));
      const [min, max] = rangeOf(given(xAxis.min) ?? times?.[0], given(xAxis.max) ?? times?.[1]);
      const hasBars = visible.some((item) => item.type === 'bar' || item.type === 'waterfall' || item.type === 'candle');
      xScale = linearScale([min, max], hasBars ? [plot.left + pad, plot.right - pad] : [plot.left, plot.right]);
      const ticks = timeTicks(min, max, Math.max(2, Math.floor(plotWidth / 110)));
      timeUnit = ticks.unit;
      xTicks = ticks.ticks.map((tick) => ({ x: xScale!(tick), text: timeTickLabel(tick, ticks.unit, locale), anchor: 'middle' as const }));
    } else if (xType === 'linear') {
      const values = extent(series.flatMap((item) => item.data.map((datum, i) => this.xOf(datum?.x ?? labels[i]))));
      const [min, max] = rangeOf(given(xAxis.min) ?? values?.[0], given(xAxis.max) ?? values?.[1]);
      const nice = given(xAxis.min) !== null || given(xAxis.max) !== null ? { domain: [min, max] as [number, number], ticks: ticksWithin(min, max, Math.max(2, Math.floor(plotWidth / 90))) } : niceDomain(min, max, Math.max(2, Math.floor(plotWidth / 90)));
      xScale = linearScale(nice.domain, [plot.left, plot.right]);
      digits.x = axisDigits(nice);
      xTicks = nice.ticks.map((tick) => ({ x: xScale!(tick), text: this.format(tick, xAxis.format, digits.x), anchor: 'middle' as const }));
    } else {
      const every = tilt ? 1 : Math.max(1, Math.ceil((widestCategory + 12) / Math.max(1, slot)));
      xTicks = categoryTexts
        .map((text, i) => ({ x: plot.left + slot * (i + 0.5), text, anchor: tilt ? ('end' as const) : ('middle' as const) }))
        .filter((_, i) => i % every === 0);
    }
    /** Middle of a slot or a point, or null when its label or its x says nothing: it is not drawn. */
    const xAt = (item: Series | null, i: number): number | null => {
      if (xType === 'category') {
        return plot.left + slot * (i + 0.5);
      }
      const datum = item?.data[i];
      const raw = xType === 'linear' ? (datum?.x ?? labels[i]) : (labels[i] ?? datum?.x);
      return finite(xScale!(this.xOf(raw)));
    };
    const pointAt = (item: Series, i: number, y: number): [number, number] | null => {
      const x = xAt(item, i);
      return x === null ? null : [x, y];
    };
    const slotWidth = xType === 'category' ? slot : plotWidth / Math.max(1, count);

    // Bars: one column per stack (or per series without a stack) in each slot.
    const barSeries = visible.filter((item) => item.type === 'bar' || item.type === 'waterfall');
    const columns: string[] = [];
    for (const item of barSeries) {
      const column = item.source.stack ? `${item.axis}:${item.source.stack}` : `#${item.index}`;
      if (!columns.includes(column)) {
        columns.push(column);
      }
    }
    const share = Math.min(1, Math.max(0.1, this.barWidth()));
    const groupWidth = slotWidth * share;
    const gap = columns.length > 1 ? Math.min(4, groupWidth * 0.08) : 0;
    const columnWidth = Math.max(1, (groupWidth - gap * (columns.length - 1)) / Math.max(1, columns.length));
    const bars: Bar[] = [];
    const connectors: { x1: number; x2: number; y: number }[] = [];
    for (const item of barSeries) {
      const column = columns.indexOf(item.source.stack ? `${item.axis}:${item.source.stack}` : `#${item.index}`);
      const scale = yOf(item.axis);
      const values = extents.get(item.index) ?? [];
      let previous: { x: number; y: number } | null = null;
      values.forEach((extent, i) => {
        const center = xAt(item, i);
        if (!extent || center === null) {
          previous = null;
          return;
        }
        const x = center - groupWidth / 2 + column * (columnWidth + gap);
        const [from, to] = extent;
        const y0 = scale(from);
        const y1 = scale(to);
        const top = Math.min(y0, y1);
        const barHeight = Math.max(1, Math.abs(y1 - y0));
        const datum = item.data[i]!;
        const own = cyrSafeColor(datum.color);
        let color = own ?? item.color;
        if (item.type === 'waterfall' && own === undefined) {
          color = datum.total ? item.color : (datum.y ?? 0) >= 0 ? POSITIVE : NEGATIVE;
        }
        const stackedGap = item.source.stack ? 1 : 0;
        bars.push({
          key: `${item.index}-${i}`,
          x,
          y: top + stackedGap,
          width: columnWidth,
          height: Math.max(1, barHeight - stackedGap * 2),
          radius: Math.min(this.barRadius(), columnWidth / 2, barHeight / 2),
          color,
          series: item.index,
          index: i,
        });
        if (item.type === 'waterfall') {
          if (previous) {
            connectors.push({ x1: previous.x, x2: x, y: previous.y });
          }
          previous = { x: x + columnWidth, y: scale(to) };
        }
      });
    }

    // Candles: a wick from low to high and a body from open to close, centered in the slot.
    const candles: { key: string; x: number; y1: number; y2: number; bodyY: number; bodyHeight: number; width: number; radius: number; color: string; index: number }[] = [];
    const candleWidth = Math.max(1, Math.min(28, slotWidth * share * 0.8));
    for (const item of visible.filter((series) => series.type === 'candle')) {
      const scale = yOf(item.axis);
      item.data.forEach((datum, i) => {
        const x = xAt(item, i);
        if (!datum || x === null || datum.low === undefined || datum.high === undefined || datum.open === undefined || datum.close === undefined) {
          return;
        }
        const top = scale(Math.max(datum.open, datum.close));
        const bottom = scale(Math.min(datum.open, datum.close));
        candles.push({
          key: `c${item.index}-${i}`,
          x,
          y1: scale(datum.high),
          y2: scale(datum.low),
          bodyY: top,
          bodyHeight: Math.max(1, bottom - top),
          width: candleWidth,
          radius: Math.min(2, candleWidth / 4),
          color: cyrSafeColor(datum.color) ?? (datum.close >= datum.open ? POSITIVE : NEGATIVE),
          index: i,
        });
      });
    }

    // Lines, areas, ranges and bubbles.
    const areas: { key: string; d: string; fill: string }[] = [];
    const lines: { key: string; d: string; color: string; width: number; dash: string | null }[] = [];
    const dots: { key: string; x: number; y: number; r: number; color: string; opacity: number; bubble: boolean; series: number; index: number }[] = [];
    const gradients: { id: string; color: string; opacity: number }[] = [];
    const sizes = visible.filter((item) => item.type === 'scatter').flatMap((item) => item.data.map((datum) => datum?.size ?? 0));
    const maxSize = extent(sizes)?.[1] ?? 0;
    const maxRadius = Math.max(8, Math.min(36, plotWidth / 18));
    for (const item of visible) {
      const scale = yOf(item.axis);
      const values = extents.get(item.index) ?? [];
      const curve = item.source.curve ?? 'smooth';
      const dash = DASHES[item.source.dash ?? 'solid'];
      if (item.type === 'line' || item.type === 'area') {
        const top = values.map((extent, i) => (extent ? pointAt(item, i, scale(extent[1])) : null));
        if (item.type === 'area') {
          // From zero, or from the end of its own axis that is closer to it.
          const base = Math.max(scale.domain[0], Math.min(0, scale.domain[1]));
          const bottom = values.map((extent, i) => (extent ? pointAt(item, i, scale(item.source.stack ? extent[0] : base)) : null));
          const gradient = `${this.id}-g${item.index}`;
          gradients.push({ id: gradient, color: item.color, opacity: item.source.opacity ?? 0.35 });
          areas.push({ key: `a${item.index}`, d: areaPath(top, bottom, curve), fill: `url(#${gradient})` });
        }
        lines.push({ key: `l${item.index}`, d: linePath(top, curve), color: item.color, width: 2.25, dash });
        if (item.source.markers) {
          top.forEach((point, i) => {
            if (point) {
              dots.push({ key: `m${item.index}-${i}`, x: point[0], y: point[1], r: 3.5, color: item.color, opacity: 1, bubble: false, series: item.index, index: i });
            }
          });
        }
      } else if (item.type === 'range') {
        const high = values.map((extent, i) => (extent ? pointAt(item, i, scale(extent[1])) : null));
        const low = values.map((extent, i) => (extent ? pointAt(item, i, scale(extent[0])) : null));
        areas.push({ key: `r${item.index}`, d: areaPath(high, low, curve), fill: `color-mix(in oklab, ${item.color} ${Math.round((item.source.opacity ?? 0.28) * 100)}%, transparent)` });
        lines.push({ key: `rh${item.index}`, d: linePath(high, curve), color: item.color, width: 1, dash: null });
        lines.push({ key: `rl${item.index}`, d: linePath(low, curve), color: item.color, width: 1, dash: null });
      } else if (item.type === 'scatter') {
        item.data.forEach((datum, i) => {
          const x = xAt(item, i);
          if (!datum || x === null || datum.y === null || datum.y === undefined) {
            return;
          }
          const r = maxSize > 0 && datum.size !== undefined ? Math.max(4, Math.sqrt(Math.max(0, datum.size) / maxSize) * maxRadius) : 6;
          dots.push({
            key: `s${item.index}-${i}`,
            x,
            y: scale(datum.y),
            r,
            color: cyrSafeColor(datum.color) ?? item.color,
            opacity: item.source.opacity ?? 0.7,
            bubble: true,
            series: item.index,
            index: i,
          });
        });
      }
    }
    // Small bubbles on top of big ones.
    dots.sort((a, b) => Number(a.bubble && b.bubble) * (b.r - a.r));

    // Annotations. The ones outside of the plot are left out: a date before the window, a category or
    // an axis that is not there. NaN is the position of a value that has none.
    const xValue = (value: number | Date | string, edge: 'start' | 'center' | 'end' = 'center'): number => {
      if (xType === 'category') {
        const index = typeof value === 'number' ? value : labels.findIndex((labelValue) => String(labelValue) === String(value) || (labelValue instanceof Date && value instanceof Date && labelValue.getTime() === value.getTime()));
        const offset = edge === 'start' ? 0 : edge === 'end' ? 1 : 0.5;
        return typeof value !== 'number' && index < 0 ? NaN : plot.left + slot * (index + offset);
      }
      return xScale!(timeOf(value));
    };
    const yValue = (axis: string, value: unknown): number => (axis === 'y2' ? yRight : yLeft)(value === null ? NaN : Number(value));
    const across = (x: number) => x >= plot.left - 0.5 && x <= plot.right + 0.5;
    const down = (y: number) => y >= plot.top - 0.5 && y <= plot.bottom + 0.5;
    const bands: { x: number; y: number; width: number; height: number; color: string; label?: string; labelY: number }[] = [];
    const rules: { x1: number; x2: number; y1: number; y2: number; color: string; dash: string | null; label?: string; labelX: number; labelY: number; anchor: 'start' | 'end' | 'middle' }[] = [];
    const tags: { x: number; y: number; width: number; label: string; color: string }[] = [];
    const callouts: Callout[] = [];
    for (const note of this.annotations()) {
      const color = cyrSafeColor(note.color) ?? 'var(--color-muted-foreground)';
      const axis = note.axis ?? (note.type === 'point' ? 'y' : note.type === 'band' ? 'x' : 'y');
      if (axis === 'y2' && !right) {
        continue;
      }
      if (note.type === 'band') {
        if (axis === 'x') {
          const x1 = Math.max(plot.left, xValue(note.from, 'start'));
          const x2 = Math.min(plot.right, xValue(note.to, 'end'));
          if (x1 <= x2) {
            bands.push({ x: x1, y: plot.top, width: x2 - x1, height: plot.bottom - plot.top, color, label: note.label, labelY: plot.top + 14 });
          }
        } else {
          const ends = [yValue(axis, note.to), yValue(axis, note.from)];
          const y1 = Math.max(plot.top, Math.min(...ends));
          const y2 = Math.min(plot.bottom, Math.max(...ends));
          if (y1 <= y2) {
            bands.push({ x: plot.left, y: y1, width: plotWidth, height: y2 - y1, color, label: note.label, labelY: y1 + 14 });
          }
        }
      } else if (note.type === 'line') {
        const dash = DASHES[note.dash ?? 'dashed'];
        if (axis === 'x') {
          const x = xValue(note.value);
          if (!across(x)) {
            continue;
          }
          rules.push({ x1: x, x2: x, y1: plot.top, y2: plot.bottom, color, dash, label: note.label, labelX: x + 4, labelY: plot.top + 12, anchor: 'start' });
        } else {
          const y = yValue(axis, note.value);
          if (Number.isNaN(y)) {
            continue;
          }
          if (note.tag && note.label) {
            if (down(y)) {
              rules.push({ x1: plot.left, x2: plot.right, y1: y, y2: y, color, dash: DASHES[note.dash ?? 'dotted'], labelX: 0, labelY: 0, anchor: 'end' });
            }
            // The tag of a value out of range stays at the edge it is past.
            tags.push({ x: plot.right + 4, y: Math.max(plot.top, Math.min(plot.bottom, y)), width: textWidth(note.label, 11) + 20, label: note.label, color });
          } else if (down(y)) {
            rules.push({ x1: plot.left, x2: plot.right, y1: y, y2: y, color, dash, label: note.label, labelX: plot.right - 4, labelY: y - 6, anchor: 'end' });
          }
        }
      } else {
        const x = xValue(note.x);
        const y = yValue(axis, note.y);
        if (!across(x) || !down(y)) {
          continue;
        }
        const boxWidth = Math.max(textWidth(note.label, 12), textWidth(note.detail ?? '', 11)) + 32;
        const boxHeight = note.detail ? 42 : 26;
        const boxX = x + 14 + boxWidth > plot.right ? x - 14 - boxWidth : x + 14;
        const boxY = Math.max(plot.top, Math.min(plot.bottom - boxHeight, y - boxHeight - 12));
        callouts.push({ x, y, boxX, boxY, width: boxWidth, height: boxHeight, label: note.label, detail: note.detail, color: cyrSafeColor(note.color) ?? 'var(--color-primary)' });
      }
    }

    const axisTitles: { key: string; text: string; transform: string }[] = [];
    if (yAxis.title) {
      axisTitles.push({ key: 'y', text: yAxis.title, transform: `translate(12 ${(plot.top + plot.bottom) / 2}) rotate(-90)` });
    }
    if (right && y2Axis.title) {
      axisTitles.push({ key: 'y2', text: y2Axis.title, transform: `translate(${width - 12} ${(plot.top + plot.bottom) / 2}) rotate(90)` });
    }
    if (xAxis.title) {
      axisTitles.push({ key: 'x', text: xAxis.title, transform: `translate(${(plot.left + plot.right) / 2} ${height - 6})` });
    }
    // Keeps the first and last x labels inside the frame.
    xTicks = xTicks.map((tick) => {
      if (tilt) {
        return tick;
      }
      const half = textWidth(tick.text) / 2;
      if (tick.x - half < 0) {
        return { ...tick, anchor: 'start' as const };
      }
      if (tick.x + half > width) {
        return { ...tick, anchor: 'end' as const };
      }
      return tick;
    });

    return {
      width,
      height,
      ...plot,
      xGrid: xAxis.grid ?? xType !== 'category',
      tilt,
      xAt,
      xType,
      timeUnit,
      digits,
      yLeft,
      yRight,
      yTicks: left.ticks.map((tick, i) => ({ y: yLeft(tick), text: leftTexts[i] })),
      y2Ticks: right ? right.ticks.map((tick, i) => ({ y: yRight(tick), text: rightTexts[i] })) : [],
      xTicks,
      axisTitles,
      bars,
      candles,
      connectors,
      areas,
      lines,
      dots,
      gradients,
      bands,
      rules,
      tags,
      callouts,
    };
  });

  /** Text of a slot: the label, or the formatted date. */
  private labelText(index: number, long = false): string {
    const value = this.labels()[index];
    const time = value instanceof Date || this.xType() === 'time' ? timeOf(value) : NaN;
    if (isTime(time)) {
      const unit = this.xType() === 'time' ? this.view().timeUnit : 'day';
      if (!long) {
        return timeTickLabel(time, unit, this.i18n.locale());
      }
      const options = this.xAxis().dateFormat ?? (unit === 'hour' || unit === 'minute' || unit === 'second' ? { dateStyle: 'medium', timeStyle: 'short' } : { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });
      return new Intl.DateTimeFormat(this.i18n.locale(), options).format(time);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return this.format(value, this.xAxis().format);
    }
    // Without a label, or with one that is not a date or a number, the slot goes by its position.
    return typeof value === 'string' ? value : String(index + 1);
  }

  /** A value of an axis as text. */
  private axisText(axis: 'left' | 'right', value: number): string {
    return this.format(value, axis === 'right' ? this.y2Axis().format : this.yAxis().format, this.view().digits[axis]);
  }

  /** The value of a series as text, or null when it has none. */
  private valueText(item: Series, datum: CyrChartDatum): string | null {
    if (item.type === 'range') {
      return datum.low === undefined || datum.high === undefined ? null : `${this.axisText(item.axis, datum.low)} – ${this.axisText(item.axis, datum.high)}`;
    }
    const value = item.type === 'candle' ? datum.close : datum.y;
    if (value === undefined || value === null) {
      return null;
    }
    return `${item.type === 'waterfall' && !datum.total && value > 0 ? '+' : ''}${this.axisText(item.axis, value)}`;
  }

  /** The x of a point as text; empty when it has none. */
  private xText(x: number | Date | null | undefined): string {
    if (x === undefined || x === null || !Number.isFinite(timeOf(x))) {
      return '';
    }
    return typeof x === 'number' ? this.format(x, this.xAxis().format, this.view().digits.x) : String(x);
  }

  private rowsAt(index: number, only?: number): CyrChartTooltipRow[] {
    const extents = this.extents();
    return this.normalized()
      .filter((item) => item.visible && (only === undefined || item.index === only))
      .flatMap((item) => {
        const datum = item.data[index];
        const value = datum ? this.valueText(item, datum) : null;
        if (!datum || value === null) {
          return [];
        }
        const extent = extents.get(item.index)?.[index];
        const own = cyrSafeColor(datum.color);
        let color = own ?? (item.type === 'waterfall' && !datum.total ? ((datum.y ?? 0) >= 0 ? POSITIVE : NEGATIVE) : item.color);
        let raw = datum;
        if (item.type === 'candle') {
          const texts = this.texts();
          color = own ?? ((datum.close ?? 0) >= (datum.open ?? 0) ? POSITIVE : NEGATIVE);
          // Open, high and low go to the detail rows; the row itself shows the close.
          const prices: Record<string, string> = {};
          for (const [key, price] of [[texts.open, datum.open], [texts.high, datum.high], [texts.low, datum.low]] as const) {
            if (price !== undefined) {
              prices[key] = this.axisText(item.axis, price);
            }
          }
          raw = { ...datum, details: { ...prices, ...datum.details } };
        }
        return [
          {
            name: item.type === 'candle' ? `${datum.label ?? item.source.name} · ${this.texts().close}` : (datum.label ?? item.source.name),
            color,
            value,
            raw,
            total: item.type === 'waterfall' && !datum.total && extent ? this.axisText(item.axis, extent[1]) : undefined,
          },
        ];
      });
  }

  protected details(datum: CyrChartDatum): [string, string][] {
    const rows: [string, string][] = [];
    if (this.pointMode()) {
      const x = this.xText(datum.x);
      if (x) {
        rows.push([this.xAxis().title ?? 'x', x]);
      }
      if (datum.size !== undefined) {
        rows.push([this.texts().size, this.format(datum.size, undefined)]);
      }
    }
    for (const [key, value] of Object.entries(datum.details ?? {})) {
      rows.push([key, typeof value === 'number' ? this.format(value, undefined) : value]);
    }
    return rows;
  }

  /** Crosshair and highlighted dots of the active slot or point. */
  protected readonly hover = computed(() => {
    const view = this.view();
    const point = this.activePoint();
    if (this.pointMode()) {
      if (!point) {
        return null;
      }
      const dot = view.dots.find((item) => item.series === point.series && item.index === point.index);
      return dot ? { x: null, dots: [{ key: 0, x: dot.x, y: dot.y, r: dot.r + 2, color: dot.color }] } : null;
    }
    const index = this.active();
    if (index === null) {
      return null;
    }
    const extents = this.extents();
    const dots = this.normalized()
      .filter((item) => item.visible && (item.type === 'line' || item.type === 'area'))
      .flatMap((item) => {
        const extent = extents.get(item.index)?.[index];
        const x = view.xAt(item, index);
        if (!extent || x === null) {
          return [];
        }
        return [{ key: item.index, x, y: (item.axis === 'right' ? view.yRight : view.yLeft)(extent[1]), r: 4.5, color: item.color }];
      });
    return { x: view.xAt(null, index), dots };
  });

  protected readonly tooltipState = computed(() => {
    const view = this.view();
    let context: CyrChartTooltipContext;
    let x: number;
    let y: number;
    if (this.pointMode()) {
      const point = this.activePoint();
      const dot = point && view.dots.find((item) => item.series === point.series && item.index === point.index);
      if (!point || !dot) {
        return null;
      }
      const rows = this.rowsAt(point.index, point.series);
      const series = this.normalized()[point.series];
      context = { $implicit: rows[0]?.raw.label ?? series.source.name, rows: rows.map((row) => ({ ...row, name: series.source.name })), index: point.index };
      x = dot.x + dot.r;
      y = dot.y - 12;
    } else {
      const index = this.active();
      if (index === null) {
        return null;
      }
      const rows = this.rowsAt(index);
      if (rows.length === 0) {
        return null;
      }
      context = { $implicit: this.labelText(index, true), rows, index };
      const center = view.xAt(null, index) ?? view.left;
      const bars = view.bars.filter((bar) => bar.index === index);
      const candles = view.candles.filter((candle) => candle.index === index);
      const tops = [...bars.map((bar) => bar.y), ...candles.map((candle) => candle.y1), ...(this.hover()?.dots.map((dot) => dot.y) ?? [])];
      const right = Math.max(center, ...bars.map((bar) => bar.x + bar.width), ...candles.map((candle) => candle.x + candle.width / 2));
      const left = Math.min(center, ...bars.map((bar) => bar.x), ...candles.map((candle) => candle.x - candle.width / 2));
      const flip = right + 12 + 190 > view.width;
      return {
        context,
        flip,
        left: flip ? left - 12 : right + 12,
        // The panel keeps the same gap above the highest bar, candle or point of the slot.
        top: Math.max(0, Math.min(view.bottom - 90, (tops.length ? Math.min(...tops) : (this.pointerY() ?? view.top + 20)) - 12)),
      };
    }
    const estimated = 190;
    const flip = x + 14 + estimated > view.width;
    return {
      context,
      flip,
      left: flip ? x - 14 : x + 14,
      top: Math.max(0, Math.min(view.bottom - 90, y - 20)),
    };
  });

  /** Labels mode: every visible series is a line or an area, unless the chart asks for one mode. */
  protected readonly labelMode = computed(() => {
    if (this.pointMode()) {
      return false;
    }
    const mode = this.tooltipMode();
    if (mode !== 'auto') {
      return mode === 'labels';
    }
    const visible = this.normalized().filter((item) => item.visible);
    return !this.tooltipTemplate() && visible.length > 0 && visible.every((item) => item.type === 'line' || item.type === 'area');
  });

  /**
   * One label per line or area at the height of its value, beside the crosshair. Labels that would
   * overlap are pushed apart in the order of their values, so they swap places when the lines cross.
   */
  protected readonly seriesLabels = computed(() => {
    const index = this.active();
    if (!this.tooltip() || !this.labelMode() || index === null) {
      return [];
    }
    const view = this.view();
    const extents = this.extents();
    const labels = this.normalized()
      .filter((item) => item.visible && (item.type === 'line' || item.type === 'area'))
      .flatMap((item) => {
        const extent = extents.get(item.index)?.[index];
        const datum = item.data[index];
        const dotX = view.xAt(item, index);
        if (!extent || !datum || dotX === null) {
          return [];
        }
        const text = `${datum.label ?? item.source.name}: ${this.valueText(item, datum) ?? ''}`;
        const y = (item.axis === 'right' ? view.yRight : view.yLeft)(extent[1]);
        return [{ key: item.index, color: item.color, text, width: textWidth(text, 11) + 24, dotX, dotY: y, y }];
      })
      .sort((a, b) => a.dotY - b.dotY);
    const gap = 24;
    const top = view.top + 10;
    const bottom = view.bottom - 10;
    for (let i = 0; i < labels.length; i++) {
      labels[i].y = Math.max(labels[i].y, i === 0 ? top : labels[i - 1].y + gap);
    }
    for (let i = labels.length - 1; i >= 0; i--) {
      labels[i].y = Math.min(labels[i].y, i === labels.length - 1 ? bottom : labels[i + 1].y - gap);
    }
    const x = view.xAt(null, index) ?? view.left;
    const flip = x + 14 + Math.max(0, ...labels.map((label) => label.width)) > view.width;
    return labels.map((label) => {
      const left = flip ? x - 14 - label.width : x + 14;
      const end = flip ? left + label.width : left;
      return { ...label, left, link: `path("M ${label.dotX} ${label.dotY} L ${end} ${label.y}")` };
    });
  });

  /** Labels mode: the date of the slot under the X axis and the value at the pointer beside the Y axis. */
  protected readonly axisMarks = computed(() => {
    const index = this.active();
    if (!this.tooltip() || !this.labelMode() || index === null) {
      return null;
    }
    const view = this.view();
    const center = view.xAt(null, index);
    if (center === null) {
      return null;
    }
    const text = this.labelText(index, true);
    const width = textWidth(text, 11) + 16;
    const x = { text, width, left: Math.max(0, Math.min(view.width - width, center - width / 2)) };
    const pointer = this.pointerY();
    if (pointer === null || this.remote() || pointer < view.top || pointer > view.bottom) {
      return { x, y: null };
    }
    const [d0, d1] = view.yLeft.domain;
    const [r0, r1] = view.yLeft.range;
    const value = d0 + ((pointer - r0) / (r1 - r0 || 1)) * (d1 - d0);
    // As many decimals as the ticks need: 174 on an axis by 50, 2.35 on an axis by 0.5.
    const step = Math.abs(d1 - d0) / Math.max(1, view.yTicks.length - 1);
    const decimals = Math.max(0, Math.min(20, Math.ceil(-Math.log10(step / 10))));
    const rounded = Math.round(value * 10 ** decimals) / 10 ** decimals;
    const format = this.yAxis().format;
    const valueText = this.format(rounded, format ?? { maximumFractionDigits: decimals });
    return { x, y: { y: pointer, text: valueText, width: textWidth(valueText, 11) + 12 } };
  });

  protected readonly announcement = computed(() => {
    const state = this.tooltipState();
    if (!state || this.remote()) {
      return '';
    }
    const rows = state.context.rows.map((row) => {
      const extra = [row.total ? `${this.texts().total}: ${row.total}` : '', ...this.details(row.raw).map(([key, value]) => `${key}: ${value}`)].filter(Boolean);
      return `${row.name}: ${row.value}${extra.length ? ` (${extra.join(', ')})` : ''}`;
    });
    return `${state.context.$implicit}. ${rows.join(', ')}`;
  });

  protected readonly legendItems = computed(() =>
    this.normalized().map((item) => ({
      index: item.index,
      name: item.source.name,
      color: item.color,
      visible: item.visible,
      line: item.type === 'line',
      dash: DASHES[item.source.dash ?? 'solid'],
    })),
  );

  protected readonly table = computed(() => {
    const series = this.normalized();
    if (this.pointMode()) {
      const head = ['', this.xAxis().title ?? 'x', this.yAxis().title ?? 'y', this.texts().size];
      const rows = series.flatMap((item) =>
        item.data.flatMap((datum) =>
          datum && datum.y !== null && datum.y !== undefined
            ? [[datum.label ?? item.source.name, this.xText(datum.x), this.axisText(item.axis, datum.y), datum.size !== undefined ? this.format(datum.size, undefined) : '']]
            : [],
        ),
      );
      return { head, rows };
    }
    const head = [this.xAxis().title ?? '', ...series.map((item) => item.source.name)];
    const rows = Array.from({ length: this.count() }, (_, i) => [
      this.labelText(i, true),
      ...series.map((item) => {
        const datum = item.data[i];
        return (datum && this.valueText(item, datum)) ?? '';
      }),
    ]);
    return { head, rows };
  });

  protected toggleLabel(name: string): string {
    return cyrFormat(this.texts().toggle, name);
  }

  toggle(index: number): void {
    this.visibility.update((current) => current.map((value, i) => (i === index ? !value : value)));
    this.toggled.keep(this.series(), index, this.visibility()[index]);
  }

  protected onPointer(event: MouseEvent): void {
    this.remote.set(false);
    const view = this.view();
    const rect = this.frame().nativeElement.getBoundingClientRect();
    const scaleX = view.width / (rect.width || view.width);
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleX;
    this.pointerX.set(x);
    this.pointerY.set(y);
    if (this.pointMode()) {
      let best: { series: number; index: number } | null = null;
      let distance = Infinity;
      for (const dot of view.dots) {
        const d = Math.hypot(dot.x - x, dot.y - y) - dot.r;
        if (d < distance) {
          distance = d;
          best = { series: dot.series, index: dot.index };
        }
      }
      this.activePoint.set(distance <= 16 ? best : null);
      return;
    }
    if (x < view.left - 4 || x > view.right + 4) {
      this.active.set(null);
      return;
    }
    let nearest: number | null = null;
    let distance = Infinity;
    for (let i = 0; i < this.count(); i++) {
      const d = Math.abs((view.xAt(null, i) ?? Infinity) - x);
      if (d < distance) {
        distance = d;
        nearest = i;
      }
    }
    this.active.set(nearest);
  }

  private readonly pointerX = signal<number | null>(null);
  protected readonly pressed = new CyrChartPress();

  /** Bar under the pointer, if any. */
  private readonly barUnderPointer = computed(() => {
    const x = this.pointerX();
    const y = this.pointerY();
    if (x === null || y === null) {
      return null;
    }
    return this.view().bars.find((bar) => x >= bar.x && x <= bar.x + bar.width && y >= bar.y && y <= bar.y + bar.height) ?? null;
  });

  /** First visible bar, waterfall or candle series with a value in the slot. */
  private clickableSeriesAt(index: number): number | null {
    const item = this.normalized().find((series) => series.visible && (series.type === 'bar' || series.type === 'waterfall' || series.type === 'candle') && series.data[index]);
    return item ? item.index : null;
  }

  /** Candle of the active slot under the pointer, if any. */
  private readonly candleUnderPointer = computed(() => {
    const x = this.pointerX();
    const index = this.active();
    if (x === null || index === null) {
      return null;
    }
    const candle = this.view().candles.find((item) => item.index === index && Math.abs(item.x - x) <= Math.max(6, item.width / 2));
    return candle ? this.clickableSeriesAt(index) : null;
  });

  protected readonly clickable = computed(() => this.barUnderPointer() !== null || this.activePoint() !== null || this.candleUnderPointer() !== null);

  protected onPlotClick(event: MouseEvent): void {
    if (event.clientX !== 0 || event.clientY !== 0) {
      // A tap sends no move before the click, and the page can move under a pointer at rest: what
      // counts is where the click is. A click from code has no place, and keeps the one there was.
      this.onPointer(event);
    }
    const point = this.activePoint();
    const bar = this.barUnderPointer();
    if (point && this.pointMode()) {
      this.emitPoint(point.series, point.index);
    } else if (bar) {
      this.emitPoint(bar.series, bar.index);
    } else if (this.candleUnderPointer() !== null) {
      this.emitPoint(this.candleUnderPointer()!, this.active()!);
    }
  }

  protected emitPoint(seriesIndex: number, index: number): void {
    const item = this.normalized()[seriesIndex];
    const datum = item?.data[index];
    if (item && datum) {
      this.pointClick.emit({ series: item.source, seriesIndex, index, datum });
    }
  }

  protected clearActive(): void {
    this.remote.set(false);
    this.active.set(null);
    this.activePoint.set(null);
    this.pointerX.set(null);
    this.pointerY.set(null);
  }

  protected onFocus(): void {
    if (this.pressed.active) {
      return;
    }
    this.remote.set(false);
    if (this.pointMode()) {
      this.activePoint.set(this.points()[0] ?? null);
    } else if (this.count() > 0) {
      this.active.set(0);
    }
  }

  /** Points of a scatter chart from left to right, for the keyboard. */
  private readonly points = computed(() =>
    this.view()
      .dots.filter((dot) => dot.bubble)
      .slice()
      .sort((a, b) => a.x - b.x || a.y - b.y)
      .map((dot) => ({ series: dot.series, index: dot.index })),
  );

  protected onKeydown(event: KeyboardEvent): void {
    this.remote.set(false);
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (event.key === 'Escape') {
      if (this.active() !== null) {
        // Used to hide the values: a dialog that holds the chart does not close too.
        event.preventDefault();
      }
      this.clearActive();
      return;
    }
    if (event.key === 'Enter') {
      const point = this.activePoint();
      const index = this.active();
      if (point) {
        this.emitPoint(point.series, point.index);
      } else if (index !== null) {
        const target = this.clickableSeriesAt(index);
        if (target !== null) {
          this.emitPoint(target, index);
        }
      }
      return;
    }
    if (!keys.includes(event.key)) {
      return;
    }
    event.preventDefault();
    this.pointerY.set(null);
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    if (this.pointMode()) {
      const points = this.points();
      const current = this.activePoint();
      const position = current ? points.findIndex((p) => p.series === current.series && p.index === current.index) : -1;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : Math.max(0, Math.min(points.length - 1, position + (forward ? 1 : -1)));
      this.activePoint.set(points[next] ?? null);
      return;
    }
    const last = this.count() - 1;
    const current = this.active() ?? -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : Math.max(0, Math.min(last, current + (forward ? 1 : -1)));
    this.active.set(next);
  }
}
