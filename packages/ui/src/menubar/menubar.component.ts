import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  Component,
  Directive,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import {
  CYR_MENU_HOST,
  CyrMenuPanelComponent,
  cyrHasSubmenu,
  cyrVisibleMenuItems,
  type CyrMenuHost,
  type CyrMenuPanelItemContext,
} from '../menu/menu-panel.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import type { CyrMenuItem } from '../utils/models';

export interface CyrMenubarItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

/** Replaces the content of each item of the submenus: `<ng-template cyrMenubarItem let-item>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrMenubarItem]' })
export class CyrMenubarItemDirective {
  readonly template = inject<TemplateRef<CyrMenuPanelItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrMenubarItemDirective, context: unknown): context is CyrMenuPanelItemContext {
    return true;
  }
}

let menubarSequence = 0;

/**
 * Horizontal bar of menus, as in desktop applications. Each item runs an action or opens a menu
 * below it, whose items can open submenus. On narrow screens it collapses into a button.
 */
@Component({
  selector: 'cyr-menubar',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrMenuPanelComponent],
  providers: [{ provide: CYR_MENU_HOST, useExisting: forwardRef(() => CyrMenubarComponent) }],
  template: `
    <div [class]="barClasses()">
      <ng-content select="[cyrMenubarStart]" />
      @if (isMobile()) {
        <button
          #mobileButton
          type="button"
          class="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-haspopup="menu"
          [attr.aria-expanded]="mobileOpen()"
          [attr.aria-controls]="mobileOpen() ? id + '-mobile' : null"
          [attr.aria-label]="ariaLabel() ?? texts().common.menu"
          (click)="toggleMobile($event)"
          (keydown)="onMobileKeydown($event)"
        >
          <cyr-builtin-icon icon="menu" sizeClass="size-5" aria-hidden="true" />
        </button>
        @if (mobileOpen()) {
          <cyr-menu-panel
            [panelId]="id + '-mobile'"
            [items]="items()"
            floating
            placement="below"
            [anchor]="mobileButton"
            [focusFirst]="mobileByKeyboard"
            [ariaLabel]="ariaLabel() ?? texts().common.menu"
            [itemTemplate]="itemTemplate()?.template"
            [menuClass]="submenuClass()"
            [submenuClass]="submenuClass()"
          />
        }
      } @else {
        <div
          role="menubar"
          [attr.aria-label]="ariaLabel() ?? null"
          class="flex min-w-0 flex-wrap items-center gap-0.5"
          (keydown)="onRootKeydown($event)"
        >
          @for (item of rootItems(); track $index; let i = $index) {
            @if (item.visible === false) {
            } @else if (item.separator) {
              <div role="separator" aria-orientation="vertical" class="mx-1 h-5 w-px bg-border"></div>
            } @else {
              @let submenu = hasSubmenu(item);
              <div role="none" class="contents">
                @if (item.url && !item.disabled && !submenu) {
                  <a
                    #rootItem
                    role="menuitem"
                    [id]="id + '-' + i"
                    [attr.data-index]="i"
                    [href]="item.url"
                    [attr.target]="item.target ?? null"
                    [attr.aria-label]="item.ariaLabel ?? null"
                    [tabindex]="tabbable() === i ? 0 : -1"
                    [class]="rootClasses(item, false)"
                    (click)="onRootClick($event, item, i)"
                    (pointerenter)="onRootHover(i, $event)"
                    (focus)="current.set(i)"
                  >
                    <ng-container *ngTemplateOutlet="rootBody; context: { $implicit: item, submenu: false }" />
                  </a>
                } @else {
                  <button
                    #rootItem
                    type="button"
                    role="menuitem"
                    [id]="id + '-' + i"
                    [attr.data-index]="i"
                    [attr.aria-disabled]="item.disabled || null"
                    [attr.aria-haspopup]="submenu ? 'menu' : null"
                    [attr.aria-expanded]="submenu ? openIndex() === i : null"
                    [attr.aria-controls]="submenu && openIndex() === i ? id + '-menu-' + i : null"
                    [attr.aria-label]="item.ariaLabel ?? null"
                    [tabindex]="tabbable() === i ? 0 : -1"
                    [class]="rootClasses(item, openIndex() === i)"
                    (click)="onRootClick($event, item, i)"
                    (pointerenter)="onRootHover(i, $event)"
                    (focus)="current.set(i)"
                  >
                    <ng-container *ngTemplateOutlet="rootBody; context: { $implicit: item, submenu: submenu }" />
                  </button>
                }
                @if (submenu && openIndex() === i) {
                  <cyr-menu-panel
                    [panelId]="id + '-menu-' + i"
                    [items]="childrenOf(item)"
                    [level]="1"
                    floating
                    placement="below"
                    [anchor]="rootElement(i)"
                    [focusFirst]="openedByKeyboard"
                    [ariaLabelledBy]="id + '-' + i"
                    [itemTemplate]="itemTemplate()?.template"
                    [menuClass]="submenuClass()"
                    [submenuClass]="submenuClass()"
                    (closed)="closeMenu(true)"
                  />
                }
              </div>
            }
          }
        </div>
      }
      <ng-content select="[cyrMenubarEnd]" />
    </div>

    <ng-template #rootBody let-item let-submenu="submenu">
      @if (item.icon) {
        <cyr-builtin-icon [icon]="item.icon" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
      }
      <span>{{ item.label }}</span>
      @if (item.badge) {
        <span class="rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-primary">{{ item.badge }}</span>
      }
      @if (submenu) {
        <cyr-builtin-icon icon="chevron-down" sizeClass="size-3.5" class="shrink-0 text-muted-foreground" aria-hidden="true" />
      }
    </ng-template>
  `,
  host: {
    class: 'cyr-chrome block',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(window:resize)': 'closeAll(false)',
    '(window:blur)': 'closeAll(false)',
  },
})
export class CyrMenubarComponent implements CyrMenuHost {
  readonly items = input.required<readonly CyrMenuItem[]>();
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Width in pixels below which the bar collapses into a button. 0 keeps the bar. */
  readonly mobileBreakpoint = input(768, { transform: numberAttribute });
  /** Extra classes for the bar. */
  readonly menuClass = input<string | undefined>(undefined);
  /** Extra classes for the menus and submenus. */
  readonly submenuClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrMenubarItemClickEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly itemTemplate = contentChild(CyrMenubarItemDirective);
  private readonly rootItemRefs = viewChildren<ElementRef<HTMLElement>>('rootItem');
  private readonly mobileButton = viewChild<ElementRef<HTMLButtonElement>>('mobileButton');
  /** The open menu. */
  private readonly panel = viewChild(CyrMenuPanelComponent);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly id = `cyr-menubar-${++menubarSequence}`;
  readonly isMobile = signal(false);
  protected readonly mobileOpen = signal(false);
  protected mobileByKeyboard = false;
  /** Index of the root item whose menu is open. */
  protected readonly openIndex = signal<number | null>(null);
  protected readonly current = signal<number | null>(null);
  protected openedByKeyboard = false;
  /** Item whose menu the pointer opened by moving over it: the click that follows does not close it. */
  private hovered: number | null = null;

