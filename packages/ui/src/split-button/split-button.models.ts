import { type ButtonIconPosition, type ButtonSeverity, type ButtonSize, type ButtonVariant } from '../button/button.models';
import { type TooltipOptions } from '../tooltip/tooltip.directive';
import { type MenuItem, type MotionOptions, type CyrAppendToTarget } from '../utils/models';

export type SplitButtonIconPosition = Extract<ButtonIconPosition, 'left' | 'right'>;

export type {
  ButtonSeverity as SplitButtonSeverity,
  ButtonSize as SplitButtonSize,
  ButtonVariant as SplitButtonVariant,
  MenuItem as SplitButtonMenuItem,
  MotionOptions as SplitButtonMotionOptions,
  TooltipOptions as SplitButtonTooltipOptions,
  CyrAppendToTarget as SplitButtonAppendTo,
};
