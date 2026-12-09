import { type ColorChannels } from '../color/cyr-color';

export type InputColorMode = 'inline' | 'popover';

export type InputColorFormat = 'hsba' | 'hsla' | 'rgba' | 'hexa' | 'oklch';

export interface ColorInstance {
  channels: ColorChannels;
  formatted: string;
}

export interface ColorValueChangeEvent {
  color: ColorInstance;
  originalEvent?: Event;
}
