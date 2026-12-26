import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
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
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds } from '../utils/form-field';
import { cyrFormat } from '../utils/i18n';
import { CyrCountryFlagDirective } from '../country-flag/country-flag.directive';
import { type CyrCountryCodeFormat, readOptionCountryCode } from '../country-flag/country-codes';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTooltipDirective, type CyrTooltipPosition } from '../tooltip/tooltip.directive';
import {
  cyrFieldDisabledStateClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
  cyrPanelClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer, cyrOverlayContains } from '../overlay/overlay';
import { toMinHeight } from '../utils/min-height';
import {
  resolveVirtualItemSize,
  resolveVirtualWindow,
  scrollVirtualIndexIntoView,
  type CyrVirtualWindow,
} from '../utils/virtual-window';
import { CyrI18n } from '../utils/i18n';
import {
  isLabelFloated,
  resolveFieldLabelClass,
  resolveFieldLabelControlHeight,
  resolveFieldLabelShellClass,
  resolveFieldLabelSize,
  resolveFieldLabelTriggerExtras,
  resolveVisiblePlaceholder,
} from '../utils/field-label';
import {
  type FilterMatchMode,
  type InputSize,
  type InputVariant,
  type LabelType,
  type MotionOptions,
  type OverlayOptions,
  type ScrollerOptions,
  type CyrAppendToTarget,
  type CyrOption,
} from '../utils/models';
import {
  type MultiSelectChangeEvent,
  type MultiSelectCheckboxIconTemplateContext,
  type MultiSelectHeaderCheckboxIconTemplateContext,
  type MultiSelectRemoveEvent,
  type MultiSelectSelectAllChangeEvent,
  type MultiSelectSelectedItemsTemplateContext,
} from './multi-select.models';
import {
  type SelectFilterEvent,
  type SelectFilterTemplateContext,
  type SelectGroupTemplateContext,
  type SelectHeaderTemplateContext,
  type SelectIconTemplateContext,
  type SelectItemTemplateContext,
  type SelectLazyLoadEvent,
  type SelectLoaderTemplateContext,
  type SelectOptionDisabled,
} from '../select/select.models';

interface MultiSelectEntry<TOption> {
  kind: 'group' | 'option';
  option: TOption;
  label: string;
  value: unknown;
  disabled: boolean;
  optionIndex: number;
  domId: string;
}

let multiSelectSequence = 0;

/** What a press on the panel is left to focus: fields to write in. */
const WRITABLE = 'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]';
/** Elements of the panel that Tab can stop at. */
const TAB_STOPS = 'a[href], button, input, select, textarea, [tabindex], [contenteditable]';

