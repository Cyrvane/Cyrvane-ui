import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
import { CyrButtonComponent } from '../button/button.component';
import { type ButtonProps } from '../button/button.models';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrTabbableElements } from '../focus-trap/focus-trap.directive';
import { cyrIsComposing, cyrTrackModal } from '../overlay/modal-stack';
import { cyrHoldsFocus, cyrLinkOverlay, cyrNextLayer, cyrReturnFocus } from '../overlay/overlay';
import { cyrIsOnBackdrop } from '../utils/backdrop';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';
import { cyrLockScroll, cyrUnlockScroll } from '../utils/scroll-lock';
import {
  type DialogContentTemplateContext,
  type DialogHeaderTemplateContext,
  type DialogHeadlessTemplateContext,
  type DialogMaximizeEvent,
  type CyrDialogPosition,
} from './dialog.models';

export type { CyrDialogPosition };

interface DialogPoint {
  x: number;
  y: number;
}

interface DialogSize {
  width: number;
  height: number;
}

interface DialogDragSession {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  originX: number;
  originY: number;
  rectLeft: number;
  rectTop: number;
  rectWidth: number;
  rectHeight: number;
}

interface DialogResizeSession {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  startWidth: number;
  startHeight: number;
  rectLeft: number;
  rectTop: number;
}

let dialogSequence = 0;

