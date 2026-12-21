import type { Vec3 } from './math';

/** An equirectangular image in linear RGBA floats; row 0 is straight up. */
export interface CyrEnvironmentImage {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array;
}

/** Lighting taken from an environment, ready for the renderer. */
export interface CyrEnvironment {
  /** Blurrier and smaller at each level, down to 1×1: rough surfaces read the lower ones. */
  readonly levels: readonly CyrEnvironmentImage[];
  /** Diffuse light as nine RGB spherical harmonics, already divided by π. */
  readonly sh: Float32Array;
  /** Direction toward the brightest part, used for the light that casts shadows. */
  readonly light: Vec3;
  /** True for an image file, false for the built-in studio. */
  readonly fromImage: boolean;
}

/** Largest width kept: reflections need little more, and the blur runs on the CPU. */
const MAX_WIDTH = 512;
/** Half floats stop at 65504. */
const MAX_VALUE = 60000;

/** World direction of a texel center; the shader maps it back the same way. */
function direction(u: number, v: number): Vec3 {
  const phi = (u - 0.5) * Math.PI * 2;
  const theta = v * Math.PI;
  return [Math.sin(theta) * Math.sin(phi), Math.cos(theta), -Math.sin(theta) * Math.cos(phi)];
}

/** Direction from an azimuth and an elevation, in radians. */
export function cyrEnvironmentDirection(azimuth: number, elevation: number): Vec3 {
  return [Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), -Math.cos(elevation) * Math.cos(azimuth)];
}

/** The light of the studio: above, to the front right. */
const STUDIO_KEY = { azimuth: (140 * Math.PI) / 180, elevation: (45 * Math.PI) / 180 };

/**
 * A photo studio made of numbers: a sky that fades into a dark floor and three soft boxes, so
 * metals have something to reflect without any file to download.
 */
export function cyrStudioEnvironment(): CyrEnvironment {
  const width = MAX_WIDTH;
  const height = MAX_WIDTH / 2;
  const data = new Float32Array(width * height * 4);
  const zenith: Vec3 = [0.32, 0.36, 0.44];
  const horizon: Vec3 = [0.78, 0.78, 0.8];
  const floor: Vec3 = [0.09, 0.085, 0.08];
  const boxes = [
    { ...STUDIO_KEY, halfWidth: 0.5, halfHeight: 0.32, power: 8, color: [1, 0.96, 0.9] },
    { azimuth: (-60 * Math.PI) / 180, elevation: (20 * Math.PI) / 180, halfWidth: 0.35, halfHeight: 0.45, power: 3, color: [0.9, 0.95, 1] },
    { azimuth: (20 * Math.PI) / 180, elevation: (78 * Math.PI) / 180, halfWidth: 1.4, halfHeight: 0.12, power: 2.5, color: [1, 1, 1] },
  ];
  const smooth = (edge0: number, edge1: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < height; y++) {
    const elevation = Math.PI / 2 - ((y + 0.5) / height) * Math.PI;
    for (let x = 0; x < width; x++) {
      const azimuth = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      const up = smooth(-0.08, 0.04, elevation);
      const sky = smooth(0, Math.PI / 2, elevation);
      const color = [0, 1, 2].map((k) => floor[k] * (1 - up) + (horizon[k] * (1 - sky) + zenith[k] * sky) * up);
      for (const box of boxes) {
        let dAzimuth = Math.abs(azimuth - box.azimuth) % (Math.PI * 2);
        if (dAzimuth > Math.PI) dAzimuth = Math.PI * 2 - dAzimuth;
        // Near the top the columns are narrower, so the angle across shrinks with the latitude.
        const across = dAzimuth * Math.cos(elevation);
        const inside =
          (1 - smooth(box.halfWidth * 0.75, box.halfWidth, across)) *
          (1 - smooth(box.halfHeight * 0.75, box.halfHeight, Math.abs(elevation - box.elevation)));
        for (let k = 0; k < 3; k++) color[k] += inside * box.power * box.color[k];
      }
      const at = (y * width + x) * 4;
      data[at] = color[0];
      data[at + 1] = color[1];
      data[at + 2] = color[2];
      data[at + 3] = 1;
    }
  }
  return prepare({ width, height, data }, cyrEnvironmentDirection(STUDIO_KEY.azimuth, STUDIO_KEY.elevation), false);
}

/** Reads a Radiance .hdr file (RGBE, flat or run-length encoded). */
export function cyrParseHdr(buffer: ArrayBuffer): CyrEnvironmentImage {
  const bytes = new Uint8Array(buffer);
  let at = 0;
  const line = (): string => {
    let text = '';
    while (at < bytes.length && bytes[at] !== 0x0a) text += String.fromCharCode(bytes[at++]);
    at++;
    return text;
  };
  const magic = line();
  if (!magic.startsWith('#?')) throw new Error('Not a Radiance HDR file');
  let format = '';
  for (let header = line(); header !== ''; header = line()) {
    if (at >= bytes.length) throw new Error('The HDR header has no end');
    if (header.startsWith('FORMAT=')) format = header.slice(7).trim();
  }
  if (format && format !== '32-bit_rle_rgbe') throw new Error(`Unsupported HDR format: ${format}`);
  const size = line().match(/^-Y (\d+) \+X (\d+)$/);
  if (!size) throw new Error('Unsupported HDR orientation');
  const height = Number(size[1]);
  const width = Number(size[2]);
  // The size comes from the file: it has to be a real picture, and one that fits in memory.
  if (width < 1 || height < 1 || width > 16384 || height > 16384 || width * height > 33_554_432) {
    throw new Error('Unsupported HDR size');
  }
  const data = new Float32Array(width * height * 4);
  const scanline = new Uint8Array(width * 4);
  for (let y = 0; y < height; y++) {
    const encoded = width >= 8 && width < 0x8000 && bytes[at] === 2 && bytes[at + 1] === 2 && ((bytes[at + 2] << 8) | bytes[at + 3]) === width;
    if (encoded) {
      at += 4;
      // Each of the four channels comes apart, as runs and literals.
      for (let channel = 0; channel < 4; channel++) {
        let x = 0;
        while (x < width) {
          if (at >= bytes.length) throw new Error('The HDR file is cut short');
          let count = bytes[at++];
          if (count > 128) {
            count -= 128;
            const value = bytes[at++];
            for (let i = 0; i < count && x < width; i++) scanline[(x++) * 4 + channel] = value;
          } else {
            for (let i = 0; i < count && x < width; i++) scanline[(x++) * 4 + channel] = bytes[at++];
          }
        }
      }
    } else {
      if (at + width * 4 > bytes.length) throw new Error('The HDR file is cut short');
      scanline.set(bytes.subarray(at, at + width * 4));
      at += width * 4;
    }
    for (let x = 0; x < width; x++) {
      const exponent = scanline[x * 4 + 3];
      const scale = exponent ? Math.pow(2, exponent - 136) : 0;
      const target = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) data[target + k] = Math.min(MAX_VALUE, scanline[x * 4 + k] * scale);
      data[target + 3] = 1;
    }
  }
  return { width, height, data };
}