@Component({
  selector: 'cyr-multi-select',
  exportAs: 'cyrMultiSelect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrTooltipDirective, CyrBuiltinIconComponent, CyrCountryFlagDirective],
  host: {
    class: 'cyr-chrome',
    '[class.block]': '!resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
    '[attr.id]': 'id()',
  },
  template: `
    <div #rootEl [class]="shellClass()">
      @if (label().length > 0) {
        <label [id]="labelId" [class]="computedLabelClass()" [attr.for]="resolvedInputId()" (mousedown)="onFieldMouseDown($event)">
          {{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}
        </label>
      }

      <div
        #triggerWrap
        [class]="triggerClasses()"
        [cyrTooltip]="tooltip()"
        [tooltipPosition]="resolvedTooltipPosition()"
        [tooltipDisabled]="isTooltipDisabled()"
        (mousedown)="onFieldMouseDown($event)"
        (click)="onTriggerContainerClick($event)"
      >
          <button
            #comboboxBtn
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            [id]="resolvedInputId()"
            [disabled]="isDisabled()"
            [attr.tabindex]="tabindexAttr()"
            [attr.aria-expanded]="open()"
            [attr.aria-controls]="ariaControlsAttr()"
            [attr.aria-activedescendant]="activeDescendantAttr()"
            [attr.aria-label]="ariaLabel() ?? placeholderName()"
            [attr.aria-labelledby]="resolvedAriaLabelledBy()"
            [attr.aria-describedby]="resolvedAriaDescribedBy()"
            [attr.aria-invalid]="ariaInvalidAttr()"
            [attr.aria-required]="isRequired() ? true : null"
            class="flex min-w-0 flex-1 cursor-pointer items-center bg-transparent text-start outline-none disabled:cursor-not-allowed"
            [class.truncate]="!chipsShown()"
            [class.self-stretch]="isInLabel()"
            [class.pt-6]="isInLabel()"
            (keydown)="onTriggerKeydown($event)"
            (focus)="handleFocus($event)"
            (blur)="handleBlur($event)"
          >
            @if (selectedItemsTemplate(); as selTpl) {
              <ng-container *ngTemplateOutlet="selTpl; context: selectedItemsContext()" />
            } @else if (display() === 'chip' && hasValue()) {
              <span class="flex min-w-0 flex-wrap gap-ui-1 py-ui-1">
                @for (option of selectedOptions(); track $index) {
                  <span class="inline-flex max-w-full items-center gap-ui-1 rounded-sm bg-muted px-ui-2 py-0.5 text-ui-xs text-foreground">
                    <span class="truncate">{{ labelOf(option) }}</span>
                    @if (!isDisabled() && !readonly()) {
                      <!-- Mouse only: with the keyboard it is removed with Backspace from the combobox. -->
                      <span
                        aria-hidden="true"
                        class="inline-flex cursor-pointer items-center text-muted-foreground hover:text-foreground"
                        (mousedown)="$event.preventDefault()"
                        (click)="removeOption($event, option)"
                      >
                        @if (chipIconTemplate(); as chipTpl) {
                          <ng-container *ngTemplateOutlet="chipTpl; context: iconContext()" />
                        } @else {
                          <cyr-builtin-icon [icon]="chipIcon()" fallback="times" sizeClass="size-3" />
                        }
                      </span>
                    }
                  </span>
                }
              </span>
            } @else {
              @if (countryFlags() && selectedOptions().length === 1 && primarySelectedOption(); as selOpt) {
                <span class="mr-ui-2" [cyrCountryFlag]="countryCodeOf(selOpt)" [flagFormat]="countryCodeFormat()"></span>
              }
              <span [class]="displayLabelClasses()">{{ displayText() }}</span>
            }
          </button>

        <div class="ml-ui-2 flex shrink-0 items-center gap-ui-1">
          @if (shouldShowClear()) {
            <button
              type="button"
              tabindex="-1"
              [attr.aria-label]="texts().common.clear"
              class="inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
              (click)="clear($event)"
            >
              @if (clearIconTemplate(); as clrTpl) {
                <ng-container *ngTemplateOutlet="clrTpl; context: iconContext()" />
              } @else {
                <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
              }
            </button>
          }

          <span class="inline-flex items-center justify-center text-muted-foreground" aria-hidden="true">
            @if (loading()) {
              @if (loadingIconTemplate(); as loadTpl) {
                <ng-container *ngTemplateOutlet="loadTpl" />
              } @else {
                <cyr-builtin-icon [icon]="loadingIcon()" fallback="spinner" spin />
              }
            } @else if (dropdownIconTemplate(); as dropTpl) {
              <ng-container *ngTemplateOutlet="dropTpl; context: iconContext()" />
            } @else {
              <cyr-builtin-icon [icon]="dropdownIcon()" fallback="chevron-down" />
            }
          </span>
        </div>
      </div>

      <span class="sr-only" role="status" aria-live="polite">
        {{ liveStatusMessage() }}
      </span>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }

    <ng-template #panelPortal>
      <div
        [attr.data-motion-disabled]="isMotionDisabled()"
        [class]="overlayPanelClasses()"
        [style.z-index]="computedZIndex()"
        [style.--ui-overlay-duration]="motionDuration()"
        [style.--ui-overlay-easing]="motionEasing()"
        (keydown)="onPanelKeydown($event)"
        (mousedown)="onPanelMouseDown($event)"
        (focusin)="onPanelFocusIn($event)"
        (focusout)="onPanelFocusOut($event)"
      >
        @if (headerTemplate(); as hdrTpl) {
          <div class="border-b border-border px-ui-2 py-ui-1.5">
            <ng-container *ngTemplateOutlet="hdrTpl; context: headerContext()" />
          </div>
        }

        @if (showHeaderRow()) {
          <div class="flex items-center gap-ui-2 border-b border-border p-ui-1.5">
            @if (showToggleAll() && selectionLimit() === undefined) {
              <button
                type="button"
                role="checkbox"
                [attr.aria-checked]="toggleAllAriaChecked()"
                [attr.aria-label]="toggleAllLabel()"
                [disabled]="selectableEntries().length === 0"
                [class]="toggleAllButtonClass()"
                (click)="toggleAll($event)"
                (keydown)="onToggleAllKeydown($event)"
              >
                @if (headerCheckboxIconTemplate(); as hdrChkTpl) {
                  <ng-container *ngTemplateOutlet="hdrChkTpl; context: headerCheckboxContext()" />
                } @else {
                  <span [class]="checkboxBoxClass(allSelected() || partiallySelected())" aria-hidden="true">
                    @if (allSelected()) {
                      <cyr-builtin-icon fallback="check" sizeClass="size-3" />
                    } @else if (partiallySelected()) {
                      <cyr-builtin-icon fallback="minus" sizeClass="size-3" />
                    }
                  </span>
                }
                @if (!filter()) {
                  <span class="text-ui text-foreground">{{ toggleAllLabel() }}</span>
                }
              </button>
            }
            @if (filter()) {
          <div class="min-w-0 flex-1">
            @if (filterTemplate(); as fltTpl) {
              <ng-container *ngTemplateOutlet="fltTpl; context: filterContext()" />
            } @else {
              <div class="relative flex items-center">
                <input
                  #filterInputEl
                  type="text"
                  role="searchbox"
                  autocomplete="off"
                  [attr.aria-controls]="listboxId"
                  [attr.aria-activedescendant]="activeDescendantAttr()"
                  [placeholder]="resolvedFilterPlaceholder()"
                  [attr.aria-label]="resolvedAriaFilterLabel()"
                  [value]="filterQuery()"
                  class="flex h-ui-control-sm w-full rounded-md border border-input bg-background pr-7 pl-ui-2.5 text-ui-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
                  (input)="onFilterInput($event)"
                  (keydown)="onFilterKeydown($event)"
                />
                <span class="pointer-events-none absolute end-2 text-muted-foreground" aria-hidden="true">
                  @if (filterIconTemplate(); as fltIconTpl) {
                    <ng-container *ngTemplateOutlet="fltIconTpl" />
                  } @else {
                    <cyr-builtin-icon [icon]="filterIcon()" fallback="search" sizeClass="size-3.5" />
                  }
                </span>
              </div>
            }
          </div>
            }
          </div>
        }

        <div
          #listViewport
          [id]="listboxId"
          role="listbox"
          tabindex="-1"
          aria-multiselectable="true"
          [attr.aria-labelledby]="resolvedAriaLabelledBy()"
          [attr.aria-label]="ariaLabel()"
          class="overflow-y-auto p-ui-1"
          [style.max-height]="scrollHeight()"
          (scroll)="onViewportScroll($event)"
        >
          @if (loading() && loaderTemplate() !== undefined) {
            @if (loaderTemplate(); as ldrTpl) {
              <ng-container *ngTemplateOutlet="ldrTpl; context: loaderContext()" />
            }
          } @else {
            @if (virtualWindow(); as win) {
              <div role="presentation" [style.height.px]="win.before"></div>
            }
            @for (entry of visibleEntries(); track entry.domId) {
              @if (entry.kind === 'group') {
                <div
                  role="presentation"
                  class="flex items-center px-ui-3 py-ui-1.5 text-ui-xs font-semibold text-muted-foreground"
                  [style.height.px]="virtualItemHeight()"
                >
                  @if (groupTemplate(); as grpTpl) {
                    <ng-container *ngTemplateOutlet="grpTpl; context: groupContext(entry.option)" />
                  } @else {
                    {{ entry.label }}
                  }
                </div>
              } @else {
                <div
                  data-cyr-ripple="item"
                  [id]="entry.domId"
                  role="option"
                  [attr.aria-selected]="isEntrySelected(entry)"
                  [attr.aria-disabled]="entry.disabled"
                  [attr.aria-label]="optionAriaLabel(entry)"
                  [attr.aria-setsize]="virtualScroll() ? selectableEntries().length : null"
                  [attr.aria-posinset]="virtualScroll() ? selectableIndexOf(entry) + 1 : null"
                  [class]="optionClasses(entry)"
                  [style.height.px]="virtualItemHeight()"
                  (mouseenter)="onOptionMouseEnter(entry)"
                  (mousedown)="onOptionMouseDown($event, entry)"
                >
                  @if (itemCheckboxIconTemplate(); as itmChkTpl) {
                    <ng-container *ngTemplateOutlet="itmChkTpl; context: itemCheckboxContext(entry)" />
                  } @else {
                    <span [class]="checkboxBoxClass(isEntrySelected(entry))" aria-hidden="true">
                      @if (isEntrySelected(entry)) {
                        <cyr-builtin-icon fallback="check" sizeClass="size-3" />
                      }
                    </span>
                  }
                  @if (countryFlags()) {
                    <span class="mr-ui-2" [cyrCountryFlag]="countryCodeOf(entry.option)" [flagFormat]="countryCodeFormat()"></span>
                  }
                  <span class="min-w-0 flex-1 truncate">
                    @if (itemTemplate(); as itmTpl) {
                      <ng-container *ngTemplateOutlet="itmTpl; context: itemContext(entry)" />
                    } @else {
                      {{ entry.label }}
                    }
                  </span>

                </div>
              }
            } @empty {
              <div class="px-ui-3 py-ui-2 text-ui text-muted-foreground">
                @if (loading()) {
                  {{ resolvedLoadingText() }}
                } @else if (hasActiveFilter()) {
                  @if (emptyFilterTemplate(); as empFltTpl) {
                    <ng-container *ngTemplateOutlet="empFltTpl" />
                  } @else {
                    {{ emptyFilterMessage() ?? texts().common.noResults }}
                  }
                } @else {
                  @if (emptyTemplate(); as empTpl) {
                    <ng-container *ngTemplateOutlet="empTpl" />
                  } @else {
                    {{ emptyMessage() ?? texts().common.noOptions }}
                  }
                }
              </div>
            }
            @if (virtualWindow(); as win) {
              <div role="presentation" [style.height.px]="win.after"></div>
            }
          }
        </div>

        @if (footerTemplate(); as ftrTpl) {
          <div class="border-t border-border px-ui-2 py-ui-1.5">
            <ng-container *ngTemplateOutlet="ftrTpl" />
          </div>
        }
      </div>
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrMultiSelectComponent),
      multi: true,
    },
  ],
})
export class CyrMultiSelectComponent<TValue = string, TOption = CyrOption>
  implements ControlValueAccessor, AfterViewInit
{
  readonly value = model<readonly TValue[]>([]);
  readonly options = input<readonly TOption[] | null | undefined>([]);
  readonly label = input('');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input<string | undefined>(undefined);
  /** Text that replaces the placeholder while `loading` is active. */
  readonly loadingText = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly id = input<string | undefined>(undefined);
  readonly inputId = input<string | undefined>(undefined);
  readonly scrollHeight = input('15rem');
  readonly filter = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly loadingIcon = input<string | undefined>(undefined);
  readonly clearIcon = input<string | undefined>(undefined);
  readonly filterIcon = input<string | undefined>(undefined);
  readonly filterPlaceholder = input<string | undefined>(undefined);
  readonly filterLocale = input<string | undefined>(undefined);
  readonly dataKey = input<string | undefined>(undefined);
  readonly filterBy = input<string | undefined>(undefined);
  readonly filterFields = input<readonly string[] | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly resetFilterOnHide = input(false, { transform: booleanAttribute });
  /** Shows the country flag of each option (`cyrCountryFlag` directive). */
  readonly countryFlags = input(false, { transform: booleanAttribute });
  /** Option property that holds the country code (ISO-2 or ISO-3). */
  readonly countryCodeField = input('code');
  /** Code format: `auto` (by length), `iso2` or `iso3`. */
  readonly countryCodeFormat = input<CyrCountryCodeFormat>('auto');
  readonly dropdownIcon = input<string | undefined>(undefined);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly optionLabel = input<string | undefined>(undefined);
  readonly optionValue = input<string | undefined>(undefined);
  readonly optionDisabled = input<SelectOptionDisabled<TOption> | undefined>(undefined);
  readonly optionGroupLabel = input('label');
  readonly optionGroupChildren = input('items');
  readonly group = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly emptyFilterMessage = input<string | undefined>(undefined);
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly filterMessage = input<string | undefined>(undefined);
  readonly selectionMessage = input<string | undefined>(undefined);
  readonly emptySelectionMessage = input<string | undefined>(undefined);
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number | undefined>(undefined);
  readonly virtualScrollOptions = input<ScrollerOptions | undefined>(undefined);
  readonly overlayOptions = input<OverlayOptions | undefined>(undefined);
  readonly ariaFilterLabel = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly filterMatchMode = input<FilterMatchMode>('contains');
  readonly tooltip = input<string | undefined>(undefined);
  readonly tooltipPosition = input<CyrTooltipPosition | undefined>(undefined);
  readonly focusOnHover = input(true, { transform: booleanAttribute });
  readonly autoOptionFocus = input(true, { transform: booleanAttribute });
  readonly autofocusFilter = input(true, { transform: booleanAttribute });
  readonly filterValue = model<string | null | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('self');
  /** How the selected items are shown: comma separated or as chips. */
  readonly display = input<'comma' | 'chip'>('comma');
  /** Number of visible labels before switching to `selectedItemsLabel`. */
  readonly maxSelectedLabels = input<number | null | undefined>(3);
  /** Text when `maxSelectedLabels` is exceeded; `{0}` is the count. */
  readonly selectedItemsLabel = input<string | undefined>(undefined);
  /** With false, the field always shows the placeholder instead of the selection. */
  readonly displaySelectedLabel = input(true, { transform: booleanAttribute });
  /** Maximum number of selectable options; once reached, the rest are disabled. */
  readonly selectionLimit = input<number | undefined>(undefined);
  readonly showToggleAll = input(true, { transform: booleanAttribute });
  readonly showHeader = input(true, { transform: booleanAttribute });
  /** Controls the "select all" state from outside (useful with lazy loading). */
  readonly selectAll = input<boolean | null | undefined>(undefined);
  readonly chipIcon = input<string | undefined>(undefined);
  readonly highlightOnSelect = input(true, { transform: booleanAttribute });
  readonly motionOptions = input<MotionOptions | undefined>(undefined);

  readonly onChange = output<MultiSelectChangeEvent<TValue>>();
  readonly onRemove = output<MultiSelectRemoveEvent<TValue>>();
  readonly onSelectAllChange = output<MultiSelectSelectAllChangeEvent>();
  readonly onFilter = output<SelectFilterEvent>();
  readonly onFocus = output<Event>();
  readonly onBlur = output<Event>();
  readonly onClick = output<MouseEvent>();
  readonly onPanelShow = output<void>();
  readonly onPanelHide = output<void>();
  readonly onClear = output<Event>();
  readonly onLazyLoad = output<SelectLazyLoadEvent>();

  readonly itemTemplate = contentChild<TemplateRef<SelectItemTemplateContext<TOption>>>('item');
  readonly groupTemplate = contentChild<TemplateRef<SelectGroupTemplateContext<TOption>>>('group');
  readonly loaderTemplate = contentChild<TemplateRef<SelectLoaderTemplateContext>>('loader');
  readonly selectedItemsTemplate =
    contentChild<TemplateRef<MultiSelectSelectedItemsTemplateContext<TOption>>>('selecteditems');
  readonly headerCheckboxIconTemplate =
    contentChild<TemplateRef<MultiSelectHeaderCheckboxIconTemplateContext>>('headercheckboxicon');
  readonly itemCheckboxIconTemplate =
    contentChild<TemplateRef<MultiSelectCheckboxIconTemplateContext>>('itemcheckboxicon');
  readonly chipIconTemplate = contentChild<TemplateRef<SelectIconTemplateContext>>('chipicon');
  readonly headerTemplate =
    contentChild<TemplateRef<SelectHeaderTemplateContext<TOption>>>('header');
  readonly filterTemplate = contentChild<TemplateRef<SelectFilterTemplateContext>>('filter');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly emptyFilterTemplate = contentChild<TemplateRef<void>>('emptyfilter');
  readonly emptyTemplate = contentChild<TemplateRef<void>>('empty');
  readonly dropdownIconTemplate = contentChild<TemplateRef<SelectIconTemplateContext>>('dropdownicon');
  readonly loadingIconTemplate = contentChild<TemplateRef<void>>('loadingicon');
  readonly clearIconTemplate = contentChild<TemplateRef<SelectIconTemplateContext>>('clearicon');
  readonly filterIconTemplate = contentChild<TemplateRef<void>>('filtericon');

  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('rootEl');
  private readonly triggerElement = viewChild<ElementRef<HTMLElement>>('triggerWrap');
  private readonly comboboxButton = viewChild<ElementRef<HTMLButtonElement>>('comboboxBtn');
  private readonly filterInput = viewChild<ElementRef<HTMLInputElement>>('filterInputEl');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');

  private readonly viewContainer = inject(ViewContainerRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;

  private readonly instanceId = ++multiSelectSequence;
  readonly listboxId = `cyr-multi-select-listbox-${this.instanceId}`;
  readonly labelId = `cyr-multi-select-label-${this.instanceId}`;
  readonly helpTextId = `cyr-multi-select-help-${this.instanceId}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  private readonly generatedInputId = `cyr-multi-select-input-${this.instanceId}`;

  readonly open = signal(false);
  readonly filterQuery = signal('');
  readonly highlightedIndex = signal(-1);
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly layerIndex = signal(0);

  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.triggerElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ matchWidth: 'min' }),
    place: (panel, _anchor, container) => this.placeInside(panel, container),
    inside: () => [this.rootElement()?.nativeElement],
    outside: (event) => this.handleOutside(event),
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private typeaheadBuffer = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  private cvaChange: (value: readonly TValue[]) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly panelClass = cyrPanelClass;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));

  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused() || this.open() || this.loading(), this.hasValue()),
  );

  readonly resolvedLoadingText = computed(() => this.loadingText() ?? this.texts().options.loading);

  readonly visiblePlaceholder = computed(() => {
    if (this.loading()) {
      return this.resolvedLoadingText();
    }
    return resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder() ?? this.texts().common.select);
  });

  readonly shellClass = computed(() =>
    resolveFieldLabelShellClass({
      labelType: this.labelType(),
      size: this.labelSize(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
    }),
  );

  readonly computedLabelClass = computed(() =>
    cn(
      resolveFieldLabelClass({
        labelType: this.labelType(),
        floated: this.floated(),
        invalid: this.isInvalid(),
        disabled: this.isDisabled(),
        hasIconLeft: false,
      }),
      // Opens the panel: button cursor, not text cursor (relevant for inset).
      'cursor-pointer',
    ),
  );
  readonly isTooltipDisabled = computed(() => {
    const tip = this.tooltip();
    return tip === undefined || tip.length === 0;
  });

  readonly resolvedTooltipPosition = computed<CyrTooltipPosition>(() => {
    const pos = this.tooltipPosition();
    if (pos !== undefined) {
      return pos;
    }
    return 'right';
  });

  readonly resolvedFluid = computed(() => {
    const fl = this.fluid();
    if (fl !== undefined) {
      return fl;
    }
    return false;
  });

  readonly resolvedInputId = computed(() => {
    const explicit = this.inputId();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    return this.generatedInputId;
  });

  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });

  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    return joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
    );
  });

  /** Without a label, the placeholder names the trigger, as it does for a native input. */
  protected readonly placeholderName = computed(() => (this.resolvedAriaLabelledBy() === null ? this.placeholder() || null : null));

  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const explicit = this.ariaLabelledBy();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    if (this.label().length > 0) {
      return this.labelId;
    }
    return null;
  });

  readonly tabindexAttr = computed<number | null>(() => {
    const tab = this.tabindex();
    if (tab !== undefined) {
      return tab;
    }
    return null;
  });





  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly ariaControlsAttr = computed<string | null>(() => {
    if (this.open()) {
      return this.listboxId;
    }
    return null;
  });


  readonly resolvedFilterPlaceholder = computed(() => {
    const custom = this.filterPlaceholder();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().options.filterPlaceholder;
  });

  readonly resolvedAriaFilterLabel = computed(() => {
    const custom = this.ariaFilterLabel();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().options.filter;
  });

  readonly hasActiveFilter = computed(() => this.filterQuery().trim().length > 0);

  readonly safeOptions = computed<readonly TOption[]>(() => {
    const list = this.options();
    if (list !== undefined && list !== null) {
      return list;
    }
    return [];
  });

  readonly flattenedSelectableOptions = computed<readonly TOption[]>(() => {
    const source = this.safeOptions();
    if (!this.group()) {
      return source;
    }
    const childrenKey = this.optionGroupChildren();
    const acc: TOption[] = [];
    for (const grp of source) {
      const children = this.readObjectField(grp, childrenKey);
      if (Array.isArray(children)) {
        for (const child of children) {
          acc.push(child as TOption);
        }
      }
    }
    return acc;
  });

  readonly renderedEntries = computed<readonly MultiSelectEntry<TOption>[]>(() => {
    // While loading the options are those of before: none is shown, nor can be chosen with the keyboard.
    if (this.loading()) {
      return [];
    }
    const query = this.filterQuery().trim();
    const source = this.safeOptions();
    const out: MultiSelectEntry<TOption>[] = [];
    let optIdx = 0;

    if (this.group()) {
      const groupLabelKey = this.optionGroupLabel();
      const groupChildrenKey = this.optionGroupChildren();
      let grpCounter = 0;
      for (const grp of source) {
        const children = this.readObjectField(grp, groupChildrenKey);
        if (!Array.isArray(children)) {
          continue;
        }
        const matchedChildren: MultiSelectEntry<TOption>[] = [];
        for (const rawChild of children) {
          const child = rawChild as TOption;
          if (query.length > 0 && !this.matchesOptionFilter(child, query)) {
            continue;
          }
          const idx = optIdx++;
          matchedChildren.push({
            kind: 'option',
            option: child,
            label: this.extractOptionLabel(child),
            value: this.extractOptionValue(child),
            disabled: this.evaluateOptionDisabled(child) || this.isBlockedByLimit(child),
            optionIndex: idx,
            domId: `${this.listboxId}-opt-${idx}`,
          });
        }
        if (matchedChildren.length > 0) {
          const grpLabelRaw = this.readObjectField(grp, groupLabelKey);
          let grpLabel = '';
          if (grpLabelRaw !== undefined && grpLabelRaw !== null) {
            grpLabel = String(grpLabelRaw);
          }
          out.push({
            kind: 'group',
            option: grp,
            label: grpLabel,
            value: undefined,
            disabled: true,
            optionIndex: -1,
            domId: `${this.listboxId}-grp-${grpCounter++}`,
          });
          for (const childEntry of matchedChildren) {
            out.push(childEntry);
          }
        }
      }
      return out;
    }

    for (const opt of source) {
      if (query.length > 0 && !this.matchesOptionFilter(opt, query)) {
        continue;
      }
      const idx = optIdx++;
      out.push({
        kind: 'option',
        option: opt,
        label: this.extractOptionLabel(opt),
        value: this.extractOptionValue(opt),
        disabled: this.evaluateOptionDisabled(opt) || this.isBlockedByLimit(opt),
        optionIndex: idx,
        domId: `${this.listboxId}-opt-${idx}`,
      });
    }
    return out;
  });

  readonly selectableEntries = computed<readonly MultiSelectEntry<TOption>[]>(() =>
    this.renderedEntries().filter((entry) => entry.kind === 'option'),
  );

  /** Position of each option among the selectable ones, to avoid walking the list per option. */
  private readonly selectableIndexById = computed(() => {
    const map = new Map<string, number>();
    this.selectableEntries().forEach((entry, index) => map.set(entry.domId, index));
    return map;
  });

  readonly isInLabel = computed(() => this.labelType() === 'in');
  /** Chips can span several lines: the field grows instead of having a fixed height. */
  readonly chipsShown = computed(
    () => this.display() === 'chip' && this.hasValue() && this.selectedItemsTemplate() === undefined,
  );

  readonly toggleAllButtonClass = computed(() =>
    cn(
      'inline-flex shrink-0 cursor-pointer items-center rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50',
      this.filter() ? 'size-6 justify-center' : 'h-ui-control-sm gap-ui-2 px-ui-2',
    ),
  );

  private readonly virtualScrollTop = signal(0);
  private readonly virtualViewportHeight = signal(240);
  readonly virtualItemSize = computed(() =>
    resolveVirtualItemSize(this.virtualScrollItemSize(), this.virtualScrollOptions()),
  );
  /** With virtualScroll, only the options that fit in the visible area are rendered. */
  readonly virtualWindow = computed<CyrVirtualWindow | null>(() => {
    if (!this.virtualScroll()) {
      return null;
    }
    return resolveVirtualWindow(
      this.renderedEntries().length,
      this.virtualItemSize(),
      this.virtualScrollTop(),
      this.virtualViewportHeight(),
    );
  });
  readonly visibleEntries = computed<readonly MultiSelectEntry<TOption>[]>(() => {
    const all = this.renderedEntries();
    const win = this.virtualWindow();
    if (win === null) {
      return all;
    }
    return all.slice(win.first, win.last);
  });
  readonly virtualItemHeight = computed<number | null>(() => (this.virtualScroll() ? this.virtualItemSize() : null));

  /** Once `selectionLimit` is reached, the unselected options are disabled. */
  private isBlockedByLimit(option: TOption): boolean {
    if (!this.limitReached()) {
      return false;
    }
    const val = this.extractOptionValue(option);
    return !this.value().some((item) => this.valuesEqual(item, val));
  }

  readonly limitReached = computed(() => {
    const limit = this.selectionLimit();
    return limit !== undefined && this.value().length >= limit;
  });

  readonly allSelected = computed(() => {
    const forced = this.selectAll();
    if (forced !== undefined && forced !== null) {
      return forced;
    }
    const enabled = this.selectableEntries().filter((entry) => !entry.disabled || this.isEntrySelected(entry));
    return enabled.length > 0 && enabled.every((entry) => this.isEntrySelected(entry));
  });

  readonly partiallySelected = computed(
    () => !this.allSelected() && this.selectableEntries().some((entry) => this.isEntrySelected(entry)),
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

  readonly showHeaderRow = computed(
    () => this.showHeader() && (this.filter() || (this.showToggleAll() && this.selectionLimit() === undefined)),
  );

  readonly activeDescendantAttr = computed<string | null>(() => {
    if (!this.open()) {
      return null;
    }
    const idx = this.highlightedIndex();
    const list = this.selectableEntries();
    if (idx < 0 || idx >= list.length) {
      return null;
    }
    const entry = list[idx];
    if (entry === undefined) {
      return null;
    }
    return entry.domId;
  });

  readonly hasValue = computed<boolean>(() => this.value().length > 0);

  readonly shouldShowClear = computed(
    () => this.showClear() && !this.isDisabled() && !this.readonly() && this.hasValue(),
  );

  /** Selected options, in the order they were selected. */
  readonly selectedOptions = computed<readonly TOption[]>(() => {
    const all = this.flattenedSelectableOptions();
    const out: TOption[] = [];
    for (const item of this.value()) {
      const match = all.find((opt) => this.valuesEqual(this.extractOptionValue(opt), item));
      if (match !== undefined) {
        out.push(match);
      }
    }
    return out;
  });

  readonly primarySelectedOption = computed<TOption | undefined>(() => this.selectedOptions()[0]);

  readonly selectedLabel = computed<string>(() => {
    const count = this.value().length;
    const limit = this.maxSelectedLabels();
    if (limit !== null && limit !== undefined && count > limit) {
      return cyrFormat(this.selectedItemsLabel() ?? this.texts().options.selectedCount, count);
    }
    return this.value()
      .map((item) => {
        const match = this.flattenedSelectableOptions().find((opt) => this.valuesEqual(this.extractOptionValue(opt), item));
        return match === undefined ? String(item) : this.extractOptionLabel(match);
      })
      .join(', ');
  });

  readonly displayText = computed<string>(() => {
    if (!this.hasValue() || !this.displaySelectedLabel()) {
      return this.visiblePlaceholder();
    }
    return this.selectedLabel();
  });


  readonly displayLabelClasses = computed(() => {
    if (!this.hasValue() || !this.displaySelectedLabel()) {
      return 'truncate text-muted-foreground';
    }
    return 'truncate text-foreground';
  });

  readonly liveStatusMessage = computed(() => {
    if (this.open() && this.loading()) {
      return this.resolvedLoadingText();
    }
    if (this.open() && this.hasActiveFilter()) {
      return (this.filterMessage() ?? this.texts().options.resultsAvailable).replace('{0}', String(this.selectableEntries().length));
    }
    if (!this.hasValue()) {
      return this.emptySelectionMessage() ?? this.texts().options.noneSelected;
    }
    const count = this.value().length;
    return (this.selectionMessage() ?? this.texts().options.selectedCount).replace('{0}', String(count));
  });

  readonly triggerClasses = computed(() => {
    const variantKey = this.resolvedVariant();
    const sizeKey = this.labelSize();
    const labelType = this.labelType();
    const isInset = labelType === 'inset';
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let disabledClass = '';
    if (this.isDisabled()) {
      disabledClass = cyrFieldDisabledStateClass;
    } else {
      disabledClass = 'cursor-pointer';
    }
    let triggerExtras = resolveFieldLabelTriggerExtras(labelType, sizeKey);
    let heightClass = labelType === 'in' ? '' : resolveFieldLabelControlHeight(sizeKey);
    if (this.chipsShown()) {
      // With chips the height becomes a minimum, so they fit in several lines.
      triggerExtras = toMinHeight(triggerExtras);
      heightClass = toMinHeight(heightClass);
    }
    return cn(
      'flex w-full cursor-pointer items-center justify-between rounded-md px-ui-3 text-foreground transition-colors',
      isInset
        ? 'border-0 bg-transparent shadow-none'
        : 'border focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25',
      isInset ? '' : cyrInputVariantClass[variantKey],
      heightClass,
      invalidClass,
      disabledClass,
      triggerExtras,
    );
  });

  readonly computedZIndex = computed<number | null>(() => {
    const overlay = this.overlayOptions();
    let autoZ = true;
    let baseZ = 0;
    if (overlay !== undefined) {
      if (overlay.autoZIndex !== undefined) {
        autoZ = overlay.autoZIndex;
      }
      if (overlay.baseZIndex !== undefined) {
        baseZ = overlay.baseZIndex;
      }
    }
    if (autoZ) {
      return baseZ + this.layerIndex();
    }
    if (baseZ > 0) {
      return baseZ;
    }
    return null;
  });

  readonly isMotionDisabled = computed(() => {
    const motion = this.resolvedMotion();
    if (motion === undefined) {
      return false;
    }
    return motion.disabled === true;
  });

  readonly motionDuration = computed<string | null>(() => {
    const motion = this.resolvedMotion();
    if (motion === undefined || motion.duration === undefined) {
      return null;
    }
    return motion.duration;
  });

  readonly motionEasing = computed<string | null>(() => {
    const motion = this.resolvedMotion();
    if (motion === undefined || motion.easing === undefined) {
      return null;
    }
    return motion.easing;
  });

  readonly overlayPanelClasses = computed(() => {
    let posClass = 'fixed';
    if (!this.usesBodyAppend()) {
      posClass = 'absolute';
    }
    let enterClass = '';
    const motion = this.resolvedMotion();
    if (motion !== undefined && motion.enterClass !== undefined) {
      enterClass = motion.enterClass;
    }
    let overlayCustom = '';
    const overlay = this.overlayOptions();
    if (overlay !== undefined && overlay.overlayClass !== undefined) {
      overlayCustom = overlay.overlayClass;
    }
    return cn(
      'cyr-chrome cyr-multi-select-panel cyr-overlay-panel overflow-hidden rounded-md border border-border bg-popover p-0 text-popover-foreground shadow-md outline-none',
      posClass,
      enterClass,
      overlayCustom,
    );
  });

  readonly iconCtx: SelectIconTemplateContext = { class: 'size-4 shrink-0' };

  constructor() {
    effect(() => {
      // While the filter is being written the panel stays: the text goes on in it, also when it is what makes
      // the options load.
      if (this.loading() && this.open() && !untracked(() => this.isWritingInPanel())) {
        untracked(() => this.returnFocus());
        this.open.set(false);
      }
    });
    effect(() => {
      const controlledFilter = this.filterValue();
      if (controlledFilter !== undefined && controlledFilter !== null) {
        this.filterQuery.set(controlledFilter);
      }
    });

    effect(() => {
      if (this.open()) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });

    this.destroyRef.onDestroy(() => {
      if (this.typeaheadTimer !== undefined) {
        clearTimeout(this.typeaheadTimer);
      }
      this.unmountPortal();
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.autofocus()) {
      this.focus();
    }
  }

  resetFilter(): void {
    this.filterQuery.set('');
    if (this.filterValue() !== undefined) {
      this.filterValue.set('');
    }
  }

  show(isFocus?: boolean): void {
    // While loading there are no options to show.
    if (this.isDisabled() || this.readonly() || this.loading() || this.open()) {
      return;
    }
    this.layerIndex.set(cyrNextLayer());
    this.open.set(true);
    if (this.autoOptionFocus()) {
      this.highlightSelectedOrFirst('first');
    } else {
      this.highlightedIndex.set(-1);
    }
    this.onPanelShow.emit();
    if (isFocus === true) {
      this.focus();
    }
  }

  hide(isFocus?: boolean): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    if (this.resetFilterOnHide()) {
      this.resetFilter();
    }
    this.onPanelHide.emit();
    if (isFocus === true) {
      this.focus();
    } else {
      this.returnFocus();
    }
  }

  private handleOutside(event: PointerEvent): void {
    this.hide(false);
    // On some touch devices a tap on something that takes no focus leaves it in the field.
    if (event.pointerType === 'touch') {
      this.comboboxButton()?.nativeElement?.blur();
    }
  }

  private isWritingInPanel(): boolean {
    const panel = this.portalRootEl;
    // The panel can be inside a shadow root, which has its own active element.
    const active = (panel?.getRootNode() as Document | undefined)?.activeElement ?? null;
    return active !== null && active.matches(WRITABLE) && panel!.contains(active);
  }

  /** The focus the panel has goes back to the field, before the panel goes away with it. */
  private returnFocus(): void {
    if (this.focused()) {
      this.focus({ preventScroll: true });
    }
  }

  focus(options?: FocusOptions): void {
    this.comboboxButton()?.nativeElement.focus(options);
  }

  clear(event?: Event): void {
    if (event !== undefined) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const emptyVal: readonly TValue[] = [];
    this.value.set(emptyVal);
    this.cvaChange(emptyVal);
    let triggerEvent: Event = new Event('clear');
    if (event !== undefined) {
      triggerEvent = event;
    }
    this.onClear.emit(triggerEvent);
    this.onChange.emit({ originalEvent: triggerEvent, value: emptyVal });
  }

  choose(event: MouseEvent, option: TOption): void {
    event.preventDefault();
    if (this.evaluateOptionDisabled(option)) {
      return;
    }
    this.commitOption(option, event);
  }

  onTriggerContainerClick(event: MouseEvent): void {
    this.onClick.emit(event);
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    if (this.open()) {
      this.hide(true);
      return;
    }
    this.show(true);
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }

    if (!this.open()) {
      if (event.key === 'Backspace' && this.hasValue()) {
        event.preventDefault();
        const last = this.selectedOptions().at(-1);
        if (last !== undefined) {
          this.removeOption(event, last);
        }
        return;
      }
      if (event.key === 'ArrowDown' || event.key === ' ') {
        event.preventDefault();
        this.show(false);
        this.highlightSelectedOrFirst('first');
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.show(false);
        this.highlightSelectedOrFirst('last');
        return;
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        this.handlePrintableCharacter(event.key, event);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveHighlight(1, event);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveHighlight(-1, event);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      this.jumpHighlight('first', event);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      this.jumpHighlight('last', event);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      this.toggleAll(event);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      const idx = this.highlightedIndex();
      const entries = this.selectableEntries();
      if (idx >= 0 && idx < entries.length) {
        const entry = entries[idx];
        if (entry !== undefined && !entry.disabled) {
          event.preventDefault();
          this.commitOption(entry.option, event);
        }
      }
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.handlePrintableCharacter(event.key, event);
    }
  }

  onFilterInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const text = target.value;
    this.filterQuery.set(text);
    if (this.filterValue() !== undefined) {
      this.filterValue.set(text);
    }
    this.highlightedIndex.set(0);
    this.onFilter.emit({ originalEvent: event, filter: text });
  }

  onFilterKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Enter') {
        const idx = this.highlightedIndex();
        const entries = this.selectableEntries();
        const entry = entries[idx];
        if (entry !== undefined && !entry.disabled) {
          this.commitOption(entry.option, event);
        }
        return;
      }
      this.hide(true);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveHighlight(1, event);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveHighlight(-1, event);
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
      return;
    }
    if (event.key === 'Tab' && !event.defaultPrevented) {
      this.leavePanelWithTab(event);
    }
  }

  /** From the ends of the panel Tab goes on from the field, wherever the panel is in the document. */
  private leavePanelWithTab(event: KeyboardEvent): void {
    const panel = this.portalRootEl;
    if (panel === undefined) {
      return;
    }
    const stops = Array.from(panel.querySelectorAll<HTMLElement>(TAB_STOPS)).filter(
      (element) => element.tabIndex >= 0 && !element.matches(':disabled'),
    );
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (edge !== undefined && edge !== event.target) {
      return;
    }
    this.focus({ preventScroll: true });
    if (event.shiftKey) {
      event.preventDefault();
      return;
    }
    // Inert right away: the native Tab, which comes next, must not find the panel.
    panel.inert = true;
    this.hide(false);
  }

  onOptionMouseEnter(entry: MultiSelectEntry<TOption>): void {
    if (!this.focusOnHover() || entry.disabled) {
      return;
    }
    const idx = this.selectableIndexOf(entry);
    if (idx !== -1) {
      this.highlightedIndex.set(idx);
    }
  }

  onOptionMouseDown(event: MouseEvent, entry: MultiSelectEntry<TOption>): void {
    event.preventDefault();
    if (entry.disabled) {
      return;
    }
    this.commitOption(entry.option, event);
  }

  selectableIndexOf(entry: MultiSelectEntry<TOption>): number {
    return this.selectableIndexById().get(entry.domId) ?? -1;
  }

  onViewportScroll(event: Event): void {
    const target = event.target;
    if (!this.virtualScroll() || !(target instanceof HTMLElement)) {
      return;
    }
    this.virtualScrollTop.set(target.scrollTop);
    this.virtualViewportHeight.set(target.clientHeight);
    if (!this.lazy()) {
      return;
    }
    let itemHeight = 36;
    const directItemSize = this.virtualScrollItemSize();
    const scrollerOpts = this.virtualScrollOptions();
    if (directItemSize !== undefined && directItemSize > 0) {
      itemHeight = directItemSize;
    } else if (scrollerOpts !== undefined && scrollerOpts.itemSize !== undefined && scrollerOpts.itemSize > 0) {
      itemHeight = scrollerOpts.itemSize;
    }
    const first = Math.floor(target.scrollTop / itemHeight);
    const visibleCount = Math.ceil(target.clientHeight / itemHeight);
    this.onLazyLoad.emit({ first, last: first + visibleCount });
  }

  handleFocus(event: FocusEvent): void {
    this.focused.set(true);
    const from = event.relatedTarget;
    // Back from the panel: the focus had not left the component.
    if (from instanceof Node && cyrOverlayContains([this.portalRootEl], from)) {
      return;
    }
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    const related = event.relatedTarget;
    if (related instanceof Node && cyrOverlayContains([this.portalRootEl, this.comboboxButton()?.nativeElement], related)) {
      return;
    }
    this.focused.set(false);
    // Focus left the field and the panel (for example with Tab): the panel closes.
    this.hide(false);
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  /** Opened from code, the panel can have the focus without the field having had it. */
  onPanelFocusIn(event: FocusEvent): void {
    if (!this.focused()) {
      this.focused.set(true);
      this.onFocus.emit(event);
    }
  }

  /** The panel stays open when the focus is lost to nowhere, as when a mobile keyboard is hidden. */
  onPanelFocusOut(event: FocusEvent): void {
    if (event.relatedTarget !== null) {
      this.handleBlur(event);
    }
  }

  /**
   * A press on the field keeps the focus it already has: losing it would close the panel, and the
   * click would open it again.
   */
  onFieldMouseDown(event: MouseEvent): void {
    if (this.focused()) {
      event.preventDefault();
    }
  }

  /** A press on the panel keeps the focus too, except on what is written in. */
  onPanelMouseDown(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest(WRITABLE) === null) {
      event.preventDefault();
    }
  }

  markTouched(): void {
    this.cvaTouched();
    this.hide(false);
  }

  isEntrySelected(entry: MultiSelectEntry<TOption>): boolean {
    return this.value().some((item) => this.valuesEqual(item, entry.value));
  }

  optionAriaLabel(entry: MultiSelectEntry<TOption>): string | null {
    if (this.itemTemplate() !== undefined) {
      return null;
    }
    return entry.label;
  }

  optionClasses(entry: MultiSelectEntry<TOption>): string {
    const selectableIdx = this.selectableIndexOf(entry);
    const isHighlighted = selectableIdx !== -1 && selectableIdx === this.highlightedIndex();
    const isSelected = this.isEntrySelected(entry);
    let stateClass = 'hover:bg-accent hover:text-accent-foreground';
    if (isHighlighted) {
      stateClass = 'bg-accent text-accent-foreground';
    }
    if (isSelected && this.highlightOnSelect() && !isHighlighted) {
      stateClass = 'bg-primary/10 font-medium text-foreground';
    }
    let disabledClass = 'cursor-pointer';
    if (entry.disabled) {
      disabledClass = 'pointer-events-none opacity-50';
    }
    return cn(
      'flex w-full items-center gap-ui-2 rounded-md px-ui-3 py-ui-2 text-start text-ui transition-colors select-none',
      stateClass,
      disabledClass,
    );
  }

  iconContext(): SelectIconTemplateContext {
    return this.iconCtx;
  }

  selectedItemsContext(): MultiSelectSelectedItemsTemplateContext<TOption> {
    return {
      $implicit: this.selectedOptions(),
      removeChip: (option: TOption, event?: Event) => this.removeOption(event ?? new Event('remove'), option),
    };
  }

  headerCheckboxContext(): MultiSelectHeaderCheckboxIconTemplateContext {
    return { checked: this.allSelected(), partialSelected: this.partiallySelected(), class: 'size-4' };
  }

  itemCheckboxContext(entry: MultiSelectEntry<TOption>): MultiSelectCheckboxIconTemplateContext {
    return { checked: this.isEntrySelected(entry), class: 'size-4' };
  }

  checkboxBoxClass(checked: boolean): string {
    return cn(
      'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border',
      checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background',
    );
  }

  labelOf(option: TOption): string {
    return this.extractOptionLabel(option);
  }

  /** Removes a selected option (chip or Backspace). */
  removeOption(event: Event, option: TOption): void {
    event.stopPropagation();
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const val = this.extractOptionValue(option);
    const next = this.value().filter((item) => !this.valuesEqual(item, val));
    this.value.set(next);
    this.cvaChange(next);
    this.onRemove.emit({ originalEvent: event, value: next, removed: val as TValue });
    this.onChange.emit({ originalEvent: event, value: next });
  }

  toggleAll(event: Event): void {
    if (this.isDisabled() || this.readonly() || this.selectionLimit() !== undefined) {
      return;
    }
    const checked = !this.allSelected();
    this.onSelectAllChange.emit({ originalEvent: event, checked });
    if (this.selectAll() !== undefined && this.selectAll() !== null) {
      // Controlled from outside: only notify.
      return;
    }
    const visible = this.selectableEntries().filter((entry) => !entry.disabled);
    const visibleValues = visible.map((entry) => entry.value as TValue);
    let next: TValue[];
    if (checked) {
      next = [...this.value()];
      for (const val of visibleValues) {
        if (!next.some((item) => this.valuesEqual(item, val))) {
          next.push(val);
        }
      }
    } else {
      next = this.value().filter((item) => !visibleValues.some((val) => this.valuesEqual(item, val)));
    }
    this.value.set(next);
    this.cvaChange(next);
    this.onChange.emit({ originalEvent: event, value: next });
  }

  onToggleAllKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
    }
  }

  itemContext(entry: MultiSelectEntry<TOption>): SelectItemTemplateContext<TOption> {
    return {
      $implicit: entry.option,
      selected: this.isEntrySelected(entry),
      disabled: entry.disabled,
      index: entry.optionIndex,
    };
  }

  groupContext(groupOption: TOption): SelectGroupTemplateContext<TOption> {
    return { $implicit: groupOption };
  }

  headerContext(): SelectHeaderTemplateContext<TOption> {
    const opts = this.safeOptions();
    return { $implicit: opts, options: opts };
  }

  filterContext(): SelectFilterTemplateContext {
    return {
      options: {
        filter: (val?: string) => {
          let text = '';
          if (val !== undefined) {
            text = val;
          }
          this.filterQuery.set(text);
        },
        reset: () => {
          this.resetFilter();
        },
      },
    };
  }

  loaderContext(): SelectLoaderTemplateContext {
    return { options: this.virtualScrollOptions() };
  }

  writeValue(value: readonly TValue[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: readonly TValue[]) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
    if (isDisabled) {
      this.hide(false);
    }
  }

  private commitOption(option: TOption, event: Event): void {
    const extracted = this.extractOptionValue(option) as TValue;
    const list = [...this.value()];
    const existingIdx = list.findIndex((item) => this.valuesEqual(item, extracted));
    if (existingIdx !== -1) {
      list.splice(existingIdx, 1);
    } else {
      if (this.limitReached()) {
        return;
      }
      list.push(extracted);
    }
    this.value.set(list);
    this.cvaChange(list);
    this.onChange.emit({ originalEvent: event, value: list });
  }

  private highlightSelectedOrFirst(fallbackEdge: 'first' | 'last'): void {
    const list = this.selectableEntries();
    if (list.length === 0) {
      this.highlightedIndex.set(-1);
      return;
    }
    const selectedIdx = list.findIndex((entry) => !entry.disabled && this.isEntrySelected(entry));
    if (selectedIdx !== -1) {
      this.highlightedIndex.set(selectedIdx);
      return;
    }
    if (fallbackEdge === 'last') {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const entry = list[i];
        if (entry !== undefined && !entry.disabled) {
          this.highlightedIndex.set(i);
          return;
        }
      }
    }
    for (let i = 0; i < list.length; i += 1) {
      const entry = list[i];
      if (entry !== undefined && !entry.disabled) {
        this.highlightedIndex.set(i);
        return;
      }
    }
    this.highlightedIndex.set(-1);
  }

  private moveHighlight(stepDir: 1 | -1, event: Event): void {
    const list = this.selectableEntries();
    if (list.length === 0) {
      return;
    }
    let idx = this.highlightedIndex() + stepDir;
    while (idx >= 0 && idx < list.length) {
      const candidate = list[idx];
      if (candidate !== undefined && !candidate.disabled) {
        this.highlightedIndex.set(idx);
        this.scrollHighlightedIntoView(candidate.domId);
        return;
      }
      idx += stepDir;
    }
  }

  private jumpHighlight(edge: 'first' | 'last', event: Event): void {
    const list = this.selectableEntries();
    if (list.length === 0) {
      return;
    }
    if (edge === 'first') {
      for (let i = 0; i < list.length; i += 1) {
        const candidate = list[i];
        if (candidate !== undefined && !candidate.disabled) {
          this.highlightedIndex.set(i);
          this.scrollHighlightedIntoView(candidate.domId);
          return;
        }
      }
      return;
    }
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const candidate = list[i];
      if (candidate !== undefined && !candidate.disabled) {
        this.highlightedIndex.set(i);
        this.scrollHighlightedIntoView(candidate.domId);
        return;
      }
    }
  }

  private handlePrintableCharacter(char: string, event: Event): void {
    this.typeaheadBuffer += char.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadBuffer = '';
      this.typeaheadTimer = undefined;
    }, 500);

    const list = this.selectableEntries();
    const matchIdx = list.findIndex(
      (entry) => !entry.disabled && entry.label.toLowerCase().startsWith(this.typeaheadBuffer),
    );
    if (matchIdx === -1) {
      return;
    }
    this.highlightedIndex.set(matchIdx);
    const matched = list[matchIdx];
    if (matched === undefined) {
      return;
    }
    if (this.open()) {
      this.scrollHighlightedIntoView(matched.domId);
    }
  }

  private scrollHighlightedIntoView(domId: string): void {
    if (!isPlatformBrowser(this.platformId) || this.portalRootEl === undefined) {
      return;
    }
    if (this.virtualScroll()) {
      // The option may not be rendered: scroll by position and the window draws it.
      const viewport = this.portalRootEl.querySelector<HTMLElement>('[role="listbox"]');
      const index = this.renderedEntries().findIndex((entry) => entry.domId === domId);
      if (viewport !== null && index !== -1) {
        const paddingTop = parseFloat(getComputedStyle(viewport).paddingTop) || 0;
        this.virtualViewportHeight.set(viewport.clientHeight);
        this.virtualScrollTop.set(scrollVirtualIndexIntoView(viewport, index, this.virtualItemSize(), paddingTop));
      }
      return;
    }
    const el = this.portalRootEl.querySelector<HTMLElement>(`#${domId}`);
    if (el !== null) {
      el.scrollIntoView({ block: 'nearest' });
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
    this.virtualScrollTop.set(0);

    if (this.filter() && this.autofocusFilter()) {
      queueMicrotask(() => {
        if (!this.open()) {
          return;
        }
        const flt = this.filterInput();
        if (flt !== undefined) {
          flt.nativeElement.focus();
        }
      });
    }
  }

  private unmountPortal(): void {
    this.overlay.detach();
  }

  /** With appendTo self the panel hangs below the field, as wide as it. */
  private placeInside(panel: HTMLElement, container: HTMLElement): boolean {
    const root = this.rootElement();
    if (root === undefined || container !== root.nativeElement) {
      return false;
    }
    panel.style.top = '100%';
    panel.style.left = '0px';
    panel.style.marginTop = '4px';
    panel.style.width = '100%';
    cyrFlipInside(panel, root.nativeElement, root.nativeElement);
    return true;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.resolvedAppendTo();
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
    if (
      target !== null &&
      target !== undefined &&
      typeof target === 'object' &&
      'nativeElement' in target
    ) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private resolvedAppendTo(): CyrAppendToTarget {
    const overlay = this.overlayOptions();
    if (overlay !== undefined && overlay.appendTo !== undefined) {
      return overlay.appendTo;
    }
    return this.appendTo();
  }

  private resolvedMotion(): MotionOptions | undefined {
    const direct = this.motionOptions();
    if (direct !== undefined) {
      return direct;
    }
    const overlay = this.overlayOptions();
    if (overlay !== undefined) {
      return overlay.motionOptions;
    }
    return undefined;
  }

  private usesBodyAppend(): boolean {
    return this.resolveAppendContainer() === this.document.body;
  }

  private matchesOptionFilter(option: TOption, rawQuery: string): boolean {
    const locale = this.filterLocale();
    const normalizedQuery = this.normalizeForLocale(rawQuery, locale);
    const fields = this.resolveFilterFieldNames();

    if (fields.length === 0 || typeof option !== 'object' || option === null) {
      const text = this.normalizeForLocale(this.extractOptionLabel(option), locale);
      return this.applyMatchMode(text, normalizedQuery);
    }

    for (const fieldName of fields) {
      const rawField = this.readObjectField(option, fieldName);
      if (rawField !== undefined && rawField !== null) {
        const candidate = this.normalizeForLocale(String(rawField), locale);
        if (this.applyMatchMode(candidate, normalizedQuery)) {
          return true;
        }
      }
    }
    return false;
  }

  private resolveFilterFieldNames(): readonly string[] {
    const explicitArray = this.filterFields();
    if (explicitArray !== undefined && explicitArray.length > 0) {
      return explicitArray;
    }
    const by = this.filterBy();
    if (by !== undefined && by.trim().length > 0) {
      return by.split(',').map((s) => s.trim());
    }
    const optLbl = this.optionLabel();
    if (optLbl !== undefined && optLbl.length > 0) {
      return [optLbl];
    }
    return ['label'];
  }

  private normalizeForLocale(inputText: string, locale: string | undefined): string {
    if (locale !== undefined && locale.length > 0) {
      return inputText.toLocaleLowerCase(locale);
    }
    return inputText.toLowerCase();
  }

  private applyMatchMode(candidate: string, query: string): boolean {
    const mode = this.filterMatchMode();
    if (mode === 'startsWith') {
      return candidate.startsWith(query);
    }
    if (mode === 'endsWith') {
      return candidate.endsWith(query);
    }
    if (mode === 'equals' || mode === 'is') {
      return candidate === query;
    }
    if (mode === 'notEquals' || mode === 'isNot') {
      return candidate !== query;
    }
    if (mode === 'notContains') {
      return !candidate.includes(query);
    }
    return candidate.includes(query);
  }

  private extractOptionLabel(option: TOption): string {
    if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
      return String(option);
    }
    const prop = this.optionLabel();
    if (prop !== undefined && prop.length > 0) {
      const val = this.readObjectField(option, prop);
      if (val !== undefined && val !== null) {
        return String(val);
      }
    }
    const defaultLbl = this.readObjectField(option, 'label');
    if (defaultLbl !== undefined && defaultLbl !== null) {
      return String(defaultLbl);
    }
    return String(option);
  }

  private extractOptionValue(option: TOption): unknown {
    if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
      return option;
    }
    const prop = this.optionValue();
    if (prop !== undefined && prop.length > 0) {
      return this.readObjectField(option, prop);
    }
    if (this.hasObjectKey(option, 'value') && this.optionLabel() === undefined) {
      return this.readObjectField(option, 'value');
    }
    return option;
  }

  private evaluateOptionDisabled(option: TOption): boolean {
    const spec = this.optionDisabled();
    if (typeof spec === 'function') {
      return spec(option);
    }
    if (typeof spec === 'string' && spec.length > 0) {
      return this.readObjectField(option, spec) === true;
    }
    return this.readObjectField(option, 'disabled') === true;
  }

  private valuesEqual(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) {
      return true;
    }
    const key = this.dataKey();
    if (key !== undefined && key.length > 0) {
      const lk = this.readObjectField(left, key);
      const rk = this.readObjectField(right, key);
      if (lk !== undefined && rk !== undefined) {
        return Object.is(lk, rk);
      }
    }
    return false;
  }

  private hasObjectKey(target: unknown, key: string): boolean {
    if (target === null || target === undefined || typeof target !== 'object') {
      return false;
    }
    return key in target;
  }

  private readObjectField(target: unknown, path: string): unknown {
    if (target === null || target === undefined || typeof target !== 'object') {
      return undefined;
    }
    const segments = path.split('.');
    let current: unknown = target;
    for (const seg of segments) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return undefined;
      }
      current = (current as Record<string, unknown>)[seg];
    }
    return current;
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }

  countryCodeOf(option: unknown): string | null {
    return readOptionCountryCode(option, this.countryCodeField());
  }
}
