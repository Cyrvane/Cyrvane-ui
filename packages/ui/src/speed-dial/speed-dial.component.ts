import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  numberAttribute,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTooltipDirective, type CyrTooltipPosition } from '../tooltip/tooltip.directive';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import type { CyrMenuItem } from '../utils/models';

export type CyrSpeedDialType = 'linear' | 'circle' | 'semi-circle' | 'quarter-circle';
export type CyrSpeedDialDirection =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right';

export interface CyrSpeedDialItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

export interface CyrSpeedDialButtonContext {
  /** Whether the actions are shown. */
  $implicit: boolean;
  open: boolean;
}

export interface CyrSpeedDialItemContext {
  $implicit: CyrMenuItem;
  item: CyrMenuItem;
  index: number;
}

/** Content of the main button: `<ng-template cyrSpeedDialButton let-open>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrSpeedDialButton]' })
export class CyrSpeedDialButtonDirective {
  readonly template = inject<TemplateRef<CyrSpeedDialButtonContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrSpeedDialButtonDirective, context: unknown): context is CyrSpeedDialButtonContext {
    return true;
  }
}

/** Content of each action: `<ng-template cyrSpeedDialItem let-item>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrSpeedDialItem]' })
export class CyrSpeedDialItemDirective {
  readonly template = inject<TemplateRef<CyrSpeedDialItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrSpeedDialItemDirective, context: unknown): context is CyrSpeedDialItemContext {
    return true;
  }
}

/** Angle in degrees (0 = right, 90 = down) the actions point to, per direction. */
const ANGLE: Record<CyrSpeedDialDirection, number> = {
  right: 0,
  'down-right': 45,
  down: 90,
  'down-left': 135,
  left: 180,
  'up-left': 225,
  up: 270,
  'up-right': 315,
};

let speedDialSequence = 0;

/**
 * Floating button that opens a short list of actions, in a line or around the button.
 * The list behaves as a menu for keyboards and screen readers.
 */
@Component({
  selector: 'cyr-speed-dial',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrTooltipDirective],
  template: `
    <div [class]="rootClasses()" (keydown.escape)="onEscape($event)" (focusout)="onFocusOut($event)">
      <button
        #trigger
        type="button"
        [class]="triggerClasses()"
        [disabled]="disabled()"
        aria-haspopup="menu"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        [attr.aria-label]="ariaLabel() ?? texts().common.moreActions"
        (click)="toggle()"
        (keydown.arrowdown)="openFromKeyboard($event)"
        (keydown.arrowup)="openFromKeyboard($event)"
      >
        @if (buttonTemplate(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: open(), open: open() }" />
        } @else {
          <cyr-builtin-icon
            [icon]="open() && activeIcon() ? activeIcon()! : icon()"
            sizeClass="size-5"
            [class]="rotate() && open() && !activeIcon() ? 'rotate-45 transition-transform' : 'transition-transform'"
            aria-hidden="true"
          />
        }
      </button>
      <ul
        [id]="listId"
        role="menu"
        [attr.aria-orientation]="orientation()"
        [attr.aria-label]="ariaLabel() ?? texts().common.moreActions"
        [class]="listClasses()"
        [attr.inert]="open() ? null : ''"
      >
        @for (item of visibleItems(); track $index; let i = $index) {
          <li
            role="none"
            [class]="itemWrapperClasses()"
            [style.transform]="itemTransform(i)"
            [style.transition-delay.ms]="itemDelay(i)"
          >
            <button
              #action
              type="button"
              role="menuitem"
              tabindex="-1"
              [class]="actionClasses(item)"
              [disabled]="item.disabled"
              [attr.aria-label]="itemTemplate() ? null : (item.ariaLabel ?? item.label)"
              [cyrTooltip]="itemTemplate() || !showTooltips() ? undefined : item.label"
              [tooltipPosition]="tooltipPosition()"
              (click)="select(item, $event)"
              (keydown)="onItemKeydown($event, i)"
            >
              @if (itemTemplate(); as tpl) {
                <ng-container *ngTemplateOutlet="tpl.template; context: { $implicit: item, item: item, index: i }" />
              } @else {
                <cyr-builtin-icon [icon]="item.icon ?? 'plus'" sizeClass="size-4" aria-hidden="true" />
              }
            </button>
          </li>
        }
      </ul>
    </div>
  `,
  host: {
    class: 'inline-block font-theme',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
})
export class CyrSpeedDialComponent {
  readonly items = input<readonly CyrMenuItem[]>([]);
  readonly open = model(false);
  /** How the actions are laid out: in a line, or around the button in a full, half or quarter circle. */
  readonly type = input<CyrSpeedDialType>('linear');
  /**
   * Where the actions open. Linear and semi-circle use up, down, left and right;
   * quarter-circle uses the diagonals (up-left, up-right, down-left, down-right).
   */
  readonly direction = input<CyrSpeedDialDirection>('up');
  /** Distance in pixels from the center of the button to the actions, for the circular types. */
  readonly radius = input(80, { transform: numberAttribute });
  /** Delay in milliseconds between the appearance of each action. */
  readonly transitionDelay = input(30, { transform: numberAttribute });
  /** Icon of the main button. */
  readonly icon = input('plus');
  /** Icon of the main button while open; without it, the icon rotates. */
  readonly activeIcon = input<string | undefined>(undefined);
  /** Rotates the icon 45 degrees while open (the plus becomes a cross). */
  readonly rotate = input(true, { transform: booleanAttribute });
  /** Shows the label of each action in a tooltip. Ignored with an item template. */
  readonly showTooltips = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Extra classes for the main button, such as its color. */
  readonly buttonClass = input<string | undefined>(undefined);
  /** Extra classes for each action button. */
  readonly itemClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrSpeedDialItemClickEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly listId = `cyr-speed-dial-${++speedDialSequence}`;
  protected readonly buttonTemplate = contentChild(CyrSpeedDialButtonDirective);
  protected readonly itemTemplate = contentChild(CyrSpeedDialItemDirective);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly actions = viewChildren<ElementRef<HTMLButtonElement>>('action');
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly visibleItems = computed(() => this.items().filter((item) => item.visible !== false && !item.separator));
  private readonly linear = computed(() => this.type() === 'linear');

