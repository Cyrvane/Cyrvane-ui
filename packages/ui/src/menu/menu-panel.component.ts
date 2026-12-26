import { cyrComputeOverlayPlacement, cyrHideWithAnchor, cyrLinkOverlay, cyrNextLayer } from '../overlay/overlay';
import { cyrMoveToTopModal } from '../overlay/modal-stack';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import type { CyrMenuItem } from '../utils/models';

/** Context of the item templates of the menus. */
export interface CyrMenuPanelItemContext {
  $implicit: CyrMenuItem;
  /** Whether the item opens a submenu. */
  hasSubmenu: boolean;
}

/** Point of the screen where a floating menu opens. */
export interface CyrMenuPoint {
  x: number;
  y: number;
}

export type CyrMenuAnchor = HTMLElement | CyrMenuPoint | null;

/**
 * Component that owns a tree of menu panels: it runs the items and closes the panels.
 * Provided by TieredMenu, Menubar and MegaMenu.
 */
export interface CyrMenuHost {
  select(item: CyrMenuItem, event: Event): void;
  closeAll(restoreFocus: boolean): void;
  /**
   * Arrow Left or Right on an item of a panel that cannot open or close a submenu.
   * Returns true when the host handled it, as the Menubar does to move between its menus.
   */
  sideKey?(direction: 1 | -1, level: number): boolean;
}

export const CYR_MENU_HOST = new InjectionToken<CyrMenuHost>('CyrMenuHost');

let panelSequence = 0;

export const cyrVisibleMenuItems = (items: readonly CyrMenuItem[] | undefined): readonly CyrMenuItem[] =>
  (items ?? []).filter((item) => item.visible !== false);

export const cyrHasSubmenu = (item: CyrMenuItem): boolean =>
  cyrVisibleMenuItems(item.items).some((child) => !child.separator);

/**
 * Vertical list of menu items that opens its submenus beside the item, recursively.
 * Internal engine of TieredMenu, Menubar and MegaMenu.
 */
