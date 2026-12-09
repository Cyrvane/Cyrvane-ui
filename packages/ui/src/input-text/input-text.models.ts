import { type InputSize, type InputVariant } from '../utils/models';

export type InputTextType =
  | 'text'
  | 'email'
  | 'search'
  | 'tel'
  | 'url'
  | 'password'
  | 'number'
  | (string & {});

export type { InputSize as InputTextSize, InputVariant as InputTextVariant };
