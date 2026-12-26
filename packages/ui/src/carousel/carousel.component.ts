import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  type CyrCarouselBreakpoints,
  type CyrCarouselController,
  type CyrCarouselDirection,
  type CyrCarouselItem,
  type CyrCarouselItemContext,
  type CyrCarouselMoveEvent,
  type CyrCarouselOptions,
  type CyrCarouselPadding,
  type CyrCarouselPagination,
  type CyrCarouselType,
} from './carousel.models';

let carouselSequence = 0;

/** Distance in pixels a pointer has to travel before a press turns into a drag. */
const DRAG_START_DISTANCE = 6;
/** How far, in milliseconds of the current speed, a released drag keeps going. */
const FLICK_PROJECTION = 180;
/** Minimum speed, in pixels per millisecond, that moves to the next slide on its own. */
const FLICK_SPEED = 0.35;
/** Resistance when dragging past the first or the last slide. */
const EDGE_RESISTANCE = 0.3;
const WHEEL_MIN_DELTA = 12;

const CONTROL_BUTTON =
  'inline-flex size-ui-control-md cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-[opacity,background-color] hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-0';

interface RenderedSlide<T> {
  item: T;
  /** Index in `items`. */
  real: number;
  /** Position relative to the real slides: clones before the first one are negative. */
  position: number;
  clone: boolean;
}

interface Layout {
  /** Distance of each slide from the start of the track: its right side in right-to-left pages. */
  offsets: number[];
  sizes: number[];
  viewport: number;
  track: number;
}

interface ResolvedOptions {
  perView: number | 'auto';
  perMove: number;
  gap: string;
  padding: Required<CyrCarouselPadding>;
  centered: boolean;
  arrows: boolean;
  pagination: CyrCarouselPagination;
  height: string | undefined;
  drag: boolean;
}

function wrap(value: number, total: number): number {
  return ((value % total) + total) % total;
}

function resolvePadding(value: string | CyrCarouselPadding | undefined): Required<CyrCarouselPadding> {
  if (value === undefined) {
    return { start: '0px', end: '0px' };
  }
  if (typeof value === 'string') {
    return { start: value, end: value };
  }
  return { start: value.start ?? '0px', end: value.end ?? '0px' };
}

/**
 * Carousel of slides: one or several per view, with loop, fade, drag and flick, wheel and
 * keyboard navigation, autoplay with a pause button, responsive options and thumbnails.
 * Without an `#item` template it shows `CyrCarouselItem` images.
 */
