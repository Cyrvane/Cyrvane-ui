import { type ElementRef, type EmbeddedViewRef, type TemplateRef, type ViewContainerRef } from '@angular/core';
import { type CyrAppendToTarget } from '../utils/models';
import { removeWithLeaveAnimation } from '../utils/overlay-motion';

/** Side of the anchor where the panel opens. */
export type CyrOverlaySide = 'top' | 'bottom' | 'left' | 'right';

/** Alignment of the panel along the side: start and end follow the reading direction. */
export type CyrOverlayAlign = 'start' | 'center' | 'end';

/**
 * For a panel placed inside its component, below `field`: moves it above the field when it does not
 * fit below and there is more room above, as the floating panels do. Call it after placing the panel
 * below; it returns whether the panel opened above.
 */
export function cyrFlipInside(panel: HTMLElement, field: Element, container: Element, gap = 4): boolean {
  const view = panel.ownerDocument.defaultView;
  if (view === null) {
    return false;
  }
  const fieldRect = field.getBoundingClientRect();
  const height = panel.offsetHeight;
  const below = view.innerHeight - fieldRect.bottom;
  const above = fieldRect.top;
  if (height + gap <= below || above <= below) {
    panel.removeAttribute('data-side');
    return false;
  }
  panel.style.top = `${fieldRect.top - container.getBoundingClientRect().top - gap - height}px`;
  panel.style.marginTop = '0px';
  panel.setAttribute('data-side', 'top');
  return true;
}

/**
 * How the panel width follows the anchor: `min` keeps it at least as wide (lists of a select),
 * `equal` makes it as wide, `none` leaves it to its content.
 */
export type CyrOverlayMatchWidth = 'none' | 'min' | 'equal';

export interface CyrOverlayRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface CyrOverlaySize {
  width: number;
  height: number;
}

export interface CyrOverlayPlacementOptions {
  side?: CyrOverlaySide;
  align?: CyrOverlayAlign;
  /** Space between the anchor and the panel, in pixels. Defaults to 4. */
  gap?: number;
  /** Minimum space between the panel and the edges of the viewport. Defaults to 8. */
  margin?: number;
  /** Opens on the opposite side when the panel does not fit and fits there. Defaults to true. */
  flip?: boolean;
  /** Right-to-left: start and end swap. */
  rtl?: boolean;
  /**
   * Aligns to the other edge of the anchor when the panel would overflow the viewport on its
   * alignment and fits on the other edge. Defaults to true.
   */
  flipAlign?: boolean;
  matchWidth?: CyrOverlayMatchWidth;
}

export interface CyrOverlayPlacement {
  /** Viewport coordinates of the panel. */
  top: number;
  left: number;
  /** Side where it ended up, after flipping. */
  side: CyrOverlaySide;
  /** Center of the anchor measured from the panel's start edge on its axis, for an arrow. */
  arrowOffset: number;
  /** Size used for the panel, after matching the anchor width. */
  width: number;
  height: number;
  /**
   * It fit on neither side, so it was pushed inside the viewport and may cover the anchor: an
   * arrow would not point at it.
   */
  shifted: boolean;
}

const OPPOSITE: Record<CyrOverlaySide, CyrOverlaySide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Where a panel goes next to an anchor, in viewport coordinates: on the requested side, or the
 * opposite one when it does not fit there and fits on the other, and pushed inside the viewport
 * on the other axis. A pure function, without the DOM.
 */
