import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  PLATFORM_ID,
  TemplateRef,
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
import { CyrConfig } from '../utils/config';
import {
  CyrButtonComponent,
  type CyrButtonSize,
  type CyrButtonVariant,
} from '../button/button.component';
import { type CyrDialogPosition } from '../dialog/dialog.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrIsOnBackdrop } from '../utils/backdrop';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { cyrLockScroll, cyrUnlockScroll } from '../utils/scroll-lock';
import {
  ConfirmEventType,
  type ConfirmButtonProps,
  type ConfirmDialogDefaultFocus,
  type ConfirmDialogHeadlessTemplateContext,
  type ConfirmDialogMessageTemplateContext,
  type Confirmation,
  type MotionOptions,
} from './confirm-dialog.models';
import { ConfirmationService } from './confirmation.service';

interface Unsubscribable {
  unsubscribe(): void;
}

interface DragPoint {
  x: number;
  y: number;
}

interface DragSession {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  originX: number;
  originY: number;
}

let confirmDialogSequence = 0;
let confirmDialogLayerSequence = 1000;

@Component({
  selector: 'cyr-confirm-dialog',
  exportAs: 'cyrConfirmDialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome' },
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    <dialog
      #dialog
      tabindex="-1"
      [id]="dialogId"
      [attr.data-confirm-id]="dialogId"
      [attr.role]="'alertdialog'"
      [attr.aria-modal]="resolvedModal()"
      [attr.aria-labelledby]="ariaLabelledByAttr()"
      [attr.aria-describedby]="ariaDescribedByAttr()"
      [attr.data-position]="resolvedPosition()"
      [attr.data-headless]="isHeadless()"
      [attr.data-motion-disabled]="isMotionDisabled()"
      [attr.data-mask-motion-disabled]="isMaskMotionDisabled()"
      [class]="dialogClasses()"
      [style.z-index]="computedZIndex()"
      [style.transform]="dragTransform()"
      [style.--ui-confirm-duration]="motionDuration()"
      [style.--ui-confirm-easing]="motionEasing()"
      [style.--ui-confirm-mask-duration]="maskMotionDuration()"
      [style.--ui-confirm-mask-easing]="maskMotionEasing()"
      (pointerdown)="onBackdropPress($event)"
      (click)="onBackdropClick($event)"
      (cancel)="onDialogCancel($event)"
      (keydown)="onKeydown($event)"
      (close)="onNativeClose()"
    >
      @if (visible()) {
        @if (headlessTemplate(); as headlessTpl) {
          <ng-container *ngTemplateOutlet="headlessTpl; context: headlessContext()" />
        } @else {
        <div class="flex flex-col gap-ui-4">
          @if (showHeaderRow()) {
            <div
              class="flex items-center justify-between gap-ui-3"
              [class.cursor-move]="draggable()"
              [class.select-none]="draggable()"
              (pointerdown)="onHeaderPointerDown($event)"
              (pointermove)="onHeaderPointerMove($event)"
              (pointerup)="onHeaderPointerUp($event)"
              (pointercancel)="onHeaderPointerUp($event)"
            >
              <div [id]="titleId" class="min-w-0 flex-1">
                @if (headerTemplate(); as headerTpl) {
                  <ng-container *ngTemplateOutlet="headerTpl" />
                } @else if (resolvedHeader(); as hdr) {
                  <h2 class="text-lg font-semibold leading-tight font-theme">{{ hdr }}</h2>
                }
              </div>
              @if (resolvedClosable()) {
                <cyr-button
                  #closeBtn
                  icon="times"
                  [variant]="resolvedCloseVariant()"
                  [size]="resolvedCloseSize()"
                  [disabled]="resolvedCloseDisabled()"
                  [buttonClass]="resolvedCloseClass()"
                  [ariaLabel]="resolvedCloseAriaLabel()"
                  (pressed)="close()"
                />
              }
            </div>
          }

          <div class="flex items-center gap-ui-3">
            @if (iconTemplate(); as iconTpl) {
              <span class="inline-flex shrink-0 text-foreground" aria-hidden="true">
                <ng-container *ngTemplateOutlet="iconTpl" />
              </span>
            } @else if (resolvedIcon(); as icn) {
              <span
                class="inline-flex shrink-0 text-foreground"
                [class.text-destructive]="icn === 'danger' || icn === 'error'"
                aria-hidden="true"
              >
                <cyr-builtin-icon [icon]="icn" sizeClass="size-6" />
              </span>
            }

            <div [id]="messageId" class="min-w-0 flex-1 text-ui text-muted-foreground">
              @if (messageTemplate(); as msgTpl) {
                <ng-container *ngTemplateOutlet="msgTpl; context: messageContext()" />
              } @else if (resolvedMessage(); as msg) {
                <p>{{ msg }}</p>
              }
            </div>
          </div>

          @if (footerTemplate(); as footerTpl) {
            <div class="flex justify-end gap-ui-2">
              <ng-container *ngTemplateOutlet="footerTpl" />
            </div>
          } @else if (resolvedRejectVisible() || resolvedAcceptVisible()) {
            <div class="flex justify-end gap-ui-2">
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
                    <cyr-builtin-icon [icon]="rIcon" />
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
                    <cyr-builtin-icon [icon]="aIcon" />
                  }
                  {{ resolvedAcceptLabel() }}
                </cyr-button>
              }
            </div>
          }
        </div>
        }
      }
    </dialog>
  `,
  styles: `
    @keyframes cyr-confirm-enter {
      from {
        opacity: 0;
        scale: 0.96;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    @keyframes cyr-confirm-mask-enter {
      from {
        opacity: 0;
      }

      to {
        opacity: 1;
      }
    }

    dialog {
      position: fixed;
      width: min(28rem, calc(100vw - 2 * var(--ui-space-6)));
      height: fit-content;
      max-height: calc(100vh - 2 * var(--ui-space-6));
      margin: 0;
      outline: none;
    }

    dialog[open]:not([data-motion-disabled='true']) {
      animation: cyr-confirm-enter var(--ui-confirm-duration, 150ms)
        var(--ui-confirm-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    dialog::backdrop {
      background: rgb(0 0 0 / 42%);
    }

    dialog[open]:not([data-mask-motion-disabled='true'])::backdrop {
      animation: cyr-confirm-mask-enter var(--ui-confirm-mask-duration, 150ms)
        var(--ui-confirm-mask-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    dialog[data-headless='true'] {
      width: fit-content;
      max-width: calc(100vw - 2 * var(--ui-space-6));
      padding: 0;
      border: 0;
      background: transparent;
      box-shadow: none;
      overflow: visible;
    }

    dialog[data-position='center'] {
      inset: 0;
      margin: auto;
    }

    dialog[data-position='top'] {
      top: var(--ui-space-6);
      right: auto;
      bottom: auto;
      left: 50%;
      translate: -50% 0;
    }

    dialog[data-position='bottom'] {
      top: auto;
      right: auto;
      bottom: var(--ui-space-6);
      left: 50%;
      translate: -50% 0;
    }

    dialog[data-position='left'] {
      top: 50%;
      right: auto;
      bottom: auto;
      left: var(--ui-space-6);
      translate: 0 -50%;
    }

    dialog[data-position='right'] {
      top: 50%;
      right: var(--ui-space-6);
      bottom: auto;
      left: auto;
      translate: 0 -50%;
    }

    dialog[data-position='topleft'] {
      top: var(--ui-space-6);
      right: auto;
      bottom: auto;
      left: var(--ui-space-6);
    }

    dialog[data-position='topright'] {
      top: var(--ui-space-6);
      right: var(--ui-space-6);
      bottom: auto;
      left: auto;
    }

    dialog[data-position='bottomleft'] {
      top: auto;
      right: auto;
      bottom: var(--ui-space-6);
      left: var(--ui-space-6);
    }

    dialog[data-position='bottomright'] {
      top: auto;
      right: var(--ui-space-6);
      bottom: var(--ui-space-6);
      left: auto;
    }

    @media (prefers-reduced-motion: reduce) {
      dialog[open],
      dialog[open]::backdrop {
        animation: none;
      }
    }
  `,
})
export class CyrConfirmDialogComponent {
  readonly header = input<string | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly message = input<string | undefined>(undefined);
  readonly acceptIcon = input<string | undefined>(undefined);
  readonly acceptLabel = input<string | undefined>(undefined);
  readonly closeAriaLabel = input<string | undefined>(undefined);
  readonly acceptAriaLabel = input<string | undefined>(undefined);
  readonly acceptVisible = input(true, { transform: booleanAttribute });
  readonly rejectIcon = input<string | undefined>(undefined);
  readonly rejectLabel = input<string | undefined>(undefined);
  readonly rejectAriaLabel = input<string | undefined>(undefined);
  readonly rejectVisible = input(true, { transform: booleanAttribute });
  readonly acceptButtonClass = input<string | undefined>(undefined);
  readonly rejectButtonClass = input<string | undefined>(undefined);
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissableMask = input<boolean | undefined>(undefined);
  readonly blockScroll = input(true, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  readonly key = input<string | undefined>(undefined);
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly maskMotionOptions = input<MotionOptions | undefined>(undefined);
  readonly focusTrap = input(true, { transform: booleanAttribute });
  readonly defaultFocus = input<ConfirmDialogDefaultFocus>('accept');
  readonly breakpoints = input<Record<string, string> | undefined>(undefined);
  readonly modal = input(true, { transform: booleanAttribute });
  readonly visible = model(false);
  readonly position = input<CyrDialogPosition>('center');
  readonly draggable = input(true, { transform: booleanAttribute });

  readonly onHide = output<ConfirmEventType | undefined>();

  readonly headerTemplate = contentChild<TemplateRef<void>>('header');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly rejectIconTemplate = contentChild<TemplateRef<void>>('rejecticon');
  readonly acceptIconTemplate = contentChild<TemplateRef<void>>('accepticon');
  readonly messageTemplate = contentChild<TemplateRef<ConfirmDialogMessageTemplateContext>>('message');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly headlessTemplate = contentChild<TemplateRef<ConfirmDialogHeadlessTemplateContext>>('headless');

  private readonly dialogElement = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly closeButton = viewChild<CyrButtonComponent>('closeBtn');
  private readonly rejectButton = viewChild<CyrButtonComponent>('rejectBtn');
  private readonly acceptButton = viewChild<CyrButtonComponent>('acceptBtn');

  private readonly confirmationService = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++confirmDialogSequence;
  readonly dialogId = `cyr-confirm-dialog-${this.instanceId}`;
  readonly titleId = `${this.dialogId}-title`;
  readonly messageId = `${this.dialogId}-message`;

  private readonly activeConfirmation = signal<Confirmation | null>(null);
  private readonly layerIndex = signal(confirmDialogLayerSequence);
  private readonly dragOffset = signal<DragPoint>({ x: 0, y: 0 });

  private acceptSub: Unsubscribable | undefined;
  private rejectSub: Unsubscribable | undefined;
  private triggerElement: HTMLElement | undefined;
  private scrollBlocked = false;
  private breakpointStyleEl: HTMLStyleElement | undefined;
  private dragSession: DragSession | undefined;

  readonly isHeadless = computed(() => this.headlessTemplate() !== undefined);

  readonly resolvedHeader = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.header !== undefined) {
      return conf.header;
    }
    return this.header();
  });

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

  readonly resolvedPosition = computed<CyrDialogPosition>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.position !== undefined) {
      return conf.position;
    }
    return this.position();
  });

  readonly resolvedModal = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.modal !== undefined) {
      return conf.modal;
    }
    return this.modal();
  });

  readonly resolvedClosable = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closable !== undefined) {
      return conf.closable;
    }
    return this.closable();
  });

  readonly resolvedCloseOnEscape = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closeOnEscape !== undefined) {
      return conf.closeOnEscape;
    }
    return this.closeOnEscape();
  });

  readonly resolvedDismissableMask = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.dismissableMask !== undefined) {
      return conf.dismissableMask;
    }
    const mask = this.dismissableMask();
    if (mask !== undefined) {
      return mask;
    }
    return false;
  });

  readonly resolvedBlockScroll = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.blockScroll !== undefined) {
      return conf.blockScroll;
    }
    return this.blockScroll();
  });

  readonly resolvedDefaultFocus = computed<ConfirmDialogDefaultFocus>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.defaultFocus !== undefined) {
      return conf.defaultFocus;
    }
    return this.defaultFocus();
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
    const label = this.acceptLabel();
    if (label !== undefined) {
      return label;
    }
    if (conf !== null && conf.acceptButtonProps !== undefined && conf.acceptButtonProps.label !== undefined) {
      return conf.acceptButtonProps.label;
    }
    return this.texts().common.confirm;
  });

  readonly resolvedRejectLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectLabel !== undefined) {
      return conf.rejectLabel;
    }
    const label = this.rejectLabel();
    if (label !== undefined) {
      return label;
    }
    if (conf !== null && conf.rejectButtonProps !== undefined && conf.rejectButtonProps.label !== undefined) {
      return conf.rejectButtonProps.label;
    }
    return this.texts().common.cancel;
  });

  readonly resolvedAcceptIcon = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptIcon !== undefined) {
      return conf.acceptIcon;
    }
    const icon = this.acceptIcon();
    if (icon !== undefined) {
      return icon;
    }
    if (conf !== null && conf.acceptButtonProps !== undefined) {
      return conf.acceptButtonProps.icon;
    }
    return undefined;
  });

  readonly resolvedRejectIcon = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectIcon !== undefined) {
      return conf.rejectIcon;
    }
    const icon = this.rejectIcon();
    if (icon !== undefined) {
      return icon;
    }
    if (conf !== null && conf.rejectButtonProps !== undefined) {
      return conf.rejectButtonProps.icon;
    }
    return undefined;
  });

  readonly resolvedAcceptAriaLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptAriaLabel !== undefined) {
      return conf.acceptAriaLabel;
    }
    const aria = this.acceptAriaLabel();
    if (aria !== undefined) {
      return aria;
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
    const aria = this.rejectAriaLabel();
    if (aria !== undefined) {
      return aria;
    }
    if (conf !== null && conf.rejectButtonProps !== undefined) {
      return conf.rejectButtonProps.ariaLabel;
    }
    return undefined;
  });

  readonly resolvedCloseAriaLabel = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closeAriaLabel !== undefined) {
      return conf.closeAriaLabel;
    }
    const aria = this.closeAriaLabel();
    if (aria !== undefined) {
      return aria;
    }
    if (conf !== null && conf.closeButtonProps !== undefined && conf.closeButtonProps.ariaLabel !== undefined) {
      return conf.closeButtonProps.ariaLabel;
    }
    return this.texts().common.close;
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

  readonly resolvedCloseVariant = computed<CyrButtonVariant>(() => {
    const conf = this.activeConfirmation();
    if (conf === null) {
      return 'ghost';
    }
    return this.resolveButtonVariant(conf.closeButtonProps, 'ghost');
  });

  private readonly cyrConfig = inject(CyrConfig);

  readonly resolvedAcceptSize = computed<CyrButtonSize>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptButtonProps !== undefined && conf.acceptButtonProps.size !== undefined) {
      return conf.acceptButtonProps.size;
    }
    return this.cyrConfig.size();
  });

  readonly resolvedRejectSize = computed<CyrButtonSize>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectButtonProps !== undefined && conf.rejectButtonProps.size !== undefined) {
      return conf.rejectButtonProps.size;
    }
    return this.cyrConfig.size();
  });

  readonly resolvedCloseSize = computed<CyrButtonSize>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closeButtonProps !== undefined && conf.closeButtonProps.size !== undefined) {
      return conf.closeButtonProps.size;
    }
    return 'icon';
  });

  readonly resolvedAcceptDisabled = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptButtonProps !== undefined && conf.acceptButtonProps.disabled !== undefined) {
      return conf.acceptButtonProps.disabled;
    }
    return false;
  });

  readonly resolvedRejectDisabled = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectButtonProps !== undefined && conf.rejectButtonProps.disabled !== undefined) {
      return conf.rejectButtonProps.disabled;
    }
    return false;
  });

  readonly resolvedCloseDisabled = computed(() => {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.closeButtonProps !== undefined && conf.closeButtonProps.disabled !== undefined) {
      return conf.closeButtonProps.disabled;
    }
    return false;
  });

  readonly resolvedAcceptClass = computed(() => {
    const conf = this.activeConfirmation();
    const fromConf = this.confirmationAcceptClass(conf);
    const fromProps = this.buttonPropsClass(conf, 'accept');
    return cn(this.acceptButtonClass(), fromConf, fromProps);
  });

  readonly resolvedRejectClass = computed(() => {
    const conf = this.activeConfirmation();
    const fromConf = this.confirmationRejectClass(conf);
    const fromProps = this.buttonPropsClass(conf, 'reject');
    return cn(this.rejectButtonClass(), fromConf, fromProps);
  });

  readonly resolvedCloseClass = computed(() => {
    const conf = this.activeConfirmation();
    return cn(this.buttonPropsClass(conf, 'close'));
  });

  readonly showHeaderRow = computed(() => {
    if (this.headerTemplate() !== undefined) {
      return true;
    }
    if (this.resolvedHeader() !== undefined) {
      return true;
    }
    return this.resolvedClosable();
  });

  readonly ariaLabelledByAttr = computed(() => {
    if (this.isHeadless()) {
      return null;
    }
    if (this.headerTemplate() !== undefined || this.resolvedHeader() !== undefined) {
      return this.titleId;
    }
    return null;
  });

  readonly ariaDescribedByAttr = computed(() => {
    if (this.isHeadless()) {
      return null;
    }
    if (this.messageTemplate() !== undefined || this.resolvedMessage() !== undefined) {
      return this.messageId;
    }
    return null;
  });

  readonly dialogClasses = computed(() => {
    const motion = this.motionOptions();
    let enterClass = '';
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    if (this.isHeadless()) {
      return cn('text-card-foreground', enterClass);
    }
    return cn(
      'rounded-md border border-border bg-card p-ui-6 text-card-foreground shadow-lg',
      enterClass,
    );
  });

  readonly computedZIndex = computed(() => {
    if (this.autoZIndex()) {
      return this.baseZIndex() + this.layerIndex();
    }
    if (this.baseZIndex() > 0) {
      return this.baseZIndex();
    }
    return null;
  });

  readonly dragTransform = computed(() => {
    const offset = this.dragOffset();
    if (offset.x === 0 && offset.y === 0) {
      return null;
    }
    return `translate3d(${offset.x}px, ${offset.y}px, 0)`;
  });

  readonly isMotionDisabled = computed(() => {
    const motion = this.motionOptions();
    if (motion === undefined) {
      return false;
    }
    return motion.disabled === true;
  });

  readonly isMaskMotionDisabled = computed(() => {
    const motion = this.maskMotionOptions();
    if (motion === undefined) {
      return false;
    }
    return motion.disabled === true;
  });

  readonly motionDuration = computed(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });

  readonly motionEasing = computed(() => {
    const motion = this.motionOptions();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly maskMotionDuration = computed(() => {
    const motion = this.maskMotionOptions();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });

  readonly maskMotionEasing = computed(() => {
    const motion = this.maskMotionOptions();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly templateConfirmation = computed<Confirmation>(() => {
    const conf = this.activeConfirmation();
    if (conf !== null) {
      return conf;
    }
    return {
      header: this.header(),
      message: this.message(),
      icon: this.icon(),
      position: this.position(),
      modal: this.modal(),
      closable: this.closable(),
    };
  });

  readonly messageContext = computed<ConfirmDialogMessageTemplateContext>(() => ({
    $implicit: this.templateConfirmation(),
  }));

  readonly headlessContext = computed<ConfirmDialogHeadlessTemplateContext>(() => ({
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
          if (this.visible() && this.activeConfirmation() !== null) {
            this.hide(undefined);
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
      if (this.visible() && this.activeConfirmation() !== null) {
        this.onAccept();
      }
    });

    this.destroyRef.onDestroy(() => {
      requireSub.unsubscribe();
      acceptServiceSub.unsubscribe();
      this.cleanupConfirmationSubscriptions();
      this.releaseBodyScroll();
      this.unlinkTrigger(false);
      this.removeBreakpointStyle();
    });

    effect(() => {
      this.syncBreakpointStyle(this.breakpoints());
    });

    effect(() => {
      const dialogRef = this.dialogElement();
      if (dialogRef === undefined) {
        return;
      }
      const element = dialogRef.nativeElement;
      if (this.visible()) {
        this.openNativeDialog(element);
        return;
      }
      this.closeNativeDialog(element);
    });
  }

  accept(): void {
    this.onAccept();
  }

  reject(): void {
    this.onReject();
  }

  onAccept(): void {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.acceptEvent !== undefined) {
      conf.acceptEvent.emit();
    }
    this.hide(ConfirmEventType.ACCEPT);
  }

  onReject(): void {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectEvent !== undefined) {
      conf.rejectEvent.emit(ConfirmEventType.REJECT);
    }
    this.hide(ConfirmEventType.REJECT);
  }

  close(): void {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.rejectEvent !== undefined) {
      conf.rejectEvent.emit(ConfirmEventType.CANCEL);
    }
    this.hide(ConfirmEventType.CANCEL);
  }

  /** Whether the press of the current click started on the dimmed area. */
  private backdropPressed = false;

  onBackdropPress(event: PointerEvent): void {
    this.backdropPressed = cyrIsOnBackdrop(event, event.currentTarget as HTMLElement);
  }

  onBackdropClick(event: MouseEvent): void {
    // The dialog element is also the target of a click on its own padding, and of a drag that starts
    // inside (selecting text) and ends outside: only a press and a release on the dimmed area close it.
    const pressed = this.backdropPressed;
    this.backdropPressed = false;
    if (!pressed || !cyrIsOnBackdrop(event, event.currentTarget as HTMLElement)) {
      return;
    }
    if (!this.resolvedDismissableMask()) {
      return;
    }
    this.close();
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    if (!this.resolvedCloseOnEscape()) {
      return;
    }
    this.close();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      // The key is for this dialog: a dialog that holds it does not close too.
      event.stopPropagation();
      if (!this.resolvedCloseOnEscape()) {
        return;
      }
      this.close();
      return;
    }
    if (event.key === 'Tab' && this.focusTrap()) {
      this.trapTabFocus(event);
    }
  }

  onNativeClose(): void {
    if (!this.visible()) {
      return;
    }
    this.close();
  }

  onHeaderPointerDown(event: PointerEvent): void {
    if (!this.draggable()) {
      return;
    }
    if (event.button !== 0) {
      return;
    }
    if (
      event.target instanceof Element &&
      event.target.closest('button, a, input, textarea, select') !== null
    ) {
      return;
    }
    if (!(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    const current = this.dragOffset();
    event.currentTarget.setPointerCapture(event.pointerId);
    this.dragSession = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      originX: current.x,
      originY: current.y,
    };
  }

  onHeaderPointerMove(event: PointerEvent): void {
    const session = this.dragSession;
    if (session === undefined || session.pointerId !== event.pointerId) {
      return;
    }
    this.dragOffset.set({
      x: session.originX + (event.clientX - session.pointerX),
      y: session.originY + (event.clientY - session.pointerY),
    });
  }

  onHeaderPointerUp(event: PointerEvent): void {
    const session = this.dragSession;
    if (session === undefined || session.pointerId !== event.pointerId) {
      return;
    }
    if (
      event.currentTarget instanceof HTMLElement &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    this.dragSession = undefined;
  }

  private bindConfirmation(confirmation: Confirmation): void {
    this.cleanupConfirmationSubscriptions();
    this.unlinkTrigger(false);

    if (confirmation.accept !== undefined) {
      const acceptCallback = confirmation.accept;
      const acceptEmitter = new EventEmitter<void>();
      confirmation.acceptEvent = acceptEmitter;
      this.acceptSub = acceptEmitter.subscribe(() => {
        acceptCallback();
      });
    }

    if (confirmation.reject !== undefined) {
      const rejectCallback = confirmation.reject;
      const rejectEmitter = new EventEmitter<ConfirmEventType>();
      confirmation.rejectEvent = rejectEmitter;
      this.rejectSub = rejectEmitter.subscribe((eventType: ConfirmEventType) => {
        rejectCallback(eventType);
      });
    }

    this.dragOffset.set({ x: 0, y: 0 });
    this.activeConfirmation.set(confirmation);
    this.visible.set(true);
  }

  private hide(type: ConfirmEventType | undefined): void {
    const dialogRef = this.dialogElement();
    if (dialogRef !== undefined && dialogRef.nativeElement.open) {
      dialogRef.nativeElement.close();
    }
    this.onHide.emit(type);
    this.cleanupConfirmationSubscriptions();
    this.activeConfirmation.set(null);
    this.dragOffset.set({ x: 0, y: 0 });
    this.releaseBodyScroll();
    this.unlinkTrigger(true);
    this.visible.set(false);
  }

  private openNativeDialog(element: HTMLDialogElement): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autoZIndex()) {
      confirmDialogLayerSequence += 1;
      this.layerIndex.set(confirmDialogLayerSequence);
    }
    this.linkTrigger();
    if (this.resolvedBlockScroll()) {
      this.lockBodyScroll();
    }
    if (!element.open) {
      if (this.resolvedModal()) {
        element.showModal();
      } else {
        element.show();
      }
    }
    queueMicrotask(() => {
      if (!this.visible()) {
        return;
      }
      this.applyInitialFocus(element);
    });
  }

  private closeNativeDialog(element: HTMLDialogElement): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (element.open) {
      element.close();
    }
    this.releaseBodyScroll();
    this.unlinkTrigger(true);
    this.cleanupConfirmationSubscriptions();
    this.activeConfirmation.set(null);
    this.dragOffset.set({ x: 0, y: 0 });
  }

  private applyInitialFocus(dialog: HTMLDialogElement): void {
    const target = this.resolvedDefaultFocus();
    if (target === 'none') {
      dialog.focus();
      return;
    }
    if (target === 'accept') {
      const acceptBtn = this.acceptButton();
      if (acceptBtn !== undefined) {
        acceptBtn.focus();
        return;
      }
    }
    if (target === 'reject') {
      const rejectBtn = this.rejectButton();
      if (rejectBtn !== undefined) {
        rejectBtn.focus();
        return;
      }
    }
    if (target === 'close') {
      const closeBtn = this.closeButton();
      if (closeBtn !== undefined) {
        closeBtn.focus();
        return;
      }
    }
    const fallbackFocusable = this.focusableElements(dialog)[0];
    if (fallbackFocusable !== undefined) {
      fallbackFocusable.focus();
      return;
    }
    dialog.focus();
  }

  private trapTabFocus(event: KeyboardEvent): void {
    const dialogRef = this.dialogElement();
    if (dialogRef === undefined) {
      return;
    }
    const focusables = this.focusableElements(dialogRef.nativeElement);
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

  private linkTrigger(): void {
    const conf = this.activeConfirmation();
    if (conf !== null && conf.target instanceof HTMLElement) {
      this.triggerElement = conf.target;
      this.triggerElement.setAttribute('aria-expanded', 'true');
      this.triggerElement.setAttribute('aria-controls', this.dialogId);
      return;
    }
    if (this.document.activeElement instanceof HTMLElement) {
      this.triggerElement = this.document.activeElement;
    }
  }

  private unlinkTrigger(restoreFocus: boolean): void {
    const trigger = this.triggerElement;
    if (trigger === undefined) {
      return;
    }
    if (trigger.getAttribute('aria-controls') === this.dialogId) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-controls');
    }
    if (restoreFocus && trigger.isConnected) {
      trigger.focus();
    }
    this.triggerElement = undefined;
  }

  // The lock is shared by every dialog and drawer: the page scrolls again when the last one closes,
  // whatever the order they close in.
  private lockBodyScroll(): void {
    if (this.scrollBlocked) {
      return;
    }
    cyrLockScroll(this.document);
    this.scrollBlocked = true;
  }

  private releaseBodyScroll(): void {
    if (!this.scrollBlocked) {
      return;
    }
    cyrUnlockScroll(this.document);
    this.scrollBlocked = false;
  }

  private syncBreakpointStyle(breakpoints: Record<string, string> | undefined): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (breakpoints === undefined) {
      this.removeBreakpointStyle();
      return;
    }
    const entries = Object.entries(breakpoints);
    if (entries.length === 0) {
      this.removeBreakpointStyle();
      return;
    }
    let styleEl = this.breakpointStyleEl;
    if (styleEl === undefined) {
      styleEl = this.document.createElement('style');
      this.document.head.appendChild(styleEl);
      this.breakpointStyleEl = styleEl;
    }
    let css = '';
    for (const [maxWidth, dialogWidth] of entries) {
      css += `@media screen and (max-width: ${maxWidth}) { dialog[data-confirm-id="${this.dialogId}"] { width: ${dialogWidth}; } }\n`;
    }
    styleEl.textContent = css;
  }

  private removeBreakpointStyle(): void {
    if (this.breakpointStyleEl === undefined) {
      return;
    }
    this.breakpointStyleEl.remove();
    this.breakpointStyleEl = undefined;
  }

  private cleanupConfirmationSubscriptions(): void {
    if (this.acceptSub !== undefined) {
      this.acceptSub.unsubscribe();
      this.acceptSub = undefined;
    }
    if (this.rejectSub !== undefined) {
      this.rejectSub.unsubscribe();
      this.rejectSub = undefined;
    }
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

  private confirmationAcceptClass(conf: Confirmation | null): string | undefined {
    if (conf === null) {
      return undefined;
    }
    return conf.acceptButtonClass;
  }

  private confirmationRejectClass(conf: Confirmation | null): string | undefined {
    if (conf === null) {
      return undefined;
    }
    return conf.rejectButtonClass;
  }

  private buttonPropsClass(
    conf: Confirmation | null,
    kind: 'accept' | 'reject' | 'close',
  ): string | undefined {
    if (conf === null) {
      return undefined;
    }
    if (kind === 'accept' && conf.acceptButtonProps !== undefined) {
      return conf.acceptButtonProps.buttonClass;
    }
    if (kind === 'reject' && conf.rejectButtonProps !== undefined) {
      return conf.rejectButtonProps.buttonClass;
    }
    if (kind === 'close' && conf.closeButtonProps !== undefined) {
      return conf.closeButtonProps.buttonClass;
    }
    return undefined;
  }
}
