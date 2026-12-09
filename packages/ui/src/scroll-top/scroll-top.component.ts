import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrScrollTopTarget = 'window' | 'parent';

/** Floating button that scrolls back to the top of the page or of its parent. */
@Component({
  selector: 'cyr-scroll-top',
  imports: [CyrBuiltinIconComponent],
  template: `
    @if (visible()) {
      <button
        type="button"
        animate.enter="cyr-scroll-top-enter"
        animate.leave="cyr-scroll-top-leave"
        [class]="buttonClass()"
        [attr.aria-label]="ariaLabel() ?? texts().common.scrollTop"
        (click)="scrollToTop()"
      >
        <cyr-builtin-icon [icon]="icon()" fallback="chevron-up" sizeClass="size-5" aria-hidden="true" />
      </button>
    }
  `,
  host: { '[class]': 'hostClass()' },
})
export class CyrScrollTopComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** window follows the page; parent follows the element that contains the button. */
  readonly target = input<CyrScrollTopTarget>('window');
  /** Scroll distance in pixels after which the button appears. */
  readonly threshold = input(400, { transform: numberAttribute });
  readonly icon = input<string>('chevron-up');
  readonly behavior = input<ScrollBehavior>('smooth');
  readonly ariaLabel = input<string | undefined>(undefined);

  readonly visible = signal(false);

  protected readonly hostClass = computed(() =>
    this.target() === 'parent' ? 'cyr-chrome pointer-events-none sticky bottom-0 block h-0' : 'cyr-chrome',
  );
  protected readonly buttonClass = computed(() =>
    cn(
      'pointer-events-auto inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      this.target() === 'parent' ? 'absolute end-4 bottom-4' : 'fixed end-6 bottom-6 z-40',
    ),
  );

  constructor() {
    afterNextRender(() => {
      const source: HTMLElement | Window =
        this.target() === 'parent' ? (this.host.nativeElement.parentElement ?? window) : window;
      const update = (): void => {
        const offset = source instanceof Window ? source.scrollY : source.scrollTop;
        this.visible.set(offset > this.threshold());
      };
      update();
      source.addEventListener('scroll', update, { passive: true });
      this.destroyRef.onDestroy(() => source.removeEventListener('scroll', update));
    });
  }

  scrollToTop(): void {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduce ? 'auto' : this.behavior();
    const parent = this.host.nativeElement.parentElement;
    if (this.target() === 'parent' && parent) {
      parent.scrollTo({ top: 0, behavior });
      parent.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  }
}
