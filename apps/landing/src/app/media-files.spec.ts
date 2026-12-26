import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrPdfViewerComponent,
  CyrViewer3dComponent,
  cyrParseStackTrace,
  provideCyrvaneUi,
  type CyrPdfDocument,
  type CyrPdfEngine,
} from '@cyrvane/ui';
import { cyrImagePixels } from '@cyrvane/ui/viewer-3d/image-size';

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

describe('a PDF with many pages', () => {
  /** Engine of a document with the pages it says, which counts what it is asked for. */
  class Engine implements CyrPdfEngine {
    asked = 0;
    closed = 0;
    waiting = 0;
    most = 0;

    constructor(private readonly pages: number) {}

    load(): Promise<CyrPdfDocument> {
      return Promise.resolve({
        pageCount: this.pages,
        pageSize: async (page: number) => {
          this.asked++;
          this.most = Math.max(this.most, ++this.waiting);
          await Promise.resolve();
          this.waiting--;
          return { width: page === 7 ? 900 : 600, height: 800 };
        },
        renderPage: () => Promise.resolve(),
        destroy: () => void this.closed++,
      });
    }
  }

  async function open(pages: number) {
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
    const engine = new Engine(pages);
    const fixture = TestBed.createComponent(CyrPdfViewerComponent);
    fixture.componentRef.setInput('src', '/a.pdf');
    fixture.componentRef.setInput('engine', engine);
    const events: unknown[] = [];
    fixture.componentInstance.loaded.subscribe((event) => events.push(event));
    fixture.componentInstance.loadError.subscribe((error) => events.push(error));
    fixture.detectChanges();
    for (let i = 0; i < 100 && events.length === 0; i++) {
      await wait();
    }
    fixture.detectChanges();
    return { engine, events, root: fixture.nativeElement as HTMLElement, fixture };
  }

  it('opens a long one, measuring a few pages at a time', async () => {
    const { engine, events, root } = await open(3000);
    expect(events).toEqual([{ pageCount: 3000 }]);
    expect(root.querySelectorAll('[data-page]').length).toBe(3000);
    expect(engine.asked).toBe(3000);
    expect(engine.most).toBeLessThan(500);
  });

  it('gives an error for a count that makes no sense, without asking for the pages', async () => {
    for (const pages of [30_000, 2_000_000_000]) {
      const { engine, events, root, fixture } = await open(pages);
      expect(events.length).toBe(1);
      expect(events[0]).toBeInstanceOf(RangeError);
      expect(root.querySelector('[role="alert"]')?.textContent).toContain(CYR_TEXTS_EN.pdfViewer.loadError);
      expect(root.querySelectorAll('[data-page]').length).toBe(0);
      expect([engine.asked, engine.closed]).toEqual([0, 1]);
      fixture.destroy();
      TestBed.resetTestingModule();
    }
  });
});

describe('the text of an error', () => {
  it('is read at once, however long it is', () => {
    const text = 'Error.'.repeat(60_000);
    const start = performance.now();
    expect(cyrParseStackTrace(text)).toMatchObject({ type: 'Error', message: text });
    expect(cyrParseStackTrace(`${text}: boom`).type).toBe('Error');
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('gives the type as each browser writes it', () => {
    const read = (text: string) => {
      const { type, message } = cyrParseStackTrace(text);
      return [type, message];
    };
    expect(read('TypeError: x is not a function')).toEqual(['TypeError', 'x is not a function']);
    expect(read('Error')).toEqual(['Error', 'Error']);
    expect(read('Error:')).toEqual(['Error', '']);
    expect(read('RangeError:  two spaces')).toEqual(['RangeError', ' two spaces']);
    expect(read('java.lang.IllegalStateException: closed: twice')).toEqual(['java.lang.IllegalStateException', 'closed: twice']);
    expect(read('DeprecationWarning: old')).toEqual(['DeprecationWarning', 'old']);
    expect(read('Errors: none')).toEqual(['Error', 'Errors: none']);
    expect(read('Error.code: 5')).toEqual(['Error.code', '5']);
    expect(read('Could not read: TypeError: no')).toEqual(['Error', 'Could not read: TypeError: no']);
    expect(read('ErrorCode: 5')).toEqual(['Error', 'ErrorCode: 5']);
  });
});

/** The start of a PNG, as large as it says. */
function png(width: number, height: number, tail = 0): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33 + tail);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x89504e47);
  view.setUint32(4, 0x0d0a1a0a);
  view.setUint32(8, 13);
  view.setUint32(12, 0x49484452);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

