import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, booleanAttribute, Component, computed, input, numberAttribute, signal } from '@angular/core';
import { finite, stepDigits } from '../chart/chart-scale';
import { arcPath, polar, cyrChartShell, CyrChartShell, CYR_CHART_SHELL_STYLES, type CyrChartLegendEntry } from '../chart/chart-shell';
import type { CyrChartFormat, CyrChartItemEvent, CyrChartTooltipContext, CyrGaugeThreshold } from '../chart/chart.models';
import { cyrSafeColor } from '../utils/css-color';

const DEG = Math.PI / 180;

/** One value on an arc between a minimum and a maximum, with colored zones and a state. */
@Component({
  selector: 'cyr-gauge-chart',
  imports: [NgTemplateOutlet],
  template: cyrChartShell(`
    <svg class="block size-full select-none" [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height" aria-hidden="true">
      @for (tick of view().ticks; track $index) {
        <line [attr.x1]="tick.x1" [attr.y1]="tick.y1" [attr.x2]="tick.x2" [attr.y2]="tick.y2" [attr.stroke]="tick.color" [attr.stroke-width]="tick.major ? 2 : 1" stroke-linecap="round" />
      }
      @for (tick of view().tickLabels; track $index) {
        <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="tick.x" [attr.y]="tick.y" [attr.text-anchor]="tick.anchor" dominant-baseline="central">{{ tick.text }}</text>
      }
      @for (zone of view().zones; track $index) {
        <path [attr.d]="zone.d" fill="none" [attr.stroke]="zone.color" stroke-width="4" stroke-linecap="round" />
      }
      <path [attr.d]="view().track" fill="none" class="stroke-muted" [attr.stroke-width]="view().thickness" stroke-linecap="round" />
      <path
        class="transition-[stroke-dasharray,stroke] duration-700 ease-out motion-reduce:transition-none"
        [attr.d]="view().track"
        fill="none"
        pathLength="100"
        [attr.stroke]="view().color"
        [attr.stroke-width]="view().thickness"
        stroke-linecap="round"
        [style.stroke-dasharray]="view().percent + ' 100'"
      />
      <circle
        class="transition-[transform,stroke] duration-700 ease-out [transform-box:view-box] motion-reduce:transition-none"
        [attr.cx]="view().knob[0]"
        [attr.cy]="view().knob[1]"
        [style.transform-origin]="view().cx + 'px ' + view().cy + 'px'"
        [style.transform]="'rotate(' + view().knobAngle + 'deg)'"
        [attr.r]="view().thickness * 0.42"
        fill="var(--color-background)"
        [attr.stroke]="view().color"
        [attr.stroke-width]="view().thickness * 0.22"
      />
      <text class="font-bold tabular-nums" [attr.fill]="view().color" [attr.font-size]="view().valueSize" [attr.x]="view().cx" [attr.y]="view().valueY" text-anchor="middle">{{ view().value }}</text>
      @if (view().state) {
        <text class="fill-foreground text-sm font-semibold" [attr.x]="view().cx" [attr.y]="view().valueY + 22" text-anchor="middle">{{ view().state }}</text>
      }
      @if (scale() && view().bar; as bar) {
        @for (segment of bar.segments; track $index) {
          <rect [attr.x]="segment.x" [attr.y]="bar.y" [attr.width]="segment.width" height="8" rx="4" [attr.fill]="segment.color" />
        }
        <circle class="transition-[cx] duration-700 ease-out motion-reduce:transition-none" [attr.cx]="bar.marker" [attr.cy]="bar.y + 4" r="7" fill="var(--color-background)" [attr.stroke]="view().color" stroke-width="3" />
        @for (label of bar.labels; track $index) {
          <text class="fill-muted-foreground text-[11px] tabular-nums" [attr.x]="label.x" [attr.y]="bar.y + 26" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
        }
      }
    </svg>
  `),
  styles: CYR_CHART_SHELL_STYLES,
})
export class CyrGaugeChartComponent extends CyrChartShell {
  readonly value = input.required({ transform: numberAttribute });
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  /** Colored zones in order; the value takes the color and the label of its zone. */
  readonly thresholds = input<readonly CyrGaugeThreshold[]>([]);
  /** State under the value. Default: the label of the zone of the value. */
  readonly status = input<string | undefined>(undefined);
  readonly valueFormat = input<CyrChartFormat | undefined>(undefined);
  /** Start and end of the arc, in degrees from the top, clockwise. */
  readonly startAngle = input(-125, { transform: numberAttribute });
  readonly endAngle = input(125, { transform: numberAttribute });
  /** Width of the arc as a share of its radius. */
  readonly thickness = input(0.16, { transform: numberAttribute });
  /** Ticks around the arc, with the limits of the zones. */
  readonly ticks = input(true, { transform: booleanAttribute });
  /** Linear bar of the zones under the arc. */
  readonly scale = input(false, { transform: booleanAttribute });

