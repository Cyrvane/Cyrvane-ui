import {
  Component,
  Directive,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { CyrDrawerComponent } from '../drawer/drawer.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTooltipDirective } from '../tooltip/tooltip.directive';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import type { CyrMenuItem } from '../utils/models';

export type CyrSidebarSide = 'start' | 'end';
export type CyrSidebarVariant = 'default' | 'floating';
export type CyrSidebarCollapsible = 'icon' | 'offcanvas' | 'none';

export interface CyrSidebarItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

let sidebarSequence = 0;

/**
 * Application sidebar. On wide screens it sits next to the content and can collapse to icons
 * or hide; below the breakpoint it opens as a drawer over the page.
 */
@Component({
  selector: 'cyr-sidebar',
  imports: [NgTemplateOutlet, CyrDrawerComponent],
  template: `
    <ng-template #body>
      <div class="flex h-full min-h-0 flex-col">
        <ng-content />
      </div>
    </ng-template>
    @if (isMobile()) {
      <cyr-drawer
        [(visible)]="mobileOpen"
        [position]="side()"
        [size]="width()"
        [showHeader]="false"
        [ariaLabel]="label()"
        contentClass="p-0"
        panelClass="bg-sidebar"
      >
        <ng-container *ngTemplateOutlet="body" />
      </cyr-drawer>
    } @else {
      <nav
        [id]="id"
        [attr.aria-label]="label()"
        [class]="navClasses()"
        [style.width]="currentWidth()"
        [attr.inert]="hidden() ? '' : null"
      >
        <div [class]="innerClasses()">
          <ng-container *ngTemplateOutlet="body" />
        </div>
      </nav>
    }
  `,
  host: {
    class:
      'group/sidebar relative block shrink-0 self-stretch transition-[width] duration-200 ease-out motion-reduce:transition-none',
    '[attr.data-collapsed]': 'iconOnly() ? "" : null',
    '[class.z-20]': 'floatsOver() || showBackdrop()',
    '[style.width]': 'isMobile() ? "0px" : reservedWidth()',
    '(mouseenter)': 'onPointerEnter()',
    '(mouseleave)': 'onPointerLeave()',
    '(focusin)': 'onPointerEnter()',
    '(focusout)': 'onFocusOut($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class CyrSidebarComponent {
  /** Side of the screen. start and end follow the text direction. */
  readonly side = input<CyrSidebarSide>('start');
  /** floating separates the sidebar from the edges with a margin, a border and rounded corners. */
  readonly variant = input<CyrSidebarVariant>('default');
  /** How the sidebar collapses on wide screens: to icons, out of the screen, or not at all. */
  readonly collapsible = input<CyrSidebarCollapsible>('icon');
  /** Whether the sidebar is collapsed on wide screens. Supports two-way binding. */
  readonly collapsed = model(false);
  /** Whether the drawer is open on narrow screens. Supports two-way binding. */
  readonly mobileOpen = model(false);
  /** Width in pixels below which the sidebar opens as a drawer. 0 turns the drawer off. */
  readonly mobileBreakpoint = input(768, { transform: numberAttribute });
  /** Width when expanded, as a CSS length. */
  readonly width = input('16rem');
  /**
   * Width when collapsed to icons, as a CSS length. By default, the width that leaves each icon centered where it
   * already is in the open sidebar, so the icons do not move while it collapses.
   */
  readonly collapsedWidth = input('calc(var(--spacing-ui-2) * 4 + 1rem)');
  /** When expanded, covers the content instead of pushing it; the content keeps the collapsed width. */
  readonly overlay = input(false, { transform: booleanAttribute });
  /** While collapsed to icons, expands over the content when the pointer or the focus enters it. */
  readonly openOnHover = input(false, { transform: booleanAttribute });
  /** Dims the content while the sidebar is expanded; pressing the dimmed area collapses it. */
  readonly backdrop = input(false, { transform: booleanAttribute });
  /** Name of the navigation landmark. By default, the translated "Navigation". */
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  readonly id = `cyr-sidebar-${++sidebarSequence}`;
  readonly isMobile = signal(false);
  /** Expanded temporarily by openOnHover. */
  readonly peek = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Shown expanded on a wide screen, by its state or by openOnHover. */
  private readonly open = computed(() => !this.collapsed() || this.peek());
  /** Only icons are shown: collapsed to icons on a wide screen. */
  readonly iconOnly = computed(() => !this.isMobile() && !this.open() && this.collapsible() === 'icon');
  /** Out of the screen: collapsed offcanvas on a wide screen. */
  readonly hidden = computed(() => !this.isMobile() && !this.open() && this.collapsible() === 'offcanvas');
  /** Whether the sidebar is visible and expanded, for triggers. */
  readonly expanded = computed(() => (this.isMobile() ? this.mobileOpen() : !this.collapsed()));
  /** Whether the dimmed area is shown; read by cyr-sidebar-layout. */
  readonly showBackdrop = computed(
    () => this.backdrop() && !this.isMobile() && this.open() && this.collapsible() !== 'none',
  );
  /** The expanded sidebar covers the content instead of taking space. */
  protected readonly floatsOver = computed(() => !this.isMobile() && this.open() && (this.overlay() || this.peek()));

  protected readonly label = computed(() => this.ariaLabel() ?? this.texts().common.navigation);

  /**
   * The width plus what surrounds the content: the border on the side of the page, or for floating its margin and
   * the border all around. The content keeps the given width, so a collapsed sidebar keeps the icons centered and a
   * 2rem logo or avatar fits without being cut.
   */
  private outer(width: string): string {
    return this.variant() === 'floating' ? `calc(${width} + 2 * var(--spacing-ui-2) + 2px)` : `calc(${width} + 1px)`;
  }

  private readonly collapsedSpace = computed(() => {
    switch (this.collapsible()) {
      case 'icon':
        return this.outer(this.collapsedWidth());
      case 'offcanvas':
        return '0px';
      default:
        return this.outer(this.width());
    }
  });

  protected readonly currentWidth = computed(() => (this.open() ? this.outer(this.width()) : this.collapsedSpace()));
  /** Space taken in the layout. */
  protected readonly reservedWidth = computed(() => (this.floatsOver() ? this.collapsedSpace() : this.currentWidth()));

  protected readonly navClasses = computed(() =>
    cn(
      'top-0 h-full max-h-svh overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none',
      this.floatsOver() ? cn('absolute bottom-0', this.side() === 'start' ? 'start-0' : 'end-0') : 'sticky',
      this.variant() === 'floating' && 'p-ui-2',
    ),
  );

  protected readonly innerClasses = computed(() =>
    cn(
      // Follows the nav as it animates: the items keep their layout and their text fades instead of moving.
      'flex h-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground',
      this.variant() === 'floating'
        ? 'rounded-lg border border-sidebar-border shadow-sm'
        : this.side() === 'start'
          ? 'border-e border-sidebar-border'
          : 'border-s border-sidebar-border',
      this.floatsOver() && this.variant() !== 'floating' && 'shadow-lg',
      this.hidden() && 'invisible',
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
        const update = () => this.isMobile.set(query.matches);
        update();
        query.addEventListener('change', update);
        onCleanup(() => query.removeEventListener('change', update));
      });
    }
  }

  /** Collapses or expands the sidebar, or opens or closes the drawer on narrow screens. */
  toggle(): void {
    if (this.isMobile()) {
      this.mobileOpen.update((open) => !open);
    } else if (this.collapsible() !== 'none') {
      this.peek.set(false);
      this.collapsed.update((value) => !value);
    }
  }

  /** Collapses the sidebar on wide screens, or closes the drawer on narrow ones. */
  collapse(): void {
    this.peek.set(false);
    if (this.isMobile()) {
      this.mobileOpen.set(false);
    } else if (this.collapsible() !== 'none') {
      this.collapsed.set(true);
    }
  }

  /** Called by the items: closes the drawer after navigating on narrow screens. */
  closeMobile(): void {
    if (this.isMobile()) {
      this.mobileOpen.set(false);
    }
  }

  protected onPointerEnter(): void {
    if (this.openOnHover() && !this.isMobile() && this.collapsed() && this.collapsible() === 'icon') {
      this.peek.set(true);
    }
  }

  protected onPointerLeave(): void {
    this.peek.set(false);
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.peek() && (next == null || !this.host.nativeElement.contains(next))) {
      this.peek.set(false);
    }
  }

  protected onEscape(event: Event): void {
    if (this.peek() || this.showBackdrop()) {
      event.preventDefault();
      event.stopPropagation();
      this.collapse();
    }
  }
}

