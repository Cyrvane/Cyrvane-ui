import { type ButtonProps } from '../button/button.models';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';

export type CyrDialogPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright';

export type DialogPosition = CyrDialogPosition;

export type DialogButtonProps = ButtonProps;

export interface DialogMaximizeEvent {
  maximized: boolean | undefined;
}

export interface DialogHeaderTemplateContext {
  closeCallback: () => void;
  maximizeCallback: () => void;
  maximized: boolean;
}

export interface DialogContentTemplateContext {
  closeCallback: () => void;
  maximizeCallback: () => void;
  maximized: boolean;
}

export interface DialogHeadlessTemplateContext {
  closeCallback: () => void;
  maximizeCallback: () => void;
  maximized: boolean;
}

export type {
  MotionOptions as DialogMotionOptions,
  CyrAppendToTarget as DialogAppendTo,
};
