import { Component, booleanAttribute, computed, input } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrSoftSeverityClass } from '../utils/classes';
import { cn } from '../utils/cn';

export type CyrStatTrend = 'up' | 'down' | 'flat';

/**
 * Key figure with its label and, optionally, its change against a previous period. The color
 * of the change says whether it is good, which depends on `positiveIsGood`.
 */
@Component({
  selector: 'cyr-stat-card',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div class="flex items-start justify-between gap-ui-3">
      <div class="text-ui-sm font-medium text-muted-foreground">{{ label() }}</div>
      <ng-content select="[cyrStatIcon]" />
    </div>
    <div class="mt-ui-1 font-theme text-3xl font-semibold tracking-tight text-foreground tabular-nums">{{ value() }}</div>
    @if (change() !== undefined) {
      <div class="mt-ui-1 flex flex-wrap items-center gap-x-ui-2 text-ui-sm">
        <span [class]="changeClasses()">
          @if (trend() === 'flat') {
            <cyr-builtin-icon icon="minus" sizeClass="size-3.5" />
          } @else {
            <span class="inline-flex" [class.rotate-180]="trend() === 'down'"><cyr-builtin-icon icon="arrow-up" sizeClass="size-3.5" /></span>
          }
          {{ changeText() }}
        </span>
        <span class="sr-only">{{ trendText() }}</span>
        @if (changeLabel()) {
          <span class="text-muted-foreground">{{ changeLabel() }}</span>
        }
      </div>
    }
    <ng-content />
  `,
  host: { '[class]': 'hostClasses()' },
})
export class CyrStatCardComponent {
  readonly label = input.required<string>();
  /** Figure already formatted, such as `'$12,400'` or `'98.2%'`. */
  readonly value = input.required<string | number>();
  /** Change in percent, such as `12.5` or `-3`. */
  readonly change = input<number | undefined>(undefined);
  /** Text after the change, such as `'vs last month'`. */
  readonly changeLabel = input<string | undefined>(undefined);
  /** When false, a rise is bad (for example, costs or errors) and shows in red. */
  readonly positiveIsGood = input(true, { transform: booleanAttribute });
  /** Words read by screen readers for each direction. */
  readonly trendLabels = input<Record<CyrStatTrend, string>>({ up: 'Increase', down: 'Decrease', flat: 'No change' });
  readonly class = input('');

  protected readonly trend = computed<CyrStatTrend>(() => {
    const change = this.change() ?? 0;
    return change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  });
  protected readonly changeText = computed(() => {
    const change = this.change() ?? 0;
    return `${change > 0 ? '+' : ''}${change}%`;
  });
  protected readonly trendText = computed(() => this.trendLabels()[this.trend()]);
  protected readonly changeClasses = computed(() => {
    const trend = this.trend();
    const good = trend !== 'flat' && (trend === 'up') === this.positiveIsGood();
    return cn(
      'inline-flex items-center gap-0.5 rounded-sm px-1 font-medium tabular-nums',
      trend === 'flat' && 'bg-muted text-muted-foreground',
      trend !== 'flat' && good && cyrSoftSeverityClass.success,
      trend !== 'flat' && !good && cyrSoftSeverityClass.danger,
    );
  });
  protected readonly hostClasses = computed(() =>
    cn('block rounded-lg border border-border bg-card p-ui-4 font-theme text-ui text-card-foreground cyr-chrome', this.class()),
  );
}
