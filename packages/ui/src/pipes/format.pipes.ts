import { Pipe, inject, type PipeTransform } from '@angular/core';
import { CyrI18n } from '../utils/i18n';

type DateInput = Date | string | number | null | undefined;

function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
];

/**
 * Time from now in words, such as "3 days ago" or "in 2 hours", in the locale of the
 * library. It is pure: it does not tick, so the text holds until the value changes.
 */
export function cyrFormatRelativeTime(value: DateInput, locale?: string, now = Date.now()): string {
  const date = toDate(value);
  if (date === null) {
    return '';
  }
  const seconds = Math.round((date.getTime() - now) / 1000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size || unit === 'second') {
      return format.format(Math.round(seconds / size), unit);
    }
  }
  return '';
}

/** Bytes as a readable size: `1.5 MB`, or `1.4 MiB` with `binary`. */
export function cyrFormatFileSize(bytes: number | null | undefined, decimals = 1, binary = false, locale?: string): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) {
    return '';
  }
  const base = binary ? 1024 : 1000;
  const units = binary ? ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'] : ['B', 'kB', 'MB', 'GB', 'TB', 'PB'];
  let size = Math.abs(bytes);
  let index = 0;
  while (size >= base && index < units.length - 1) {
    size /= base;
    index++;
  }
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: index === 0 ? 0 : decimals }).format(
    Math.sign(bytes) * size,
  );
  return `${number} ${units[index]}`;
}

/** `'2 days ago'`, `'in 3 hours'`: time from now in words. */
@Pipe({ name: 'cyrRelativeTime' })
export class CyrRelativeTimePipe implements PipeTransform {
  private readonly i18n = inject(CyrI18n);

  transform(value: DateInput, locale?: string): string {
    return cyrFormatRelativeTime(value, locale ?? this.i18n.locale());
  }
}

/** Number with the separators of the locale, and optional fixed decimals or a compact form. */
@Pipe({ name: 'cyrNumber' })
export class CyrNumberPipe implements PipeTransform {
  private readonly i18n = inject(CyrI18n);

  transform(value: number | null | undefined, options: Intl.NumberFormatOptions = {}, locale?: string): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '';
    }
    return new Intl.NumberFormat(locale ?? this.i18n.locale(), options).format(value);
  }
}

/** Amount of money in a currency, such as `'USD'` or `'EUR'`, with the format of the locale. */
@Pipe({ name: 'cyrCurrency' })
export class CyrCurrencyPipe implements PipeTransform {
  private readonly i18n = inject(CyrI18n);

  transform(
    value: number | null | undefined,
    currency: string,
    display: 'symbol' | 'narrowSymbol' | 'code' | 'name' = 'symbol',
    locale?: string,
  ): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '';
    }
    return new Intl.NumberFormat(locale ?? this.i18n.locale(), { style: 'currency', currency, currencyDisplay: display }).format(
      value,
    );
  }
}

/** Bytes as a readable size, such as `'1.5 MB'`. */
@Pipe({ name: 'cyrFileSize' })
export class CyrFileSizePipe implements PipeTransform {
  private readonly i18n = inject(CyrI18n);

  transform(bytes: number | null | undefined, decimals = 1, binary = false): string {
    return cyrFormatFileSize(bytes, decimals, binary, this.i18n.locale());
  }
}
