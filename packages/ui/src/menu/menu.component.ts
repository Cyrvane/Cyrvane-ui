import { cyrComputeOverlayPlacement, cyrLinkOverlay, cyrNextLayer, cyrOverlayContains } from '../overlay/overlay';
import { cyrMoveToTopModal } from '../overlay/modal-stack';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  Renderer2,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { type CyrMenuItem } from '../utils/models';

export interface CyrMenuItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

export interface CyrMenuItemContext {
  $implicit: CyrMenuItem;
}

let menuSequence = 0;

const visibleOf = (items: readonly CyrMenuItem[] | undefined): readonly CyrMenuItem[] =>
  (items ?? []).filter((item) => item.visible !== false);

/**
 * List of actions. Inline by default; with popup it floats next to the element that opens it
 * through toggle, show or showAt. An item with items becomes a labelled group.
 */
@Component({
  selector: 'cyr-menu',
  exportAs: 'cyrMenu',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: { class: 'cyr-chrome' },
  template: `
    @if (!popup() || open()) {
      <div
        #panel
        [id]="id"
        role="menu"
        aria-orientation="vertical"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="ariaLabelledBy() ?? null"
        [attr.popover]="popup() ? 'manual' : null"
        [class]="panelClass()"
        [style.left.px]="popup() ? position().left : null"
        [style.top.px]="popup() ? position().top : null"
        (keydown)="onKeydown($event)"
      >
        @for (item of rootItems(); track $index; let i = $index) {
          @if (item.separator) {
            <div role="separator" class="-mx-1 my-1 h-px bg-border"></div>
          } @else if (item.items) {
            <div role="group" [attr.aria-labelledby]="item.label ? id + '-group-' + i : null">
              @if (item.label) {
                <div
                  [id]="id + '-group-' + i"
                  role="presentation"
                  class="px-ui-3 pb-1 pt-ui-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  {{ item.label }}
                </div>
              }
              @for (child of childrenOf(item); track $index; let j = $index) {
                @if (child.separator) {
                  <div role="separator" class="-mx-1 my-1 h-px bg-border"></div>
                } @else {
                  <ng-container *ngTemplateOutlet="entry; context: { $implicit: child, key: i + '-' + j }" />
                }
              }
            </div>
          } @else {
            <ng-container *ngTemplateOutlet="entry; context: { $implicit: item, key: '' + i }" />
          }
        }
      </div>
    }

    <ng-template #entry let-item let-key="key">
      @if (item.url && !item.disabled) {
        <a
          role="menuitem"
          [attr.data-key]="key"
          [href]="item.url"
          [attr.target]="item.target ?? null"
          [attr.aria-label]="item.ariaLabel ?? null"
          [attr.title]="item.title ?? null"
          [tabindex]="tabbable() === key ? 0 : -1"
          [class]="itemClass(item)"
          (click)="activate($event, item)"
          (focus)="current.set(key)"
        >
          <ng-container *ngTemplateOutlet="body; context: { $implicit: item }" />
        </a>
      } @else {
        <button
          type="button"
          role="menuitem"
          [attr.data-key]="key"
          [attr.aria-disabled]="item.disabled || null"
          [attr.aria-label]="item.ariaLabel ?? null"
          [attr.title]="item.title ?? null"
          [tabindex]="tabbable() === key ? 0 : -1"
          [class]="itemClass(item)"
          (click)="activate($event, item)"
          (focus)="current.set(key)"
        >
          <ng-container *ngTemplateOutlet="body; context: { $implicit: item }" />
        </button>
      }
    </ng-template>

    <ng-template #body let-item>
      @if (itemTemplate(); as tpl) {
        <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item }" />
      } @else {
        @if (item.icon) {
          <cyr-builtin-icon [icon]="item.icon" sizeClass="size-4" class="text-muted-foreground" aria-hidden="true" />
        }
        <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
        @if (item.badge) {
          <span class="rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-primary">{{ item.badge }}</span>
        }
      }
    </ng-template>
  `,
})
export class CyrMenuComponent {
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Floats next to the element that opens it instead of being part of the page. */
  readonly popup = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Extra classes for the panel. */
  readonly menuClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrMenuItemClickEvent>();
  readonly shown = output<void>();
  readonly hidden = output<void>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrMenuItemContext>>('item');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  readonly id = `cyr-menu-${++menuSequence}`;
  readonly open = signal(false);
  protected readonly position = signal({ left: 0, top: 0 });
  protected readonly current = signal<string | null>(null);

  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private trigger: HTMLElement | null = null;
  private returnFocus: HTMLElement | null = null;
  private removeListeners: (() => void)[] = [];