  /** Direction that applies to the type: diagonals only for quarter-circle, straight ones for the rest. */
  private readonly resolvedDirection = computed<CyrSpeedDialDirection>(() => {
    const direction = this.direction();
    const diagonal = direction.includes('-');
    if (this.type() === 'quarter-circle') {
      return diagonal ? direction : (`${direction === 'left' || direction === 'right' ? 'up' : direction}-${direction === 'left' ? 'left' : 'right'}` as CyrSpeedDialDirection);
    }
    return diagonal ? (direction.split('-')[0] as CyrSpeedDialDirection) : direction;
  });

  protected readonly orientation = computed(() => {
    const direction = this.resolvedDirection();
    return this.linear() && (direction === 'left' || direction === 'right') ? 'horizontal' : 'vertical';
  });

  protected readonly tooltipPosition = computed<CyrTooltipPosition>(() => {
    const direction = this.resolvedDirection();
    if (!this.linear()) {
      return 'top';
    }
    return direction === 'up' || direction === 'down' ? 'left' : 'top';
  });

  private readonly linearFlex: Record<string, string> = {
    up: 'flex-col-reverse',
    down: 'flex-col',
    left: 'flex-row-reverse',
    right: 'flex-row',
  };

  /** Item templates usually show a label before the icon: the actions line up on the end edge. */
  private readonly alignEnd = computed(() => this.itemTemplate() != null && this.orientation() === 'vertical');

  protected readonly rootClasses = computed(() =>
    this.linear()
      ? cn('relative flex gap-ui-3', this.alignEnd() ? 'items-end' : 'items-center', this.linearFlex[this.resolvedDirection()])
      : 'relative inline-flex',
  );

  protected readonly triggerClasses = computed(() =>
    cn(
      'relative z-10 inline-flex size-14 cursor-pointer select-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
      this.buttonClass(),
    ),
  );

  protected readonly listClasses = computed(() =>
    cn(
      'm-0 list-none p-0',
      this.linear()
        ? cn('flex gap-ui-2', this.alignEnd() ? 'items-end' : 'items-center', this.linearFlex[this.resolvedDirection()])
        : 'pointer-events-none absolute inset-0',
      !this.open() && 'pointer-events-none',
    ),
  );

  protected readonly itemWrapperClasses = computed(() =>
    cn(
      'transition-[opacity,transform,scale] duration-200 ease-out',
      !this.linear() && 'pointer-events-auto absolute left-1/2 top-1/2',
      this.open() ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
    ),
  );