export function cyrComputeOverlayPlacement(
  anchor: CyrOverlayRect,
  panel: CyrOverlaySize,
  viewport: CyrOverlaySize,
  options: CyrOverlayPlacementOptions = {},
): CyrOverlayPlacement {
  const gap = options.gap ?? 4;
  const margin = options.margin ?? 8;
  const matchWidth = options.matchWidth ?? 'none';
  const width =
    matchWidth === 'equal' ? anchor.width : matchWidth === 'min' ? Math.max(anchor.width, panel.width) : panel.width;
  const height = panel.height;

  const offset = (side: CyrOverlaySide): number => {
    switch (side) {
      case 'top':
        return anchor.top - gap - height;
      case 'bottom':
        return anchor.bottom + gap;
      case 'left':
        return anchor.left - gap - width;
      default:
        return anchor.right + gap;
    }
  };
  const fits = (side: CyrOverlaySide): boolean => {
    const start = offset(side);
    const vertical = side === 'top' || side === 'bottom';
    return start >= margin && start + (vertical ? height : width) <= (vertical ? viewport.height : viewport.width) - margin;
  };

  let side = options.side ?? 'bottom';
  let shifted = false;
  if ((options.flip ?? true) && !fits(side)) {
    if (fits(OPPOSITE[side])) {
      side = OPPOSITE[side];
    } else {
      // Fits on neither side: the one with more room, and pushed inside the viewport below.
      const room = (candidate: CyrOverlaySide): number =>
        candidate === 'top'
          ? anchor.top
          : candidate === 'bottom'
            ? viewport.height - anchor.bottom
            : candidate === 'left'
              ? anchor.left
              : viewport.width - anchor.right;
      if (room(OPPOSITE[side]) > room(side)) {
        side = OPPOSITE[side];
      }
      shifted = true;
    }
  }

  const vertical = side === 'top' || side === 'bottom';
  // Cross axis: the start edge, the center or the end edge of the anchor.
  const crossStart = vertical ? anchor.left : anchor.top;
  const crossSize = vertical ? anchor.width : anchor.height;
  const ownSize = vertical ? width : height;
  let align = options.align ?? 'start';
  if (vertical && options.rtl && align !== 'center') {
    align = align === 'start' ? 'end' : 'start';
  }
  const crossLimit = vertical ? viewport.width : viewport.height;
  const crossAt = (edge: CyrOverlayAlign): number =>
    edge === 'center' ? crossStart + crossSize / 2 - ownSize / 2 : edge === 'end' ? crossStart + crossSize - ownSize : crossStart;
  const crossFits = (value: number): boolean => value >= margin && value + ownSize <= crossLimit - margin;
  let cross = crossAt(align);
  if ((options.flipAlign ?? true) && align !== 'center' && !crossFits(cross)) {
    const other = crossAt(align === 'start' ? 'end' : 'start');
    if (crossFits(other)) {
      cross = other;
    }
  }
  cross = clamp(cross, margin, crossLimit - ownSize - margin);

  let main = offset(side);
  if (shifted) {
    main = clamp(main, margin, (vertical ? viewport.height - height : viewport.width - width) - margin);
  }
  const arrowOffset = clamp(crossStart + crossSize / 2 - cross, 0, ownSize);
  return vertical
    ? { top: main, left: cross, side, arrowOffset, width, height, shifted }
    : { top: cross, left: main, side, arrowOffset, width, height, shifted };
}

/** Element that holds a panel: `body` (default), `self` or an element. */
export function cyrResolveOverlayContainer(
  target: CyrAppendToTarget,
  self: HTMLElement,
  document: Document,
  fallback: 'body' | 'self' = 'body',
): HTMLElement {
  if (target === 'self') {
    return self;
  }
  if (target instanceof HTMLElement) {
    return target;
  }
  if (target !== null && typeof target === 'object' && 'nativeElement' in target) {
    const element = (target as ElementRef<unknown>).nativeElement;
    if (element instanceof HTMLElement) {
      return element;
    }
  }
  if (target === 'body') {
    return document.body;
  }
  return fallback === 'self' ? self : document.body;
}

function viewportSize(document: Document): CyrOverlaySize {
  const root = document.documentElement;
  const view = document.defaultView;
  // clientWidth leaves out the scroll bar, so the panel does not end up under it.
  return {
    width: root.clientWidth || view?.innerWidth || 0,
    height: root.clientHeight || view?.innerHeight || 0,
  };
}

