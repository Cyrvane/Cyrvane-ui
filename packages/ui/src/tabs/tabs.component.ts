import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  TemplateRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

export type CyrTabsVariant = 'underline' | 'pills';
export type CyrTabsActivation = 'automatic' | 'manual';

export interface CyrTabHeaderContext {
  $implicit: boolean;
  index: number;
}

let tabsSequence = 0;

/** Panel of a cyr-tabs. Its header is built from header, icon or the #header template. */
@Component({
  selector: 'cyr-tab',
  template: `
    @if (active() || !tabs.lazy()) {
      <div
        role="tabpanel"
        [id]="panelId()"
        [attr.aria-labelledby]="tabId()"
        [hidden]="!active()"
        tabindex="0"
        class="rounded-md pt-ui-4 text-ui outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ng-content />
      </div>
    }
  `,
  host: { class: 'block cyr-chrome' },
})
export class CyrTabComponent {
  protected readonly tabs = inject(forwardRef(() => CyrTabsComponent));
  readonly header = input<string | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly headerTemplate = contentChild<TemplateRef<CyrTabHeaderContext>>('header');

  private readonly index = computed(() => this.tabs.tabList().indexOf(this));
  readonly active = computed(() => this.index() === this.tabs.selected());
  protected readonly tabId = computed(() => this.tabs.tabIdFor(this.index()));
  protected readonly panelId = computed(() => this.tabs.panelIdFor(this.index()));
}

