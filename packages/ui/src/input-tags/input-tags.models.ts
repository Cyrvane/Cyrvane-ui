import { type InputSize, type InputVariant } from '../utils/models';

export interface InputTagsCompleteEvent {
  originalEvent: Event;
  query: string;
}

export interface InputTagsSelectEvent<TOption = unknown> {
  originalEvent: Event;
  value: TOption;
}

export type InputTagsOptionAccessor<TOption, TResult> = string | ((item: TOption) => TResult);

export type { InputSize as InputTagsSize, InputVariant as InputTagsVariant };
