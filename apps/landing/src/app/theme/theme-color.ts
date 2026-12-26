/** A color in OKLCH: lightness 0–1, chroma, hue in degrees and opacity 0–1. */
export interface Oklch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly a: number;
}

/** Channels 0–1, gamma encoded. */
interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export type ColorFormat = 'oklch' | 'hex' | 'rgb' | 'hsl';

export const COLOR_FORMATS: readonly ColorFormat[] = ['oklch', 'hex', 'rgb', 'hsl'];

const NUMBER = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)';
const ALPHA = `(?:\\s*[/,]\\s*(${NUMBER}%?))?`;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB = new RegExp(
  `^rgba?\\(\\s*(${NUMBER}%?)[\\s,]+(${NUMBER}%?)[\\s,]+(${NUMBER}%?)${ALPHA}\\s*\\)$`,
  'i',
);
const HSL = new RegExp(
  `^hsla?\\(\\s*(${NUMBER})(?:deg)?[\\s,]+(${NUMBER})%[\\s,]+(${NUMBER})%${ALPHA}\\s*\\)$`,
  'i',
);
/** The three numbers of `hsl()` alone, as some themes keep them: `222 47% 11%`. */
const HSL_CHANNELS = new RegExp(
  `^(${NUMBER})(?:deg)?\\s+(${NUMBER})%\\s+(${NUMBER})%${ALPHA}$`,
  'i',
);
const OKLCH = new RegExp(
  `^oklch\\(\\s*(${NUMBER}%?)\\s+(${NUMBER}%?)\\s+(${NUMBER}|none)(?:deg)?${ALPHA}\\s*\\)$`,
  'i',
);

const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

/** Below this chroma a color is a gray, and its hue means nothing. */
const GRAY = 0.0005;

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/** `50%` as 0.5 (or as `50 * full / 100`), and a plain number as it is. */
function part(text: string, full = 1): number {
  return text.endsWith('%') ? (Number.parseFloat(text) / 100) * full : Number.parseFloat(text);
}

function alpha(text: string | undefined): number {
  return text === undefined ? 1 : clamp(part(text));
}

/**
 * Reads a color written as hex, `rgb()`, `hsl()` or `oklch()`, or `null` when it is anything else. Only
 * these forms pass: a value from a link or a pasted file never reaches the page as raw CSS.
 */
export function parseColor(text: string): Oklch | null {
  const value = text.trim();
  if (value.length > 80) {
    return null;
  }
  if (HEX.test(value)) {
    const digits =
      value.length <= 5
        ? [...value.slice(1)].map((digit) => digit + digit).join('')
        : value.slice(1);
    const channel = (index: number) => Number.parseInt(digits.slice(index, index + 2), 16) / 255;
    return rgbToOklch(
      { r: channel(0), g: channel(2), b: channel(4) },
      digits.length === 8 ? round(channel(6), 3) : 1,
    );
  }
  const rgb = RGB.exec(value);
  if (rgb) {
    const channel = (item: string) => clamp(part(item, 255) / 255);
    return rgbToOklch(
      { r: channel(rgb[1]), g: channel(rgb[2]), b: channel(rgb[3]) },
      alpha(rgb[4]),
    );
  }
  const hsl = HSL.exec(value) ?? HSL_CHANNELS.exec(value);
  if (hsl) {
    const channels = hslToRgb(
      Number(hsl[1]),
      clamp(Number(hsl[2]) / 100),
      clamp(Number(hsl[3]) / 100),
    );
    return rgbToOklch(channels, alpha(hsl[4]));
  }
  const oklch = OKLCH.exec(value);
  if (oklch) {
    const hue = oklch[3].toLowerCase() === 'none' ? 0 : Number(oklch[3]);
    return {
      l: clamp(part(oklch[1])),
      c: clamp(part(oklch[2], 0.4), 0, 0.5),
      h: ((hue % 360) + 360) % 360,
      a: alpha(oklch[4]),
    };
  }
  return null;
}

/**
 * A text that is a color, as CSS can use it, or `null`: what a theme keeps. It stays as it was written,
 * except the bare numbers of `hsl()`, which are not a color on their own.
 */
export function readColor(text: unknown): string | null {
  const color = typeof text === 'string' ? parseColor(text) : null;
  if (typeof text !== 'string' || color === null) {
    return null;
  }
  const value = text.trim();
  return HSL_CHANNELS.test(value) ? formatColor(color, 'hsl') : value;
}

