import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, optionalBooleanAttribute } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type FilterMatchMode, type CyrOption } from '../utils/models';
import {
  type ListboxChangeEvent,
  type ListboxCheckIconTemplateContext,
  type ListboxCheckmarkTemplateContext,
  type ListboxClickEvent,
  type ListboxFilterEvent,
  type ListboxFilterTemplateContext,
  type ListboxFooterTemplateContext,
  type ListboxGroupTemplateContext,
  type ListboxHeaderTemplateContext,
  type ListboxItemTemplateContext,
  type ListboxOptionDisabled,
  type ListboxSelectAllChangeEvent,
} from './listbox.models';

interface ListboxEntry<TOption> {
  kind: 'group' | 'option';
  option: TOption;
  label: string;
  value: unknown;
  disabled: boolean;
  /** Position among the options (not counting groups); -1 for groups. */
  index: number;
  domId: string;
}

let listboxSequence = 0;

@Component({
  selector: 'cyr-listbox',
  exportAs: 'cyrListbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'cyr-chrome',
    '[class.block]': '!fluid()',
    '[class.w-full]': 'fluid() === true',
  },
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }
    <div [class]="containerClass()">
      @if (headerTemplate(); as headerTpl) {
        <div class="border-b border-border px-ui-2 py-ui-1.5">
          <ng-container *ngTemplateOutlet="headerTpl; context: headerContext()" />
        </div>
      }
      @if (showHeaderRow()) {
        <div class="flex items-center gap-ui-2 border-b border-border p-ui-2">
          @if (showToggleAllControl()) {
            <button
              type="button"
              role="checkbox"
              [attr.aria-checked]="toggleAllAriaChecked()"
              [attr.aria-label]="toggleAllLabel()"
              [disabled]="isDisabled() || readonly() || optionEntries().length === 0"
              class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50"
              (click)="toggleAll($event)"
            >
              <span [class]="checkboxBoxClass(allSelected() || partiallySelected())" aria-hidden="true">
                @if (allSelected()) {
                  <cyr-builtin-icon fallback="check" sizeClass="size-3" />
                } @else if (partiallySelected()) {
                  <cyr-builtin-icon fallback="minus" sizeClass="size-3" />
                }
              </span>
            </button>
          }
          @if (filter()) {
            <div class="relative min-w-0 flex-1">
              @if (filterTemplate(); as filterTpl) {
                <ng-container *ngTemplateOutlet="filterTpl; context: filterContext()" />
              } @else {
                <input
                  type="text"
                  role="searchbox"
                  autocomplete="off"
                  class="h-ui-control-sm w-full rounded-md border border-input bg-background px-ui-2 pr-8 text-ui outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50"
                  [value]="query()"
                  [disabled]="isDisabled()"
                  [placeholder]="filterPlaceHolder() ?? texts().options.filterPlaceholder"
                  [attr.aria-label]="ariaFilterLabel() ?? texts().options.filter"
                  [attr.aria-controls]="listId"
                  (input)="onFilterInput($event)"
                  (keydown)="onFilterKeydown($event)"
                />
                <span class="pointer-events-none absolute top-1/2 end-2.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true">
                  @if (filterIconTemplate(); as iconTpl) {
                    <ng-container *ngTemplateOutlet="iconTpl" />
                  } @else {
                    <cyr-builtin-icon [icon]="filterIcon()" fallback="search" sizeClass="size-3.5" />
                  }
                </span>
              }
            </div>
          }
        </div>
      }
      <div
        #listEl
        [id]="listId"
        role="listbox"
        [class]="listClass()"
        [style.max-height]="scrollHeight()"
        [attr.tabindex]="listTabindex()"
        [attr.aria-multiselectable]="multipleAttr()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-required]="requiredAttr()"
        [attr.aria-disabled]="isDisabled() || null"
        [attr.aria-readonly]="readonly() || null"
        [attr.aria-activedescendant]="activeDescendant()"
        [attr.aria-busy]="loading() || null"
        (keydown)="onKeyDown($event)"
        (focus)="onListFocus($event)"
        (blur)="onListBlur($event)"
      >
        @if (loading() && loaderTemplate(); as loaderTpl) {
          <ng-container *ngTemplateOutlet="loaderTpl" />
        } @else {
          @for (entry of entries(); track entry.domId) {
            @if (entry.kind === 'group') {
              <div role="presentation" class="px-ui-2 pt-ui-2 pb-ui-1 text-ui-xs font-semibold text-muted-foreground">
                @if (groupTemplate(); as groupTpl) {
                  <ng-container *ngTemplateOutlet="groupTpl; context: groupContext(entry.option)" />
                } @else {
                  {{ entry.label }}
                }
              </div>
            } @else {
              <div
                data-cyr-ripple="item"
                [id]="entry.domId"
                role="option"
                [class]="optionClass(entry)"
                [attr.aria-selected]="isSelected(entry)"
                [attr.aria-disabled]="entry.disabled || null"
                [attr.aria-setsize]="optionEntries().length"
                [attr.aria-posinset]="entry.index + 1"
                (mousedown)="$event.preventDefault()"
                (mousemove)="onOptionHover(entry)"
                (click)="onOptionClick($event, entry)"
                (dblclick)="onOptionDblClick($event, entry)"
              >
                @if (checkbox()) {
                  @if (checkIconTemplate(); as checkTpl) {
                    <ng-container *ngTemplateOutlet="checkTpl; context: checkContext(isSelected(entry))" />
                  } @else {
                    <span [class]="checkboxBoxClass(isSelected(entry))" aria-hidden="true">
                      @if (isSelected(entry)) {
                        <cyr-builtin-icon [icon]="checkIcon()" fallback="check" sizeClass="size-3" />
                      }
                    </span>
                  }
                }
                <span class="min-w-0 flex-1 truncate">
                  @if (itemTemplate(); as itemTpl) {
                    <ng-container *ngTemplateOutlet="itemTpl; context: itemContext(entry)" />
                  } @else {
                    {{ entry.label }}
                  }
                </span>
                @if (checkmark() && isSelected(entry)) {
                  @if (checkmarkTemplate(); as markTpl) {
                    <ng-container *ngTemplateOutlet="markTpl; context: markContext(true)" />
                  } @else {
                    <cyr-builtin-icon class="text-primary" [icon]="checkIcon()" fallback="check" aria-hidden="true" />
                  }
                }
              </div>
            }
          } @empty {
            <div class="px-ui-2 py-ui-2 text-ui text-muted-foreground">
              @if (hasActiveFilter()) {
                @if (emptyFilterTemplate(); as emptyFilterTpl) {
                  <ng-container *ngTemplateOutlet="emptyFilterTpl" />
                } @else {
                  {{ emptyFilterMessage() ?? texts().common.noResults }}
                }
              } @else {
                @if (emptyTemplate(); as emptyTpl) {
                  <ng-container *ngTemplateOutlet="emptyTpl" />
                } @else {
                  {{ emptyMessage() ?? texts().common.noOptions }}
                }
              }
            </div>
          }
        }
      </div>
      @if (footerTemplate(); as footerTpl) {
        <div class="border-t border-border px-ui-2 py-ui-1.5">
          <ng-container *ngTemplateOutlet="footerTpl; context: footerContext()" />
        </div>
      }
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
    <span class="sr-only" role="status" aria-live="polite">{{ liveStatusMessage() }}</span>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrListboxComponent),
      multi: true,
    },
  ],
})
export class CyrListboxComponent<TValue = string, TOption = CyrOption> implements ControlValueAccessor {
  readonly value = model<TValue | readonly TValue[] | null>(null);
  readonly options = input<readonly TOption[] | null | undefined>([]);
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly checkbox = input(false, { transform: booleanAttribute });
  readonly checkmark = input(false, { transform: booleanAttribute });
  /** In multiple mode without checkbox, requires Ctrl/Cmd to add to the selection on click. */
  readonly metaKeySelection = input(false, { transform: booleanAttribute });
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string | undefined>(undefined);
  readonly filterMatchMode = input<FilterMatchMode>('contains');
  readonly filterLocale = input<string | undefined>(undefined);
  readonly filterPlaceHolder = input<string | undefined>(undefined);
  readonly filterValue = model<string | null | undefined>(undefined);
  readonly ariaFilterLabel = input<string | undefined>(undefined);
  readonly group = input(false, { transform: booleanAttribute });
  readonly optionLabel = input('label');
  readonly optionValue = input('value');
  readonly optionGroupLabel = input('label');
  readonly optionGroupChildren = input('items');
  readonly optionDisabled = input<ListboxOptionDisabled<TOption> | undefined>(undefined);
  /** Property that identifies each value when they are objects. */
  readonly dataKey = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly tabindex = input(0);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly filterIcon = input<string | undefined>(undefined);
  readonly checkIcon = input<string | undefined>(undefined);
  readonly scrollHeight = input('14rem');
  readonly showToggleAll = input(true, { transform: booleanAttribute });
  /** Controls the "select all" state from outside. */
  readonly selectAll = input<boolean | null | undefined>(undefined);
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly emptyFilterMessage = input<string | undefined>(undefined);
  /** Message announced when filtering; `{0}` is the number of results. */
  readonly filterMessage = input<string | undefined>(undefined);
  /** Message announced when selecting; `{0}` is the number selected. */
  readonly selectionMessage = input<string | undefined>(undefined);
  readonly emptySelectionMessage = input<string | undefined>(undefined);
  /** On focus, highlights the selected option or the first one. */
  readonly autoOptionFocus = input(true, { transform: booleanAttribute });
  /** In single mode, moving the highlight with the keyboard also selects the option. */
  readonly selectOnFocus = input(false, { transform: booleanAttribute });
  readonly focusOnHover = input(true, { transform: booleanAttribute });
  readonly highlightOnSelect = input(true, { transform: booleanAttribute });
  readonly striped = input(false, { transform: booleanAttribute });

