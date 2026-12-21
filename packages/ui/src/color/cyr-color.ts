export interface ColorChannels {
  h: number;
  s: number;
  b: number;
  a: number;
}

export interface ColorRgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

export class CyrColor {
  h = 0;
  s = 0;
  b = 100;
  a = 1;

  channels(): ColorChannels {
    return { h: this.h, s: this.s, b: this.b, a: this.a };
  }

  /** Reads #rgb, #rgba, #rrggbb or #rrggbbaa. Returns false, and changes nothing, when the text is not one. */
  applyHex(value: string): boolean {
    const normalized = value.trim().replace('#', '');
    if (!/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(normalized)) {
      return false;
    }
    let hex = normalized;
    if (normalized.length < 6) {
      hex = [...normalized].map((digit) => digit + digit).join('');
    }
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    let alpha = 1;
    if (hex.length === 8) {
      alpha = Number.parseInt(hex.slice(6, 8), 16) / 255;
    }
    this.applyRgb(r, g, b, alpha);
    return true;
  }

  applyRgb(r: number, g: number, b: number, a = 1): void {
    const red = this.clamp(r, 0, 255) / 255;
    const green = this.clamp(g, 0, 255) / 255;
    const blue = this.clamp(b, 0, 255) / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const delta = max - min;
    let hue = 0;
    if (delta !== 0) {
      if (max === red) {
        hue = ((green - blue) / delta) % 6;
      } else if (max === green) {
        hue = (blue - red) / delta + 2;
      } else {
        hue = (red - green) / delta + 4;
      }
      hue *= 60;
      if (hue < 0) {
        hue += 360;
      }
    }
    this.h = hue;
    if (max === 0) {
      this.s = 0;
    } else {
      this.s = (delta / max) * 100;
    }
    this.b = max * 100;
    this.a = this.clamp(a, 0, 1);
  }

  applyHsb(h: number, s: number, b: number, a = 1): void {
    this.h = this.wrapHue(h);
    this.s = this.clamp(s, 0, 100);
    this.b = this.clamp(b, 0, 100);
    this.a = this.clamp(a, 0, 1);
  }

  rgb(): ColorRgb {
    const hue = this.h / 60;
    const saturation = this.s / 100;
    const brightness = this.b / 100;
    const chroma = brightness * saturation;
    const x = chroma * (1 - Math.abs((hue % 2) - 1));
    const match = brightness - chroma;
    let red = 0;
    let green = 0;
    let blue = 0;
    if (hue >= 0 && hue < 1) {
      red = chroma;
      green = x;
    } else if (hue < 2) {
      red = x;
      green = chroma;
    } else if (hue < 3) {
      green = chroma;
      blue = x;
    } else if (hue < 4) {
      green = x;
      blue = chroma;
    } else if (hue < 5) {
      red = x;
      blue = chroma;
    } else {
      red = chroma;
      blue = x;
    }
    return {
      r: Math.round((red + match) * 255),
      g: Math.round((green + match) * 255),
      b: Math.round((blue + match) * 255),
      a: this.a,
    };
  }

  toHex(includeAlpha = false): string {
    const { r, g, b, a } = this.rgb();
    let hex = `#${this.byte(r)}${this.byte(g)}${this.byte(b)}`;
    if (includeAlpha) {
      hex += this.byte(Math.round(a * 255));
    }
    return hex;
  }

  toRgb(includeAlpha = false): string {
    const { r, g, b, a } = this.rgb();
    if (includeAlpha) {
      return `rgba(${r}, ${g}, ${b}, ${this.round(a)})`;
    }
    return `rgb(${r}, ${g}, ${b})`;
  }

  toHsb(includeAlpha = false): string {
    const hue = Math.round(this.h);
    const saturation = Math.round(this.s);
    const brightness = Math.round(this.b);
    if (includeAlpha) {
      return `hsba(${hue}, ${saturation}%, ${brightness}%, ${this.round(this.a)})`;
    }
    return `hsb(${hue}, ${saturation}%, ${brightness}%)`;
  }

  toHsl(includeAlpha = false): string {
    const lightness = this.b * (1 - this.s / 200);
    let saturation = 0;
    if (lightness !== 0 && lightness !== 100) {
      saturation = (this.b - lightness) / Math.min(lightness, 100 - lightness);
    }
    const hue = Math.round(this.h);
    const sat = Math.round(saturation * 100);
    const light = Math.round(lightness);
    if (includeAlpha) {
      return `hsla(${hue}, ${sat}%, ${light}%, ${this.round(this.a)})`;
    }
    return `hsl(${hue}, ${sat}%, ${light}%)`;
  }

  toOklch(): string {
    const { r, g, b } = this.rgb();
    const linearR = this.linearize(r / 255);
    const linearG = this.linearize(g / 255);
    const linearB = this.linearize(b / 255);
    const l = Math.cbrt(0.4122214708 * linearR + 0.5363325363 * linearG + 0.0514459929 * linearB);
    const m = Math.cbrt(0.2119034982 * linearR + 0.6806995451 * linearG + 0.1073969566 * linearB);
    const s = Math.cbrt(0.0883024619 * linearR + 0.2817188376 * linearG + 0.6299787005 * linearB);
    const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const chroma = Math.sqrt(a * a + b2 * b2);
    let hue = (Math.atan2(b2, a) * 180) / Math.PI;
    if (hue < 0) {
      hue += 360;
    }
    return `oklch(${this.round(lightness)} ${this.round(chroma)} ${this.round(hue)})`;
  }