/**
 * Whether nothing of `anchor` can be seen: it scrolled out of the viewport or out of a scrolling
 * container, or something else is painted over it, such as a sticky header. Samples its center
 * and four points near its corners. Elements in `ignore` (the panel itself) never count as
 * covering it. An anchor without a size is never reported hidden.
 */
export function cyrAnchorHidden(anchor: Element, ignore: readonly (Element | null | undefined)[] = []): boolean {
  const rect = anchor.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return false;
  }
  const document = anchor.ownerDocument;
  const { width, height } = viewportSize(document);
  const insetX = Math.min(2, rect.width / 2);
  const insetY = Math.min(2, rect.height / 2);
  const points: readonly (readonly [number, number])[] = [
    [rect.left + rect.width / 2, rect.top + rect.height / 2],
    [rect.left + insetX, rect.top + insetY],
    [rect.right - insetX, rect.top + insetY],
    [rect.left + insetX, rect.bottom - insetY],
    [rect.right - insetX, rect.bottom - insetY],
  ];
  for (const [x, y] of points) {
    if (x < 0 || y < 0 || x > width || y > height) {
      continue;
    }
    const hit = document.elementFromPoint(x, y);
    if (hit === null) {
      continue;
    }
    if (anchor.contains(hit) || hit.contains(anchor) || ignore.some((element) => element?.contains(hit))) {
      return false;
    }
  }
  return true;
}

/**
 * Hides a panel while its anchor cannot be seen and shows it again when it can, so it does not
 * float over a header or another part of the page, detached from the anchor that opened it. Only
 * touches the visibility it set itself.
 */
export function cyrHideWithAnchor(panel: HTMLElement, anchor: Element): void {
  const hidden = cyrAnchorHidden(anchor, [panel]);
  if (hidden && !panel.hasAttribute('data-anchor-hidden')) {
    panel.setAttribute('data-anchor-hidden', '');
    panel.style.visibility = 'hidden';
  } else if (!hidden && panel.hasAttribute('data-anchor-hidden')) {
    panel.removeAttribute('data-anchor-hidden');
    panel.style.visibility = '';
  }
}

/**
 * Places a panel next to an anchor and returns where it went. With a container other than the
 * body the panel is absolutely positioned inside it, so its coordinates become relative to the
 * container and its scroll. The size is measured without transforms, so an enter animation that
 * scales the panel does not change it.
 */
export function cyrPlaceOverlay(
  panel: HTMLElement,
  anchor: HTMLElement | CyrOverlayRect,
  options: CyrOverlayPlacementOptions & { container?: HTMLElement } = {},
): CyrOverlayPlacement {
  const document = panel.ownerDocument;
  if (anchor instanceof HTMLElement) {
    cyrLinkOverlay(panel, anchor);
  }
  const anchorRect = anchor instanceof HTMLElement ? anchor.getBoundingClientRect() : anchor;
  const placement = cyrComputeOverlayPlacement(
    anchorRect,
    { width: panel.offsetWidth, height: panel.offsetHeight },
    viewportSize(document),
    options,
  );
  let { top, left } = placement;
  const container = options.container;
  if (container !== undefined && container !== document.body && container !== document.documentElement) {
    const box = container.getBoundingClientRect();
    top = top - box.top + container.scrollTop;
    left = left - box.left + container.scrollLeft;
  }
  // Whole device pixels: with a fractional position the content snaps again when the enter
  // animation ends, and it visibly shifts.
  const ratio = document.defaultView?.devicePixelRatio || 1;
  panel.style.top = `${Math.round(top * ratio) / ratio}px`;
  panel.style.left = `${Math.round(left * ratio) / ratio}px`;
  if (options.matchWidth === 'min') {
    panel.style.minWidth = `${anchorRect.width}px`;
  } else if (options.matchWidth === 'equal') {
    panel.style.width = `${anchorRect.width}px`;
  }
  if (anchor instanceof HTMLElement) {
    cyrHideWithAnchor(panel, anchor);
  }
  return placement;
}

