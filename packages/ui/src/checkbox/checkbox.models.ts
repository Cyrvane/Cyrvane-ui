import { type FormControl } from '@angular/forms';
import { type InputSize, type InputVariant } from '../utils/models';

export interface CheckboxChangeEvent<TValue = boolean> {
  checked: TValue;
  originalEvent?: Event;
}

export interface CheckboxIconTemplateContext {
  checked: boolean;
  indeterminate: boolean;
  class: string;
}

/** Layout of the items of a checkbox group. */
export type CheckboxGroupOrientation = 'vertical' | 'horizontal';

export type CheckboxFormControl<TValue = boolean> = FormControl<TValue>;

export type { InputSize as CheckboxSize, InputVariant as CheckboxVariant };
