import {
  Component,
  DOCUMENT,
  Directive,
  ElementRef,
  Injector,
  Renderer2,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  contentChild,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CYR_MENU_HOST,
  CyrMenuPanelComponent,
  type CyrMenuAnchor,
  type CyrMenuHost,
  type CyrMenuPanelItemContext,
} from '../menu/menu-panel.component';
import { cyrOverlayContains } from '../overlay/overlay';
import type { CyrMenuItem } from '../utils/models';

export interface CyrTieredMenuItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

/** Replaces the content of each item: `<ng-template cyrTieredMenuItem let-item>…</ng-template>`. */
@Directive({ selector: 'ng-template[cyrTieredMenuItem]' })
export class CyrTieredMenuItemDirective {
  readonly template = inject<TemplateRef<CyrMenuPanelItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrTieredMenuItemDirective, context: unknown): context is CyrMenuPanelItemContext {
    return true;
  }
}

/**
 * Menu whose items open submenus beside them, level after level. Inline by default;
 * with popup it floats next to the element that opens it.
 */
@Component({
  selector: 'cyr-tiered-menu',
  exportAs: 'cyrTieredMenu',
  imports: [CyrMenuPanelComponent],
  providers: [{ provide: CYR_MENU_HOST, useExisting: forwardRef(() => CyrTieredMenuComponent) }],
  template: `
    @if (!popup() || open()) {
      <cyr-menu-panel
        [items]="items()"
        [floating]="popup()"
        placement="below"
        [anchor]="anchor()"
        [focusFirst]="popup()"
        [ariaLabel]="ariaLabel()"
        [ariaLabelledBy]="ariaLabelledBy()"
        [itemTemplate]="itemTemplate()?.template"
        [menuClass]="menuClass()"
        [submenuClass]="submenuClass()"
      />
    }
  `,
  host: {
    class: 'cyr-chrome block',
    '[class.w-fit]': '!popup()',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(window:resize)': 'onViewportChange()',
    '(window:blur)': 'onViewportChange()',
  },
})
export class CyrTieredMenuComponent implements CyrMenuHost {
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Floats next to the element that opens it instead of being part of the page. */
  readonly popup = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Extra classes for the root list. */
  readonly menuClass = input<string | undefined>(undefined);
  /** Extra classes for the submenus. */
  readonly submenuClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrTieredMenuItemClickEvent>();
  readonly shown = output<void>();
  readonly hidden = output<void>();

  protected readonly itemTemplate = contentChild(CyrTieredMenuItemDirective);
  private readonly root = viewChild(CyrMenuPanelComponent);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  readonly open = signal(false);
  protected readonly anchor = signal<CyrMenuAnchor>(null);
  private trigger: HTMLElement | null = null;
  private returnFocus: HTMLElement | null = null;

  /** Opens or closes the popup next to the element of the event. */
  toggle(event: Event): void {
    if (this.open()) {
      this.hide();
    } else {
      this.show(event);
    }
  }

  /** Opens the popup below the element of the event. */
  show(event: Event): void {
    const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.openWith(target, target);
  }

  /** Opens the popup at a point of the screen, for example where the pointer is. */
  showAt(x: number, y: number): void {
    this.openWith({ x, y }, null);
  }

  hide(restoreFocus = true): void {
    if (!this.open()) {
      return;
    }
    if (this.trigger) {
      this.renderer.setAttribute(this.trigger, 'aria-expanded', 'false');
    }
    this.open.set(false);
    this.hidden.emit();
    if (restoreFocus && this.returnFocus?.isConnected) {
      this.returnFocus.focus();
    }
    this.returnFocus = null;
  }

  private openWith(anchor: CyrMenuAnchor, trigger: HTMLElement | null): void {
    if (!this.popup()) {
      return;
    }
    if (this.trigger && this.trigger !== trigger) {
      this.renderer.setAttribute(this.trigger, 'aria-expanded', 'false');
    }
    this.trigger = trigger;
    const active = this.document.activeElement;
    // Opened again at another place, the focus is on one of its items: it still goes back where it was.
    this.returnFocus = trigger ?? (this.open() ? this.returnFocus : active instanceof HTMLElement ? active : null);
    if (this.trigger) {
      this.renderer.setAttribute(this.trigger, 'aria-haspopup', 'menu');
      this.renderer.setAttribute(this.trigger, 'aria-expanded', 'true');
    }
    this.anchor.set(anchor);
    if (this.open()) {
      // Reopen at the new place: a new panel, once the current one is gone.
      this.open.set(false);
      afterNextRender(() => this.open.set(true), { injector: this.injector });
      return;
    }
    this.open.set(true);
    this.shown.emit();
  }

  select(item: CyrMenuItem, event: Event): void {
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    this.closeAll(true);
  }

  closeAll(restoreFocus: boolean): void {
    this.root()?.closeSubmenus();
    if (this.popup()) {
      this.hide(restoreFocus);
    }
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    // Opened from a dialog, the panel is in it and not in this element.
    const inside = [this.element.nativeElement, this.root()?.element.nativeElement, this.trigger];
    if (event.target instanceof Node && cyrOverlayContains(inside, event.target)) {
      return;
    }
    this.closeAll(false);
  }

  protected onViewportChange(): void {
    if (this.popup() && this.open()) {
      this.hide(false);
    } else {
      this.root()?.closeSubmenus();
    }
  }
}
