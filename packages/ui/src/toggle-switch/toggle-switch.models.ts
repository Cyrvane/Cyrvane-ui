import { type InputSize } from '../utils/models';

export interface ToggleSwitchChangeEvent<TValue = boolean> {
  originalEvent: Event;
  checked: TValue;
}

export interface ToggleSwitchHandleTemplateContext {
  checked: boolean;
}

export type { InputSize as ToggleSwitchSize };