@Component({
  selector: 'cyr-carousel',
  exportAs: 'cyrCarousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'cyr-chrome block',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <section
      [id]="carouselId"
      role="region"
      [attr.aria-roledescription]="texts().carousel.carousel"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      class="relative"
    >
      <div class="relative" (mouseenter)="hovered.set(true)" (mouseleave)="hovered.set(false)">
        <div
          #viewport
          [class]="viewportClass()"
          [style.height]="resolved().height"
          [style.padding-inline-start]="horizontal() ? resolved().padding.start : null"
          [style.padding-inline-end]="horizontal() ? resolved().padding.end : null"
          [style.padding-top]="horizontal() ? null : resolved().padding.start"
          [style.padding-bottom]="horizontal() ? null : resolved().padding.end"
          (pointerdown)="onPointerDown($event)"
          (dragstart)="$event.preventDefault()"
        >
          <div
            #track
            [id]="trackId"
            [class]="trackClass()"
            [style.gap]="isFade() ? null : resolved().gap"
            [attr.aria-live]="running() ? 'off' : 'polite'"
            aria-atomic="false"
          >
            @for (slide of rendered(); track slide.position) {
              <div
                #slideEl
                [class]="slideClass(slide)"
                [style.flex]="slideFlex()"
                [style.opacity]="isFade() ? (slide.real === index() ? 1 : 0) : null"
                [style.transition]="isFade() ? fadeTransition() : null"
                [style.z-index]="isFade() && slide.real === index() ? 1 : null"
                [attr.role]="navFor() ? 'button' : 'group'"
                [attr.aria-roledescription]="navFor() ? null : texts().carousel.slide"
                [attr.aria-label]="slideLabel(slide)"
                [attr.aria-current]="navFor() && isActive(slide) ? 'true' : null"
                [attr.tabindex]="navFor() ? 0 : null"
                [attr.data-active]="isActive(slide)"
                [attr.data-clone]="slide.clone ? 'true' : null"
                [attr.aria-hidden]="slide.clone ? 'true' : null"
                [inert]="!isVisible(slide)"
                (click)="onSlideClick(slide)"
                (keydown.enter)="onSlideKey($event, slide)"
                (keydown.space)="onSlideKey($event, slide)"
              >
                <ng-container
                  [ngTemplateOutlet]="itemTemplate() ?? defaultItem"
                  [ngTemplateOutletContext]="{ $implicit: slide.item, index: slide.real, active: isActive(slide) }"
                />
              </div>
            }
          </div>
        </div>

        @if (showArrows()) {
          <button
            type="button"
            [class]="arrowClass('previous')"
            [attr.aria-label]="texts().carousel.previousSlide"
            [attr.aria-controls]="trackId"
            [disabled]="!canPrevious()"
            (click)="previous()"
          >
            @if (previousIconTemplate(); as icon) {
              <ng-container [ngTemplateOutlet]="icon" />
            } @else {
              <cyr-builtin-icon class="rtl:-scale-x-100" [icon]="horizontal() ? 'chevron-left' : 'chevron-up'" />
            }
          </button>
          <button
            type="button"
            [class]="arrowClass('next')"
            [attr.aria-label]="texts().carousel.nextSlide"
            [attr.aria-controls]="trackId"
            [disabled]="!canNext()"
            (click)="next()"
          >
            @if (nextIconTemplate(); as icon) {
              <ng-container [ngTemplateOutlet]="icon" />
            } @else {
              <cyr-builtin-icon class="rtl:-scale-x-100" [icon]="horizontal() ? 'chevron-right' : 'chevron-down'" />
            }
          </button>
        }

        @if (showAutoplayProgress()) {
          <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 overflow-hidden rounded-b-md">
            @for (cycle of progressCycle(); track cycle) {
              <div
                class="cyr-carousel-progress h-full w-full origin-left bg-primary rtl:origin-right"
                [style.animation-duration.ms]="interval()"
                [style.animation-play-state]="running() ? 'running' : 'paused'"
              ></div>
            }
          </div>
        }
      </div>

      @if (showAutoplayButton() || showPagination()) {
        <div class="mt-ui-3 flex items-center justify-center gap-ui-3">
          @if (showAutoplayButton()) {
            <button
              #toggleButton
              type="button"
              [class]="toggleClass"
              [attr.aria-label]="playing() ? texts().carousel.pause : texts().carousel.play"
              [attr.aria-controls]="trackId"
              (click)="toggleAutoplay()"
            >
              <cyr-builtin-icon [icon]="playing() ? 'pause' : 'play'" />
            </button>
          }
          @if (showPagination()) {
            @switch (resolved().pagination) {
              @case ('dots') {
                <div role="group" class="flex flex-wrap items-center justify-center" [attr.aria-label]="texts().carousel.pagination">
                  @for (page of pages(); track page; let pageIndex = $index) {
                    <button
                      type="button"
                      class="group inline-flex size-6 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      [attr.aria-label]="goToLabel(page)"
                      [attr.aria-current]="pageIndex === activePage() ? 'true' : null"
                      [attr.aria-controls]="trackId"
                      (click)="goTo(page)"
                    >
                      <span
                        aria-hidden="true"
                        [class]="dotClass(pageIndex === activePage())"
                      ></span>
                    </button>
                  }
                </div>
              }
              @case ('fraction') {
                <span class="min-w-12 text-center text-ui-xs font-ui tabular-nums text-muted-foreground">
                  {{ activePage() + 1 }} / {{ pages().length }}
                </span>
              }
              @case ('progress') {
                <div aria-hidden="true" class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    class="h-full origin-left bg-primary transition-transform duration-300 rtl:origin-right"
                    [style.transform]="'scaleX(' + (activePage() + 1) / pages().length + ')'"
                  ></div>
                </div>
              }
            }
          }
        </div>
      }
    </section>

    <ng-template #defaultItem let-item>
      <figure class="relative m-0 h-full w-full overflow-hidden rounded-md bg-muted">
        <img
          [class]="imageClass()"
          [src]="asItem(item).src"
          [alt]="asItem(item).alt"
          loading="lazy"
          draggable="false"
        />
        @if (asItem(item).title; as title) {
          <figcaption class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-ui-4 pb-ui-3 pt-ui-6 text-ui font-ui text-white">
            {{ title }}
          </figcaption>
        }
      </figure>
    </ng-template>
  `,
  styles: `
    @keyframes cyr-carousel-progress {
      from {
        transform: scaleX(0);
      }

      to {
        transform: scaleX(1);
      }
    }

    .cyr-carousel-progress {
      animation-name: cyr-carousel-progress;
      animation-timing-function: linear;
      animation-fill-mode: forwards;
    }
  `,
})
export class CyrCarouselComponent<T = CyrCarouselItem> implements CyrCarouselController {
  readonly items = input.required<readonly T[]>();
  /** Current slide. Supports two-way binding. */
  readonly index = model(0);
  readonly type = input<CyrCarouselType>('slide');
  readonly direction = input<CyrCarouselDirection>('horizontal');
  /** Slides in view; fractions show part of the next one, `auto` keeps the width of each slide. */
  readonly perView = input<number | 'auto'>(1);
  /** Slides moved by the arrows and autoplay. */
  readonly perMove = input(1, { transform: numberAttribute });
  /** Space between slides: any CSS length. */
  readonly gap = input('0px');
  readonly padding = input<string | CyrCarouselPadding | undefined>(undefined);
  /** Keeps the current slide in the middle. */
  readonly centered = input(false, { transform: booleanAttribute });
  /** In `slide` mode, goes back to the first slide after the last one and the other way around. */
  readonly rewind = input(false, { transform: booleanAttribute });
  /** Duration of the transition in milliseconds; 0 when the user asks for reduced motion. */
  readonly speed = input(450, { transform: numberAttribute });
  readonly easing = input('cubic-bezier(0.25, 1, 0.5, 1)');
  /** Height of the viewport. Required by vertical carousels (20rem by default). */
  readonly height = input<string | undefined>(undefined);
  readonly arrows = input(true, { transform: booleanAttribute });
  readonly pagination = input<CyrCarouselPagination>('dots');
  /** Moves the slides with the mouse or a finger. */
  readonly drag = input(true, { transform: booleanAttribute });
  /** Moves the slides with the mouse wheel or the trackpad. */
  readonly wheel = input(false, { transform: booleanAttribute });
  /** Moves the slides with the arrow keys, Home and End while the focus is inside. */
  readonly keyboard = input(true, { transform: booleanAttribute });
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Time each slide stays during autoplay, in milliseconds. */
  readonly interval = input(5000, { transform: numberAttribute });
  readonly pauseOnHover = input(true, { transform: booleanAttribute });
  readonly pauseOnFocus = input(true, { transform: booleanAttribute });
  /** Shows how long is left before the next slide. */
  readonly autoplayProgress = input(true, { transform: booleanAttribute });
  /** Options by minimum viewport width; they override the inputs above. */
  readonly breakpoints = input<CyrCarouselBreakpoints | undefined>(undefined);
  /** Makes this carousel the thumbnails of another one: it follows its slide and picks it on click. */
  readonly navFor = input<CyrCarouselController | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);

  readonly moved = output<CyrCarouselMoveEvent>();

  readonly itemTemplate = contentChild<TemplateRef<CyrCarouselItemContext<T>>>('item');
  readonly previousIconTemplate = contentChild<TemplateRef<void>>('previousicon');
  readonly nextIconTemplate = contentChild<TemplateRef<void>>('nexticon');

  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly viewportRef = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly trackRef = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly slideRefs = viewChildren<ElementRef<HTMLElement>>('slideEl');
  private readonly toggleButtonRef = viewChild<ElementRef<HTMLButtonElement>>('toggleButton');

  private readonly instanceId = ++carouselSequence;
  readonly carouselId = `cyr-carousel-${this.instanceId}`;
  readonly trackId = `cyr-carousel-${this.instanceId}-track`;

  protected readonly hovered = signal(false);
  private readonly focused = signal(false);
  private readonly dragging = signal(false);
  private readonly pageHidden = signal(false);
  private readonly viewportWidth = signal(this.isBrowser ? (this.document.defaultView?.innerWidth ?? 0) : 0);
  private readonly reducedMotion = signal(false);
  /** Autoplay state chosen by the user with the play and pause button. */
  readonly playing = signal(true);
  private readonly cycle = signal(0);
  private readonly endIndexState = signal<number | null>(null);
  /** Positions of the rendered slides that are fully in view. */
  private readonly visible = signal<ReadonlySet<number>>(new Set([0]));

  /** Current position, clones included: it leaves the 0..n-1 range during a loop transition. */
  private position = 0;
  private layout: Layout | null = null;
  /** -1 in a horizontal carousel of a right-to-left page, where the slides advance to the left. */
  private flow: 1 | -1 = 1;
  private settleTimer: ReturnType<typeof setTimeout> | undefined;
  private autoplayTimer: ReturnType<typeof setTimeout> | undefined;
  private autoplayStartedAt = 0;
  private autoplayRemaining = 0;
  private wheelLocked = false;
  private suppressClick = false;
  /** The first position was applied; later index changes animate. */
  private positioned = false;
  private timerCycle = -1;

  readonly resolved = computed<ResolvedOptions>(() => {
    let options: CyrCarouselOptions = {
      perView: this.perView(),
      perMove: this.perMove(),
      gap: this.gap(),
      padding: this.padding(),
      centered: this.centered(),
      arrows: this.arrows(),
      pagination: this.pagination(),
      height: this.height(),
      drag: this.drag(),
    };
    const breakpoints = this.breakpoints();
    if (breakpoints !== undefined) {
      const width = this.viewportWidth();
      const sorted = Object.keys(breakpoints)
        .map(Number)
        .sort((a, b) => a - b);
      for (const minWidth of sorted) {
        if (width >= minWidth) {
          options = { ...options, ...breakpoints[minWidth] };
        }
      }
    }
    const fade = this.type() === 'fade';
    let perView = options.perView ?? 1;
    if (fade || (typeof perView === 'number' && perView <= 0)) {
      perView = 1;
    }
    let height = options.height;
    if (height === undefined && this.direction() === 'vertical') {
      height = '20rem';
    }
    return {
      perView,
      perMove: Math.max(1, Math.floor(options.perMove ?? 1)),
      gap: options.gap ?? '0px',
      padding: fade ? resolvePadding(undefined) : resolvePadding(options.padding),
      centered: !fade && (options.centered ?? false),
      arrows: options.arrows ?? true,
      pagination: options.pagination ?? 'dots',
      height,
      drag: options.drag ?? true,
    };
  });

  readonly horizontal = computed(() => this.direction() === 'horizontal');
  readonly isFade = computed(() => this.type() === 'fade');
  private readonly total = computed(() => this.items().length);
  private readonly isLoop = computed(() => this.type() === 'loop' && this.total() > 1);
  private readonly cloneCount = computed(() => (this.isLoop() ? this.total() : 0));
  private readonly effectiveSpeed = computed(() => (this.reducedMotion() ? 0 : Math.max(0, this.speed())));

  readonly rendered = computed<RenderedSlide<T>[]>(() => {
    const items = this.items();
    const slides: RenderedSlide<T>[] = items.map((item, real) => ({ item, real, position: real, clone: false }));
    if (!this.isLoop()) {
      return slides;
    }
    const total = items.length;
    const before = items.map((item, real) => ({ item, real, position: real - total, clone: true }));
    const after = items.map((item, real) => ({ item, real, position: real + total, clone: true }));
    return [...before, ...slides, ...after];
  });

  /** Last index the carousel can rest on: in `slide` mode the last view is never left half empty. */
  readonly endIndex = computed(() => {
    const total = this.total();
    if (total === 0) {
      return 0;
    }
    if (this.isLoop() || this.isFade() || this.resolved().centered) {
      return total - 1;
    }
    const measured = this.endIndexState();
    if (measured !== null) {
      return Math.min(measured, total - 1);
    }
    const perView = this.resolved().perView;
    if (perView === 'auto') {
      return total - 1;
    }
    return Math.max(0, total - Math.ceil(perView));
  });

  /** First slide of each page of the pagination. */
  readonly pages = computed<number[]>(() => {
    const total = this.total();
    const step = this.resolved().perMove;
    const last = this.endIndex();
    const pages: number[] = [];
    for (let page = 0; page <= last; page += step) {
      pages.push(page);
    }
    if (!this.isLoop() && !this.isFade() && pages[pages.length - 1] !== last) {
      pages.push(last);
    }
    return total === 0 ? [] : pages;
  });

  readonly activePage = computed(() => {
    const current = this.index();
    const pages = this.pages();
    let active = 0;
    pages.forEach((page, pageIndex) => {
      if (page <= current) {
        active = pageIndex;
      }
    });
    return active;
  });

  readonly canPrevious = computed(
    () => this.total() > 1 && (this.isLoop() || this.rewind() || this.index() > 0),
  );
  readonly canNext = computed(
    () => this.total() > 1 && (this.isLoop() || this.rewind() || this.index() < this.endIndex()),
  );

  readonly showArrows = computed(() => this.resolved().arrows && this.total() > 1 && (this.isLoop() || this.endIndex() > 0));
  readonly showPagination = computed(() => this.resolved().pagination !== 'none' && this.pages().length > 1);
  readonly showAutoplayButton = computed(() => this.autoplay() && this.total() > 1);
  readonly showAutoplayProgress = computed(() => this.showAutoplayButton() && this.autoplayProgress());

  /** Autoplay is moving the slides right now. */
  readonly running = computed(
    () =>
      this.autoplay() &&
      this.total() > 1 &&
      this.playing() &&
      !(this.pauseOnHover() && this.hovered()) &&
      !(this.pauseOnFocus() && this.focused()) &&
      !this.dragging() &&
      !this.pageHidden(),
  );

  protected readonly progressCycle = computed(() => [this.cycle()]);

  readonly viewportClass = computed(() =>
    cn('relative overflow-hidden', this.horizontal() ? 'touch-pan-y' : 'touch-pan-x', this.navFor() !== undefined && (this.horizontal() ? 'py-0.5' : 'px-0.5'), this.resolved().drag && this.total() > 1 && 'cursor-grab', this.dragging() && 'cursor-grabbing'),
  );

  readonly trackClass = computed(() => {
    if (this.isFade()) {
      return 'relative grid h-full';
    }
    return cn('relative flex h-full will-change-transform', !this.horizontal() && 'flex-col', this.dragging() && 'select-none');
  });

  readonly slideFlex = computed<string | null>(() => {
    if (this.isFade()) {
      return null;
    }
    const { perView, gap } = this.resolved();
    if (perView === 'auto') {
      return '0 0 auto';
    }
    if (perView === 1) {
      return '0 0 100%';
    }
    return `0 0 calc((100% - (${perView - 1}) * ${gap}) / ${perView})`;
  });

  readonly fadeTransition = computed(() => `opacity ${this.effectiveSpeed()}ms ease`);

  readonly imageClass = computed(() =>
    cn('block w-full object-cover select-none', this.resolved().height !== undefined || !this.horizontal() ? 'h-full' : 'aspect-video'),
  );

  protected readonly toggleClass = CONTROL_BUTTON;

  constructor() {
    if (this.isBrowser) {
      this.listenToEnvironment();
    }

    // Measures after the slides render or the options change, and puts the track in place.
    afterRenderEffect({
      read: () => {
        this.rendered();
        this.resolved();
        this.slideRefs();
        untracked(() => {
          this.measure();
          this.applyPosition(false);
          this.updateVisible();
          this.positioned = true;
        });
      },
    });

    // Another number of slides: the track goes to the index, or to the last slide when there are
    // fewer than that.
    effect(() => {
      const total = this.total();
      untracked(() => {
        if (total === 0) {
          return;
        }
        const index = Math.max(0, Math.min(this.index(), total - 1));
        if (this.position !== index) {
          this.position = index;
          this.updateVisible();
        }
        this.index.set(index);
      });
    });

    // The index changed from outside (two-way binding or a thumbnail): move there.
    effect(() => {
      const target = this.index();
      untracked(() => {
        const total = this.total();
        if (total === 0 || wrap(this.position, total) === target) {
          return;
        }
        this.moveTo(this.closestPosition(target), this.positioned, false);
      });
    });

    // Thumbnails follow the carousel they control.
    effect(() => {
      const main = this.navFor();
      if (main === undefined) {
        return;
      }
      const active = main.index();
      untracked(() => this.revealThumbnail(active));
    });

    // Autoplay timer.
    effect(() => {
      const running = this.running();
      const cycle = this.cycle();
      untracked(() => {
        if (this.autoplayTimer !== undefined) {
          clearTimeout(this.autoplayTimer);
          this.autoplayTimer = undefined;
          if (cycle === this.timerCycle) {
            // Paused: keep the time that was left.
            this.autoplayRemaining = Math.max(0, this.autoplayRemaining - (Date.now() - this.autoplayStartedAt));
          }
        }
        if (cycle !== this.timerCycle) {
          this.timerCycle = cycle;
          this.autoplayRemaining = this.interval();
        }
        if (running) {
          this.autoplayStartedAt = Date.now();
          this.autoplayTimer = setTimeout(() => this.autoplayStep(), this.autoplayRemaining);
        }
      });
    });

    // Every slide change restarts the autoplay countdown.
    effect(() => {
      this.index();
      this.interval();
      untracked(() => this.cycle.update((value) => value + 1));
    });

    this.destroyRef.onDestroy(() => {
      clearTimeout(this.settleTimer);
      clearTimeout(this.autoplayTimer);
    });
  }

  next(): void {
    this.step(1);
  }

  previous(): void {
    this.step(-1);
  }

  /** Moves to the slide at `index`. */
  goTo(index: number): void {
    const total = this.total();
    if (total === 0) {
      return;
    }
    let target = Math.round(index);
    if (this.isLoop()) {
      target = wrap(target, total);
    } else {
      target = Math.max(0, Math.min(this.endIndex(), target));
    }
    this.moveTo(this.closestPosition(target), true, true);
  }

  play(): void {
    this.playing.set(true);
  }

  pause(): void {
    this.playing.set(false);
  }

  toggleAutoplay(): void {
    this.playing.update((value) => !value);
  }

  asItem(item: unknown): CyrCarouselItem {
    return item as CyrCarouselItem;
  }

  isActive(slide: RenderedSlide<T>): boolean {
    const main = this.navFor();
    const active = main === undefined ? this.index() : main.index();
    return slide.real === active;
  }

  isVisible(slide: RenderedSlide<T>): boolean {
    if (this.isFade()) {
      return slide.real === this.index();
    }
    return this.visible().has(slide.position);
  }

  slideLabel(slide: RenderedSlide<T>): string {
    const texts = this.texts().carousel;
    if (this.navFor() !== undefined) {
      return cyrFormat(texts.goToSlide, slide.real + 1);
    }
    return cyrFormat(texts.slideLabel, slide.real + 1, this.total());
  }

  goToLabel(page: number): string {
    return cyrFormat(this.texts().carousel.goToSlide, page + 1);
  }

  slideClass(slide: RenderedSlide<T>): string {
    return cn(
      'relative min-h-0 min-w-0',
      this.isFade() && '[grid-area:1/1]',
      this.navFor() !== undefined &&
        'cursor-pointer rounded-md opacity-60 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:opacity-100 data-[active=true]:ring-2 data-[active=true]:ring-primary',
    );
  }

  arrowClass(side: 'previous' | 'next'): string {
    let place = side === 'previous' ? 'start-ui-2 top-1/2 -translate-y-1/2' : 'end-ui-2 top-1/2 -translate-y-1/2';
    if (!this.horizontal()) {
      place = side === 'previous' ? 'top-ui-2 left-1/2 -translate-x-1/2' : 'bottom-ui-2 left-1/2 -translate-x-1/2';
    }
    return cn(CONTROL_BUTTON, 'absolute z-10', place);
  }

  dotClass(active: boolean): string {
    return cn(
      'block h-2 rounded-full transition-all duration-300',
      active ? 'w-5 bg-primary' : 'w-2 bg-muted-foreground group-hover:bg-foreground',
    );
  }

  onSlideClick(slide: RenderedSlide<T>): void {
    const main = this.navFor();
    if (main !== undefined && !this.suppressClick) {
      main.goTo(slide.real);
    }
  }

  onSlideKey(event: Event, slide: RenderedSlide<T>): void {
    if (this.navFor() === undefined) {
      return;
    }
    event.preventDefault();
    this.onSlideClick(slide);
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.keyboard() || this.total() < 2) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) {
      return;
    }
    const horizontal = this.horizontal();
    const rtl = this.readFlow() < 0;
    let previousKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    let nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    if (rtl) {
      [previousKey, nextKey] = [nextKey, previousKey];
    }
    if (event.key === previousKey) {
      event.preventDefault();
      this.previous();
    } else if (event.key === nextKey) {
      event.preventDefault();
      this.next();
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.goTo(this.endIndex());
    }
  }

  onFocusIn(event: FocusEvent): void {
    // The play button does not pause the autoplay it controls.
    const toggle = this.toggleButtonRef()?.nativeElement;
    this.focused.set(event.target !== toggle);
  }

  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !this.host.nativeElement.contains(next)) {
      this.focused.set(false);
    }
  }

  onPointerDown(event: PointerEvent): void {
    if (!this.resolved().drag || this.total() < 2 || event.button !== 0 || !event.isPrimary) {
      return;
    }
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]') !== null) {
      return;
    }
    const view = this.document.defaultView;
    if (view === null) {
      return;
    }
    const horizontal = this.horizontal();
    // Distances along the flow of the slides, as the translations.
    const flow = this.readFlow();
    const startMain = horizontal ? event.clientX : event.clientY;
    const startCross = horizontal ? event.clientY : event.clientX;
    let started = false;
    let base = 0;
    let lastOffset = 0;
    let samples: { time: number; offset: number }[] = [];

    const onMove = (move: PointerEvent): void => {
      if (move.pointerId !== event.pointerId) {
        return;
      }
      const offset = ((horizontal ? move.clientX : move.clientY) - startMain) * flow;
      const cross = (horizontal ? move.clientY : move.clientX) - startCross;
      if (!started) {
        if (Math.abs(offset) < DRAG_START_DISTANCE) {
          return;
        }
        if (Math.abs(cross) > Math.abs(offset)) {
          stop();
          return;
        }
        started = true;
        this.dragging.set(true);
        base = this.freezePosition();
      }
      move.preventDefault();
      lastOffset = offset;
      const now = performance.now();
      samples.push({ time: now, offset });
      samples = samples.filter((sample) => now - sample.time < 100);
      if (!this.isFade()) {
        this.setTranslate(this.resist(base + offset));
      }
    };

    const onUp = (up: PointerEvent): void => {
      if (up.pointerId !== event.pointerId) {
        return;
      }
      stop();
      if (!started) {
        return;
      }
      this.dragging.set(false);
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
      const first = samples[0];
      const last = samples[samples.length - 1];
      let velocity = 0;
      if (first !== undefined && last !== undefined && last.time > first.time) {
        velocity = (last.offset - first.offset) / (last.time - first.time);
      }
      this.release(base, lastOffset, velocity);
    };

    const stop = (): void => {
      view.removeEventListener('pointermove', onMove);
      view.removeEventListener('pointerup', onUp);
      view.removeEventListener('pointercancel', onUp);
    };

    view.addEventListener('pointermove', onMove, { passive: false });
    view.addEventListener('pointerup', onUp);
    view.addEventListener('pointercancel', onUp);
  }

  private listenToEnvironment(): void {
    const view = this.document.defaultView;
    if (view === null) {
      return;
    }
    const onResize = (): void => this.viewportWidth.set(view.innerWidth);
    view.addEventListener('resize', onResize, { passive: true });

    const onVisibility = (): void => this.pageHidden.set(this.document.visibilityState === 'hidden');
    this.document.addEventListener('visibilitychange', onVisibility);

    const motion = view.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotion = (): void => this.reducedMotion.set(motion?.matches === true);
    onMotion();
    motion?.addEventListener?.('change', onMotion);
    // Autoplay starts paused for users who ask for reduced motion.
    if (motion?.matches === true) {
      this.playing.set(false);
    }

    let observer: ResizeObserver | undefined;
    const onLoad = (): void => this.relayout();
    const onWheel = (event: WheelEvent): void => this.onWheel(event);
    const onClick = (event: MouseEvent): void => {
      if (this.suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        this.suppressClick = false;
      }
    };
    let viewport: HTMLElement | undefined;
    afterNextRender(() => {
      viewport = this.viewportRef().nativeElement;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => this.relayout());
        observer.observe(viewport);
      }
      viewport.addEventListener('load', onLoad, true);
      viewport.addEventListener('wheel', onWheel, { passive: false });
      viewport.addEventListener('click', onClick, true);
    });

    this.destroyRef.onDestroy(() => {
      view.removeEventListener('resize', onResize);
      this.document.removeEventListener('visibilitychange', onVisibility);
      motion?.removeEventListener?.('change', onMotion);
      observer?.disconnect();
      viewport?.removeEventListener('load', onLoad, true);
      viewport?.removeEventListener('wheel', onWheel);
      viewport?.removeEventListener('click', onClick, true);
    });
  }

  private relayout(): void {
    if (this.dragging()) {
      return;
    }
    this.measure();
    this.applyPosition(false);
    this.updateVisible();
  }

  private onWheel(event: WheelEvent): void {
    if (!this.wheel() || this.total() < 2) {
      return;
    }
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX * this.readFlow() : event.deltaY;
    if (Math.abs(delta) < WHEEL_MIN_DELTA) {
      return;
    }
    if (this.wheelLocked) {
      event.preventDefault();
      return;
    }
    const before = this.index();
    if (delta > 0) {
      this.next();
    } else {
      this.previous();
    }
    // At the ends the page scrolls as usual.
    if (this.index() !== before) {
      event.preventDefault();
      this.wheelLocked = true;
      setTimeout(() => (this.wheelLocked = false), Math.max(this.effectiveSpeed(), 250) + 100);
    }
  }

  private step(direction: 1 | -1): void {
    const total = this.total();
    if (total < 2) {
      return;
    }
    const amount = this.resolved().perMove * direction;
    if (this.isLoop()) {
      this.normalizePosition();
      this.moveTo(this.position + amount, true, true);
      return;
    }
    const current = this.index();
    const end = this.endIndex();
    let target = current + amount;
    if (target > end) {
      target = current === end && this.rewind() ? 0 : end;
    } else if (target < 0) {
      target = current === 0 && this.rewind() ? end : 0;
    }
    this.moveTo(target, true, true);
  }

  private autoplayStep(): void {
    this.autoplayTimer = undefined;
    if (!this.isLoop() && !this.rewind() && this.index() >= this.endIndex()) {
      this.moveTo(0, true, true);
      return;
    }
    this.next();
  }

  /** Moves to a position (clones included) and updates the index. */
  private moveTo(position: number, animated: boolean, notify: boolean): void {
    const total = this.total();
    if (total === 0) {
      return;
    }
    clearTimeout(this.settleTimer);
    this.position = position;
    const speed = animated ? this.effectiveSpeed() : 0;
    this.applyPosition(speed > 0);
    const real = wrap(position, total);
    const previous = this.index();
    if (real !== previous) {
      this.index.set(real);
      if (notify) {
        this.moved.emit({ index: real, previousIndex: previous });
      }
    }
    const settle = (): void => {
      this.normalizePosition();
      this.updateVisible();
    };
    if (speed > 0) {
      this.settleTimer = setTimeout(settle, speed + 30);
    } else {
      settle();
    }
  }

  /** In loop mode, jumps from a clone to the real slide without a transition. */
  private normalizePosition(): void {
    const total = this.total();
    if (!this.isLoop() || total === 0) {
      return;
    }
    const real = wrap(this.position, total);
    if (real !== this.position) {
      this.position = real;
      this.applyPosition(false);
    }
  }

  /** The position of `target` closest to the current one, so a loop takes the short way. */
  private closestPosition(target: number): number {
    const total = this.total();
    if (!this.isLoop()) {
      return target;
    }
    this.normalizePosition();
    const candidates = [target - total, target, target + total];
    return candidates.reduce((best, candidate) =>
      Math.abs(candidate - this.position) < Math.abs(best - this.position) ? candidate : best,
    );
  }

  private revealThumbnail(active: number): void {
    const total = this.total();
    if (total === 0) {
      return;
    }
    const perView = this.resolved().perView;
    const current = this.index();
    if (perView === 'auto' || this.resolved().centered || this.isLoop()) {
      this.goTo(active);
      return;
    }
    const inView = Math.max(1, Math.floor(perView));
    if (active < current) {
      this.goTo(active);
    } else if (active > current + inView - 1) {
      this.goTo(active - inView + 1);
    }
  }

  private readFlow(): 1 | -1 {
    const rtl = this.horizontal() && this.document.defaultView?.getComputedStyle(this.host.nativeElement).direction === 'rtl';
    return rtl ? -1 : 1;
  }

  private measure(): void {
    if (!this.isBrowser || this.isFade()) {
      this.layout = null;
      return;
    }
    this.flow = this.readFlow();
    const viewport = this.viewportRef().nativeElement;
    const slides = this.slideRefs().map((ref) => ref.nativeElement);
    const horizontal = this.horizontal();
    const style = getComputedStyle(viewport);
    const paddingStart = parseFloat(horizontal ? style.paddingLeft : style.paddingTop) || 0;
    const paddingEnd = parseFloat(horizontal ? style.paddingRight : style.paddingBottom) || 0;
    const viewportSize = (horizontal ? viewport.clientWidth : viewport.clientHeight) - paddingStart - paddingEnd;
    const trackWidth = this.trackRef().nativeElement.clientWidth;
    const offsets = slides.map((el) => {
      if (!horizontal) {
        return el.offsetTop;
      }
      return this.flow < 0 ? trackWidth - el.offsetLeft - el.offsetWidth : el.offsetLeft;
    });
    const sizes = slides.map((el) => (horizontal ? el.offsetWidth : el.offsetHeight));
    const lastIndex = slides.length - 1;
    const trackSize = lastIndex >= 0 ? (offsets[lastIndex] ?? 0) + (sizes[lastIndex] ?? 0) : 0;
    this.layout = { offsets, sizes, viewport: viewportSize, track: trackSize };

    if (slides.length === 0 || this.isLoop() || this.resolved().centered || viewportSize <= 0) {
      this.endIndexState.set(null);
      return;
    }
    const maxScroll = Math.max(0, trackSize - viewportSize);
    let end = offsets.length - 1;
    for (let i = 0; i < offsets.length; i += 1) {
      if ((offsets[i] ?? 0) >= maxScroll - 1) {
        end = i;
        break;
      }
    }
    this.endIndexState.set(Math.max(0, end));
    if (this.index() > end) {
      this.position = end;
      this.index.set(end);
    }
  }

  /** Translation of the track that brings `position` into place. */
  private translateFor(position: number): number {
    const layout = this.layout;
    if (layout === null) {
      return 0;
    }
    const rendered = position + this.cloneCount();
    const offset = layout.offsets[rendered] ?? 0;
    const size = layout.sizes[rendered] ?? 0;
    let translate = -offset;
    if (this.resolved().centered) {
      translate += (layout.viewport - size) / 2;
    } else if (!this.isLoop()) {
      const maxScroll = Math.max(0, layout.track - layout.viewport);
      translate = Math.max(-maxScroll, Math.min(0, translate));
    }
    return translate;
  }

  private applyPosition(animated: boolean): void {
    if (!this.isBrowser || this.isFade()) {
      return;
    }
    const track = this.trackRef().nativeElement;
    track.style.transition = animated ? `transform ${this.effectiveSpeed()}ms ${this.easing()}` : 'none';
    this.setTranslate(this.translateFor(this.position));
    if (!animated) {
      // Applies the jump before a later transition starts from it.
      void track.offsetWidth;
    }
  }

  /** Moves the track along the flow of the slides. */
  private setTranslate(value: number): void {
    const track = this.trackRef().nativeElement;
    const rounded = Math.round(value * this.flow * 100) / 100;
    track.style.transform = this.horizontal() ? `translate3d(${rounded}px, 0, 0)` : `translate3d(0, ${rounded}px, 0)`;
  }

  /** Stops a running transition where it is and returns that translation. */
  private freezePosition(): number {
    clearTimeout(this.settleTimer);
    this.normalizePosition();
    const track = this.trackRef().nativeElement;
    let current = this.translateFor(this.position);
    const transform = getComputedStyle(track).transform;
    if (typeof DOMMatrixReadOnly !== 'undefined' && transform !== 'none' && transform !== '') {
      const matrix = new DOMMatrixReadOnly(transform);
      current = (this.horizontal() ? matrix.m41 : matrix.m42) * this.flow;
    }
    track.style.transition = 'none';
    this.setTranslate(current);
    return current;
  }

  private resist(translate: number): number {
    if (this.isLoop() || this.layout === null) {
      return translate;
    }
    const start = this.translateFor(0);
    const end = this.translateFor(this.endIndex());
    if (translate > start) {
      return start + (translate - start) * EDGE_RESISTANCE;
    }
    if (translate < end) {
      return end + (translate - end) * EDGE_RESISTANCE;
    }
    return translate;
  }

  /** Picks the slide where a drag ends, taking its speed into account. */
  private release(base: number, offset: number, velocity: number): void {
    const flick = Math.abs(velocity) >= FLICK_SPEED;
    const direction = offset < 0 ? 1 : -1;
    if (this.isFade()) {
      if (flick || Math.abs(offset) > 40) {
        this.step(direction);
      }
      return;
    }
    const start = this.position;
    const projected = base + offset + velocity * FLICK_PROJECTION;
    let candidates: number[];
    if (this.isLoop()) {
      const total = this.total();
      candidates = Array.from({ length: total * 3 }, (_, i) => i - total);
    } else {
      candidates = Array.from({ length: this.endIndex() + 1 }, (_, i) => i);
    }
    let target = candidates.reduce((best, candidate) =>
      Math.abs(this.translateFor(candidate) - projected) < Math.abs(this.translateFor(best) - projected) ? candidate : best,
    );
    if (target === start && flick) {
      target = start + direction * this.resolved().perMove;
    }
    // A flick moves one page at most.
    const { perView, perMove } = this.resolved();
    const page = perView === 'auto' ? perMove : Math.max(perMove, Math.floor(perView));
    target = Math.max(start - page, Math.min(start + page, target));
    if (!this.isLoop()) {
      target = Math.max(0, Math.min(this.endIndex(), target));
    }
    this.moveTo(target, true, true);
  }

  private updateVisible(): void {
    const layout = this.layout;
    const visible = new Set<number>();
    if (layout === null) {
      visible.add(wrap(this.position, Math.max(1, this.total())));
      this.visible.set(visible);
      return;
    }
    const translate = this.translateFor(this.position);
    const clones = this.cloneCount();
    layout.offsets.forEach((offset, rendered) => {
      const size = layout.sizes[rendered] ?? 0;
      const start = offset + translate;
      const end = start + size;
      if (start >= -1 && end <= layout.viewport + 1) {
        visible.add(rendered - clones);
      }
    });
    visible.add(this.position);
    this.visible.set(visible);
  }
}