  protected readonly rootItems = computed(() => visibleOf(this.items()));

  /** Keys of the items that can get the focus, in order. */
  private readonly enabledKeys = computed(() => {
    const keys: string[] = [];
    this.rootItems().forEach((item, i) => {
      if (item.separator) {
        return;
      }
      if (item.items) {
        visibleOf(item.items).forEach((child, j) => {
          if (!child.separator && !child.disabled) {
            keys.push(`${i}-${j}`);
          }
        });
      } else if (!item.disabled) {
        keys.push(`${i}`);
      }
    });
    return keys;
  });

  protected readonly tabbable = computed(() => {
    if (this.popup()) {
      return null;
    }
    const current = this.current();
    const keys = this.enabledKeys();
    return current !== null && keys.includes(current) ? current : (keys[0] ?? null);
  });

  protected readonly panelClass = computed(() =>
    cn(
      'flex min-w-48 flex-col rounded-md border border-border bg-popover p-ui-1 font-theme text-ui tracking-ui text-popover-foreground',
      this.popup() ? 'fixed z-(--ui-layer) m-0 inset-auto overflow-auto shadow-lg cyr-menu-enter' : 'z-50 w-full max-w-xs',
      this.menuClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.detach());
  }

  protected childrenOf(item: CyrMenuItem): readonly CyrMenuItem[] {
    return visibleOf(item.items);
  }

