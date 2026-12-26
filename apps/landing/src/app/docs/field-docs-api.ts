export interface ComponentApiProp {
  name: string;
  type: string;
  defaultValue?: string;
  descriptionKey: string;
}

export interface ComponentApiEmitter {
  name: string;
  parameters: string;
  descriptionKey: string;
}

const sharedLabelType = `'static' | 'over' | 'in' | 'on' | 'inset'`;
const sharedVariantType = `'outlined' | 'filled' | undefined`;
const sharedSizeType = `'small' | 'large' | 'sm' | 'md' | 'lg' | undefined`;
const sharedAppendToType = `HTMLElement | ElementRef<HTMLElement> | TemplateRef<unknown> | 'self' | 'body' | null | undefined`;

const sharedLabel: ComponentApiProp = { name: 'label', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.label' };
const sharedLabelTypeProp: ComponentApiProp = { name: 'labelType', type: sharedLabelType, defaultValue: `'static'`, descriptionKey: 'components.shared.api.labelType' };
const sharedHelpText: ComponentApiProp = { name: 'helpText', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.helpText' };
const sharedInvalidText: ComponentApiProp = { name: 'invalidText', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.invalidText' };
const sharedShowInvalidText: ComponentApiProp = { name: 'showInvalidText', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.showInvalidText' };
const sharedFieldIcon: ComponentApiProp = { name: 'icon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fieldIcon' };
const sharedFieldIconPos: ComponentApiProp = { name: 'iconPos', type: `'left' | 'right'`, defaultValue: `'left'`, descriptionKey: 'components.shared.api.fieldIconPos' };
const sharedName: ComponentApiProp = { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' };
const sharedInputId: ComponentApiProp = { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' };
const sharedId: ComponentApiProp = { name: 'id', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.id' };
const sharedReadOnly: ComponentApiProp = { name: 'readOnly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readOnly' };
const sharedReadonly: ComponentApiProp = { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readonly' };
const sharedDisabled: ComponentApiProp = { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' };
const sharedRequired: ComponentApiProp = { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' };
const sharedInvalid: ComponentApiProp = { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' };
const sharedFluid: ComponentApiProp = { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' };
const sharedVariant: ComponentApiProp = { name: 'variant', type: sharedVariantType, defaultValue: 'undefined', descriptionKey: 'components.shared.api.variant' };
const sharedSize: ComponentApiProp = { name: 'size', type: sharedSizeType, defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' };
const sharedInputSize: ComponentApiProp = { name: 'inputSize', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputSize' };
const sharedPattern: ComponentApiProp = { name: 'pattern', type: 'string | readonly RegExp[] | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.pattern' };
const sharedMinlength: ComponentApiProp = { name: 'minlength', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.minlength' };
const sharedMaxlength: ComponentApiProp = { name: 'maxlength', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.maxlength' };
const sharedAutofocus: ComponentApiProp = { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' };
const sharedTabindex: ComponentApiProp = { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' };
const sharedAriaLabel: ComponentApiProp = { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' };
const sharedAriaLabelledBy: ComponentApiProp = { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' };
const sharedAriaDescribedBy: ComponentApiProp = { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' };
const sharedAppendTo: ComponentApiProp = { name: 'appendTo', type: sharedAppendToType, defaultValue: `'self'`, descriptionKey: 'components.shared.api.appendTo' };
const sharedMotionOptions: ComponentApiProp = { name: 'motionOptions', type: 'MotionOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.motionOptions' };
const sharedShowClear: ComponentApiProp = { name: 'showClear', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.showClear' };
const sharedCountryFlags: ComponentApiProp[] = [
  { name: 'countryFlags', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.countryFlags' },
  { name: 'countryCodeField', type: 'string', defaultValue: `'code'`, descriptionKey: 'components.shared.api.countryCodeField' },
  { name: 'countryCodeFormat', type: `'auto' | 'iso2' | 'iso3'`, defaultValue: `'auto'`, descriptionKey: 'components.shared.api.countryCodeFormat' },
];
const sharedLoadingText: ComponentApiProp = { name: 'loadingText', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.loadingText' };
const sharedLoading: ComponentApiProp = { name: 'loading', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.loading' };
const sharedGroup: ComponentApiProp = { name: 'group', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.group' };
const sharedOptionGroupChildren: ComponentApiProp = { name: 'optionGroupChildren', type: 'string', defaultValue: `'items'`, descriptionKey: 'components.shared.api.optionGroupChildren' };
const sharedOptionGroupLabel: ComponentApiProp = { name: 'optionGroupLabel', type: 'string', defaultValue: `'label'`, descriptionKey: 'components.shared.api.optionGroupLabel' };
const sharedScrollHeight15: ComponentApiProp = { name: 'scrollHeight', type: 'string', defaultValue: `'15rem'`, descriptionKey: 'components.shared.api.scrollHeight' };
const sharedOverlayOptions: ComponentApiProp = { name: 'overlayOptions', type: 'OverlayOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.overlayOptions' };
const sharedDropdownIcon: ComponentApiProp = { name: 'dropdownIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dropdownIcon' };
const sharedClearIcon: ComponentApiProp = { name: 'clearIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.clearIcon' };
const sharedFilterIcon: ComponentApiProp = { name: 'filterIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterIcon' };
const sharedLoadingIcon: ComponentApiProp = { name: 'loadingIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.loadingIcon' };
const sharedRemoveIcon: ComponentApiProp = { name: 'removeIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.removeIcon' };
const sharedShowIcon: ComponentApiProp = { name: 'showIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.showIcon' };
const sharedHideIcon: ComponentApiProp = { name: 'hideIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.hideIcon' };
const sharedPreviousIcon: ComponentApiProp = { name: 'previousIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.previousIcon' };
const sharedNextIcon: ComponentApiProp = { name: 'nextIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.nextIcon' };
const sharedIncrementIcon: ComponentApiProp = { name: 'incrementIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.incrementIcon' };
const sharedDecrementIcon: ComponentApiProp = { name: 'decrementIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.decrementIcon' };
const sharedTriggerIcon: ComponentApiProp = { name: 'triggerIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.triggerIcon' };
const sharedGroupIcon: ComponentApiProp = { name: 'groupIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.groupIcon' };
const sharedFocusOnHover: ComponentApiProp = { name: 'focusOnHover', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.focusOnHover' };
const sharedSelectOnFocus: ComponentApiProp = { name: 'selectOnFocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.selectOnFocus' };
const sharedDataKey: ComponentApiProp = { name: 'dataKey', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dataKey' };
const sharedVirtualScroll: ComponentApiProp = { name: 'virtualScroll', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.virtualScroll' };
const sharedVirtualScrollItemSize: ComponentApiProp = { name: 'virtualScrollItemSize', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.virtualScrollItemSize' };
const sharedVirtualScrollOptions: ComponentApiProp = { name: 'virtualScrollOptions', type: 'ScrollerOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.virtualScrollOptions' };
const sharedLazy: ComponentApiProp = { name: 'lazy', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.lazy' };
const sharedMultiple: ComponentApiProp = { name: 'multiple', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.multiple' };
const sharedFilter: ComponentApiProp = { name: 'filter', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.filter' };
const sharedFilterPlaceholder: ComponentApiProp = { name: 'filterPlaceholder', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterPlaceholder' };
const sharedAutoZIndex: ComponentApiProp = { name: 'autoZIndex', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.confirm-dialog.api.autoZIndex' };
const sharedBaseZIndex: ComponentApiProp = { name: 'baseZIndex', type: 'number', defaultValue: '0', descriptionKey: 'components.confirm-dialog.api.baseZIndex' };
const sharedAutoOptionFocus: ComponentApiProp = { name: 'autoOptionFocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autoOptionFocus' };
const sharedCompleteOnFocus: ComponentApiProp = { name: 'completeOnFocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.completeOnFocus' };
const sharedTypeahead: ComponentApiProp = { name: 'typeahead', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.typeahead' };
const sharedAddOnTab: ComponentApiProp = { name: 'addOnTab', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.addOnTab' };
const sharedAddOnBlur: ComponentApiProp = { name: 'addOnBlur', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.addOnBlur' };
const sharedMinQueryLength: ComponentApiProp = { name: 'minQueryLength', type: 'number', defaultValue: '1', descriptionKey: 'components.shared.api.minQueryLength' };
const sharedOptionLabelAccessor: ComponentApiProp = { name: 'optionLabel', type: 'string | ((item: TOption) => string) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionLabel' };
const sharedOptionDisabledAccessor: ComponentApiProp = { name: 'optionDisabled', type: 'string | ((item: TOption) => boolean) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionDisabled' };

// ---------------------------------------------------------------------------
// input-text
// ---------------------------------------------------------------------------

export const inputTextApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: `''`, descriptionKey: 'components.input-text.api.value' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  sharedName,
  sharedInputId,
  sharedId,
  { name: 'type', type: `'text' | 'email' | 'search' | 'tel' | 'url' | 'password' | 'number' | (string & {})`, defaultValue: `'text'`, descriptionKey: 'components.input-text.api.type' },
  sharedReadOnly,
  sharedReadonly,
  sharedDisabled,
  sharedRequired,
  sharedInvalid,
  sharedFluid,
  sharedVariant,
  sharedSize,
  { name: 'unstyled', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-text.api.unstyled' },
  sharedAutofocus,
  sharedTabindex,
  { name: 'autocomplete', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.autocomplete' },
  sharedMinlength,
  sharedMaxlength,
  sharedPattern,
  sharedInputSize,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  { name: 'debounce', type: 'number', defaultValue: '300', descriptionKey: 'components.input-text.api.debounce' },
  { name: 'showClear', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-text.api.showClear' },
  { name: 'clearIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-text.api.clearIcon' },
  { name: 'clearAriaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-text.api.clearAriaLabel' },
  { name: 'inputClass', type: 'string', defaultValue: `''`, descriptionKey: 'components.input-text.api.inputClass' },
];

export const inputTextEmitters: ComponentApiEmitter[] = [
  { name: 'onInput', parameters: 'event: Event', descriptionKey: 'components.input-text.emitters.onInput' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.input-text.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.input-text.emitters.onBlur' },
  { name: 'cleared', parameters: '', descriptionKey: 'components.input-text.emitters.cleared' },
  { name: 'onSearch', parameters: 'term: string', descriptionKey: 'components.input-text.emitters.onSearch' },
];

// ---------------------------------------------------------------------------
// input-number
// ---------------------------------------------------------------------------

export const inputNumberApi: ComponentApiProp[] = [
  { name: 'value', type: 'number | null', defaultValue: 'null', descriptionKey: 'components.input-number.api.value' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  sharedName,
  sharedInputId,
  { name: 'min', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.min' },
  { name: 'max', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.max' },
  { name: 'step', type: 'number | null | undefined', defaultValue: '1', descriptionKey: 'components.input-number.api.step' },
  sharedReadOnly,
  sharedReadonly,
  sharedDisabled,
  sharedRequired,
  sharedInvalid,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedInputSize,
  sharedPattern,
  sharedMinlength,
  sharedMaxlength,
  { name: 'showButtons', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-number.api.showButtons' },
  { name: 'format', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-number.api.format' },
  { name: 'buttonLayout', type: `'stacked' | 'horizontal' | 'vertical'`, defaultValue: `'stacked'`, descriptionKey: 'components.input-number.api.buttonLayout' },
  sharedTabindex,
  { name: 'title', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.title' },
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  sharedAriaLabel,
  { name: 'ariaRequired', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.ariaRequired' },
  { name: 'autocomplete', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.autocomplete' },
  { name: 'incrementButtonClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.incrementButtonClass' },
  { name: 'decrementButtonClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.decrementButtonClass' },
  { name: 'incrementButtonIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.incrementButtonIcon' },
  { name: 'decrementButtonIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.decrementButtonIcon' },
  { name: 'allowEmpty', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-number.api.allowEmpty' },
  { name: 'locale', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.locale' },
  { name: 'localeMatcher', type: `'lookup' | 'best fit' | undefined`, defaultValue: 'undefined', descriptionKey: 'components.input-number.api.localeMatcher' },
  { name: 'mode', type: `'decimal' | 'currency' | 'percent' | 'unit'`, defaultValue: `'decimal'`, descriptionKey: 'components.input-number.api.mode' },
  { name: 'currency', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.currency' },
  { name: 'currencyDisplay', type: `'symbol' | 'narrowSymbol' | 'code' | 'name' | undefined`, defaultValue: 'undefined', descriptionKey: 'components.input-number.api.currencyDisplay' },
  { name: 'unit', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.unit' },
  { name: 'useGrouping', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-number.api.useGrouping' },
  { name: 'minFractionDigits', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.minFractionDigits' },
  { name: 'maxFractionDigits', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.maxFractionDigits' },
  { name: 'prefix', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.prefix' },
  { name: 'suffix', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-number.api.suffix' },
  sharedShowClear,
  sharedClearIcon,
  sharedAutofocus,
];

export const inputNumberEmitters: ComponentApiEmitter[] = [
  { name: 'onInput', parameters: 'event: InputNumberInputEvent', descriptionKey: 'components.input-number.emitters.onInput' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.input-number.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.input-number.emitters.onBlur' },
  { name: 'onKeyDown', parameters: 'event: KeyboardEvent', descriptionKey: 'components.input-number.emitters.onKeyDown' },
  { name: 'onClear', parameters: '—', descriptionKey: 'components.input-number.emitters.onClear' },
];

// ---------------------------------------------------------------------------
// input-password
// ---------------------------------------------------------------------------

export const inputPasswordApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: `''`, descriptionKey: 'components.input-password.api.value' },
  { name: 'mask', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-password.api.mask' },
  { name: 'toggleMask', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-password.api.toggleMask' },
  { name: 'feedback', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-password.api.feedback' },
  { name: 'promptLabel', type: 'string', defaultValue: 'CyrI18n: password.prompt', descriptionKey: 'components.input-password.api.promptLabel' },
  { name: 'weakLabel', type: 'string', defaultValue: 'CyrI18n: password.weak', descriptionKey: 'components.input-password.api.weakLabel' },
  { name: 'mediumLabel', type: 'string', defaultValue: 'CyrI18n: password.medium', descriptionKey: 'components.input-password.api.mediumLabel' },
  { name: 'strongLabel', type: 'string', defaultValue: 'CyrI18n: password.strong', descriptionKey: 'components.input-password.api.strongLabel' },
  {
    name: 'mediumRegex',
    type: 'string',
    defaultValue: `'^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*[0-9]))|((?=.*[A-Z])(?=.*[0-9])))(?=.{6,})'`,
    descriptionKey: 'components.input-password.api.mediumRegex',
  },
  {
    name: 'strongRegex',
    type: 'string',
    defaultValue: `'^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})'`,
    descriptionKey: 'components.input-password.api.strongRegex',
  },
  {
    name: 'requirements',
    type: 'PasswordRequirement[] | boolean',
    defaultValue: 'false',
    descriptionKey: 'components.input-password.api.requirements',
  },
  sharedShowClear,
  sharedClearIcon,
  sharedShowIcon,
  sharedHideIcon,
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  sharedName,
  sharedInputId,
  sharedId,
  sharedDisabled,
  sharedReadOnly,
  sharedReadonly,
  sharedRequired,
  sharedInvalid,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedAutofocus,
  sharedTabindex,
  { name: 'autocomplete', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.autocomplete' },
  sharedMinlength,
  sharedMaxlength,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  { name: 'inputClass', type: 'string', defaultValue: `''`, descriptionKey: 'components.input-password.api.inputClass' },
];

export const inputPasswordEmitters: ComponentApiEmitter[] = [
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.input-password.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.input-password.emitters.onBlur' },
  { name: 'onClear', parameters: '—', descriptionKey: 'components.input-password.emitters.onClear' },
];

// ---------------------------------------------------------------------------
// textarea
// ---------------------------------------------------------------------------

export const textareaApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: `''`, descriptionKey: 'components.textarea.api.value' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  sharedName,
  sharedInputId,
  sharedId,
  { name: 'rows', type: 'number', defaultValue: '4', descriptionKey: 'components.textarea.api.rows' },
  { name: 'cols', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.textarea.api.cols' },
  sharedReadOnly,
  sharedReadonly,
  sharedDisabled,
  sharedRequired,
  sharedInvalid,
  { name: 'autoResize', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.textarea.api.autoResize' },
  sharedFluid,
  sharedVariant,
  sharedSize,
  { name: 'unstyled', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.textarea.api.unstyled' },
  sharedAutofocus,
  sharedTabindex,
  sharedMinlength,
  sharedMaxlength,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  { name: 'textareaClass', type: 'string', defaultValue: `''`, descriptionKey: 'components.textarea.api.textareaClass' },
];

export const textareaEmitters: ComponentApiEmitter[] = [
  { name: 'onResize', parameters: 'event: Event | Record<string, never>', descriptionKey: 'components.textarea.emitters.onResize' },
  { name: 'onInput', parameters: 'event: Event', descriptionKey: 'components.textarea.emitters.onInput' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.textarea.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.textarea.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// text-editor
// ---------------------------------------------------------------------------

export const textEditorApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: `''`, descriptionKey: 'components.text-editor.api.value' },
  sharedLabel,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  sharedInputId,
  { name: 'toolbar', type: 'TextEditorToolbar', defaultValue: 'TEXT_EDITOR_DEFAULT_TOOLBAR', descriptionKey: 'components.text-editor.api.toolbar' },
  { name: 'showToolbar', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.text-editor.api.showToolbar' },
  { name: 'editorClass', type: 'string', defaultValue: `''`, descriptionKey: 'components.text-editor.api.editorClass' },
  sharedReadonly,
  sharedDisabled,
  sharedRequired,
  sharedInvalid,
  sharedAutofocus,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
];

export const textEditorEmitters: ComponentApiEmitter[] = [
  { name: 'onTextChange', parameters: 'event: TextEditorTextChangeEvent', descriptionKey: 'components.text-editor.emitters.onTextChange' },
  { name: 'onSelectionChange', parameters: 'event: TextEditorSelectionChangeEvent', descriptionKey: 'components.text-editor.emitters.onSelectionChange' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.text-editor.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.text-editor.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// input-tags
// ---------------------------------------------------------------------------

export const inputTagsApi: ComponentApiProp[] = [
  { name: 'value', type: 'string[]', defaultValue: '[]', descriptionKey: 'components.input-tags.api.value' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  { name: 'placeholder', type: 'string', defaultValue: `''`, descriptionKey: 'components.shared.api.placeholder' },
  { name: 'max', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-tags.api.max' },
  { name: 'delimiter', type: 'string | RegExp | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-tags.api.delimiter' },
  { name: 'allowDuplicate', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-tags.api.allowDuplicate' },
  sharedAddOnBlur,
  sharedAddOnTab,
  { name: 'addOnPaste', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.input-tags.api.addOnPaste' },
  sharedTabindex,
  sharedTypeahead,
  { name: 'suggestions', type: 'readonly TOption[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-tags.api.suggestions' },
  sharedOptionLabelAccessor,
  { name: 'optionValue', type: 'string | ((item: TOption) => string) | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-tags.api.optionValue' },
  sharedOptionDisabledAccessor,
  { name: 'delay', type: 'number', defaultValue: '300', descriptionKey: 'components.input-tags.api.delay' },
  sharedMinQueryLength,
  sharedCompleteOnFocus,
  { name: 'scrollHeight', type: 'string', defaultValue: `'200px'`, descriptionKey: 'components.shared.api.scrollHeight' },
  sharedAppendTo,
  sharedMotionOptions,
  sharedGroup,
  sharedOptionGroupChildren,
  sharedAutoOptionFocus,
  sharedFocusOnHover,
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedReadonly,
  sharedName,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedAriaLabel,
];

export const inputTagsEmitters: ComponentApiEmitter[] = [
  { name: 'completeMethod', parameters: 'event: InputTagsCompleteEvent', descriptionKey: 'components.input-tags.emitters.completeMethod' },
  { name: 'onSelect', parameters: 'event: InputTagsSelectEvent<TOption>', descriptionKey: 'components.input-tags.emitters.onSelect' },
  { name: 'onShow', parameters: '—', descriptionKey: 'components.input-tags.emitters.onShow' },
  { name: 'onHide', parameters: '—', descriptionKey: 'components.input-tags.emitters.onHide' },
];

// ---------------------------------------------------------------------------
// select
// ---------------------------------------------------------------------------

export const selectApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: `''`, descriptionKey: 'components.select.api.value' },
  { name: 'options', type: 'readonly TOption[] | null | undefined', defaultValue: '[]', descriptionKey: 'components.select.api.options' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: common.select', descriptionKey: 'components.shared.api.placeholder' },
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedReadonly,
  sharedName,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedInputSize,
  sharedPattern,
  { name: 'min', type: 'number | string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.min' },
  { name: 'max', type: 'number | string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.max' },
  { name: 'step', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.step' },
  sharedMinlength,
  sharedMaxlength,
  sharedId,
  sharedInputId,
  sharedScrollHeight15,
  sharedFilter,
  { name: 'editable', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.select.api.editable' },
  sharedTabindex,
  sharedLoadingIcon,
  sharedClearIcon,
  sharedFilterIcon,
  sharedFilterPlaceholder,
  { name: 'filterLocale', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterLocale' },
  sharedDataKey,
  { name: 'filterBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterBy' },
  { name: 'filterFields', type: 'readonly string[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterFields' },
  sharedAutofocus,
  { name: 'resetFilterOnHide', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.select.api.resetFilterOnHide' },
  { name: 'checkmark', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.select.api.checkmark' },
  sharedDropdownIcon,
  sharedLoading,
  sharedLoadingText,
  ...sharedCountryFlags,
  { name: 'optionLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.optionLabel' },
  { name: 'optionValue', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.optionValue' },
  { name: 'optionDisabled', type: 'string | ((item: TOption) => boolean) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionDisabled' },
  sharedOptionGroupLabel,
  sharedOptionGroupChildren,
  sharedGroup,
  sharedShowClear,
  { name: 'emptyFilterMessage', type: 'string', defaultValue: 'CyrI18n: common.noResults', descriptionKey: 'components.select.api.emptyFilterMessage' },
  { name: 'emptyMessage', type: 'string', defaultValue: 'CyrI18n: common.noOptions', descriptionKey: 'components.select.api.emptyMessage' },
  { name: 'filterMessage', type: 'string', defaultValue: 'CyrI18n: options.resultsAvailable', descriptionKey: 'components.select.api.filterMessage' },
  { name: 'selectionMessage', type: 'string', defaultValue: 'CyrI18n: options.selectedCount', descriptionKey: 'components.select.api.selectionMessage' },
  { name: 'emptySelectionMessage', type: 'string', defaultValue: 'CyrI18n: options.noneSelected', descriptionKey: 'components.select.api.emptySelectionMessage' },
  sharedLazy,
  sharedVirtualScroll,
  sharedVirtualScrollItemSize,
  sharedVirtualScrollOptions,
  sharedOverlayOptions,
  { name: 'ariaFilterLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.ariaFilterLabel' },
  sharedAriaLabel,
  sharedAriaLabelledBy,
  { name: 'filterMatchMode', type: 'FilterMatchMode', defaultValue: `'contains'`, descriptionKey: 'components.select.api.filterMatchMode' },
  { name: 'tooltip', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.tooltip' },
  { name: 'tooltipPosition', type: `'top' | 'right' | 'bottom' | 'left' | undefined`, defaultValue: 'undefined', descriptionKey: 'components.select.api.tooltipPosition' },
  sharedFocusOnHover,
  sharedSelectOnFocus,
  sharedMultiple,
  { name: 'autoOptionFocus', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.autoOptionFocus' },
  { name: 'autofocusFilter', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.select.api.autofocusFilter' },
  { name: 'filterValue', type: 'string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterValue' },
  sharedAppendTo,
  sharedMotionOptions,
];

export const selectEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: SelectChangeEvent<TValue>', descriptionKey: 'components.select.emitters.onChange' },
  { name: 'onFilter', parameters: 'event: SelectFilterEvent', descriptionKey: 'components.select.emitters.onFilter' },
  { name: 'onFocus', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onBlur' },
  { name: 'onClick', parameters: 'event: MouseEvent', descriptionKey: 'components.select.emitters.onClick' },
  { name: 'onShow', parameters: '—', descriptionKey: 'components.select.emitters.onShow' },
  { name: 'onHide', parameters: '—', descriptionKey: 'components.select.emitters.onHide' },
  { name: 'onClear', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onClear' },
  { name: 'onLazyLoad', parameters: 'event: SelectLazyLoadEvent', descriptionKey: 'components.select.emitters.onLazyLoad' },
];

// ---------------------------------------------------------------------------
// autocomplete
// ---------------------------------------------------------------------------

export const autocompleteApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: `''`, descriptionKey: 'components.autocomplete.api.value' },
  { name: 'options', type: 'readonly TOption[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.options' },
  { name: 'suggestions', type: 'readonly TOption[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.suggestions' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedFieldIcon,
  sharedFieldIconPos,
  sharedMinQueryLength,
  { name: 'delay', type: 'number', defaultValue: '0', descriptionKey: 'components.autocomplete.api.delay' },
  sharedInputId,
  sharedId,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: common.search', descriptionKey: 'components.shared.api.placeholder' },
  sharedReadonly,
  sharedScrollHeight15,
  sharedLazy,
  sharedVirtualScroll,
  sharedVirtualScrollItemSize,
  sharedVirtualScrollOptions,
  { name: 'autoHighlight', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.autocomplete.api.autoHighlight' },
  { name: 'forceSelection', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.autocomplete.api.forceSelection' },
  { name: 'type', type: 'string', defaultValue: `'text'`, descriptionKey: 'components.autocomplete.api.type' },
  sharedAutoZIndex,
  sharedBaseZIndex,
  sharedAriaLabel,
  { name: 'dropdownAriaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.dropdownAriaLabel' },
  sharedAriaLabelledBy,
  sharedDropdownIcon,
  { name: 'unique', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.autocomplete.api.unique' },
  sharedGroup,
  sharedCompleteOnFocus,
  sharedShowClear,
  { name: 'dropdown', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.autocomplete.api.dropdown' },
  { name: 'showEmptyMessage', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.autocomplete.api.showEmptyMessage' },
  { name: 'dropdownMode', type: `'blank' | 'current'`, defaultValue: `'blank'`, descriptionKey: 'components.autocomplete.api.dropdownMode' },
  sharedMultiple,
  sharedAddOnTab,
  sharedAddOnBlur,
  { name: 'separator', type: 'string | RegExp | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.separator' },
  { name: 'typeahead', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.typeahead' },
  sharedTabindex,
  sharedDataKey,
  { name: 'emptyMessage', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.emptyMessage' },
  sharedAutofocus,
  { name: 'autocomplete', type: 'string', defaultValue: `'off'`, descriptionKey: 'components.shared.api.autocomplete' },
  sharedOptionGroupChildren,
  sharedOptionGroupLabel,
  sharedOverlayOptions,
  sharedOptionLabelAccessor,
  { name: 'optionValue', type: 'string | ((item: TOption) => unknown) | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.optionValue' },
  sharedOptionDisabledAccessor,
  { name: 'searchMessage', type: 'string', defaultValue: 'CyrI18n: options.resultsAvailable', descriptionKey: 'components.autocomplete.api.searchMessage' },
  { name: 'emptySelectionMessage', type: 'string', defaultValue: 'CyrI18n: options.noneSelected', descriptionKey: 'components.autocomplete.api.emptySelectionMessage' },
  { name: 'selectionMessage', type: 'string', defaultValue: 'CyrI18n: options.selectedCount', descriptionKey: 'components.autocomplete.api.selectionMessage' },
  sharedAutoOptionFocus,
  sharedSelectOnFocus,
  { name: 'searchLocale', type: 'string | string[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.searchLocale' },
  sharedFocusOnHover,
  sharedAppendTo,
  sharedMotionOptions,
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedName,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedInputSize,
  sharedPattern,
  { name: 'min', type: 'number | string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.min' },
  { name: 'max', type: 'number | string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.max' },
  { name: 'step', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.autocomplete.api.step' },
  sharedMinlength,
  sharedMaxlength,
  sharedLoading,
  sharedLoadingText,
  sharedLoadingIcon,
  sharedClearIcon,
  sharedRemoveIcon,
];

export const autocompleteEmitters: ComponentApiEmitter[] = [
  { name: 'completeMethod', parameters: 'event: AutoCompleteCompleteEvent', descriptionKey: 'components.autocomplete.emitters.completeMethod' },
  { name: 'onSelect', parameters: 'event: AutoCompleteSelectEvent<TOption>', descriptionKey: 'components.autocomplete.emitters.onSelect' },
  { name: 'onUnselect', parameters: 'event: AutoCompleteUnselectEvent<unknown>', descriptionKey: 'components.autocomplete.emitters.onUnselect' },
  { name: 'onAdd', parameters: 'event: AutoCompleteAddEvent', descriptionKey: 'components.autocomplete.emitters.onAdd' },
  { name: 'onFocus', parameters: 'event: Event', descriptionKey: 'components.autocomplete.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: Event', descriptionKey: 'components.autocomplete.emitters.onBlur' },
  { name: 'onDropdownClick', parameters: 'event: AutoCompleteDropdownClickEvent', descriptionKey: 'components.autocomplete.emitters.onDropdownClick' },
  { name: 'onClear', parameters: '—', descriptionKey: 'components.autocomplete.emitters.onClear' },
  { name: 'onInputKeydown', parameters: 'event: KeyboardEvent', descriptionKey: 'components.autocomplete.emitters.onInputKeydown' },
  { name: 'onKeyUp', parameters: 'event: KeyboardEvent', descriptionKey: 'components.autocomplete.emitters.onKeyUp' },
  { name: 'onShow', parameters: '—', descriptionKey: 'components.autocomplete.emitters.onShow' },
  { name: 'onHide', parameters: '—', descriptionKey: 'components.autocomplete.emitters.onHide' },
  { name: 'onLazyLoad', parameters: 'event: AutoCompleteLazyLoadEvent', descriptionKey: 'components.autocomplete.emitters.onLazyLoad' },
];

// ---------------------------------------------------------------------------
// datepicker
// ---------------------------------------------------------------------------

export const datepickerApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: `''`, descriptionKey: 'components.datepicker.api.value' },
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedName,
  sharedFluid,
  sharedVariant,
  sharedSize,
  sharedInputSize,
  { name: 'pattern', type: 'string | readonly RegExp[] | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.pattern' },
  { name: 'min', type: 'Date | Date[] | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.min' },
  { name: 'max', type: 'Date | Date[] | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.max' },
  { name: 'step', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.step' },
  sharedMinlength,
  sharedMaxlength,
  { name: 'iconDisplay', type: `'input' | 'button'`, defaultValue: `'button'`, descriptionKey: 'components.datepicker.api.iconDisplay' },
  sharedInputId,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: datepicker.placeholder', descriptionKey: 'components.shared.api.placeholder' },
  sharedAriaLabelledBy,
  sharedAriaLabel,
  { name: 'iconAriaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.iconAriaLabel' },
  { name: 'dateFormat', type: 'string', defaultValue: `'dd/mm/yyyy'`, descriptionKey: 'components.datepicker.api.dateFormat' },
  { name: 'multipleSeparator', type: 'string', defaultValue: `', '`, descriptionKey: 'components.datepicker.api.multipleSeparator' },
  { name: 'rangeSeparator', type: 'string', defaultValue: `' - '`, descriptionKey: 'components.datepicker.api.rangeSeparator' },
  { name: 'inline', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.inline' },
  { name: 'showOtherMonths', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.datepicker.api.showOtherMonths' },
  { name: 'selectOtherMonths', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.datepicker.api.selectOtherMonths' },
  { name: 'showIcon', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.showIcon' },
  { name: 'icon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.icon' },
  { name: 'readonlyInput', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.readonlyInput' },
  { name: 'shortYearCutoff', type: 'number | string | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.shortYearCutoff' },
  { name: 'hourFormat', type: `'12' | '24'`, defaultValue: `'24'`, descriptionKey: 'components.datepicker.api.hourFormat' },
  { name: 'timeOnly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.timeOnly' },
  { name: 'stepHour', type: 'number', defaultValue: '1', descriptionKey: 'components.datepicker.api.stepHour' },
  { name: 'stepMinute', type: 'number', defaultValue: '1', descriptionKey: 'components.datepicker.api.stepMinute' },
  { name: 'stepSecond', type: 'number', defaultValue: '1', descriptionKey: 'components.datepicker.api.stepSecond' },
  { name: 'showSeconds', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.showSeconds' },
  { name: 'showOnFocus', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.datepicker.api.showOnFocus' },
  { name: 'showWeek', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.showWeek' },
  { name: 'startWeekFromFirstDayOfYear', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.startWeekFromFirstDayOfYear' },
  sharedShowClear,
  sharedClearIcon,
  sharedPreviousIcon,
  sharedNextIcon,
  sharedIncrementIcon,
  sharedDecrementIcon,
  { name: 'dataType', type: `'date' | 'string' | undefined`, defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.dataType' },
  { name: 'selectionMode', type: `'single' | 'multiple' | 'range'`, defaultValue: `'single'`, descriptionKey: 'components.datepicker.api.selectionMode' },
  { name: 'maxDateCount', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.maxDateCount' },
  { name: 'showButtonBar', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.showButtonBar' },
  sharedAutofocus,
  sharedAutoZIndex,
  sharedBaseZIndex,
  { name: 'keepInvalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.keepInvalid' },
  { name: 'hideOnDateTimeSelect', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.datepicker.api.hideOnDateTimeSelect' },
  { name: 'touchUI', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.touchUI' },
  { name: 'timeSeparator', type: 'string', defaultValue: `':'`, descriptionKey: 'components.datepicker.api.timeSeparator' },
  { name: 'focusTrap', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.datepicker.api.focusTrap' },
  sharedTabindex,
  { name: 'minDate', type: 'Date | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.minDate' },
  { name: 'maxDate', type: 'Date | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.maxDate' },
  { name: 'disabledDates', type: 'Date[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.disabledDates' },
  { name: 'disabledDays', type: 'number[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.disabledDays' },
  { name: 'showTime', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.datepicker.api.showTime' },
  { name: 'responsiveOptions', type: 'DatePickerResponsiveOptions[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.responsiveOptions' },
  { name: 'numberOfMonths', type: 'number', defaultValue: '1', descriptionKey: 'components.datepicker.api.numberOfMonths' },
  { name: 'firstDayOfWeek', type: 'number', defaultValue: '1', descriptionKey: 'components.datepicker.api.firstDayOfWeek' },
  { name: 'view', type: `'date' | 'month' | 'year'`, defaultValue: `'date'`, descriptionKey: 'components.datepicker.api.view' },
  { name: 'defaultDate', type: 'Date | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.datepicker.api.defaultDate' },
  sharedAppendTo,
  sharedMotionOptions,
];

export const datepickerEmitters: ComponentApiEmitter[] = [
  { name: 'onFocus', parameters: 'event: Event', descriptionKey: 'components.datepicker.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: Event', descriptionKey: 'components.datepicker.emitters.onBlur' },
  { name: 'onClose', parameters: 'element: HTMLElement', descriptionKey: 'components.datepicker.emitters.onClose' },
  { name: 'onSelect', parameters: 'date: Date', descriptionKey: 'components.datepicker.emitters.onSelect' },
  { name: 'onClear', parameters: 'value: TValue', descriptionKey: 'components.datepicker.emitters.onClear' },
  { name: 'onInput', parameters: 'value: string', descriptionKey: 'components.datepicker.emitters.onInput' },
  { name: 'onTodayClick', parameters: 'date: Date', descriptionKey: 'components.datepicker.emitters.onTodayClick' },
  { name: 'onClearClick', parameters: 'value: TValue', descriptionKey: 'components.datepicker.emitters.onClearClick' },
  { name: 'onMonthChange', parameters: 'event: DatePickerMonthChangeEvent', descriptionKey: 'components.datepicker.emitters.onMonthChange' },
  { name: 'onYearChange', parameters: 'event: DatePickerYearChangeEvent', descriptionKey: 'components.datepicker.emitters.onYearChange' },
  { name: 'onClickOutside', parameters: 'event: Event', descriptionKey: 'components.datepicker.emitters.onClickOutside' },
  { name: 'onShow', parameters: 'element: HTMLElement', descriptionKey: 'components.datepicker.emitters.onShow' },
];

// ---------------------------------------------------------------------------
// tree-select
// ---------------------------------------------------------------------------

export const treeSelectApi: ComponentApiProp[] = [
  { name: 'value', type: 'CyrTreeSelectNode<TData> | readonly CyrTreeSelectNode<TData>[] | null', defaultValue: 'null', descriptionKey: 'components.shared.api.value' },
  { name: 'options', type: 'readonly CyrTreeSelectNode<TData>[] | null | undefined', defaultValue: '[]', descriptionKey: 'components.shared.api.options' },
  { name: 'selectionMode', type: '\'single\' | \'multiple\' | \'checkbox\'', defaultValue: '\'single\'', descriptionKey: 'components.tree-select.api.selectionMode' },
  { name: 'display', type: '\'comma\' | \'chip\'', defaultValue: '\'comma\'', descriptionKey: 'components.tree-select.api.display' },
  { name: 'metaKeySelection', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.tree-select.api.metaKeySelection' },
  { name: 'propagateSelectionDown', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.tree-select.api.propagateSelectionDown' },
  { name: 'propagateSelectionUp', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.tree-select.api.propagateSelectionUp' },
  { name: 'expandedKeys', type: 'Record<string, boolean>', defaultValue: '{}', descriptionKey: 'components.tree-select.api.expandedKeys' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'labelType', type: '\'static\' | \'over\' | \'in\' | \'on\' | \'inset\'', defaultValue: '\'static\'', descriptionKey: 'components.shared.api.labelType' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: common.select', descriptionKey: 'components.shared.api.placeholder' },
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' },
  { name: 'variant', type: '\'outlined\' | \'filled\' | undefined', defaultValue: '\'outlined\'', descriptionKey: 'components.shared.api.variant' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
  { name: 'filter', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.filter' },
  { name: 'filterMode', type: '\'lenient\' | \'strict\'', defaultValue: '\'lenient\'', descriptionKey: 'components.tree-select.api.filterMode' },
  { name: 'filterBy', type: 'string', defaultValue: '\'label\'', descriptionKey: 'components.tree-select.api.filterBy' },
  { name: 'filterPlaceholder', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterPlaceholder' },
  { name: 'filterLocale', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterLocale' },
  { name: 'filterInputAutoFocus', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.tree-select.api.filterInputAutoFocus' },
  { name: 'resetFilterOnHide', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.tree-select.api.resetFilterOnHide' },
  { name: 'ariaFilterLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.ariaFilterLabel' },
  { name: 'showClear', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.showClear' },
  { name: 'loading', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.loading' },
  { name: 'dropdownIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dropdownIcon' },
  { name: 'emptyMessage', type: 'string', defaultValue: 'CyrI18n: common.noOptions', descriptionKey: 'components.select.api.emptyMessage' },
  { name: 'emptyFilterMessage', type: 'string', defaultValue: 'CyrI18n: common.noResults', descriptionKey: 'components.select.api.emptyFilterMessage' },
  { name: 'scrollHeight', type: 'string', defaultValue: '\'20rem\'', descriptionKey: 'components.tree-select.api.scrollHeight' },
  { name: 'panelClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.tree-select.api.panelClass' },
  { name: 'appendTo', type: 'HTMLElement | ElementRef<HTMLElement> | \'self\' | \'body\' | null | undefined', defaultValue: '\'self\'', descriptionKey: 'components.shared.api.appendTo' },
];

export const treeSelectEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: TreeSelectChangeEvent<TData>', descriptionKey: 'components.tree-select.emitters.onChange' },
  { name: 'onNodeSelect', parameters: 'event: TreeSelectNodeEvent<TData>', descriptionKey: 'components.tree-select.emitters.onNodeSelect' },
  { name: 'onNodeUnselect', parameters: 'event: TreeSelectNodeEvent<TData>', descriptionKey: 'components.tree-select.emitters.onNodeUnselect' },
  { name: 'onNodeExpand', parameters: 'event: TreeSelectNodeEvent<TData>', descriptionKey: 'components.tree-select.emitters.onNodeExpand' },
  { name: 'onNodeCollapse', parameters: 'event: TreeSelectNodeEvent<TData>', descriptionKey: 'components.tree-select.emitters.onNodeCollapse' },
  { name: 'onFilter', parameters: 'event: TreeSelectFilterEvent', descriptionKey: 'components.tree-select.emitters.onFilter' },
  { name: 'onShow', parameters: '—', descriptionKey: 'components.tree-select.emitters.onShow' },
  { name: 'onHide', parameters: '—', descriptionKey: 'components.tree-select.emitters.onHide' },
  { name: 'onClear', parameters: '—', descriptionKey: 'components.tree-select.emitters.onClear' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.tree-select.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.tree-select.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// cascade-select
// ---------------------------------------------------------------------------

export const cascadeSelectApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue | null', defaultValue: 'null', descriptionKey: 'components.cascade-select.api.value' },
  { name: 'options', type: 'readonly TOption[]', defaultValue: '[]', descriptionKey: 'components.cascade-select.api.options' },
  { name: 'optionLabel', type: 'string', defaultValue: `'label'`, descriptionKey: 'components.cascade-select.api.optionLabel' },
  { name: 'optionValue', type: 'string', defaultValue: `'value'`, descriptionKey: 'components.cascade-select.api.optionValue' },
  sharedOptionGroupChildren,
  sharedLabel,
  sharedLabelTypeProp,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: common.select', descriptionKey: 'components.shared.api.placeholder' },
  sharedDisabled,
  sharedRequired,
  sharedInvalid,
  sharedVariant,
  sharedSize,
  sharedLoading,
  sharedLoadingText,
  ...sharedCountryFlags,
  sharedShowClear,
  sharedTriggerIcon,
  sharedLoadingIcon,
  sharedClearIcon,
  sharedGroupIcon,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAppendTo,
];

export const cascadeSelectEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: CascadeSelectChangeEvent<TValue>', descriptionKey: 'components.cascade-select.emitters.onChange' },
  { name: 'onShow', parameters: '—', descriptionKey: 'components.cascade-select.emitters.onShow' },
  { name: 'onHide', parameters: '—', descriptionKey: 'components.cascade-select.emitters.onHide' },
];

/** Flag props shared by the selects. */
export const inputColorApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: `''`, descriptionKey: 'components.input-color.api.value' },
  { name: 'format', type: `'hexa' | 'rgba' | 'hsla' | 'hsba' | 'oklch'`, defaultValue: `'hexa'`, descriptionKey: 'components.input-color.api.format' },
  { name: 'mode', type: `'inline' | 'popover'`, defaultValue: `'inline'`, descriptionKey: 'components.input-color.api.mode' },
  { name: 'defaultColor', type: 'string', defaultValue: `'#3b82f6'`, descriptionKey: 'components.input-color.api.defaultColor' },
  { name: 'showSaturation', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showSaturation' },
  { name: 'showBrightness', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showBrightness' },
  { name: 'showAlpha', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showAlpha' },
  { name: 'showPreview', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showPreview' },
  { name: 'showInput', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showInput' },
  { name: 'showEyeDropper', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-color.api.showEyeDropper' },
  sharedLabel,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedName,
  sharedInputId,
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedAutofocus,
  sharedTabindex,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  sharedAppendTo,
  sharedOverlayOptions,
  sharedMotionOptions,
  { name: 'autoZIndex', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.confirm-dialog.api.autoZIndex' },
  { name: 'baseZIndex', type: 'number', defaultValue: '0', descriptionKey: 'components.confirm-dialog.api.baseZIndex' },
];

export const inputColorEmitters: ComponentApiEmitter[] = [
  { name: 'onValueChange', parameters: 'event: ColorValueChangeEvent', descriptionKey: 'components.input-color.emitters.onValueChange' },
  { name: 'onValueChangeEnd', parameters: 'event: ColorValueChangeEvent', descriptionKey: 'components.input-color.emitters.onValueChangeEnd' },
  { name: 'onShow', parameters: '-', descriptionKey: 'components.input-color.emitters.onShow' },
  { name: 'onHide', parameters: '-', descriptionKey: 'components.input-color.emitters.onHide' },
];

export const checkboxApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: 'false', descriptionKey: 'components.checkbox.api.value' },
  { name: 'binary', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.checkbox.api.binary' },
  { name: 'inputValue', type: 'unknown', defaultValue: 'undefined', descriptionKey: 'components.checkbox.api.inputValue' },
  { name: 'trueValue', type: 'unknown', defaultValue: 'true', descriptionKey: 'components.checkbox.api.trueValue' },
  { name: 'falseValue', type: 'unknown', defaultValue: 'false', descriptionKey: 'components.checkbox.api.falseValue' },
  { name: 'indeterminate', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.checkbox.api.indeterminate' },
  { name: 'controlled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.checkbox.api.controlled' },
  { name: 'orientation', type: `'vertical' | 'horizontal'`, defaultValue: `'vertical'`, descriptionKey: 'components.checkbox.api.orientation' },
  sharedLabel,
  sharedHelpText,
  sharedInvalidText,
  sharedShowInvalidText,
  sharedName,
  sharedInputId,
  { name: 'inputClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.checkbox.api.inputClass' },
  { name: 'checkboxIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.checkboxIcon' },
  sharedRequired,
  sharedInvalid,
  sharedDisabled,
  sharedReadonly,
  sharedAutofocus,
  sharedTabindex,
  sharedAriaLabel,
  sharedAriaLabelledBy,
  sharedAriaDescribedBy,
  { name: 'formControl', type: 'FormControl<TValue> | undefined', defaultValue: 'undefined', descriptionKey: 'components.checkbox.api.formControl' },
  sharedVariant,
  sharedSize,
];

export const checkboxEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: CheckboxChangeEvent<TValue>', descriptionKey: 'components.checkbox.emitters.onChange' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.checkbox.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.checkbox.emitters.onBlur' },
];

export const countryFlagsApi: readonly ComponentApiProp[] = sharedCountryFlags;

// ---------------------------------------------------------------------------
// input-mask
// ---------------------------------------------------------------------------

export const inputMaskApi: ComponentApiProp[] = [
  { name: 'cyrInputMask', type: 'string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.input-mask.api.cyrInputMask' },
  { name: 'slotChar', type: 'string', defaultValue: `'_'`, descriptionKey: 'components.input-mask.api.slotChar' },
  { name: 'showMask', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-mask.api.showMask' },
  { name: 'autoClear', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-mask.api.autoClear' },
  { name: 'keepCharPositions', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-mask.api.keepCharPositions' },
  { name: 'characterPattern', type: 'string', defaultValue: `'[A-Za-z]'`, descriptionKey: 'components.input-mask.api.characterPattern' },
];

export const inputMaskEmitters: ComponentApiEmitter[] = [
  { name: 'onComplete', parameters: 'event: InputMaskCompleteEvent', descriptionKey: 'components.input-mask.emitters.onComplete' },
];

// ---------------------------------------------------------------------------
// input-otp
// ---------------------------------------------------------------------------

export const inputOtpApi: ComponentApiProp[] = [
  { name: 'value', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.value' },
  { name: 'length', type: 'number', defaultValue: '6', descriptionKey: 'components.input-otp.api.length' },
  { name: 'mask', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-otp.api.mask' },
  { name: 'separatorInterval', type: 'number', defaultValue: '0', descriptionKey: 'components.input-otp.api.separatorInterval' },
  { name: 'separator', type: 'string', defaultValue: '\'-\'', descriptionKey: 'components.input-otp.api.separator' },
  { name: 'integerOnly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.input-otp.api.integerOnly' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readonly' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'tabindex', type: 'number | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'variant', type: '\'outlined\' | \'filled\' | undefined', defaultValue: '\'outlined\'', descriptionKey: 'components.shared.api.variant' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const inputOtpEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: InputOtpChangeEvent', descriptionKey: 'components.input-otp.emitters.onChange' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.input-otp.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.input-otp.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// key-filter
// ---------------------------------------------------------------------------

export const keyFilterApi: ComponentApiProp[] = [
  { name: 'cyrKeyFilter', type: '\'pint\' | \'int\' | \'num\' | \'pnum\' | \'money\' | \'hex\' | \'alpha\' | \'alphanum\' | RegExp | null', defaultValue: 'null', descriptionKey: 'components.key-filter.api.cyrKeyFilter' },
  { name: 'pattern', type: '\'pint\' | \'int\' | \'num\' | \'pnum\' | \'money\' | \'hex\' | \'alpha\' | \'alphanum\' | RegExp | null', defaultValue: 'null', descriptionKey: 'components.key-filter.api.pattern' },
  { name: 'validateOnly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.key-filter.api.validateOnly' },
];

export const keyFilterEmitters: ComponentApiEmitter[] = [
  { name: 'onFilteredInput', parameters: 'value: string', descriptionKey: 'components.key-filter.emitters.onFilteredInput' },
];

// ---------------------------------------------------------------------------
// multi-select
// ---------------------------------------------------------------------------

export const multiSelectApi: ComponentApiProp[] = [
  { name: 'value', type: 'readonly TValue[]', defaultValue: '[]', descriptionKey: 'components.multi-select.api.value' },
  { name: 'options', type: 'readonly TOption[] | null | undefined', defaultValue: '[]', descriptionKey: 'components.shared.api.options' },
  { name: 'display', type: '\'comma\' | \'chip\'', defaultValue: '\'comma\'', descriptionKey: 'components.multi-select.api.display' },
  { name: 'maxSelectedLabels', type: 'number | null | undefined', defaultValue: '3', descriptionKey: 'components.multi-select.api.maxSelectedLabels' },
  { name: 'selectedItemsLabel', type: 'string | undefined', defaultValue: 'CyrI18n: options.selectedCount', descriptionKey: 'components.multi-select.api.selectedItemsLabel' },
  { name: 'displaySelectedLabel', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.multi-select.api.displaySelectedLabel' },
  { name: 'selectionLimit', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.multi-select.api.selectionLimit' },
  { name: 'showToggleAll', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.multi-select.api.showToggleAll' },
  { name: 'showHeader', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.multi-select.api.showHeader' },
  { name: 'selectAll', type: 'boolean | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.multi-select.api.selectAll' },
  { name: 'chipIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.multi-select.api.chipIcon' },
  { name: 'highlightOnSelect', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.multi-select.api.highlightOnSelect' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'labelType', type: '\'static\' | \'over\' | \'in\' | \'on\' | \'inset\'', defaultValue: '\'static\'', descriptionKey: 'components.shared.api.labelType' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'placeholder', type: 'string', defaultValue: 'CyrI18n: common.select', descriptionKey: 'components.shared.api.placeholder' },
  { name: 'loadingText', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.loadingText' },
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readonly' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' },
  { name: 'variant', type: '\'outlined\' | \'filled\' | undefined', defaultValue: '\'outlined\'', descriptionKey: 'components.shared.api.variant' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'id', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.id' },
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'scrollHeight', type: 'string', defaultValue: '\'15rem\'', descriptionKey: 'components.shared.api.scrollHeight' },
  { name: 'filter', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.filter' },
  { name: 'filterPlaceholder', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterPlaceholder' },
  { name: 'filterBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterBy' },
  { name: 'filterFields', type: 'readonly string[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterFields' },
  { name: 'filterMatchMode', type: 'FilterMatchMode', defaultValue: '\'contains\'', descriptionKey: 'components.select.api.filterMatchMode' },
  { name: 'filterLocale', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterLocale' },
  { name: 'filterValue', type: 'string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterValue' },
  { name: 'resetFilterOnHide', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.select.api.resetFilterOnHide' },
  { name: 'autofocusFilter', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.select.api.autofocusFilter' },
  { name: 'ariaFilterLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.ariaFilterLabel' },
  { name: 'optionLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionLabel' },
  { name: 'optionValue', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.optionValue' },
  { name: 'optionDisabled', type: 'string | ((item: TOption) => boolean) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionDisabled' },
  { name: 'group', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.group' },
  { name: 'optionGroupLabel', type: 'string', defaultValue: '\'label\'', descriptionKey: 'components.shared.api.optionGroupLabel' },
  { name: 'optionGroupChildren', type: 'string', defaultValue: '\'items\'', descriptionKey: 'components.shared.api.optionGroupChildren' },
  { name: 'dataKey', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dataKey' },
  { name: 'showClear', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.showClear' },
  { name: 'clearIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.clearIcon' },
  { name: 'dropdownIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dropdownIcon' },
  { name: 'loading', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.loading' },
  { name: 'loadingIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.loadingIcon' },
  { name: 'filterIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterIcon' },
  { name: 'emptyMessage', type: 'string', defaultValue: 'CyrI18n: common.noOptions', descriptionKey: 'components.select.api.emptyMessage' },
  { name: 'emptyFilterMessage', type: 'string', defaultValue: 'CyrI18n: common.noResults', descriptionKey: 'components.select.api.emptyFilterMessage' },
  { name: 'filterMessage', type: 'string', defaultValue: 'CyrI18n: options.resultsAvailable', descriptionKey: 'components.select.api.filterMessage' },
  { name: 'selectionMessage', type: 'string', defaultValue: 'CyrI18n: options.selectedCount', descriptionKey: 'components.select.api.selectionMessage' },
  { name: 'emptySelectionMessage', type: 'string', defaultValue: 'CyrI18n: options.noneSelected', descriptionKey: 'components.select.api.emptySelectionMessage' },
  { name: 'focusOnHover', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.focusOnHover' },
  { name: 'autoOptionFocus', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.autoOptionFocus' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'tooltip', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.tooltip' },
  { name: 'tooltipPosition', type: '\'top\' | \'right\' | \'bottom\' | \'left\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.tooltipPosition' },
  { name: 'countryFlags', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.countryFlags' },
  { name: 'countryCodeField', type: 'string', defaultValue: '\'code\'', descriptionKey: 'components.shared.api.countryCodeField' },
  { name: 'countryCodeFormat', type: '\'auto\' | \'iso2\' | \'iso3\'', defaultValue: '\'auto\'', descriptionKey: 'components.shared.api.countryCodeFormat' },
  { name: 'lazy', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.lazy' },
  { name: 'virtualScroll', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.virtualScroll' },
  { name: 'virtualScrollItemSize', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.virtualScrollItemSize' },
  { name: 'virtualScrollOptions', type: 'ScrollerOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.virtualScrollOptions' },
  { name: 'overlayOptions', type: 'OverlayOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.overlayOptions' },
  { name: 'appendTo', type: 'HTMLElement | ElementRef<HTMLElement> | \'self\' | \'body\' | null | undefined', defaultValue: '\'self\'', descriptionKey: 'components.shared.api.appendTo' },
  { name: 'motionOptions', type: 'MotionOptions | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.motionOptions' },
];

export const multiSelectEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: MultiSelectChangeEvent<TValue>', descriptionKey: 'components.multi-select.emitters.onChange' },
  { name: 'onRemove', parameters: 'event: MultiSelectRemoveEvent<TValue>', descriptionKey: 'components.multi-select.emitters.onRemove' },
  { name: 'onSelectAllChange', parameters: 'event: MultiSelectSelectAllChangeEvent', descriptionKey: 'components.multi-select.emitters.onSelectAllChange' },
  { name: 'onFilter', parameters: 'event: SelectFilterEvent', descriptionKey: 'components.select.emitters.onFilter' },
  { name: 'onFocus', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onBlur' },
  { name: 'onClick', parameters: 'event: MouseEvent', descriptionKey: 'components.select.emitters.onClick' },
  { name: 'onClear', parameters: 'event: Event', descriptionKey: 'components.select.emitters.onClear' },
  { name: 'onLazyLoad', parameters: 'event: SelectLazyLoadEvent', descriptionKey: 'components.select.emitters.onLazyLoad' },
  { name: 'onPanelShow', parameters: '—', descriptionKey: 'components.multi-select.emitters.onPanelShow' },
  { name: 'onPanelHide', parameters: '—', descriptionKey: 'components.multi-select.emitters.onPanelHide' },
];

// ---------------------------------------------------------------------------
// listbox
// ---------------------------------------------------------------------------

export const listboxApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue | readonly TValue[] | null', defaultValue: 'null', descriptionKey: 'components.listbox.api.value' },
  { name: 'options', type: 'readonly TOption[] | null | undefined', defaultValue: '[]', descriptionKey: 'components.shared.api.options' },
  { name: 'multiple', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.multiple' },
  { name: 'checkbox', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.listbox.api.checkbox' },
  { name: 'checkmark', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.listbox.api.checkmark' },
  { name: 'metaKeySelection', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.listbox.api.metaKeySelection' },
  { name: 'showToggleAll', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.listbox.api.showToggleAll' },
  { name: 'selectAll', type: 'boolean | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.listbox.api.selectAll' },
  { name: 'striped', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.listbox.api.striped' },
  { name: 'highlightOnSelect', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.listbox.api.highlightOnSelect' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readonly' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' },
  { name: 'loading', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.loading' },
  { name: 'tabindex', type: 'number', defaultValue: '0', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
  { name: 'scrollHeight', type: 'string', defaultValue: '\'14rem\'', descriptionKey: 'components.shared.api.scrollHeight' },
  { name: 'filter', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.filter' },
  { name: 'filterPlaceHolder', type: 'string | undefined', defaultValue: 'CyrI18n: options.filterPlaceholder', descriptionKey: 'components.listbox.api.filterPlaceHolder' },
  { name: 'filterBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.listbox.api.filterBy' },
  { name: 'filterMatchMode', type: 'FilterMatchMode', defaultValue: '\'contains\'', descriptionKey: 'components.select.api.filterMatchMode' },
  { name: 'filterLocale', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterLocale' },
  { name: 'filterValue', type: 'string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.filterValue' },
  { name: 'ariaFilterLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.ariaFilterLabel' },
  { name: 'optionLabel', type: 'string', defaultValue: '\'label\'', descriptionKey: 'components.shared.api.optionLabel' },
  { name: 'optionValue', type: 'string', defaultValue: '\'value\'', descriptionKey: 'components.select.api.optionValue' },
  { name: 'optionDisabled', type: 'string | ((item: TOption) => boolean) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionDisabled' },
  { name: 'group', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.group' },
  { name: 'optionGroupLabel', type: 'string', defaultValue: '\'label\'', descriptionKey: 'components.shared.api.optionGroupLabel' },
  { name: 'optionGroupChildren', type: 'string', defaultValue: '\'items\'', descriptionKey: 'components.shared.api.optionGroupChildren' },
  { name: 'dataKey', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dataKey' },
  { name: 'filterIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.filterIcon' },
  { name: 'checkIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.checkIcon' },
  { name: 'emptyMessage', type: 'string', defaultValue: 'CyrI18n: common.noOptions', descriptionKey: 'components.select.api.emptyMessage' },
  { name: 'emptyFilterMessage', type: 'string', defaultValue: 'CyrI18n: common.noResults', descriptionKey: 'components.select.api.emptyFilterMessage' },
  { name: 'filterMessage', type: 'string', defaultValue: 'CyrI18n: options.resultsAvailable', descriptionKey: 'components.select.api.filterMessage' },
  { name: 'selectionMessage', type: 'string', defaultValue: 'CyrI18n: options.selectedCount', descriptionKey: 'components.select.api.selectionMessage' },
  { name: 'emptySelectionMessage', type: 'string', defaultValue: 'CyrI18n: options.noneSelected', descriptionKey: 'components.select.api.emptySelectionMessage' },
  { name: 'autoOptionFocus', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.autoOptionFocus' },
  { name: 'selectOnFocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.listbox.api.selectOnFocus' },
  { name: 'focusOnHover', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.shared.api.focusOnHover' },
];

export const listboxEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: ListboxChangeEvent', descriptionKey: 'components.listbox.emitters.onChange' },
  { name: 'onClick', parameters: 'event: ListboxClickEvent<TOption>', descriptionKey: 'components.listbox.emitters.onClick' },
  { name: 'onDblClick', parameters: 'event: ListboxClickEvent<TOption>', descriptionKey: 'components.listbox.emitters.onDblClick' },
  { name: 'onFilter', parameters: 'event: ListboxFilterEvent', descriptionKey: 'components.listbox.emitters.onFilter' },
  { name: 'onSelectAllChange', parameters: 'event: ListboxSelectAllChangeEvent', descriptionKey: 'components.listbox.emitters.onSelectAllChange' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.listbox.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.listbox.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// select-button
// ---------------------------------------------------------------------------

export const selectButtonApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: '\'\'', descriptionKey: 'components.select-button.api.value' },
  { name: 'options', type: 'readonly TOption[] | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.options' },
  { name: 'optionLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionLabel' },
  { name: 'optionValue', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.select.api.optionValue' },
  { name: 'optionDisabled', type: 'string | ((item: TOption) => boolean) | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.optionDisabled' },
  { name: 'multiple', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.multiple' },
  { name: 'allowEmpty', type: 'boolean | undefined', defaultValue: 'false', descriptionKey: 'components.select-button.api.allowEmpty' },
  { name: 'unselectable', type: 'boolean | undefined', defaultValue: 'false', descriptionKey: 'components.select-button.api.unselectable' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' },
  { name: 'dataKey', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.dataKey' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const selectButtonEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: SelectButtonChangeEvent<TValue>', descriptionKey: 'components.select-button.emitters.onChange' },
  { name: 'onOptionClick', parameters: 'event: SelectButtonOptionClickEvent<TOption>', descriptionKey: 'components.select-button.emitters.onOptionClick' },
];

// ---------------------------------------------------------------------------
// radio-button
// ---------------------------------------------------------------------------

export const radioButtonApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: '\'\'', descriptionKey: 'components.radio-button.api.value' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.radio-button.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'orientation', type: `'vertical' | 'horizontal'`, defaultValue: `'vertical'`, descriptionKey: 'components.radio-button.api.orientation' },
  { name: 'controlled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.radio-button.api.controlled' },
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'variant', type: '\'outlined\' | \'filled\' | undefined', defaultValue: '\'outlined\'', descriptionKey: 'components.shared.api.variant' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
  { name: 'option', type: 'TValue | undefined', defaultValue: 'undefined', descriptionKey: 'components.radio-button.api.option' },
  { name: 'modelValue', type: 'TValue | boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.radio-button.api.modelValue' },
  { name: 'binary', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.radio-button.api.binary' },
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
];

export const radioButtonEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: RadioGroupChangeEvent<TValue>', descriptionKey: 'components.radio-button.emitters.onChange' },
  { name: 'onClick', parameters: 'event: RadioButtonClickEvent<TValue>', descriptionKey: 'components.radio-button.emitters.onClick' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.radio-button.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.radio-button.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// toggle-switch
// ---------------------------------------------------------------------------

export const toggleSwitchApi: ComponentApiProp[] = [
  { name: 'value', type: 'TValue', defaultValue: 'false', descriptionKey: 'components.toggle-switch.api.value' },
  { name: 'trueValue', type: 'unknown', defaultValue: 'true', descriptionKey: 'components.checkbox.api.trueValue' },
  { name: 'falseValue', type: 'unknown', defaultValue: 'false', descriptionKey: 'components.checkbox.api.falseValue' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.toggle-switch.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.readonly' },
  { name: 'controlled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.toggle-switch.api.controlled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const toggleSwitchEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: ToggleSwitchChangeEvent<TValue>', descriptionKey: 'components.toggle-switch.emitters.onChange' },
];

// ---------------------------------------------------------------------------
// toggle-button
// ---------------------------------------------------------------------------

export const toggleButtonApi: ComponentApiProp[] = [
  { name: 'value', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.toggle-button.api.value' },
  { name: 'onLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.toggle-button.api.onLabel' },
  { name: 'offLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.toggle-button.api.offLabel' },
  { name: 'onIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.onIcon' },
  { name: 'offIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.offIcon' },
  { name: 'iconPos', type: '\'left\' | \'right\'', defaultValue: '\'left\'', descriptionKey: 'components.toggle-button.api.iconPos' },
  { name: 'allowEmpty', type: 'boolean | undefined', defaultValue: 'true', descriptionKey: 'components.toggle-button.api.allowEmpty' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'size', type: '\'small\' | \'large\' | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.size' },
  { name: 'fluid', type: 'boolean | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.fluid' },
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'tabindex', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const toggleButtonEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: ToggleButtonChangeEvent', descriptionKey: 'components.toggle-button.emitters.onChange' },
];

// ---------------------------------------------------------------------------
// rating
// ---------------------------------------------------------------------------

export const ratingApi: ComponentApiProp[] = [
  { name: 'value', type: 'number | null', defaultValue: 'null', descriptionKey: 'components.rating.api.value' },
  { name: 'stars', type: 'number', defaultValue: '5', descriptionKey: 'components.rating.api.stars' },
  { name: 'allowHalf', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.rating.api.allowHalf' },
  { name: 'orientation', type: '\'horizontal\' | \'vertical\'', defaultValue: '\'horizontal\'', descriptionKey: 'components.rating.api.orientation' },
  { name: 'onIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.onIcon' },
  { name: 'offIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.offIcon' },
  { name: 'iconOnClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.rating.api.iconOnClass' },
  { name: 'iconOffClass', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.rating.api.iconOffClass' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.rating.api.readonly' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const ratingEmitters: ComponentApiEmitter[] = [
  { name: 'onRate', parameters: 'event: RatingRateEvent', descriptionKey: 'components.rating.emitters.onRate' },
  { name: 'onFocus', parameters: 'event: FocusEvent', descriptionKey: 'components.rating.emitters.onFocus' },
  { name: 'onBlur', parameters: 'event: FocusEvent', descriptionKey: 'components.rating.emitters.onBlur' },
];

// ---------------------------------------------------------------------------
// slider
// ---------------------------------------------------------------------------

export const sliderApi: ComponentApiProp[] = [
  { name: 'value', type: 'number | readonly [number, number]', defaultValue: '0', descriptionKey: 'components.slider.api.value' },
  { name: 'min', type: 'number', defaultValue: '0', descriptionKey: 'components.slider.api.min' },
  { name: 'max', type: 'number', defaultValue: '100', descriptionKey: 'components.slider.api.max' },
  { name: 'step', type: 'number', defaultValue: '1', descriptionKey: 'components.slider.api.step' },
  { name: 'orientation', type: '\'horizontal\' | \'vertical\'', defaultValue: '\'horizontal\'', descriptionKey: 'components.slider.api.orientation' },
  { name: 'range', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.slider.api.range' },
  { name: 'minStepsBetweenHandles', type: 'number', defaultValue: '0', descriptionKey: 'components.slider.api.minStepsBetweenHandles' },
  { name: 'disabledMinHandle', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.slider.api.disabledMinHandle' },
  { name: 'disabledMaxHandle', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.slider.api.disabledMaxHandle' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'tabindex', type: 'number', defaultValue: '0', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'autofocus', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.autofocus' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const sliderEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'event: SliderChangeEvent', descriptionKey: 'components.slider.emitters.onChange' },
  { name: 'onSlideEnd', parameters: 'event: SliderSlideEndEvent', descriptionKey: 'components.slider.emitters.onSlideEnd' },
];

// ---------------------------------------------------------------------------
// knob
// ---------------------------------------------------------------------------

export const knobApi: ComponentApiProp[] = [
  { name: 'value', type: 'number', defaultValue: '0', descriptionKey: 'components.knob.api.value' },
  { name: 'min', type: 'number', defaultValue: '0', descriptionKey: 'components.slider.api.min' },
  { name: 'max', type: 'number', defaultValue: '100', descriptionKey: 'components.slider.api.max' },
  { name: 'step', type: 'number', defaultValue: '1', descriptionKey: 'components.knob.api.step' },
  { name: 'size', type: 'number', defaultValue: '80', descriptionKey: 'components.shared.api.size' },
  { name: 'strokeWidth', type: 'number', defaultValue: '8', descriptionKey: 'components.knob.api.strokeWidth' },
  { name: 'valueColor', type: 'string', defaultValue: '\'var(--primary)\'', descriptionKey: 'components.knob.api.valueColor' },
  { name: 'rangeColor', type: 'string', defaultValue: '\'var(--muted)\'', descriptionKey: 'components.knob.api.rangeColor' },
  { name: 'textColor', type: 'string', defaultValue: '\'var(--foreground)\'', descriptionKey: 'components.knob.api.textColor' },
  { name: 'valueTemplate', type: 'string', defaultValue: '\'{value}\'', descriptionKey: 'components.knob.api.valueTemplate' },
  { name: 'showValue', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.knob.api.showValue' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'readonly', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.knob.api.readonly' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.name' },
  { name: 'tabindex', type: 'number', defaultValue: '0', descriptionKey: 'components.shared.api.tabindex' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const knobEmitters: ComponentApiEmitter[] = [
  { name: 'onChange', parameters: 'value: number', descriptionKey: 'components.knob.emitters.onChange' },
];

// ---------------------------------------------------------------------------
// file-upload
// ---------------------------------------------------------------------------

export const fileUploadApi: ComponentApiProp[] = [
  { name: 'files', type: 'readonly File[]', defaultValue: '[]', descriptionKey: 'components.file-upload.api.files' },
  { name: 'uploadedFiles', type: 'readonly File[]', defaultValue: '[]', descriptionKey: 'components.file-upload.api.uploadedFiles' },
  { name: 'mode', type: '\'advanced\' | \'basic\'', defaultValue: '\'advanced\'', descriptionKey: 'components.file-upload.api.mode' },
  { name: 'url', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.url' },
  { name: 'method', type: '\'post\' | \'put\'', defaultValue: '\'post\'', descriptionKey: 'components.file-upload.api.method' },
  { name: 'name', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.name' },
  { name: 'headers', type: 'Readonly<Record<string, string>> | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.headers' },
  { name: 'withCredentials', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.file-upload.api.withCredentials' },
  { name: 'customUpload', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.file-upload.api.customUpload' },
  { name: 'auto', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.file-upload.api.auto' },
  { name: 'multiple', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.multiple' },
  { name: 'accept', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.file-upload.api.accept' },
  { name: 'maxFileSize', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.maxFileSize' },
  { name: 'fileLimit', type: 'number | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.fileLimit' },
  { name: 'previewWidth', type: 'number', defaultValue: '50', descriptionKey: 'components.file-upload.api.previewWidth' },
  { name: 'chooseLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.chooseLabel' },
  { name: 'uploadLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.uploadLabel' },
  { name: 'cancelLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.cancelLabel' },
  { name: 'chooseIcon', type: 'string | undefined', defaultValue: '\'plus\'', descriptionKey: 'components.file-upload.api.chooseIcon' },
  { name: 'uploadIcon', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.uploadIcon' },
  { name: 'cancelIcon', type: 'string | undefined', defaultValue: '\'times\'', descriptionKey: 'components.file-upload.api.cancelIcon' },
  { name: 'showUploadButton', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.file-upload.api.showUploadButton' },
  { name: 'showCancelButton', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.file-upload.api.showCancelButton' },
  { name: 'showFileLabel', type: 'boolean', defaultValue: 'true', descriptionKey: 'components.file-upload.api.showFileLabel' },
  { name: 'chooseButtonProps', type: 'ButtonProps | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.chooseButtonProps' },
  { name: 'uploadButtonProps', type: 'ButtonProps | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.uploadButtonProps' },
  { name: 'cancelButtonProps', type: 'ButtonProps | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.cancelButtonProps' },
  { name: 'invalidFileSizeMessageSummary', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileSizeMessageSummary' },
  { name: 'invalidFileSizeMessageDetail', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileSizeMessageDetail' },
  { name: 'invalidFileTypeMessageSummary', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileTypeMessageSummary' },
  { name: 'invalidFileTypeMessageDetail', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileTypeMessageDetail' },
  { name: 'invalidFileLimitMessageSummary', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileLimitMessageSummary' },
  { name: 'invalidFileLimitMessageDetail', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.file-upload.api.invalidFileLimitMessageDetail' },
  { name: 'label', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.label' },
  { name: 'helpText', type: 'string', defaultValue: '\'\'', descriptionKey: 'components.shared.api.helpText' },
  sharedInvalidText,
  sharedShowInvalidText,
  { name: 'inputId', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.inputId' },
  { name: 'disabled', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.disabled' },
  { name: 'required', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.required' },
  { name: 'invalid', type: 'boolean', defaultValue: 'false', descriptionKey: 'components.shared.api.invalid' },
  { name: 'ariaLabel', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabel' },
  { name: 'ariaLabelledBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaLabelledBy' },
  { name: 'ariaDescribedBy', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.shared.api.ariaDescribedBy' },
];

export const fileUploadEmitters: ComponentApiEmitter[] = [
  { name: 'onSelect', parameters: 'event: FileSelectEvent', descriptionKey: 'components.file-upload.emitters.onSelect' },
  { name: 'onRemove', parameters: 'event: FileRemoveEvent', descriptionKey: 'components.file-upload.emitters.onRemove' },
  { name: 'onRemoveUploadedFile', parameters: 'event: FileRemoveUploadedEvent', descriptionKey: 'components.file-upload.emitters.onRemoveUploadedFile' },
  { name: 'onClear', parameters: '—', descriptionKey: 'components.file-upload.emitters.onClear' },
  { name: 'onBeforeUpload', parameters: 'event: FileBeforeUploadEvent', descriptionKey: 'components.file-upload.emitters.onBeforeUpload' },
  { name: 'onSend', parameters: 'event: FileSendEvent', descriptionKey: 'components.file-upload.emitters.onSend' },
  { name: 'onProgress', parameters: 'event: FileProgressEvent', descriptionKey: 'components.file-upload.emitters.onProgress' },
  { name: 'onUpload', parameters: 'event: FileUploadEvent', descriptionKey: 'components.file-upload.emitters.onUpload' },
  { name: 'onError', parameters: 'event: FileUploadErrorEvent', descriptionKey: 'components.file-upload.emitters.onError' },
  { name: 'uploadHandler', parameters: 'event: FileUploadHandlerEvent', descriptionKey: 'components.file-upload.emitters.uploadHandler' },
  { name: 'onImageError', parameters: 'event: Event', descriptionKey: 'components.file-upload.emitters.onImageError' },
];