/** Anchor that opened each floating panel: a panel in the body still belongs to where it was opened. */
const overlayAnchors = new WeakMap<Element, Element>();

/**
 * Remembers which element opened a panel, so a press on the panel counts as inside the panel that
 * holds that element. `cyrPlaceOverlay` and `CyrOverlayRef` do it by themselves; call it for a
 * panel placed in another way.
 */
export function cyrLinkOverlay(panel: Element, anchor: Element): void {
  overlayAnchors.set(panel, anchor);
}

/**
 * Whether a node is inside some of the elements, or inside a panel opened from inside them (a menu
 * of a popover, a select of that menu), wherever that panel is in the document.
 */
export function cyrOverlayContains(elements: readonly (Element | null | undefined)[], target: Node): boolean {
  const visited = new Set<Node>();
  let node: Node | undefined = target;
  while (node !== undefined && !visited.has(node)) {
    visited.add(node);
    const current: Node = node;
    if (elements.some((element) => element?.contains(current))) {
      return true;
    }
    node = undefined;
    let element = current instanceof Element ? current : current.parentElement;
    for (; element !== null; element = element.parentElement) {
      const anchor = overlayAnchors.get(element);
      if (anchor !== undefined) {
        node = anchor;
        break;
      }
    }
  }
  return false;
}

/** Whether the focus is in a panel that is going away, or was: the page loses it when its element is removed. */
export function cyrHoldsFocus(panel: Element | null | undefined, document: Document): boolean {
  const active = document.activeElement;
  return active === null || active === document.body || panel?.contains(active) === true;
}

/**
 * Gives the focus back to the element that opened a panel. When it cannot take it (it was in a dialog
 * or a panel that closed meanwhile), it goes to the element that opened that one, and so on.
 */
export function cyrReturnFocus(target: Element | null | undefined): void {
  const visited = new Set<Element>();
  let next = target ?? undefined;
  while (next !== undefined && !visited.has(next)) {
    if (!(next instanceof HTMLElement)) {
      return;
    }
    visited.add(next);
    const document = next.ownerDocument;
    const before = document.activeElement;
    next.focus();
    if (document.activeElement === next || document.activeElement !== before) {
      return;
    }
    let anchor: Element | undefined;
    for (let element: Element | null = next; element !== null && anchor === undefined; element = element.parentElement) {
      anchor = overlayAnchors.get(element);
    }
    next = anchor;
  }
}

let overlayLayer = 1050;

/**
 * Next `z-index` for a floating panel. One sequence for the whole library: the panel opened last
 * goes over the ones opened before, whatever component they are.
 */
export function cyrNextLayer(): number {
  overlayLayer += 1;
  return overlayLayer;
}

/** The open modal dialog an element is in, if any. */
export function cyrModalOf(element: Element): HTMLDialogElement | null {
  const dialog = element.closest('dialog');
  if (dialog === null || !dialog.open) {
    return null;
  }
  try {
    return dialog.matches(':modal') ? dialog : null;
  } catch {
    return null;
  }
}

/**
 * Inside a modal dialog a panel that hangs from its field stretches the dialog's content (which
 * scrolls, so a scrollbar shows up) and cannot go to the body either (the rest of the page is inert
 * while a modal is open). There it floats instead: fixed to the viewport, next to its field, still
 * inside the dialog. Returns where it went, or `null` when the field is not in a modal dialog.
 */
