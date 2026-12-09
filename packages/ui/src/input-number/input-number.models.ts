import { type InputSize, type InputVariant } from '../utils/models';

export type InputNumberMode = 'decimal' | 'currency' | 'percent' | 'unit';
export type InputNumberButtonLayout = 'stacked' | 'horizontal' | 'vertical';
export type InputNumberLocaleMatcher = 'lookup' | 'best fit';
export type InputNumberCurrencyDisplay = 'symbol' | 'narrowSymbol' | 'code' | 'name';

export interface InputNumberInputEvent {
  originalEvent: Event;
  value: number | null;
  formattedValue: string;
}

export type { InputSize as InputNumberSize, InputVariant as InputNumberVariant };
