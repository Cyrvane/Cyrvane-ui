import { type InputSize, type InputVariant } from '../utils/models';

export interface RadioButtonClickEvent<TValue = string> {
  originalEvent: Event;
  value: TValue | boolean | undefined;
}

/** Layout of the options of a radio group. */
export type RadioGroupOrientation = 'vertical' | 'horizontal';

export type { InputSize as RadioButtonSize, InputVariant as RadioButtonVariant };
