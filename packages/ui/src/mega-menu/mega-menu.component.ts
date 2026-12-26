import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  Injector,
  afterNextRender,
  ElementRef,
  TemplateRef,
  booleanAttribute,
  contentChildren,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrIsComposing } from '../overlay/modal-stack';
import { cyrNextLayer, cyrOverlayContains } from '../overlay/overlay';
import { cn } from '../utils/cn';
import type { CyrMenuItem } from '../utils/models';

export interface CyrMegaMenuItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

let nextId = 0;

/** Context of a custom panel: `close` closes it, for example after a link is chosen. */
export interface CyrMegaMenuPanelContext {
  $implicit: CyrMenuItem;
  close: () => void;
}

/**
 * Custom content for the panel of the root entry whose `id` matches, instead of columns of links:
 * `<ng-template cyrMegaMenuPanel="products" let-close="close">…</ng-template>`.
 */
@Directive({ selector: 'ng-template[cyrMegaMenuPanel]' })
export class CyrMegaMenuPanelDirective {
  readonly key = input.required<string>({ alias: 'cyrMegaMenuPanel' });
  readonly template = inject<TemplateRef<CyrMegaMenuPanelContext>>(TemplateRef);
}

/**
 * Navigation bar whose entries open a wide panel with several columns of links.
 * Each root item holds groups in `items`; each group holds its links in `items`.
 */
