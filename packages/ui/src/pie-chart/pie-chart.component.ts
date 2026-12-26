import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, numberAttribute } from '@angular/core';
import { CYR_CHART_PALETTE } from '../chart/chart-base';
import { finite } from '../chart/chart-scale';
import { insetSectorPath, polar, cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext, CyrPieSlice } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

export type CyrPieChartLabels = 'percent' | 'value' | 'none';

const DEG = Math.PI / 180;

/** Parts of a whole as slices of a circle; with an inner radius, a donut with a readout in the middle. */
@Component({
  selector: 'cyr-pie-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      <g [class.cyr-chart-grow]="animate()">
        @for (slice of view().slices; track slice.index) {
          <path
            class="cursor-pointer transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none"
            [attr.d]="slice.d"
            [attr.fill]="slice.color"
            fill-rule="evenodd"
            [attr.opacity]="active() !== null && active() !== slice.index ? 0.45 : 1"
            [style.transform]="lift(slice)"
            (pointermove)="hover(slice.index, $event)"
            (pointerleave)="clearActive()"
            (click)="press(slice.index, $event)"
          />
        }
        @for (slice of view().slices; track slice.index) {
          @if (slice.label) {
            <text
              class="pointer-events-none fill-foreground text-[11px] font-semibold transition-transform duration-200 ease-out [paint-order:stroke] motion-reduce:transition-none"
              stroke="var(--color-background)"
              stroke-width="3"
              stroke-linejoin="round"
              [attr.x]="slice.labelX"
              [attr.y]="slice.labelY"
              text-anchor="middle"
              dominant-baseline="central"
              [style.transform]="lift(slice)"
            >{{ slice.label }}</text>
          }
        }
      </g>
      @if (view().center; as center) {
        <text class="fill-muted-foreground text-[11px] font-semibold uppercase tracking-wide" [attr.x]="view().cx" [attr.y]="view().cy - center.size * 0.95" text-anchor="middle">{{ center.title }}</text>
        <text class="font-bold tabular-nums" [attr.fill]="center.color" [attr.font-size]="center.size" [attr.x]="view().cx" [attr.y]="view().cy + center.size * 0.32" text-anchor="middle">{{ center.value }}</text>
        @if (center.detail) {
          <text class="fill-muted-foreground text-xs" [attr.x]="view().cx" [attr.y]="view().cy + center.size * 1.05" text-anchor="middle">{{ center.detail }}</text>
        }
      }
    </svg>
  `),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrPieChartComponent extends CyrChartShell {
  readonly data = input.required<readonly CyrPieSlice[]>();
  /** Inner radius as a share of the outer one: 0 draws a pie, 0.5 to 0.75 a donut. */
  readonly innerRadius = input(0, { transform: numberAttribute });
  /** Gap between slices, in degrees at the outer edge; the gap keeps that width all the way in. */
  readonly padAngle = input(1, { transform: numberAttribute });
  /** Corner radius of the slices, in pixels. */
  readonly cornerRadius = input(3, { transform: numberAttribute });
  /** Text on each slice. Slices too thin for a label show none. */
  readonly labels = input<CyrPieChartLabels>('percent');
  /** Title of the readout in the middle of a donut. Default: the Total text. */
  readonly centerLabel = input<string | undefined>(undefined);
  /** Format of the values. */
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);
  /** Angle where the first slice starts, in degrees from the top, clockwise. */
  readonly startAngle = input(0, { transform: numberAttribute });

  /** The slices; one whose value is not a number has nothing to draw or to read. */
  private readonly slices = computed(() =>
    this.data().map((slice, index) => ({
      ...slice,
      value: finite(slice.value) ?? 0,
      known: finite(slice.value) !== null,
      index,
      color: cyrSafeColor(slice.color) ?? CYR_CHART_PALETTE[index % CYR_CHART_PALETTE.length],
    })),
  );
  private readonly total = computed(() => this.slices().reduce((sum, slice, i) => sum + (this.isVisible(i) ? Math.max(0, slice.value) : 0), 0));

  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() => this.slices().map((slice) => ({ name: slice.label, color: slice.color })));
  protected readonly navigable = computed(() => this.slices().filter((slice) => slice.known && this.isVisible(slice.index)).map((slice) => slice.index));

  private percent(value: number): string {
    const total = this.total();
    return new Intl.NumberFormat(this.i18n.locale(), { style: 'percent', maximumFractionDigits: 1 }).format(total > 0 ? value / total : 0);
  }

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const cx = width / 2;
    const cy = height / 2;
    const outer = Math.max(10, Math.min(width, height) / 2 - 10);
    const inner = Math.max(0, Math.min(0.9, this.innerRadius())) * outer;
    const corner = Math.max(0, Math.min(this.cornerRadius(), (outer - inner) / 4));
    const total = this.total();
    const visible = this.slices().filter((slice) => this.isVisible(slice.index) && slice.value > 0).length;
    // One slice is the whole circle: no gap to leave.
    const gap = visible > 1 ? Math.max(0, this.padAngle()) * DEG * outer : 0;
    let angle = this.startAngle() * DEG;
    const slices = [];
    for (const slice of this.slices()) {
      if (!this.isVisible(slice.index) || slice.value <= 0 || total <= 0) {
        continue;
      }
      const span = (slice.value / total) * Math.PI * 2;
      const start = angle;
      const end = angle + span;
      const middle = angle + span / 2;
      angle += span;
      const labelRadius = inner > 0 ? (inner + outer) / 2 : outer * 0.64;
      const [labelX, labelY] = polar(cx, cy, labelRadius, middle);
      const [popX, popY] = polar(0, 0, 6, middle);
      const mode = this.labels();
      slices.push({
        index: slice.index,
        color: slice.color,
        d: insetSectorPath(cx, cy, inner, outer, start, end, gap, corner),
        pop: [popX, popY],
        labelX,
        labelY,
        label: mode === 'none' || span < 0.32 ? '' : mode === 'value' ? this.format(slice.value, this.valueFormat()) : this.percent(slice.value),
      });
    }
    let center: { title: string; value: string; detail: string; color: string; size: number } | null = null;
    if (inner >= 44) {
      const active = this.active();
      const slice = active !== null ? this.slices()[active] : undefined;
      const size = Math.max(16, Math.min(34, inner * 0.36));
      center = slice
        ? { title: slice.label, value: this.percent(slice.value), detail: this.format(slice.value, this.valueFormat()), color: slice.color, size }
        : { title: this.centerLabel() ?? this.texts().total, value: this.format(total, this.valueFormat()), detail: '', color: 'var(--color-foreground)', size };
    }
    return { width, height, cx, cy, slices, center };
  });

  protected readonly table = computed(() => ({
    head: ['', this.centerLabel() ?? this.texts().total, this.texts().share],
    rows: this.slices()
      .filter((slice) => this.isVisible(slice.index))
      .map((slice) => (slice.known ? [slice.label, this.format(slice.value, this.valueFormat()), this.percent(slice.value)] : [slice.label, '', ''])),
  }));

  protected contextAt(index: number): CyrChartTooltipContext | null {
    const slice = this.slices()[index];
    if (!slice || !this.isVisible(index)) {
      return null;
    }
    return {
      $implicit: slice.label,
      index,
      rows: [
        {
          name: this.texts().share,
          color: slice.color,
          value: `${this.percent(slice.value)} · ${this.format(slice.value, this.valueFormat())}`,
          raw: { details: slice.details },
        },
      ],
    };
  }

  /** Moves the active slice, and its label, out from the middle. */
  protected lift(slice: { index: number; pop: number[] }): string | null {
    return this.active() === slice.index ? `translate(${slice.pop[0]}px, ${slice.pop[1]}px)` : null;
  }

  protected anchorAt(index: number): { x: number; y: number } {
    const slice = this.view().slices.find((item) => item.index === index);
    return slice ? { x: slice.labelX + slice.pop[0], y: slice.labelY + slice.pop[1] } : { x: this.view().cx, y: this.view().cy };
  }

  protected itemEvent(index: number): CyrChartItemEvent | null {
    const slice = this.slices()[index];
    return slice ? { index, label: slice.label, value: slice.value } : null;
  }
}