describe('the size of an image', () => {
  const read = (bytes: number[]) => cyrImagePixels(Uint8Array.from(bytes).buffer);

  it('is read from the start of a PNG, a JPEG or a WebP', () => {
    expect(cyrImagePixels(png(4096, 2048).buffer)).toBe(4096 * 2048);
    const notes = [0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc4, 0, 3, 9];
    const frame = [0xff, 0xc2, 0, 17, 8, 0x10, 0, 0x20, 0, 3, 0];
    expect(read([0xff, 0xd8, ...notes, 0xff, ...frame])).toBe(0x1000 * 0x2000);
    const webp = (kind: string, ...rest: number[]) =>
      read([...'RIFF\0\0\0\0WEBP', ...kind].map((char) => (typeof char === 'string' ? char.charCodeAt(0) : char)).concat([0, 0, 0, 0], rest, [0, 0, 0, 0]));
    expect(webp('VP8X', 0, 0, 0, 0, 0xff, 0x0f, 0, 0xff, 0x07, 0)).toBe(4096 * 2048);
    expect(webp('VP8L', 0x2f, 0xff, 0xcf, 0xff, 0x01, 0)).toBe(4096 * 2048);
    expect(webp('VP8 ', 0, 0, 0, 0x9d, 0x01, 0x2a, 0, 0x10, 0, 0x08)).toBe(4096 * 2048);
  });

  it('is unknown for other files and for cut ones', () => {
    expect(read([])).toBeNull();
    expect(read([0xff, 0xd8, 0xff])).toBeNull();
    expect(read([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xff, 0, 0, 0, 0, 0, 0])).toBeNull();
    expect(read(Array.from('GIF89a and more than thirty bytes', (char) => char.charCodeAt(0)))).toBeNull();
    expect(cyrImagePixels(png(0, 5).buffer)).toBeNull();
  });
});