@Component({
  selector: 'cyr-mega-menu',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <nav [attr.aria-label]="ariaLabel()" class="relative">
      <ul [class]="barClasses()">
        @for (root of items(); track root.id ?? root.label ?? $index; let i = $index) {
          @if (root.visible !== false) {
            <li class="list-none">
              @if (hasPanel(root)) {
                <button
                  type="button"
                  [id]="id + '-trigger-' + i"
                  [class]="triggerClasses(i)"
                  [disabled]="root.disabled"
                  [attr.aria-expanded]="openIndex() === i"
                  [attr.aria-controls]="id + '-panel-' + i"
                  (click)="onTriggerClick($event, i)"
                  (pointerenter)="onHover(i, $event)"
                  (keydown)="onTriggerKeydown($event, i)"
                >
                  @if (root.icon) {
                    <cyr-builtin-icon [icon]="root.icon" sizeClass="size-4" aria-hidden="true" />
                  }
                  {{ root.label }}
                  <cyr-builtin-icon
                    icon="chevron-down"
                    sizeClass="size-3.5"
                    aria-hidden="true"
                    class="transition-transform"
                    [class.rotate-180]="openIndex() === i"
                  />
                </button>
              } @else {
                <a
                  [attr.href]="root.disabled ? null : (root.url ?? '#')"
                  [attr.target]="root.target ?? null"
                  [attr.role]="root.disabled ? 'link' : null"
                  [attr.aria-disabled]="root.disabled || null"
                  [class]="triggerClasses(i)"
                  (click)="select(root, $event)"
                  (keydown)="onTriggerKeydown($event, i)"
                  >{{ root.label }}</a
                >
              }
            </li>
          }
        }
      </ul>
      @for (root of items(); track root.id ?? root.label ?? $index; let i = $index) {
        @if (openIndex() === i && hasPanel(root)) {
          <div
            [id]="id + '-panel-' + i"
            [class]="panelClasses(!!customPanel(root))"
            [style.--ui-layer]="layer()"
            animate.enter="cyr-fade-enter"
            (keydown)="onPanelKeydown($event, i)"
            (pointerleave)="onLeave($event)"
            (click)="onPanelClick($event)"
          >
            @if (customPanel(root); as panel) {
              <ng-container *ngTemplateOutlet="panel; context: { $implicit: root, close: closer }" />
            }
            @for (group of root.items; track group.id ?? group.label ?? $index; let g = $index) {
              @if (group.visible !== false) {
                <section class="flex min-w-0 flex-col gap-1" [attr.aria-labelledby]="id + '-group-' + i + '-' + g">
                  <h3
                    [id]="id + '-group-' + i + '-' + g"
                    class="px-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    {{ group.label }}
                  </h3>
                  <ul class="flex flex-col gap-0.5">
                    @for (link of group.items ?? []; track link.id ?? link.label ?? $index) {
                      @if (link.visible !== false) {
                        <li class="list-none">
                          <a
                            [attr.href]="link.disabled ? null : (link.url ?? '#')"
                            [attr.target]="link.target ?? null"
                            [attr.role]="link.disabled ? 'link' : null"
                            [attr.aria-disabled]="link.disabled || null"
                            [class]="linkClasses(link)"
                            (click)="select(link, $event)"
                          >
                            @if (link.icon) {
                              <cyr-builtin-icon [icon]="link.icon" sizeClass="size-4" class="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            }
                            <span class="flex min-w-0 flex-col">
                              <span class="font-medium">{{ link.label }}</span>
                              @if (link.title) {
                                <span class="text-xs text-muted-foreground">{{ link.title }}</span>
                              }
                            </span>
                          </a>
                        </li>
                      }
                    }
                  </ul>
                </section>
              }
            }
          </div>
        }
      }
    </nav>
  `,
  host: {
    class: 'cyr-chrome block',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CyrMegaMenuComponent {
  /** Root entries. An entry with `items` opens a panel whose columns are its groups. */
  readonly items = input.required<readonly CyrMenuItem[]>();
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Opens the panels when the pointer rests on an entry. */
  readonly openOnHover = input(false, { transform: booleanAttribute });
  /** Extra classes for the bar. */
  readonly menuClass = input<string | undefined>(undefined);
  /** Extra classes for the panels. */
  readonly panelClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrMegaMenuItemClickEvent>();

  private readonly panels = contentChildren(CyrMegaMenuPanelDirective);
  protected readonly closer = (): void => this.close();

  protected readonly id = `cyr-mega-menu-${nextId++}`;
  readonly openIndex = signal<number | null>(null);
  protected readonly layer = signal(1050);
  /** Entry whose panel the pointer opened by resting on it: the click that follows does not close it. */
  private hovered: number | null = null;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected barClasses(): string {
    return cn('flex flex-wrap items-center gap-1 rounded-lg border border-border bg-background p-1', this.menuClass());
  }

  protected triggerClasses(index: number): string {
    return cn(
      'inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
      this.openIndex() === index && 'bg-accent',
    );
  }

  protected panelClasses(custom: boolean): string {
    return cn(
      'absolute inset-x-0 top-full z-(--ui-layer) mt-1 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-lg',
      !custom && 'grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-4',
      this.panelClass(),
    );
  }

  /** Template given for an entry, matched by its `id`. */
  protected customPanel(root: CyrMenuItem): TemplateRef<CyrMegaMenuPanelContext> | undefined {
    return root.id === undefined ? undefined : this.panels().find((panel) => panel.key() === root.id)?.template;
  }

  protected hasPanel(root: CyrMenuItem): boolean {
    return !!root.items?.length || this.customPanel(root) !== undefined;
  }

  /** A link followed inside a custom panel closes it. */
  protected onPanelClick(event: Event): void {
    const link = (event.target as HTMLElement).closest('a[href]');
    if (link && !link.closest('[aria-disabled="true"]')) {
      this.close();
    }
  }

  protected linkClasses(link: CyrMenuItem): string {
    return cn(
      'flex items-start gap-2 rounded-md px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
      link.disabled && 'pointer-events-none opacity-50',
      link.itemClass,
    );
  }

  toggle(index: number): void {
    if (this.openIndex() === index) {
      this.close();
    } else {
      this.openAt(index);
    }
  }

  close(): void {
    this.hovered = null;
    this.openIndex.set(null);
  }

  private openAt(index: number): void {
    this.hovered = null;
    this.layer.set(cyrNextLayer());
    this.openIndex.set(index);
  }

  protected onTriggerClick(event: MouseEvent, index: number): void {
    // Some browsers do not focus a clicked button, and the keyboard goes on from it.
    (event.currentTarget as HTMLElement).focus();
    // A click right after the pointer opened it keeps it open; Enter and Space (without a detail) close it.
    if (event.detail > 0 && this.hovered === index && this.openIndex() === index) {
      this.hovered = null;
      return;
    }
    this.toggle(index);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || this.openIndex() === null || cyrIsComposing(event)) {
      return;
    }
    // The key is for the panel: a dialog that holds the menu does not close too.
    event.preventDefault();
    event.stopPropagation();
    this.closeAndFocus();
  }

  protected closeAndFocus(): void {
    const open = this.openIndex();
    if (open === null) {
      return;
    }
    this.close();
    this.element.nativeElement.querySelector<HTMLElement>(`#${this.id}-trigger-${open}`)?.focus();
  }

  protected select(item: CyrMenuItem, event: Event): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (!item.url) {
      event.preventDefault();
    }
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
    this.close();
  }

  protected onHover(index: number, event: PointerEvent): void {
    // A finger also enters what it touches: there the tap opens and closes.
    if (event.pointerType === 'touch' || this.openIndex() === index) {
      return;
    }
    if (this.openOnHover() || this.openIndex() !== null) {
      this.openAt(index);
      this.hovered = index;
    }
  }

  protected onLeave(event: PointerEvent): void {
    // A finger leaves the panel each time it is lifted, before the click of what it touched.
    if (this.openOnHover() && event.pointerType !== 'touch') {
      this.close();
    }
  }

  protected onTriggerKeydown(event: KeyboardEvent, index: number): void {
    const triggers = [...this.element.nativeElement.querySelectorAll<HTMLElement>(
        // A disabled entry cannot take the focus: the arrows skip it.
        ':scope nav > ul > li > :is(a, button):not(:disabled):not([aria-disabled="true"])',
      ),
    ];
    const current = triggers.indexOf(event.currentTarget as HTMLElement);
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    let next = -1;
    switch (event.key) {
      case 'ArrowRight':
        next = current + (rtl ? -1 : 1);
        break;
      case 'ArrowLeft':
        next = current + (rtl ? 1 : -1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = triggers.length - 1;
        break;
      case 'ArrowDown':
        const root = this.items()[index];
        if (root && this.hasPanel(root)) {
          event.preventDefault();
          if (this.openIndex() !== index) {
            this.openAt(index);
          }
          afterNextRender(() => this.panelLinks(index)[0]?.focus(), { injector: this.injector });
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    triggers[(next + triggers.length) % triggers.length]?.focus();
  }

  protected onPanelKeydown(event: KeyboardEvent, index: number): void {
    // Fields of a custom panel keep their own arrow keys.
    if ((event.target as HTMLElement).matches('input, textarea, select, [contenteditable]')) {
      return;
    }
    const links = this.panelLinks(index);
    const current = links.indexOf(event.target as HTMLElement);
    let next = -1;
    if (event.key === 'ArrowDown') {
      next = current + 1;
    } else if (event.key === 'ArrowUp') {
      next = current - 1;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = links.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    links[(next + links.length) % links.length]?.focus();
  }

  private panelLinks(index: number): HTMLElement[] {
    return [...this.element.nativeElement.querySelectorAll<HTMLElement>(`#${this.id}-panel-${index} :is(a[href], button, input, select, textarea, [tabindex]):not([aria-disabled], [disabled], [tabindex='-1'])`)];
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    const target = event.target;
    if (this.openIndex() !== null && !(target instanceof Node && cyrOverlayContains([this.element.nativeElement], target))) {
      this.close();
    }
  }
}
