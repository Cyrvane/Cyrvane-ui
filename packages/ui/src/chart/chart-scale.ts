/** Scales, ticks and paths shared by the charts. No dependencies: everything is computed here. */

/** Maps a numeric domain onto a pixel range. */
export interface CyrLinearScale {
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  (value: number): number;
}

/** A number to draw, or null when there is none: a missing value, or one that is not a number (NaN, Infinity). */
export function finite(value: number | null | undefined): number | null {
  return value !== null && value !== undefined && Number.isFinite(+value) ? +value : null;
}

/** The smallest and the largest of the numbers of a list, or null without any. */
export function extent(values: Iterable<number | null | undefined>): [number, number] | null {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return min <= max ? [min, max] : null;
}

export function linearScale(domain: readonly [number, number], range: readonly [number, number]): CyrLinearScale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  const scale = ((value: number) => r0 + ((value - d0) / span) * (r1 - r0)) as CyrLinearScale;
  return Object.assign(scale, { domain, range });
}

/** A round step close to `span / count`: 1, 2, 2.5 or 5 times a power of ten. */
export function niceStep(span: number, count: number): number {
  const raw = Math.abs(span) / Math.max(1, count);
  if (!Number.isFinite(raw) || raw === 0) {
    return 1;
  }
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const fraction = raw / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

/** Extends the domain to round values and returns the ticks inside it. */
export function niceDomain(min: number, max: number, count = 5): { domain: [number, number]; ticks: number[] } {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] };
  }
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    min -= pad;
    max += pad;
  }
  const step = niceStep(max - min, count);
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  // Rounds away the binary noise of repeated sums (0.1 + 0.2).
  return { domain: [start, end], ticks: stepsBetween(start, end + step / 2, step) };
}

/** Domain of an axis of values. Values that are all zero stand on its base, from 0 to 1, and not in its middle. */
export function valueDomain(min: number, max: number, count = 5): { domain: [number, number]; ticks: number[] } {
  return niceDomain(min, min === 0 && max === 0 ? 1 : max, count);
}

/** Decimals that tell apart the values of an axis whose ticks are `step` apart: two, and more for small steps. */
export function stepDigits(step: number): number {
  return step > 0 && Number.isFinite(step) ? Math.min(20, Math.max(2, 1 - Math.floor(Math.log10(step) + 1e-9))) : 2;
}

/** The decimals for the values of an axis, by the distance between its ticks. */
export function axisDigits(axis: { readonly domain: readonly [number, number]; readonly ticks: readonly number[] }): number {
  const [first, second] = axis.ticks;
  return stepDigits(second === undefined ? (axis.domain[1] - axis.domain[0]) / 5 : second - first);
}

/** Ticks of a domain that is kept as it is (user min and max): round values inside it. */
export function ticksWithin(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return [];
  }
  const step = niceStep(max - min, count);
  return stepsBetween(Math.ceil(min / step) * step, max + step / 1e6, step);
}

/** The most ticks an axis gets, whatever its numbers. */
const MAX_TICKS = 200;

/**
 * The values from `start` to `end`, one step apart. Each one comes from its position, not from a
 * running sum: with very large numbers a sum can stop moving, and the loop would never end.
 */
function stepsBetween(start: number, end: number, step: number): number[] {
  const digits = Math.min(100, Math.max(0, -Math.floor(Math.log10(step)) + 2));
  const ticks: number[] = [];
  for (let index = 0; index < MAX_TICKS; index++) {
    const value = start + index * step;
    if (!(value <= end)) {
      break;
    }
    ticks.push(Number(value.toFixed(digits)));
  }
  return ticks;
}

/**
 * Time of a date, a timestamp or a text, or NaN when it is not one. A text with only a date
 * (2026-01-05, 2026-01 or 2026) is that day here, not midnight in UTC, which is the day before to the west.
 */
