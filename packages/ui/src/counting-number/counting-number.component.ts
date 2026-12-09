import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
} from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

/** Eases out: fast at the start, slow at the end. */
function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 3;
}

/**
 * Number that counts up (or down) to its value. It starts when it enters the screen, moves
 * from the last value when the value changes, and skips the motion when the user reduces it.
 */
@Component({
  selector: 'cyr-counting-number',
  template: `
    <span aria-hidden="true">{{ shown() }}</span>
    <span class="sr-only">{{ final() }}</span>
  `,
  host: { '[class]': 'hostClasses()' },
})
export class CyrCountingNumberComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly locale = inject(CyrI18n).locale;

  readonly value = input.required({ transform: numberAttribute });
  /** Number the first count starts from. */
  readonly from = input(0, { transform: numberAttribute });
  /** Length of the count, in milliseconds. */
  readonly duration = input(1200, { transform: numberAttribute });
  readonly decimals = input(0, { transform: numberAttribute });
  readonly prefix = input('');
  readonly suffix = input('');
  /** Groups the thousands with the separator of the locale. */
  readonly grouping = input(true, { transform: booleanAttribute });
  /** Waits until the number enters the screen to start. */
  readonly startOnView = input(true, { transform: booleanAttribute });
  readonly class = input('');

  private readonly current = signal<number | null>(null);
  private visible = false;
  private frame = 0;

  private readonly format = computed(
    () =>
      new Intl.NumberFormat(this.locale(), {
        minimumFractionDigits: this.decimals(),
        maximumFractionDigits: this.decimals(),
        useGrouping: this.grouping(),
      }),
  );
  protected readonly shown = computed(() => this.text(this.current() ?? this.from()));
  protected readonly final = computed(() => this.text(this.value()));
  protected readonly hostClasses = computed(() => cn('inline-block tabular-nums', this.class()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = this.document.defaultView;
      if (!this.startOnView() || view === null || !('IntersectionObserver' in view)) {
        this.visible = true;
        this.animateTo(this.value());
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          this.visible = true;
          this.animateTo(this.value());
        }
      });
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    effect(() => {
      const target = this.value();
      if (this.visible) {
        untracked(() => this.animateTo(target));
      }
    });
    destroyRef.onDestroy(() => {
      const view = this.document.defaultView;
      if (this.frame !== 0 && typeof view?.cancelAnimationFrame === 'function') {
        view.cancelAnimationFrame(this.frame);
      }
    });
  }

  /** The sign goes before the prefix: -$1,250 rather than $-1,250. */
  private text(value: number): string {
    const formatted = this.format().format(Math.abs(value));
    const negative = value < 0 && this.format().format(value) !== formatted;
    return `${negative ? '-' : ''}${this.prefix()}${formatted}${this.suffix()}`;
  }

  private animateTo(target: number): void {
    const view = this.document.defaultView;
    const start = this.current() ?? this.from();
    const duration = this.duration();
    const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    if (view === null || reduce || duration <= 0 || start === target) {
      this.current.set(target);
      return;
    }
    view.cancelAnimationFrame(this.frame);
    const began = view.performance.now();
    const step = (time: number): void => {
      const progress = Math.min(1, (time - began) / duration);
      this.current.set(start + (target - start) * easeOut(progress));
      if (progress < 1) {
        this.frame = view.requestAnimationFrame(step);
      }
    };
    this.frame = view.requestAnimationFrame(step);
  }
}
