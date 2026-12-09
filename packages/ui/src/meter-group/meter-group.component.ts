import { Component, computed, input } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

export interface CyrMeterItem {
  label: string;
  value: number;
  /** CSS color; without it, a color of the default palette by position. */
  color?: string;
  icon?: string;
}

export type CyrMeterGroupOrientation = 'horizontal' | 'vertical';
export type CyrMeterGroupLabelPosition = 'start' | 'end' | 'none';
export type CyrMeterGroupLegendValue = 'percent' | 'value' | 'none';

/** Palette for items without a color: distinct hues that keep contrast in light and dark themes. */
const PALETTE = ['var(--color-primary)', '#0ea5e9', '#10b981', '#8b5cf6', '#ec4899', '#eab308', '#64748b'];

interface MeterSegment extends CyrMeterItem {
  color: string;
  percent: number;
}

/** Several values of one total shown as segments of a single bar, with a legend. */
@Component({
  selector: 'cyr-meter-group',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div [class]="rootClasses()">
      @if (labelPosition() === 'start') {
        <ul [class]="legendClasses()">
          @for (segment of segments(); track $index) {
            <li class="inline-flex items-center gap-ui-2">
              @if (segment.icon) {
                <cyr-builtin-icon [icon]="segment.icon" sizeClass="size-4" [style.color]="segment.color" aria-hidden="true" />
              } @else {
                <span class="size-2.5 shrink-0 rounded-full" [style.background]="segment.color" aria-hidden="true"></span>
              }
              <span>{{ segment.label }}</span>
              @if (legendValue() !== 'none') {
                <span class="text-muted-foreground">{{ legendText(segment) }}</span>
              }
            </li>
          }
        </ul>
      }
      <div [class]="trackClasses()">
        @for (segment of segments(); track $index) {
          <div
            role="meter"
            class="h-full transition-[width,height]"
            [style.background]="segment.color"
            [style.width]="orientation() === 'horizontal' ? segment.percent + '%' : null"
            [style.height]="orientation() === 'vertical' ? segment.percent + '%' : null"
            [attr.aria-label]="segment.label"
            [attr.aria-valuemin]="min()"
            [attr.aria-valuemax]="max()"
            [attr.aria-valuenow]="segment.value"
            [attr.aria-valuetext]="segment.label + ': ' + (unit() ? valueText(segment.value) + ', ' : '') + format(segment.percent)"
          ></div>
        }
      </div>
      @if (labelPosition() === 'end') {
        <ul [class]="legendClasses()">
          @for (segment of segments(); track $index) {
            <li class="inline-flex items-center gap-ui-2">
              @if (segment.icon) {
                <cyr-builtin-icon [icon]="segment.icon" sizeClass="size-4" [style.color]="segment.color" aria-hidden="true" />
              } @else {
                <span class="size-2.5 shrink-0 rounded-full" [style.background]="segment.color" aria-hidden="true"></span>
              }
              <span>{{ segment.label }}</span>
              @if (legendValue() !== 'none') {
                <span class="text-muted-foreground">{{ legendText(segment) }}</span>
              }
            </li>
          }
        </ul>
      }
    </div>
  `,
  host: { class: 'block font-theme text-ui' },
})
export class CyrMeterGroupComponent {
  readonly values = input<readonly CyrMeterItem[]>([]);
  readonly min = input(0);
  readonly max = input(100);
  readonly orientation = input<CyrMeterGroupOrientation>('horizontal');
  readonly labelPosition = input<CyrMeterGroupLabelPosition>('end');
  /** What the legend shows next to each label: the percentage, the value with unit, or nothing. */
  readonly legendValue = input<CyrMeterGroupLegendValue>('percent');
  /** Unit after the value in the legend and for screen readers, such as `GB`. */
  readonly unit = input<string | undefined>(undefined);
  /** Legend direction; by default the opposite of the bar. */
  readonly labelOrientation = input<CyrMeterGroupOrientation | undefined>(undefined);

  protected readonly segments = computed<MeterSegment[]>(() => {
    const range = this.max() - this.min() || 1;
    return this.values().map((item, index) => ({
      ...item,
      color: item.color ?? PALETTE[index % PALETTE.length],
      percent: Math.max(0, Math.min(100, ((item.value - this.min()) / range) * 100)),
    }));
  });

  protected readonly rootClasses = computed(() =>
    this.orientation() === 'vertical' ? 'flex h-full items-stretch gap-ui-4' : 'flex flex-col gap-ui-3',
  );

  protected readonly trackClasses = computed(() =>
    cn(
      'flex overflow-hidden rounded-full bg-muted',
      this.orientation() === 'vertical' ? 'h-full min-h-40 w-2 flex-col-reverse' : 'h-2 w-full',
    ),
  );

  protected readonly legendClasses = computed(() => {
    const direction = this.labelOrientation() ?? (this.orientation() === 'vertical' ? 'vertical' : 'horizontal');
    return cn('m-0 flex list-none p-0 text-ui-sm', direction === 'vertical' ? 'flex-col gap-ui-2' : 'flex-wrap gap-x-ui-4 gap-y-ui-2');
  });

  protected legendText(segment: MeterSegment): string {
    return this.legendValue() === 'value' ? this.valueText(segment.value) : this.format(segment.percent);
  }

  protected valueText(value: number): string {
    return this.unit() ? `${value} ${this.unit()}` : `${value}`;
  }

  protected format(percent: number): string {
    return `${Math.round(percent * 10) / 10}%`;
  }
}