export function timeOf(value: unknown): number {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === 'number') {
    return value;
  }
  const text = String(value).trim();
  const day = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(text);
  if (!day) {
    return Date.parse(text);
  }
  const [year, month, date] = [Number(day[1]), Number(day[2] ?? 1) - 1, Number(day[3] ?? 1)];
  const local = new Date(2000, 0, 1);
  local.setFullYear(year, month, date);
  // February 30 is not a date, and must not become March 2.
  return local.getMonth() === month && local.getDate() === date ? local.getTime() : NaN;
}

/** Whether a time can be shown as a date: a Date reaches some 270,000 years to each side. */
export const isTime = (time: number): boolean => Math.abs(time) <= 8.64e15;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type TimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';
const TIME_STEPS: readonly [TimeUnit, number, number][] = [
  ['second', 1, SECOND],
  ['second', 5, 5 * SECOND],
  ['second', 10, 10 * SECOND],
  ['second', 30, 30 * SECOND],
  ['minute', 1, MINUTE],
  ['minute', 5, 5 * MINUTE],
  ['minute', 15, 15 * MINUTE],
  ['minute', 30, 30 * MINUTE],
  ['hour', 1, HOUR],
  ['hour', 3, 3 * HOUR],
  ['hour', 6, 6 * HOUR],
  ['hour', 12, 12 * HOUR],
  ['day', 1, DAY],
  ['day', 2, 2 * DAY],
  ['day', 7, 7 * DAY],
  ['month', 1, 30 * DAY],
  ['month', 3, 91 * DAY],
  ['month', 6, 182 * DAY],
  ['year', 1, 365 * DAY],
];

export interface CyrTimeTicks {
  readonly ticks: number[];
  readonly unit: TimeUnit;
}

/** Ticks at round dates (start of a minute, hour, day, month or year) between two times. */
export function timeTicks(min: number, max: number, count = 6): CyrTimeTicks {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { ticks: [], unit: 'day' };
  }
  const target = (max - min) / Math.max(1, count);
  const [unit, every] = TIME_STEPS.find(([, , ms]) => ms >= target) ?? ['year', Math.max(1, Math.ceil(target / (365 * DAY))), 0];
  const ticks: number[] = [];
  const date = new Date(min);
  // Floors the first date to the unit.
  switch (unit) {
    case 'year':
      date.setMonth(0, 1);
      date.setHours(0, 0, 0, 0);
      date.setFullYear(Math.ceil(date.getFullYear() / every) * every);
      break;
    case 'month':
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      date.setMonth(Math.floor(date.getMonth() / every) * every);
      break;
    case 'day':
      date.setHours(0, 0, 0, 0);
      break;
    case 'hour':
      date.setMinutes(0, 0, 0);
      date.setHours(Math.floor(date.getHours() / every) * every);
      break;
    case 'minute':
      date.setSeconds(0, 0);
      date.setMinutes(Math.floor(date.getMinutes() / every) * every);
      break;
    default:
      date.setMilliseconds(0);
      date.setSeconds(Math.floor(date.getSeconds() / every) * every);
  }
  for (let guard = 0; guard < 400 && date.getTime() <= max; guard++) {
    if (date.getTime() >= min) {
      ticks.push(date.getTime());
    }
    switch (unit) {
      case 'year':
        date.setFullYear(date.getFullYear() + every);
        break;
      case 'month':
        date.setMonth(date.getMonth() + every);
        break;
      case 'day':
        date.setDate(date.getDate() + every);
        break;
      case 'hour':
        date.setHours(date.getHours() + every);
        break;
      case 'minute':
        date.setMinutes(date.getMinutes() + every);
        break;
      default:
        date.setSeconds(date.getSeconds() + every);
    }
  }
  return { ticks, unit };
}