  readonly onChange = output<ListboxChangeEvent<TValue | readonly TValue[] | null>>();
  readonly onClick = output<ListboxClickEvent<TOption>>();
  readonly onDblClick = output<ListboxClickEvent<TOption>>();
  readonly onFilter = output<ListboxFilterEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();
  readonly onSelectAllChange = output<ListboxSelectAllChangeEvent>();

  readonly itemTemplate = contentChild<TemplateRef<ListboxItemTemplateContext<TOption>>>('item');
  readonly groupTemplate = contentChild<TemplateRef<ListboxGroupTemplateContext<TOption>>>('group');
  readonly headerTemplate = contentChild<TemplateRef<ListboxHeaderTemplateContext<TOption>>>('header');
  readonly filterTemplate = contentChild<TemplateRef<ListboxFilterTemplateContext>>('filter');
  readonly footerTemplate = contentChild<TemplateRef<ListboxFooterTemplateContext<TOption>>>('footer');
  readonly emptyFilterTemplate = contentChild<TemplateRef<void>>('emptyfilter');
  readonly emptyTemplate = contentChild<TemplateRef<void>>('empty');
  readonly filterIconTemplate = contentChild<TemplateRef<void>>('filtericon');
  readonly checkIconTemplate = contentChild<TemplateRef<ListboxCheckIconTemplateContext>>('checkicon');
  readonly checkmarkTemplate = contentChild<TemplateRef<ListboxCheckmarkTemplateContext>>('checkmark');
  readonly loaderTemplate = contentChild<TemplateRef<void>>('loader');