export function cyrFloatInModal(
  panel: HTMLElement,
  anchor: HTMLElement,
  options: CyrOverlayPlacementOptions = {},
): CyrOverlayPlacement | null {
  if (cyrModalOf(anchor) === null) {
    return null;
  }
  panel.style.position = 'fixed';
  panel.style.right = 'auto';
  panel.style.bottom = 'auto';
  panel.style.marginTop = '0px';
  if (panel.style.zIndex === '') {
    panel.style.zIndex = '1';
  }
  const placement = cyrPlaceOverlay(panel, anchor, options);
  // A transformed ancestor (a dialog moved by dragging) holds fixed boxes: from its corner.
  const origin = cyrFixedOrigin(panel);
  if (origin.x !== 0 || origin.y !== 0) {
    panel.style.top = `${placement.top - origin.y}px`;
    panel.style.left = `${placement.left - origin.x}px`;
  }
  return placement;
}

/** Whether a CSS property of a computed style has an effect; some engines leave out the newer ones. */
function isSet(value: string | undefined): boolean {
  return value !== undefined && value !== '' && value !== 'none';
}

/** Where a fixed box's coordinates start: the viewport, or an ancestor that holds fixed boxes. */
export function cyrFixedOrigin(panel: HTMLElement): { x: number; y: number } {
  const view = panel.ownerDocument.defaultView;
  if (view === null) {
    return { x: 0, y: 0 };
  }
  for (let element = panel.parentElement; element !== null; element = element.parentElement) {
    const style = view.getComputedStyle(element);
    if (
      isSet(style.transform) ||
      isSet(style.translate) ||
      isSet(style.scale) ||
      isSet(style.rotate) ||
      isSet(style.perspective) ||
      isSet(style.filter) ||
      isSet(style.backdropFilter) ||
      /paint|layout|strict|content/.test(style.contain) ||
      /transform|translate|scale|rotate|perspective|filter/.test(style.willChange)
    ) {
      const box = element.getBoundingClientRect();
      return { x: box.left + element.clientLeft, y: box.top + element.clientTop };
    }
  }
  return { x: 0, y: 0 };
}

export interface CyrOverlayListeners {
  /**
   * Elements that count as inside: a press on them, or on a panel opened from inside them, does not
   * close the panel.
   */
  inside: () => readonly (Element | null | undefined)[];
  /** A press outside every inside element. */
  outside?: (event: PointerEvent) => void;
  /**
   * Any scroll (of the page or of a container), a resize of the window, or a move of what holds the
   * inside elements (a dialog that is still opening).
   */
  viewportChange?: () => void;
}

