import { type CyrButtonSeverity } from '../utils/models';

export type CyrButtonBaseVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'link';

export type ButtonVariant = CyrButtonBaseVariant | 'outlined' | 'text';

export type CyrButtonBaseSize = 'sm' | 'md' | 'lg' | 'icon';

export type ButtonSize = CyrButtonBaseSize | 'small' | 'large';

export type ButtonIconPosition = 'left' | 'right' | 'top' | 'bottom';

export type ButtonBadgeSeverity =
  | 'secondary'
  | 'info'
  | 'success'
  | 'warn'
  | 'danger'
  | 'contrast';

export type ButtonSeverity = CyrButtonSeverity;

export interface ButtonIconTemplateContext {
  class: string;
}

export interface ButtonLoadingIconTemplateContext {
  class: string;
}

export interface ButtonProps {
  type?: 'button' | 'submit' | 'reset';
  label?: string;
  icon?: string;
  iconPos?: ButtonIconPosition;
  badge?: string;
  badgeSeverity?: ButtonBadgeSeverity | null;
  severity?: ButtonSeverity | null;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  raised?: boolean;
  rounded?: boolean;
  text?: boolean;
  plain?: boolean;
  outlined?: boolean;
  link?: boolean;
  loading?: boolean;
  loadingIcon?: string;
  tabindex?: number;
  ariaLabel?: string;
  autofocus?: boolean;
  fluid?: boolean;
  iconOnly?: boolean;
  buttonClass?: string;
}
