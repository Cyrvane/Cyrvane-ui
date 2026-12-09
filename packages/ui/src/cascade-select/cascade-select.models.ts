import { type CyrOption } from '../utils/models';

export interface CascadeSelectChangeEvent<TValue = unknown> {
  originalEvent: Event;
  value: TValue | null;
}

export interface CascadeSelectOptionTemplateContext<TOption = unknown> {
  $implicit: TOption;
}