  protected override readonly interactive = false;
  /** False until the first frame after the first render. */
  private readonly ready = signal(false);

  constructor() {
    super();
    afterNextRender(() => {
      if (typeof requestAnimationFrame === 'undefined') {
        this.ready.set(true);
      } else {
        requestAnimationFrame(() => this.ready.set(true));
      }
    });
  }
  protected readonly legendEntries = computed<CyrChartLegendEntry[]>(() => []);
  protected readonly navigable = computed<number[]>(() => []);
  protected readonly table = computed(() => ({ head: [] as string[], rows: [] as string[][] }));

  /** Ends of the scale; one that is not a number (it is still loading) takes its default. */
  private readonly low = computed(() => finite(this.min()) ?? 0);
  private readonly high = computed(() => finite(this.max()) ?? 100);
  /** The value inside the scale; without a value, its start. */
  private readonly clamped = computed(() => Math.max(this.low(), Math.min(this.high(), finite(this.value()) ?? this.low())));
  private readonly limits = computed(() =>
    this.thresholds()
      .filter((zone) => !Number.isNaN(Number(zone.to)))
      .map((zone) => ({ ...zone, color: cyrSafeColor(zone.color) ?? 'var(--color-primary)' })),
  );
  private readonly zone = computed(() =>
    finite(this.value()) === null ? undefined : (this.limits().find((zone) => this.clamped() <= zone.to) ?? this.limits().at(-1)),
  );
  private readonly stateText = computed(() => this.status() ?? this.zone()?.label ?? '');

  private valueText(value: number): string {
    return this.format(value, this.valueFormat(), stepDigits((this.high() - this.low()) / 5));
  }

  /** The value as text, or a dash when there is none. */
  private readonly readout = computed(() => {
    const value = finite(this.value());
    return value === null ? '–' : this.valueText(value);
  });

  protected override readonly meter = computed(() => {
    const text = this.readout();
    return { min: this.low(), max: this.high(), now: this.clamped(), text: this.stateText() ? `${text}, ${this.stateText()}` : text };
  });