@Component({
  selector: 'cyr-dialog',
  exportAs: 'cyrDialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cyr-chrome' },
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    <dialog
      #dialog
      tabindex="-1"
      [id]="dialogId"
      [attr.data-dialog-id]="dialogId"
      [attr.role]="resolvedRole()"
      [attr.aria-modal]="modal()"
      [attr.aria-labelledby]="ariaLabelledByAttr()"
      [attr.aria-describedby]="describedByAttr()"
      [attr.dir]="dirAttr()"
      [attr.data-position]="resolvedPosition()"
      [attr.data-maximized]="maximized()"
      [attr.data-headless]="isHeadless()"
      [attr.data-motion-disabled]="isMotionDisabled()"
      [attr.data-mask-motion-disabled]="isMaskMotionDisabled()"
      [attr.closedby]="closedBy()"
      [class]="dialogClasses()"
      [style.z-index]="computedZIndex()"
      [style.--ui-dialog-x]="dragX()"
      [style.--ui-dialog-y]="dragY()"
      [style.width]="activeWidth()"
      [style.height]="activeHeight()"
      [style.--ui-dialog-duration]="motionDuration()"
      [style.--ui-dialog-easing]="motionEasing()"
      [style.--ui-dialog-mask-duration]="maskMotionDuration()"
      [style.--ui-dialog-mask-easing]="maskMotionEasing()"
      (pointerdown)="onBackdropPress($event)"
      (click)="onBackdrop($event)"
      (cancel)="onDialogCancel($event)"
      (keydown)="onKeydown($event)"
      (close)="handleClose()"
    >
      @if (headlessTemplate(); as headlessTpl) {
        <ng-container *ngTemplateOutlet="headlessTpl; context: templateContext()" />
      } @else {
        <div class="flex min-h-0 flex-1 flex-col gap-ui-4">
          @if (shouldShowHeader()) {
            <div
              class="flex shrink-0 items-center justify-between gap-ui-3"
              [class.cursor-move]="canDrag()"
              [class.select-none]="canDrag()"
              (pointerdown)="onHeaderPointerDown($event)"
              (pointermove)="onHeaderPointerMove($event)"
              (pointerup)="onHeaderPointerUp($event)"
              (pointercancel)="onHeaderPointerUp($event)"
            >
              <div [id]="titleId" class="min-w-0 flex-1">
                @if (headerTemplate(); as headerTpl) {
                  <ng-container *ngTemplateOutlet="headerTpl; context: headerContext()" />
                } @else if (header(); as hdr) {
                  <h2 class="text-lg font-semibold leading-tight font-theme">{{ hdr }}</h2>
                }
              </div>

              <div class="flex shrink-0 items-center gap-ui-1">
                @if (maximizable()) {
                  <cyr-button
                    variant="ghost"
                    size="icon"
                    [buttonProps]="maximizeButtonProps()"
                    [ariaLabel]="maximizeAriaLabel()"
                    (pressed)="toggleMaximize()"
                  >
                    @if (maximized()) {
                      @if (minimizeIconTemplate(); as minTpl) {
                        <ng-container *ngTemplateOutlet="minTpl" />
                      } @else {
                        <cyr-builtin-icon [icon]="minimizeIcon()" fallback="minimize" />
                      }
                    } @else {
                      @if (maximizeIconTemplate(); as maxTpl) {
                        <ng-container *ngTemplateOutlet="maxTpl" />
                      } @else {
                        <cyr-builtin-icon [icon]="maximizeIcon()" fallback="maximize" />
                      }
                    }
                  </cyr-button>
                }

                @if (closable()) {
                  <cyr-button
                    #closeBtn
                    variant="ghost"
                    size="icon"
                    [buttonProps]="closeButtonProps()"
                    [tabindex]="parsedCloseTabindex()"
                    [ariaLabel]="resolvedCloseAriaLabel()"
                    (pressed)="close()"
                  >
                    @if (closeIconTemplate(); as clsTpl) {
                      <ng-container *ngTemplateOutlet="clsTpl" />
                    } @else {
                      <cyr-builtin-icon [icon]="closeIcon()" fallback="times" />
                    }
                  </cyr-button>
                }
              </div>
            </div>
          }

          <div class="-m-1 min-h-0 flex-1 overflow-auto p-1">
            @if (contentTemplate(); as contentTpl) {
              <ng-container *ngTemplateOutlet="contentTpl; context: contentContext()" />
            } @else {
              <ng-content />
            }
          </div>

          @if (footerTemplate(); as footerTpl) {
            <div class="flex shrink-0 justify-end gap-ui-2">
              <ng-container *ngTemplateOutlet="footerTpl" />
            </div>
          }
        </div>

        @if (canResize()) {
          <div
            aria-hidden="true"
            class="absolute right-1 bottom-1 size-4 cursor-nwse-resize select-none opacity-60 hover:opacity-100"
            (pointerdown)="onResizePointerDown($event)"
            (pointermove)="onResizePointerMove($event)"
            (pointerup)="onResizePointerUp($event)"
            (pointercancel)="onResizePointerUp($event)"
          >
            <svg class="size-4 text-muted-foreground" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <line x1="14" y1="6" x2="6" y2="14" />
              <line x1="14" y1="10" x2="10" y2="14" />
            </svg>
          </div>
        }
      }
    </dialog>
  `,
  styles: `
    @keyframes cyr-dialog-enter {
      from {
        opacity: 0;
        scale: 0.96;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    @keyframes cyr-dialog-mask-enter {
      from {
        opacity: 0;
      }

      to {
        opacity: 1;
      }
    }

    /*
     * Centered with margins and dragged with its offsets, never with translate or transform: those would make
     * it hold (and, with its hidden overflow, clip) the floating panels of the fields inside it.
     */
    dialog {
      position: fixed;
      width: min(32rem, calc(100vw - 2 * var(--ui-space-6)));
      height: fit-content;
      max-height: calc(100vh - 2 * var(--ui-space-6));
      margin: 0;
      outline: none;
    }

    /* A column: when the dialog reaches its maximum height only the content scrolls; the header and footer stay. */
    dialog[open]:not([data-headless='true']) {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    dialog[open]:not([data-motion-disabled='true']) {
      animation: cyr-dialog-enter var(--ui-dialog-duration, 150ms)
        var(--ui-dialog-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    dialog::backdrop {
      background: rgb(0 0 0 / 40%);
    }

    dialog[open]:not([data-mask-motion-disabled='true'])::backdrop {
      animation: cyr-dialog-mask-enter var(--ui-dialog-mask-duration, 150ms)
        var(--ui-dialog-mask-easing, cubic-bezier(0, 0, 0.2, 1));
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

    dialog[data-position='center'],
    dialog[data-position='top'],
    dialog[data-position='bottom'] {
      right: calc(-1 * var(--ui-dialog-x, 0px));
      left: var(--ui-dialog-x, 0px);
      margin-inline: auto;
    }

    dialog[data-position='center'],
    dialog[data-position='left'],
    dialog[data-position='right'] {
      top: var(--ui-dialog-y, 0px);
      bottom: calc(-1 * var(--ui-dialog-y, 0px));
      margin-block: auto;
    }

    dialog[data-position^='top'] {
      top: calc(var(--ui-space-6) + var(--ui-dialog-y, 0px));
      bottom: auto;
    }

    dialog[data-position^='bottom'] {
      top: auto;
      bottom: calc(var(--ui-space-6) - var(--ui-dialog-y, 0px));
    }

    dialog[data-position$='left'] {
      right: auto;
      left: calc(var(--ui-space-6) + var(--ui-dialog-x, 0px));
    }

    dialog[data-position$='right'] {
      right: calc(var(--ui-space-6) - var(--ui-dialog-x, 0px));
      left: auto;
    }

    dialog[data-maximized='true'] {
      inset: 0;
      width: 100vw;
      max-width: 100vw;
      height: 100vh;
      max-height: 100vh;
      margin: 0;
      border-radius: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      dialog[open],
      dialog[open]::backdrop {
        animation: none;
      }
    }
  `,
})
export class CyrDialogComponent {
  readonly visible = model(false);
  readonly header = input<string | undefined>(undefined);
  /** CSS width of the dialog, such as '48rem'. It never exceeds the viewport. Defaults to 32rem. */
  readonly width = input<string | undefined>(undefined);
  readonly draggable = input(false, { transform: booleanAttribute });
  readonly resizable = input(false, { transform: booleanAttribute });
  readonly modal = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  readonly rtl = input(false, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  /**
   * Asked before the dialog closes from inside (Escape, its close button, a click outside): false,
   * or a promise of false, keeps it open. A form with unsaved changes asks the user here.
   */
  readonly closeGuard = input<(() => boolean | Promise<boolean>) | undefined>(undefined);
  readonly breakpoints = input<Record<string, string> | undefined>(undefined);
  readonly showHeader = input(true, { transform: booleanAttribute });
  readonly blockScroll = input(true, { transform: booleanAttribute });
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly minX = input(0, { transform: numberAttribute });
  readonly minY = input(0, { transform: numberAttribute });
  readonly focusOnShow = input(true, { transform: booleanAttribute });
  readonly maximizable = input(false, { transform: booleanAttribute });
  readonly keepInViewport = input(true, { transform: booleanAttribute });
  readonly focusTrap = input(true, { transform: booleanAttribute });
  readonly maskMotionOptions = input<MotionOptions | undefined>(undefined);
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly closeIcon = input<string | undefined>(undefined);
  readonly closeAriaLabel = input<string | undefined>(undefined);
  readonly closeTabindex = input<string>('0');
  readonly minimizeIcon = input<string | undefined>(undefined);
  readonly maximizeIcon = input<string | undefined>(undefined);
  readonly closeButtonProps = input<ButtonProps | undefined>(undefined);
  readonly maximizeButtonProps = input<ButtonProps | undefined>(undefined);
  readonly position = input<CyrDialogPosition | undefined>('center');
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly dialogRole = input<'dialog' | 'alertdialog'>('dialog');
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);

  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onResizeInit = output<MouseEvent>();
  readonly onResizeEnd = output<MouseEvent>();
  readonly onDragStart = output<MouseEvent>();
  readonly onDragEnd = output<MouseEvent>();
  readonly onMaximize = output<DialogMaximizeEvent>();

  readonly headerTemplate = contentChild<TemplateRef<DialogHeaderTemplateContext>>('header');
  readonly contentTemplate = contentChild<TemplateRef<DialogContentTemplateContext>>('content');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly closeIconTemplate = contentChild<TemplateRef<void>>('closeicon');
  readonly maximizeIconTemplate = contentChild<TemplateRef<void>>('maximizeicon');
  readonly minimizeIconTemplate = contentChild<TemplateRef<void>>('minimizeicon');
  readonly headlessTemplate = contentChild<TemplateRef<DialogHeadlessTemplateContext>>('headless');

  private readonly dialogElement = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly closeButton = viewChild<CyrButtonComponent>('closeBtn');

  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++dialogSequence;
  readonly dialogId = `cyr-dialog-${this.instanceId}`;
  readonly titleId = `${this.dialogId}-title`;

  readonly maximized = signal(false);
  private readonly layerIndex = signal(1000);
  private readonly dragOffset = signal<DialogPoint>({ x: 0, y: 0 });
  private readonly customSize = signal<DialogSize | null>(null);

  private dragSession: DialogDragSession | undefined;
  private resizeSession: DialogResizeSession | undefined;
  private breakpointStyleEl: HTMLStyleElement | undefined;
  private scrollBlocked = false;
  /** Whether it is open for the page: from when it opens until it closes here, not when the browser tells it. */
  private wasOpen = false;
  private triggerElement: HTMLElement | undefined;
  private untrackModal: (() => void) | undefined;
  /** Closed by the browser against `closeOnEscape` or `closeGuard`, with the element that had the focus. */
  private forcedClose: { focused: Element | null } | undefined;

  readonly isOpen = computed(() => this.visible());

  readonly isHeadless = computed(() => this.headlessTemplate() !== undefined);
  readonly canDrag = computed(() => this.draggable() && !this.maximized());
  readonly canResize = computed(() => this.resizable() && !this.maximized() && !this.isHeadless());

  readonly resolvedPosition = computed<CyrDialogPosition>(() => {
    const pos = this.position();
    if (pos !== undefined) {
      return pos;
    }
    return 'center';
  });

  readonly resolvedRole = computed<string>(() => this.dialogRole());

  readonly dirAttr = computed<string | null>(() => {
    if (this.rtl()) {
      return 'rtl';
    }
    return null;
  });

  readonly shouldShowHeader = computed(() => {
    if (!this.showHeader()) {
      return false;
    }
    if (this.headerTemplate() !== undefined || this.header() !== undefined) {
      return true;
    }
    return this.closable() || this.maximizable();
  });

  readonly ariaLabelledByAttr = computed<string | null>(() => {
    const explicit = this.ariaLabelledBy();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    if (this.isHeadless() || !this.showHeader()) {
      return null;
    }
    if (this.headerTemplate() !== undefined || this.header() !== undefined) {
      return this.titleId;
    }
    return null;
  });

  readonly describedByAttr = computed<string | null>(() => {
    const explicit = this.ariaDescribedBy();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    return null;
  });

  readonly resolvedCloseAriaLabel = computed(() => {
    const explicit = this.closeAriaLabel();
    if (explicit !== undefined) {
      return explicit;
    }
    const props = this.closeButtonProps();
    if (props !== undefined && props.ariaLabel !== undefined) {
      return props.ariaLabel;
    }
    return this.texts().common.close;
  });

  readonly maximizeAriaLabel = computed(() => {
    const props = this.maximizeButtonProps();
    if (props !== undefined && props.ariaLabel !== undefined) {
      return props.ariaLabel;
    }
    if (this.maximized()) {
      return this.texts().dialog.minimize;
    }
    return this.texts().dialog.maximize;
  });

  readonly parsedCloseTabindex = computed<number | undefined>(() => {
    const raw = Number(this.closeTabindex());
    if (Number.isNaN(raw)) {
      return undefined;
    }
    return raw;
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
      'relative rounded-md border border-border bg-card p-ui-6 text-card-foreground shadow-lg',
      enterClass,
    );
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

  /** With `none` the browser does not close it with Escape, not even when the key is repeated. */
  protected readonly closedBy = computed(() => (this.closeOnEscape() ? null : 'none'));

  protected readonly dragX = computed(() => this.dragLength(this.dragOffset().x));
  protected readonly dragY = computed(() => this.dragLength(this.dragOffset().y));

  readonly activeWidth = computed<string | null>(() => {
    if (this.maximized()) {
      return null;
    }
    const size = this.customSize();
    if (size === null) {
      const width = this.width();
      return width ? `min(${width}, calc(100vw - 2 * var(--ui-space-6)))` : null;
    }
    return `${size.width}px`;
  });

  readonly activeHeight = computed<string | null>(() => {
    if (this.maximized()) {
      return null;
    }
    const size = this.customSize();
    if (size === null) {
      return null;
    }
    return `${size.height}px`;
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

  readonly maskMotionDuration = computed<string | null>(() => {
    const motion = this.maskMotionOptions();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });

  readonly maskMotionEasing = computed<string | null>(() => {
    const motion = this.maskMotionOptions();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly headerContext = computed<DialogHeaderTemplateContext>(() => ({
    closeCallback: () => {
      this.close();
    },
    maximizeCallback: () => {
      this.toggleMaximize();
    },
    maximized: this.maximized(),
  }));

  readonly contentContext = computed<DialogContentTemplateContext>(() => ({
    closeCallback: () => {
      this.close();
    },
    maximizeCallback: () => {
      this.toggleMaximize();
    },
    maximized: this.maximized(),
  }));

  readonly templateContext = computed<DialogHeadlessTemplateContext>(() => ({
    closeCallback: () => {
      this.close();
    },
    maximizeCallback: () => {
      this.toggleMaximize();
    },
    maximized: this.maximized(),
  }));

  constructor() {
    effect(() => {
      this.syncBreakpointStyle(this.breakpoints());
    });

    effect(() => {
      const dialogRef = this.dialogElement();
      if (dialogRef === undefined) {
        return;
      }
      const element = dialogRef.nativeElement;
      if (this.isOpen()) {
        this.openNativeDialog(element);
        return;
      }
      this.closeNativeDialog(element);
    });

    this.destroyRef.onDestroy(() => {
      const element = this.dialogElement()?.nativeElement;
      const focusLost = this.wasOpen && cyrHoldsFocus(element, this.document);
      this.restoreDialogHost();
      this.releaseBodyScroll();
      this.removeBreakpointStyle();
      if (!this.wasOpen) {
        return;
      }
      // Removed while open (its `@if` turned false): the page gets the focus back as when it closes.
      this.wasOpen = false;
      this.untrackModal?.();
      if (element?.isConnected && element.open) {
        element.close();
      }
      if (focusLost) {
        cyrReturnFocus(this.triggerElement);
      }
    });
  }

  close(): void {
    const guard = this.closeGuard();
    if (guard === undefined) {
      this.setVisibility(false);
      return;
    }
    // One question at a time: Escape pressed twice does not ask twice.
    if (this.guarding) {
      return;
    }
    this.guarding = true;
    Promise.resolve()
      .then(() => guard())
      .then(
        (allowed) => {
          if (allowed) {
            this.setVisibility(false);
          }
        },
        () => undefined,
      )
      .finally(() => {
        this.guarding = false;
      });
  }

  private guarding = false;

  toggleMaximize(): void {
    const next = !this.maximized();
    this.maximized.set(next);
    this.onMaximize.emit({ maximized: next });
  }

  /** Whether the press of the current click started on the dimmed area. */
  private backdropPressed = false;

  onBackdropPress(event: PointerEvent): void {
    this.backdropPressed = cyrIsOnBackdrop(event, event.currentTarget as HTMLElement);
  }

  onBackdrop(event: MouseEvent): void {
    // The dialog element is also the target of a click on its own padding, and of a drag that starts
    // inside (selecting text) and ends outside: only a press and a release on the dimmed area close it.
    const pressed = this.backdropPressed;
    this.backdropPressed = false;
    if (!pressed || !cyrIsOnBackdrop(event, event.currentTarget as HTMLElement)) {
      return;
    }
    if (!this.dismissableMask()) {
      return;
    }
    this.close();
  }

  onDialogCancel(event: Event): void {
    // A file field inside it has a `cancel` of its own, which bubbles up to here.
    if (event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    if (!event.cancelable && (!this.closeOnEscape() || this.closeGuard() !== undefined)) {
      // Asked twice in a row (the back gesture of a phone, Escape inside a frame), the browser closes it
      // whatever the page says: it opens again in `handleClose`.
      this.forcedClose = { focused: this.document.activeElement };
      return;
    }
    if (!this.closeOnEscape()) {
      return;
    }
    this.close();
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
      // The key is for this dialog: a dialog that holds it does not close too.
      event.stopPropagation();
      if (!this.closeOnEscape()) {
        return;
      }
      this.close();
      return;
    }
    if (event.key === 'Tab' && this.focusTrap()) {
      this.trapTabFocus(event);
    }
  }

  handleClose(): void {
    const element = this.dialogElement()?.nativeElement;
    // The browser tells it late: after a close from here, when it may be about to open again or open already.
    if (!this.wasOpen || !this.isOpen() || element === undefined || element.open) {
      return;
    }
    const forced = this.forcedClose;
    this.forcedClose = undefined;
    if (forced === undefined) {
      this.setVisibility(false);
      return;
    }
    element.showModal();
    if (forced.focused instanceof HTMLElement && element.contains(forced.focused)) {
      forced.focused.focus();
    }
    if (this.closeOnEscape()) {
      this.close();
    }
  }

  onHeaderPointerDown(event: PointerEvent): void {
    if (!this.canDrag() || event.button !== 0) {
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
    const dialogRef = this.dialogElement();
    if (dialogRef === undefined) {
      return;
    }
    const rect = dialogRef.nativeElement.getBoundingClientRect();
    const current = this.dragOffset();
    event.currentTarget.setPointerCapture(event.pointerId);
    this.dragSession = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      originX: current.x,
      originY: current.y,
      rectLeft: rect.left,
      rectTop: rect.top,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };
    this.onDragStart.emit(event);
  }

  onHeaderPointerMove(event: PointerEvent): void {
    const session = this.dragSession;
    if (session === undefined || session.pointerId !== event.pointerId) {
      return;
    }
    let deltaX = event.clientX - session.pointerX;
    let deltaY = event.clientY - session.pointerY;

    let nextLeft = session.rectLeft + deltaX;
    let nextTop = session.rectTop + deltaY;

    const minLeftBound = this.minX();
    const minTopBound = this.minY();

    if (this.keepInViewport() && isPlatformBrowser(this.platformId)) {
      const effectiveMinX = Math.max(0, minLeftBound);
      const effectiveMinY = Math.max(0, minTopBound);
      const maxLeft = Math.max(effectiveMinX, window.innerWidth - session.rectWidth);
      const maxTop = Math.max(effectiveMinY, window.innerHeight - session.rectHeight);
      nextLeft = Math.min(Math.max(nextLeft, effectiveMinX), maxLeft);
      nextTop = Math.min(Math.max(nextTop, effectiveMinY), maxTop);
    } else {
      if (nextLeft < minLeftBound) {
        nextLeft = minLeftBound;
      }
      if (nextTop < minTopBound) {
        nextTop = minTopBound;
      }
    }

    deltaX = nextLeft - session.rectLeft;
    deltaY = nextTop - session.rectTop;

    this.dragOffset.set({
      x: session.originX + deltaX,
      y: session.originY + deltaY,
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
    this.onDragEnd.emit(event);
  }

  onResizePointerDown(event: PointerEvent): void {
    if (!this.canResize() || event.button !== 0) {
      return;
    }
    if (!(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    const dialogRef = this.dialogElement();
    if (dialogRef === undefined) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const rect = dialogRef.nativeElement.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    this.resizeSession = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
      rectLeft: rect.left,
      rectTop: rect.top,
    };
    this.onResizeInit.emit(event);
  }

  onResizePointerMove(event: PointerEvent): void {
    const session = this.resizeSession;
    if (session === undefined || session.pointerId !== event.pointerId) {
      return;
    }
    let nextWidth = Math.max(240, session.startWidth + (event.clientX - session.pointerX));
    let nextHeight = Math.max(140, session.startHeight + (event.clientY - session.pointerY));

    if (this.keepInViewport() && isPlatformBrowser(this.platformId)) {
      const maxWidth = Math.max(240, window.innerWidth - session.rectLeft - 8);
      const maxHeight = Math.max(140, window.innerHeight - session.rectTop - 8);
      nextWidth = Math.min(nextWidth, maxWidth);
      nextHeight = Math.min(nextHeight, maxHeight);
    }

    this.customSize.set({
      width: nextWidth,
      height: nextHeight,
    });
  }

  onResizePointerUp(event: PointerEvent): void {
    const session = this.resizeSession;
    if (session === undefined || session.pointerId !== event.pointerId) {
      return;
    }
    if (
      event.currentTarget instanceof HTMLElement &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    this.resizeSession = undefined;
    this.onResizeEnd.emit(event);
  }

  private dragLength(offset: number): string | null {
    return offset === 0 || this.maximized() ? null : `${offset}px`;
  }

  private setVisibility(next: boolean): void {
    this.visible.set(next);
  }

  private openNativeDialog(element: HTMLDialogElement): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.attachToContainer(element);
    if (!this.wasOpen) {
      if (this.autoZIndex()) {
        this.layerIndex.set(cyrNextLayer());
      }
      if (this.document.activeElement instanceof HTMLElement) {
        this.triggerElement = this.document.activeElement;
      }
      const trigger = this.triggerElement;
      cyrLinkOverlay(element, trigger === undefined || trigger === this.document.body ? this.hostRef.nativeElement : trigger);
    }
    if (this.blockScroll()) {
      this.lockBodyScroll();
    }
    if (!element.open) {
      if (this.modal()) {
        element.showModal();
        this.untrackModal = cyrTrackModal(element, (event) => this.onKeydown(event));
      } else {
        element.show();
      }
    }
    if (!this.wasOpen) {
      this.wasOpen = true;
      this.onShow.emit();
      if (this.focusOnShow()) {
        queueMicrotask(() => {
          if (!this.isOpen()) {
            return;
          }
          this.applyInitialFocus(element);
        });
      }
    }
  }

  private closeNativeDialog(element: HTMLDialogElement): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (element.open) {
      element.close();
    }
    this.untrackModal?.();
    this.untrackModal = undefined;
    this.forcedClose = undefined;
    this.releaseBodyScroll();
    this.dragOffset.set({ x: 0, y: 0 });
    if (this.wasOpen) {
      this.wasOpen = false;
      this.onHide.emit();
      cyrReturnFocus(this.triggerElement);
      this.triggerElement = undefined;
    }
  }

  private attachToContainer(element: HTMLDialogElement): void {
    const target = this.appendTo();
    let container: HTMLElement = this.hostRef.nativeElement;
    if (target === 'body') {
      container = this.document.body;
    } else if (target instanceof HTMLElement) {
      container = target;
    } else if (
      target !== null &&
      target !== undefined &&
      typeof target === 'object' &&
      'nativeElement' in target
    ) {
      container = target.nativeElement;
    }
    if (element.parentElement !== container) {
      container.appendChild(element);
    }
  }

  private restoreDialogHost(): void {
    const dialogRef = this.dialogElement();
    if (dialogRef === undefined) {
      return;
    }
    const element = dialogRef.nativeElement;
    const host = this.hostRef.nativeElement;
    if (element.parentElement !== host) {
      host.appendChild(element);
    }
  }

  private applyInitialFocus(dialog: HTMLDialogElement): void {
    const explicitAutofocus = dialog.querySelector<HTMLElement>('[autofocus]:not([disabled])');
    if (explicitAutofocus !== null) {
      explicitAutofocus.focus();
      return;
    }
    // The toasts on screen move into the dialog on top; the focus starts in its own content.
    const first = this.focusableElements(dialog).find((element) => element.closest('[data-cyr-toasts]') === null);
    if (first !== undefined) {
      first.focus();
      return;
    }
    const closeBtn = this.closeButton();
    if (closeBtn !== undefined) {
      closeBtn.focus();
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
    // The same list as the focus trap: it also knows editable content, summaries and media.
    return cyrTabbableElements(container);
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
      css += `@media screen and (max-width: ${maxWidth}) { dialog[data-dialog-id="${this.dialogId}"] { width: ${dialogWidth}; } }\n`;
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
}
