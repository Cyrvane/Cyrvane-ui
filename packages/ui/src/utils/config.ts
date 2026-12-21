import { Injectable, computed, signal } from '@angular/core';

/** Elements that show the ripple effect on press. */
export interface CyrRippleOptions {
  /** Buttons: cyr-button, cyr-split-button, cyr-toggle-button, cyr-select-button and cyr-scroll-top. */
  buttons?: boolean;
  /** Items of lists and menus: options, menu items, tree nodes and tabs. */
  items?: boolean;
}

/** Scroll to the first invalid field when a form is submitted. */
export interface CyrScrollToInvalidOptions {
  /** Scroll animation. `smooth` turns into `auto` when the user asks for reduced motion. */
  behavior?: ScrollBehavior;
  /** Vertical position of the field in the scrolled area. */
  block?: ScrollLogicalPosition;
  /** Space in pixels left above the field, for example for a fixed header. */
  offset?: number;
  /** Moves focus to the field after scrolling. */
  focus?: boolean;
}

export interface CyrResolvedRippleOptions {
  readonly buttons: boolean;
  readonly items: boolean;
}

export type CyrResolvedScrollToInvalidOptions = Readonly<Required<CyrScrollToInvalidOptions>>;

export const CYR_SCROLL_TO_INVALID_DEFAULTS: CyrResolvedScrollToInvalidOptions = {
  behavior: 'smooth',
  block: 'center',
  offset: 0,
  focus: true,
};

/** Size of the controls (buttons, fields, selects…) that do not set their own `size`. */
export type CyrControlSize = 'sm' | 'md' | 'lg';

export interface CyrConfigOptions {
  /** `true` turns the ripple on for buttons and items; an object chooses each group. Off by default. */
  ripple?: boolean | CyrRippleOptions;
  /** `true` (or an object with options) scrolls to the first invalid field on submit. Off by default. */
  scrollToInvalid?: boolean | CyrScrollToInvalidOptions;
  /**
   * Size of every control that does not set its own `size`: buttons, text and number fields,
   * passwords, selects, date pickers, checkboxes, switches and the like. `md` by default.
   */
  size?: CyrControlSize;
}

function resolveRipple(value: boolean | CyrRippleOptions | undefined): CyrResolvedRippleOptions {
  if (value === undefined || value === false) {
    return { buttons: false, items: false };
  }
  if (value === true) {
    return { buttons: true, items: true };
  }
  return { buttons: value.buttons ?? false, items: value.items ?? false };
}

function resolveScrollToInvalid(
  value: boolean | CyrScrollToInvalidOptions | undefined,
): CyrResolvedScrollToInvalidOptions | null {
  if (value === undefined || value === false) {
    return null;
  }
  if (value === true) {
    return CYR_SCROLL_TO_INVALID_DEFAULTS;
  }
  return { ...CYR_SCROLL_TO_INVALID_DEFAULTS, ...value };
}

/**
 * Global behavior of the components, set with `provideCyrvaneUi`. It can also be changed at
 * runtime: `inject(CyrConfig).configure({ ripple: false })`.
 */
@Injectable({ providedIn: 'root' })
export class CyrConfig {
  private readonly state = signal<{
    ripple: CyrResolvedRippleOptions;
    scrollToInvalid: CyrResolvedScrollToInvalidOptions | null;
    size: CyrControlSize;
  }>({ ripple: resolveRipple(undefined), scrollToInvalid: null, size: 'md' });

  readonly ripple = computed(() => this.state().ripple);
  /** Options of the scroll to the first invalid field, or `null` when it is off. */
  readonly scrollToInvalid = computed(() => this.state().scrollToInvalid);
  /** Size of the controls that do not set their own. */
  readonly size = computed(() => this.state().size);

  /** Applies only the options that are passed; the rest keep their value. */
  configure(options: CyrConfigOptions): void {
    this.state.update((current) => ({
      ripple: 'ripple' in options ? resolveRipple(options.ripple) : current.ripple,
      scrollToInvalid: 'scrollToInvalid' in options ? resolveScrollToInvalid(options.scrollToInvalid) : current.scrollToInvalid,
      size: options.size ?? current.size,
    }));
  }
}
