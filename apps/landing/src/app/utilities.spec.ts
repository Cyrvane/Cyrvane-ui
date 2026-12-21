import {
  cyrCountdownParts,
  cyrEncodeQr,
  cyrFormatFileSize,
  cyrBuildGltfModel,
  cyrFormatRelativeTime,
  cyrParseGlb,
  cyrRaycast,
  cyrParseHdr,
  cyrEnvironmentFromImage,
  cyrVirtualRange,
  cyrParseAspectRatio,
  type CyrQrMatrix,
} from '@cyrvane/ui';

// Reader written apart from the encoder: it reads the format bits, removes the mask, follows the
// zigzag, checks the Reed-Solomon syndromes of each block and parses byte mode.
const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++, x = x & 0x80 ? ((x << 1) ^ 0x11d) & 0xff : x << 1) {
  EXP[i] = x;
  LOG[x] = i;
}
const gf = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255]);

const MASKS = [
  (x: number, y: number) => (x + y) % 2 === 0,
  (_x: number, y: number) => y % 2 === 0,
  (x: number) => x % 3 === 0,
  (x: number, y: number) => (x + y) % 3 === 0,
  (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// Blocks and error correction codewords for the versions and levels the tests use.
const LAYOUT: Record<string, { blocks: number; ecc: number }> = {
  '1L': { blocks: 1, ecc: 7 },
  '2M': { blocks: 1, ecc: 16 },
  '3H': { blocks: 2, ecc: 22 },
  '12Q': { blocks: 10, ecc: 26 },
};

function readQr(qr: CyrQrMatrix): { level: string; text: string } {
  const n = qr.size;
  const m = qr.modules;
  const formatBits = [0, 1, 2, 3, 4, 5].map((i) => m[i][8]).concat([m[7][8], m[8][8], m[8][7]], [9, 10, 11, 12, 13, 14].map((i) => m[8][14 - i]));
  const format = formatBits.reduceRight((value, bit) => (value << 1) | (bit ? 1 : 0), 0) ^ 0x5412;
  const level = 'MLHQ'[format >> 13];
  const mask = MASKS[(format >> 10) & 7];
  const reserved = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const mark = (x: number, y: number): void => {
    if (x >= 0 && y >= 0 && x < n && y < n) reserved[y][x] = true;
  };
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      mark(i, j);
      if (i < 8) {
        mark(n - 1 - i, j);
        mark(j, n - 1 - i);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    mark(6, i);
    mark(i, 6);
  }
  const version = (n - 17) / 4;
  if (version >= 2) {
    const count = Math.floor(version / 7) + 2;
    const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const positions = [6];
    for (let p = n - 7; positions.length < count; p -= step) positions.splice(1, 0, p);
    for (const a of positions) {
      for (const b of positions) {
        if ((a === 6 && b === 6) || (a === 6 && b === n - 7) || (a === n - 7 && b === 6)) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(a + dx, b + dy);
      }
    }
  }
  if (version >= 7) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) (mark(n - 11 + j, i), mark(i, n - 11 + j));
  }
  const bits: number[] = [];
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - k : k;
        if (!reserved[y][x]) bits.push(m[y][x] !== mask(x, y) ? 1 : 0);
      }
    }
  }
  const codewords: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) codewords.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  const { blocks: count, ecc } = LAYOUT[`${version}${level}`];
  const shortLength = Math.floor(codewords.length / count);
  const shortBlocks = count - (codewords.length % count);
  const dataLength = (i: number): number => shortLength - ecc + (i < shortBlocks ? 0 : 1);
  const blocks: number[][] = Array.from({ length: count }, () => []);
  let k = 0;
  for (let i = 0; i <= shortLength - ecc; i++) for (let j = 0; j < count; j++) if (i < dataLength(j)) blocks[j].push(codewords[k++]);
  for (let i = 0; i < ecc; i++) for (let j = 0; j < count; j++) blocks[j].push(codewords[k++]);
  for (const block of blocks) {
    for (let r = 0; r < ecc; r++) {
      expect(block.reduce((s, c) => gf(s, EXP[r]) ^ c, 0)).toBe(0);
    }
  }
  const data = blocks.flatMap((block, i) => block.slice(0, dataLength(i)));
  const stream = data.flatMap((byte) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (byte >> i) & 1));
  let p = 0;
  const take = (length: number): number => {
    let value = 0;
    for (let i = 0; i < length; i++) value = value * 2 + stream[p++];
    return value;
  };
  expect(take(4)).toBe(0b0100);
  const length = take(version <= 9 ? 8 : 16);
  const bytes = Array.from({ length }, () => take(8));
  return { level, text: new TextDecoder().decode(new Uint8Array(bytes)) };
}

