import { cyrComputeOverlayPlacement, cyrFixedOrigin, cyrFollowMotion, cyrHideWithAnchor, cyrLinkOverlay, cyrModalOf, cyrNextLayer } from '../overlay/overlay';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  Directive,
  ElementRef,
  EmbeddedViewRef,
  OnDestroy,
  PLATFORM_ID,
  SecurityContext,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { cn } from '../utils/cn';
import { type CyrAppendToTarget } from '../utils/models';

export type CyrTooltipPosition = 'top' | 'right' | 'bottom' | 'left';
export type TooltipPosition = CyrTooltipPosition;
export type CyrTooltipEvent = 'hover' | 'focus' | 'both';
export type CyrTooltipContent = string | TemplateRef<void>;

export interface CyrTooltipOptions {
  tooltipLabel?: CyrTooltipContent;
  tooltipPosition?: CyrTooltipPosition;
  tooltipEvent?: CyrTooltipEvent;
  tooltipShowDelay?: number;
  tooltipHideDelay?: number;
  tooltipLife?: number;
  tooltipPositionTop?: number;
  tooltipPositionLeft?: number;
  tooltipAutoHide?: boolean;
  tooltipFitContent?: boolean;
  tooltipHideOnEscape?: boolean;
  tooltipShowOnEllipsis?: boolean;
  tooltipEscape?: boolean;
  tooltipZIndex?: string | number;
  tooltipDisabled?: boolean;
  tooltipClass?: string;
  tooltipAppendTo?: CyrAppendToTarget;
  tooltipUnstyled?: boolean;
}

export type TooltipOptions = CyrTooltipOptions;

const baseBubbleClass =
  'cyr-tooltip relative rounded-md bg-foreground px-ui-3 py-1.5 text-center font-theme text-ui-xs font-ui tracking-ui text-background';

const framePaddingClass: Record<CyrTooltipPosition, string> = {
  top: 'pb-2',
  right: 'pl-2',
  bottom: 'pt-2',
  left: 'pr-2',
};

const arrowClass: Record<CyrTooltipPosition, string> = {
  top: 'pointer-events-none absolute top-full left-1/2 size-2.5 -translate-x-1/2 -translate-y-[calc(50%+2px)] rotate-45 rounded-[2px] bg-foreground',
  right:
    'pointer-events-none absolute right-full top-1/2 size-2.5 translate-x-[calc(50%+2px)] -translate-y-1/2 rotate-45 rounded-[2px] bg-foreground',
  bottom:
    'pointer-events-none absolute bottom-full left-1/2 size-2.5 -translate-x-1/2 translate-y-[calc(50%+2px)] rotate-45 rounded-[2px] bg-foreground',
  left: 'pointer-events-none absolute left-full top-1/2 size-2.5 -translate-x-[calc(50%+2px)] -translate-y-1/2 rotate-45 rounded-[2px] bg-foreground',
};

function optionalNumber(value: unknown): number | undefined {
  return value === undefined || value === null || value === '' ? undefined : numberAttribute(value);
}

function optionalBoolean(value: unknown): boolean | undefined {
  return value === undefined || value === null ? undefined : booleanAttribute(value);
}

let tooltipSequence = 0;

