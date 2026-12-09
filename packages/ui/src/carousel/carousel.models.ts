import { type Signal } from '@angular/core';

/** Item shown by the default slide template: an image with an optional caption. */
export interface CyrCarouselItem {
  src: string;
  alt: string;
  title?: string;
}

/**
 * - `slide`: moves between the first and the last slide.
 * - `loop`: wraps around without an end.
 * - `fade`: shows one slide at a time with a cross fade.
 */
export type CyrCarouselType = 'slide' | 'loop' | 'fade';

export type CyrCarouselDirection = 'horizontal' | 'vertical';

/** Pagination below the slides: dots, a `2 / 5` counter, a progress bar or nothing. */
export type CyrCarouselPagination = 'dots' | 'fraction' | 'progress' | 'none';

/** Space before and after the slides, so the neighbors peek in. */
export interface CyrCarouselPadding {
  start?: string;
  end?: string;
}

/** Options that can change with the viewport width through `breakpoints`. */
export interface CyrCarouselOptions {
  perView?: number | 'auto';
  perMove?: number;
  gap?: string;
  padding?: string | CyrCarouselPadding;
  centered?: boolean;
  arrows?: boolean;
  pagination?: CyrCarouselPagination;
  height?: string;
  drag?: boolean;
}

/** Options by minimum viewport width in pixels: `{ 768: { perView: 2 }, 1024: { perView: 3 } }`. */
export type CyrCarouselBreakpoints = Readonly<Record<number, CyrCarouselOptions>>;

export interface CyrCarouselItemContext<T> {
  $implicit: T;
  index: number;
  /** The slide is the current one. */
  active: boolean;
}

export interface CyrCarouselMoveEvent {
  index: number;
  previousIndex: number;
}

/** What a thumbnail carousel needs from the carousel it controls (`navFor`). */
export interface CyrCarouselController {
  readonly index: Signal<number>;
  goTo(index: number): void;
}
