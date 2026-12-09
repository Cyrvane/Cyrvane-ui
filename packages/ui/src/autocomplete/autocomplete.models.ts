import {
  type InputSize,
  type InputVariant,
  type MotionOptions,
  type OverlayOptions,
  type ScrollerOptions,
  type CyrAppendToTarget,
} from '../utils/models';

export type AutoCompleteDropdownMode = 'blank' | 'current';

export type AutoCompleteOptionAccessor<TOption = unknown, TResult = string> =
  | string
  | ((item: TOption) => TResult);

export interface AutoCompleteCompleteEvent {
  originalEvent: Event;
  query: string;
}

export interface AutoCompleteSelectEvent<TOption = unknown> {
  originalEvent: Event;
  value: TOption;
}

export interface AutoCompleteUnselectEvent<TOption = unknown> {
  originalEvent: Event;
  value: TOption;
}

export interface AutoCompleteAddEvent {
  originalEvent: Event;
  value: string;
}

export interface AutoCompleteDropdownClickEvent {
  originalEvent: Event;
  query: string;
}

export interface AutoCompleteLazyLoadEvent {
  first: number;
  last: number;
}

export interface AutoCompleteItemTemplateContext<TOption = unknown> {
  $implicit: TOption;
  index: number;
}

export interface AutoCompleteSelectedItemTemplateContext<TItem = unknown> {
  $implicit: TItem;
}

export interface AutoCompleteGroupTemplateContext<TGroup = unknown> {
  $implicit: TGroup;
}

export interface AutoCompleteLoaderTemplateContext {
  options: ScrollerOptions | undefined;
}

export interface AutoCompleteRemoveIconTemplateContext {
  removeCallback: (event: Event, index: number) => void;
  index: number;
  class: string;
}

export type {
  InputSize as AutoCompleteSize,
  InputVariant as AutoCompleteVariant,
  MotionOptions as AutoCompleteMotionOptions,
  OverlayOptions as AutoCompleteOverlayOptions,
  ScrollerOptions as AutoCompleteScrollerOptions,
  CyrAppendToTarget as AutoCompleteAppendTo,
};
