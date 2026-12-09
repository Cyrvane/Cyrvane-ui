import { type FilterMatchMode } from '../utils/models';

export interface ListboxChangeEvent<TValue = unknown> {
  originalEvent: Event;
  value: TValue;
}

export interface ListboxItemTemplateContext<TOption = unknown> {
  $implicit: TOption;
  index: number;
  selected: boolean;
  disabled: boolean;
}

export interface ListboxClickEvent<TOption = unknown> {
  originalEvent: Event;
  option: TOption;
  value: unknown;
}

export interface ListboxFilterEvent {
  originalEvent: Event;
  filter: string;
}

export interface ListboxSelectAllChangeEvent {
  originalEvent: Event;
  checked: boolean;
}

export interface ListboxGroupTemplateContext<TGroup = unknown> {
  $implicit: TGroup;
}

export interface ListboxHeaderTemplateContext<TOption = unknown> {
  options: readonly TOption[];
}

export interface ListboxFilterTemplateContext {
  filter: (value: string) => void;
  reset: () => void;
}

export interface ListboxFooterTemplateContext<TOption = unknown> {
  options: readonly TOption[];
}

export interface ListboxCheckIconTemplateContext {
  selected: boolean;
}

export interface ListboxCheckmarkTemplateContext {
  selected: boolean;
}

export type ListboxOptionDisabled<TOption> = string | ((item: TOption) => boolean);