  protected readonly rootItems = computed(() => this.items());

  private readonly enabled = computed(() =>
    this.items()
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.visible !== false && !item.separator && !item.disabled)
      .map(({ index }) => index),
  );

  protected readonly tabbable = computed(() => {
    const current = this.current();
    const enabled = this.enabled();
    return current !== null && enabled.includes(current) ? current : (enabled[0] ?? null);
  });

  protected readonly barClasses = computed(() =>
    cn(
      'flex min-h-12 items-center gap-ui-2 rounded-md border border-border bg-background shadow-field px-ui-2 py-ui-1 font-theme text-ui tracking-ui text-foreground',
      this.menuClass(),
    ),
  );

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect((onCleanup) => {
        const breakpoint = this.mobileBreakpoint();
        if (breakpoint <= 0) {
          this.isMobile.set(false);
          return;
        }
        const query = window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`);
        const update = () => {
          this.closeAll(false);
          this.isMobile.set(query.matches);
        };
        untracked(update);
        query.addEventListener('change', update);
        onCleanup(() => query.removeEventListener('change', update));
      });
    }
  }

  protected hasSubmenu(item: CyrMenuItem): boolean {
    return item.visible !== false && cyrHasSubmenu(item);
  }

  protected childrenOf(item: CyrMenuItem): readonly CyrMenuItem[] {
    return cyrVisibleMenuItems(item.items);
  }

  protected rootElement(index: number): HTMLElement | null {
    return this.rootItemRefs().find((ref) => ref.nativeElement.getAttribute('data-index') === String(index))?.nativeElement ?? null;
  }

  protected rootClasses(item: CyrMenuItem, expanded: boolean): string {
    return cn(
      'inline-flex h-8 cursor-pointer select-none items-center gap-ui-2 rounded-sm px-ui-3 text-sm font-medium no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
      expanded && 'bg-accent text-accent-foreground',
      item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
      item.itemClass,
    );
  }

  select(item: CyrMenuItem, event: Event): void {
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    this.closeAll(true);
  }

  closeAll(restoreFocus: boolean): void {
    if (this.mobileOpen()) {
      this.mobileOpen.set(false);
      if (restoreFocus) {
        this.mobileButton()?.nativeElement.focus();
      }
      return;
    }
    this.closeMenu(restoreFocus);
  }

  sideKey(direction: 1 | -1, level: number): boolean {
    if (this.isMobile() || this.openIndex() === null || (direction === -1 && level !== 1)) {
      return false;
    }
    const next = this.step(this.openIndex()!, direction);
    this.openMenuAt(next, true);
    return true;
  }

  /** Closes the open menu; with restoreFocus, focuses its item in the bar. */
  protected closeMenu(restoreFocus: boolean): void {
    const index = this.openIndex();
    this.hovered = null;
    this.openIndex.set(null);
    if (restoreFocus && index !== null) {
      this.focusRoot(index);
    }
  }

  private openMenuAt(index: number, keyboard: boolean): void {
    const item = this.items()[index];
    this.openedByKeyboard = keyboard;
    this.hovered = null;
    if (this.hasSubmenu(item)) {
      this.current.set(index);
      if (this.openIndex() === index) {
        // Open already, by the pointer: the keyboard goes into it.
        if (keyboard) {
          this.panel()?.focusFirstItem();
        }
        return;
      }
      this.openIndex.set(index);
    } else {
      this.openIndex.set(null);
      this.focusRoot(index);
    }
  }

  private step(from: number, direction: 1 | -1): number {
    const enabled = this.enabled();
    const position = enabled.indexOf(from);
    return enabled[(position + direction + enabled.length) % enabled.length];
  }

  private focusRoot(index: number): void {
    this.current.set(index);
    this.rootElement(index)?.focus();
  }

  protected toggleMobile(event: MouseEvent): void {
    this.mobileByKeyboard = event.detail === 0;
    // Some browsers do not focus a clicked button, and the keyboard goes on from it.
    this.mobileButton()?.nativeElement.focus();
    this.mobileOpen.update((open) => !open);
  }

  /** Opened with a click, the focus stays on the button: the keyboard goes on from there. */
  protected onMobileKeydown(event: KeyboardEvent): void {
    if (!this.mobileOpen() || (event.key !== 'Escape' && event.key !== 'ArrowDown')) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      this.closeAll(true);
    } else {
      this.panel()?.focusFirstItem();
    }
  }

  protected onRootClick(event: Event, item: CyrMenuItem, index: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (this.hasSubmenu(item)) {
      const keyboard = (event as MouseEvent).detail === 0;
      if (!keyboard) {
        // Some browsers do not focus a clicked button, and the keyboard goes on from it.
        this.focusRoot(index);
      }
      if (this.openIndex() === index && !keyboard) {
        if (this.hovered === index) {
          this.hovered = null;
        } else {
          this.openIndex.set(null);
        }
      } else {
        this.openMenuAt(index, keyboard);
      }
      return;
    }
    this.select(item, event);
  }

  protected onRootHover(index: number, event: PointerEvent): void {
    // A finger also enters what it touches: there the tap switches.
    if (event.pointerType === 'touch') {
      return;
    }
    // Once a menu is open, pointing at another item switches to its menu.
    if (this.openIndex() !== null && this.openIndex() !== index && !this.items()[index].disabled) {
      if (this.hasSubmenu(this.items()[index])) {
        this.openedByKeyboard = false;
        this.hovered = index;
        this.openIndex.set(index);
      } else {
        this.openIndex.set(null);
      }
    }
  }

  protected onRootKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('[role="menu"]')) {
      return;
    }
    const attr = target.getAttribute('data-index');
    if (attr === null) {
      return;
    }
    const index = Number(attr);
    const item = this.items()[index];
    const rtl = getComputedStyle(target).direction === 'rtl';
    const enabled = this.enabled();
    switch (event.key) {
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        event.preventDefault();
        this.focusRoot(this.step(index, 1));
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        event.preventDefault();
        this.focusRoot(this.step(index, -1));
        break;
      case 'Home':
        event.preventDefault();
        this.focusRoot(enabled[0]);
        break;
      case 'End':
        event.preventDefault();
        this.focusRoot(enabled[enabled.length - 1]);
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        if (this.hasSubmenu(item) && !item.disabled) {
          event.preventDefault();
          this.openMenuAt(index, true);
        }
        break;
      case 'Escape':
        if (this.openIndex() !== null) {
          // The key is for the menu: a dialog that holds the bar does not close too.
          event.preventDefault();
          event.stopPropagation();
          this.closeMenu(true);
        }
        break;
      default:
        if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const position = enabled.indexOf(index);
          const ordered = [...enabled.slice(position + 1), ...enabled.slice(0, position + 1)];
          const match = ordered.find((i) => (this.items()[i].label ?? '').toLowerCase().startsWith(event.key.toLowerCase()));
          if (match !== undefined) {
            event.preventDefault();
            this.focusRoot(match);
          }
        }
    }
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node | null)) {
      this.closeAll(false);
    }
  }
}
