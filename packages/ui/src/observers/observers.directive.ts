import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  output,
} from '@angular/core';

/** Size of an element, as `cyrResize` reports it. */
export interface CyrResizeEvent {
  width: number;
  height: number;
  entry: ResizeObserverEntry;
}

/**
 * Tells when the element enters or leaves the screen (or the `intersectionRoot`). It wraps
 * IntersectionObserver and does nothing on the server.
 */
@Directive({
  selector: '[cyrIntersection]',
})
export class CyrIntersectionDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Share of the element that must be visible, from 0 to 1, or a list of them. */
  readonly intersectionThreshold = input<number | readonly number[]>(0);
  /** Grows or shrinks the root box, as a CSS margin: `'200px'` reports earlier. */
  readonly intersectionRootMargin = input('0px');
  /** Element that clips the target. By default, the screen. */
  readonly intersectionRoot = input<Element | null>(null);
  /** Stops after the first time the element becomes visible. */
  readonly intersectionOnce = input(false, { transform: booleanAttribute });
  /** Every change, with the entry of the observer. */
  readonly cyrIntersection = output<IntersectionObserverEntry>();
  /** True when the element becomes visible and false when it leaves. */
  readonly visibleChange = output<boolean>();

  constructor() {
    let observer: IntersectionObserver | undefined;
    let ready = false;
    const start = (): void => {
      observer?.disconnect();
      if (typeof IntersectionObserver === 'undefined') {
        return;
      }
      const threshold = this.intersectionThreshold();
      const current = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            this.cyrIntersection.emit(entry);
            this.visibleChange.emit(entry.isIntersecting);
            if (entry.isIntersecting && this.intersectionOnce()) {
              current.disconnect();
            }
          }
        },
        {
          root: this.intersectionRoot(),
          rootMargin: this.intersectionRootMargin(),
          threshold: typeof threshold === 'number' ? threshold : [...threshold],
        },
      );
      current.observe(this.host.nativeElement);
      observer = current;
    };
    afterNextRender(() => {
      ready = true;
      start();
    });
    // A new option needs a new observer.
    effect(() => {
      this.intersectionThreshold();
      this.intersectionRootMargin();
      this.intersectionRoot();
      if (ready) {
        start();
      }
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/** Reports the size of the element each time it changes. It wraps ResizeObserver. */
@Directive({
  selector: '[cyrResize]',
})
export class CyrResizeDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Which box to measure: the content (default) or the border box. */
  readonly resizeBox = input<'content-box' | 'border-box'>('content-box');
  readonly cyrResize = output<CyrResizeEvent>();

  constructor() {
    let observer: ResizeObserver | undefined;
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const box = this.resizeBox() === 'border-box' ? entry.borderBoxSize?.[0] : entry.contentBoxSize?.[0];
          this.cyrResize.emit({
            width: box?.inlineSize ?? entry.contentRect.width,
            height: box?.blockSize ?? entry.contentRect.height,
            entry,
          });
        }
      });
      observer.observe(this.host.nativeElement, { box: this.resizeBox() });
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/**
 * Asks for more items when the end of a list comes near. Put it on an element after the last
 * item: it emits `scrolled` when that element gets within `infiniteScrollDistance` pixels of
 * the screen. Disable it while loading; when it is enabled again and the end is still in sight,
 * it asks again.
 */
@Directive({
  selector: '[cyrInfiniteScroll]',
})
export class CyrInfiniteScrollDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Distance to the end, in pixels, at which it asks for more. */
  readonly infiniteScrollDistance = input(200, { transform: numberAttribute });
  /** Pauses it, for example while a page loads or when there is nothing more. */
  readonly infiniteScrollDisabled = input(false, { transform: booleanAttribute });
  /** Scroll container of the list. By default, the screen. */
  readonly infiniteScrollRoot = input<Element | null>(null);
  readonly scrolled = output<void>();

  constructor() {
    let observer: IntersectionObserver | undefined;
    let ready = false;
    const start = (): void => {
      observer?.disconnect();
      if (typeof IntersectionObserver === 'undefined' || this.infiniteScrollDisabled()) {
        return;
      }
      const distance = this.infiniteScrollDistance();
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting) && !this.infiniteScrollDisabled()) {
            this.scrolled.emit();
          }
        },
        { root: this.infiniteScrollRoot(), rootMargin: `${distance}px 0px ${distance}px 0px` },
      );
      // A new observer reports the current state, so it asks again if the end is still in sight.
      observer.observe(this.host.nativeElement);
    };
    afterNextRender(() => {
      ready = true;
      start();
    });
    effect(() => {
      this.infiniteScrollDisabled();
      this.infiniteScrollDistance();
      this.infiniteScrollRoot();
      if (ready) {
        start();
      }
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}