@Directive({
  selector: '[cyrTooltip]',
  exportAs: 'cyrTooltip',
  host: {
    '(mouseenter)': 'onPointerEnter()',
    '(mouseleave)': 'onPointerLeave()',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class CyrTooltipDirective implements OnDestroy {
  readonly cyrTooltip = input<CyrTooltipContent | undefined>(undefined);
  readonly tooltipPosition = input<CyrTooltipPosition | undefined>(undefined);
  readonly tooltipEvent = input<CyrTooltipEvent | undefined>(undefined);
  readonly tooltipShowDelay = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly tooltipHideDelay = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly tooltipLife = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly tooltipPositionTop = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly tooltipPositionLeft = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly tooltipAutoHide = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipFitContent = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipHideOnEscape = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipShowOnEllipsis = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipEscape = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipZIndex = input<string | number | undefined>(undefined);
  readonly tooltipDisabled = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly tooltipOptions = input<CyrTooltipOptions | null | undefined>(undefined);
  readonly tooltipAppendTo = input<CyrAppendToTarget>(undefined);
  readonly tooltipClass = input<string | undefined>(undefined);
  readonly tooltipUnstyled = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly tooltipId = `cyr-tooltip-${++tooltipSequence}`;

  private readonly onTooltipEnter = (): void => {
    if (this.resolvedAutoHide()) {
      return;
    }
    this.clearHide();
  };

  private readonly onTooltipLeave = (): void => {
    if (this.resolvedAutoHide()) {
      return;
    }
    this.scheduleHide();
  };

  private readonly onViewport = (): void => {
    this.place();
  };

  private popup: HTMLElement | undefined;
  private bubble: HTMLElement | undefined;
  private label: HTMLElement | undefined;
  private arrow: HTMLElement | undefined;
  private templateView: EmbeddedViewRef<void> | undefined;
  private template: TemplateRef<void> | undefined;
  private described: HTMLElement | undefined;
  private addedDescription = false;
  private showTimer: ReturnType<typeof setTimeout> | undefined;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private lifeTimer: ReturnType<typeof setTimeout> | undefined;
  private pointerInside = false;
  private listening = false;
  private stopFollowing: (() => void) | undefined;
  private currentAutoZIndex = 1100;

  constructor() {
    effect(() => {
      const disabled = this.resolvedDisabled();
      const resolved = this.resolvedContent();
      const position = this.resolvedPosition();
      const shouldEscape = this.resolvedEscape();
      const fits = this.resolvedFitContent();
      const unstyled = this.resolvedUnstyled();
      const customClass = this.resolvedClass();
      void shouldEscape;
      void fits;
      void unstyled;
      void customClass;
      if (disabled || !this.hasContent(resolved)) {
        this.hide();
        return;
      }
      if (this.popup === undefined || this.popup.parentElement === null) {
        return;
      }
      this.render(position, resolved);
      this.place();
    });
  }

  ngOnDestroy(): void {
    this.clearShow();
    this.clearHide();
    this.clearLife();
    this.unbindViewport();
    this.unlinkDescription();
    this.clearTemplate();
    const popup = this.popup;
    if (popup === undefined) {
      return;
    }
    popup.removeEventListener('mouseenter', this.onTooltipEnter);
    popup.removeEventListener('mouseleave', this.onTooltipLeave);
    popup.remove();
    this.popup = undefined;
  }

  onPointerEnter(): void {
    this.pointerInside = true;
    if (!this.allows('hover')) {
      return;
    }
    this.clearHide();
    this.scheduleShow();
  }

  onPointerLeave(): void {
    this.pointerInside = false;
    if (!this.allows('hover')) {
      return;
    }
    // Only keyboard focus keeps it open: a click also focuses a link or button, and the tooltip
    // would stay on screen after the pointer left (and after the click navigated away).
    if (this.resolvedAutoHide() && this.keyboardFocusInside() && this.allows('focus')) {
      return;
    }
    this.scheduleHide();
  }

  onFocusIn(event: FocusEvent): void {
    if (this.isTextEntry(event.target) && this.resolvedEvent() !== 'focus') {
      this.clearShow();
      this.hide();
      return;
    }
    if (!this.allows('focus')) {
      return;
    }
    this.clearHide();
    this.clearShow();
    this.show();
  }

  onFocusOut(event: FocusEvent): void {
    if (!this.resolvedAutoHide()) {
      return;
    }
    if (!this.resolvedEventAllowsFocus()) {
      return;
    }
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) {
      return;
    }
    if (this.pointerInside && this.allows('hover')) {
      return;
    }
    this.clearShow();
    this.scheduleHide();
  }

  onEscape(event: Event): void {
    if (!this.resolvedHideOnEscape()) {
      return;
    }
    if (this.popup === undefined || this.popup.parentElement === null) {
      return;
    }
    if (!this.focusInside()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  }

  private isTextEntry(target: EventTarget | null): boolean {
    if (target instanceof HTMLInputElement) {
      return true;
    }
    if (target instanceof HTMLTextAreaElement) {
      return true;
    }
    if (target instanceof HTMLSelectElement) {
      return true;
    }
    if (target instanceof HTMLElement) {
      return target.isContentEditable;
    }
    return false;
  }

  private resolvedEventAllowsFocus(): boolean {
    const ev = this.resolvedEvent();
    return ev === 'both' || ev === 'focus';
  }

  private allows(source: 'hover' | 'focus'): boolean {
    if (this.resolvedDisabled()) {
      return false;
    }
    const contentValue = this.resolvedContent();
    if (!this.hasContent(contentValue)) {
      return false;
    }
    if (this.resolvedShowOnEllipsis() && !this.isOverflowing()) {
      return false;
    }
    const ev = this.resolvedEvent();
    if (ev === 'both') {
      return true;
    }
    return ev === source;
  }

  private isOverflowing(): boolean {
    const el = this.host.nativeElement;
    if (el.scrollWidth > el.clientWidth) {
      return true;
    }
    const child = el.firstElementChild;
    if (child instanceof HTMLElement && child.scrollWidth > child.clientWidth) {
      return true;
    }
    return false;
  }

  private scheduleShow(): void {
    this.clearShow();
    const delay = this.resolvedShowDelay();
    if (delay <= 0) {
      this.show();
      return;
    }
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined;
      this.show();
    }, delay);
  }

  private scheduleHide(): void {
    this.clearShow();
    this.clearHide();
    const delay = this.resolvedHideDelay();
    if (delay <= 0) {
      this.hide();
      return;
    }
    this.hideTimer = setTimeout(() => {
      this.hideTimer = undefined;
      this.hide();
    }, delay);
  }

  private scheduleLife(): void {
    this.clearLife();
    const duration = this.resolvedLife();
    if (duration === undefined || duration <= 0) {
      return;
    }
    this.lifeTimer = setTimeout(() => {
      this.lifeTimer = undefined;
      this.hide();
    }, duration);
  }

  private clearShow(): void {
    if (this.showTimer === undefined) {
      return;
    }
    clearTimeout(this.showTimer);
    this.showTimer = undefined;
  }

  private clearHide(): void {
    if (this.hideTimer === undefined) {
      return;
    }
    clearTimeout(this.hideTimer);
    this.hideTimer = undefined;
  }

  private clearLife(): void {
    if (this.lifeTimer === undefined) {
      return;
    }
    clearTimeout(this.lifeTimer);
    this.lifeTimer = undefined;
  }

  private show(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const contentValue = this.resolvedContent();
    if (!this.hasContent(contentValue)) {
      return;
    }
    let popup = this.popup;
    if (popup === undefined) {
      popup = this.mount();
    }
    this.currentAutoZIndex = cyrNextLayer();
    this.render(this.resolvedPosition(), contentValue);
    popup.style.visibility = 'hidden';
    const container = this.resolveContainer();
    if (popup.parentElement !== container) {
      container.appendChild(popup);
      // One that stays open can hold a link: a press on it does not close the panel of its element.
      cyrLinkOverlay(popup, this.host.nativeElement);
      this.bindViewport();
    }
    this.place();
    popup.style.visibility = '';
    this.linkDescription();
    this.scheduleLife();
  }

  private hide(): void {
    this.clearShow();
    this.clearHide();
    this.clearLife();
    this.unbindViewport();
    this.unlinkDescription();
    const popup = this.popup;
    if (popup === undefined) {
      return;
    }
    popup.remove();
  }

  private mount(): HTMLElement {
    const popup = this.document.createElement('div');
    const bubble = this.document.createElement('div');
    const label = this.document.createElement('span');
    const arrow = this.document.createElement('span');
    popup.id = this.tooltipId;
    popup.setAttribute('role', 'tooltip');
    arrow.setAttribute('aria-hidden', 'true');
    bubble.append(label, arrow);
    popup.append(bubble);
    popup.addEventListener('mouseenter', this.onTooltipEnter);
    popup.addEventListener('mouseleave', this.onTooltipLeave);
    this.popup = popup;
    this.bubble = bubble;
    this.label = label;
    this.arrow = arrow;
    return popup;
  }

  private render(position: CyrTooltipPosition, contentValue: CyrTooltipContent | undefined): void {
    const popup = this.popup;
    const bubble = this.bubble;
    const label = this.label;
    const arrow = this.arrow;
    if (
      popup === undefined ||
      bubble === undefined ||
      label === undefined ||
      arrow === undefined ||
      contentValue === undefined
    ) {
      return;
    }
    const isFixed = this.usesBodyContainer();
    let positioningClass = 'absolute';
    if (isFixed) {
      positioningClass = 'fixed';
    }
    let widthClass = 'w-full max-w-xs';
    if (this.resolvedFitContent()) {
      widthClass = 'w-max';
    }
    const unstyled = this.resolvedUnstyled();
    if (unstyled) {
      popup.className = cn(positioningClass, this.resolvedClass());
      bubble.className = '';
      arrow.className = 'hidden';
      label.className = '';
    } else {
      popup.className = cn(
        'cyr-tooltip-in',
        positioningClass,
        widthClass,
        framePaddingClass[position],
        this.resolvedClass(),
      );
      bubble.className = cn(baseBubbleClass, widthClass);
      arrow.className = arrowClass[position];
      if (this.resolvedFitContent()) {
        label.className = 'whitespace-nowrap';
      } else {
        label.className = 'whitespace-normal break-words';
      }
    }
    popup.style.zIndex = this.computeZIndexValue();

    if (typeof contentValue === 'string') {
      this.clearTemplate();
      label.hidden = false;
      if (this.resolvedEscape()) {
        label.textContent = contentValue;
      } else {
        // HTML content goes through Angular's sanitizer: markup stays, scripts and handlers do not.
        label.innerHTML = this.sanitizer.sanitize(SecurityContext.HTML, contentValue) ?? '';
      }
      return;
    }
    label.hidden = true;
    label.textContent = '';
    this.showTemplate(contentValue);
  }

  private computeZIndexValue(): string {
    const raw = this.resolvedZIndex();
    if (raw === undefined || raw === 'auto') {
      return `${this.currentAutoZIndex}`;
    }
    return `${raw}`;
  }

  private resolveContainer(): HTMLElement {
    const target = this.resolvedAppendTo();
    if (target === 'self') {
      return this.host.nativeElement;
    }
    if (target instanceof HTMLElement) {
      return target;
    }
    if (target !== null && target !== undefined && typeof target === 'object' && 'nativeElement' in target) {
      return target.nativeElement;
    }
    // While a modal dialog is open the rest of the page is drawn under it: the tooltip of an
    // element inside the dialog goes into the dialog, or it would not be seen.
    return cyrModalOf(this.host.nativeElement) ?? this.document.body;
  }

  /** Whether the tooltip is fixed to the viewport: in the body, or in the modal dialog of its element. */
  private usesBodyContainer(): boolean {
    const container = this.resolveContainer();
    return container === this.document.body || container === cyrModalOf(this.host.nativeElement);
  }

  private place(): void {
    const popup = this.popup;
    if (popup === undefined || popup.parentElement === null) {
      return;
    }
    const hostRect = this.host.nativeElement.getBoundingClientRect();
    const position = this.resolvedPosition();
    const viewport = this.document.documentElement;
    const compute = () => {
      const tipRect = popup.getBoundingClientRect();
      return cyrComputeOverlayPlacement(
        hostRect,
        { width: tipRect.width, height: tipRect.height },
        { width: viewport.clientWidth, height: viewport.clientHeight },
        // Inside the viewport with a margin: turned to the other side when it does not fit, and
        // moved along the edge (the arrow keeps pointing at the element).
        { side: position, align: 'center', gap: 0, margin: 8, flip: true },
      );
    };
    this.setSide(position);
    let basePoint = compute();
    if (basePoint.side !== position) {
      this.setSide(basePoint.side);
      basePoint = compute();
    }
    this.pointArrow(basePoint.side, basePoint.arrowOffset, basePoint.width, basePoint.height);
    const offsetTop = this.resolvedPositionTop();
    const offsetLeft = this.resolvedPositionLeft();

    let finalTop = basePoint.top + offsetTop;
    let finalLeft = basePoint.left + offsetLeft;

    if (!this.usesBodyContainer()) {
      const container = this.resolveContainer();
      const containerRect = container.getBoundingClientRect();
      finalTop = finalTop - containerRect.top + container.scrollTop;
      finalLeft = finalLeft - containerRect.left + container.scrollLeft;
    } else {
      // A transformed ancestor (a dialog moved by dragging) holds fixed boxes: from its corner.
      const origin = cyrFixedOrigin(popup);
      finalTop -= origin.y;
      finalLeft -= origin.x;
    }

    popup.style.top = `${finalTop}px`;
    popup.style.left = `${finalLeft}px`;
    cyrHideWithAnchor(popup, this.host.nativeElement);
  }

  /** The padding and the arrow of a side (the frame keeps a gap between the element and the bubble). */
  private setSide(side: CyrTooltipPosition): void {
    const popup = this.popup;
    const arrow = this.arrow;
    if (popup === undefined || arrow === undefined || this.resolvedUnstyled()) {
      return;
    }
    for (const padding of Object.values(framePaddingClass)) {
      popup.classList.remove(padding);
    }
    popup.classList.add(framePaddingClass[side]);
    arrow.className = arrowClass[side];
  }

  /** The arrow at the center of the element, wherever the bubble ended up along the edge. */
  private pointArrow(side: CyrTooltipPosition, offset: number, width: number, height: number): void {
    const arrow = this.arrow;
    if (arrow === undefined || this.resolvedUnstyled()) {
      return;
    }
    // Away from the rounded corners of the bubble.
    const inset = 10;
    if (side === 'top' || side === 'bottom') {
      arrow.style.top = '';
      arrow.style.left = `${Math.min(Math.max(offset, inset), Math.max(inset, width - inset))}px`;
    } else {
      arrow.style.left = '';
      arrow.style.top = `${Math.min(Math.max(offset, inset), Math.max(inset, height - inset))}px`;
    }
  }

  private bindViewport(): void {
    if (this.listening || !isPlatformBrowser(this.platformId)) {
      return;
    }
    window.addEventListener('scroll', this.onViewport, true);
    window.addEventListener('resize', this.onViewport);
    // Shown on the first button of a dialog that is still opening, it goes with it.
    this.stopFollowing = cyrFollowMotion(this.document, () => [this.host.nativeElement], this.onViewport);
    this.listening = true;
  }

  private unbindViewport(): void {
    if (!this.listening || !isPlatformBrowser(this.platformId)) {
      return;
    }
    window.removeEventListener('scroll', this.onViewport, true);
    window.removeEventListener('resize', this.onViewport);
    this.stopFollowing?.();
    this.stopFollowing = undefined;
    this.listening = false;
  }

  private linkDescription(): void {
    const target = this.descriptionTarget();
    if (this.described !== target) {
      this.unlinkDescription();
      this.described = target;
    }
    const existing = target.getAttribute('aria-describedby');
    if (existing !== null && existing.trim().length > 0 && existing !== this.tooltipId) {
      this.addedDescription = false;
      return;
    }
    target.setAttribute('aria-describedby', this.tooltipId);
    this.addedDescription = true;
  }

  private unlinkDescription(): void {
    if (this.described === undefined) {
      return;
    }
    if (this.addedDescription && this.described.getAttribute('aria-describedby') === this.tooltipId) {
      this.described.removeAttribute('aria-describedby');
    }
    this.described = undefined;
    this.addedDescription = false;
  }

  private descriptionTarget(): HTMLElement {
    const host = this.host.nativeElement;
    const active = this.document.activeElement;
    if (active instanceof HTMLElement && host.contains(active)) {
      return active;
    }
    const nested = host.querySelector('button, a, input, textarea, select, [tabindex]');
    if (nested instanceof HTMLElement) {
      return nested;
    }
    return host;
  }

  private resolvedContent(): CyrTooltipContent | undefined {
    return this.cyrTooltip() ?? this.tooltipOptions()?.tooltipLabel ?? undefined;
  }

  private resolvedPosition(): CyrTooltipPosition {
    return this.tooltipPosition() ?? this.tooltipOptions()?.tooltipPosition ?? 'top';
  }

  private resolvedEvent(): CyrTooltipEvent {
    return this.tooltipEvent() ?? this.tooltipOptions()?.tooltipEvent ?? 'both';
  }

  private resolvedShowDelay(): number {
    return this.tooltipShowDelay() ?? this.tooltipOptions()?.tooltipShowDelay ?? 0;
  }

  private resolvedHideDelay(): number {
    return this.tooltipHideDelay() ?? this.tooltipOptions()?.tooltipHideDelay ?? 0;
  }

  private resolvedLife(): number | undefined {
    return this.tooltipLife() ?? this.tooltipOptions()?.tooltipLife ?? undefined;
  }

  private resolvedPositionTop(): number {
    return this.tooltipPositionTop() ?? this.tooltipOptions()?.tooltipPositionTop ?? 0;
  }

  private resolvedPositionLeft(): number {
    return this.tooltipPositionLeft() ?? this.tooltipOptions()?.tooltipPositionLeft ?? 0;
  }

  private resolvedAutoHide(): boolean {
    return this.tooltipAutoHide() ?? this.tooltipOptions()?.tooltipAutoHide ?? true;
  }

  private resolvedFitContent(): boolean {
    return this.tooltipFitContent() ?? this.tooltipOptions()?.tooltipFitContent ?? true;
  }

  private resolvedHideOnEscape(): boolean {
    return this.tooltipHideOnEscape() ?? this.tooltipOptions()?.tooltipHideOnEscape ?? true;
  }

  private resolvedShowOnEllipsis(): boolean {
    return this.tooltipShowOnEllipsis() ?? this.tooltipOptions()?.tooltipShowOnEllipsis ?? false;
  }

  private resolvedEscape(): boolean {
    return this.tooltipEscape() ?? this.tooltipOptions()?.tooltipEscape ?? true;
  }

  private resolvedZIndex(): string | number | undefined {
    return this.tooltipZIndex() ?? this.tooltipOptions()?.tooltipZIndex ?? undefined;
  }

  private resolvedDisabled(): boolean {
    return this.tooltipDisabled() ?? this.tooltipOptions()?.tooltipDisabled ?? false;
  }

  private resolvedAppendTo(): CyrAppendToTarget {
    return this.tooltipAppendTo() ?? this.tooltipOptions()?.tooltipAppendTo ?? 'body';
  }

  private resolvedClass(): string | undefined {
    return this.tooltipClass() ?? this.tooltipOptions()?.tooltipClass ?? undefined;
  }

  private resolvedUnstyled(): boolean {
    return this.tooltipUnstyled() ?? this.tooltipOptions()?.tooltipUnstyled ?? false;
  }


  private hasContent(contentValue: CyrTooltipContent | undefined): boolean {
    if (contentValue === undefined) {
      return false;
    }
    if (typeof contentValue === 'string') {
      return contentValue.length > 0;
    }
    return true;
  }

  private showTemplate(contentValue: TemplateRef<void>): void {
    if (this.template === contentValue && this.templateView !== undefined) {
      return;
    }
    this.clearTemplate();
    const bubble = this.bubble;
    const arrow = this.arrow;
    if (bubble === undefined || arrow === undefined) {
      return;
    }
    const view = this.viewContainer.createEmbeddedView(contentValue);
    view.detectChanges();
    for (const node of view.rootNodes) {
      bubble.insertBefore(node, arrow);
    }
    this.template = contentValue;
    this.templateView = view;
  }

  private clearTemplate(): void {
    const view = this.templateView;
    if (view === undefined) {
      return;
    }
    view.destroy();
    this.templateView = undefined;
    this.template = undefined;
  }

  private focusInside(): boolean {
    const active = this.document.activeElement;
    if (!(active instanceof Node)) {
      return false;
    }
    return this.host.nativeElement.contains(active);
  }

  /** Focus reached with the keyboard (`:focus-visible`), not left behind by a click. */
  private keyboardFocusInside(): boolean {
    const active = this.document.activeElement;
    return active instanceof Element && this.focusInside() && active.matches(':focus-visible');
  }
}