/** Area at the top of the sidebar, for a logo or a switcher. */
@Component({
  selector: 'cyr-sidebar-header',
  template: `<ng-content />`,
  host: { class: 'flex shrink-0 flex-col gap-ui-2 p-ui-2' },
})
export class CyrSidebarHeaderComponent {}

/** Area at the bottom of the sidebar, for the user or settings. */
@Component({
  selector: 'cyr-sidebar-footer',
  template: `<ng-content />`,
  host: { class: 'mt-auto flex shrink-0 flex-col gap-ui-2 p-ui-2' },
})
export class CyrSidebarFooterComponent {}

/** Scrollable middle area of the sidebar. */
@Component({
  selector: 'cyr-sidebar-content',
  template: `<ng-content />`,
  host: { class: 'flex min-h-0 flex-1 flex-col gap-ui-2 overflow-y-auto overflow-x-hidden' },
})
export class CyrSidebarContentComponent {}

/** Labeled section of the sidebar. */
@Component({
  selector: 'cyr-sidebar-group',
  template: `
    @if (label()) {
      <div [id]="labelId" [class]="labelClasses()">{{ label() }}</div>
    }
    <ng-content />
  `,
  host: {
    class: 'flex flex-col p-ui-2',
    role: 'group',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
  },
})
export class CyrSidebarGroupComponent {
  readonly label = input<string | undefined>(undefined);
  private readonly sidebar = inject(CyrSidebarComponent, { optional: true });
  protected readonly labelId = `cyr-sidebar-group-${++sidebarSequence}`;
  protected readonly labelClasses = computed(() =>
    cn(
      'flex h-8 shrink-0 items-center overflow-hidden whitespace-nowrap px-ui-2 text-xs font-medium text-muted-foreground transition-opacity duration-200 ease-out motion-reduce:transition-none',
      // Collapsed to icons, the label keeps its row, so the icons below it do not move, and fades out.
      this.sidebar?.iconOnly() && 'opacity-0',
    ),
  );
}

