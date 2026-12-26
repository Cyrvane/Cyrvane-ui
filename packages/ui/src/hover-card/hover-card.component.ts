import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { cn } from '../utils/cn';
import { cyrComputeOverlayPlacement, cyrFixedOrigin, cyrHideWithAnchor, cyrListenOverlay, cyrNextLayer } from '../overlay/overlay';

let hoverCardSequence = 0;

/** Content of the card: `<ng-template cyrHoverCardContent>`. Rendered only while it is open. */
@Directive({ selector: 'ng-template[cyrHoverCardContent]' })
export class CyrHoverCardContentDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Element that opens the card, usually a button or a link. */
@Directive({
  selector: '[cyrHoverCardTrigger]',
  host: {
    '[attr.aria-expanded]': 'card.open()',
    '[attr.aria-controls]': 'card.open() ? card.panelId : null',
  },
})
export class CyrHoverCardTriggerDirective {
  protected readonly card = inject(forwardRef(() => CyrHoverCardComponent));
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
}

/**
 * Card that opens while the pointer rests on its trigger or the trigger has the focus, for
 * previews such as a citation or a usage summary. A click or Enter on the trigger also opens it,
 * for touch screens and keyboards. Its content can hold links: it stays open while the pointer
 * or the focus is inside it, and Escape closes it.
 */
@Component({
  selector: 'cyr-hover-card',
  exportAs: 'cyrHoverCard',
  imports: [NgTemplateOutlet],
  template: `
    <ng-content />
    @if (open() && content(); as body) {
      <div
        #panel
        [id]="panelId"
        role="group"
        [attr.aria-label]="ariaLabel() ?? null"
        [class]="panelClass()"
        [style.top.px]="position().top"
        [style.left.px]="position().left"
        [style.--ui-layer]="layer()"
        [style.visibility]="position().ready ? null : 'hidden'"
        (pointerenter)="cancelClose()"
        (pointerleave)="scheduleClose()"
      >
        <ng-container [ngTemplateOutlet]="body.template" />
      </div>
    }
  `,
  host: {
    class: 'cyr-chrome relative inline-flex max-w-full align-baseline',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerleave)': 'scheduleClose()',
    '(focusin)': 'onFocusIn()',
    '(focusout)': 'onFocusOut($event)',
    '(click)': 'onClick($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class CyrHoverCardComponent {
  /** Shows the card. Supports two-way binding. */
  readonly open = model(false);
  /** Milliseconds the pointer rests on the trigger before the card opens. */
  readonly openDelay = input(200, { transform: numberAttribute });
  /** Milliseconds before the card closes once the pointer leaves. */
  readonly closeDelay = input(150, { transform: numberAttribute });
  readonly side = input<'bottom' | 'top'>('bottom');
  readonly align = input<'start' | 'center' | 'end'>('start');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly panelStyleClass = input('');

  protected readonly content = contentChild(CyrHoverCardContentDirective);
  private readonly trigger = contentChild(CyrHoverCardTriggerDirective);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly panelId = `cyr-hover-card-${++hoverCardSequence}`;
  protected readonly position = signal({ top: 0, left: 0, ready: false });
  protected readonly layer = signal(1050);
  /** The focus is going back to the trigger because the card closed: that does not open it again. */
  private returningFocus = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopListening: (() => void) | undefined;

  protected readonly panelClass = computed(() =>
    cn(
      'fixed z-(--ui-layer) w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-popover p-ui-3 text-ui text-popover-foreground shadow-md outline-none',
      this.panelStyleClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      this.unlisten();
    });
    // The card is placed and followed whenever it opens, from `show()` or from `[(open)]`.
    effect(() => {
      const open = this.open();
      untracked(() => (open ? this.attach() : this.unlisten()));
    });
  }

  show(): void {
    if (this.disabled() || this.open()) {
      return;
    }
    this.open.set(true);
  }

  hide(): void {
    clearTimeout(this.timer);
    if (!this.open()) {
      return;
    }
    this.open.set(false);
  }

  private attach(): void {
    this.unlisten();
    this.layer.set(cyrNextLayer());
    this.position.set({ top: 0, left: 0, ready: false });
    afterNextRender(() => this.place(), { injector: this.injector });
    this.stopListening = cyrListenOverlay(this.host.nativeElement.ownerDocument, {
      inside: () => [this.host.nativeElement],
      viewportChange: () => this.place(),
    });
  }

  protected scheduleOpen(delay = this.openDelay()): void {
    clearTimeout(this.timer);
    if (delay <= 0) {
      this.show();
      return;
    }
    this.timer = setTimeout(() => this.show(), delay);
  }

  protected scheduleClose(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!this.host.nativeElement.contains(document.activeElement)) {
        this.hide();
      }
    }, this.closeDelay());
  }

  protected cancelClose(): void {
    clearTimeout(this.timer);
  }

  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      this.scheduleOpen();
    }
  }

  protected onFocusIn(): void {
    if (!this.returningFocus) {
      this.scheduleOpen(0);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) {
      return;
    }
    this.hide();
  }

  protected onClick(event: MouseEvent): void {
    const trigger = this.trigger()?.element.nativeElement;
    if (trigger && event.target instanceof Node && trigger.contains(event.target)) {
      clearTimeout(this.timer);
      // A click right after the hover opened it keeps it open.
      if (!this.open()) {
        this.show();
      }
    }
  }

  protected onEscape(event: Event): void {
    if (!this.open()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.hide();
    this.returningFocus = true;
    this.trigger()?.element.nativeElement.focus();
    this.returningFocus = false;
  }

  private place(): void {
    const panel = this.panel()?.nativeElement;
    const anchor = this.trigger()?.element.nativeElement ?? this.host.nativeElement;
    if (!panel) {
      return;
    }
    const root = panel.ownerDocument.documentElement;
    const placement = cyrComputeOverlayPlacement(
      anchor.getBoundingClientRect(),
      { width: panel.offsetWidth, height: panel.offsetHeight },
      { width: root.clientWidth, height: root.clientHeight },
      { side: this.side(), align: this.align(), gap: 6, rtl: getComputedStyle(anchor).direction === 'rtl' },
    );
    // An ancestor that moves its content (a transform) holds fixed boxes: from its corner.
    const origin = cyrFixedOrigin(panel);
    this.position.set({ top: placement.top - origin.y, left: placement.left - origin.x, ready: true });
    cyrHideWithAnchor(panel, anchor);
  }

  private unlisten(): void {
    this.stopListening?.();
    this.stopListening = undefined;
  }
}
