export interface SliderChangeEvent {
  originalEvent: Event;
  value: number | readonly [number, number];
}

export interface SliderSlideEndEvent {
  originalEvent: Event;
  value: number | readonly [number, number];
}

export type SliderOrientation = 'horizontal' | 'vertical';
export type SliderValue = number | readonly [number, number];
