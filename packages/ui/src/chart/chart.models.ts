import type { CyrChartCurve } from './chart-scale';

export type { CyrChartCurve } from './chart-scale';

/** How a series is drawn. Every type can be mixed in the same chart. */
export type CyrChartSeriesType = 'line' | 'area' | 'range' | 'bar' | 'waterfall' | 'scatter' | 'candle';

/**
 * One value of a series. A plain number is the `y` value; `null` leaves a gap.
 * - range: `low` and `high`.
 * - waterfall: `y` is the change; `total: true` draws the running total instead.
 * - scatter: `x`, `y` and an optional `size` (bubbles).
 * - candle: `open`, `high`, `low` and `close`.
 */
export interface CyrChartDatum {
  x?: number | Date;
  y?: number | null;
  low?: number;
  high?: number;
  open?: number;
  close?: number;
  size?: number;
  total?: boolean;
  /** Color of this value only. */
  color?: string;
  /** Text that replaces the name of the series in the tooltip, such as the name of a bubble. */
  label?: string;
  /** Extra rows of the tooltip. */
  details?: Readonly<Record<string, string | number>>;
}

export type CyrChartValue = number | null | CyrChartDatum;

export type CyrChartDash = 'solid' | 'dashed' | 'dotted';

export interface CyrChartSeries {
  name: string;
  data: readonly CyrChartValue[];
  /** Default: `line`. */
  type?: CyrChartSeriesType;
  /** CSS color; without it, a color of the palette by position. */
  color?: string;
  /** Y axis of the series. The right axis is drawn only when a series uses it. */
  axis?: 'left' | 'right';
  /** Bars or areas with the same stack are drawn on top of each other. */
  stack?: string;
  /** Line and area shape. Default: `smooth`. */
  curve?: CyrChartCurve;
  dash?: CyrChartDash;
  /** Dots on each value of a line or area. */
  markers?: boolean;
  /** Fill opacity of areas, ranges and bubbles, from 0 to 1. */
  opacity?: number;
  /** Starts hidden; the legend shows it again. */
  hidden?: boolean;
}

export type CyrChartXType = 'category' | 'time' | 'linear';

export type CyrChartFormat = Intl.NumberFormatOptions | ((value: number) => string);

export interface CyrChartXAxis {
  /**
   * `category`: one slot per label. `time`: labels are dates on a continuous scale.
   * `linear`: numbers, for scatter charts. Default: `time` when the labels are dates, else `category`.
   */
  type?: CyrChartXType;
  title?: string;
  min?: number | Date;
  max?: number | Date;
  /** Format of numeric values (linear axis). */
  format?: CyrChartFormat;
  /** Format of the dates in the tooltip header (time axis). */
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Hides the vertical grid lines. Default: hidden on category axes. */
  grid?: boolean;
}

export interface CyrChartYAxis {
  title?: string;
  min?: number;
  max?: number;
  format?: CyrChartFormat;
  /** Number of ticks to aim for. Default: 5. */
  ticks?: number;
  grid?: boolean;
}

/**
 * Notes over the plot:
 * - line: a reference value on an axis, such as a target or a threshold; `tag` turns its label into a tag on the right.
 * - band: a shaded range, such as a phase or a risk zone.
 * - point: a callout at one value.
 */
export type CyrChartAnnotation =
  | {
      type: 'line';
      axis?: 'x' | 'y' | 'y2';
      value: number | Date | string;
      label?: string;
      color?: string;
      dash?: CyrChartDash;
      /** On a value axis, shows the label as a tag at the right edge of the plot, such as the last price. */
      tag?: boolean;
    }
  | { type: 'band'; axis?: 'x' | 'y' | 'y2'; from: number | Date | string; to: number | Date | string; label?: string; color?: string }
  | { type: 'point'; x: number | Date | string; y: number; axis?: 'y' | 'y2'; label: string; detail?: string; color?: string };

export type CyrChartLegendPosition = 'top' | 'bottom' | 'none';

/**
 * How the values of the hovered slot show: `labels` puts one label beside each line or area, at its
 * height; `panel` lists them in one box; `auto` uses labels when every visible series is a line or an area.
 */
export type CyrChartTooltipMode = 'auto' | 'labels' | 'panel';

/** Context of the tooltip template. */
export interface CyrChartTooltipContext {
  /** Header: the label of the slot or the point. */
  $implicit: string;
  rows: readonly CyrChartTooltipRow[];
  index: number;
}

export interface CyrChartTooltipRow {
  name: string;
  color: string;
  value: string;
  raw: CyrChartDatum;
  /** Running total of a waterfall. */
  total?: string;
}

/** Emitted on click on a value. */
export interface CyrChartPointEvent {
  series: CyrChartSeries;
  seriesIndex: number;
  index: number;
  datum: CyrChartDatum;
}

/** Emitted on click on an item of a pie, radar, polar or gauge chart, or Enter on the active one. */
export interface CyrChartItemEvent {
  index: number;
  label: string;
  /** Value of the item; for radar and polar charts, the sum of the visible series. */
  value: number;
}

/** One slice of a pie or donut chart. */
export interface CyrPieSlice {
  label: string;
  value: number;
  /** CSS color; without it, a color of the palette by position. */
  color?: string;
  /** Extra rows of the tooltip. */
  details?: Readonly<Record<string, string | number>>;
}

/** One zone of a gauge, from the end of the previous zone (or the minimum) up to `to`. */
export interface CyrGaugeThreshold {
  to: number;
  color: string;
  /** State shown under the value while it is in this zone. */
  label?: string;
}

/** One color band of a heatmap: the values from the end of the previous band (or the minimum) up to `to`. */
export interface CyrHeatmapRange {
  to: number;
  color: string;
  /** Name of the band in the legend and the tooltip. */
  label?: string;
}

/** One rectangle of a treemap; with children it is a group, and its value is the sum of theirs. */
export interface CyrTreemapNode {
  label: string;
  value?: number;
  /** CSS color; children take the color of their top-level group. */
  color?: string;
  children?: readonly CyrTreemapNode[];
  /** Extra rows of the tooltip. */
  details?: Readonly<Record<string, string | number>>;
}
