import { type InputSize, type InputVariant } from '../utils/models';

export interface RadioButtonClickEvent<TValue = string> {
  originalEvent: Event;
  value: TValue | boolean | undefined;
}

/** Payload of the radio group's onChange. */
export interface RadioGroupChangeEvent<TValue = string> {
  /** Value of the option the user picked. */
  value: TValue;
  originalEvent: Event | undefined;
}

/** Layout of the options of a radio group. */
export type RadioGroupOrientation = 'vertical' | 'horizontal';

export type { InputSize as RadioButtonSize, InputVariant as RadioButtonVariant };
