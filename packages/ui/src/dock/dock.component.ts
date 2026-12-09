import { Component, ElementRef, booleanAttribute, computed, input, numberAttribute, output, signal, viewChildren } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTooltipDirective } from '../tooltip/tooltip.directive';
import { cn } from '../utils/cn';
import type { CyrMenuItem } from '../utils/models';

export type CyrDockPosition = 'bottom' | 'top' | 'start' | 'end';

export interface CyrDockItemClickEvent {
  originalEvent: Event;
  item: CyrMenuItem;
}

/**
 * Bar of icon shortcuts that grow under the pointer. Each item shows its label as a tooltip.
 */
@Component({
  selector: 'cyr-dock',
  imports: [CyrBuiltinIconComponent, CyrTooltipDirective],
  template: `
    <ul
      role="toolbar"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-orientation]="vertical() ? 'vertical' : 'horizontal'"
      [class]="listClasses()"
      (pointermove)="onPointerMove($event)"
      (pointerleave)="pointer.set(null)"
      (keydown)="onKeydown($event)"
    >
      @for (item of shown(); track item.id ?? item.label ?? $index; let i = $index) {
        <li class="list-none" role="none">
          <a
            #button
            [attr.href]="item.url ?? null"
            [attr.target]="item.target ?? null"
            [attr.role]="item.url ? null : 'button'"
            [attr.aria-label]="item.ariaLabel ?? item.label"
            [attr.aria-disabled]="item.disabled || null"
            [attr.tabindex]="i === active() ? 0 : -1"
            [cyrTooltip]="item.label"
            [tooltipPosition]="tooltipSide()"
            [class]="itemClasses(item)"
            [style.width.px]="sizeOf(i)"
            [style.height.px]="sizeOf(i)"
            (click)="select(item, $event)"
            (keydown.enter)="activateByKey(item, $event)"
            (keydown.space)="activateByKey(item, $event)"
            (focus)="active.set(i)"
          >
            <cyr-builtin-icon [icon]="item.icon" fallback="star" sizeClass="size-full" class="block size-1/2" aria-hidden="true" />
          </a>
        </li>
      }
    </ul>
  `,
  host: { class: 'cyr-chrome inline-block' },
})
export class CyrDockComponent {
  readonly items = input.required<readonly CyrMenuItem[]>();
  /** Edge of the screen the dock belongs to; decides the direction of the bar and of the tooltips. */
  readonly position = input<CyrDockPosition>('bottom');
  /** Size of an item at rest, in pixels. */
  readonly size = input(40, { transform: numberAttribute });
  /** Size of the item under the pointer, in pixels. */
  readonly magnifiedSize = input(64, { transform: numberAttribute });
  /** Turns off the growth under the pointer. */
  readonly static = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Extra classes for the bar. */
  readonly menuClass = input<string | undefined>(undefined);

  readonly itemClick = output<CyrDockItemClickEvent>();

  protected readonly pointer = signal<number | null>(null);
  protected readonly active = signal(0);
  private readonly buttons = viewChildren<ElementRef<HTMLElement>>('button');
  private centers: number[] = [];

  protected readonly shown = computed(() => this.items().filter((item) => item.visible !== false));
  protected readonly vertical = computed(() => this.position() === 'start' || this.position() === 'end');
  protected readonly tooltipSide = computed(() => {
    switch (this.position()) {
      case 'top':
        return 'bottom';
      case 'start':
        return 'right';
      case 'end':
        return 'left';
      default:
        return 'top';
    }
  });

  protected listClasses(): string {
    const align = { bottom: 'items-end', top: 'items-start', start: 'items-start', end: 'items-end' }[this.position()];
    return cn(
      'flex gap-2 rounded-2xl border border-border bg-background/80 p-2 shadow-lg backdrop-blur',
      this.vertical() ? 'flex-col' : 'flex-row',
      align,
      this.menuClass(),
    );
  }

  protected itemClasses(item: CyrMenuItem): string {
    return cn(
      'flex cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground outline-none transition-[width,height] duration-150 ease-out hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
      item.disabled && 'pointer-events-none opacity-50',
      item.itemClass,
    );
  }

  /** Size of each item: grows with the closeness of the pointer, up to three items away. */
  protected sizeOf(index: number): number {
    const base = this.size();
    const at = this.pointer();
    const center = this.centers[index];
    if (this.static() || at === null || center === undefined) {
      return base;
    }
    const reach = base * 3;
    const distance = Math.abs(at - center);
    if (distance >= reach) {
      return base;
    }
    const closeness = Math.cos((distance / reach) * (Math.PI / 2));
    return Math.round(base + (this.magnifiedSize() - base) * closeness);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.static() || event.pointerType === 'touch') {
      return;
    }
    if (this.pointer() === null) {
      // Centers at rest, so growing items do not move the targets under the pointer.
      this.centers = this.buttons().map(({ nativeElement }) => {
        const rect = nativeElement.getBoundingClientRect();
        return this.vertical() ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
      });
    }
    this.pointer.set(this.vertical() ? event.clientY : event.clientX);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.shown().length;
    const rtl = !this.vertical() && getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    const forward = this.vertical() ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = this.vertical() ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: number;
    if (event.key === forward) {
      next = (this.active() + 1) % count;
    } else if (event.key === back) {
      next = (this.active() - 1 + count) % count;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = count - 1;
    } else {
      return;
    }
    event.preventDefault();
    this.active.set(next);
    this.buttons()[next]?.nativeElement.focus();
  }

  protected activateByKey(item: CyrMenuItem, event: Event): void {
    if (item.url) {
      return;
    }
    event.preventDefault();
    this.select(item, event);
  }

  protected select(item: CyrMenuItem, event: Event): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.itemClick.emit({ originalEvent: event, item });
  }
}
