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
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds, cyrAttributeValue } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import {
  cyrFieldClass,
  cyrFieldDisabledStateClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
  cyrPanelClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer } from '../overlay/overlay';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { CyrFieldIconComponent } from '../icon/field-icon.component';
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
  type InputSize,
  type InputVariant,
  type LabelType,
  type MotionOptions,
  type OverlayOptions,
  type ScrollerOptions,
  type CyrAppendToTarget,
  type CyrOption,
  type FieldIconPosition,
} from '../utils/models';
import {
  type AutoCompleteAddEvent,
  type AutoCompleteCompleteEvent,
  type AutoCompleteDropdownClickEvent,
  type AutoCompleteDropdownMode,
  type AutoCompleteGroupTemplateContext,
  type AutoCompleteItemTemplateContext,
  type AutoCompleteLazyLoadEvent,
  type AutoCompleteLoaderTemplateContext,
  type AutoCompleteOptionAccessor,
  type AutoCompleteRemoveIconTemplateContext,
  type AutoCompleteSelectEvent,
  type AutoCompleteSelectedItemTemplateContext,
  type AutoCompleteUnselectEvent,
} from './autocomplete.models';

interface NormalizedAutoEntry<TOption> {
  kind: 'group' | 'option';
  option: TOption;
  label: string;
  value: unknown;
  disabled: boolean;
  optionIndex: number;
  domId: string;
}

let autoCompleteSequence = 0;

