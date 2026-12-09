import { EventEmitter } from '@angular/core';
import { type CyrButtonSize, type CyrButtonVariant } from '../button/button.component';
import { type CyrDialogPosition } from '../dialog/dialog.component';
import { type MotionOptions, type CyrButtonSeverity } from '../utils/models';

export type { MotionOptions };

export enum ConfirmEventType {
  ACCEPT = 0,
  REJECT = 1,
  CANCEL = 2,
}

export type ConfirmDialogDefaultFocus = 'accept' | 'reject' | 'close' | 'none';

export type ConfirmButtonSeverity = CyrButtonSeverity;

export interface ConfirmButtonProps {
  label?: string;
  icon?: string;
  severity?: ConfirmButtonSeverity;
  variant?: CyrButtonVariant;
  outlined?: boolean;
  text?: boolean;
  link?: boolean;
  size?: CyrButtonSize;
  disabled?: boolean;
  buttonClass?: string;
  ariaLabel?: string;
}

export interface Confirmation {
  message?: string;
  key?: string;
  icon?: string;
  header?: string;
  accept?: () => void;
  reject?: (type?: ConfirmEventType) => void;
  acceptLabel?: string;
  rejectLabel?: string;
  acceptIcon?: string;
  rejectIcon?: string;
  acceptAriaLabel?: string;
  rejectAriaLabel?: string;
  closeAriaLabel?: string;
  acceptVisible?: boolean;
  rejectVisible?: boolean;
  blockScroll?: boolean;
  closeOnEscape?: boolean;
  dismissableMask?: boolean;
  defaultFocus?: ConfirmDialogDefaultFocus;
  acceptButtonClass?: string;
  rejectButtonClass?: string;
  target?: EventTarget;
  acceptEvent?: EventEmitter<void>;
  rejectEvent?: EventEmitter<ConfirmEventType>;
  acceptButtonProps?: ConfirmButtonProps;
  rejectButtonProps?: ConfirmButtonProps;
  closeButtonProps?: ConfirmButtonProps;
  closable?: boolean;
  position?: CyrDialogPosition;
  modal?: boolean;
}

export interface ConfirmDialogMessageTemplateContext {
  $implicit: Confirmation | null | undefined;
}

export interface ConfirmDialogHeadlessTemplateContext {
  $implicit: Confirmation | null | undefined;
  onAccept: () => void;
  onReject: () => void;
}