describe('a 3D model that is not trusted', () => {
  let textures = 0;
  let decoded: number[] = [];
  let decoding = 0;
  let most = 0;

  beforeEach(() => {
    textures = decoding = most = 0;
    decoded = [];
    const gl = new Proxy(
      {},
      {
        get: (_, name) => {
          if (typeof name !== 'string') return undefined;
          if (/^[A-Z0-9_]+$/.test(name)) return name;
          return (...args: unknown[]) => {
            if (name === 'texImage2D' && args.length === 6) textures++;
            return /^create|^getUniformLocation/.test(name) ? { name } : /Parameter$/.test(name) ? true : name === 'getExtension' ? null : undefined;
          };
        },
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => gl) as never);
    vi.stubGlobal('createImageBitmap', async (blob: Blob) => {
      most = Math.max(most, ++decoding);
      const view = new DataView(await blob.arrayBuffer());
      await wait();
      decoding--;
      const [width, height] = [view.getUint32(16), view.getUint32(20)];
      decoded.push(width * height);
      return { width, height, close: () => undefined };
    });
    // The blobs of jsdom are only read with a FileReader.
    Blob.prototype.arrayBuffer ??= function (this: Blob) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.readAsArrayBuffer(this);
      });
    };
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function show(json: object, bin = new Uint8Array(), inputs: Record<string, unknown> = {}) {
    const base64 = btoa(Array.from(bin, (byte) => String.fromCharCode(byte)).join(''));
    const file = { asset: { version: '2.0' }, buffers: [{ byteLength: bin.length, uri: `data:application/octet-stream;base64,${base64}` }], ...json };
    vi.stubGlobal('fetch', async (url: string) => (url.startsWith('data:') ? new Response(bin) : new Response(JSON.stringify(file))));
    const fixture = TestBed.createComponent(CyrViewer3dComponent);
    for (const [name, value] of Object.entries({ src: '/model.gltf', label: 'Model', ...inputs })) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await settle(fixture);
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  async function settle(fixture: ComponentFixture<unknown>) {
    await wait(80);
    fixture.detectChanges();
  }

  /** A material for each image, which uses it as color. */
  const painted = (count: number) => ({
    textures: Array.from({ length: count }, (_, source) => ({ source })),
    materials: Array.from({ length: count }, (_, index) => ({ pbrMetallicRoughness: { baseColorTexture: { index } } })),
  });

  it('decodes an image once, however many times the file names it', async () => {
    const bytes = png(4096, 4096);
    const images = Array.from({ length: 1000 }, () => ({ bufferView: 0, mimeType: 'image/png' }));
    await show({ ...painted(1000), images, bufferViews: [{ buffer: 0, byteLength: bytes.length }] }, bytes);
    expect(decoded).toEqual([4096 * 4096]);
    expect(textures).toBe(1);
  });

  it('keeps several large images, a few at a time, and leaves out the ones past the limit', async () => {
    const size = png(4096, 4096).length;
    const bytes = new Uint8Array(size * 60);
    for (let i = 0; i < 60; i++) bytes.set(png(4096, 4096), i * size);
    const file = (count: number) => ({
      ...painted(count),
      images: Array.from({ length: count }, (_, bufferView) => ({ bufferView, mimeType: 'image/png' })),
      bufferViews: Array.from({ length: count }, (_, i) => ({ buffer: 0, byteOffset: i * size, byteLength: size })),
    });
    const { fixture } = await show(file(20), bytes);
    await vi.waitFor(() => expect(decoded.length).toBe(20));
    expect(most).toBeLessThan(10);
    fixture.destroy();
    decoded = [];
    await show(file(60), bytes);
    await vi.waitFor(() => expect(decoded.length).toBeGreaterThan(20));
    expect(decoded.length).toBeLessThan(30);
  });

  it('shows the root nodes in parts when there are too many', async () => {
    const nodes = Array.from({ length: 30_000 }, (_, i) => ({ name: `Part ${i}` }));
    const { fixture, root } = await show({ nodes, scenes: [{ nodes: nodes.map((_, i) => i) }] }, undefined, { inspector: true });
    const rows = () => root.querySelectorAll('[role="treeitem"] [title]').length;
    expect(rows()).toBe(500);
    const more = root.querySelector('[role="tree"] > li:last-child button') as HTMLButtonElement;
    expect(more.textContent?.trim()).toBe(`${(29_500).toLocaleString()} more`);
    document.body.append(root);
    more.click();
    fixture.detectChanges();
    await settle(fixture);
    expect(rows()).toBe(1000);
    expect((document.activeElement as HTMLElement).title).toBe('Part 500');
    root.remove();
  });

  it('does not open every branch when their nodes add up to too many', async () => {
    const nodes: { children?: number[] }[] = Array.from({ length: 100 }, (_, i) => ({ children: Array.from({ length: 300 }, (_, k) => 100 + i * 300 + k) }));
    nodes.push(...Array.from({ length: 30_000 }, () => ({})));
    const { root } = await show({ nodes, scenes: [{ nodes: Array.from({ length: 100 }, (_, i) => i) }] }, undefined, { inspector: true });
    const rows = root.querySelectorAll('[role="treeitem"]').length;
    expect(rows).toBeGreaterThan(400);
    expect(rows).toBeLessThan(6000);
  });
});