/** What the icon template of cyr-sidebar-nav receives: the item to draw the icon of. */
export interface CyrSidebarNavIconContext {
  $implicit: CyrMenuItem;
}

/**
 * Draws the icon of each item of a cyr-sidebar-nav in place of the built-in icon named by item.icon,
 * for example with an icon library: `<ng-template cyrSidebarNavIcon let-item>…</ng-template>`.
 */
@Directive({ selector: 'ng-template[cyrSidebarNavIcon]' })
export class CyrSidebarNavIconDirective {
  readonly template = inject<TemplateRef<CyrSidebarNavIconContext>>(TemplateRef);

  static ngTemplateContextGuard(_directive: CyrSidebarNavIconDirective, context: unknown): context is CyrSidebarNavIconContext {
    return true;
  }
}

/**
 * List of navigation items. Items with url render links; items with items open a submenu, which
 * may hold submenus of its own.
 * Pass the active item through activeId to mark it as the current page.
 */
@Component({
  selector: 'cyr-sidebar-nav',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrTooltipDirective],
  template: `
    <ng-template #icon let-item>
      @if (iconTemplate(); as custom) {
        <span class="inline-flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
          <ng-container *ngTemplateOutlet="custom.template; context: { $implicit: item }" />
        </span>
      } @else if (item.icon) {
        <cyr-builtin-icon [icon]="item.icon" sizeClass="size-4" class="shrink-0" aria-hidden="true" />
      }
    </ng-template>
    <!-- One level of the menu; a submenu draws the next one, so folders can go inside folders. -->
    <ng-template #level let-items let-depth="depth">
      @for (item of items; track item.id ?? $index) {
        @let children = visibleChildren(item);
        @let key = keyOf(item, $index, depth);
        @let sub = depth > 0;
        <li [class]="item.itemClass ?? ''">
          @if (children.length > 0) {
            <button
              type="button"
              [class]="itemClasses(hasActiveChild(item) && (iconOnly() || !isOpen(key)), item.disabled, sub)"
              [disabled]="item.disabled"
              [attr.aria-expanded]="isOpen(key)"
              [attr.aria-controls]="submenuId(key)"
              [attr.aria-label]="iconOnly() && !sub ? (item.ariaLabel ?? item.label) : (item.ariaLabel ?? null)"
              [cyrTooltip]="iconOnly() && !sub ? item.label : undefined"
              tooltipPosition="right"
              (click)="toggleSubmenu(key)"
            >
              <ng-container *ngTemplateOutlet="icon; context: { $implicit: item }" />
              <span [class]="sub ? 'min-w-0 flex-1 truncate text-start' : labelClasses()">{{ item.label }}</span>
              <cyr-builtin-icon
                icon="chevron-right"
                sizeClass="size-4"
                [class]="chevronClasses(isOpen(key))"
                aria-hidden="true"
              />
            </button>
            @if (isOpen(key) && !iconOnly()) {
              <ul [id]="submenuId(key)" class="m-0 ms-ui-4 flex list-none flex-col gap-0.5 border-s border-sidebar-border py-0.5 ps-ui-2">
                <ng-container *ngTemplateOutlet="level; context: { $implicit: children, depth: depth + 1 }" />
              </ul>
            }
          } @else if (item.url && !item.disabled) {
            <a
              [href]="item.url"
              [attr.target]="item.target ?? null"
              [class]="itemClasses(isActive(item), false, sub)"
              [attr.aria-current]="isActive(item) ? 'page' : null"
              [attr.aria-label]="iconOnly() && !sub ? (item.ariaLabel ?? item.label) : (item.ariaLabel ?? null)"
              [cyrTooltip]="iconOnly() && !sub ? item.label : undefined"
              tooltipPosition="right"
              (click)="select(item, $event)"
            >
              <ng-container *ngTemplateOutlet="icon; context: { $implicit: item }" />
              <span [class]="sub ? 'truncate' : labelClasses()">{{ item.label }}</span>
              @if (item.badge) {
                <span [class]="badgeClasses()">{{ item.badge }}</span>
              }
            </a>
          } @else {
            <button
              type="button"
              [class]="itemClasses(isActive(item), item.disabled, sub)"
              [disabled]="item.disabled"
              [attr.aria-current]="isActive(item) ? 'page' : null"
              [attr.aria-label]="iconOnly() && !sub ? (item.ariaLabel ?? item.label) : (item.ariaLabel ?? null)"
              [cyrTooltip]="iconOnly() && !sub ? item.label : undefined"
              tooltipPosition="right"
              (click)="select(item, $event)"
            >
              <ng-container *ngTemplateOutlet="icon; context: { $implicit: item }" />
              <span [class]="sub ? 'truncate' : labelClasses()">{{ item.label }}</span>
              @if (item.badge) {
                <span [class]="badgeClasses()">{{ item.badge }}</span>
              }
            </button>
          }
        </li>
      }
    </ng-template>
    <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
      <ng-container *ngTemplateOutlet="level; context: { $implicit: visibleItems(), depth: 0 }" />
    </ul>
  `,
  host: { class: 'block' },
})
export class CyrSidebarNavComponent {
  readonly items = input<readonly CyrMenuItem[]>([]);
  /** id of the item of the current page. Supports two-way binding; selecting an item updates it. */
  readonly activeId = model<string | undefined>(undefined);
  /** Emits when an item is pressed. Call preventDefault on the original event to handle links in a router. */
  readonly itemClick = output<CyrSidebarItemClickEvent>();