  protected itemClass(item: CyrMenuItem): string {
    return cn(
      'flex w-full cursor-pointer select-none items-center gap-ui-2 rounded-sm px-ui-3 py-ui-2 text-start no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
      item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
      item.itemClass,
    );
  }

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
    const rect = target?.getBoundingClientRect();
    this.trigger = target;
    this.openAt(rect ? rect.left : 0, rect ? rect.bottom + 4 : 0, rect?.top);
  }

  /** Opens the popup at a point of the screen, for example where the pointer is. */
  showAt(x: number, y: number): void {
    this.trigger = null;
    this.openAt(x, y);
  }

  hide(restoreFocus = true): void {
    if (!this.open()) {
      return;
    }
    this.detach();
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

  private openAt(x: number, y: number, flipTop?: number): void {
    if (!this.popup()) {
      return;
    }
    const wasOpen = this.open();
    const active = this.document.activeElement;
    // Opened again at another place, the focus is on one of its items: it still goes back where it was.
    this.returnFocus = this.trigger ?? (wasOpen ? this.returnFocus : active instanceof HTMLElement ? active : null);
    if (this.trigger) {
      this.renderer.setAttribute(this.trigger, 'aria-haspopup', 'menu');
      this.renderer.setAttribute(this.trigger, 'aria-expanded', 'true');
      this.renderer.setAttribute(this.trigger, 'aria-controls', this.id);
    }
    this.position.set({ left: x, top: y });
    this.open.set(true);
    afterNextRender(
      () => {
        const panel = this.panel()?.nativeElement;
        if (!panel) {
          return;
        }
        panel.style.setProperty('--ui-layer', `${cyrNextLayer()}`);
        if (this.returnFocus) {
          cyrLinkOverlay(panel, this.returnFocus);
        }
        const modal = cyrMoveToTopModal(panel);
        if (modal !== null) {
          const close = () => this.hide(false);
          modal.addEventListener('close', close);
          this.removeListeners.push(() => modal.removeEventListener('close', close));
        }
        if (!panel.matches(':popover-open')) {
          panel.showPopover?.();
        }
        const view = this.document.defaultView;
        const width = view?.innerWidth ?? 0;
        const height = view?.innerHeight ?? 0;
        const box = panel.getBoundingClientRect();
        // From a trigger the anchor is its box; from a point, an empty box there.
        const anchor =
          flipTop !== undefined
            ? { left: x, top: flipTop, right: x, bottom: y - 4, width: 0, height: y - 4 - flipTop }
            : { left: x, top: y, right: x, bottom: y, width: 0, height: 0 };
        const { left, top } = cyrComputeOverlayPlacement(anchor, box, { width, height }, {
          side: 'bottom',
          align: 'start',
          gap: flipTop !== undefined ? 4 : 0,
        });
        this.position.set({ left, top });
        this.focusKey(this.enabledKeys()[0]);
      },
      { injector: this.injector },
    );
    if (!wasOpen) {
      this.attach();
      this.shown.emit();
    }
  }

  private attach(): void {
    this.detach();
    const view = this.document.defaultView;
    const outside = (event: Event) => {
      const panel = this.panel()?.nativeElement;
      if (event.target instanceof Node && cyrOverlayContains([panel, this.trigger], event.target)) {
        return;
      }
      this.hide(false);
    };
    const close = () => this.hide(false);
    const scroll = (event: Event) => {
      if (!this.panel()?.nativeElement.contains(event.target as Node | null)) {
        this.hide(false);
      }
    };
    this.document.addEventListener('pointerdown', outside, true);
    this.document.addEventListener('scroll', scroll, true);
    view?.addEventListener('resize', close);
    view?.addEventListener('blur', close);
    this.removeListeners = [
      () => this.document.removeEventListener('pointerdown', outside, true),
      () => this.document.removeEventListener('scroll', scroll, true),
      () => view?.removeEventListener('resize', close),
      () => view?.removeEventListener('blur', close),
    ];
  }

  private detach(): void {
    this.removeListeners.forEach((remove) => remove());
    this.removeListeners = [];
  }

  protected activate(event: Event, item: CyrMenuItem): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    this.hide();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const keys = this.enabledKeys();
    const key = (event.target as HTMLElement).getAttribute('data-key');
    const index = key === null ? -1 : keys.indexOf(key);
    let next: string | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = keys[(index + 1) % keys.length];
        break;
      case 'ArrowUp':
        next = keys[(index - 1 + keys.length) % keys.length];
        break;
      case 'Home':
        next = keys[0];
        break;
      case 'End':
        next = keys[keys.length - 1];
        break;
      case 'Escape':
        if (this.popup()) {
          event.preventDefault();
          event.stopPropagation();
          this.hide();
        }
        return;
      case 'Tab':
        if (this.popup()) {
          event.preventDefault();
          this.hide();
        }
        return;
      case ' ':
        event.preventDefault();
        (event.target as HTMLElement).click();
        return;
      default:
        if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
          next = this.matchByLetter(event.key, index);
        }
        if (next === undefined) {
          return;
        }
    }
    event.preventDefault();
    this.focusKey(next);
  }

  private matchByLetter(letter: string, from: number): string | undefined {
    const keys = this.enabledKeys();
    const label = (key: string) => {
      const [i, j] = key.split('-').map(Number);
      const root = this.rootItems()[i];
      return (j === undefined ? root : visibleOf(root.items)[j])?.label ?? '';
    };
    const ordered = [...keys.slice(from + 1), ...keys.slice(0, from + 1)];
    return ordered.find((key) => label(key).toLowerCase().startsWith(letter.toLowerCase()));
  }

  private focusKey(key: string | undefined): void {
    if (key === undefined) {
      return;
    }
    this.current.set(key);
    this.panel()?.nativeElement.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: this.popup() });
  }
}