  protected readonly texts = inject(CyrI18n).texts;
  private readonly platformId = inject(PLATFORM_ID);
  private readonly listElement = viewChild<ElementRef<HTMLElement>>('listEl');
  private readonly formField = injectCyrFormField();
  private readonly formDisabled = signal(false);
  private readonly instanceId = ++listboxSequence;
  readonly listId = `cyr-listbox-${this.instanceId}`;
  readonly labelId = nextCyrFieldId('cyr-listbox-label');
  readonly helpTextId = nextCyrFieldId('cyr-listbox-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );

  readonly query = signal('');
  /** Highlighted index within `optionEntries()`; -1 if none. */
  readonly highlighted = signal(-1);
  private readonly focused = signal(false);
  private typeahead = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
  /** Anchor to extend the selection with Shift. */
  private anchorIndex = -1;
  private cvaChange: (value: TValue | readonly TValue[] | null) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const controlled = this.filterValue();
      if (controlled !== undefined && controlled !== null) {
        this.query.set(controlled);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.typeaheadTimer !== undefined) {
        clearTimeout(this.typeaheadTimer);
      }
    });
  }

  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly isMultiple = computed(() => this.multiple() || this.checkbox());

  readonly labelClass = computed(() =>
    cn(
      resolveFieldLabelClass({
        labelType: 'static',
        floated: true,
        invalid: this.isInvalid(),
        disabled: this.isDisabled(),
        hasIconLeft: false,
      }),
      'mb-ui-2 block',
    ),
  );

  readonly containerClass = computed(() =>
    cn(
      'flex flex-col overflow-hidden rounded-md border bg-popover transition-shadow',
      this.isInvalid() ? 'border-destructive' : 'border-border',
      this.focused() ? 'border-ring ring-[3px] ring-ring/25' : '',
      this.isDisabled() ? 'opacity-50' : '',
    ),
  );

  readonly listClass = computed(() =>
    cn('overflow-auto p-ui-1 outline-none', this.isDisabled() ? 'cursor-not-allowed' : ''),
  );

  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return external;
    }
    return this.label().length > 0 ? this.labelId : null;
  });

  readonly resolvedAriaDescribedBy = computed<string | null>(() =>
    joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
      this.ariaDescribedBy(),
    ),
  );

  readonly ariaInvalidAttr = computed<boolean | null>(() => (this.isInvalid() ? true : null));
  readonly multipleAttr = computed<boolean | null>(() => (this.isMultiple() ? true : null));
  readonly listTabindex = computed<number | null>(() => (this.isDisabled() ? null : this.tabindex()));
  readonly hasActiveFilter = computed(() => this.query().trim().length > 0);

  readonly entries = computed(() => this.buildEntries());
  readonly optionEntries = computed(() => this.entries().filter((entry) => entry.kind === 'option'));

  readonly activeDescendant = computed<string | null>(() => {
    if (!this.focused()) {
      return null;
    }
    return this.optionEntries()[this.highlighted()]?.domId ?? null;
  });

  readonly selectedValues = computed<readonly unknown[]>(() => {
    const current = this.value();
    if (Array.isArray(current)) {
      return current;
    }
    return current === null || current === undefined ? [] : [current];
  });

  readonly allSelected = computed(() => {
    const forced = this.selectAll();
    if (forced !== undefined && forced !== null) {
      return forced;
    }
    const enabled = this.optionEntries().filter((entry) => !entry.disabled);
    return enabled.length > 0 && enabled.every((entry) => this.isSelected(entry));
  });

  readonly partiallySelected = computed(
    () => !this.allSelected() && this.optionEntries().some((entry) => this.isSelected(entry)),
  );

  readonly toggleAllAriaChecked = computed<'true' | 'false' | 'mixed'>(() => {
    if (this.allSelected()) {
      return 'true';
    }
    return this.partiallySelected() ? 'mixed' : 'false';
  });

  readonly toggleAllLabel = computed(() =>
    this.allSelected() ? this.texts().options.unselectAll : this.texts().options.selectAll,
  );

  readonly showToggleAllControl = computed(() => this.checkbox() && this.showToggleAll());
  readonly showHeaderRow = computed(() => this.filter() || this.showToggleAllControl());

  readonly liveStatusMessage = computed(() => {
    if (this.hasActiveFilter()) {
      return cyrFormat(this.filterMessage() ?? this.texts().options.resultsAvailable, this.optionEntries().length);
    }
    if (!this.focused()) {
      return '';
    }
    const count = this.selectedValues().length;
    if (count === 0) {
      return this.emptySelectionMessage() ?? this.texts().options.noneSelected;
    }
    return cyrFormat(this.selectionMessage() ?? this.texts().options.selectedCount, count);
  });

  requiredAttr(): string | null {
    return this.isRequired() ? 'true' : null;
  }

  isSelected(entry: ListboxEntry<TOption>): boolean {
    return this.selectedValues().some((item) => this.valuesEqual(item, entry.value));
  }

  optionClass(entry: ListboxEntry<TOption>): string {
    const highlighted = this.focused() && this.optionEntries()[this.highlighted()]?.domId === entry.domId;
    const selected = this.isSelected(entry);
    let state = 'hover:bg-accent hover:text-accent-foreground';
    if (selected && this.highlightOnSelect() && !this.checkbox()) {
      state = 'bg-primary/10 font-medium text-foreground';
    }
    if (highlighted) {
      state = 'bg-accent text-accent-foreground ring-1 ring-inset ring-ring/40';
    }
    return cn(
      'flex w-full items-center gap-ui-2 rounded-md px-ui-2 py-ui-2 text-start text-ui select-none',
      this.striped() && entry.index % 2 === 1 && !highlighted && !selected ? 'bg-muted/50' : '',
      state,
      entry.disabled || this.isDisabled() ? 'pointer-events-none opacity-50' : 'cursor-pointer',
    );
  }

  checkboxBoxClass(checked: boolean): string {
    return cn(
      'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border',
      checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background',
    );
  }

  onListFocus(event: FocusEvent): void {
    this.focused.set(true);
    if (this.highlighted() < 0 && this.autoOptionFocus()) {
      this.highlightSelectedOrFirst();
    }
    this.onFocus.emit(event);
  }

  onListBlur(event: FocusEvent): void {
    this.focused.set(false);
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  onOptionHover(entry: ListboxEntry<TOption>): void {
    if (this.focusOnHover() && !entry.disabled && this.focused()) {
      this.highlighted.set(entry.index);
    }
  }

  onOptionClick(event: MouseEvent, entry: ListboxEntry<TOption>): void {
    this.focusList();
    if (entry.disabled || this.isDisabled()) {
      return;
    }
    this.highlighted.set(entry.index);
    this.onClick.emit({ originalEvent: event, option: entry.option, value: entry.value });
    if (this.readonly()) {
      return;
    }
    if (this.isMultiple() && !this.checkbox() && this.metaKeySelection() && !(event.ctrlKey || event.metaKey)) {
      this.anchorIndex = entry.index;
      this.updateModel([entry.value as TValue], event);
      return;
    }
    if (this.isMultiple() && event.shiftKey && this.anchorIndex >= 0) {
      this.selectRange(this.anchorIndex, entry.index, event);
      return;
    }
    this.anchorIndex = entry.index;
    this.toggleEntry(entry, event);
  }

  onOptionDblClick(event: MouseEvent, entry: ListboxEntry<TOption>): void {
    if (entry.disabled || this.isDisabled()) {
      return;
    }
    this.onDblClick.emit({ originalEvent: event, option: entry.option, value: entry.value });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const list = this.optionEntries();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const next = this.nextEnabled(this.highlighted(), event.key === 'ArrowDown' ? 1 : -1);
        if (next < 0) {
          return;
        }
        this.moveTo(next, event);
        if (event.shiftKey && this.isMultiple() && !this.readonly()) {
          const entry = list[next];
          if (entry !== undefined && !this.isSelected(entry)) {
            this.toggleEntry(entry, event);
          }
        }
        return;
      }
      case 'Home':
      case 'End': {
        event.preventDefault();
        const edge = event.key === 'Home' ? this.nextEnabled(-1, 1) : this.nextEnabled(list.length, -1);
        if (edge < 0) {
          return;
        }
        if (event.shiftKey && event.ctrlKey && this.isMultiple() && !this.readonly()) {
          this.selectRange(Math.max(this.highlighted(), 0), edge, event);
        }
        this.moveTo(edge, event);
        return;
      }
      case 'PageDown':
      case 'PageUp': {
        event.preventDefault();
        const step = event.key === 'PageDown' ? 10 : -10;
        const target = Math.min(Math.max(this.highlighted() + step, 0), list.length - 1);
        const resolved = list[target]?.disabled ? this.nextEnabled(target, step > 0 ? 1 : -1) : target;
        if (resolved >= 0) {
          this.moveTo(resolved, event);
        }
        return;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const entry = list[this.highlighted()];
        if (entry !== undefined && !entry.disabled && !this.readonly()) {
          if (event.shiftKey && this.isMultiple() && this.anchorIndex >= 0) {
            this.selectRange(this.anchorIndex, entry.index, event);
            return;
          }
          this.anchorIndex = entry.index;
          this.toggleEntry(entry, event);
        }
        return;
      }
      default:
        break;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && this.isMultiple()) {
      event.preventDefault();
      this.toggleAll(event);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.searchByTyping(event.key, event);
    }
  }

  onFilterInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    this.setQuery(target.value, event);
  }

  /** From the filter, the arrows move focus to the list. */
  onFilterKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlighted.set(this.nextEnabled(-1, 1));
      this.focusList();
    }
  }

  toggleAll(event: Event): void {
    if (this.isDisabled() || this.readonly() || !this.isMultiple()) {
      return;
    }
    const checked = !this.allSelected();
    this.onSelectAllChange.emit({ originalEvent: event, checked });
    if (this.selectAll() !== undefined && this.selectAll() !== null) {
      return;
    }
    const visible = this.optionEntries()
      .filter((entry) => !entry.disabled)
      .map((entry) => entry.value as TValue);
    const current = this.selectedValues() as readonly TValue[];
    let next: TValue[];
    if (checked) {
      next = [...current];
      for (const val of visible) {
        if (!next.some((item) => this.valuesEqual(item, val))) {
          next.push(val);
        }
      }
    } else {
      next = current.filter((item) => !visible.some((val) => this.valuesEqual(item, val)));
    }
    this.updateModel(next, event);
  }

  updateModel(value: TValue | readonly TValue[] | null, event: Event): void {
    this.value.set(value);
    this.cvaChange(value);
    this.onChange.emit({ originalEvent: event, value });
  }

  itemContext(entry: ListboxEntry<TOption>): ListboxItemTemplateContext<TOption> {
    return { $implicit: entry.option, index: entry.index, selected: this.isSelected(entry), disabled: entry.disabled };
  }

  groupContext(option: TOption): ListboxGroupTemplateContext<TOption> {
    return { $implicit: option };
  }

  headerContext(): ListboxHeaderTemplateContext<TOption> {
    return { options: this.safeOptions() };
  }

  footerContext(): ListboxFooterTemplateContext<TOption> {
    return { options: this.safeOptions() };
  }

  filterContext(): ListboxFilterTemplateContext {
    return {
      filter: (value: string) => this.setQuery(value, new Event('filter')),
      reset: () => this.setQuery('', new Event('filter')),
    };
  }

  checkContext(selected: boolean): ListboxCheckIconTemplateContext {
    return { selected };
  }

  markContext(selected: boolean): ListboxCheckmarkTemplateContext {
    return { selected };
  }

  /** Clears the filter. */
  resetFilter(): void {
    this.setQuery('', new Event('filter'));
  }

  writeValue(value: TValue | readonly TValue[] | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: TValue | readonly TValue[] | null) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private setQuery(text: string, event: Event): void {
    this.query.set(text);
    if (this.filterValue() !== undefined) {
      this.filterValue.set(text);
    }
    this.highlighted.set(-1);
    this.onFilter.emit({ originalEvent: event, filter: text });
  }

  private toggleEntry(entry: ListboxEntry<TOption>, event: Event): void {
    const selected = entry.value as TValue;
    if (!this.isMultiple()) {
      this.updateModel(selected, event);
      return;
    }
    const current = this.selectedValues() as readonly TValue[];
    const exists = current.some((item) => this.valuesEqual(item, selected));
    this.updateModel(exists ? current.filter((item) => !this.valuesEqual(item, selected)) : [...current, selected], event);
  }

  private selectRange(from: number, to: number, event: Event): void {
    const [start, end] = from <= to ? [from, to] : [to, from];
    const list = this.optionEntries();
    const next = [...(this.selectedValues() as readonly TValue[])];
    for (let i = start; i <= end; i += 1) {
      const entry = list[i];
      if (entry !== undefined && !entry.disabled && !next.some((item) => this.valuesEqual(item, entry.value))) {
        next.push(entry.value as TValue);
      }
    }
    this.updateModel(next, event);
  }

  private moveTo(index: number, event: Event): void {
    this.highlighted.set(index);
    const entry = this.optionEntries()[index];
    if (entry === undefined) {
      return;
    }
    this.scrollIntoView(entry.domId);
    if (this.selectOnFocus() && !this.isMultiple() && !this.readonly()) {
      this.updateModel(entry.value as TValue, event);
    }
  }

  private nextEnabled(from: number, direction: 1 | -1): number {
    const list = this.optionEntries();
    for (let i = from + direction; i >= 0 && i < list.length; i += direction) {
      if (list[i]?.disabled === false) {
        return i;
      }
    }
    return -1;
  }

  private highlightSelectedOrFirst(): void {
    const list = this.optionEntries();
    const selected = list.findIndex((entry) => !entry.disabled && this.isSelected(entry));
    this.highlighted.set(selected >= 0 ? selected : this.nextEnabled(-1, 1));
  }

  private searchByTyping(char: string, event: Event): void {
    this.typeahead += char.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeahead = '';
      this.typeaheadTimer = undefined;
    }, 500);
    const match = this.optionEntries().findIndex(
      (entry) => !entry.disabled && entry.label.toLowerCase().startsWith(this.typeahead),
    );
    if (match >= 0) {
      this.moveTo(match, event);
    }
  }

  private focusList(): void {
    this.listElement()?.nativeElement.focus();
  }

  private scrollIntoView(domId: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.listElement()?.nativeElement.querySelector(`#${domId}`)?.scrollIntoView({ block: 'nearest' });
  }

  private safeOptions(): readonly TOption[] {
    return this.options() ?? [];
  }

  private buildEntries(): ListboxEntry<TOption>[] {
    const query = this.query().trim();
    const entries: ListboxEntry<TOption>[] = [];
    let index = 0;
    let groupIndex = 0;
    const pushOption = (option: TOption, target: ListboxEntry<TOption>[]): void => {
      if (query.length > 0 && !this.matches(option, query)) {
        return;
      }
      const position = index++;
      target.push({
        kind: 'option',
        option,
        label: this.readLabel(option, this.optionLabel()),
        value: this.readValue(option),
        disabled: this.isOptionDisabled(option),
        index: position,
        domId: `${this.listId}-opt-${position}`,
      });
    };
    for (const option of this.safeOptions()) {
      if (this.group() && this.isRecord(option)) {
        const children = option[this.optionGroupChildren()];
        const matched: ListboxEntry<TOption>[] = [];
        if (Array.isArray(children)) {
          for (const child of children) {
            pushOption(child as TOption, matched);
          }
        }
        if (matched.length > 0) {
          entries.push({
            kind: 'group',
            option,
            label: this.readLabel(option, this.optionGroupLabel()),
            value: undefined,
            disabled: true,
            index: -1,
            domId: `${this.listId}-grp-${groupIndex++}`,
          });
          entries.push(...matched);
        }
        continue;
      }
      pushOption(option, entries);
    }
    return entries;
  }

  private matches(option: TOption, rawQuery: string): boolean {
    const locale = this.filterLocale();
    const lower = (text: string): string => (locale ? text.toLocaleLowerCase(locale) : text.toLowerCase());
    const query = lower(rawQuery);
    const by = this.filterBy();
    const fields = by !== undefined && by.trim().length > 0 ? by.split(',').map((field) => field.trim()) : [];
    const candidates =
      fields.length > 0 && this.isRecord(option)
        ? fields.map((field) => this.readPath(option, field)).filter((val) => val !== undefined && val !== null).map(String)
        : [this.readLabel(option, this.optionLabel())];
    return candidates.some((candidate) => {
      const text = lower(candidate);
      switch (this.filterMatchMode()) {
        case 'startsWith':
          return text.startsWith(query);
        case 'endsWith':
          return text.endsWith(query);
        case 'equals':
        case 'is':
          return text === query;
        case 'notEquals':
        case 'isNot':
          return text !== query;
        case 'notContains':
          return !text.includes(query);
        default:
          return text.includes(query);
      }
    });
  }

  private valuesEqual(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) {
      return true;
    }
    const key = this.dataKey();
    if (key !== undefined && key.length > 0) {
      const lk = this.readPath(left, key);
      return lk !== undefined && Object.is(lk, this.readPath(right, key));
    }
    return false;
  }

  private readPath(target: unknown, path: string): unknown {
    let current: unknown = target;
    for (const segment of path.split('.')) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return undefined;
      }
      current = (current as Record<string, unknown>)[segment];
    }
    return current;
  }

  private readLabel(option: TOption, key: string): string {
    if (typeof option === 'string' || typeof option === 'number') {
      return String(option);
    }
    if (this.isRecord(option)) {
      const field = this.readPath(option, key);
      if (field !== undefined && field !== null) {
        return String(field);
      }
    }
    return String(option);
  }

  private readValue(option: TOption): unknown {
    if (!this.isRecord(option)) {
      return option;
    }
    const key = this.optionValue();
    if (key in option) {
      return option[key];
    }
    return option;
  }

  private isOptionDisabled(option: TOption): boolean {
    const accessor = this.optionDisabled();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && this.isRecord(option)) {
      return option[accessor] === true;
    }
    return this.isRecord(option) && option['disabled'] === true;
  }

  private isRecord(value: TOption): value is TOption & Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
