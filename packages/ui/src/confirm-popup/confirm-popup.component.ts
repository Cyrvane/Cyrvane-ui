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
import {
  CyrButtonComponent,
  type CyrButtonSize,
  type CyrButtonVariant,
} from '../button/button.component';
import {
  ConfirmEventType,
  type ConfirmButtonProps,
  type Confirmation,
} from '../confirm-dialog/confirm-dialog.models';
import { ConfirmationService } from '../confirm-dialog/confirmation.service';
import { CyrPendingConfirmation } from '../confirm-dialog/pending-confirmation';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { cyrIsComposing } from '../overlay/modal-stack';
import { CyrOverlayRef, cyrHoldsFocus, cyrModalOf, cyrNextLayer, cyrReturnFocus } from '../overlay/overlay';
import { CyrI18n } from '../utils/i18n';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';
import {
  type ConfirmPopupContentTemplateContext,
  type ConfirmPopupDefaultFocus,
  type ConfirmPopupHeadlessTemplateContext,
} from './confirm-popup.models';


let confirmPopupSequence = 0;

@Component({
  selector: 'cyr-confirm-popup',
  exportAs: 'cyrConfirmPopup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex cyr-chrome' },
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    <div #inlineTrigger class="inline-flex empty:hidden" (click)="onInlineTriggerClick($event)">
      <ng-content />
    </div>

    <ng-template #popupPortal>
      <div
        [id]="popupId"
        role="alertdialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        [attr.aria-describedby]="ariaDescribedByAttr()"
        [attr.data-placement]="placement()"
        [attr.data-headless]="isHeadless()"
        [attr.data-motion-disabled]="isMotionDisabled()"
        [class]="popupClasses()"
        [style.z-index]="computedZIndex()"
        [style.--ui-confirm-popup-duration]="motionDuration()"
        [style.--ui-confirm-popup-easing]="motionEasing()"
        (keydown)="onKeydown($event)"
      >
        @if (headlessTemplate(); as headlessTpl) {
          <ng-container *ngTemplateOutlet="headlessTpl; context: headlessContext()" />
        } @else {
          <span
            aria-hidden="true"
            [class]="arrowClasses()"
            [style.left.px]="arrowOffset()"
          ></span>

          @if (contentTemplate(); as contentTpl) {
            <div [id]="messageId" class="text-ui text-popover-foreground">
              <ng-container *ngTemplateOutlet="contentTpl; context: contentContext()" />
            </div>
          } @else {
            <div class="flex items-start gap-ui-2.5">
              @if (iconTemplate(); as iconTpl) {
                <span class="mt-0.5 inline-flex shrink-0 text-popover-foreground" aria-hidden="true">
                  <ng-container *ngTemplateOutlet="iconTpl" />
                </span>
              } @else if (resolvedIcon(); as icn) {
                <span
                  class="mt-0.5 inline-flex shrink-0 text-popover-foreground"
                  [class.text-destructive]="icn === 'danger' || icn === 'error'"
                  aria-hidden="true"
                >
                  <cyr-builtin-icon [icon]="icn" sizeClass="size-5" />
                </span>
              }

              @if (resolvedMessage(); as msg) {
                <p [id]="messageId" class="min-w-0 flex-1 text-ui text-popover-foreground">{{ msg }}</p>
              }
            </div>
          }

          @if (resolvedRejectVisible() || resolvedAcceptVisible()) {
            <div class="mt-ui-3 flex justify-end gap-ui-2">
              @if (resolvedRejectVisible()) {
                <cyr-button
                  #rejectBtn
                  [variant]="resolvedRejectVariant()"
                  [size]="resolvedRejectSize()"
                  [disabled]="resolvedRejectDisabled()"
                  [buttonClass]="resolvedRejectClass()"
                  [ariaLabel]="resolvedRejectAriaLabel()"
                  (pressed)="onReject()"
                >
                  @if (rejectIconTemplate(); as rejectIconTpl) {
                    <ng-container *ngTemplateOutlet="rejectIconTpl" />
                  } @else if (resolvedRejectIcon(); as rIcon) {
                    <cyr-builtin-icon [icon]="rIcon" sizeClass="size-3.5" />
                  }
                  {{ resolvedRejectLabel() }}
                </cyr-button>
              }

              @if (resolvedAcceptVisible()) {
                <cyr-button
                  #acceptBtn
                  [variant]="resolvedAcceptVariant()"
                  [size]="resolvedAcceptSize()"
                  [disabled]="resolvedAcceptDisabled()"
                  [buttonClass]="resolvedAcceptClass()"
                  [ariaLabel]="resolvedAcceptAriaLabel()"
                  (pressed)="onAccept()"
                >
                  @if (acceptIconTemplate(); as acceptIconTpl) {
                    <ng-container *ngTemplateOutlet="acceptIconTpl" />
                  } @else if (resolvedAcceptIcon(); as aIcon) {
                    <cyr-builtin-icon [icon]="aIcon" sizeClass="size-3.5" />
                  }
                  {{ resolvedAcceptLabel() }}
                </cyr-button>
              }
            </div>
          }
        }
      </div>
    </ng-template>
  `,
  styles: `
    @keyframes cyr-confirm-popup-enter {
      from {
        opacity: 0;
        scale: 0.96;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    .cyr-confirm-popup-panel:not([data-motion-disabled='true']) {
      animation: cyr-confirm-popup-enter var(--ui-confirm-popup-duration, 130ms)
        var(--ui-confirm-popup-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-confirm-popup-panel {
        animation: none;
      }
    }
  `,
})
export class CyrConfirmPopupComponent {
  readonly key = input<string | undefined>(undefined);
  readonly defaultFocus = input<ConfirmPopupDefaultFocus>('accept');
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly visible = model(false);
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('body');

  readonly message = input<string | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly acceptLabel = input<string | undefined>(undefined);
  readonly rejectLabel = input<string | undefined>(undefined);
  readonly acceptIcon = input<string | undefined>(undefined);
  readonly rejectIcon = input<string | undefined>(undefined);
  readonly acceptVisible = input(true, { transform: booleanAttribute });
  readonly rejectVisible = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  readonly onShow = output<void>();
  readonly onHide = output<ConfirmEventType | undefined>();

  readonly contentTemplate =
    contentChild<TemplateRef<ConfirmPopupContentTemplateContext>>('content');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly acceptIconTemplate = contentChild<TemplateRef<void>>('accepticon');
  readonly rejectIconTemplate = contentChild<TemplateRef<void>>('rejecticon');
  readonly headlessTemplate =
    contentChild<TemplateRef<ConfirmPopupHeadlessTemplateContext>>('headless');

  private readonly inlineTriggerRef = viewChild<ElementRef<HTMLElement>>('inlineTrigger');
  private readonly popupPortalTemplate = viewChild<TemplateRef<void>>('popupPortal');
  private readonly rejectButton = viewChild<CyrButtonComponent>('rejectBtn');
  private readonly acceptButton = viewChild<CyrButtonComponent>('acceptBtn');

  private readonly confirmationService = inject(ConfirmationService);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++confirmPopupSequence;
  readonly popupId = `cyr-confirm-popup-${this.instanceId}`;
  readonly messageId = `${this.popupId}-message`;

  private readonly activeConfirmation = signal<Confirmation | null>(null);
  private readonly layerIndex = signal(1050);
  readonly placement = signal<'top' | 'bottom'>('bottom');
  readonly arrowOffset = signal(20);

  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.popupPortalTemplate(),
    anchor: () => this.resolveAnchorElement(),
    container: () => this.resolveAppendContainer(),
    placement: () => ({ gap: 10, align: 'center' }),
    inside: () => [this.triggerElement],
    outside: (event) => {
      // A press in a modal dialog that opened over it is not for this popup.
      const modal = event.target instanceof Element ? cyrModalOf(event.target) : null;
      if (modal === null || modal.contains(this.portalRootEl ?? null)) {
        this.dismiss();
      }
    },
    placed: (placement) => {
      if (placement === undefined) {
        return;
      }
      this.placement.set(placement.side === 'top' ? 'top' : 'bottom');
      this.arrowOffset.set(Math.max(14, Math.min(placement.arrowOffset, Math.max(14, placement.width - 14))));
    },
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private triggerElement: HTMLElement | undefined;
  private pending: CyrPendingConfirmation | undefined;
  /** Goes up with each confirmation of the service, so one that takes the place of another opens anew. */
  private readonly session = signal(0);
  private mountedSession = 0;

  readonly isOpen = computed(() => this.visible());

  readonly isHeadless = computed(() => this.headlessTemplate() !== undefined);

  readonly resolvedMessage = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.message !== undefined) {
      return conf.message;
    }
    return this.message();
  });

  readonly resolvedIcon = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.icon !== undefined) {
      return conf.icon;
    }
    return this.icon();
  });

  readonly resolvedDefaultFocus = computed<ConfirmPopupDefaultFocus>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.defaultFocus !== undefined && conf.defaultFocus !== 'close') {
      return conf.defaultFocus;
    }
    return this.defaultFocus();
  });

  readonly resolvedCloseOnEscape = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closeOnEscape !== undefined) {
      return conf.closeOnEscape;
    }
    return this.closeOnEscape();
  });

  readonly resolvedAcceptVisible = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptVisible !== undefined) {
      return conf.acceptVisible;
    }
    return this.acceptVisible();
  });

  readonly resolvedRejectVisible = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectVisible !== undefined) {
      return conf.rejectVisible;
    }
    return this.rejectVisible();
  });

  readonly resolvedAcceptLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptLabel !== undefined) {
      return conf.acceptLabel;
    }
    if (
      conf !== null &&
      conf.acceptButtonProps !== undefined &&
      conf.acceptButtonProps.label !== undefined
    ) {
      return conf.acceptButtonProps.label;
    }
    const explicit = this.acceptLabel();
    if (explicit !== undefined) {
      return explicit;
    }
    return this.texts().common.confirm;
  });

  readonly resolvedRejectLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectLabel !== undefined) {
      return conf.rejectLabel;
    }
    if (
      conf !== null &&
      conf.rejectButtonProps !== undefined &&
      conf.rejectButtonProps.label !== undefined
    ) {
      return conf.rejectButtonProps.label;
    }
    const explicit = this.rejectLabel();
    if (explicit !== undefined) {
      return explicit;
    }
    return this.texts().common.cancel;
  });

  readonly resolvedAcceptIcon = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptIcon !== undefined) {
      return conf.acceptIcon;
    }
    if (conf !== null && conf.acceptButtonProps !== undefined) {
      return conf.acceptButtonProps.icon;
    }
    return this.acceptIcon();
  });

  readonly resolvedRejectIcon = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectIcon !== undefined) {
      return conf.rejectIcon;
    }
    if (conf !== null && conf.rejectButtonProps !== undefined) {
      return conf.rejectButtonProps.icon;
    }
    return this.rejectIcon();
  });

  readonly resolvedAcceptAriaLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptAriaLabel !== undefined) {
      return conf.acceptAriaLabel;
    }
    if (conf !== null && conf.acceptButtonProps !== undefined) {
      return conf.acceptButtonProps.ariaLabel;
    }
    return undefined;
  });

  readonly resolvedRejectAriaLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectAriaLabel !== undefined) {
      return conf.rejectAriaLabel;
    }
    if (conf !== null && conf.rejectButtonProps !== undefined) {
      return conf.rejectButtonProps.ariaLabel;
    }
    return undefined;
  });

  readonly resolvedAcceptVariant = computed<CyrButtonVariant>(() => {
    const conf = this.activeConfirmation();
    if (conf === null) {
      return 'primary';
    }
    return this.resolveButtonVariant(conf.acceptButtonProps, 'primary');
  });

  readonly resolvedRejectVariant = computed<CyrButtonVariant>(() => {
    const conf = this.activeConfirmation();
    if (conf === null) {
      return 'outline';
    }
    return this.resolveButtonVariant(conf.rejectButtonProps, 'outline');
  });

  readonly resolvedAcceptSize = computed<CyrButtonSize>(() => {
    const conf = this.activeConfirmation();
    if (
      conf !== null &&
      conf.acceptButtonProps !== undefined &&
      conf.acceptButtonProps.size !== undefined
    ) {
      return conf.acceptButtonProps.size;
    }
    return 'sm';
  });

  readonly resolvedRejectSize = computed<CyrButtonSize>(() => {
    const conf = this.activeConfirmation();
    if (
      conf !== null &&
      conf.rejectButtonProps !== undefined &&
      conf.rejectButtonProps.size !== undefined
    ) {
      return conf.rejectButtonProps.size;
    }
    return 'sm';
  });

  readonly resolvedAcceptDisabled = computed(() => {
    const conf = this.activeConfirmation();
    if (
      conf !== null &&
      conf.acceptButtonProps !== undefined &&
      conf.acceptButtonProps.disabled !== undefined
    ) {
      return conf.acceptButtonProps.disabled;
    }
    return false;
  });

  readonly resolvedRejectDisabled = computed(() => {
    const conf = this.activeConfirmation();
    if (
      conf !== null &&
      conf.rejectButtonProps !== undefined &&
      conf.rejectButtonProps.disabled !== undefined
    ) {
      return conf.rejectButtonProps.disabled;
    }
    return false;
  });

  readonly resolvedAcceptClass = computed(() => {
    const conf = this.activeConfirmation();
    if (conf === null) {
      return '';
    }
    let fromProps = '';
    if (conf.acceptButtonProps !== undefined && conf.acceptButtonProps.buttonClass !== undefined) {
      fromProps = conf.acceptButtonProps.buttonClass;
    }
    return cn(conf.acceptButtonClass, fromProps);
  });

  readonly resolvedRejectClass = computed(() => {
    const conf = this.activeConfirmation();
    if (conf === null) {
      return '';
    }
    let fromProps = '';
    if (conf.rejectButtonProps !== undefined && conf.rejectButtonProps.buttonClass !== undefined) {
      fromProps = conf.rejectButtonProps.buttonClass;
    }
    return cn(conf.rejectButtonClass, fromProps);
  });

  readonly ariaDescribedByAttr = computed<string | null>(() => {
    if (this.isHeadless()) {
      return null;
    }
    if (this.contentTemplate() !== undefined || this.resolvedMessage() !== undefined) {
      return this.messageId;
    }
    return null;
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

  readonly popupClasses = computed(() => {
    let positionClass = 'fixed';
    if (!this.usesBodyAppend()) {
      positionClass = 'absolute';
    }
    let enterClass = '';
    const motion = this.motionOptions();
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    if (this.isHeadless()) {
      return cn('cyr-chrome cyr-confirm-popup-panel outline-none', positionClass, enterClass);
    }
    return cn(
      'cyr-chrome cyr-confirm-popup-panel w-72 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-popover p-ui-3 text-popover-foreground shadow-md outline-none',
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

  readonly templateConfirmation = computed<Confirmation>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null) {
      return conf;
    }
    return {
      message: this.message(),
      icon: this.icon(),
      acceptLabel: this.resolvedAcceptLabel(),
      rejectLabel: this.resolvedRejectLabel(),
    };
  });

  readonly contentContext = computed<ConfirmPopupContentTemplateContext>(() => ({
    $implicit: this.templateConfirmation(),
  }));

  readonly headlessContext = computed<ConfirmPopupHeadlessTemplateContext>(() => ({
    $implicit: this.templateConfirmation(),
    onAccept: () => {
      this.onAccept();
    },
    onReject: () => {
      this.onReject();
    },
  }));

  constructor() {
    const requireSub = this.confirmationService.requireConfirmation$.subscribe(
      (confirmation: Confirmation | null) => {
        if (confirmation === null) {
          if (this.isOpen() && this.activeConfirmation() !== null) {
            const pending = this.takePending();
            this.hide();
            pending?.answer(ConfirmEventType.CANCEL);
            this.onHide.emit(undefined);
          }
          return;
        }
        if (confirmation.key !== this.key()) {
          return;
        }
        this.bindConfirmation(confirmation);
      },
    );

    const acceptServiceSub = this.confirmationService.accept$.subscribe(() => {
      if (this.isOpen() && this.activeConfirmation() !== null) {
        this.onAccept();
      }
    });

    effect(() => {
      if (this.isOpen()) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });

    this.destroyRef.onDestroy(() => {
      requireSub.unsubscribe();
      acceptServiceSub.unsubscribe();
      this.unmountPortal();
    });
  }

  onInlineTriggerClick(event: MouseEvent): void {
    const wrapper = this.inlineTriggerRef();
    if (wrapper === undefined) {
      return;
    }
    const buttonInside = wrapper.nativeElement.querySelector<HTMLElement>(
      'button, [role="button"], a, input, [tabindex]',
    );
    if (buttonInside !== null) {
      this.triggerElement = buttonInside;
    } else {
      this.triggerElement = wrapper.nativeElement;
    }
    if (this.isOpen()) {
      this.dismiss();
      return;
    }
    this.setOpenState(true);
  }

  accept(): void {
    this.onAccept();
  }

  reject(): void {
    this.onReject();
  }

  confirm(): void {
    this.onAccept();
  }

  cancel(): void {
    this.onReject();
  }

  onAccept(): void {
    this.finish(ConfirmEventType.ACCEPT);
  }

  onReject(): void {
    this.finish(ConfirmEventType.REJECT);
  }

  dismiss(): void {
    this.finish(ConfirmEventType.CANCEL);
  }

  onKeydown(event: KeyboardEvent): void {
    if (cyrIsComposing(event)) {
      return;
    }
    if (event.key === 'Escape') {
      // The key is for this popup, even when it does not close it: a dialog that holds it does not close either.
      event.preventDefault();
      event.stopPropagation();
      if (this.resolvedCloseOnEscape()) {
        this.dismiss();
      }
      return;
    }
    if (event.key === 'Tab') {
      this.trapTabFocus(event);
    }
  }

  private bindConfirmation(confirmation: Confirmation): void {
    const replaced = this.takePending();
    this.pending = new CyrPendingConfirmation(confirmation, this, () => this.closeUnanswered());
    const previousTrigger = this.isOpen() ? this.triggerElement : undefined;
    this.unlinkTrigger(false);

    if (confirmation.target instanceof HTMLElement) {
      this.triggerElement = confirmation.target;
    } else if (previousTrigger !== undefined) {
      // It takes the place of one that has the focus: next to the same element.
      this.triggerElement = previousTrigger;
    } else if (this.document.activeElement instanceof HTMLElement) {
      this.triggerElement = this.document.activeElement;
    }

    this.activeConfirmation.set(confirmation);
    this.session.update((session) => session + 1);
    this.setOpenState(true);
    // The one it replaces is told last, with this one in place: its callback may ask something else.
    replaced?.answer(ConfirmEventType.CANCEL);
  }

  /** Takes out the confirmation on screen, to answer it once the popup is closed or shows another one. */
  private takePending(): CyrPendingConfirmation | undefined {
    const pending = this.pending;
    this.pending = undefined;
    this.activeConfirmation.set(null);
    return pending;
  }

  /** Another component with the same key showed the confirmation too, and it was answered there. */
  private closeUnanswered(): void {
    this.takePending();
    this.hide();
    this.onHide.emit(undefined);
  }

  /** Closes and answers. The answer goes last: with nothing left to clean up, it can open another confirmation. */
  private finish(type: ConfirmEventType): void {
    const pending = this.takePending();
    this.hide();
    pending?.answer(type);
    (type === ConfirmEventType.ACCEPT ? this.confirmed : this.cancelled).emit();
    this.onHide.emit(type);
  }

  private hide(): void {
    this.unlinkTrigger(true);
    this.setOpenState(false);
  }

  private setOpenState(next: boolean): void {
    this.visible.set(next);
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const session = this.session();
    if (this.overlay.attached) {
      if (session === this.mountedSession) {
        this.overlay.update();
        return;
      }
      this.overlay.detach(false);
    }
    const tpl = this.popupPortalTemplate();
    if (tpl === undefined) {
      return;
    }
    this.mountedSession = session;
    if (this.autoZIndex()) {
      this.layerIndex.set(cyrNextLayer());
    }
    this.ensureTrigger();
    this.linkTrigger();

    this.overlay.attach();
    this.onShow.emit();

    queueMicrotask(() => {
      if (!this.isOpen()) {
        return;
      }
      this.applyInitialFocus();
    });
  }

  private unmountPortal(): void {
    if (this.overlay.attached) {
      const focusLost = cyrHoldsFocus(this.portalRootEl, this.document);
      this.overlay.detach(false);
      this.unlinkTrigger(focusLost);
    }
    // Closed from outside (`visible` turned false, the page changed) before it was answered.
    this.takePending()?.answer(ConfirmEventType.CANCEL);
  }

  private ensureTrigger(): void {
    if (this.triggerElement !== undefined) {
      return;
    }
    const conf = this.activeConfirmation();
    if (conf !== null && conf.target instanceof HTMLElement) {
      this.triggerElement = conf.target;
      return;
    }
    const wrapper = this.inlineTriggerRef();
    if (wrapper !== undefined && wrapper.nativeElement.firstElementChild instanceof HTMLElement) {
      const focusable = wrapper.nativeElement.querySelector<HTMLElement>(
        'button, [role="button"], a, input, [tabindex]',
      );
      if (focusable !== null) {
        this.triggerElement = focusable;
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
    trigger.setAttribute('aria-controls', this.popupId);
  }

  private unlinkTrigger(restoreFocus: boolean): void {
    const trigger = this.triggerElement;
    if (trigger === undefined) {
      return;
    }
    if (trigger.getAttribute('aria-controls') === this.popupId) {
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
    const focusPref = this.resolvedDefaultFocus();
    if (focusPref === 'none') {
      panel.focus();
      return;
    }
    if (focusPref === 'accept') {
      const acceptBtn = this.acceptButton();
      if (acceptBtn !== undefined) {
        acceptBtn.focus();
        return;
      }
    }
    if (focusPref === 'reject') {
      const rejectBtn = this.rejectButton();
      if (rejectBtn !== undefined) {
        rejectBtn.focus();
        return;
      }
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


  private resolveButtonVariant(
    props: ConfirmButtonProps | undefined,
    fallback: CyrButtonVariant,
  ): CyrButtonVariant {
    if (props === undefined) {
      return fallback;
    }
    if (props.variant !== undefined) {
      return props.variant;
    }
    if (props.outlined === true) {
      return 'outline';
    }
    if (props.text === true) {
      return 'ghost';
    }
    if (props.link === true) {
      return 'link';
    }
    if (props.severity === 'secondary') {
      return 'secondary';
    }
    if (props.severity === 'danger' || props.severity === 'destructive') {
      return 'destructive';
    }
    return fallback;
  }
}
