/** Bytes at the start of a file where the size of an image is looked for: photos carry their notes before it. */
export const IMAGE_HEADER_BYTES = 262_144;

/**
 * Pixels an image takes once decoded, read from the start of its file: PNG, JPEG or WebP, the formats of
 * glTF. Null when it does not say.
 */
export function cyrImagePixels(data: ArrayBuffer): number | null {
  const view = new DataView(data);
  const length = data.byteLength;
  const area = (width: number, height: number): number | null => width * height || null;
  if (length >= 24 && view.getUint32(0) === 0x89504e47) {
    return area(view.getUint32(16), view.getUint32(20));
  }
  if (length >= 4 && view.getUint16(0) === 0xffd8) {
    // A JPEG is a list of parts, and one of them (0xC0 to 0xCF, but three that are tables) has the size.
    let at = 2;
    while (at + 9 <= length && view.getUint8(at) === 0xff) {
      const kind = view.getUint8(at + 1);
      if (kind === 0xff) {
        at++;
      } else if (kind >= 0xc0 && kind <= 0xcf && kind !== 0xc4 && kind !== 0xc8 && kind !== 0xcc) {
        return area(view.getUint16(at + 7), view.getUint16(at + 5));
      } else {
        at += 2 + (kind === 0x01 || (kind >= 0xd0 && kind <= 0xd8) ? 0 : view.getUint16(at + 2));
      }
    }
    return null;
  }
  if (length >= 30 && view.getUint32(0) === 0x52494646 && view.getUint32(8) === 0x57454250) {
    const u24 = (at: number): number => view.getUint16(at, true) + view.getUint8(at + 2) * 0x10000;
    switch (view.getUint32(12)) {
      case 0x56503858: // Extended
        return area(u24(24) + 1, u24(27) + 1);
      case 0x5650384c: {
        // Lossless
        const bits = view.getUint32(21, true);
        return area((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
      }
      case 0x56503820: // Lossy
        return area(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
  }
  return null;
}