  /** Template that draws the icon of each item, in place of the built-in icons. */
  protected readonly iconTemplate = contentChild(CyrSidebarNavIconDirective);

  private readonly sidebar = inject(CyrSidebarComponent, { optional: true });
  private readonly navId = `cyr-sidebar-nav-${++sidebarSequence}`;
  protected readonly iconOnly = computed(() => this.sidebar?.iconOnly() ?? false);
  protected readonly visibleItems = computed(() => this.items().filter((item) => item.visible !== false && !item.separator));

  /**
   * Submenus open by the user, plus the ones that contain the active item, at any depth: they open
   * when the page changes to one of their items too (a link elsewhere on the page, the browser's
   * back), not only when the items change.
   */
  private readonly openKeys = linkedSignal<{ items: readonly CyrMenuItem[]; active: string | undefined }, ReadonlySet<string>>({
    source: () => ({ items: this.visibleItems(), active: this.activeId() }),
    computation: ({ items }, previous) => {
      const keys = new Set(previous?.value ?? []);
      const walk = (list: readonly CyrMenuItem[], depth: number) =>
        list.forEach((item, index) => {
          const children = this.visibleChildren(item);
          if (children.length > 0 && this.hasActiveChild(item)) {
            keys.add(this.keyOf(item, index, depth));
            walk(children, depth + 1);
          }
        });
      walk(items, 0);
      return keys;
    },
  });

  protected visibleChildren(item: CyrMenuItem): readonly CyrMenuItem[] {
    return (item.items ?? []).filter((child) => child.visible !== false && !child.separator);
  }

  protected keyOf(item: CyrMenuItem, index: number, depth = 0): string {
    return item.id ?? `${depth}-${index}-${item.label ?? ''}`;
  }

