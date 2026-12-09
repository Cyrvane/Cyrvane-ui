export interface MultiSelectChangeEvent<TValue = unknown> {
  originalEvent: Event;
  value: readonly TValue[];
}

export interface MultiSelectRemoveEvent<TValue = unknown> {
  originalEvent: Event;
  /** Resulting selection. */
  value: readonly TValue[];
  /** Removed value. */
  removed: TValue;
}

export interface MultiSelectSelectAllChangeEvent {
  originalEvent: Event;
  checked: boolean;
}

export interface MultiSelectSelectedItemsTemplateContext<TOption = unknown> {
  $implicit: readonly TOption[];
  removeChip: (option: TOption, event?: Event) => void;
}

export interface MultiSelectHeaderCheckboxIconTemplateContext {
  checked: boolean;
  partialSelected: boolean;
  class: string;
}

export interface MultiSelectCheckboxIconTemplateContext {
  checked: boolean;
  class: string;
}
