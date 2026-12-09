export type InputMaskTokenKind = 'digit' | 'letter' | 'alphanumeric' | 'literal';

export interface InputMaskToken {
  kind: InputMaskTokenKind;
  literal: string;
  /** The position is after `?`: it does not need to be filled. */
  optional: boolean;
}

export interface InputMaskCompleteEvent {
  /** Field text with the mask's literals. */
  value: string;
  /** Only the typed characters, without literals. */
  unmaskedValue: string;
}