  protected submenuId(key: string): string {
    return `${this.navId}-${key.replace(/[^\w-]/g, '')}`;
  }

  protected isOpen(key: string): boolean {
    return this.openKeys().has(key);
  }

  /**
   * The current page is one of its items, at any depth: the parent shows as current while its
   * submenu is closed or the sidebar shows only icons, so the place is never lost.
   */
  protected hasActiveChild(item: CyrMenuItem): boolean {
    return this.visibleChildren(item).some((child) => this.isActive(child) || this.hasActiveChild(child));
  }

  protected isActive(item: CyrMenuItem): boolean {
    return item.id != null && item.id === this.activeId();
  }

  protected toggleSubmenu(key: string): void {
    if (this.iconOnly()) {
      // Collapsed to icons: expand the sidebar to show the submenu.
      this.sidebar?.collapsed.set(false);
      this.openKeys.update((keys) => new Set(keys).add(key));
      return;
    }
    this.openKeys.update((keys) => {
      const next = new Set(keys);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  protected select(item: CyrMenuItem, event: Event): void {
    if (item.disabled) {
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    if (item.id != null) {
      this.activeId.set(item.id);
    }
    this.sidebar?.closeMobile();
  }

  /** The label stays in its place and fades out while the sidebar collapses to icons. */
  protected labelClasses(): string {
    return cn('min-w-0 flex-1 truncate text-start transition-opacity duration-200 ease-out motion-reduce:transition-none', this.iconOnly() && 'opacity-0');
  }

  protected badgeClasses(): string {
    return cn(
      'ms-auto shrink-0 rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground transition-opacity duration-200 ease-out motion-reduce:transition-none',
      this.iconOnly() && 'opacity-0',
    );
  }

  protected chevronClasses(open: boolean): string {
    return cn(
      'ms-auto shrink-0 transition-[rotate,opacity] duration-200 ease-out motion-reduce:transition-none',
      open ? 'rotate-90 rtl:-rotate-90' : 'rtl:rotate-180',
      this.iconOnly() && 'opacity-0',
    );
  }

  protected itemClasses(active: boolean, disabled: boolean | undefined, child = false): string {
    return cn(
      'flex w-full cursor-pointer select-none items-center gap-ui-2 overflow-hidden whitespace-nowrap rounded-md px-ui-2 text-sm text-sidebar-foreground no-underline outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
      child ? 'h-7' : 'h-8',
      active && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
      disabled && 'pointer-events-none opacity-50',
    );
  }
}

/** Button that collapses or expands the sidebar, or opens it on narrow screens. */
@Component({
  selector: 'cyr-sidebar-trigger',
  imports: [CyrBuiltinIconComponent],
  template: `
    <button
      type="button"
      class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      [disabled]="target() == null"
      [attr.aria-label]="ariaLabel() ?? texts().common.toggleSidebar"
      [attr.aria-expanded]="target()?.expanded() ?? null"
      [attr.aria-controls]="target() && !target()!.isMobile() ? target()!.id : null"
      (click)="target()?.toggle()"
    >
      <cyr-builtin-icon [icon]="target()?.isMobile() ? 'menu' : 'panel-left'" sizeClass="size-4" class="rtl:-scale-x-100" aria-hidden="true" />
    </button>
  `,
  host: { class: 'inline-flex' },
})
export class CyrSidebarTriggerComponent {
  /** Sidebar to control. Inside a cyr-sidebar-layout, the layout's sidebar is used by default. */
  readonly sidebar = input<CyrSidebarComponent | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  private readonly layout = inject(forwardRef(() => CyrSidebarLayoutComponent), { optional: true });
  protected readonly target = computed(() => this.sidebar() ?? this.layout?.sidebar());
}

/** Places a sidebar next to the main content and lets triggers inside find it. */
@Component({
  selector: 'cyr-sidebar-layout',
  template: `
    <ng-content />
    @if (sidebar()?.showBackdrop()) {
      <div
        class="absolute inset-0 z-10 bg-black/50"
        animate.enter="cyr-fade-enter"
        animate.leave="cyr-fade-leave"
        aria-hidden="true"
        (click)="sidebar()?.collapse()"
      ></div>
    }
  `,
  host: { class: 'relative flex w-full', '[class.flex-row-reverse]': 'sidebar()?.side() === "end"' },
})
export class CyrSidebarLayoutComponent {
  readonly sidebar = contentChild(CyrSidebarComponent, { descendants: true });
}
