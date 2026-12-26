import {
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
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
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrTabbableElements } from '../focus-trap/focus-trap.directive';
import { cyrIsComposing, cyrTrackModal } from '../overlay/modal-stack';
import { cyrHoldsFocus, cyrLinkOverlay, cyrNextLayer, cyrReturnFocus } from '../overlay/overlay';
import { cyrIsOnBackdrop } from '../utils/backdrop';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { cyrLockScroll, cyrUnlockScroll } from '../utils/scroll-lock';

export type CyrDrawerPosition = 'start' | 'end' | 'top' | 'bottom';

export interface CyrDrawerTemplateContext {
  /** Closes the drawer. */
  $implicit: () => void;
  close: () => void;
}

/** Replaces the header: `<ng-template cyrDrawerHeader let-close>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrDrawerHeader]' })
export class CyrDrawerHeaderDirective {
  readonly template = inject<TemplateRef<CyrDrawerTemplateContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrDrawerHeaderDirective, context: unknown): context is CyrDrawerTemplateContext {
    return true;
  }
}

/** Fixed area below the content: `<ng-template cyrDrawerFooter let-close>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrDrawerFooter]' })
export class CyrDrawerFooterDirective {
  readonly template = inject<TemplateRef<CyrDrawerTemplateContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrDrawerFooterDirective, context: unknown): context is CyrDrawerTemplateContext {
    return true;
  }
}

let drawerSequence = 0;

/**
 * Panel that slides in from an edge of the screen. Built on the native dialog element,
 * so the browser keeps it on top, traps the focus while modal and makes the page inert.
 */
