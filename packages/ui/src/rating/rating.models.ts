export interface RatingRateEvent {
  originalEvent: Event;
  value: number;
}

export interface RatingIconTemplateContext {
  value: number;
  index: number;
  active: boolean;
}

export type RatingOrientation = 'horizontal' | 'vertical';