describe('cyrEncodeQr', () => {
  it.each([
    ['Hello, world! 123', 'L', 1],
    ['https://cyrvane.dev', 'M', 2],
    ['Ñandú café ✓', 'H', 3],
    ['x'.repeat(200), 'Q', 12],
  ] as const)('encodes %j at level %s in version %i', (text, level, version) => {
    const qr = cyrEncodeQr(text, level);
    expect(qr.version).toBe(version);
    expect(qr.size).toBe(version * 4 + 17);
    expect(readQr(qr)).toEqual({ level, text });
  });

  it('rejects text that does not fit', () => {
    expect(() => cyrEncodeQr('a'.repeat(3000), 'H')).toThrow(RangeError);
  });
});

describe('format helpers', () => {
  it('splits a countdown', () => {
    expect(cyrCountdownParts(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toEqual({ total: 183845, days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(cyrCountdownParts(-5000).total).toBe(0);
  });

  it('formats file sizes', () => {
    expect(cyrFormatFileSize(512, 1, false, 'en')).toBe('512 B');
    expect(cyrFormatFileSize(1_536_000, 1, false, 'en')).toBe('1.5 MB');
    expect(cyrFormatFileSize(1_536_000, 2, true, 'en')).toBe('1.46 MiB');
  });

  it('formats relative time', () => {
    const now = Date.UTC(2026, 0, 10);
    expect(cyrFormatRelativeTime(now - 3 * 86_400_000, 'en', now)).toBe('3 days ago');
    expect(cyrFormatRelativeTime(now + 2 * 3_600_000, 'en', now)).toBe('in 2 hours');
  });

  it('parses aspect ratios', () => {
    expect(cyrParseAspectRatio('16:9')).toBeCloseTo(16 / 9);
    expect(cyrParseAspectRatio('4/3')).toBeCloseTo(4 / 3);
    expect(cyrParseAspectRatio('wrong')).toBe(1);
  });
});

describe('cyrVirtualRange', () => {
  it('renders the visible items plus the buffer', () => {
    expect(cyrVirtualRange(0, 200, 40, 1000, 2)).toEqual({ start: 0, end: 8 });
    expect(cyrVirtualRange(4000, 200, 40, 1000, 2)).toEqual({ start: 98, end: 108 });
  });

  it('stays inside the list', () => {
    expect(cyrVirtualRange(39_900, 200, 40, 1000, 4)).toEqual({ start: 993, end: 1000 });
    expect(cyrVirtualRange(0, 200, 40, 0, 4)).toEqual({ start: 0, end: 0 });
  });
});

describe('glTF loader', () => {
  // One triangle in a GLB: JSON chunk, then a binary chunk with three positions.
  function triangleGlb(): ArrayBuffer {
    const positions = new Float32Array([0, 0, 0, 2, 0, 0, 0, 1, 0]);
    const json = {
      asset: { version: '2.0' },
      buffers: [{ byteLength: positions.byteLength }],
      bufferViews: [{ buffer: 0, byteLength: positions.byteLength }],
      accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [2, 1, 0] }],
      meshes: [{ name: 'Triangle', primitives: [{ attributes: { POSITION: 0 } }] }],
      nodes: [{ name: 'Root', children: [1] }, { name: 'Part', mesh: 0, translation: [0, 0, 5] }],
      scenes: [{ nodes: [0] }],
    };
    let text = JSON.stringify(json);
    while (text.length % 4) text += ' ';
    const jsonBytes = new TextEncoder().encode(text);
    const total = 12 + 8 + jsonBytes.length + 8 + positions.byteLength;
    const out = new ArrayBuffer(total);
    const view = new DataView(out);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, total, true);
    view.setUint32(12, jsonBytes.length, true);
    view.setUint32(16, 0x4e4f534a, true);
    new Uint8Array(out, 20, jsonBytes.length).set(jsonBytes);
    const binAt = 20 + jsonBytes.length;
    view.setUint32(binAt, positions.byteLength, true);
    view.setUint32(binAt + 4, 0x004e4942, true);
    new Uint8Array(out, binAt + 8).set(new Uint8Array(positions.buffer));
    return out;
  }

  it('reads a GLB into nodes, meshes and stats', () => {
    const { json, bin } = cyrParseGlb(triangleGlb());
    const model = cyrBuildGltfModel(json, [bin!], (uri) => uri);
    expect(model.roots).toEqual([0]);
    expect(model.nodes[1].name).toBe('Part');
    expect(Array.from(model.meshes[0].primitives[0].positions)).toEqual([0, 0, 0, 2, 0, 0, 0, 1, 0]);
    expect(model.stats).toEqual({ nodes: 2, meshes: 1, primitives: 1, triangles: 1, vertices: 3, materials: 0, textures: 0 });
    // The box includes the translation of the node.
    expect(model.min).toEqual([0, 0, 5]);
    expect(model.max).toEqual([2, 1, 5]);
  });

  it('casts rays against the triangles, in scene units', () => {
    const { json, bin } = cyrParseGlb(triangleGlb());
    const model = cyrBuildGltfModel(json, [bin!], (uri) => uri);
    // The triangle lies at z = 5 after the translation of its node.
    const hit = cyrRaycast(model, [0.5, 0.25, 10], [0, 0, -1]);
    expect(hit?.node).toBe(1);
    expect(hit?.distance).toBeCloseTo(5);
    expect(hit?.point[2]).toBeCloseTo(5);
    expect(cyrRaycast(model, [1.5, 0.9, 10], [0, 0, -1])).toBeNull();
    // Hidden branches, ignored nodes and the distance limit let the ray through.
    expect(cyrRaycast(model, [0.5, 0.25, 10], [0, 0, -1], { hidden: new Set([0]) })).toBeNull();
    expect(cyrRaycast(model, [0.5, 0.25, 10], [0, 0, -1], { ignore: new Set([1]) })).toBeNull();
    expect(cyrRaycast(model, [0.5, 0.25, 10], [0, 0, -1], { maxDistance: 4 })).toBeNull();
  });

  it('reads Radiance HDR images, flat and run-length encoded', () => {
    const header = (width: number, height: number): number[] =>
      Array.from(new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`));
    // Flat: two texels, 1.0 red (128·2^(129-136)) and black.
    const flat = cyrParseHdr(new Uint8Array([...header(2, 1), 128, 0, 0, 129, 0, 0, 0, 0]).buffer);
    expect(flat.width).toBe(2);
    expect(Array.from(flat.data.slice(0, 4))).toEqual([1, 0, 0, 1]);
    // Encoded: eight texels, each channel as one run: 64·2^(130-136) = 1 in every channel.
    const runs = [136, 64, 136, 64, 136, 64, 136, 130];
    const encoded = cyrParseHdr(new Uint8Array([...header(8, 1), 2, 2, 0, 8, ...runs]).buffer);
    expect(Array.from(encoded.data.slice(28, 32))).toEqual([1, 1, 1, 1]);
    expect(() => cyrParseHdr(new TextEncoder().encode('nope\n').buffer)).toThrow();
  });

  it('turns an image into blurred levels and finds where the light comes from', () => {
    // A dark sphere with a bright band near the top.
    const width = 32;
    const height = 16;
    const data = new Float32Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) data.set([y < 3 ? 10 : 0.1, y < 3 ? 10 : 0.1, y < 3 ? 10 : 0.1, 1], (y * width + x) * 4);
    }
    const environment = cyrEnvironmentFromImage({ width, height, data });
    const last = environment.levels[environment.levels.length - 1];
    expect([last.width, last.height]).toEqual([1, 1]);
    expect(environment.levels).toHaveLength(6);
    expect(environment.light[1]).toBeGreaterThan(0.99);
    expect(environment.fromImage).toBe(true);
  });

  it('rejects files that are not GLB', () => {
    expect(() => cyrParseGlb(new ArrayBuffer(12))).toThrow();
  });
});

describe('edge cases of the utilities', () => {
  it('ends the ticks of an axis whatever its numbers', async () => {
    const { niceDomain, ticksWithin, timeTicks } = await import('../../../../packages/ui/src/chart/chart-scale');
    expect(niceDomain(1e16, 1e16 + 2).ticks.length).toBeLessThanOrEqual(200);
    expect(ticksWithin(0, Infinity)).toEqual([]);
    expect(timeTicks(Number.NaN, Number.NaN).ticks).toEqual([]);
    expect(niceDomain(0, 10).ticks).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('matches a shortcut with Alt or Shift by the physical key', async () => {
    const { cyrParseHotkey, cyrMatchesHotkey } = await import('../../../../packages/ui/src/hotkeys/hotkeys');
    const altK = new KeyboardEvent('keydown', { key: '˚', code: 'KeyK', altKey: true });
    expect(cyrMatchesHotkey(altK, cyrParseHotkey('alt+k', true))).toBe(true);
    const shiftOne = new KeyboardEvent('keydown', { key: '!', code: 'Digit1', shiftKey: true });
    expect(cyrMatchesHotkey(shiftOne, cyrParseHotkey('shift+1', false))).toBe(true);
    const plainK = new KeyboardEvent('keydown', { key: 'j', code: 'KeyK' });
    expect(cyrMatchesHotkey(plainK, cyrParseHotkey('k', false))).toBe(false);
  });

  it('gives zero for a countdown to a moment that is not a date', async () => {
    const { cyrCountdownParts } = await import('../../../../packages/ui/src/countdown/countdown.component');
    expect(cyrCountdownParts(Number.NaN)).toEqual({ total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});