  protected actionClasses(item: CyrMenuItem): string {
    return cn(
      'inline-flex min-h-10 min-w-10 cursor-pointer select-none items-center justify-center gap-ui-2 rounded-full border border-border bg-background text-foreground shadow-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.itemClass(),
      item.itemClass,
    );
  }

  /** Angles of the actions for the circular types, in degrees. */
  private readonly angles = computed(() => {
    const count = this.visibleItems().length;
    const center = ANGLE[this.resolvedDirection()];
    if (count === 0) {
      return [];
    }
    switch (this.type()) {
      case 'circle':
        return Array.from({ length: count }, (_, i) => -90 + (360 / count) * i);
      case 'semi-circle':
        return Array.from({ length: count }, (_, i) => center - 90 + (count === 1 ? 90 : (180 / (count - 1)) * i));
      case 'quarter-circle':
        return Array.from({ length: count }, (_, i) => center - 45 + (count === 1 ? 45 : (90 / (count - 1)) * i));
      default:
        return [];
    }
  });

  protected itemTransform(index: number): string | null {
    if (this.linear()) {
      return null;
    }
    const angle = ((this.angles()[index] ?? 0) * Math.PI) / 180;
    const distance = this.open() ? this.radius() : 0;
    const x = Math.round(Math.cos(angle) * distance);
    const y = Math.round(Math.sin(angle) * distance);
    return `translate(-50%, -50%) translate(${x}px, ${y}px)`;
  }

  protected itemDelay(index: number): number {
    const count = this.visibleItems().length;
    return (this.open() ? index : count - 1 - index) * this.transitionDelay();
  }

  toggle(): void {
    this.open() ? this.hide() : this.show();
  }

  show(focusFirst = false): void {
    if (this.disabled()) {
      return;
    }
    this.open.set(true);
    if (focusFirst) {
      afterNextRender(() => this.focusItem(0, 1), { injector: this.injector });
    }
  }

  hide(returnFocus = false): void {
    this.open.set(false);
    if (returnFocus) {
      this.trigger().nativeElement.focus();
    }
  }

  protected openFromKeyboard(event: Event): void {
    event.preventDefault();
    this.show(true);
  }

  protected select(item: CyrMenuItem, event: Event): void {
    if (item.disabled) {
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    this.hide(true);
  }

  protected onEscape(event: Event): void {
    if (!this.open()) {
      return;
    }
    // Prevented too: the browser would close a dialog that holds it.
    event.preventDefault();
    event.stopPropagation();
    this.hide(true);
  }

  /** Closes when the focus leaves the component. */
  /** Closes when pressing anywhere outside, including another speed dial; not every click moves the focus. */
  protected onDocumentPointerDown(event: PointerEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node | null)) {
      this.hide();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.open() && next != null && !this.host.nativeElement.contains(next)) {
      this.hide();
    }
  }

  protected onItemKeydown(event: KeyboardEvent, index: number): void {
    const last = this.actions().length - 1;
    let forward: string[];
    let backward: string[];
    if (this.linear()) {
      // Arrows follow the visual direction in which the actions open.
      const direction = this.resolvedDirection();
      const map: Record<string, [string, string]> = {
        up: ['ArrowUp', 'ArrowDown'],
        down: ['ArrowDown', 'ArrowUp'],
        left: ['ArrowLeft', 'ArrowRight'],
        right: ['ArrowRight', 'ArrowLeft'],
      };
      [forward, backward] = [[map[direction][0]], [map[direction][1]]];
    } else {
      forward = ['ArrowRight', 'ArrowDown'];
      backward = ['ArrowLeft', 'ArrowUp'];
    }
    if (forward.includes(event.key)) {
      event.preventDefault();
      this.focusItem(index === last ? 0 : index + 1, 1);
    } else if (backward.includes(event.key)) {
      event.preventDefault();
      if (index === 0 && this.linear()) {
        this.hide(true);
      } else {
        this.focusItem(index === 0 ? last : index - 1, -1);
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.focusItem(0, 1);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.focusItem(last, -1);
    } else if (event.key === 'Tab') {
      this.hide();
    }
  }

  /** Focuses the action at index, skipping disabled ones in the given direction. */
  private focusItem(index: number, step: 1 | -1): void {
    const actions = this.actions();
    for (let i = 0; i < actions.length; i++) {
      const target = actions[(index + i * step + actions.length) % actions.length]?.nativeElement;
      if (target != null && !target.disabled) {
        target.focus();
        return;
      }
    }
  }
}