@Component({
  selector: 'cyr-autocomplete',
  exportAs: 'cyrAutocomplete',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrFieldIconComponent],
  host: {
    class: 'cyr-chrome',
    '[class.block]': '!resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
    '[attr.id]': 'id()',
  },
  template: `
    <div #rootEl [class]="shellClass()">
      @if (label().length > 0) {
        <label [id]="labelId" [class]="computedLabelClass()" [attr.for]="resolvedId()">
          {{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}
        </label>
      }

      <div #triggerWrap [class]="wrapperClasses()" (click)="focus()">
        @if (hasIconLeft()) {
          <cyr-field-icon class="pl-ui-3" [icon]="icon()" [template]="iconTemplate()" />
        }
        @if (multiple()) {
          <!-- A plain list: the chosen chips, then the input as its last item. -->
          <ul
            [attr.aria-label]="ariaLabel()"
            [class]="multipleListClasses()"
            (click)="focus()"
          >
            @for (chipVal of selectedMultipleItems(); track $index) {
              <li
                #chipEl
                tabindex="-1"
                class="inline-flex items-center gap-ui-1 rounded-md bg-secondary px-ui-2 py-0.5 text-ui-xs text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                (keydown)="onChipKeydown($event, $index)"
              >
                @if (selectedItemTemplate(); as selTpl) {
                  <ng-container *ngTemplateOutlet="selTpl; context: selectedItemContext(chipVal)" />
                } @else {
                  <span>{{ chipDisplayLabel(chipVal) }}</span>
                }

                @if (!isDisabled() && !readonly()) {
                  @if (removeIconTemplate(); as rmTpl) {
                    <ng-container *ngTemplateOutlet="rmTpl; context: removeIconContext($index)" />
                  } @else {
                    <button
                      type="button"
                      tabindex="-1"
                      class="inline-flex size-3.5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                      [attr.aria-label]="cyrFormat(texts().common.removeItem, chipDisplayLabel(chipVal))"
                      (click)="removeChip($event, $index)"
                    >
                      <cyr-builtin-icon [icon]="removeIcon()" fallback="times" sizeClass="size-3.5" />
                    </button>
                  }
                }
              </li>
            }

            <li class="min-w-20 flex-1 list-none">
              <input
                #inputEl
                [id]="resolvedId()"
                [attr.name]="resolvedName()"
                [attr.type]="type()"
                role="combobox"
                [attr.aria-autocomplete]="ariaAutocompleteAttr()"
                aria-haspopup="listbox"
                [attr.aria-expanded]="open()"
                [attr.aria-controls]="ariaControlsAttr()"
                [attr.aria-activedescendant]="activeDescendantAttr()"
                [attr.aria-label]="ariaLabel()"
                [attr.aria-labelledby]="resolvedAriaLabelledBy()"
                [attr.aria-describedby]="resolvedAriaDescribedBy()"
                [attr.aria-invalid]="ariaInvalidAttr()"
                [attr.autocomplete]="autocomplete()"
                [attr.tabindex]="tabindexAttr()"
                [attr.size]="inputSizeAttr()"
                [attr.minlength]="minlengthAttr()"
                [attr.maxlength]="maxlengthAttr()"
                [attr.pattern]="patternAttr()"
                [attr.autofocus]="autofocusAttr()"
                [placeholder]="multipleInputPlaceholder()"
                [disabled]="isDisabled()"
                [readOnly]="readonly()"
                [required]="isRequired()"
                [value]="query()"
                class="w-full bg-transparent text-ui text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                (input)="onQuery($event)"
                (keydown)="onInputKeyDown($event)"
                (keyup)="onInputKeyUp($event)"
                (focus)="handleFocus($event)"
                (blur)="handleBlur($event)"
              />
            </li>
          </ul>
        } @else {
          <input
            #inputEl
            [id]="resolvedId()"
            [attr.name]="resolvedName()"
            [attr.type]="type()"
            role="combobox"
            [attr.aria-autocomplete]="ariaAutocompleteAttr()"
            aria-haspopup="listbox"
            [attr.aria-expanded]="open()"
            [attr.aria-controls]="ariaControlsAttr()"
            [attr.aria-activedescendant]="activeDescendantAttr()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-labelledby]="resolvedAriaLabelledBy()"
            [attr.aria-describedby]="resolvedAriaDescribedBy()"
            [attr.aria-invalid]="ariaInvalidAttr()"
            [attr.autocomplete]="autocomplete()"
            [attr.tabindex]="tabindexAttr()"
            [attr.size]="inputSizeAttr()"
            [attr.minlength]="minlengthAttr()"
            [attr.maxlength]="maxlengthAttr()"
            [attr.pattern]="patternAttr()"
            [attr.autofocus]="autofocusAttr()"
            [placeholder]="visiblePlaceholder()"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [required]="isRequired()"
            [value]="query()"
            [class]="singleInputClasses()"
            (input)="onQuery($event)"
            (keydown)="onInputKeyDown($event)"
            (keyup)="onInputKeyUp($event)"
            (focus)="handleFocus($event)"
            (blur)="handleBlur($event)"
          />
        }

        @if (loading() || shouldShowClear() || hasIconRight()) {
          <div class="flex shrink-0 items-center gap-ui-1 pr-ui-2">
            @if (hasIconRight()) {
              <cyr-field-icon class="size-5" [icon]="icon()" [template]="iconTemplate()" />
            }
            @if (loading()) {
              @if (loadingIconTemplate(); as loadTpl) {
                <ng-container *ngTemplateOutlet="loadTpl" />
              } @else {
                <cyr-builtin-icon class="text-muted-foreground" [icon]="loadingIcon()" fallback="spinner" spin />
              }
            }

            @if (shouldShowClear()) {
              <button
                type="button"
                tabindex="-1"
                [attr.aria-label]="texts().common.clear"
                class="inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                (click)="clear($event)"
              >
                @if (clearIconTemplate(); as clrTpl) {
                  <ng-container *ngTemplateOutlet="clrTpl" />
                } @else {
                  <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
                }
              </button>
            }
          </div>
        }

        @if (dropdown()) {
          <button
            type="button"
            tabindex="-1"
            [disabled]="isDisabled() || readonly()"
            [attr.aria-label]="resolvedDropdownAriaLabel()"
            class="inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch rounded-e-md border-s border-input px-ui-3 text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
            (mousedown)="onDropdownMouseDown($event)"
            (click)="handleDropdownClick($event)"
          >
            @if (dropdownIconTemplate(); as drpTpl) {
              <ng-container *ngTemplateOutlet="drpTpl" />
            } @else {
              <cyr-builtin-icon [icon]="dropdownIcon()" fallback="chevron-down" />
            }
          </button>
        }
      </div>

      <span class="sr-only" role="status" aria-live="polite">
        {{ liveStatusText() }}
      </span>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }

    <ng-template #panelPortal>
      @if (shouldRenderPanelContent()) {
        <div
          [attr.data-motion-disabled]="isMotionDisabled()"
          [class]="overlayPanelClasses()"
          [style.z-index]="computedZIndex()"
          [style.--ui-overlay-duration]="motionDuration()"
          [style.--ui-overlay-easing]="motionEasing()"
        >
          @if (headerTemplate(); as hdrTpl) {
            <div class="border-b border-border px-ui-2 py-ui-1.5">
              <ng-container *ngTemplateOutlet="hdrTpl" />
            </div>
          }

          <div
            [id]="listboxId"
            role="listbox"
            class="overflow-y-auto p-ui-1"
            [style.max-height]="scrollHeight()"
            (scroll)="onViewportScroll($event)"
          >
            @if (loading() && loaderTemplate() !== undefined) {
              @if (loaderTemplate(); as ldrTpl) {
                <ng-container *ngTemplateOutlet="ldrTpl; context: loaderContext()" />
              }
            } @else {
              @if (virtualRange(); as range) {
                <div aria-hidden="true" [style.height.px]="range.start * virtualItemSize()"></div>
              }
              @for (entry of visibleEntries(); track entry.domId) {
                @if (entry.kind === 'group') {
                  <div
                    role="presentation"
                    class="flex items-center px-ui-3 py-ui-1.5 text-ui-xs font-semibold text-muted-foreground"
                    [style.height.px]="virtualRange() ? virtualItemSize() : null"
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
                    [attr.aria-selected]="isOptionHighlighted(entry)"
                    [attr.aria-disabled]="entry.disabled"
                    [class]="optionClasses(entry)"
                    [class.flex]="virtualRange() !== null"
                    [class.items-center]="virtualRange() !== null"
                    [style.height.px]="virtualRange() ? virtualItemSize() : null"
                    (mouseenter)="onOptionMouseEnter(entry)"
                    (mousedown)="chooseEntry($event, entry)"
                  >
                    @if (itemTemplate(); as itmTpl) {
                      <ng-container *ngTemplateOutlet="itmTpl; context: itemContext(entry)" />
                    } @else {
                      {{ entry.label }}
                    }
                  </div>
                }
              } @empty {
                @if (showEmptyMessage()) {
                  <div class="px-ui-3 py-ui-2 text-ui text-muted-foreground">
                    @if (emptyTemplate(); as empTpl) {
                      <ng-container *ngTemplateOutlet="empTpl" />
                    } @else {
                      {{ resolvedEmptyMessage() }}
                    }
                  </div>
                }
              }
              @if (virtualRange(); as range) {
                <div aria-hidden="true" [style.height.px]="(renderedEntries().length - range.end) * virtualItemSize()"></div>
              }
            }
          </div>

          @if (footerTemplate(); as ftrTpl) {
            <div class="border-t border-border px-ui-2 py-ui-1.5">
              <ng-container *ngTemplateOutlet="ftrTpl" />
            </div>
          }
        </div>
      }
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrAutocompleteComponent),
      multi: true,
    },
  ],
})
export class CyrAutocompleteComponent<TValue = string, TOption = CyrOption>
  implements ControlValueAccessor, AfterViewInit
{
  readonly value = model<TValue>('' as unknown as TValue);
  readonly options = input<readonly TOption[] | undefined>(undefined);
  readonly suggestions = input<readonly TOption[] | undefined>(undefined);
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.icon() ?? '').length > 0);
  readonly hasIconLeft = computed(() => this.hasIcon() && this.iconPos() === 'left');
  readonly hasIconRight = computed(() => this.hasIcon() && this.iconPos() === 'right');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly minQueryLength = input(1, { transform: numberAttribute });
  readonly delay = input(0, { transform: numberAttribute });
  readonly inputId = input<string | undefined>(undefined);
  readonly id = input<string | undefined>(undefined);
  readonly placeholder = input<string | undefined>(undefined);
  /** Text that replaces the placeholder while `loading` is active. */
  readonly loadingText = input<string | undefined>(undefined);
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly scrollHeight = input('15rem');
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number | undefined>(undefined);
  readonly virtualScrollOptions = input<ScrollerOptions | undefined>(undefined);
  readonly autoHighlight = input(false, { transform: booleanAttribute });
  readonly forceSelection = input(false, { transform: booleanAttribute });
  readonly type = input('text');
  readonly autoZIndex = input(true, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly dropdownAriaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly dropdownIcon = input<string | undefined>(undefined);
  readonly loadingIcon = input<string | undefined>(undefined);
  readonly clearIcon = input<string | undefined>(undefined);
  readonly removeIcon = input<string | undefined>(undefined);
  readonly unique = input(true, { transform: booleanAttribute });
  readonly group = input(false, { transform: booleanAttribute });
  readonly completeOnFocus = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly dropdown = input(false, { transform: booleanAttribute });
  readonly showEmptyMessage = input(true, { transform: booleanAttribute });
  readonly dropdownMode = input<AutoCompleteDropdownMode>('blank');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly addOnTab = input(false, { transform: booleanAttribute });
  readonly addOnBlur = input(false, { transform: booleanAttribute });
  readonly separator = input<string | RegExp | undefined>(undefined);
  readonly typeahead = input(true, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly dataKey = input<string | undefined>(undefined);
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly autocomplete = input('off');
  readonly optionGroupChildren = input('items');
  readonly optionGroupLabel = input('label');
  readonly overlayOptions = input<OverlayOptions | undefined>(undefined);
  readonly optionLabel = input<AutoCompleteOptionAccessor<TOption, string> | undefined>(undefined);
  readonly optionValue = input<AutoCompleteOptionAccessor<TOption, unknown> | undefined>(undefined);
  readonly optionDisabled = input<AutoCompleteOptionAccessor<TOption, boolean> | undefined>(
    undefined,
  );
  readonly searchMessage = input<string | undefined>(undefined);
  readonly emptySelectionMessage = input<string | undefined>(undefined);
  readonly selectionMessage = input<string | undefined>(undefined);
  readonly autoOptionFocus = input(false, { transform: booleanAttribute });
  readonly selectOnFocus = input(false, { transform: booleanAttribute });
  readonly searchLocale = input<string | string[] | undefined>(undefined);
  readonly focusOnHover = input(true, { transform: booleanAttribute });
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly inputSize = input<number | null | undefined>(undefined);
  /** Native `pattern` attribute. Signal Forms passes its patterns as `RegExp[]`, which it validates itself. */
  readonly pattern = input<string | readonly RegExp[] | null | undefined>(undefined);
  readonly min = input<number | string | null | undefined, unknown>(undefined, { transform: cyrAttributeValue });
  readonly max = input<number | string | null | undefined, unknown>(undefined, { transform: cyrAttributeValue });
  readonly step = input<number | null | undefined>(undefined);
  readonly minlength = input<number | null | undefined>(undefined);
  readonly maxlength = input<number | null | undefined>(undefined);
  readonly loading = input(false, { transform: booleanAttribute });

  readonly completeMethod = output<AutoCompleteCompleteEvent>();
  readonly onSelect = output<AutoCompleteSelectEvent<TOption>>();
  readonly onUnselect = output<AutoCompleteUnselectEvent<unknown>>();
  readonly onAdd = output<AutoCompleteAddEvent>();
  readonly onFocus = output<Event>();
  readonly onBlur = output<Event>();
  readonly onDropdownClick = output<AutoCompleteDropdownClickEvent>();
  readonly onClear = output<void>();
  readonly onInputKeydown = output<KeyboardEvent>();
  readonly onKeyUp = output<KeyboardEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onLazyLoad = output<AutoCompleteLazyLoadEvent>();

  readonly itemTemplate =
    contentChild<TemplateRef<AutoCompleteItemTemplateContext<TOption>>>('item');
  readonly emptyTemplate = contentChild<TemplateRef<void>>('empty');
  readonly headerTemplate = contentChild<TemplateRef<void>>('header');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly selectedItemTemplate =
    contentChild<TemplateRef<AutoCompleteSelectedItemTemplateContext<unknown>>>('selecteditem');
  readonly groupTemplate =
    contentChild<TemplateRef<AutoCompleteGroupTemplateContext<TOption>>>('group');
  readonly loaderTemplate = contentChild<TemplateRef<AutoCompleteLoaderTemplateContext>>('loader');
  readonly removeIconTemplate =
    contentChild<TemplateRef<AutoCompleteRemoveIconTemplateContext>>('removeicon');
  readonly loadingIconTemplate = contentChild<TemplateRef<void>>('loadingicon');
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  readonly dropdownIconTemplate = contentChild<TemplateRef<void>>('dropdownicon');

  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('rootEl');
  private readonly triggerWrapElement = viewChild<ElementRef<HTMLElement>>('triggerWrap');
  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly chipElements = viewChildren<ElementRef<HTMLLIElement>>('chipEl');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');

  private readonly viewContainer = inject(ViewContainerRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;
  protected readonly cyrFormat = cyrFormat;

  private readonly instanceId = ++autoCompleteSequence;
  readonly listboxId = `cyr-autocomplete-listbox-${this.instanceId}`;
  readonly labelId = `cyr-autocomplete-label-${this.instanceId}`;
  readonly helpTextId = `cyr-autocomplete-help-${this.instanceId}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  private readonly generatedId = `cyr-autocomplete-input-${this.instanceId}`;

  /** Text being typed and the value it was typed over; `null` while the text is the one of the value. */
  private readonly typed = signal<{ text: string; value: unknown } | null>(null, { equal: () => false });
  /**
   * Text of the current value: the label of its option. The label is kept while the option is not in
   * the list, as each remote search brings other ones.
   */
  private readonly valueText = linkedSignal<
    { value: TValue; option: TOption | undefined },
    { value: TValue; text: string; found: boolean }
  >({
    source: () => ({ value: this.value(), option: this.findMatchingOptionByValue(this.value()) }),
    computation: ({ value, option }, previous) => {
      if (option !== undefined) {
        return { value, text: this.extractOptionLabel(option), found: true };
      }
      if (previous !== undefined && previous.value.found && this.valuesEqual(previous.value.value, value)) {
        return previous.value;
      }
      const empty = value === null || value === undefined;
      return { value, text: empty ? '' : this.extractOptionLabel(value as unknown as TOption), found: false };
    },
  });
  /** Text of the field: what is being typed, or the text of the value. */
  readonly query = linkedSignal<string>(() => {
    const typed = this.typed();
    if (this.multiple()) {
      return typed?.text ?? '';
    }
    return typed !== null && Object.is(typed.value, this.value()) ? typed.text : this.valueText().text;
  });
  /** Text the options are filtered by: the one of the field, or the one of the last search. */
  private readonly searchText = linkedSignal<string>(() => this.query());
  readonly open = signal(false);
  /** The highlight follows its option when the list changes, and goes away with it. */
  readonly highlightedIndex = linkedSignal<readonly NormalizedAutoEntry<TOption>[], number>({
    source: () => this.selectableEntries(),
    computation: (list, previous) => {
      const before = previous?.source[previous.value];
      return before === undefined ? -1 : list.findIndex((entry) => this.valuesEqual(entry.value, before.value));
    },
  });
  /** A typed text waits for `delay` before it is searched. */
  private readonly waiting = signal(false);
  /** The `suggestions` there were when the text was typed: while they are the same, it has no answer yet. */
  private readonly outdated = signal<readonly TOption[] | undefined>(undefined);
  /** The list is the one of the search before, or it is not shown: the keyboard does not choose from it. */
  private readonly searching = computed(() => this.loading() || (this.waiting() && this.suggestions() !== undefined));
  private readonly unanswered = computed(() => this.suggestions() !== undefined && this.suggestions() === this.outdated());
  /** The arrows were used while searching: Enter is meant for the list, not for the form. */
  private arrowed = false;
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly layerIndex = signal(0);

  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.triggerWrapElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ matchWidth: 'min' }),
    place: (panel, _anchor, container) => this.placeInside(panel, container),
    inside: () => [this.rootElement()?.nativeElement],
    outside: () => this.closeOverlay(),
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private queryTimer: ReturnType<typeof setTimeout> | undefined;

  private cvaChange: (value: TValue) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  readonly fieldClass = cyrFieldClass;
  readonly panelClass = cyrPanelClass;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));

  readonly resolvedFluid = computed(() => {
    const fl = this.fluid();
    if (fl !== undefined) {
      return fl;
    }
    return false;
  });

  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });

  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });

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

  readonly resolvedDropdownAriaLabel = computed(() => {
    const custom = this.dropdownAriaLabel();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().options.showSuggestions;
  });

  readonly resolvedEmptyMessage = computed(() => {
    const custom = this.emptyMessage();
    if (custom !== undefined) {
      return custom;
    }
    return this.texts().options.noMatches;
  });

  readonly ariaAutocompleteAttr = computed<string | null>(() => {
    if (this.typeahead()) {
      return 'list';
    }
    return 'none';
  });

  readonly ariaControlsAttr = computed<string | null>(() => {
    if (this.open()) {
      return this.listboxId;
    }
    return null;
  });

  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    return joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
    );
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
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

  readonly inputSizeAttr = computed<number | null>(() => {
    const sz = this.inputSize();
    if (sz !== undefined && sz !== null) {
      return sz;
    }
    return null;
  });

  readonly minlengthAttr = computed<number | null>(() => {
    const len = this.minlength();
    if (len !== undefined && len !== null) {
      return len;
    }
    return null;
  });

  readonly maxlengthAttr = computed<number | null>(() => {
    const len = this.maxlength();
    if (len !== undefined && len !== null) {
      return len;
    }
    return null;
  });

  readonly patternAttr = computed<string | null>(() => {
    const pat = this.pattern();
    if (typeof pat === 'string' && pat.length > 0) {
      return pat;
    }
    return null;
  });

  readonly autofocusAttr = computed<string | null>(() => {
    if (this.autofocus()) {
      return '';
    }
    return null;
  });

  readonly selectedMultipleItems = computed<readonly unknown[]>(() => {
    if (!this.multiple()) {
      return [];
    }
    const cur = this.value();
    if (Array.isArray(cur)) {
      return cur;
    }
    return [];
  });

  readonly hasLabelValue = computed(() => {
    if (this.multiple()) {
      return this.selectedMultipleItems().length > 0 || this.query().length > 0;
    }
    return this.query().length > 0;
  });

  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused() || this.open() || this.loading(), this.hasLabelValue()),
  );

  readonly resolvedLoadingText = computed(() => this.loadingText() ?? this.texts().options.loading);

  readonly visiblePlaceholder = computed(() => {
    if (this.loading()) {
      return this.resolvedLoadingText();
    }
    return resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder() ?? this.texts().common.search);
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
    resolveFieldLabelClass({
      labelType: this.labelType(),
      floated: this.floated(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
      hasIconLeft: this.hasIconLeft(),
    }),
  );

  readonly multipleInputPlaceholder = computed(() => {
    if (this.selectedMultipleItems().length > 0) {
      return '';
    }
    return this.visiblePlaceholder();
  });

  readonly filtered = computed<readonly TOption[]>(() => {
    const externalSuggestions = this.suggestions();
    if (externalSuggestions !== undefined) {
      return externalSuggestions;
    }
    const localOptions = this.options();
    if (localOptions === undefined) {
      return [];
    }
    const q = this.normalizeSearchString(this.searchText().trim());
    if (q.length === 0) {
      return localOptions;
    }
    if (this.group()) {
      // With groups, each group's options are filtered and empty groups are removed.
      const childrenKey = this.optionGroupChildren();
      const groups: TOption[] = [];
      for (const grp of localOptions) {
        const children = this.readObjectField(grp, childrenKey);
        if (!Array.isArray(children)) {
          continue;
        }
        const matches = (children as TOption[]).filter((child) =>
          this.normalizeSearchString(this.extractOptionLabel(child)).includes(q),
        );
        if (matches.length > 0) {
          groups.push({ ...(grp as object), [childrenKey]: matches } as TOption);
        }
      }
      return groups;
    }
    return localOptions.filter((opt) =>
      this.normalizeSearchString(this.extractOptionLabel(opt)).includes(q),
    );
  });

  readonly renderedEntries = computed<readonly NormalizedAutoEntry<TOption>[]>(() => {
    const source = this.filtered();
    const out: NormalizedAutoEntry<TOption>[] = [];
    let optIdx = 0;

    if (this.group()) {
      const grpLabelKey = this.optionGroupLabel();
      const grpChildrenKey = this.optionGroupChildren();
      let grpCounter = 0;
      for (const grp of source) {
        const children = this.readObjectField(grp, grpChildrenKey);
        if (!Array.isArray(children) || children.length === 0) {
          continue;
        }
        const grpLabelRaw = this.readObjectField(grp, grpLabelKey);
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
        for (const rawChild of children) {
          const child = rawChild as TOption;
          const idx = optIdx++;
          out.push({
            kind: 'option',
            option: child,
            label: this.extractOptionLabel(child),
            value: this.extractOptionValue(child),
            disabled: this.evaluateOptionDisabled(child),
            optionIndex: idx,
            domId: `${this.listboxId}-opt-${idx}`,
          });
        }
      }
      return out;
    }

    for (const opt of source) {
      const idx = optIdx++;
      out.push({
        kind: 'option',
        option: opt,
        label: this.extractOptionLabel(opt),
        value: this.extractOptionValue(opt),
        disabled: this.evaluateOptionDisabled(opt),
        optionIndex: idx,
        domId: `${this.listboxId}-opt-${idx}`,
      });
    }
    return out;
  });

  readonly selectableEntries = computed<readonly NormalizedAutoEntry<TOption>[]>(() =>
    this.renderedEntries().filter((entry) => entry.kind === 'option'),
  );

  readonly shouldRenderPanelContent = computed(() => {
    if (!this.typeahead()) {
      return false;
    }
    // While searching, the panel waits for the results (unless there is a #loader template to show).
    if (this.loading()) {
      return this.loaderTemplate() !== undefined;
    }
    if (this.selectableEntries().length > 0) {
      return true;
    }
    return this.showEmptyMessage() || this.loading();
  });

  readonly activeDescendantAttr = computed<string | null>(() => {
    if (!this.open() || this.searching()) {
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

  readonly shouldShowClear = computed(() => {
    if (!this.showClear() || this.isDisabled() || this.readonly()) {
      return false;
    }
    if (this.multiple()) {
      return this.selectedMultipleItems().length > 0 || this.query().length > 0;
    }
    return this.query().length > 0;
  });

  readonly liveStatusText = computed(() => {
    if (this.open() && this.loading()) {
      return this.resolvedLoadingText();
    }
    if (this.open()) {
      return (this.searchMessage() ?? this.texts().options.resultsAvailable).replace('{0}', String(this.selectableEntries().length));
    }
    if (this.multiple()) {
      const count = this.selectedMultipleItems().length;
      if (count === 0) {
        return this.emptySelectionMessage() ?? this.texts().options.noneSelected;
      }
      return (this.selectionMessage() ?? this.texts().options.selectedCount).replace('{0}', String(count));
    }
    if (this.query().length === 0) {
      return this.emptySelectionMessage() ?? this.texts().options.noneSelected;
    }
    return (this.selectionMessage() ?? this.texts().options.selectedCount).replace('{0}', '1');
  });

  readonly wrapperClasses = computed(() => {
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
    }
    let heightClass = resolveFieldLabelControlHeight(sizeKey);
    if (this.multiple()) {
      heightClass = 'min-h-ui-control-md';
    }
    const triggerExtras = resolveFieldLabelTriggerExtras(labelType, sizeKey);
    return cn(
      'flex w-full cursor-text items-center rounded-md text-foreground transition-colors',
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

  /** Chip list + input of multiple mode: same horizontal padding as the single input. */
  readonly multipleListClasses = computed(() => {
    const sizeKey = this.labelSize();
    let padClass = 'px-ui-3';
    if (this.labelType() !== 'inset' && sizeKey === 'sm') {
      padClass = 'px-ui-2';
    } else if (this.labelType() !== 'inset' && sizeKey === 'lg') {
      padClass = 'px-ui-4';
    }
    let leftPad = '';
    if (this.hasIconLeft()) {
      leftPad = 'pl-ui-2';
    }
    let rightPad = '';
    if (this.loading() || this.shouldShowClear() || this.hasIconRight()) {
      rightPad = 'pr-ui-1';
    }
    return cn('flex min-w-0 flex-1 flex-wrap items-center gap-ui-1.5 py-ui-1', padClass, leftPad, rightPad);
  });
  readonly singleInputClasses = computed(() => {
    const sizeKey = this.labelSize();
    const labelType = this.labelType();
    let padClass = 'px-ui-3 text-ui';
    if (labelType === 'inset') {
      padClass = 'px-ui-3 text-ui';
    } else if (sizeKey === 'sm') {
      padClass = 'px-ui-2 text-ui-xs';
    } else if (sizeKey === 'lg') {
      padClass = 'px-ui-4 text-ui';
    }
    let inPad = '';
    if (labelType === 'in') {
      inPad = 'pt-6';
    }
    let leftPad = '';
    if (this.hasIconLeft()) {
      leftPad = 'pl-ui-2';
    }
    let rightPad = '';
    if (this.loading() || this.shouldShowClear() || this.hasIconRight()) {
      rightPad = 'pr-ui-1';
    }
    return cn(
      'h-full min-w-0 flex-1 cursor-text bg-transparent text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
      padClass,
      inPad,
      leftPad,
      rightPad,
    );
  });

  readonly computedZIndex = computed<number | null>(() => {
    const overlay = this.overlayOptions();
    let autoZ = this.autoZIndex();
    let baseZ = this.baseZIndex();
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
      'cyr-chrome cyr-autocomplete-panel cyr-overlay-panel overflow-hidden rounded-md border border-border bg-popover p-0 text-popover-foreground shadow-md outline-none',
      posClass,
      enterClass,
      overlayCustom,
    );
  });

  constructor() {
    // With virtual scroll, a new list (another search) starts again from the top.
    effect(() => {
      this.renderedEntries();
      this.virtualScrollTop.set(0);
      const listbox = this.portalRootEl?.querySelector<HTMLElement>(`#${this.listboxId}`);
      if (listbox) {
        listbox.scrollTop = 0;
      }
    });
    effect(() => {
      this.selectableEntries();
      this.searching();
      this.unanswered();
      if (this.open() && this.highlightsFirst()) {
        untracked(() => this.resetHighlight());
      }
    });

    effect(() => {
      if (this.open() && this.shouldRenderPanelContent()) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });

    this.destroyRef.onDestroy(() => {
      this.clearQueryTimer();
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

  focus(): void {
    const ref = this.inputElement();
    if (ref === undefined) {
      return;
    }
    ref.nativeElement.focus();
  }

  onQuery(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-autocomplete esperaba un HTMLInputElement.');
    }
    const rawText = target.value;

    if (this.multiple() && !this.typeahead() && this.separator() !== undefined) {
      if (this.processSeparatorInput(rawText, event)) {
        target.value = this.query();
        return;
      }
    }

    const isValue = !this.multiple() && !this.forceSelection();
    this.typed.set({ text: rawText, value: isValue ? rawText : this.value() });

    if (isValue) {
      const asVal = rawText as unknown as TValue;
      this.value.set(asVal);
      this.cvaChange(asVal);
    }

    this.clearQueryTimer();
    this.outdated.set(this.suggestions());
    this.arrowed = false;
    if (!this.typeahead()) {
      return;
    }

    if (rawText.length < this.minQueryLength()) {
      this.closeOverlay();
      return;
    }

    const waitMs = this.delay();
    if (waitMs <= 0) {
      this.triggerSearch(rawText, event);
    } else {
      this.waiting.set(true);
      this.queryTimer = setTimeout(() => {
        this.queryTimer = undefined;
        // The suggestions can be the late answer of a search before.
        this.outdated.set(this.suggestions());
        this.triggerSearch(rawText, event);
      }, waitMs);
    }
    if (this.open()) {
      // The list changes with the text: what was highlighted is another option now.
      this.resetHighlight();
    }
  }

  onInputKeyDown(event: KeyboardEvent): void {
    this.onInputKeydown.emit(event);
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }

    if (this.multiple()) {
      if (event.key === 'Backspace' && this.query().length === 0) {
        const count = this.selectedMultipleItems().length;
        if (count > 0) {
          event.preventDefault();
          this.removeChip(event, count - 1);
          return;
        }
      }
      if (event.key === 'ArrowLeft' && this.query().length === 0) {
        const chips = this.chipElements();
        const lastChip = chips[chips.length - 1];
        if (lastChip !== undefined) {
          event.preventDefault();
          lastChip.nativeElement.focus();
          return;
        }
      }
      if (event.key === 'Tab' && this.addOnTab() && !this.typeahead() && this.query().trim().length > 0) {
        event.preventDefault();
        this.addFreeTextChip(this.query().trim(), event);
        return;
      }
      if (event.key === 'Enter' && !this.typeahead() && this.query().trim().length > 0) {
        event.preventDefault();
        this.addFreeTextChip(this.query().trim(), event);
        return;
      }
    }

    if (event.key === 'Enter' && (this.highlightedIndex() < 0 || this.searching())) {
      if (this.awaitsList()) {
        // It would choose an option that is not there yet: nothing is chosen, and the form is not sent.
        event.preventDefault();
        return;
      }
      this.confirmOptionName(event);
      return;
    }

    if (!this.open()) {
      if (event.key === 'ArrowDown' && this.typeahead()) {
        event.preventDefault();
        this.triggerSearch(this.query(), event);
      }
      if (event.key === 'Escape') {
        this.clearQueryTimer();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.closeOverlay();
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

    if (event.key === 'Enter') {
      const idx = this.highlightedIndex();
      const list = this.selectableEntries();
      if (idx >= 0 && idx < list.length) {
        const entry = list[idx];
        if (entry !== undefined && !entry.disabled) {
          event.preventDefault();
          this.selectOptionEntry(entry, event);
        }
      }
      return;
    }

    if (event.key === 'Tab') {
      const idx = this.highlightedIndex();
      const list = this.selectableEntries();
      if (idx >= 0 && idx < list.length && !this.searching()) {
        const entry = list[idx];
        if (entry !== undefined && !entry.disabled) {
          this.selectOptionEntry(entry, event);
        }
      }
      this.closeOverlay();
    }
  }

  onInputKeyUp(event: KeyboardEvent): void {
    this.onKeyUp.emit(event);
  }

  onChipKeydown(event: KeyboardEvent, index: number): void {
    const chips = this.chipElements();
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (index > 0) {
        const prev = chips[index - 1];
        if (prev !== undefined) {
          prev.nativeElement.focus();
        }
      }
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (index < chips.length - 1) {
        const next = chips[index + 1];
        if (next !== undefined) {
          next.nativeElement.focus();
        }
      } else {
        this.focus();
      }
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      this.removeChip(event, index);
      this.focus();
    }
  }

  /** Keeps the focus in the field: losing it would close the panel, and the click would open it again. */
  onDropdownMouseDown(event: MouseEvent): void {
    event.preventDefault();
  }

  handleDropdownClick(event: MouseEvent): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    let emittedQuery = '';
    if (this.dropdownMode() === 'current') {
      emittedQuery = this.query();
    }
    this.onDropdownClick.emit({ originalEvent: event, query: emittedQuery });
    if (this.open()) {
      this.closeOverlay();
      return;
    }
    // Before the search: with completeOnFocus the focus searches by itself, with the text of the field.
    this.focus();
    this.triggerSearch(emittedQuery, event);
  }

  choose(event: MouseEvent, option: TOption): void {
    event.preventDefault();
    if (this.evaluateOptionDisabled(option)) {
      return;
    }
    const dummyEntry: NormalizedAutoEntry<TOption> = {
      kind: 'option',
      option,
      label: this.extractOptionLabel(option),
      value: this.extractOptionValue(option),
      disabled: false,
      optionIndex: 0,
      domId: '',
    };
    this.selectOptionEntry(dummyEntry, event);
  }

  chooseEntry(event: MouseEvent, entry: NormalizedAutoEntry<TOption>): void {
    event.preventDefault();
    if (entry.disabled) {
      return;
    }
    this.selectOptionEntry(entry, event);
  }

  removeChip(event: Event, index: number): void {
    event.stopPropagation();
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const items = [...this.selectedMultipleItems()];
    if (index < 0 || index >= items.length) {
      return;
    }
    const [removed] = items.splice(index, 1);
    const nextVal = items as unknown as TValue;
    this.value.set(nextVal);
    this.cvaChange(nextVal);
    this.onUnselect.emit({ originalEvent: event, value: removed });
  }

  clear(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    if (this.multiple()) {
      this.typed.set(null);
      const emptyVal = [] as unknown as TValue;
      this.value.set(emptyVal);
      this.cvaChange(emptyVal);
    } else {
      this.setValueAndText('', '');
    }
    this.onClear.emit();
    this.closeOverlay();
  }

  onOptionMouseEnter(entry: NormalizedAutoEntry<TOption>): void {
    if (!this.focusOnHover() || entry.disabled || this.searching()) {
      return;
    }
    const idx = this.selectableEntries().findIndex((e) => e.domId === entry.domId);
    if (idx !== -1) {
      this.highlightedIndex.set(idx);
    }
  }

  onViewportScroll(event: Event): void {
    if (!this.virtualScroll()) {
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    this.virtualScrollTop.set(target.scrollTop);
    this.virtualViewportHeight.set(target.clientHeight);
    if (!this.lazy()) {
      return;
    }
    const itemHeight = this.virtualItemSize();
    const first = Math.floor(target.scrollTop / itemHeight);
    const visibleCount = Math.ceil(target.clientHeight / itemHeight);
    this.onLazyLoad.emit({ first, last: first + visibleCount });
  }

  /** Fixed height of each row with virtual scroll. */
  readonly virtualItemSize = computed(() => {
    const direct = this.virtualScrollItemSize();
    if (direct !== undefined && direct > 0) {
      return direct;
    }
    const fromOptions = this.virtualScrollOptions()?.itemSize;
    if (fromOptions !== undefined && fromOptions > 0) {
      return fromOptions;
    }
    return 36;
  });
  private readonly virtualScrollTop = signal(0);
  private readonly virtualViewportHeight = signal(240);

  /** Range of rows rendered with virtual scroll (with a margin above and below), or `null` without it. */
  readonly virtualRange = computed<{ start: number; end: number } | null>(() => {
    if (!this.virtualScroll()) {
      return null;
    }
    const total = this.renderedEntries().length;
    const size = this.virtualItemSize();
    const buffer = 5;
    const start = Math.max(0, Math.floor(this.virtualScrollTop() / size) - buffer);
    const visible = Math.ceil(this.virtualViewportHeight() / size);
    const end = Math.min(total, start + visible + buffer * 2);
    return { start, end };
  });

  readonly visibleEntries = computed(() => {
    const range = this.virtualRange();
    const entries = this.renderedEntries();
    return range === null ? entries : entries.slice(range.start, range.end);
  });

  handleFocus(event: FocusEvent): void {
    this.focused.set(true);
    this.onFocus.emit(event);
    if (!this.completeOnFocus() || !this.typeahead() || this.readonly() || this.isDisabled()) {
      return;
    }
    if (this.query().length < this.minQueryLength()) {
      return;
    }
    this.triggerSearch(this.query(), event);
  }

  handleBlur(event: FocusEvent): void {
    const related = event.relatedTarget;
    if (
      related instanceof Node &&
      this.portalRootEl !== undefined &&
      this.portalRootEl.contains(related)
    ) {
      return;
    }
    this.focused.set(false);
    if (this.multiple() && this.addOnBlur() && !this.typeahead() && this.query().trim().length > 0) {
      this.addFreeTextChip(this.query().trim(), event);
    } else if (!this.multiple()) {
      this.confirmTyped(event);
    }
    this.cvaTouched();
    this.closeOverlay();
    this.onBlur.emit(event);
  }

  markTouched(): void {
    this.cvaTouched();
    this.closeOverlay();
  }

  isOptionHighlighted(entry: NormalizedAutoEntry<TOption>): boolean {
    const idx = this.selectableEntries().findIndex((e) => e.domId === entry.domId);
    return idx !== -1 && idx === this.highlightedIndex();
  }

  optionClasses(entry: NormalizedAutoEntry<TOption>): string {
    let stateClass = 'hover:bg-accent hover:text-accent-foreground';
    if (this.isOptionHighlighted(entry)) {
      stateClass = 'bg-accent text-accent-foreground';
    }
    let disabledClass = 'cursor-pointer';
    if (entry.disabled) {
      disabledClass = 'pointer-events-none opacity-50';
    }
    return cn(
      'flex w-full items-center rounded-md px-ui-3 py-ui-2 text-start text-ui transition-colors select-none',
      stateClass,
      disabledClass,
    );
  }

  chipDisplayLabel(item: unknown): string {
    if (typeof item === 'string' || typeof item === 'number') {
      const matched = this.findMatchingOptionByValue(item);
      if (matched !== undefined) {
        return this.extractOptionLabel(matched);
      }
      return String(item);
    }
    return this.extractOptionLabel(item as TOption);
  }

  itemContext(entry: NormalizedAutoEntry<TOption>): AutoCompleteItemTemplateContext<TOption> {
    return { $implicit: entry.option, index: entry.optionIndex };
  }

  selectedItemContext(item: unknown): AutoCompleteSelectedItemTemplateContext<unknown> {
    return { $implicit: item };
  }

  groupContext(grp: TOption): AutoCompleteGroupTemplateContext<TOption> {
    return { $implicit: grp };
  }

  loaderContext(): AutoCompleteLoaderTemplateContext {
    return { options: this.virtualScrollOptions() };
  }

  removeIconContext(index: number): AutoCompleteRemoveIconTemplateContext {
    return {
      index,
      class: 'size-3.5 shrink-0',
      removeCallback: (event: Event, idx: number) => {
        this.removeChip(event, idx);
      },
    };
  }

  writeValue(value: TValue | null | undefined): void {
    let next = value;
    // A form control without a value, or a model not set yet, writes undefined.
    if (next === null || next === undefined) {
      next = (this.multiple() ? [] : '') as unknown as TValue;
    }
    // A form that writes back the text just typed does not take it away.
    const typed = this.typed();
    if (this.multiple() || this.forceSelection() || typed === null || !Object.is(typed.value, next)) {
      this.typed.set(null);
    }
    this.value.set(next);
  }

  registerOnChange(fn: (value: TValue) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
    if (isDisabled) {
      this.closeOverlay();
    }
  }

  private triggerSearch(q: string, event: Event): void {
    this.clearQueryTimer();
    this.searchText.set(q);
    this.completeMethod.emit({ originalEvent: event, query: q });
    this.openOverlay();
  }

  private openOverlay(): void {
    if (this.open()) {
      this.overlay.update();
      return;
    }
    this.layerIndex.set(cyrNextLayer());
    this.open.set(true);
    this.resetHighlight();
    this.onShow.emit();
  }

  private highlightsFirst(): boolean {
    return this.autoHighlight() || this.autoOptionFocus();
  }

  private resetHighlight(): void {
    let index = -1;
    if (this.highlightsFirst() && !this.searching()) {
      // Of a list from before the typed text, only an option that has it.
      const text = this.unanswered() ? this.normalizeSearchString(this.query().trim()) : '';
      index = this.selectableEntries().findIndex(
        (entry) => !entry.disabled && this.normalizeSearchString(entry.label).includes(text),
      );
    }
    this.highlightedIndex.set(index);
  }

  /** Enter was meant for the list, and the list is not yet the one of the typed text. */
  private awaitsList(): boolean {
    if (!this.open()) {
      return false;
    }
    if (this.searching() && (this.arrowed || this.highlightedIndex() >= 0)) {
      return true;
    }
    return this.highlightsFirst() && this.selectableEntries().length > 0 && (this.searching() || this.unanswered());
  }

  private closeOverlay(): void {
    // A search still waiting for its delay would open the panel again.
    this.clearQueryTimer();
    this.outdated.set(undefined);
    this.arrowed = false;
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.highlightedIndex.set(-1);
    this.onHide.emit();
  }

  private selectOptionEntry(entry: NormalizedAutoEntry<TOption>, event: Event): void {
    if (this.multiple()) {
      const currentItems = [...this.selectedMultipleItems()];
      const alreadyExists = currentItems.some((existing) => this.valuesEqual(existing, entry.value));
      if (!this.unique() || !alreadyExists) {
        currentItems.push(entry.value);
        const nextMulti = currentItems as unknown as TValue;
        this.value.set(nextMulti);
        this.cvaChange(nextMulti);
      }
      this.typed.set(null);
      this.onSelect.emit({ originalEvent: event, value: entry.option });
      this.closeOverlay();
      return;
    }

    this.setValueAndText(entry.value, entry.label);
    this.onSelect.emit({ originalEvent: event, value: entry.option });
    this.closeOverlay();
  }

  /** Sets the value with the text that shows it; an open list stays as it was searched. */
  private setValueAndText(value: unknown, text: string): void {
    const next = value as TValue;
    const search = this.searchText();
    this.typed.set(null);
    this.value.set(next);
    this.valueText.set({ value: next, text, found: true });
    this.searchText.set(search);
    this.cvaChange(next);
  }

  /**
   * The typing ends: the field shows its value again. With `forceSelection` the text gives the
   * value first: the option it names, or none.
   */
  private confirmTyped(event: Event): void {
    const typed = this.typed();
    if (typed === null) {
      return;
    }
    const text = this.query();
    this.typed.set(null);
    if (this.forceSelection() && text !== this.query()) {
      const option = this.findOptionByLabel(text);
      if (option === undefined) {
        this.setValueAndText('', '');
      } else {
        this.setValueAndText(this.extractOptionValue(option), this.extractOptionLabel(option));
        this.onSelect.emit({ originalEvent: event, value: option });
      }
    }
    const input = this.inputElement()?.nativeElement;
    if (input !== undefined) {
      input.value = this.query();
    }
  }

  /** Enter with nothing highlighted, which can send the form: the name of an option is taken as chosen. */
  private confirmOptionName(event: Event): void {
    if (this.multiple() || !this.forceSelection() || this.typed() === null) {
      return;
    }
    const text = this.query();
    if (text.trim().length === 0 || this.findOptionByLabel(text) !== undefined) {
      this.confirmTyped(event);
      this.closeOverlay();
    }
  }

  private processSeparatorInput(rawText: string, event: Event): boolean {
    const sep = this.separator();
    if (sep === undefined) {
      return false;
    }
    const parts = rawText.split(sep);
    if (parts.length <= 1) {
      return false;
    }
    const trailing = parts.pop();
    for (const token of parts) {
      const trimmed = token.trim();
      if (trimmed.length > 0) {
        this.addFreeTextChip(trimmed, event);
      }
    }
    this.typed.set({ text: trailing ?? '', value: this.value() });
    return true;
  }

  private addFreeTextChip(token: string, event: Event): void {
    const currentItems = [...this.selectedMultipleItems()];
    if (this.unique() && currentItems.some((item) => Object.is(item, token))) {
      this.typed.set(null);
      return;
    }
    currentItems.push(token);
    const nextMulti = currentItems as unknown as TValue;
    this.value.set(nextMulti);
    this.cvaChange(nextMulti);
    this.typed.set(null);
    this.onAdd.emit({ originalEvent: event, value: token });
  }

  private moveHighlight(dir: 1 | -1, event: Event): void {
    if (this.searching()) {
      this.arrowed = true;
      return;
    }
    const list = this.selectableEntries();
    if (list.length === 0) {
      return;
    }
    let idx = this.highlightedIndex() + dir;
    while (idx >= 0 && idx < list.length) {
      const candidate = list[idx];
      if (candidate !== undefined && !candidate.disabled) {
        this.highlightedIndex.set(idx);
        this.scrollIntoPanelView(candidate.domId);
        if (this.selectOnFocus() && !this.multiple()) {
          this.setValueAndText(candidate.value, candidate.label);
          this.onSelect.emit({ originalEvent: event, value: candidate.option });
        }
        return;
      }
      idx += dir;
    }
  }

  private jumpHighlight(edge: 'first' | 'last', event: Event): void {
    if (this.searching()) {
      return;
    }
    const list = this.selectableEntries();
    if (list.length === 0) {
      return;
    }
    if (edge === 'first') {
      for (let i = 0; i < list.length; i += 1) {
        const candidate = list[i];
        if (candidate !== undefined && !candidate.disabled) {
          this.highlightedIndex.set(i);
          this.scrollIntoPanelView(candidate.domId);
          if (this.selectOnFocus() && !this.multiple()) {
            this.setValueAndText(candidate.value, candidate.label);
            this.onSelect.emit({ originalEvent: event, value: candidate.option });
          }
          return;
        }
      }
      return;
    }
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const candidate = list[i];
      if (candidate !== undefined && !candidate.disabled) {
        this.highlightedIndex.set(i);
        this.scrollIntoPanelView(candidate.domId);
        if (this.selectOnFocus() && !this.multiple()) {
          this.setValueAndText(candidate.value, candidate.label);
          this.onSelect.emit({ originalEvent: event, value: candidate.option });
        }
        return;
      }
    }
  }

  private scrollIntoPanelView(domId: string): void {
    if (!isPlatformBrowser(this.platformId) || this.portalRootEl === undefined) {
      return;
    }
    if (this.virtualScroll()) {
      // With virtual scroll the row may not be in the DOM: its position is calculated.
      const listbox = this.portalRootEl.querySelector<HTMLElement>(`#${this.listboxId}`);
      const index = this.renderedEntries().findIndex((entry) => entry.domId === domId);
      if (listbox === null || index < 0) {
        return;
      }
      const size = this.virtualItemSize();
      const top = index * size;
      if (top < listbox.scrollTop) {
        listbox.scrollTop = top;
      } else if (top + size > listbox.scrollTop + listbox.clientHeight) {
        listbox.scrollTop = top + size - listbox.clientHeight;
      }
      this.virtualScrollTop.set(listbox.scrollTop);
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

  private clearQueryTimer(): void {
    this.waiting.set(false);
    if (this.queryTimer !== undefined) {
      clearTimeout(this.queryTimer);
      this.queryTimer = undefined;
    }
  }

  /** Every option, of the list and of the suggestions, out of their groups. */
  private readonly knownOptions = computed<readonly TOption[]>(() => {
    const all = [...(this.options() ?? []), ...(this.suggestions() ?? [])];
    if (!this.group()) {
      return all;
    }
    return all.flatMap((grp) => {
      const children = this.readObjectField(grp, this.optionGroupChildren());
      return Array.isArray(children) ? (children as TOption[]) : [];
    });
  });

  private findMatchingOptionByValue(candidate: unknown): TOption | undefined {
    if (candidate === null || candidate === undefined) {
      return undefined;
    }
    return this.knownOptions().find((opt) => this.valuesEqual(this.extractOptionValue(opt), candidate));
  }

  /** The option a typed text names: with that exact label, or with it in another case. */
  private findOptionByLabel(text: string): TOption | undefined {
    const enabled = this.knownOptions().filter((opt) => !this.evaluateOptionDisabled(opt));
    const name = this.normalizeSearchString(text.trim());
    return (
      enabled.find((opt) => this.extractOptionLabel(opt) === text) ??
      (name.length === 0
        ? undefined
        : enabled.find((opt) => this.normalizeSearchString(this.extractOptionLabel(opt).trim()) === name))
    );
  }

  private normalizeSearchString(text: string): string {
    const loc = this.searchLocale();
    if (loc !== undefined) {
      return text.toLocaleLowerCase(loc);
    }
    return text.toLowerCase();
  }

  private extractOptionLabel(option: TOption): string {
    if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
      return String(option);
    }
    const accessor = this.optionLabel();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && accessor.length > 0) {
      const val = this.readObjectField(option, accessor);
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
    const accessor = this.optionValue();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && accessor.length > 0) {
      return this.readObjectField(option, accessor);
    }
    if (this.hasObjectKey(option, 'value') && this.optionLabel() === undefined) {
      return this.readObjectField(option, 'value');
    }
    return option;
  }

  private evaluateOptionDisabled(option: TOption): boolean {
    const accessor = this.optionDisabled();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && accessor.length > 0) {
      return this.readObjectField(option, accessor) === true;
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
    const parts = path.split('.');
    let cursor: unknown = target;
    for (const part of parts) {
      if (cursor === null || cursor === undefined || typeof cursor !== 'object') {
        return undefined;
      }
      cursor = (cursor as Record<string, unknown>)[part];
    }
    return cursor;
  }

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }
}
