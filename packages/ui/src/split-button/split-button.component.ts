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
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { CyrButtonComponent } from '../button/button.component';
import { type ButtonSeverity, type ButtonSize, type ButtonVariant } from '../button/button.models';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTooltipDirective, type CyrTooltipOptions } from '../tooltip/tooltip.directive';
import { cyrPanelClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside } from '../overlay/overlay';
import { CyrI18n } from '../utils/i18n';
import { type MotionOptions, type CyrAppendToTarget, type CyrMenuItem } from '../utils/models';
import { type SplitButtonIconPosition } from './split-button.models';

let splitButtonSequence = 0;
let splitButtonLayerSequence = 1050;

@Component({
  selector: 'cyr-split-button',
  exportAs: 'cyrSplitButton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrTooltipDirective, CyrBuiltinIconComponent],
  host: {
    class: 'inline-flex cyr-chrome',
    '[attr.dir]': 'dirAttr()',
  },
  template: `
    <div #rootEl class="relative inline-flex">
      <div [class]="groupClasses()">
        <cyr-button
          #mainBtn
          [label]="label()"
          [icon]="icon()"
          [iconPos]="iconPos()"
          [severity]="severity()"
          [variant]="variant()"
          [size]="size()"
          [raised]="raised()"
          [rounded]="rounded()"
          [text]="text()"
          [outlined]="outlined()"
          [plain]="plain()"
          [autofocus]="autofocus()"
          [tabindex]="tabindex()"
          [disabled]="isMainButtonDisabled()"
          [buttonClass]="mainButtonClass()"
          [cyrTooltip]="tooltip()"
          [tooltipOptions]="tooltipOptions()"
          [tooltipDisabled]="isTooltipDisabled()"
          (onClick)="handleMainClick($event)"
        >
          @if (contentTemplate(); as customContent) {
            <ng-template #content>
              <ng-container *ngTemplateOutlet="customContent" />
            </ng-template>
          }
        </cyr-button>

        <button
          data-cyr-ripple="button"
          #dropdownBtn
          type="button"
          [class]="dropdownButtonClasses()"
          [disabled]="isMenuButtonDisabled()"
          [attr.tabindex]="tabindexAttr()"
          [attr.aria-label]="resolvedExpandAriaLabel()"
          aria-haspopup="menu"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="ariaControlsAttr()"
          (click)="handleDropdownClick($event)"
          (keydown)="onDropdownKeydown($event)"
        >
          @if (dropdownIconTemplate(); as customDropdownIcon) {
            <ng-container *ngTemplateOutlet="customDropdownIcon" />
          } @else {
            <cyr-builtin-icon [icon]="dropdownIcon()" fallback="chevron-down" />
          }
        </button>
      </div>
    </div>

    <ng-template #menuPortal>
      <div
        [id]="menuId"
        role="menu"
        tabindex="-1"
        [attr.dir]="dirAttr()"
        [attr.data-motion-disabled]="isMotionDisabled()"
        [class]="menuClasses()"
        [style.z-index]="menuZIndex()"
        [style.--ui-split-menu-duration]="motionDuration()"
        [style.--ui-split-menu-easing]="motionEasing()"
        (keydown)="onMenuKeydown($event)"
      >
        @for (item of visibleItems(); track trackItem($index, item)) {
          @if (item.separator === true) {
            <div role="separator" class="my-ui-1 h-px bg-border"></div>
          } @else if (item.url !== undefined) {
            <a
              data-cyr-ripple="item"
              role="menuitem"
              [href]="itemHref(item)"
              [attr.target]="itemTarget(item)"
              [attr.title]="itemTitle(item)"
              [attr.aria-label]="itemAriaLabel(item)"
              [attr.aria-disabled]="itemDisabledAttr(item)"
              [attr.data-disabled]="item.disabled === true"
              [tabindex]="itemTabindex(item)"
              [class]="menuItemClass(item)"
              (click)="activateItem($event, item)"
            >
              @if (item.icon !== undefined) {
                <cyr-builtin-icon [icon]="item.icon" />
              }
              <span class="flex-1 truncate">{{ item.label }}</span>
              @if (item.badge !== undefined) {
                <span class="ml-auto inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-semibold text-secondary-foreground">
                  {{ item.badge }}
                </span>
              }
            </a>
          } @else {
            <button
              data-cyr-ripple="item"
              type="button"
              role="menuitem"
              [disabled]="item.disabled === true"
              [attr.title]="itemTitle(item)"
              [attr.aria-label]="itemAriaLabel(item)"
              [attr.aria-disabled]="itemDisabledAttr(item)"
              [class]="menuItemClass(item)"
              (click)="activateItem($event, item)"
            >
              @if (item.icon !== undefined) {
                <cyr-builtin-icon [icon]="item.icon" />
              }
              <span class="flex-1 truncate text-left">{{ item.label }}</span>
              @if (item.badge !== undefined) {
                <span class="ml-auto inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-semibold text-secondary-foreground">
                  {{ item.badge }}
                </span>
              }
            </button>
          }
        }
      </div>
    </ng-template>
  `,
  styles: `
    @keyframes cyr-split-menu-enter {
      from {
        opacity: 0;
        scale: 0.97;
      }

      to {
        opacity: 1;
        scale: 1;
      }
    }

    .cyr-split-menu:not([data-motion-disabled='true']) {
      animation: cyr-split-menu-enter var(--ui-split-menu-duration, 120ms)
        var(--ui-split-menu-easing, cubic-bezier(0, 0, 0.2, 1));
    }

    @media (prefers-reduced-motion: reduce) {
      .cyr-split-menu {
        animation: none;
      }
    }
  `,
})
export class CyrSplitButtonComponent {
  readonly model = input<readonly CyrMenuItem[] | undefined>(undefined);
  readonly items = input<readonly CyrMenuItem[] | undefined>(undefined);
  readonly severity = input<ButtonSeverity | null | undefined>(undefined);
  readonly variant = input<ButtonVariant | undefined>(undefined);
  readonly raised = input(false, { transform: booleanAttribute });
  readonly rounded = input(false, { transform: booleanAttribute });
  readonly text = input(false, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });
  readonly size = input<ButtonSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  readonly plain = input(false, { transform: booleanAttribute });
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<SplitButtonIconPosition>('left');
  readonly label = input<string | undefined>(undefined);
  readonly tooltip = input<string | undefined>(undefined);
  readonly tooltipOptions = input<CyrTooltipOptions | undefined>(undefined);
  readonly dropdownIcon = input<string | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('body');
  readonly dir = input<string | undefined>(undefined);
  readonly expandAriaLabel = input<string | undefined>(undefined);
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly menuButtonDisabled = input(false, { transform: booleanAttribute });
  readonly buttonDisabled = input(false, { transform: booleanAttribute });

  readonly onClick = output<MouseEvent>();
  readonly activated = output<void>();
  readonly onMenuHide = output<void>();
  readonly onMenuShow = output<void>();
  readonly onDropdownClick = output<MouseEvent>();
  readonly selected = output<CyrMenuItem>();

  readonly contentTemplate = contentChild<TemplateRef<void>>('content');
  readonly dropdownIconTemplate = contentChild<TemplateRef<void>>('dropdownicon');

  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('rootEl');
  private readonly dropdownButton = viewChild<ElementRef<HTMLButtonElement>>('dropdownBtn');
  private readonly menuPortalTemplate = viewChild<TemplateRef<void>>('menuPortal');

  private readonly viewContainer = inject(ViewContainerRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++splitButtonSequence;
  readonly menuId = `cyr-split-button-menu-${this.instanceId}`;
  readonly open = signal(false);
  private readonly layerZIndex = signal(splitButtonLayerSequence);

  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.menuPortalTemplate(),
    anchor: () => this.rootElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ matchWidth: 'min' }),
    place: (panel, anchor, container) => this.placeInside(panel, anchor, container),
    outside: () => this.hideMenu(false),
  });

  /** The open menu. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private pendingInitialFocus: 'first' | 'last' | 'none' = 'none';

  readonly resolvedItems = computed<readonly CyrMenuItem[]>(() => {
    const fromModel = this.model();
    if (fromModel !== undefined) {
      return fromModel;
    }
    const fromItems = this.items();
    if (fromItems !== undefined) {
      return fromItems;
    }
    return [];
  });

  readonly visibleItems = computed<readonly CyrMenuItem[]>(() =>
    this.resolvedItems().filter((item) => item.visible !== false),
  );

  readonly isMainButtonDisabled = computed(() => this.disabled() || this.buttonDisabled());
  readonly isMenuButtonDisabled = computed(() => this.disabled() || this.menuButtonDisabled());
  readonly isTooltipDisabled = computed(() => this.tooltip() === undefined);

  readonly dirAttr = computed<string | null>(() => {
    const value = this.dir();
    if (value !== undefined && value.length > 0) {
      return value;
    }
    return null;
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const value = this.tabindex();
    if (value !== undefined) {
      return value;
    }
    return null;
  });

  readonly resolvedExpandAriaLabel = computed(() => {
    const custom = this.expandAriaLabel();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().common.moreActions;
  });

  readonly ariaControlsAttr = computed<string | null>(() => {
    if (this.open()) {
      return this.menuId;
    }
    return null;
  });

  readonly groupClasses = computed(() => {
    let radius = 'rounded-md';
    if (this.rounded()) {
      radius = 'rounded-full';
    }
    let shadow = '';
    if (this.raised()) {
      shadow = 'shadow-md';
    }
    return cn('inline-flex items-stretch', radius, shadow);
  });

  readonly mainButtonClass = computed(() => {
    let radius = 'rounded-r-none';
    if (this.rounded()) {
      radius = 'rounded-l-full rounded-r-none';
    }
    return cn(radius, 'shadow-none');
  });

  readonly dropdownButtonClasses = computed(() => {
    const visual = this.computeDropdownVisualClasses();
    const sizing = this.computeDropdownSizeClasses();
    let radius = 'rounded-l-none rounded-r-md';
    if (this.rounded()) {
      radius = 'rounded-l-none rounded-r-full';
    }
    let separator = 'border-l border-primary-foreground/20';
    if (this.outlined() || this.variant() === 'outline' || this.variant() === 'outlined') {
      separator = '-ml-px';
    } else if (this.text() || this.variant() === 'ghost' || this.variant() === 'text') {
      separator = 'border-l border-border';
    } else if (this.severity() === 'secondary' || this.variant() === 'secondary') {
      separator = 'border-l border-border';
    }
    return cn(
      'cursor-pointer inline-flex items-center justify-center font-theme text-ui font-ui transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
      visual,
      sizing,
      radius,
      separator,
    );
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

  readonly menuZIndex = computed(() => this.layerZIndex());

  readonly menuClasses = computed(() => {
    let positionClass = 'fixed';
    if (!this.usesBodyAppend()) {
      positionClass = 'absolute';
    }
    let enterClass = '';
    const motion = this.motionOptions();
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    return cn('cyr-chrome cyr-split-menu', cyrPanelClass, positionClass, 'outline-none', enterClass);
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });

    this.destroyRef.onDestroy(() => {
      this.unmountPortal();
    });
  }

  handleMainClick(event: MouseEvent): void {
    this.activated.emit();
    this.onClick.emit(event);
  }

  handleDropdownClick(event: MouseEvent): void {
    if (this.isMenuButtonDisabled()) {
      return;
    }
    this.onDropdownClick.emit(event);
    if (this.open()) {
      this.hideMenu(false);
      return;
    }
    this.pendingInitialFocus = 'none';
    this.showMenu();
  }

  onDropdownKeydown(event: KeyboardEvent): void {
    if (this.isMenuButtonDisabled()) {
      return;
    }
    // Opened with a click, the focus stays on this button: Escape closes the menu from here too.
    if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.hideMenu(true);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.openAndFocus('first');
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.openAndFocus('last');
    }
  }

  onMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hideMenu(true);
      return;
    }
    const items = this.focusableMenuItems();
    if (items.length === 0) {
      return;
    }
    const active = this.document.activeElement;
    const currentIndex = items.findIndex((el) => el === active);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      let nextIndex = currentIndex + 1;
      if (currentIndex === -1 || nextIndex >= items.length) {
        nextIndex = 0;
      }
      const next = items[nextIndex];
      if (next !== undefined) {
        next.focus();
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      let prevIndex = currentIndex - 1;
      if (currentIndex <= 0) {
        prevIndex = items.length - 1;
      }
      const prev = items[prevIndex];
      if (prev !== undefined) {
        prev.focus();
      }
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      const first = items[0];
      if (first !== undefined) {
        first.focus();
      }
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      const last = items[items.length - 1];
      if (last !== undefined) {
        last.focus();
      }
    }
  }

  activateItem(event: Event, item: CyrMenuItem): void {
    if (item.disabled === true) {
      event.preventDefault();
      return;
    }
    if (item.command !== undefined) {
      item.command({ originalEvent: event, item });
    }
    this.selected.emit(item);
    const shouldRestoreFocus = event instanceof KeyboardEvent || (event instanceof MouseEvent && event.detail === 0);
    this.hideMenu(shouldRestoreFocus);
  }

  choose(item: CyrMenuItem): void {
    if (item.disabled === true) {
      return;
    }
    if (item.command !== undefined) {
      item.command({ item });
    }
    this.selected.emit(item);
    this.hideMenu(false);
  }

  trackItem(index: number, item: CyrMenuItem): string {
    if (item.id !== undefined) {
      return item.id;
    }
    if (item.label !== undefined) {
      return `${index}-${item.label}`;
    }
    return `${index}`;
  }

  itemHref(item: CyrMenuItem): string | null {
    if (item.disabled === true || item.url === undefined) {
      return null;
    }
    return item.url;
  }

  itemTarget(item: CyrMenuItem): string | null {
    if (item.target !== undefined) {
      return item.target;
    }
    return null;
  }

  itemTitle(item: CyrMenuItem): string | null {
    if (item.title !== undefined) {
      return item.title;
    }
    return null;
  }

  itemAriaLabel(item: CyrMenuItem): string | null {
    if (item.ariaLabel !== undefined) {
      return item.ariaLabel;
    }
    if (item.label !== undefined) {
      return item.label;
    }
    return null;
  }

  itemDisabledAttr(item: CyrMenuItem): boolean | null {
    if (item.disabled === true) {
      return true;
    }
    return null;
  }

  itemTabindex(item: CyrMenuItem): number {
    if (item.disabled === true) {
      return -1;
    }
    return 0;
  }

  menuItemClass(item: CyrMenuItem): string {
    return cn(
      'flex w-full cursor-pointer items-center gap-ui-2 rounded-md px-ui-3 py-ui-2 text-left text-ui text-popover-foreground outline-none transition-colors hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
      item.itemClass,
    );
  }

  private openAndFocus(target: 'first' | 'last'): void {
    this.pendingInitialFocus = target;
    if (this.open()) {
      this.applyMenuFocus(target);
      return;
    }
    this.showMenu();
  }

  private showMenu(): void {
    splitButtonLayerSequence += 1;
    this.layerZIndex.set(splitButtonLayerSequence);
    this.open.set(true);
    this.onMenuShow.emit();
  }

  private hideMenu(restoreFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.onMenuHide.emit();
    if (restoreFocus) {
      const btn = this.dropdownButton();
      if (btn !== undefined) {
        btn.nativeElement.focus();
      }
    }
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    if (this.overlay.attach() === undefined) {
      return;
    }

    const focusTarget = this.pendingInitialFocus;
    this.pendingInitialFocus = 'none';
    if (focusTarget !== 'none') {
      queueMicrotask(() => {
        if (!this.open()) {
          return;
        }
        this.applyMenuFocus(focusTarget);
      });
    }
  }

  private unmountPortal(): void {
    this.overlay.detach(false);
  }

  /**
   * Snaps a position to whole device pixels. With a fractional position the icons are
   * re-snapped to the pixel grid when the open animation ends, and they visibly shift.
   */
  private devicePx(value: number): string {
    const ratio = this.document.defaultView?.devicePixelRatio || 1;
    return `${Math.round(value * ratio) / ratio}px`;
  }

  /** With appendTo self the menu hangs below the button. */
  private placeInside(panel: HTMLElement, anchor: HTMLElement, container: HTMLElement): boolean {
    if (container !== this.hostRef.nativeElement && container !== anchor) {
      return false;
    }
    const rect = anchor.getBoundingClientRect();
    panel.style.top = this.devicePx(rect.height + 4);
    panel.style.left = '0px';
    panel.style.minWidth = `${rect.width}px`;
    cyrFlipInside(panel, anchor, container);
    return true;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.appendTo();
    if (target === 'self') {
      const root = this.rootElement();
      if (root !== undefined) {
        return root.nativeElement;
      }
      return this.hostRef.nativeElement;
    }
    if (target instanceof HTMLElement) {
      return target;
    }
    if (target !== null && target !== undefined && typeof target === 'object' && 'nativeElement' in target) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private usesBodyAppend(): boolean {
    return this.resolveAppendContainer() === this.document.body;
  }

  private focusableMenuItems(): HTMLElement[] {
    const panel = this.portalRootEl;
    if (panel === undefined) {
      return [];
    }
    const nodes = panel.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled]):not([data-disabled="true"])',
    );
    return Array.from(nodes);
  }

  private applyMenuFocus(target: 'first' | 'last'): void {
    const items = this.focusableMenuItems();
    if (items.length === 0) {
      return;
    }
    if (target === 'first') {
      const first = items[0];
      if (first !== undefined) {
        first.focus();
      }
      return;
    }
    const last = items[items.length - 1];
    if (last !== undefined) {
      last.focus();
    }
  }

  private computeDropdownSizeClasses(): string {
    const raw = this.size() ?? this.cyrConfig.size();
    if (raw === 'small' || raw === 'sm') {
      return 'size-ui-control-sm px-0';
    }
    if (raw === 'large' || raw === 'lg') {
      return 'size-ui-control-lg px-0';
    }
    return 'size-ui-control-md px-0';
  }

  private computeDropdownVisualClasses(): string {
    const isOutline =
      this.outlined() || this.variant() === 'outline' || this.variant() === 'outlined';
    const isGhost = this.text() || this.variant() === 'ghost' || this.variant() === 'text';

    if (this.plain()) {
      if (isOutline) {
        return 'border border-border bg-transparent text-foreground hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
      }
      return 'bg-transparent text-muted-foreground hover:bg-accent active:bg-foreground/10 hover:text-foreground';
    }

    const sev = this.severity();
    if (sev !== undefined && sev !== null) {
      return this.severityDropdownClasses(sev, isOutline, isGhost);
    }

    if (this.variant() === 'secondary') {
      return 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70';
    }
    if (this.variant() === 'destructive') {
      return 'bg-destructive text-white hover:bg-destructive/90 active:bg-destructive/80 dark:bg-red-600 dark:hover:bg-red-600/90 dark:active:bg-red-600/80';
    }
    if (isOutline) {
      return 'border border-border bg-background hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
    }
    if (isGhost) {
      return 'hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
    }
    return 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80';
  }

  private severityDropdownClasses(
    sev: ButtonSeverity,
    isOutline: boolean,
    isGhost: boolean,
  ): string {
    if (sev === 'secondary') {
      if (isOutline) {
        return 'border border-border bg-background text-secondary-foreground hover:bg-secondary/60 active:bg-foreground/10';
      }
      if (isGhost) {
        return 'text-secondary-foreground hover:bg-secondary/60 active:bg-foreground/10';
      }
      return 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70';
    }
    if (sev === 'danger' || sev === 'destructive') {
      if (isOutline) {
        return 'border border-destructive bg-background text-destructive hover:bg-destructive/10 active:bg-destructive/20';
      }
      if (isGhost) {
        return 'text-destructive hover:bg-destructive/10 active:bg-destructive/20';
      }
      return 'bg-destructive text-white hover:bg-destructive/90 active:bg-destructive/80 dark:bg-red-600 dark:hover:bg-red-600/90 dark:active:bg-red-600/80';
    }
    if (sev === 'success') {
      if (isOutline) {
        return 'border border-green-600 bg-background text-green-700 hover:bg-green-500/10 active:bg-green-500/20 dark:border-green-400 dark:text-green-300';
      }
      if (isGhost) {
        return 'text-green-700 hover:bg-green-500/10 active:bg-green-500/20 dark:text-green-300';
      }
      return 'bg-green-700 text-white hover:bg-green-700/90 active:bg-green-700/80';
    }
    if (sev === 'info') {
      if (isOutline) {
        return 'border border-blue-600 bg-background text-blue-700 hover:bg-blue-500/10 active:bg-blue-500/20 dark:border-blue-400 dark:text-blue-300';
      }
      if (isGhost) {
        return 'text-blue-700 hover:bg-blue-500/10 active:bg-blue-500/20 dark:text-blue-300';
      }
      return 'bg-blue-600 text-white hover:bg-blue-600/90 active:bg-blue-600/80';
    }
    if (sev === 'warn') {
      if (isOutline) {
        return 'border border-amber-500 bg-background text-amber-700 hover:bg-amber-500/10 active:bg-amber-500/20 dark:border-amber-400 dark:text-amber-300';
      }
      if (isGhost) {
        return 'text-amber-700 hover:bg-amber-500/10 active:bg-amber-500/20 dark:text-amber-300';
      }
      return 'bg-amber-500 text-amber-950 hover:bg-amber-500/90 active:bg-amber-500/80 dark:bg-amber-400 dark:text-amber-950 dark:hover:bg-amber-400/90 dark:active:bg-amber-400/80';
    }
    if (sev === 'help') {
      if (isOutline) {
        return 'border border-violet-600 bg-background text-violet-700 hover:bg-violet-500/10 active:bg-violet-500/20 dark:border-violet-400 dark:text-violet-300';
      }
      if (isGhost) {
        return 'text-violet-700 hover:bg-violet-500/10 active:bg-violet-500/20 dark:text-violet-300';
      }
      return 'bg-violet-600 text-white hover:bg-violet-600/90 active:bg-violet-600/80';
    }
    if (sev === 'contrast') {
      if (isOutline) {
        return 'border border-foreground bg-background text-foreground hover:bg-foreground/10 active:bg-foreground/20';
      }
      if (isGhost) {
        return 'text-foreground hover:bg-foreground/10 active:bg-foreground/20';
      }
      return 'bg-foreground text-background hover:bg-foreground/90 active:bg-foreground/80';
    }
    if (isOutline) {
      return 'border border-primary bg-background text-primary hover:bg-primary/10 active:bg-primary/20';
    }
    if (isGhost) {
      return 'text-primary hover:bg-primary/10 active:bg-primary/20';
    }
    return 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80';
  }
}
