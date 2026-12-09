import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

export type CyrAccordionValue = string | readonly string[] | null;

export interface CyrAccordionToggleEvent {
  value: string;
  expanded: boolean;
}

export interface CyrAccordionHeaderContext {
  $implicit: boolean;
  disabled: boolean;
}

let accordionSequence = 0;

/** Vertical stack of headers that show and hide their panels. */
@Component({
  selector: 'cyr-accordion',
  template: `<ng-content />`,
  host: { class: 'block w-full cyr-chrome' },
})
export class CyrAccordionComponent {
  /** Value of the open panel, or the values of the open panels when multiple is true. */
  readonly value = model<CyrAccordionValue>(null);
  readonly multiple = input(false, { transform: booleanAttribute });
  /** aria-level of the headings that wrap the headers. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  readonly variant = input<'separated' | 'bordered'>('separated');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly toggled = output<CyrAccordionToggleEvent>();

  readonly items = contentChildren(forwardRef(() => CyrAccordionItemComponent));

  isOpen(value: string): boolean {
    const current = this.value();
    if (current === null) {
      return false;
    }
    return typeof current === 'string' ? current === value : current.includes(value);
  }

  toggle(value: string): void {
    const open = this.isOpen(value);
    const current = this.value();
    if (this.multiple()) {
      const list = current === null ? [] : typeof current === 'string' ? [current] : [...current];
      this.value.set(open ? list.filter((item) => item !== value) : [...list, value]);
    } else {
      this.value.set(open ? null : value);
    }
    this.toggled.emit({ value, expanded: !open });
  }

  /** Moves the focus between headers with the arrow keys, Home and End. */
  focusSibling(from: CyrAccordionItemComponent, key: string): boolean {
    const items = this.items().filter((item) => !item.isDisabled());
    const index = items.indexOf(from);
    if (items.length === 0 || index < 0) {
      return false;
    }
    let next = index;
    if (key === 'ArrowDown') next = (index + 1) % items.length;
    else if (key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = items.length - 1;
    else return false;
    items[next]?.focus();
    return true;
  }
}

@Component({
  selector: 'cyr-accordion-item',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div role="heading" [attr.aria-level]="accordion.headingLevel()">
      <button
        type="button"
        [id]="headerId"
        [class]="triggerClass()"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="panelId"
        [attr.aria-disabled]="isDisabled() || null"
        (click)="toggle()"
        (keydown)="onKeydown($event)"
      >
        <span class="flex min-w-0 flex-1 items-center gap-ui-2">
          @if (headerTemplate(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl; context: { $implicit: expanded(), disabled: isDisabled() }" />
          } @else {
            {{ header() }}
          }
        </span>
        <span
          class="inline-flex shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none"
          [class.rotate-180]="expanded()"
          aria-hidden="true"
        >
          <cyr-builtin-icon icon="chevron-down" sizeClass="size-4" />
        </span>
      </button>
    </div>
    <div
      [id]="panelId"
      role="region"
      class="cyr-accordion-panel"
      [class.cyr-accordion-open]="expanded()"
      [attr.aria-labelledby]="headerId"
      [attr.inert]="expanded() ? null : ''"
    >
      <div class="min-h-0 overflow-hidden">
        <div [class]="contentClass()">
          <ng-content />
        </div>
      </div>
    </div>
  `,
  host: { '[class]': 'hostClass()' },
})
export class CyrAccordionItemComponent {
  protected readonly accordion = inject(CyrAccordionComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly value = input.required<string>();
  readonly header = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly headerTemplate = contentChild<TemplateRef<CyrAccordionHeaderContext>>('header');
  private readonly id = `cyr-accordion-${++accordionSequence}`;
  protected readonly headerId = `${this.id}-header`;
  protected readonly panelId = `${this.id}-panel`;

  readonly expanded = computed(() => this.accordion.isOpen(this.value()));
  readonly isDisabled = computed(() => this.disabled() || this.accordion.disabled());

  protected readonly hostClass = computed(() =>
    cn(
      'block cyr-chrome',
      this.accordion.variant() === 'bordered'
        ? 'border-x border-b border-border first:rounded-t-md first:border-t last:rounded-b-md'
        : 'border-b border-border',
    ),
  );
  protected readonly triggerClass = computed(() =>
    cn(
      'flex w-full cursor-pointer select-none items-center gap-ui-3 py-ui-3 text-start font-theme text-ui font-semibold tracking-ui text-foreground outline-none transition-colors hover:text-foreground/80 focus-visible:ring-2 focus-visible:ring-ring',
      this.accordion.variant() === 'bordered' && 'px-ui-4',
      this.isDisabled() && 'cursor-not-allowed opacity-50 hover:text-foreground',
    ),
  );
  protected readonly contentClass = computed(() =>
    cn('pb-ui-4 text-ui text-muted-foreground', this.accordion.variant() === 'bordered' && 'px-ui-4'),
  );

  toggle(): void {
    if (!this.isDisabled()) {
      this.accordion.toggle(this.value());
    }
  }

  focus(): void {
    this.host.nativeElement.querySelector<HTMLButtonElement>('button')?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.accordion.focusSibling(this, event.key)) {
      event.preventDefault();
    }
  }
}