  protected readonly view = computed(() => {
    const { width, height } = this.size();
    const start = this.startAngle() * DEG;
    const end = Math.max(start + 0.1, this.endAngle() * DEG);
    const min = this.low();
    const max = this.high() > min ? this.high() : min + 1;
    const angleOf = (value: number) => start + ((Math.max(min, Math.min(max, value)) - min) / (max - min)) * (end - start);
    const bottom = Math.max(0, -Math.cos(start), -Math.cos(end), start <= Math.PI && end >= Math.PI ? 1 : 0);
    const barSpace = this.scale() ? 52 : 0;
    const labelSpace = this.ticks() ? 34 : 10;
    const share = Math.max(0.05, Math.min(0.4, this.thickness()));
    // Below the center the arc reaches down by bottom × (radius + half the arc + the zone ring and its labels).
    const below = bottom * (this.ticks() ? 44 : 14);
    const radius = Math.max(20, Math.min(width / 2 - labelSpace - 4, (height - barSpace - labelSpace - 16 - below) / (1 + bottom * (1 + share / 2))));
    const cx = width / 2;
    const cy = labelSpace + 8 + radius;
    const thickness = Math.max(6, radius * share);
    const valueSize = Math.max(18, Math.min(52, radius * (bottom < 0.35 ? 0.3 : 0.36)));
    const color = this.zone()?.color ?? 'var(--color-primary)';
    // Until the first frame the arc and the knob sit at the minimum, so they grow to the value.
    const shown = this.animate() && !this.ready() ? min : this.clamped();
    const percent = ((shown - min) / (max - min)) * 100;
    // The knob is drawn at the top and turned around the center: it moves along the arc, not across it.
    const knob = polar(cx, cy, radius, 0);
    const knobAngle = (angleOf(shown) * 180) / Math.PI;
    const zones: { d: string; color: string }[] = [];
    const outer = radius + thickness / 2 + 7;
    let from = min;
    for (const zone of this.limits()) {
      const to = Math.min(max, zone.to);
      if (to > from) {
        zones.push({ d: arcPath(cx, cy, outer, angleOf(from) + 0.02, angleOf(to) - 0.02), color: zone.color });
      }
      from = to;
    }
    const ticks: { x1: number; y1: number; x2: number; y2: number; color: string; major: boolean }[] = [];
    const tickLabels: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' }[] = [];
    if (this.ticks()) {
      const majors = [min, ...this.limits().map((zone) => zone.to).filter((value) => value > min && value < max), max];
      for (let i = 0; i <= 40; i++) {
        const value = min + ((max - min) * i) / 40;
        const angle = angleOf(value);
        const inZone = this.limits().find((zone) => value <= zone.to);
        const [x1, y1] = polar(cx, cy, outer + 6, angle);
        const [x2, y2] = polar(cx, cy, outer + (i % 5 === 0 ? 13 : 9), angle);
        ticks.push({ x1, y1, x2, y2, color: value <= this.clamped() ? (inZone?.color ?? color) : 'var(--color-border)', major: i % 5 === 0 });
      }
      for (const value of majors) {
        const angle = angleOf(value);
        const [x, y] = polar(cx, cy, outer + 24, angle);
        const sin = Math.sin(angle);
        tickLabels.push({ x, y, text: this.valueText(value), anchor: Math.abs(sin) < 0.2 ? 'middle' : sin > 0 ? 'start' : 'end' });
      }
    }
    let bar: { y: number; marker: number; segments: { x: number; width: number; color: string }[]; labels: { x: number; text: string; anchor: 'start' | 'middle' | 'end' }[] } | null = null;
    if (this.scale()) {
      const barWidth = Math.min(width - 32, radius * 2 + 80);
      const x0 = cx - barWidth / 2;
      const xOf = (value: number) => x0 + ((value - min) / (max - min)) * barWidth;
      const segments: { x: number; width: number; color: string }[] = [];
      const labels: { x: number; text: string; anchor: 'start' | 'middle' | 'end' }[] = [{ x: x0, text: this.valueText(min), anchor: 'start' }];
      let previous = min;
      for (const zone of this.limits()) {
        const to = Math.min(max, zone.to);
        if (to > previous) {
          segments.push({ x: xOf(previous) + 1, width: Math.max(1, xOf(to) - xOf(previous) - 2), color: zone.color });
          labels.push({ x: xOf(to), text: this.valueText(to), anchor: to >= max ? 'end' : 'middle' });
        }
        previous = to;
      }
      if (segments.length === 0) {
        segments.push({ x: x0, width: barWidth, color });
        labels.push({ x: x0 + barWidth, text: this.valueText(max), anchor: 'end' });
      }
      bar = { y: height - 40, marker: xOf(shown), segments, labels };
    }
    return {
      width,
      height,
      cx,
      cy,
      thickness,
      color,
      percent,
      knob,
      knobAngle,
      track: arcPath(cx, cy, radius, start, end),
      zones,
      ticks,
      tickLabels,
      bar,
      value: this.readout(),
      valueSize,
      // An arc open at the bottom keeps its readout inside the arc, above the center.
      valueY: bottom < 0.35 ? cy - (this.stateText() ? 26 : 4) : cy + valueSize * 0.3,
      state: this.stateText(),
    };
  });

  protected contextAt(): CyrChartTooltipContext | null {
    return null;
  }

  protected anchorAt(): { x: number; y: number } {
    return { x: this.view().cx, y: this.view().cy };
  }

  protected itemEvent(): CyrChartItemEvent | null {
    return null;
  }
}
