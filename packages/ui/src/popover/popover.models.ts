import { type ElementRef } from '@angular/core';
import { type MotionOptions, type CyrAppendToTarget } from '../utils/models';

export type PopoverTarget = HTMLElement | ElementRef<HTMLElement> | EventTarget | null | undefined;

export interface PopoverContentTemplateContext {
  closeCallback: () => void;
}

export type {
  MotionOptions as PopoverMotionOptions,
  CyrAppendToTarget as PopoverAppendTo,
};