@Component({
  selector: 'cyr-menu-panel',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div
      #panel
      [id]="id"
      role="menu"
      aria-orientation="vertical"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      [attr.popover]="floating() ? 'manual' : null"
      [class]="panelClasses()"
      [style.left.px]="floating() ? position().left : null"
      [style.top.px]="floating() ? position().top : null"
      (keydown)="onKeydown($event)"
    >
      @for (item of items(); track $index; let i = $index) {
        @if (item.visible !== false) {
          @if (item.separator) {
            <div role="separator" class="-mx-1 my-1 h-px bg-border"></div>
          } @else {
            @let submenu = hasSubmenu(item);
            <div role="none" class="contents">
              @if (item.url && !item.disabled && !submenu) {
                <a
                  role="menuitem"
                  [id]="itemId(i)"
                  [attr.data-index]="i"
                  [href]="item.url"
                  [attr.target]="item.target ?? null"
                  [attr.aria-label]="item.ariaLabel ?? null"
                  [attr.title]="item.title ?? null"
                  [tabindex]="tabbable() === i ? 0 : -1"
                  [class]="itemClasses(item, false)"
                  (click)="onItemClick($event, item, i)"
                  (mouseenter)="onHover(i)"
                  (focus)="current.set(i)"
                >
                  <ng-container *ngTemplateOutlet="body; context: { $implicit: item, hasSubmenu: false }" />
                </a>
              } @else {
                <button
                  type="button"
                  role="menuitem"
                  [id]="itemId(i)"
                  [attr.data-index]="i"
                  [attr.aria-disabled]="item.disabled || null"
                  [attr.aria-haspopup]="submenu ? 'menu' : null"
                  [attr.aria-expanded]="submenu ? openIndex() === i : null"
                  [attr.aria-controls]="submenu && openIndex() === i ? childId(i) : null"
                  [attr.aria-label]="item.ariaLabel ?? null"
                  [attr.title]="item.title ?? null"
                  [tabindex]="tabbable() === i ? 0 : -1"
                  [class]="itemClasses(item, openIndex() === i)"
                  (click)="onItemClick($event, item, i)"
                  (mouseenter)="onHover(i)"
                  (focus)="current.set(i)"
                >
                  <ng-container *ngTemplateOutlet="body; context: { $implicit: item, hasSubmenu: submenu }" />
                </button>
              }
              @if (submenu && openIndex() === i) {
                <cyr-menu-panel
                  [panelId]="childId(i)"
                  [items]="childrenOf(item)"
                  [level]="level() + 1"
                  floating
                  placement="side"
                  [anchor]="itemElement(i)"
                  [ariaLabelledBy]="itemId(i)"
                  [focusFirst]="openedByKeyboard"
                  [itemTemplate]="itemTemplate()"
                  [menuClass]="submenuClass()"
                  [submenuClass]="submenuClass()"
                  (closed)="onChildClosed(i)"
                />
              }
            </div>
          }
        }
      }
    </div>

    <ng-template #body let-item let-submenu="hasSubmenu">
      @if (itemTemplate(); as tpl) {
        <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item, hasSubmenu: submenu }" />
      } @else {
        @if (item.icon) {
          <cyr-builtin-icon [icon]="item.icon" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
        }
        <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
        @if (item.badge) {
          <span class="rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-primary">{{ item.badge }}</span>
        }
      }
      @if (submenu) {
        <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" class="ms-auto shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
      }
    </ng-template>
  `,
  host: { class: 'contents' },
})
export class CyrMenuPanelComponent {
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Depth of the panel: 0 for the root list. */
  readonly level = input(0, { transform: numberAttribute });
  readonly panelId = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Floats in the top layer next to the anchor instead of being part of the page. */
  readonly floating = input(false, { transform: booleanAttribute });
  /** Element or point the floating panel opens from. */
  readonly anchor = input<CyrMenuAnchor>(null);
  /** side opens beside the anchor, as submenus do; below opens under it, as dropdowns do. */
  readonly placement = input<'side' | 'below'>('below');
  /** Focuses the first item when the panel opens. */
  readonly focusFirst = input(false, { transform: booleanAttribute });
  readonly itemTemplate = input<TemplateRef<CyrMenuPanelItemContext> | undefined>(undefined);
  readonly menuClass = input<string | undefined>(undefined);
  /** Extra classes for the submenus. */
  readonly submenuClass = input<string | undefined>(undefined);

  /** Asks the parent to close this panel, after Escape or Arrow Left. */
  readonly closed = output<void>();

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly host = inject(CYR_MENU_HOST);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  private readonly ownId = `cyr-menu-panel-${++panelSequence}`;
  protected get id(): string {
    return this.panelId() ?? this.ownId;
  }
  protected readonly position = signal({ left: 0, top: 0 });
  protected readonly current = signal<number | null>(null);
  /** Index of the item whose submenu is open. */
  readonly openIndex = signal<number | null>(null);
  protected openedByKeyboard = false;

  /** Indexes of the items that can get the focus, in order. */
  private readonly enabled = computed(() =>
    this.items()
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.visible !== false && !item.separator && !item.disabled)
      .map(({ index }) => index),
  );

  /** The root list keeps one item in the tab order; floating panels move the focus themselves. */
  protected readonly tabbable = computed(() => {
    if (this.floating()) {
      return null;
    }
    const current = this.current();
    const enabled = this.enabled();
    return current !== null && enabled.includes(current) ? current : (enabled[0] ?? null);
  });

  protected readonly panelClasses = computed(() =>
    cn(
      'flex min-w-48 flex-col rounded-md border border-border bg-popover p-ui-1 font-theme text-ui tracking-ui text-popover-foreground outline-none',
      this.floating() ? 'fixed inset-auto z-(--ui-layer) m-0 max-h-[calc(100dvh-1rem)] overflow-x-hidden overflow-y-auto shadow-lg cyr-menu-enter' : 'z-50 w-full',
      this.menuClass(),
    ),
  );

  constructor() {
    afterNextRender(
      () => {
        if (!this.floating()) {
          return;
        }
        const panel = this.panel().nativeElement;
        panel.style.setProperty('--ui-layer', `${cyrNextLayer()}`);
        // A submenu is inside the panel that opened it: only the first one can be out of the dialog.
        const modal = cyrMoveToTopModal(this.element.nativeElement);
        if (modal !== null) {
          this.element.nativeElement.setAttribute('data-moved', '');
          const close = () => this.host.closeAll(false);
          modal.addEventListener('close', close);
          this.destroyRef.onDestroy(() => modal.removeEventListener('close', close));
        }
        panel.showPopover?.();
        this.place();
        // Follow the anchor while any container scrolls.
        if (this.anchor() instanceof HTMLElement) {
          const follow = () => this.place(true);
          this.document.addEventListener('scroll', follow, { capture: true, passive: true });
          this.destroyRef.onDestroy(() => this.document.removeEventListener('scroll', follow, { capture: true }));
        }
        if (this.focusFirst()) {
          this.focusIndex(this.enabled()[0]);
        }
      },
      { injector: this.injector },
    );
  }

  protected hasSubmenu(item: CyrMenuItem): boolean {
    return cyrHasSubmenu(item);
  }

  protected childrenOf(item: CyrMenuItem): readonly CyrMenuItem[] {
    return cyrVisibleMenuItems(item.items);
  }

  protected itemId(index: number): string {
    return `${this.id}-item-${index}`;
  }

  protected childId(index: number): string {
    return `${this.id}-sub-${index}`;
  }

  protected itemElement(index: number): HTMLElement | null {
    return this.panel().nativeElement.querySelector<HTMLElement>(`:scope > div > [data-index="${index}"]`);
  }

  protected itemClasses(item: CyrMenuItem, expanded: boolean): string {
    return cn(
      'flex w-full cursor-pointer select-none items-center gap-ui-2 rounded-sm px-ui-3 py-ui-2 text-start no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      expanded && 'bg-accent text-accent-foreground',
      item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
      item.itemClass,
    );
  }

  /** Closes the open submenu, and the ones inside it. */
  closeSubmenus(): void {
    this.openIndex.set(null);
  }

  /** Focuses the first enabled item. */
  focusFirstItem(): void {
    this.focusIndex(this.enabled()[0]);
  }

  /** Focuses the last enabled item. */
  focusLastItem(): void {
    const enabled = this.enabled();
    this.focusIndex(enabled[enabled.length - 1]);
  }

  /** Places the floating panel next to its anchor, inside the viewport. */
  private place(following = false): void {
    const panel = this.panel().nativeElement;
    const view = this.document.defaultView;
    const width = view?.innerWidth ?? 0;
    const height = view?.innerHeight ?? 0;
    const box = panel.getBoundingClientRect();
    const anchor = this.anchor();
    const rtl = getComputedStyle(panel).direction === 'rtl';
    let left = 0;
    let top = 0;
    if (anchor instanceof HTMLElement) {
      const rect = anchor.getBoundingClientRect();
      const side = this.placement() === 'side';
      const placed = cyrComputeOverlayPlacement(rect, box, { width, height }, side
        ? { side: rtl ? 'left' : 'right', align: 'start', gap: -4, margin: 8, flipAlign: false }
        : { side: 'bottom', align: 'start', gap: 4, margin: 8, rtl });
      left = placed.left;
      top = side ? rect.top - 5 : placed.top;
      cyrLinkOverlay(panel, anchor);
      cyrHideWithAnchor(panel, anchor);
    } else if (anchor) {
      left = anchor.x;
      top = anchor.y;
    }
    left = Math.max(8, Math.min(left, width - box.width - 8));
    if (!following) {
      top = Math.max(8, Math.min(top, height - box.height - 8));
    }
    this.position.set({ left, top });
  }

  protected onHover(index: number): void {
    const item = this.items()[index];
    if (item.disabled) {
      return;
    }
    this.openedByKeyboard = false;
    this.openIndex.set(this.hasSubmenu(item) ? index : null);
  }

  protected onItemClick(event: Event, item: CyrMenuItem, index: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (this.hasSubmenu(item)) {
      // A pointer click opens; Enter and Space open and move the focus inside.
      const keyboard = (event as MouseEvent).detail === 0;
      this.openSubmenu(index, keyboard);
      return;
    }
    this.host.select(item, event);
  }

  private openSubmenu(index: number, keyboard: boolean): void {
    this.openedByKeyboard = keyboard;
    if (this.openIndex() === index) {
      if (keyboard) {
        // Already open: move the focus into it.
        this.openIndex.set(null);
        afterNextRender(() => this.openIndex.set(index), { injector: this.injector });
      }
      return;
    }
    this.openIndex.set(index);
  }

  protected onChildClosed(index: number): void {
    this.openIndex.set(null);
    this.focusIndex(index);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    // Keys of nested panels bubble through this one: handle only its own items.
    if (target.closest('[role="menu"]') !== this.panel().nativeElement) {
      return;
    }
    const enabled = this.enabled();
    const attr = target.getAttribute('data-index');
    const index = attr === null ? -1 : Number(attr);
    const position = enabled.indexOf(index);
    const item = index >= 0 ? this.items()[index] : undefined;
    const rtl = getComputedStyle(target).direction === 'rtl';
    const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: number | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = enabled[(position + 1) % enabled.length];
        break;
      case 'ArrowUp':
        next = enabled[(position - 1 + enabled.length) % enabled.length];
        break;
      case 'Home':
      case 'PageUp':
        next = enabled[0];
        break;
      case 'End':
      case 'PageDown':
        next = enabled[enabled.length - 1];
        break;
      case forwardKey:
        event.preventDefault();
        if (item && this.hasSubmenu(item) && !item.disabled) {
          this.openSubmenu(index, true);
        } else {
          this.host.sideKey?.(1, this.level());
        }
        return;
      case backKey:
        event.preventDefault();
        if (this.level() > 1 || (this.level() === 1 && !this.host.sideKey?.(-1, this.level()))) {
          this.closed.emit();
        }
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        target.click();
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        if (this.level() > 0) {
          this.closed.emit();
        } else {
          this.host.closeAll(true);
        }
        return;
      case 'Tab':
        // Moved into a dialog it is at its end: the focus goes on from the element that opened it.
        this.host.closeAll(target.closest('[data-moved]') !== null);
        return;
      default:
        if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
          next = this.matchByLetter(event.key, position);
        }
        if (next === undefined) {
          return;
        }
    }
    event.preventDefault();
    this.focusIndex(next);
  }

  private matchByLetter(letter: string, from: number): number | undefined {
    const enabled = this.enabled();
    const ordered = [...enabled.slice(from + 1), ...enabled.slice(0, from + 1)];
    return ordered.find((index) => (this.items()[index].label ?? '').toLowerCase().startsWith(letter.toLowerCase()));
  }

  private focusIndex(index: number | undefined): void {
    if (index === undefined) {
      return;
    }
    this.current.set(index);
    if (this.openIndex() !== null && this.openIndex() !== index) {
      this.openIndex.set(null);
    }
    this.itemElement(index)?.focus({ preventScroll: this.floating() });
  }
}
