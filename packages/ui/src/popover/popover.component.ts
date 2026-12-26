import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  ViewContainerRef,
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
  viewChild,
} from '@angular/core';
import { CyrButtonComponent } from '../button/button.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { cyrIsComposing } from '../overlay/modal-stack';
import { CyrOverlayRef, cyrHoldsFocus, cyrNextLayer, cyrPlaceOverlay, cyrReturnFocus } from '../overlay/overlay';
import { CyrI18n } from '../utils/i18n';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';
import { type PopoverContentTemplateContext, type PopoverTarget } from './popover.models';

let popoverSequence = 0;

@Component({
  selector: 'cyr-popover',
  exportAs: 'cyrPopover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex cyr-chrome' },
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    <div #inlineTrigger class="inline-flex empty:hidden" (click)="onInlineTriggerClick($event)">
      <ng-content select="[cyrPopoverTrigger]" />
    </div>

    <ng-template #popoverPortal>
      <div
        [id]="popoverId"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        [attr.data-placement]="placement()"
        [attr.data-motion-disabled]="isMotionDisabled()"
        [class]="panelClasses()"
        [style.z-index]="computedZIndex()"
        [style.--ui-popover-duration]="motionDuration()"
        [style.--ui-popover-easing]="motionEasing()"
        (keydown)="onKeydown($event)"
      >
        @if (showArrow()) {
          <span
            aria-hidden="true"
            [class]="arrowClasses()"
            [style.left.px]="arrowOffset()"
          ></span>
        }

        @if (shouldShowCloseButton()) {
          <div class="mb-ui-1 flex justify-end">
            <cyr-button
              variant="ghost"
              size="icon"
              [ariaLabel]="resolvedCloseAriaLabel()"
              (pressed)="closeFromKeyboardOrButton()"
            >
              @if (closeIconTemplate(); as clsTpl) {
                <ng-container *ngTemplateOutlet="clsTpl" />
              } @else {
                <cyr-builtin-icon [icon]="closeIcon()" fallback="times" />
              }
            </cyr-button>
          </div>
        }

        @if (contentTemplate(); as contentTpl) {
          <ng-container *ngTemplateOutlet="contentTpl; context: contentContext()" />
        } @else {
          <ng-content select="[cyrPopoverContent]" />
          <ng-content />
        }
      </div>
    </ng-template>
  `,
  styles: `
    @keyframes cyr-popover-enter {
      from {
        opacity: 0;
        scale: 0.96;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    .cyr-popover-panel:not([data-motion-disabled='true']) {
      animation: cyr-popover-enter var(--ui-popover-duration, 130ms)
        var(--ui-popover-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-popover-panel {
        animation: none;
      }
    }
  `,
})
export class CyrPopoverComponent {
  readonly visible = model(false);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly dismissable = input(true, { transform: booleanAttribute });
  readonly appendTo = input<CyrAppendToTarget>('body');
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly closeAriaLabel = input<string | undefined>(undefined);
  readonly showCloseIcon = input(false, { transform: booleanAttribute });
  readonly closeIcon = input<string | undefined>(undefined);
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly focusOnShow = input(true, { transform: booleanAttribute });
  readonly motionOptions = input<MotionOptions | undefined>(undefined);

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  readonly contentTemplate = contentChild<TemplateRef<PopoverContentTemplateContext>>('content');
  readonly closeIconTemplate = contentChild<TemplateRef<void>>('closeicon');

  private readonly inlineTriggerRef = viewChild<ElementRef<HTMLElement>>('inlineTrigger');
  private readonly popoverPortalTemplate = viewChild<TemplateRef<void>>('popoverPortal');

  private readonly viewContainer = inject(ViewContainerRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++popoverSequence;
  readonly popoverId = `cyr-popover-${this.instanceId}`;

  private readonly layerIndex = signal(1050);
  readonly placement = signal<'top' | 'bottom'>('bottom');
  readonly arrowOffset = signal(20);
  /** Opened at a point (a right click) instead of next to its trigger: it has no arrow. */
  private readonly point = signal<{ x: number; y: number } | null>(null);
  /** It fit on neither side and covers its trigger: an arrow would point elsewhere. */
  private readonly shifted = signal(false);
  readonly showArrow = computed(() => this.point() === null && !this.shifted());

  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.popoverPortalTemplate(),
    anchor: () => this.resolveAnchorElement(),
    container: () => this.resolveAppendContainer(),
    placement: () => ({ gap: 10, align: 'start' }),
    place: (panel) => {
      const point = this.point();
      if (point === null) {
        return false;
      }
      // Its corner at the point, turned to the side where it fits (as a context menu).
      cyrPlaceOverlay(
        panel,
        { top: point.y, bottom: point.y, left: point.x, right: point.x, width: 0, height: 0 },
        { side: 'bottom', align: 'start', gap: 2, container: this.resolveAppendContainer() },
      );
      return true;
    },
    inside: () => [this.triggerElement],
    outside: () => {
      if (!this.dismissable()) {
        return;
      }
      this.restoreFocusPending = false;
      this.pressedOutside = true;
      this.hide();
    },
    placed: (placement) => {
      if (placement === undefined) {
        return;
      }
      this.placement.set(placement.side === 'top' ? 'top' : 'bottom');
      this.shifted.set(placement.shifted);
      this.arrowOffset.set(Math.max(14, Math.min(placement.arrowOffset, Math.max(14, placement.width - 14))));
    },
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private triggerElement: HTMLElement | undefined;
  private restoreFocusPending = false;
  /** Closed by a press outside: the focus goes where the user pressed. */
  private pressedOutside = false;

  readonly isOpen = computed(() => this.visible());

  readonly shouldShowCloseButton = computed(
    () => this.showCloseIcon() || this.closeAriaLabel() !== undefined,
  );

  readonly resolvedCloseAriaLabel = computed(() => {
    const custom = this.closeAriaLabel();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().common.close;
  });

  readonly computedZIndex = computed<number | null>(() => {
    if (this.autoZIndex()) {
      return this.baseZIndex() + this.layerIndex();
    }
    if (this.baseZIndex() > 0) {
      return this.baseZIndex();
    }
    return null;
  });

  readonly isMotionDisabled = computed(() => {
    const motion = this.motionOptions();
    if (motion === undefined) {
      return false;
    }
    return motion.disabled === true;
  });

  readonly motionDuration = computed<string | null>(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });

  readonly motionEasing = computed<string | null>(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly panelClasses = computed(() => {
    let positionClass = 'fixed';
    if (!this.usesBodyAppend()) {
      positionClass = 'absolute';
    }
    let enterClass = '';
    const motion = this.motionOptions();
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    return cn(
      'cyr-chrome cyr-popover-panel min-w-48 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-popover p-ui-3 text-ui text-popover-foreground shadow-md outline-none',
      positionClass,
      enterClass,
    );
  });

  readonly arrowClasses = computed(() => {
    if (this.placement() === 'top') {
      return 'pointer-events-none absolute -bottom-1.5 size-2.5 -translate-x-1/2 rotate-45 border-r border-b border-border bg-popover';
    }
    return 'pointer-events-none absolute -top-1.5 size-2.5 -translate-x-1/2 rotate-45 border-t border-l border-border bg-popover';
  });

  readonly contentContext = computed<PopoverContentTemplateContext>(() => ({
    closeCallback: () => {
      this.closeFromKeyboardOrButton();
    },
  }));

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });

    this.destroyRef.onDestroy(() => {
      // The panel may be out of the page already, and the focus with it.
      this.restoreFocusPending = this.overlay.attached && this.focusOnShow() && cyrHoldsFocus(this.portalRootEl, this.document);
      this.detachPanel();
      this.unlinkTrigger(false);
    });
  }

  toggle(event?: Event, target?: PopoverTarget): void {
    const resolvedTarget = this.extractTargetElement(event, target);
    if (this.isOpen()) {
      if (
        resolvedTarget !== undefined &&
        this.triggerElement !== undefined &&
        resolvedTarget !== this.triggerElement
      ) {
        this.unlinkTrigger(false);
        this.triggerElement = resolvedTarget;
        this.linkTrigger();
        this.overlay.update();
        return;
      }
      this.restoreFocusPending = false;
      this.hide();
      return;
    }
    this.show(event, target);
  }

  show(event?: Event, target?: PopoverTarget): void {
    this.point.set(null);
    const resolvedTarget = this.extractTargetElement(event, target);
    if (resolvedTarget !== undefined) {
      this.unlinkTrigger(false);
      this.triggerElement = resolvedTarget;
    }
    this.setOpenState(true);
  }

  /**
   * Opens with its corner at a point of the viewport, as a context menu: `showAt(event.clientX,
   * event.clientY, event)` from a `contextmenu` event. It turns to the side where it fits. The
   * element of the event (or `target`) gets the focus back when it closes.
   */
  showAt(x: number, y: number, event?: Event, target?: PopoverTarget): void {
    const resolvedTarget = this.extractTargetElement(event, target);
    if (resolvedTarget !== undefined) {
      this.unlinkTrigger(false);
      this.triggerElement = resolvedTarget;
    }
    this.point.set({ x, y });
    if (this.isOpen()) {
      this.overlay.update();
      return;
    }
    this.setOpenState(true);
  }

  hide(): void {
    if (!this.isOpen()) {
      return;
    }
    this.setOpenState(false);
  }

  closeFromKeyboardOrButton(): void {
    this.restoreFocusPending = true;
    this.hide();
  }

  onInlineTriggerClick(event: MouseEvent): void {
    const wrapper = this.inlineTriggerRef();
    if (wrapper === undefined) {
      return;
    }
    const interactive = wrapper.nativeElement.querySelector<HTMLElement>(
      'button, [role="button"], a, input, [tabindex]',
    );
    if (interactive !== null) {
      this.toggle(event, interactive);
      return;
    }
    this.toggle(event, wrapper.nativeElement);
  }

  onKeydown(event: KeyboardEvent): void {
    if (cyrIsComposing(event)) {
      return;
    }
    if (event.key === 'Escape') {
      // What has the focus used the key already: it closed its list, or cancelled an edit.
      if (event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.closeFromKeyboardOrButton();
      return;
    }
    if (event.key === 'Tab') {
      this.trapTabFocus(event);
    }
  }

  private setOpenState(next: boolean): void {
    this.visible.set(next);
  }

  private extractTargetElement(event?: Event, target?: PopoverTarget): HTMLElement | undefined {
    if (target instanceof HTMLElement) {
      return target;
    }
    if (
      target !== null &&
      target !== undefined &&
      typeof target === 'object' &&
      'nativeElement' in target
    ) {
      return target.nativeElement;
    }
    if (event !== undefined) {
      if (event.currentTarget instanceof HTMLElement) {
        return event.currentTarget;
      }
      if (event.target instanceof HTMLElement) {
        return event.target;
      }
    }
    return undefined;
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    const tpl = this.popoverPortalTemplate();
    if (tpl === undefined) {
      return;
    }
    this.pressedOutside = false;
    if (this.autoZIndex()) {
      this.layerIndex.set(cyrNextLayer());
    }
    this.ensureTrigger();
    this.linkTrigger();

    this.overlay.attach();
    this.onShow.emit();

    if (this.focusOnShow()) {
      queueMicrotask(() => {
        if (!this.isOpen()) {
          return;
        }
        this.applyInitialFocus();
      });
    }
  }

  private unmountPortal(): void {
    if (this.detachPanel()) {
      this.onHide.emit();
    }
  }

  /** Removes the panel, if it is open. The focus does not get lost with it: it goes back to the trigger. */
  private detachPanel(): boolean {
    if (!this.overlay.attached) {
      return false;
    }
    const focusInside = this.portalRootEl?.contains(this.document.activeElement) === true;
    this.overlay.detach(false);
    const shouldRestoreFocus = this.restoreFocusPending || (focusInside && !this.pressedOutside);
    this.restoreFocusPending = false;
    this.unlinkTrigger(shouldRestoreFocus);
    return true;
  }

  private ensureTrigger(): void {
    if (this.triggerElement !== undefined) {
      return;
    }
    const wrapper = this.inlineTriggerRef();
    if (wrapper !== undefined && wrapper.nativeElement.firstElementChild instanceof HTMLElement) {
      const interactive = wrapper.nativeElement.querySelector<HTMLElement>(
        'button, [role="button"], a, input, [tabindex]',
      );
      if (interactive !== null) {
        this.triggerElement = interactive;
        return;
      }
      this.triggerElement = wrapper.nativeElement;
      return;
    }
    if (this.document.activeElement instanceof HTMLElement) {
      this.triggerElement = this.document.activeElement;
    }
  }

  private linkTrigger(): void {
    const trigger = this.triggerElement;
    if (trigger === undefined) {
      return;
    }
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', this.popoverId);
  }

  private unlinkTrigger(restoreFocus: boolean): void {
    const trigger = this.triggerElement;
    if (trigger === undefined) {
      return;
    }
    if (trigger.getAttribute('aria-controls') === this.popoverId) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-controls');
    }
    if (restoreFocus) {
      cyrReturnFocus(trigger);
    }
    this.triggerElement = undefined;
  }

  private resolveAnchorElement(): HTMLElement {
    if (this.triggerElement !== undefined) {
      return this.triggerElement;
    }
    return this.hostRef.nativeElement;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.appendTo();
    if (target === 'self') {
      return this.hostRef.nativeElement;
    }
    if (target instanceof HTMLElement) {
      return target;
    }
    if (
      target !== null &&
      target !== undefined &&
      typeof target === 'object' &&
      'nativeElement' in target
    ) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private usesBodyAppend(): boolean {
    return this.resolveAppendContainer() === this.document.body;
  }

  private applyInitialFocus(): void {
    const panel = this.portalRootEl;
    if (panel === undefined) {
      return;
    }
    const explicitAutofocus = panel.querySelector<HTMLElement>('[autofocus]:not([disabled])');
    if (explicitAutofocus !== null) {
      explicitAutofocus.focus();
      return;
    }
    const focusables = this.focusableElements(panel);
    const first = focusables[0];
    if (first !== undefined) {
      first.focus();
      return;
    }
    panel.focus();
  }

  private trapTabFocus(event: KeyboardEvent): void {
    const panel = this.portalRootEl;
    if (panel === undefined) {
      return;
    }
    const focusables = this.focusableElements(panel);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const active = this.document.activeElement;
    const index = focusables.findIndex((item) => item === active);
    if (event.shiftKey) {
      if (index <= 0) {
        event.preventDefault();
        const last = focusables[focusables.length - 1];
        if (last !== undefined) {
          last.focus();
        }
      }
      return;
    }
    if (index === -1 || index === focusables.length - 1) {
      event.preventDefault();
      const first = focusables[0];
      if (first !== undefined) {
        first.focus();
      }
    }
  }

  private focusableElements(container: HTMLElement): HTMLElement[] {
    const nodes = container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    return Array.from(nodes).filter((node) => node.getClientRects().length > 0);
  }
}