/** Organizes content in panels, showing one at a time. */
@Component({
  selector: 'cyr-tabs',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div class="relative">
      <div
        #list
        role="tablist"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="ariaLabelledBy() ?? null"
        [class]="listClass()"
        (scroll)="updateScroll()"
      >
        @for (tab of tabList(); track $index; let index = $index) {
          <button
            #tabButton
            type="button"
            role="tab"
            [id]="tabIdFor(index)"
            [attr.aria-selected]="index === selected()"
            [attr.aria-controls]="panelIdFor(index)"
            [attr.aria-disabled]="tab.disabled() || null"
            [tabindex]="index === focusIndex() ? 0 : -1"
            [class]="tabClass(index, tab.disabled())"
            (click)="select(index)"
            (keydown)="onKeydown($event, index)"
            (focus)="focusIndex.set(index)"
          >
            @if (tab.headerTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl; context: { $implicit: index === selected(), index }" />
            } @else {
              @if (tab.icon(); as name) {
                <cyr-builtin-icon [icon]="name" sizeClass="size-4" aria-hidden="true" />
              }
              {{ tab.header() }}
            }
          </button>
        }
        @if (variant() === 'underline') {
          <span
            aria-hidden="true"
            class="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-primary transition-[transform,width] duration-200 motion-reduce:transition-none"
            [style.width.px]="indicator().width"
            [style.transform]="'translateX(' + indicator().left + 'px)'"
          ></span>
        }
      </div>
      @if (canScrollStart()) {
        <button
          type="button"
          tabindex="-1"
          aria-hidden="true"
          [class]="scrollButtonClass('start')"
          (click)="scrollBy(-1)"
        >
          <cyr-builtin-icon icon="chevron-left" sizeClass="size-4" />
        </button>
      }
      @if (canScrollEnd()) {
        <button
          type="button"
          tabindex="-1"
          aria-hidden="true"
          [class]="scrollButtonClass('end')"
          (click)="scrollBy(1)"
        >
          <cyr-builtin-icon icon="chevron-right" sizeClass="size-4" />
        </button>
      }
    </div>
    <ng-content />
  `,
  host: { class: 'block w-full cyr-chrome' },
})
export class CyrTabsComponent {
  /** Index of the selected tab. */
  readonly selected = model(0);
  readonly variant = input<CyrTabsVariant>('underline');
  /** automatic selects a tab when it gets the focus; manual waits for Enter or Space. */
  readonly activation = input<CyrTabsActivation>('automatic');
  /** Renders only the selected panel. With false every panel stays in the DOM, hidden. */
  readonly lazy = input(true, { transform: booleanAttribute });
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);

  readonly tabList = contentChildren(CyrTabComponent);
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly id = `cyr-tabs-${++tabsSequence}`;

  protected readonly focusIndex = signal(0);
  protected readonly indicator = signal({ left: 0, width: 0 });
  private readonly resized = signal(0);
  protected readonly canScrollStart = signal(false);
  protected readonly canScrollEnd = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly listClass = computed(() =>
    cn(
      'relative flex overflow-x-auto scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto',
      this.variant() === 'underline' ? 'border-b border-border' : 'gap-ui-1 rounded-lg bg-muted p-1',
    ),
  );

  constructor() {
    afterRenderEffect(() => {
      const index = this.selected();
      this.tabList();
      this.focusIndex.set(index);
      const button = this.buttons()[index]?.nativeElement;
      if (button === undefined) {
        return;
      }
      this.resized();
      this.updateScroll();
      this.indicator.set({ left: button.offsetLeft, width: button.offsetWidth });
    });
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.resized.update((value) => value + 1));
      observer.observe(this.list().nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected updateScroll(): void {
    const list = this.list().nativeElement;
    const max = list.scrollWidth - list.clientWidth;
    const start = Math.abs(list.scrollLeft);
    this.canScrollStart.set(start > 1);
    this.canScrollEnd.set(max - start > 1);
  }

  protected scrollBy(direction: 1 | -1): void {
    const list = this.list().nativeElement;
    const rtl = getComputedStyle(list).direction === 'rtl' ? -1 : 1;
    list.scrollBy({ left: direction * rtl * list.clientWidth * 0.7 });
  }

  protected scrollButtonClass(side: 'start' | 'end'): string {
    return cn(
      'absolute inset-y-0 z-10 flex w-10 cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground',
      side === 'start'
        ? 'start-0 justify-start bg-linear-to-r from-background from-50% to-transparent rtl:bg-linear-to-l'
        : 'end-0 justify-end bg-linear-to-l from-background from-50% to-transparent rtl:bg-linear-to-r',
      this.variant() === 'pills' && 'from-muted',
    );
  }

  tabIdFor(index: number): string {
    return `${this.id}-tab-${index}`;
  }

  panelIdFor(index: number): string {
    return `${this.id}-panel-${index}`;
  }

  protected tabClass(index: number, disabled: boolean): string {
    const active = index === this.selected();
    const pills = this.variant() === 'pills';
    return cn(
      'inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-ui-2 whitespace-nowrap font-theme text-ui font-ui tracking-ui outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
      this.fluid() && 'flex-1',
      pills ? 'rounded-md px-ui-3 py-1.5' : 'px-ui-4 py-ui-2.5',
      active
        ? pills
          ? 'bg-background text-foreground shadow-xs'
          : 'text-foreground'
        : 'text-muted-foreground hover:text-foreground',
      disabled && 'cursor-not-allowed opacity-50 hover:text-muted-foreground',
    );
  }

  select(index: number): void {
    if (this.tabList()[index]?.disabled()) {
      return;
    }
    this.selected.set(index);
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const tabs = this.tabList();
    const enabled = tabs.map((tab, i) => (tab.disabled() ? -1 : i)).filter((i) => i >= 0);
    const position = enabled.indexOf(index);
    // The arrows follow what is seen: from right to left the next tab is on the left.
    const rtl = getComputedStyle(this.list().nativeElement).direction === 'rtl';
    let next: number | undefined;
    switch (event.key) {
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        next = enabled[(position + 1) % enabled.length];
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        next = enabled[(position - 1 + enabled.length) % enabled.length];
        break;
      case 'Home':
        next = enabled[0];
        break;
      case 'End':
        next = enabled[enabled.length - 1];
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.select(index);
        return;
      default:
        return;
    }
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    this.focusIndex.set(next);
    this.buttons()[next]?.nativeElement.focus();
    this.buttons()[next]?.nativeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (this.activation() === 'automatic') {
      this.select(next);
    }
  }
}