/** Writes a color as CSS. The formats other than `oklch` keep to sRGB. */
export function formatColor(color: Oklch, format: ColorFormat = 'oklch'): string {
  const opacity = color.a < 1 ? ` / ${round(color.a * 100, 1)}%` : '';
  if (format === 'oklch') {
    const gray = color.c < GRAY;
    return `oklch(${round(color.l, 3)} ${gray ? 0 : round(color.c, 4)} ${gray ? 0 : round(color.h, 1)}${opacity})`;
  }
  const { r, g, b } = oklchToRgb(color);
  if (format === 'hex') {
    const byte = (value: number) =>
      Math.round(value * 255)
        .toString(16)
        .padStart(2, '0');
    return `#${byte(r)}${byte(g)}${byte(b)}${color.a < 1 ? byte(color.a) : ''}`;
  }
  if (format === 'rgb') {
    return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)}${opacity})`;
  }
  const { h, s, l } = rgbToHsl({ r, g, b });
  return `hsl(${round(h, 1)} ${round(s * 100, 1)}% ${round(l * 100, 1)}%${opacity})`;
}

/** The same color written in another format; a text that is not a color stays as it is. */
export function convertColor(text: string, format: ColorFormat): string {
  const color = parseColor(text);
  return color === null ? text : formatColor(color, format);
}

/** Contrast of two colors as WCAG measures it, 1 to 21. Transparent ones are laid over `base` first. */
export function contrastRatio(
  text: Oklch,
  background: Oklch,
  base: Oklch = { l: 1, c: 0, h: 0, a: 1 },
): number {
  const under = blend(oklchToRgb(background), background.a, oklchToRgb(base));
  const over = blend(oklchToRgb(text), text.a, under);
  const [light, dark] = [luminance(over), luminance(under)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** A see-through background made of the color itself, over one that is solid. */
export interface OwnBackground {
  readonly alpha: number;
  readonly over: Oklch;
}

/**
 * `color` with the lightness nearest to its own that reaches `ratio` over every background, or `null`
 * when none does. A background can be a soft one made of the color. `prefer` says which
 * way to go; without it, the one that changes the color least.
 */
export function reachContrast(
  color: Oklch,
  backgrounds: readonly (Oklch | OwnBackground)[],
  ratio: number,
  base?: Oklch,
  prefer?: 'lighter' | 'darker',
): Oklch | null {
  const passes = (candidate: Oklch) =>
    backgrounds.every(
      (background) =>
        ('over' in background
          ? contrastRatio(candidate, { ...candidate, a: background.alpha }, background.over)
          : contrastRatio(candidate, background, base)) >= ratio,
    );
  if (passes(color)) {
    return color;
  }
  for (let step = 1; step <= 200; step++) {
    const shift = step * 0.005;
    const options = [
      ...(prefer === 'darker' ? [] : [color.l + shift]),
      ...(prefer === 'lighter' ? [] : [color.l - shift]),
    ].filter((lightness) => lightness >= -0.004 && lightness <= 1.004);
    if (options.length === 0) {
      return null;
    }
    for (const lightness of options) {
      const candidate = toGamut({ ...color, l: clamp(lightness) });
      if (passes(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

/** The same color with less chroma when sRGB cannot show it. */
export function toGamut(color: Oklch): Oklch {
  if (color.l <= 0 || color.l >= 1) {
    return { ...color, c: 0 };
  }
  if (inGamut(toLinear(color))) {
    return color;
  }
  let low = 0;
  let high = color.c;
  for (let step = 0; step < 18; step++) {
    const middle = (low + high) / 2;
    if (inGamut(toLinear({ ...color, c: middle }))) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return { ...color, c: low };
}

function blend(over: Rgb, opacity: number, under: Rgb): Rgb {
  const mix = (a: number, b: number) => a * opacity + b * (1 - opacity);
  return { r: mix(over.r, under.r), g: mix(over.g, under.g), b: mix(over.b, under.b) };
}

function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b);
}

function decode(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function encode(value: number): number {
  return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
}

function inGamut({ r, g, b }: Rgb): boolean {
  return [r, g, b].every((channel) => channel >= -0.0005 && channel <= 1.0005);
}

function toLinear({ l, c, h }: Oklch): Rgb {
  const radians = (h * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const b = c * Math.sin(radians);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: 4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    g: -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    b: -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  };
}

/** Channels past the end of sRGB are cut there, as browsers do on the screen, so that hex is what was seen. */
function oklchToRgb(color: Oklch): Rgb {
  const { r, g, b } = toLinear(color);
  return { r: clamp(encode(clamp(r))), g: clamp(encode(clamp(g))), b: clamp(encode(clamp(b))) };
}

function rgbToOklch(color: Rgb, opacity: number): Oklch {
  const r = decode(color.r);
  const g = decode(color.g);
  const b = decode(color.b);
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const greenRed = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const blueYellow = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  const c = Math.hypot(greenRed, blueYellow);
  const h = c < GRAY ? 0 : ((Math.atan2(blueYellow, greenRed) * 180) / Math.PI + 360) % 360;
  return { l: clamp(l), c: c < GRAY ? 0 : c, h, a: opacity };
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const turn = (((hue % 360) + 360) % 360) / 30;
  const reach = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const position = (offset + turn) % 12;
    return lightness - reach * Math.max(-1, Math.min(position - 3, 9 - position, 1));
  };
  return { r: channel(0), g: channel(8), b: channel(4) };
}

function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (delta < 1e-6) {
    return { h: 0, s: 0, l };
  }
  const sector =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { h: (sector * 60 + 360) % 360, s: delta / (1 - Math.abs(2 * l - 1)), l };
}