@Component({
  selector: 'cyr-drawer',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <dialog
      #panel
      [class]="panelClasses()"
      [attr.data-position]="position()"
      [attr.aria-labelledby]="labelledBy()"
      [attr.aria-label]="labelledBy() ? null : (ariaLabel() ?? null)"
      [attr.closedby]="closeOnEscape() ? null : 'none'"
      [style.--ui-drawer-size]="size() ?? null"
      [style.--ui-layer]="layer()"
      (cancel)="onCancel($event)"
      (close)="onNativeClose()"
      (pointerdown)="onDialogPointerDown($event)"
      (click)="onDialogClick($event)"
      (keydown)="onKeydown($event)"
    >
      <div class="flex h-full min-h-0 flex-col">
        @if (showHeader()) {
          <div class="flex shrink-0 items-center gap-ui-2 border-b border-border px-ui-4 py-ui-3">
            @if (headerTemplate(); as tpl) {
              <div class="min-w-0 flex-1">
                <ng-container *ngTemplateOutlet="tpl.template; context: context" />
              </div>
            } @else {
              <h2 [id]="headerId" class="m-0 min-w-0 flex-1 truncate text-base font-semibold">{{ header() }}</h2>
            }
            @if (closable()) {
              <button
                type="button"
                class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                [attr.aria-label]="closeAriaLabel() ?? texts().common.close"
                (click)="hide()"
              >
                <cyr-builtin-icon icon="times" sizeClass="size-4" aria-hidden="true" />
              </button>
            }
          </div>
        }
        <div [class]="contentClasses()">
          <ng-content />
        </div>
        @if (footerTemplate(); as tpl) {
          <div class="flex shrink-0 items-center justify-end gap-ui-2 border-t border-border px-ui-4 py-ui-3">
            <ng-container *ngTemplateOutlet="tpl.template; context: context" />
          </div>
        }
      </div>
    </dialog>
  `,
  host: { class: 'contents' },
})
export class CyrDrawerComponent {
  /** Whether the drawer is open. Supports two-way binding. */
  readonly visible = model(false);
  /** Edge the drawer slides in from. start and end follow the text direction. */
  readonly position = input<CyrDrawerPosition>('start');
  /** Width (start, end) or height (top, bottom) as a CSS length. */
  readonly size = input<string | undefined>(undefined);
  /** Covers the whole screen. */
  readonly fullScreen = input(false, { transform: booleanAttribute });
  readonly header = input<string | undefined>(undefined);
  readonly showHeader = input(true, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  /**
   * Modal drawers dim the page, trap the focus and make the rest inert.
   * Non-modal drawers leave the page usable.
   */
  readonly modal = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Closes when the dimmed area outside the drawer is pressed. */
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  /** Blocks the page scroll while a modal drawer is open. */
  readonly blockScroll = input(true, { transform: booleanAttribute });
  /** Name of the drawer when there is no header text. */
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly closeAriaLabel = input<string | undefined>(undefined);
  /** Extra classes for the panel. */
  readonly panelClass = input<string | undefined>(undefined);
  /** Extra classes for the content area. */
  readonly contentClass = input<string | undefined>(undefined);

  /** Emits after the drawer opens. */
  readonly opened = output<void>();
  /** Emits after the drawer closes. */
  readonly closed = output<void>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly headerTemplate = contentChild(CyrDrawerHeaderDirective);
  protected readonly footerTemplate = contentChild(CyrDrawerFooterDirective);
  protected readonly headerId = `cyr-drawer-${++drawerSequence}-title`;
  protected readonly context: CyrDrawerTemplateContext = { $implicit: () => this.hide(), close: () => this.hide() };

  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private trigger: HTMLElement | null = null;
  private scrollLocked = false;
  /** Whether it is open for the page: from when it opens until it closes here, not when the browser tells it. */
  private shown = false;
  private untrackModal: (() => void) | undefined;
  /** Closed by the browser against `closeOnEscape`, with the element that had the focus. */
  private forcedClose: { focused: Element | null } | undefined;
  protected readonly layer = signal<number | null>(null);

  protected readonly labelledBy = computed(() =>
    this.showHeader() && !this.headerTemplate() && this.header() ? this.headerId : null,
  );

  protected readonly panelClasses = computed(() =>
    cn(
      'cyr-drawer fixed m-0 flex max-h-none max-w-none flex-col overflow-hidden border-border bg-background p-0 text-foreground shadow-xl outline-none',
      this.modal() ? 'z-auto' : 'z-(--ui-layer)',
      this.fullScreen() && 'cyr-drawer-full',
      this.panelClass(),
    ),
  );

  protected readonly contentClasses = computed(() => cn('min-h-0 flex-1 overflow-auto p-ui-4', this.contentClass()));

  constructor() {
    effect(() => {
      const open = this.visible();
      untracked(() => (open ? this.openPanel() : this.closePanel()));
    });
    // Removed while open (its `@if` turns false, the page changes): the dialog element never
    // tells it closed, so the page scroll and the focus are given back here.
    inject(DestroyRef).onDestroy(() => {
      if (!this.shown) {
        return;
      }
      const element = this.panel().nativeElement;
      const focusLost = cyrHoldsFocus(element, this.document);
      if (element.isConnected && element.open) {
        element.close();
      }
      this.release();
      if (focusLost) {
        cyrReturnFocus(this.trigger);
      }
    });
  }

  show(): void {
    this.visible.set(true);
  }

  hide(): void {
    this.visible.set(false);
  }

  toggle(): void {
    this.visible.update((open) => !open);
  }

  private openPanel(): void {
    if (!this.browser) {
      return;
    }
    const element = this.panel().nativeElement;
    if (element.open) {
      return;
    }
    this.trigger = this.document.activeElement instanceof HTMLElement ? this.document.activeElement : null;
    cyrLinkOverlay(element, this.trigger === null || this.trigger === this.document.body ? this.host : this.trigger);
    this.shown = true;
    if (this.modal()) {
      element.showModal();
      this.untrackModal = cyrTrackModal(element, (event) => this.onKeydown(event));
      if (this.blockScroll()) {
        cyrLockScroll(this.document);
        this.scrollLocked = true;
      }
    } else {
      this.layer.set(cyrNextLayer());
      element.show();
    }
    // The browser focuses [autofocus] or the first focusable element; without any, the panel itself.
    if (cyrTabbableElements(element).length === 0) {
      element.tabIndex = -1;
      element.focus();
    }
    this.opened.emit();
  }

  private closePanel(): void {
    if (!this.browser) {
      return;
    }
    const element = this.panel().nativeElement;
    if (element.open) {
      element.close();
    }
    if (!this.shown) {
      return;
    }
    this.release();
    cyrReturnFocus(this.trigger);
    this.trigger = null;
    this.closed.emit();
  }

  /** Gives back what it held while open. */
  private release(): void {
    this.shown = false;
    this.forcedClose = undefined;
    this.untrackModal?.();
    this.untrackModal = undefined;
    if (this.scrollLocked) {
      cyrUnlockScroll(this.document);
      this.scrollLocked = false;
    }
  }

  /** The browser asks to close a modal drawer: Escape, or the back gesture of a phone. */
  protected onCancel(event: Event): void {
    // A file field inside it has a `cancel` of its own, which bubbles up to here.
    if (event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    if (this.closeOnEscape()) {
      this.hide();
    } else if (!event.cancelable) {
      // Asked twice in a row, the browser closes it whatever the page says: it opens again in `onNativeClose`.
      this.forcedClose = { focused: this.document.activeElement };
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || cyrIsComposing(event) || (!this.modal() && !this.closeOnEscape())) {
      return;
    }
    // What has the focus used the key already: it closed its list, or cancelled an edit.
    if (event.defaultPrevented) {
      return;
    }
    // The key is for this drawer: a dialog that holds it does not close too.
    event.preventDefault();
    event.stopPropagation();
    if (this.closeOnEscape()) {
      this.hide();
    }
  }

  /** A click on the dialog element itself, outside its box, is a click on the dimmed area. */
  protected onDialogClick(event: MouseEvent): void {
    // A drag that starts inside (selecting text) and ends outside is not a click on the dimmed area.
    const pressed = this.backdropPressed;
    this.backdropPressed = false;
    if (!this.modal() || !this.dismissableMask() || !pressed) {
      return;
    }
    if (cyrIsOnBackdrop(event, this.panel().nativeElement)) {
      this.hide();
    }
  }

  /** Whether the press of the current click started on the dimmed area. */
  private backdropPressed = false;

  protected onDialogPointerDown(event: PointerEvent): void {
    this.backdropPressed = cyrIsOnBackdrop(event, this.panel().nativeElement);
  }

  protected onNativeClose(): void {
    const element = this.panel().nativeElement;
    // The browser tells it late: after a close from here, when it may be about to open again or open already.
    if (!this.shown || element.open) {
      return;
    }
    const forced = this.forcedClose;
    this.forcedClose = undefined;
    if (forced === undefined) {
      this.visible.set(false);
      return;
    }
    element.showModal();
    if (forced.focused instanceof HTMLElement && element.contains(forced.focused)) {
      forced.focused.focus();
    }
  }
}
