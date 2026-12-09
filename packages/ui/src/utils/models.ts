import { type ElementRef, type TemplateRef } from '@angular/core';

export interface CyrOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CyrMenuItemCommandEvent {
  originalEvent?: Event;
  item?: CyrMenuItem;
}

export interface CyrMenuItem {
  id?: string;
  label?: string;
  icon?: string;
  command?: (event: CyrMenuItemCommandEvent) => void;
  url?: string;
  target?: string;
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  itemClass?: string;
  ariaLabel?: string;
  badge?: string;
  title?: string;
  items?: readonly CyrMenuItem[];
}

export type MenuItem = CyrMenuItem;
export type MenuItemCommandEvent = CyrMenuItemCommandEvent;

export type CyrSeverity = 'info' | 'success' | 'warning' | 'danger';

export type CyrButtonSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'destructive'
  | 'help'
  | 'primary'
  | 'secondary'
  | 'contrast';

export interface MotionOptions {
  disabled?: boolean;
  duration?: string;
  easing?: string;
  enterClass?: string;
  leaveClass?: string;
}

export type CyrAppendToTarget =
  | HTMLElement
  | ElementRef<HTMLElement>
  | TemplateRef<unknown>
  | 'self'
  | 'body'
  | null
  | undefined;

export type InputVariant = 'outlined' | 'filled';

export type InputSize = 'small' | 'large' | 'sm' | 'md' | 'lg';

export type LabelType = 'static' | 'over' | 'in' | 'on' | 'inset';

/** Side of the field where the decorative icon is shown. */
export type FieldIconPosition = 'left' | 'right';

export type FilterMatchMode =
  | 'startsWith'
  | 'contains'
  | 'notContains'
  | 'endsWith'
  | 'equals'
  | 'notEquals'
  | 'in'
  | 'between'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'is'
  | 'isNot'
  | 'before'
  | 'after'
  | 'dateIs'
  | 'dateIsNot'
  | 'dateBefore'
  | 'dateAfter';

export interface OverlayOptions {
  appendTo?: CyrAppendToTarget;
  autoZIndex?: boolean;
  baseZIndex?: number;
  motionOptions?: MotionOptions;
  overlayClass?: string;
  hideOnEscape?: boolean;
}

export interface ScrollerOptions {
  itemSize?: number;
  lazy?: boolean;
  delay?: number;
  showLoader?: boolean;
}

export const cyrStyles = ['quartz', 'steel', 'clay', 'basalt', 'carbon', 'pearl', 'concrete', 'linen'] as const;

export type CyrStyle = (typeof cyrStyles)[number];
