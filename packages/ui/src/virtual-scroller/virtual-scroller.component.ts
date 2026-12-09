import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { cn } from '../utils/cn';

export type CyrVirtualScrollerOrientation = 'vertical' | 'horizontal';

export interface CyrVirtualItemContext<T> {
  $implicit: T;
  index: number;
  first: boolean;
  last: boolean;
}

/** Items rendered, from `start` up to `end` (not included). */
export interface CyrVirtualRange {
  start: number;
  end: number;
}

/** Range of items to render for a scroll position, with `buffer` extra items on each side. */
export function cyrVirtualRange(
  scroll: number,
  viewport: number,
  itemSize: number,
  count: number,
  buffer: number,
): CyrVirtualRange {
  if (count === 0 || itemSize <= 0) {
    return { start: 0, end: 0 };
  }
  const first = Math.floor(Math.max(0, scroll) / itemSize);
  const visible = Math.ceil(viewport / itemSize) + 1;
  return {
    start: Math.max(0, first - buffer),
    end: Math.min(count, first + visible + buffer),
  };
}

/**
 * Scroll container that renders only the items in view, for lists of thousands of rows.
 * Every item takes the same `itemSize` in pixels along the scroll direction.
 */
@Component({
  selector: 'cyr-virtual-scroller',
  imports: [NgTemplateOutlet],
  template: `
    <div
      #viewport
      [class]="viewportClasses()"
      [style.height]="vertical() ? height() : null"
      [style.width]="vertical() ? null : width()"
      [attr.tabindex]="ariaLabel() ? 0 : null"
      [attr.role]="ariaLabel() ? 'region' : null"
      [attr.aria-label]="ariaLabel() ?? null"
      (scroll)="onScroll()"
    >
      <div class="relative" [style.height]="vertical() ? total() + 'px' : '100%'" [style.width]="vertical() ? '100%' : total() + 'px'">
        <div
          role="list"
          class="absolute start-0 top-0"
          [class]="vertical() ? 'w-full' : 'flex h-full'"
          [style.transform]="offset()"
        >
          @for (item of visible(); track trackBy()(item, range().start + $index); let i = $index) {
            <div
              role="listitem"
              [attr.aria-setsize]="items().length"
              [attr.aria-posinset]="range().start + i + 1"
              [class]="itemClasses()"
              [style.height]="vertical() ? itemSize() + 'px' : null"
              [style.width]="vertical() ? null : itemSize() + 'px'"
            >
              @if (itemTemplate(); as tpl) {
                <ng-container
                  *ngTemplateOutlet="tpl; context: { $implicit: item, index: range().start + i, first: range().start + i === 0, last: range().start + i === items().length - 1 }"
                />
              } @else {
                {{ item }}
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class CyrVirtualScrollerComponent<T = unknown> {
  readonly items = input<readonly T[]>([]);
  /** Size of every item along the scroll direction, in pixels. */
  readonly itemSize = input(40, { transform: numberAttribute });
  readonly orientation = input<CyrVirtualScrollerOrientation>('vertical');
  /** Height of the viewport (vertical) as a CSS length. */
  readonly height = input('320px');
  /** Width of the viewport (horizontal) as a CSS length. */
  readonly width = input('100%');
  /** Extra items rendered before and after the visible ones. */
  readonly buffer = input(4, { transform: numberAttribute });
  /** Items left before the end that fire `endReached`. */
  readonly threshold = input(5, { transform: numberAttribute });
  /** Name of the list; it also makes the viewport a focusable region for keyboard scrolling. */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly trackBy = input<(item: T, index: number) => unknown>((_item, index) => index);
  readonly class = input('');
  readonly itemClass = input('');
  readonly rangeChange = output<CyrVirtualRange>();
  /** The user scrolled close to the last item: load more. */
  readonly endReached = output<void>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrVirtualItemContext<T>>>('item');
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  private readonly scroll = signal(0);
  private readonly size = signal(0);
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  protected readonly total = computed(() => this.items().length * this.itemSize());
  protected readonly range = computed(() =>
    cyrVirtualRange(this.scroll(), this.size(), this.itemSize(), this.items().length, this.buffer()),
  );
  protected readonly visible = computed(() => {
    const { start, end } = this.range();
    return this.items().slice(start, end);
  });
  protected readonly offset = computed(() => {
    const distance = this.range().start * this.itemSize();
    return this.vertical() ? `translateY(${distance}px)` : `translateX(${this.rtl() ? -distance : distance}px)`;
  });
  private readonly rtl = signal(false);
  protected readonly viewportClasses = computed(() =>
    cn(
      'cyr-scroll-area relative rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring',
      this.vertical() ? 'overflow-y-auto overflow-x-hidden' : 'overflow-x-auto overflow-y-hidden',
      this.class(),
    ),
  );
  protected readonly itemClasses = computed(() => cn('box-border overflow-hidden', this.vertical() ? '' : 'h-full shrink-0', this.itemClass()));

  private lastEndCount = -1;

  constructor() {
    afterNextRender(() => {
      const element = this.viewport().nativeElement;
      this.rtl.set(getComputedStyle(element).direction === 'rtl');
      this.measure();
      const view = element.ownerDocument.defaultView;
      if (view?.ResizeObserver) {
        const observer = new view.ResizeObserver(() => this.measure());
        observer.observe(element);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
    effect(() => {
      const range = this.range();
      const count = this.items().length;
      untracked(() => {
        this.rangeChange.emit(range);
        // Fire once per length of the list, so loading more does not repeat it.
        if (count > 0 && range.end >= count - this.threshold() && this.size() > 0 && this.lastEndCount !== count) {
          this.lastEndCount = count;
          this.endReached.emit();
        }
      });
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  private measure(): void {
    const element = this.viewport().nativeElement;
    this.size.set(this.vertical() ? element.clientHeight : element.clientWidth);
    this.onScroll();
  }

  protected onScroll(): void {
    const element = this.viewport().nativeElement;
    this.scroll.set(this.vertical() ? element.scrollTop : Math.abs(element.scrollLeft));
  }

  /** Scrolls so the item at `index` is at the start of the viewport. */
  scrollToIndex(index: number, behavior: ScrollBehavior = 'auto'): void {
    const element = this.viewport().nativeElement;
    const distance = Math.max(0, Math.min(index, this.items().length - 1)) * this.itemSize();
    if (this.vertical()) {
      element.scrollTo({ top: distance, behavior });
    } else {
      element.scrollTo({ left: this.rtl() ? -distance : distance, behavior });
    }
  }
}
