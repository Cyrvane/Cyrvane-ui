import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  CYR_TEXTS_EN,
  CyrViewer3dComponent,
  cyrBuildGltfModel,
  cyrLoadGltf,
  cyrRaycast,
  provideCyrvaneUi,
  type CyrGltfModel,
  type CyrGltfNode,
} from '@cyrvane/ui';
import { closeGl, GlContextLost, openGl } from '@cyrvane/ui/viewer-3d/gl-context';

type Json = Record<string, unknown>;

/** A square of side 2 that looks towards +z, as two triangles. */
const SQUARE = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]);

/** The parts of a file with one square as mesh 0; `more` adds to them or replaces them. */
function file(more: Json = {}): Json {
  return {
    asset: { version: '2.0' },
    buffers: [{ uri: `data:application/octet-stream;base64,${btoa(String.fromCharCode(...new Uint8Array(SQUARE.buffer)))}`, byteLength: 72 }],
    bufferViews: [{ buffer: 0, byteLength: 72 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 6, type: 'VEC3', min: [-1, -1, 0], max: [1, 1, 0] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0,
    ...more,
  };
}

const build = (more: Json = {}, buffers: ArrayBuffer[] = [SQUARE.buffer]) => cyrBuildGltfModel(file(more), buffers, (uri) => uri);
const address = (more: Json = {}) => `data:application/json,${encodeURIComponent(JSON.stringify(file(more)))}`;
/** A ray that goes through the middle of the square. */
const pick = (model: CyrGltfModel) => cyrRaycast(model, [0.2, 0.1, 5], [0, 0, -1]);

/** Every node reached from the roots; fails when one is reached twice, which is what a tree never does. */
function reached(model: CyrGltfModel): number[] {
  const seen: number[] = [];
  const stack = [...model.roots];
  while (stack.length > 0) {
    const index = stack.pop()!;
    expect(seen).not.toContain(index);
    seen.push(index);
    stack.push(...model.nodes[index].children);
  }
  return seen.sort((a, b) => a - b);
}

describe('glTF files that are not a tree', () => {
  it('leaves out the nodes inside themselves, shared, repeated or missing', () => {
    const tree = (nodes: Json[], more: Json = {}) => {
      const model = build({ nodes, ...more });
      return { reached: reached(model), children: model.nodes.map((node) => node.children), roots: model.roots };
    };
    expect(tree([{ mesh: 0, children: [0] }])).toEqual({ reached: [0], children: [[]], roots: [0] });
    expect(tree([{ children: [1] }, { children: [2] }, { mesh: 0, children: [0, 1] }]).children).toEqual([[1], [2], []]);
    expect(tree([{ mesh: 0, children: [7, -1, 1.5, '1', null, 1] }, {}]).children).toEqual([[1], []]);
    expect(tree([{ children: [1, 2, 1] }, { children: [3] }, { children: [3] }, { mesh: 0 }]).children).toEqual([[1, 2], [3], [], []]);
    expect(tree([{ mesh: 0, children: 'all' }]).children).toEqual([[]]);
    expect(tree([{ mesh: 0 }], { scenes: [{ nodes: [0, 0, 9] }] }).roots).toEqual([0]);
    // Without a scene, everything is drawn: the nodes nobody names, and a loop from its first node.
    expect(tree([{ children: [1] }, { mesh: 0, children: [0] }, { mesh: 0 }], { scenes: undefined, scene: undefined })).toEqual({ reached: [0, 1, 2], children: [[1], [], []], roots: [2, 0] });
    // The nodes of another scene are cut too: an annotation can name them.
    expect(tree([{ mesh: 0 }, { children: [2] }, { children: [1] }]).children).toEqual([[], [2], []]);
  });

  it('answers a ray at once, whatever the nodes say', () => {
    expect(pick(build({ nodes: [{ mesh: 0, children: [0] }] }))).toEqual({ distance: 5, point: [0.2, 0.1, 0], node: 0 });
    // Each level names the next one twice: 2^40 paths to the last one.
    const doubled = Array.from({ length: 41 }, (_, i) => (i < 40 ? { children: [i + 1, i + 1] } : { mesh: 0 }));
    expect(pick(build({ nodes: doubled }))?.node).toBe(40);
    const deep = Array.from({ length: 60_000 }, (_, i) => (i < 59_999 ? { children: [i + 1] } : { mesh: 0 }));
    expect(pick(build({ nodes: deep }))?.node).toBe(59_999);
    const wide = [{ children: Array.from({ length: 200_000 }, (_, i) => i + 1) }, ...Array.from({ length: 200_000 }, (_, i) => (i ? {} : { mesh: 0 }))];
    expect(pick(build({ nodes: wide }))?.node).toBe(1);
  });

  it('keeps the place and the turn of the nodes that are fine', () => {
    const model = build({ nodes: [{ translation: [10, 0, 0], children: [1, 0] }, { mesh: 0, translation: [0, 5, 0] }] });
    expect([...model.nodes[1].world.slice(12, 15)]).toEqual([10, 5, 0]);
    expect(model.min).toEqual([9, 4, 0]);
    expect(model.stats).toEqual(expect.objectContaining({ nodes: 2, triangles: 2, vertices: 6 }));
    // A transform that is not made of numbers is none.
    expect(build({ nodes: [{ mesh: 0, translation: ['a', 0, 0], scale: [2], rotation: 'x' }] }).max).toEqual([1, 1, 0]);
    expect(build({ nodes: [{ mesh: 0, matrix: [1, 2] }] }).max).toEqual([1, 1, 0]);
  });
});

describe('glTF files with wrong data', () => {
  const view = (more: Json, accessor: Json = {}) =>
    build({ bufferViews: [{ buffer: 0, byteLength: 72, ...more }], accessors: [{ bufferView: 0, componentType: 5126, count: 6, type: 'VEC3', ...accessor }] });

  it('refuses accessors that leave their data or ask for all the memory', () => {
    expect(() => view({}, { count: 7 })).toThrowError('outside of its data');
    expect(() => view({ byteOffset: 4 })).toThrowError('outside of its data');
    expect(() => view({ byteOffset: -12 }, { count: 3 })).toThrowError('outside of its data');
    expect(() => view({ byteStride: 24 })).toThrowError('outside of its data');
    expect(() => view({ byteStride: 0 }, { count: 3_000_000 })).toThrowError('outside of its data');
    expect(() => view({ buffer: 3 })).toThrowError('outside of its data');
    expect(() => view({}, { bufferView: 9 })).toThrowError('outside of its data');
    expect(() => view({}, { count: 1e12 })).toThrowError('too large');
    expect(() => view({}, { count: -1 })).toThrowError('too large');
    expect(() => view({}, { componentType: 'constructor' })).toThrowError('unknown type');
    expect(() => view({}, { type: 'toString' })).toThrowError('too large');
    expect(() => view({}, { type: 'VEC2' })).toThrowError('not points');
    expect(() => view({}, { sparse: { count: 1e9, indices: {}, values: {} } })).toThrowError('too large');
    expect(() => build({ meshes: [{ primitives: [{ attributes: { POSITION: 5 } }] }] })).toThrowError('does not have');
  });

  it('reads data mixed with other data', () => {
    const mixed = new Float32Array(6 * 4);
    for (let i = 0; i < 6; i++) mixed.set(SQUARE.subarray(i * 3, i * 3 + 3), i * 4 + 1);
    const model = build({ bufferViews: [{ buffer: 0, byteOffset: 4, byteStride: 16 }] }, [mixed.buffer]);
    expect([...model.meshes[0].primitives[0].positions]).toEqual([...SQUARE]);
  });

  it('refuses a small file that draws too much', () => {
    const blank = { componentType: 5126, count: 1_000_000, type: 'VEC3' };
    const parts = Array.from({ length: 12 }, (_, i) => ({ attributes: { POSITION: i } }));
    expect(() => build({ accessors: Array.from({ length: 12 }, () => blank), meshes: [{ primitives: parts }] })).toThrowError('too large');
    expect(() => build({ nodes: Array.from({ length: 300_000 }, () => ({})) })).toThrowError('too large');
    expect(() => build({ images: Array.from({ length: 5_000 }, () => ({ bufferView: 0 })) })).toThrowError('too large');
    const primitives = Array.from({ length: 400 }, () => ({ attributes: { POSITION: 0 } }));
    expect(() => build({ meshes: [{ primitives }], nodes: [{ children: Array.from({ length: 400 }, (_, i) => i + 1) }, ...Array.from({ length: 400 }, () => ({ mesh: 0 }))] })).toThrowError('too large');
  });

  it('draws the parts that are right next to the ones that are not', () => {
    const bytes = new Uint8Array(80);
    bytes.set(new Uint8Array(SQUARE.buffer));
    bytes.set([0, 1, 2, 0, 1, 200], 72);
    const model = build(
      {
        bufferViews: [{ buffer: 0, byteLength: 72 }, { buffer: 0, byteOffset: 72, byteLength: 6 }],
        accessors: [
          { bufferView: 0, componentType: 5126, count: 6, type: 'VEC3' },
          { bufferView: 1, componentType: 5121, count: 3, type: 'SCALAR' },
          { bufferView: 1, componentType: 5121, count: 6, type: 'SCALAR' },
          { bufferView: 0, componentType: 5126, count: 2, type: 'VEC3' },
        ],
        materials: [{ name: 'Red', pbrMetallicRoughness: { baseColorFactor: 'red', metallicFactor: 0, baseColorTexture: { index: 0 } }, emissiveFactor: [1] }],
        textures: [{ source: 'map' }],
        meshes: [
          {
            primitives: [
              { attributes: { POSITION: 0 }, indices: 1, material: 0 },
              // An index past the last vertex.
              { attributes: { POSITION: 0 }, indices: 2 },
              // Normals for two of the six vertices, and a material that is not there.
              { attributes: { POSITION: 0, NORMAL: 3, TEXCOORD_0: 3 }, material: 12 },
            ],
          },
        ],
        nodes: [{ children: [1, 2] }, { mesh: 0 }, { mesh: 8 }],
      },
      [bytes.buffer],
    );
    const [red, plain] = model.meshes[0].primitives;
    expect(model.meshes[0].primitives.length).toBe(2);
    expect([red.material, plain.material]).toEqual([0, 1]);
    expect(plain.normals).toBeUndefined();
    expect(plain.uvs[0].length).toBe(12);
    expect(model.materials[0]).toEqual(expect.objectContaining({ baseColor: [1, 1, 1, 1], emissive: [0, 0, 0], baseColorTexture: undefined }));
    expect(model.nodes.map((node) => node.mesh)).toEqual([undefined, 0, undefined]);
    expect(pick(model)?.node).toBe(1);
  });

  it('measures the model by its vertices, not by what the file says of them', () => {
    expect(view({}, { min: [1e300, 0, 0], max: ['a'] }).max).toEqual([1, 1, 0]);
    expect(pick(view({}))?.distance).toBe(5);
    const holes = SQUARE.slice();
    holes[3] = NaN;
    holes[13] = Infinity;
    const model = build({}, [holes.buffer]);
    expect([...model.min, ...model.max].every(Number.isFinite)).toBe(true);
    expect(pick(model)).toBeNull();
  });

  it('does not find a node flattened to nothing', () => {
    expect(pick(build({ nodes: [{ mesh: 0, scale: [0, 0, 0] }] }))).toBeNull();
  });

  it('gives an error, not a wait, for a file that is not one', async () => {
    for (const text of ['null', '{"nodes":{}}', '{"meshes":[{}],"nodes":[null]}', 'not json']) {
      await expect(cyrLoadGltf(`data:application/json,${encodeURIComponent(text)}`), text).rejects.toThrow();
    }
  });
});

/** A graphics context that notes what it is asked for. */
class FakeGl {
  readonly calls: Record<string, number> = {};
  readonly faces: string[] = [];
  lost = false;
  /** Runs when the context is given back. */
  onLose = () => {};
  readonly gl = new Proxy(this, {
    get: (fake, name) => {
      if (typeof name !== 'string') {
        return undefined;
      }
      if (/^[A-Z0-9_]+$/.test(name)) {
        return name;
      }
      return (...args: unknown[]) => {
        fake.calls[name] = (fake.calls[name] ?? 0) + 1;
        switch (name) {
          case 'isContextLost':
            return fake.lost;
          case 'frontFace':
            return fake.faces.push(String(args[0]));
          case 'getExtension':
            // As in a browser, a lost context gives no extensions.
            return args[0] === 'WEBGL_lose_context' && !fake.lost
              ? {
                  loseContext: () => {
                    fake.calls['loseContext'] = (fake.calls['loseContext'] ?? 0) + 1;
                    fake.lost = true;
                    fake.onLose();
                  },
                  restoreContext: () => (fake.calls['restoreContext'] = (fake.calls['restoreContext'] ?? 0) + 1),
                }
              : null;
          default:
            return /^create|^getUniformLocation/.test(name) ? { name } : /Parameter$/.test(name) ? true : undefined;
        }
      };
    },
  }) as unknown as WebGL2RenderingContext;
  get draws(): number {
    return (this.calls['drawArrays'] ?? 0) + (this.calls['drawElements'] ?? 0);
  }
}

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

describe('viewer 3D', () => {
  let fake: FakeGl;
  let errors: unknown[];
  const onError = (event: ErrorEvent) => {
    errors.push(event.error);
    event.preventDefault();
  };

  beforeEach(() => {
    fake = new FakeGl();
    errors = [];
    window.addEventListener('error', onError);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => fake.gl) as never);
    TestBed.configureTestingModule({ providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })] });
  });

  afterEach(() => {
    window.removeEventListener('error', onError);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function show(src: string, inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(CyrViewer3dComponent);
    for (const [name, value] of Object.entries({ src, label: 'Model', ...inputs })) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await settle(fixture);
    return { fixture, root: fixture.nativeElement as HTMLElement, viewer: fixture.componentInstance };
  }

  async function settle(fixture: ComponentFixture<unknown>, ms?: number) {
    await wait(ms);
    fixture.detectChanges();
  }

  const canvas = (root: HTMLElement) => root.querySelector('canvas')!;
  const status = (root: HTMLElement) => root.querySelector('[role="alert"]')?.textContent?.trim() ?? (root.querySelector('[role="status"]') ? 'loading' : 'ready');

  it('draws and picks a model with loops without failing on any frame', async () => {
    const nodes = [{ name: 'Loop', mesh: 0, children: [0, 7, 1] }, { name: 'Part', mesh: 0, children: [0, 1] }];
    const { fixture, root, viewer } = await show(address({ nodes }), { inspector: true, annotations: [{ title: 'Here', node: 'Part' }] });
    expect(status(root)).toBe('ready');
    expect([...root.querySelectorAll('[role="treeitem"]')].map((item) => item.querySelector('[title]')!.getAttribute('title'))).toEqual(['Loop', 'Part']);
    viewer.selected.set(0);
    const before = fake.draws;
    await settle(fixture);
    expect(fake.draws).toBeGreaterThan(before);
    const picked: string[] = [];
    viewer.pick.subscribe((event) => picked.push(event.node));
    canvas(root).getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    canvas(root).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: 50, clientY: 50 }));
    expect(picked.length).toBe(1);
    viewer.toggleHidden(0);
    await settle(fixture);
    expect(errors).toEqual([]);
  });

  it('draws a model nested thousands of levels deep', async () => {
    const nodes = Array.from({ length: 20_000 }, (_, i) => (i < 19_999 ? { children: [i + 1] } : { mesh: 0 }));
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(file({ nodes, buffers: undefined, accessors: [{ componentType: 5126, count: 6, type: 'VEC3' }] }))));
    const { root } = await show('deep.gltf');
    expect(status(root)).toBe('ready');
    expect(fake.draws).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  it('shows the error of a file with wrong data, and the next good one after it', async () => {
    const failed: string[] = [];
    const { fixture, root, viewer } = await show(address());
    viewer.failed.subscribe((error) => failed.push(error.message));
    fixture.componentRef.setInput('src', address({ accessors: [{ bufferView: 0, componentType: 5126, count: 600, type: 'VEC3' }] }));
    fixture.detectChanges();
    await settle(fixture);
    expect(status(root)).toContain('outside of its data');
    expect(failed.length).toBe(1);
    expect(viewer.model()).toBeNull();
    // The model before it is gone from the canvas too.
    const before = fake.draws;
    viewer.resetView();
    await settle(fixture);
    expect(fake.draws).toBe(before);
    fixture.componentRef.setInput('src', address({ nodes: [{ name: 'Good', mesh: 0 }] }));
    fixture.detectChanges();
    await settle(fixture);
    expect(status(root)).toBe('ready');
    expect(viewer.model()!.nodes.map((node: CyrGltfNode) => node.name)).toEqual(['Good']);
  });

  it('stops the frames when there is no model to turn', async () => {
    const { fixture, root } = await show(address({ meshes: [{ primitives: [{ attributes: { POSITION: 4 } }] }] }), { autoRotate: true });
    expect(status(root)).toContain('does not have');
    await settle(fixture);
    const frames = fake.calls['clear'];
    await settle(fixture, 120);
    expect(fake.calls['clear']).toBe(frames);
  });

  it('turns an error of the drawing into the error state, once', async () => {
    const { fixture, root, viewer } = await show(address());
    const failed: string[] = [];
    viewer.failed.subscribe((error) => failed.push(error.message));
    const model = viewer.model()!;
    Object.defineProperty(model.nodes[0], 'world', { get: () => { throw new Error('No place'); } });
    viewer.resetView();
    await settle(fixture);
    expect(status(root)).toContain('No place');
    viewer.resetView();
    await settle(fixture);
    expect(failed).toEqual(['No place']);
    expect(errors).toEqual([]);
  });

  it('loads the last `src` when it changes while another one is loading', async () => {
    const asked: string[] = [];
    const waiting = new Map<string, (response: Response) => void>();
    const answer = (name: string) => waiting.get(name)!(new Response(JSON.stringify(file({ nodes: [{ name, mesh: 0 }], buffers: undefined, accessors: [{ componentType: 5126, count: 6, type: 'VEC3' }] }))));
    vi.stubGlobal('fetch', (url: string) => {
      const name = url.split('/').at(-1)!;
      asked.push(name);
      return new Promise<Response>((resolve) => waiting.set(name, resolve));
    });
    const { fixture, root, viewer } = await show('/a.gltf');
    const loaded: string[] = [];
    viewer.loaded.subscribe((model) => loaded.push(model.nodes[0].name));
    fixture.componentRef.setInput('src', '/b.gltf');
    fixture.detectChanges();
    await settle(fixture);
    expect(asked).toEqual(['a.gltf', 'b.gltf']);
    answer('b.gltf');
    await settle(fixture);
    answer('a.gltf');
    await settle(fixture);
    expect(loaded).toEqual(['b.gltf']);
    expect(viewer.model()!.nodes[0].name).toBe('b.gltf');
    expect(status(root)).toBe('ready');
  });

  it('turns the front of the triangles around in a mirrored part', async () => {
    const nodes = [{ mesh: 0 }, { mesh: 0, scale: [-1, 1, 1], children: [2] }, { mesh: 0, scale: [1, -1, 1] }];
    await show(address({ nodes, scenes: [{ nodes: [0, 1] }] }));
    expect(fake.faces.slice(0, 3)).toEqual(['CCW', 'CW', 'CCW']);
  });

  it('draws again when the browser takes the context away and gives it back', async () => {
    const { fixture, root, viewer } = await show(address());
    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas(root).dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    const programs = fake.calls['createProgram'];
    const before = fake.draws;
    viewer.resetView();
    canvas(root).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    // A new address while there is nothing to draw with still loads.
    fixture.componentRef.setInput('src', address({ nodes: [{ name: 'Later', mesh: 0 }] }));
    fixture.detectChanges();
    await settle(fixture);
    expect(fake.draws).toBe(before);
    canvas(root).dispatchEvent(new Event('webglcontextrestored'));
    await settle(fixture);
    expect(fake.calls['createProgram']).toBe(programs * 2);
    expect(fake.draws).toBeGreaterThan(before);
    expect(viewer.model()!.nodes[0].name).toBe('Later');
    expect(errors).toEqual([]);
  });

  it('gives its context back when it is removed, and not when it is moved', async () => {
    const { fixture, root } = await show(address());
    const place = document.createElement('section');
    document.body.append(place);
    place.append(root);
    await settle(fixture);
    expect(fake.calls['loseContext']).toBeUndefined();
    fixture.destroy();
    await wait();
    expect(fake.calls['loseContext']).toBe(1);
    place.remove();
  });
});

describe('WebGL context of a canvas', () => {
  function setup() {
    const fake = new FakeGl();
    const element = document.createElement('canvas');
    element.getContext = (() => fake.gl) as never;
    return { fake, element };
  }

  it('keeps the context when a new renderer takes the canvas right away', async () => {
    const { fake, element } = setup();
    closeGl(element, openGl(element, {})!);
    expect(openGl(element, {})).toBe(fake.gl);
    await wait();
    expect(fake.calls['loseContext']).toBeUndefined();
  });

  it('asks for the context again when the canvas is used later', async () => {
    const { fake, element } = setup();
    let accepted = false;
    fake.onLose = () => {
      const event = new Event('webglcontextlost', { cancelable: true });
      element.dispatchEvent(event);
      accepted = event.defaultPrevented;
    };
    closeGl(element, openGl(element, {})!);
    await wait();
    expect(fake.calls['loseContext']).toBe(1);
    expect(accepted).toBe(true);
    expect(() => openGl(element, {})).toThrowError(GlContextLost);
    await wait();
    expect(fake.calls['restoreContext']).toBe(1);
  });
});
