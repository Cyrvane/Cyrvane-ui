import {
  ConfirmEventType,
  type ConfirmButtonProps,
  type Confirmation,
} from '../confirm-dialog/confirm-dialog.models';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';

export type ConfirmPopupDefaultFocus = 'accept' | 'reject' | 'none';

export interface ConfirmPopupContentTemplateContext {
  $implicit: Confirmation;
}

export interface ConfirmPopupHeadlessTemplateContext {
  $implicit: Confirmation;
  onAccept: () => void;
  onReject: () => void;
}

export {
  ConfirmEventType,
  type ConfirmButtonProps,
  type Confirmation,
  type MotionOptions as ConfirmPopupMotionOptions,
  type CyrAppendToTarget as ConfirmPopupAppendTo,
};
