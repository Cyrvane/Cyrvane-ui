/** Format of the value: a PNG image or an SVG drawing, both as data URLs. */
export type SignaturePadFormat = 'png' | 'svg';

/** A point of a stroke, in pixels of the drawing area as it was when the stroke began. */
export interface SignaturePadPoint {
  x: number;
  y: number;
  /** Pen pressure from 0 to 1; 0.5 for mouse and touch. */
  pressure: number;
}

export interface SignaturePadStroke {
  points: readonly SignaturePadPoint[];
  /** Width of the drawing area when the stroke was drawn, to scale it when the area changes size. */
  baseWidth: number;
}
