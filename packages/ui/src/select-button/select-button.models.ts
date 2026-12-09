import { type InputSize } from '../utils/models';

export interface SelectButtonOptionClickEvent<TOption = unknown> {
  originalEvent?: Event;
  option?: TOption;
  index?: number;
}

export interface SelectButtonChangeEvent<TValue = unknown> {
  originalEvent?: Event;
  value: TValue;
}

export interface SelectButtonItemTemplateContext<TOption = unknown> {
  $implicit: TOption;
  index: number;
}

export type SelectButtonOptionDisabled<TOption = unknown> =
  | string
  | ((item: TOption) => boolean);

export type { InputSize as SelectButtonSize };
