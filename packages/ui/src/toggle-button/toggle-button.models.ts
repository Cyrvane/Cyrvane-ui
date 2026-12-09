import { type InputSize } from '../utils/models';

export type ToggleButtonIconPosition = 'left' | 'right';

export interface ToggleButtonChangeEvent {
  originalEvent: Event;
  checked: boolean;
}

export interface ToggleButtonIconTemplateContext {
  $implicit: boolean;
  class: string;
}

export interface ToggleButtonContentTemplateContext {
  $implicit: boolean;
}

export type { InputSize as ToggleButtonSize };
