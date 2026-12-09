import { type InputSize, type InputVariant } from '../utils/models';

export interface InputOtpChangeEvent {
  originalEvent: Event;
  value: string;
}

export interface InputOtpInputEvents {
  input: (event: Event) => void;
  keydown: (event: KeyboardEvent) => void;
  focus: (event: FocusEvent) => void;
  blur: (event: FocusEvent) => void;
  paste: (event: ClipboardEvent) => void;
  copy: (event: ClipboardEvent) => void;
  cut: (event: ClipboardEvent) => void;
}

export interface InputOtpInputTemplateContext {
  /** Character shown in the position (a dot when `mask` is active). */
  $implicit: string;
  events: InputOtpInputEvents;
  index: number;
  /** All positions are selected (Ctrl/Cmd + A). */
  selected: boolean;
}

export interface InputOtpSeparatorTemplateContext {
  /** Position of the character before the separator, starting at zero. */
  $implicit: number;
}

export type { InputSize as InputOtpSize, InputVariant as InputOtpVariant };