  applyFormatted(value: string): boolean {
    const text = value.trim();
    if (text.startsWith('#')) {
      return this.applyHex(text);
    }
    const hsb = /^hsba?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text);
    if (hsb !== null) {
      const hue = this.readNumber(hsb[1]);
      const saturation = this.readNumber(hsb[2]);
      const brightness = this.readNumber(hsb[3]);
      if (hue === undefined || saturation === undefined || brightness === undefined) {
        return false;
      }
      let alpha = 1;
      const parsedAlpha = this.readNumber(hsb[4]);
      if (parsedAlpha !== undefined) {
        alpha = parsedAlpha;
      }
      this.applyHsb(hue, saturation, brightness, alpha);
      return true;
    }
    const hsl = /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text);
    if (hsl !== null) {
      const hue = this.readNumber(hsl[1]);
      const saturation = this.readNumber(hsl[2]);
      const lightness = this.readNumber(hsl[3]);
      if (hue === undefined || saturation === undefined || lightness === undefined) {
        return false;
      }
      let alpha = 1;
      const parsedAlpha = this.readNumber(hsl[4]);
      if (parsedAlpha !== undefined) {
        alpha = parsedAlpha;
      }
      this.applyHsl(hue, saturation, lightness, alpha);
      return true;
    }
    const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text);
    if (rgb !== null) {
      const red = this.readNumber(rgb[1]);
      const green = this.readNumber(rgb[2]);
      const blue = this.readNumber(rgb[3]);
      if (red === undefined || green === undefined || blue === undefined) {
        return false;
      }
      let alpha = 1;
      const parsedAlpha = this.readNumber(rgb[4]);
      if (parsedAlpha !== undefined) {
        alpha = parsedAlpha;
      }
      this.applyRgb(red, green, blue, alpha);
      return true;
    }
    const oklch = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i.exec(text);
    if (oklch !== null) {
      const lightness = this.readNumber(oklch[1]);
      const chroma = this.readNumber(oklch[2]);
      const hue = this.readNumber(oklch[3]);
      if (lightness === undefined || chroma === undefined || hue === undefined) {
        return false;
      }
      let alpha = 1;
      const parsedAlpha = this.readNumber(oklch[4]);
      if (parsedAlpha !== undefined) {
        alpha = parsedAlpha;
      }
      this.applyOklch(lightness, chroma, hue, alpha);
      return true;
    }
    return false;
  }

  applyHsl(h: number, s: number, l: number, a: number): void {
    const saturation = this.clamp(s, 0, 100) / 100;
    const lightness = this.clamp(l, 0, 100) / 100;
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const hue = this.wrapHue(h) / 60;
    const x = chroma * (1 - Math.abs((hue % 2) - 1));
    const match = lightness - chroma / 2;
    let red = 0;
    let green = 0;
    let blue = 0;
    if (hue >= 0 && hue < 1) {
      red = chroma;
      green = x;
    } else if (hue < 2) {
      red = x;
      green = chroma;
    } else if (hue < 3) {
      green = chroma;
      blue = x;
    } else if (hue < 4) {
      green = x;
      blue = chroma;
    } else if (hue < 5) {
      red = x;
      blue = chroma;
    } else {
      red = chroma;
      blue = x;
    }
    this.applyRgb((red + match) * 255, (green + match) * 255, (blue + match) * 255, a);
  }

  applyOklch(lightness: number, chroma: number, hue: number, alpha: number): void {
    const radians = (this.wrapHue(hue) * Math.PI) / 180;
    const a = chroma * Math.cos(radians);
    const b = chroma * Math.sin(radians);
    const l_ = lightness + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = lightness - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = lightness - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ ** 3;
    const m = m_ ** 3;
    const s = s_ ** 3;
    const red = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const green = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    this.applyRgb(this.encode(red) * 255, this.encode(green) * 255, this.encode(blue) * 255, alpha);
  }

  format(format: 'hex' | 'rgb' | 'hsb' | 'hsl' | 'hexa' | 'rgba' | 'hsba' | 'hsla' | 'oklch'): string {
    if (format === 'hex') {
      return this.toHex(false);
    }
    if (format === 'hexa') {
      return this.toHex(true);
    }
    if (format === 'rgb') {
      return this.toRgb(false);
    }
    if (format === 'rgba') {
      return this.toRgb(true);
    }
    if (format === 'hsb') {
      return this.toHsb(false);
    }
    if (format === 'hsba') {
      return this.toHsb(true);
    }
    if (format === 'hsl') {
      return this.toHsl(false);
    }
    if (format === 'hsla') {
      return this.toHsl(true);
    }
    return this.toOklch();
  }

  private byte(value: number): string {
    return value.toString(16).padStart(2, '0');
  }

  private round(value: number): number {
    return Math.round(value * 1000) / 1000;
  }

  private wrapHue(value: number): number {
    const hue = value % 360;
    if (hue < 0) {
      return hue + 360;
    }
    return hue;
  }

  private clamp(value: number, min: number, max: number): number {
    if (value < min) {
      return min;
    }
    if (value > max) {
      return max;
    }
    return value;
  }

  private readNumber(value: string | undefined): number | undefined {
    if (value === undefined) {
      return undefined;
    }
    const parsed = Number(value);
    if (Number.isNaN(parsed)) {
      return undefined;
    }
    return parsed;
  }

  private encode(channel: number): number {
    const clamped = this.clamp(channel, 0, 1);
    if (clamped <= 0.0031308) {
      return clamped * 12.92;
    }
    return 1.055 * clamped ** (1 / 2.4) - 0.055;
  }

  private linearize(channel: number): number {
    if (channel <= 0.04045) {
      return channel / 12.92;
    }
    return ((channel + 0.055) / 1.055) ** 2.4;
  }
}
