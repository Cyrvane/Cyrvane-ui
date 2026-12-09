import {
  type InputSize,
  type InputVariant,
  type MotionOptions,
  type CyrAppendToTarget,
} from '../utils/models';

export type DatePickerSelectionMode = 'single' | 'multiple' | 'range';
export type DatePickerView = 'date' | 'month' | 'year';
export type DatePickerIconDisplay = 'input' | 'button';
export type DatePickerHourFormat = '12' | '24';
export type DatePickerDataType = 'date' | 'string';

export interface DatePickerResponsiveOptions {
  breakpoint: string;
  numMonths: number;
}

export interface DatePickerMonthChangeEvent {
  month: number;
  year: number;
}

export interface DatePickerYearChangeEvent {
  month?: number;
  year: number;
}


export interface DatePickerDateMeta {
  day: number;
  month: number;
  year: number;
  today: boolean;
  selectable: boolean;
  otherMonth: boolean;
}

export interface DatePickerDateTemplateContext {
  $implicit: DatePickerDateMeta;
}

export interface DatePickerDisabledDateTemplateContext {
  $implicit: DatePickerDateMeta;
}

export interface DatePickerDecadeTemplateContext {
  $implicit: readonly number[];
}

export interface DatePickerInputIconTemplateContext {
  clickCallback: (event: Event) => void;
}

export interface DatePickerButtonBarTemplateContext {
  todayCallback: (event: Event) => void;
  clearCallback: (event: Event) => void;
}

export type {
  InputSize as DatePickerSize,
  InputVariant as DatePickerVariant,
  MotionOptions as DatePickerMotionOptions,
  CyrAppendToTarget as DatePickerAppendTo,
};
