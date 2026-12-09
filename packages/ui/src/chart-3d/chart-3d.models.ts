import type { CyrChartFormat } from '../chart/chart.models';

/** An axis of a 3D chart. Without min and max, the range is rounded around the data. */
export interface CyrChart3dAxis {
  readonly title?: string;
  readonly min?: number;
  readonly max?: number;
  /** Format of the ticks and of the tooltip values. */
  readonly format?: CyrChartFormat;
}

/** A point of a 3D scatter chart. */
export interface CyrScatter3dPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Relative size: the biggest point of the chart is drawn about twice the base size. */
  readonly size?: number;
  /** Name shown as the title of the tooltip. */
  readonly label?: string;
  /** Extra rows of the tooltip. */
  readonly details?: Readonly<Record<string, string | number>>;
}

export interface CyrScatter3dSeries {
  readonly name: string;
  readonly data: readonly CyrScatter3dPoint[];
  readonly color?: string;
}

/** How the points or bars get their color: by series (or row), or along a ramp by their height. */
export type CyrChart3dColorBy = 'series' | 'value';

/** How a surface is drawn: filled, as a mesh of lines, or both. */
export type CyrSurfaceMode = 'surface' | 'wireframe' | 'both';