/** Label of a time tick: the year at the start of a year, the month at the start of a month… */
export function timeTickLabel(time: number, unit: TimeUnit, locale: string | undefined): string {
  const date = new Date(time);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(date);
  switch (unit) {
    case 'year':
      return format({ year: 'numeric' });
    case 'month':
      return date.getMonth() === 0 ? format({ year: 'numeric' }) : format({ month: 'short', year: 'numeric' });
    case 'day':
      return format({ month: 'short', day: 'numeric' });
    case 'hour':
    case 'minute':
      return format({ hour: '2-digit', minute: '2-digit' });
    default:
      return format({ hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}

export type CyrChartCurve = 'linear' | 'smooth' | 'step';

/** SVG path through the points; `null` points split the line. */
export function linePath(points: readonly ([number, number] | null)[], curve: CyrChartCurve): string {
  return segments(points)
    .map((segment) => pathOf(segment, curve, true))
    .join('');
}

/** Closed area between an upper and a lower line, for each run of defined points. */
export function areaPath(
  upper: readonly ([number, number] | null)[],
  lower: readonly ([number, number] | null)[],
  curve: CyrChartCurve,
): string {
  let path = '';
  let start = -1;
  for (let i = 0; i <= upper.length; i++) {
    const defined = i < upper.length && upper[i] !== null && lower[i] !== null;
    if (defined && start < 0) {
      start = i;
    } else if (!defined && start >= 0) {
      const top = upper.slice(start, i) as [number, number][];
      const bottom = (lower.slice(start, i) as [number, number][]).slice().reverse();
      path += pathOf(top, curve, true) + pathOf(bottom, curve, false).replace(/^M/, 'L') + 'Z';
      start = -1;
    }
  }
  return path;
}

function segments(points: readonly ([number, number] | null)[]): [number, number][][] {
  const result: [number, number][][] = [];
  let current: [number, number][] = [];
  for (const point of points) {
    if (point === null) {
      if (current.length) {
        result.push(current);
      }
      current = [];
    } else {
      current.push(point);
    }
  }
  if (current.length) {
    result.push(current);
  }
  return result;
}

const round = (value: number) => Math.round(value * 100) / 100;

function pathOf(points: readonly [number, number][], curve: CyrChartCurve, move: boolean): string {
  if (points.length === 0) {
    return '';
  }
  const [x0, y0] = points[0];
  let path = `${move ? 'M' : 'L'}${round(x0)},${round(y0)}`;
  if (points.length === 1) {
    return path;
  }
  if (curve === 'step') {
    for (let i = 1; i < points.length; i++) {
      const middle = (points[i - 1][0] + points[i][0]) / 2;
      path += `H${round(middle)}V${round(points[i][1])}H${round(points[i][0])}`;
    }
    return path;
  }
  if (curve === 'linear' || points.length === 2) {
    for (let i = 1; i < points.length; i++) {
      path += `L${round(points[i][0])},${round(points[i][1])}`;
    }
    return path;
  }
  // Monotone cubic: smooth without going above or below the data between two points.
  const tangents = monotoneTangents(points);
  for (let i = 1; i < points.length; i++) {
    const [xa, ya] = points[i - 1];
    const [xb, yb] = points[i];
    const third = (xb - xa) / 3;
    path +=
      `C${round(xa + third)},${round(ya + tangents[i - 1] * third)} ` +
      `${round(xb - third)},${round(yb - tangents[i] * third)} ${round(xb)},${round(yb)}`;
  }
  return path;
}

function monotoneTangents(points: readonly [number, number][]): number[] {
  const n = points.length;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    slopes.push(dx === 0 ? 0 : (points[i + 1][1] - points[i][1]) / dx);
  }
  const tangents = [slopes[0]];
  for (let i = 1; i < n - 1; i++) {
    tangents.push(slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2);
  }
  tangents.push(slopes[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / slopes[i];
    const b = tangents[i + 1] / slopes[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangents[i] = t * a * slopes[i];
      tangents[i + 1] = t * b * slopes[i];
    }
  }
  return tangents;
}
