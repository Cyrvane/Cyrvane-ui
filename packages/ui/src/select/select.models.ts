import { type CyrTooltipPosition } from '../tooltip/tooltip.directive';
import {
  type FilterMatchMode,
  type InputSize,
  type InputVariant,
  type MotionOptions,
  type OverlayOptions,
  type ScrollerOptions,
  type CyrAppendToTarget,
} from '../utils/models';

export type SelectOptionDisabled<TOption = unknown> =
  | string
  | ((item: TOption) => boolean);

export interface SelectChangeEvent<TValue = unknown> {
  originalEvent: Event;
  value: TValue;
}

export interface SelectFilterEvent {
  originalEvent: Event;
  filter: string;
}

export interface SelectLazyLoadEvent {
  first: number;
  last: number;
}

export interface SelectFilterCallbackOptions {
  filter: (value?: string) => void;
  reset: () => void;
}

export interface SelectItemTemplateContext<TOption = unknown> {
  $implicit: TOption;
  selected: boolean;
  disabled: boolean;
  index: number;
}

export interface SelectGroupTemplateContext<TGroup = unknown> {
  $implicit: TGroup;
}

export interface SelectSelectedItemTemplateContext<TOption = unknown> {
  $implicit: TOption;
}

export interface SelectHeaderTemplateContext<TOption = unknown> {
  $implicit: readonly TOption[];
  options: readonly TOption[];
}

export interface SelectFilterTemplateContext {
  options: SelectFilterCallbackOptions;
}

export interface SelectLoaderTemplateContext {
  options: ScrollerOptions | undefined;
}

export interface SelectIconTemplateContext {
  class: string;
}

export type {
  FilterMatchMode as SelectFilterMatchMode,
  InputSize as SelectSize,
  InputVariant as SelectVariant,
  MotionOptions as SelectMotionOptions,
  OverlayOptions as SelectOverlayOptions,
  ScrollerOptions as SelectScrollerOptions,
  CyrAppendToTarget as SelectAppendTo,
  CyrTooltipPosition as SelectTooltipPosition,
};