/** Builds the lighting from an equirectangular image, such as the one cyrParseHdr gives. */
export function cyrEnvironmentFromImage(image: CyrEnvironmentImage): CyrEnvironment {
  let current = image;
  while (current.width > MAX_WIDTH) current = halve(current);
  return prepare(current, null, true);
}

function prepare(image: CyrEnvironmentImage, light: Vec3 | null, fromImage: boolean): CyrEnvironment {
  const levels: CyrEnvironmentImage[] = [image];
  let current = image;
  while (current.width > 1 || current.height > 1) {
    current = halve(blur(current));
    levels.push(current);
  }
  // Harmonics from a small level: the diffuse light hardly changes with detail.
  const small = levels.find((level) => level.width <= 64) ?? levels[levels.length - 1];
  const sh = harmonics(small);
  return { levels, sh, light: light ?? dominant(sh), fromImage };
}

/** Five-tap blur: wraps around the horizon, stops at the poles. */
function blur(image: CyrEnvironmentImage): CyrEnvironmentImage {
  const { width, height, data } = image;
  const weights = [1, 4, 6, 4, 1].map((w) => w / 16);
  const across = new Float32Array(data.length);
  const out = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let i = -2; i <= 2; i++) sum += data[(y * width + ((x + i + width) % width)) * 4 + k] * weights[i + 2];
        across[(y * width + x) * 4 + k] = sum;
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let i = -2; i <= 2; i++) sum += across[(Math.min(height - 1, Math.max(0, y + i)) * width + x) * 4 + k] * weights[i + 2];
        out[(y * width + x) * 4 + k] = sum;
      }
      out[(y * width + x) * 4 + 3] = 1;
    }
  }
  return { width, height, data: out };
}

/** Half the size, averaging blocks of up to 2×2. */
function halve(image: CyrEnvironmentImage): CyrEnvironmentImage {
  const width = Math.max(1, image.width >> 1);
  const height = Math.max(1, image.height >> 1);
  const data = new Float32Array(width * height * 4);
  const sx = image.width > 1 ? 2 : 1;
  const sy = image.height > 1 ? 2 : 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) sum += image.data[((y * sy + j) * image.width + x * sx + i) * 4 + k];
        data[(y * width + x) * 4 + k] = sum / (sx * sy);
      }
      data[(y * width + x) * 4 + 3] = 1;
    }
  }
  return { width, height, data };
}

/** The nine real spherical harmonics at a direction. */
export function cyrShBasis(d: Vec3): number[] {
  const [x, y, z] = d;
  return [
    0.282095,
    0.488603 * y,
    0.488603 * z,
    0.488603 * x,
    1.092548 * x * y,
    1.092548 * y * z,
    0.315392 * (3 * z * z - 1),
    1.092548 * x * z,
    0.546274 * (x * x - y * y),
  ];
}

/** Irradiance harmonics, divided by π so that the shader multiplies by the albedo and is done. */
function harmonics(image: CyrEnvironmentImage): Float32Array {
  const sh = new Float32Array(27);
  const { width, height, data } = image;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const solidAngle = ((Math.PI * 2) / width) * (Math.PI / height) * Math.sin(v * Math.PI);
    for (let x = 0; x < width; x++) {
      const basis = cyrShBasis(direction((x + 0.5) / width, v));
      const at = (y * width + x) * 4;
      for (let i = 0; i < 9; i++) {
        for (let k = 0; k < 3; k++) sh[i * 3 + k] += data[at + k] * basis[i] * solidAngle;
      }
    }
  }
  // Cosine lobe per band (π, 2π/3, π/4), then the division by π.
  const band = [1, 2 / 3, 2 / 3, 2 / 3, 1 / 4, 1 / 4, 1 / 4, 1 / 4, 1 / 4];
  for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) sh[i * 3 + k] *= band[i];
  return sh;
}

/** Direction of the first band: where most of the light comes from. */
function dominant(sh: Float32Array): Vec3 {
  const luminance = (i: number): number => 0.2126 * sh[i * 3] + 0.7152 * sh[i * 3 + 1] + 0.0722 * sh[i * 3 + 2];
  const d: Vec3 = [luminance(3), luminance(1), luminance(2)];
  const length = Math.hypot(...d);
  return length > 1e-6 ? (d.map((c) => c / length) as Vec3) : cyrEnvironmentDirection(STUDIO_KEY.azimuth, STUDIO_KEY.elevation);
}
