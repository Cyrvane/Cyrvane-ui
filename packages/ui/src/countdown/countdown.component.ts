import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrCountdownVariant = 'segments' | 'inline';

/** Time left, split into units. */
export interface CyrCountdownParts {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Splits milliseconds into days, hours, minutes and seconds. Negative values give zero. */
export function cyrCountdownParts(milliseconds: number): CyrCountdownParts {
  // A moment that is not a date gives zero, not NaN in every part.
  const total = Number.isFinite(milliseconds) ? Math.max(0, Math.ceil(milliseconds / 1000)) : 0;
  return {
    total,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function toTime(value: Date | string | number): number {
  return value instanceof Date ? value.getTime() : typeof value === 'number' ? value : new Date(value).getTime();
}

/**
 * Time left until a moment. It ticks every second in the browser, emits `finished` at zero
 * and stops. Screen readers get the time on demand, without an announcement per second.
 */
@Component({
  selector: 'cyr-countdown',
  template: `
    @let time = parts();
    <span class="sr-only">{{ spoken() }}</span>
    @if (variant() === 'inline') {
      <span aria-hidden="true" class="font-mono tabular-nums">{{ inlineText() }}</span>
    } @else {
      <span aria-hidden="true" class="inline-flex items-start gap-ui-2">
        @for (unit of units(); track unit.key; let last = $last) {
          <span class="flex min-w-14 flex-col items-center rounded-md border border-border bg-card px-ui-2 py-ui-1.5">
            <span class="font-mono text-2xl font-semibold tabular-nums text-foreground">{{ pad(unit.value) }}</span>
            <span class="text-ui-xs text-muted-foreground">{{ unit.label }}</span>
          </span>
          @if (!last) {
            <span class="pt-2 text-xl font-semibold text-muted-foreground">:</span>
          }
        }
      </span>
    }
    @if (time.total === 0) {
      <ng-content />
    }
  `,
  host: {
    role: 'timer',
    '[class]': 'hostClasses()',
  },
})
export class CyrCountdownComponent {
  private readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);

  /** Moment to count down to, as a Date, an ISO string or milliseconds. */
  readonly to = input.required<Date | string | number>();
  readonly variant = input<CyrCountdownVariant>('segments');
  /** Shows the days even when they are zero. Without it, they show only while there are some. */
  readonly showDays = input(false, { transform: booleanAttribute });
  readonly class = input('');
  /** Emits once, when the count reaches zero. */
  readonly finished = output<void>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly now = signal(Date.now());
  private notified = false;
  private stopTimer: (() => void) | undefined;
  private ready = false;

  protected readonly parts = computed(() => cyrCountdownParts(toTime(this.to()) - this.now()));
  protected readonly units = computed(() => {
    const time = this.parts();
    const labels = this.texts().countdown;
    const list = [
      { key: 'hours', singular: 'hour' as const, value: time.hours, label: labels.hours },
      { key: 'minutes', singular: 'minute' as const, value: time.minutes, label: labels.minutes },
      { key: 'seconds', singular: 'second' as const, value: time.seconds, label: labels.seconds },
    ];
    return this.showDays() || time.days > 0 ? [{ key: 'days', singular: 'day' as const, value: time.days, label: labels.days }, ...list] : list;
  });
  protected readonly inlineText = computed(() => {
    const time = this.parts();
    const clock = `${this.pad(time.hours)}:${this.pad(time.minutes)}:${this.pad(time.seconds)}`;
    return this.showDays() || time.days > 0 ? `${time.days}d ${clock}` : clock;
  });
  protected readonly spoken = computed(() =>
    this.units()
      .map((unit) => `${unit.value} ${unit.value === 1 ? this.texts().countdown[unit.singular] : unit.label}`)
      .join(', '),
  );
  protected readonly hostClasses = computed(() => cn('inline-block font-theme text-ui', this.class()));

  constructor() {
    afterNextRender(() => {
      this.ready = true;
      this.now.set(Date.now());
      this.startTimer();
    });
    this.destroyRef.onDestroy(() => this.stopTimer?.());
    effect(() => {
      const total = this.parts().total;
      if (total > 0) {
        this.notified = false;
        if (this.ready && this.stopTimer === undefined) {
          this.startTimer();
        }
        return;
      }
      // A moment that is not a date has not arrived: nothing finished.
      if (!Number.isFinite(toTime(this.to()))) {
        return;
      }
      if (!this.notified) {
        this.notified = true;
        this.stopTimer?.();
        this.stopTimer = undefined;
        this.finished.emit();
      }
    });
  }

  private startTimer(): void {
    const view = this.document.defaultView;
    if (view === null || this.stopTimer !== undefined) {
      return;
    }
    const timer = view.setInterval(() => this.now.set(Date.now()), 1000);
    this.stopTimer = () => view.clearInterval(timer);
  }

  protected pad(value: number): string {
    return `${value}`.padStart(2, '0');
  }
}