/** Whether something that holds an element is moving: a dialog, a drawer or a panel that opens or closes. */
function holderMoves(elements: readonly (Element | null | undefined)[]): boolean {
  const visited = new Set<Element>();
  for (const element of elements) {
    for (let holder = element?.parentElement ?? null; holder !== null && !visited.has(holder); holder = holder.parentElement) {
      visited.add(holder);
      // An animation without end (a skeleton, a spinner) is not a move that finishes.
      const moves = holder
        .getAnimations?.()
        .some((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity);
      if (moves === true) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Follows the elements while what holds them moves, and calls back on each frame until it stops. A
 * dialog holds the fixed boxes inside it only while it animates, so a panel placed meanwhile counts
 * from the dialog, and from the viewport as soon as it ends. Returns the function that stops.
 */
export function cyrFollowMotion(
  document: Document,
  elements: () => readonly (Element | null | undefined)[],
  moved: () => void,
): () => void {
  const view = document.defaultView;
  if (view === null || typeof view.requestAnimationFrame !== 'function') {
    return () => undefined;
  }
  let moving = false;
  // What opens together with the panel starts to move some frames later.
  let still = 0;
  let frame = 0;
  const step = (): void => {
    const now = holderMoves(elements());
    if (now || moving) {
      moved();
    }
    moving = now;
    still = now ? 0 : still + 1;
    frame = still < 3 ? view.requestAnimationFrame(step) : 0;
  };
  frame = view.requestAnimationFrame(step);
  return () => view.cancelAnimationFrame(frame);
}

/**
 * Listens to the presses outside a panel and to the scrolls and resizes that move its anchor.
 * Returns the function that stops listening. Does nothing on the server.
 */
export function cyrListenOverlay(document: Document, listeners: CyrOverlayListeners): () => void {
  const view = document.defaultView;
  if (view === null) {
    return () => undefined;
  }
  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (cyrOverlayContains(listeners.inside(), target)) {
      return;
    }
    listeners.outside?.(event);
  };
  const onViewportChange = (): void => listeners.viewportChange?.();
  document.addEventListener('pointerdown', onPointerDown, true);
  view.addEventListener('scroll', onViewportChange, true);
  view.addEventListener('resize', onViewportChange);
  const stopFollowing =
    listeners.viewportChange === undefined ? undefined : cyrFollowMotion(document, listeners.inside, onViewportChange);
  let active = true;
  return () => {
    if (!active) {
      return;
    }
    active = false;
    stopFollowing?.();
    document.removeEventListener('pointerdown', onPointerDown, true);
    view.removeEventListener('scroll', onViewportChange, true);
    view.removeEventListener('resize', onViewportChange);
  };
}

/** A template rendered inside another element, such as the body. */
export interface CyrPortal<C = unknown> {
  readonly view: EmbeddedViewRef<C>;
  /** First element of the template: the panel. */
  readonly element: HTMLElement | undefined;
  /** Removes the nodes and destroys the view, after the leave animation unless `animate` is false. */
  detach(animate?: boolean): void;
}

/**
 * Renders a template and moves its nodes into a container, keeping it attached to the view of
 * the component, so its bindings and its injector keep working.
 */
export function cyrAttachPortal<C>(
  viewContainer: ViewContainerRef,
  template: TemplateRef<C>,
  container: HTMLElement,
  context?: C,
): CyrPortal<C> {
  const view = viewContainer.createEmbeddedView(template, context);
  view.detectChanges();
  let element: HTMLElement | undefined;
  for (const node of view.rootNodes) {
    container.appendChild(node);
    if (element === undefined && node instanceof HTMLElement) {
      element = node;
    }
  }
  let detached = false;
  return {
    view,
    element,
    detach(animate = true): void {
      if (detached) {
        return;
      }
      detached = true;
      const nodes: ChildNode[] = [...view.rootNodes];
      // After the animation the page can be gone, with its globals: only the nodes are used here.
      const remove = (): void => {
        for (const node of nodes) {
          node.parentNode?.removeChild(node);
        }
        view.destroy();
      };
      if (animate) {
        removeWithLeaveAnimation(element, remove);
      } else {
        remove();
      }
    },
  };
}

export interface CyrOverlayConfig<C = unknown> {
  viewContainer: ViewContainerRef;
  /** Template of the panel; its first element is the panel. */
  template: () => TemplateRef<C> | undefined;
  context?: () => C;
  /** Element the panel opens next to. */
  anchor: () => HTMLElement | undefined;
  /** Element that holds the panel. Defaults to the body. */
  container?: () => HTMLElement;
  placement?: () => CyrOverlayPlacementOptions;
  /**
   * Places the panel itself, for layouts the generic placement does not cover, such as a panel
   * inside the component. Return true when it placed it.
   */
  place?: (panel: HTMLElement, anchor: HTMLElement, container: HTMLElement) => boolean;
  /** Extra elements that count as inside the panel, such as the trigger. */
  inside?: () => readonly (Element | null | undefined)[];
  /** A press outside the panel, the anchor and the inside elements. */
  outside?: (event: PointerEvent) => void;
  /** After each placement. */
  placed?: (placement: CyrOverlayPlacement | undefined) => void;
}

/**
 * A floating panel: renders a template into a container (the body by default), places it next to
 * an anchor, follows it on scroll and resize and reports presses outside. Used by the selects,
 * pickers, popovers and menus of the library; `attach` and `detach` do nothing on the server.
 */
export class CyrOverlayRef<C = unknown> {
  private portal: CyrPortal<C> | undefined;
  private stop: (() => void) | undefined;
  private resizing: ResizeObserver | undefined;

  constructor(private readonly config: CyrOverlayConfig<C>) {}

  /** The panel, while it is attached. */
  get element(): HTMLElement | undefined {
    return this.portal?.element;
  }

  get attached(): boolean {
    return this.portal !== undefined;
  }

  /** View of the panel, while it is attached. */
  get view(): EmbeddedViewRef<C> | undefined {
    return this.portal?.view;
  }

  /** Renders and places the panel; if it is attached already, only places it again. */
  attach(): HTMLElement | undefined {
    if (this.portal !== undefined) {
      this.update();
      return this.portal.element;
    }
    const document = this.document();
    const template = this.config.template();
    if (document === undefined || document.defaultView === null || template === undefined) {
      return undefined;
    }
    this.portal = cyrAttachPortal(this.config.viewContainer, template, this.container(document), this.config.context?.());
    this.update();
    // Its content can grow after it opens (it renders later, or changes): placed again with its size.
    const Observer = document.defaultView?.ResizeObserver;
    const panel = this.portal.element;
    if (Observer !== undefined && panel !== undefined) {
      this.resizing = new Observer(() => this.update());
      this.resizing.observe(panel);
    }
    this.stop = cyrListenOverlay(document, {
      inside: () => [this.portal?.element, this.config.anchor(), ...(this.config.inside?.() ?? [])],
      outside: (event) => this.config.outside?.(event),
      viewportChange: () => this.update(),
    });
    return this.portal.element;
  }

  /** Places the panel again, after its content or its anchor changed. */
  update(): void {
    const panel = this.portal?.element;
    const anchor = this.config.anchor();
    const document = this.document();
    if (panel === undefined || anchor === undefined || document === undefined) {
      return;
    }
    cyrLinkOverlay(panel, anchor);
    const container = this.container(document);
    // Meant for the body but held by the modal dialog of its anchor: what places it by itself (a
    // panel at a point) works as in the body, on the viewport.
    if (container !== document.body && (this.config.container?.() ?? document.body) === document.body) {
      if (this.config.place?.(panel, anchor, document.body) === true) {
        const origin = cyrFixedOrigin(panel);
        if (origin.x !== 0 || origin.y !== 0) {
          panel.style.top = `${Number.parseFloat(panel.style.top) - origin.y}px`;
          panel.style.left = `${Number.parseFloat(panel.style.left) - origin.x}px`;
        }
        cyrHideWithAnchor(panel, anchor);
        this.config.placed?.(undefined);
        return;
      }
    }
    // Hanging from its field inside a modal dialog it would stretch the dialog: it floats.
    if (container !== document.body) {
      const floating = cyrFloatInModal(panel, anchor, this.config.placement?.());
      if (floating !== null) {
        this.config.placed?.(floating);
        return;
      }
    }
    if (this.config.place?.(panel, anchor, container) === true) {
      cyrHideWithAnchor(panel, anchor);
      this.config.placed?.(undefined);
      return;
    }
    const placement = cyrPlaceOverlay(panel, anchor, { ...this.config.placement?.(), container });
    this.config.placed?.(placement);
  }

  /** Removes the panel, after its leave animation unless `animate` is false. */
  detach(animate = true): void {
    this.stop?.();
    this.stop = undefined;
    this.resizing?.disconnect();
    this.resizing = undefined;
    const portal = this.portal;
    this.portal = undefined;
    portal?.detach(animate);
  }

  private document(): Document | undefined {
    const node = this.config.viewContainer.element.nativeElement as Node | undefined;
    return node?.ownerDocument ?? undefined;
  }

  private container(document: Document): HTMLElement {
    const container = this.config.container?.() ?? document.body;
    if (container !== document.body) {
      return container;
    }
    // While a modal dialog is open the rest of the page is inert and drawn under it: the panel of
    // an element inside the dialog goes into the dialog, where it can be seen and used.
    const anchor = this.config.anchor();
    return (anchor === undefined ? null : cyrModalOf(anchor)) ?? container;
  }
}
