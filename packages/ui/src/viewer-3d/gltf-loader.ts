import { fromTrs, identity, multiply, transformPoint, type Mat4, type Vec3 } from './math';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** A texture of a material, with the set of coordinates it uses. */
export interface CyrGltfTextureRef {
  image: number;
  texCoord: number;
  /** Repeat (true) or clamp at the edges. */
  repeat: boolean;
}

export interface CyrGltfMaterial {
  name: string;
  baseColor: [number, number, number, number];
  baseColorTexture?: CyrGltfTextureRef;
  metallic: number;
  roughness: number;
  metallicRoughnessTexture?: CyrGltfTextureRef;
  normalTexture?: CyrGltfTextureRef;
  normalScale: number;
  occlusionTexture?: CyrGltfTextureRef;
  emissive: [number, number, number];
  emissiveTexture?: CyrGltfTextureRef;
  alphaMode: 'OPAQUE' | 'MASK' | 'BLEND';
  alphaCutoff: number;
  doubleSided: boolean;
}

export interface CyrGltfPrimitive {
  positions: Float32Array;
  normals?: Float32Array;
  /** Texture coordinates by set index. */
  uvs: Float32Array[];
  indices?: Uint32Array | Uint16Array | Uint8Array;
  material: number;
  min: Vec3;
  max: Vec3;
}

export interface CyrGltfNode {
  index: number;
  name: string;
  children: number[];
  mesh?: number;
  /** Transform relative to the parent. */
  local: Mat4;
  /** Transform in the scene. */
  world: Mat4;
}

export interface CyrGltfMesh {
  name: string;
  primitives: CyrGltfPrimitive[];
}

/** Counts shown by the inspector. */
export interface CyrGltfStats {
  nodes: number;
  meshes: number;
  primitives: number;
  triangles: number;
  vertices: number;
  materials: number;
  textures: number;
}

export interface CyrGltfModel {
  nodes: CyrGltfNode[];
  /** Root nodes of the scene. */
  roots: number[];
  meshes: CyrGltfMesh[];
  materials: CyrGltfMaterial[];
  /** Image files, as blobs or URLs, in the order of the glTF images. */
  images: (Blob | string)[];
  /** Box of the whole scene in world space. */
  min: Vec3;
  max: Vec3;
  stats: CyrGltfStats;
  /** Extensions the file uses that the viewer draws without. */
  ignoredExtensions: string[];
  copyright?: string;
}

const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const SUPPORTED_EXTENSIONS = new Set(['KHR_materials_emissive_strength', 'KHR_texture_transform']);
const GLB_MAGIC = 0x46546c67;

/** JSON and binary chunk of a .glb file. */
export function cyrParseGlb(data: ArrayBuffer): { json: any; bin?: ArrayBuffer } {
  const view = new DataView(data);
  if (view.getUint32(0, true) !== GLB_MAGIC) {
    throw new Error('Not a GLB file');
  }
  let offset = 12;
  let json: any;
  let bin: ArrayBuffer | undefined;
  while (offset + 8 <= data.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const chunk = data.slice(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) {
      json = JSON.parse(new TextDecoder().decode(chunk));
    } else if (type === 0x004e4942) {
      bin = chunk;
    }
    offset += 8 + length;
  }
  if (json === undefined) {
    throw new Error('GLB without JSON chunk');
  }
  return { json, bin };
}

/** The first `length` numbers of a list of the file, or null when it is not one. */
function numbers(value: unknown, length: number): number[] | null {
  const list = Array.isArray(value) ? value.slice(0, length) : [];
  return list.length === length && list.every(Number.isFinite) ? list : null;
}

/** Whether a value of the file is a position in a list of `count` things. */
const isIndex = (value: unknown, count: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < count;

function dataUri(uri: string): ArrayBuffer {
  const base64 = uri.slice(uri.indexOf(',') + 1);
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}

type Values = Float32Array | Uint32Array | Uint16Array | Uint8Array;

/** Kinds of number an accessor can hold, by their code in the file. */
const NUMBERS = new Map<unknown, any>([
  [5120, Int8Array],
  [5121, Uint8Array],
  [5122, Int16Array],
  [5123, Uint16Array],
  [5125, Uint32Array],
  [5126, Float32Array],
]);

/** The most values an accessor can hold (100 million, some 400 MB as floats). */
const MAX_ACCESSOR_VALUES = 100_000_000;
/** Values the accessors of a model can hold together without data behind them, or reading the same data again. */
const SPARE_VALUES = 10_000_000;
const MAX_NODES = 250_000;
const MAX_IMAGES = 1_000;
/** The most primitives and vertices a model can draw in a frame, counting each node that repeats a mesh. */
const MAX_PRIMITIVES = 50_000;
const MAX_DRAWN_VERTICES = 100_000_000;

/** Reads `count` elements of `size` numbers from the buffers, checking that they are inside of them. */
function readElements(json: any, buffers: ArrayBuffer[], source: any, count: number, size: number): any {
  const Type = NUMBERS.get(source.componentType);
  if (!Type) {
    throw new Error('The model has an accessor of an unknown type');
  }
  if (source.bufferView === undefined) {
    return new Type(count * size);
  }
  const view = json.bufferViews?.[source.bufferView];
  const buffer = buffers[view?.buffer];
  const unit = Type.BYTES_PER_ELEMENT;
  const offset = (view?.byteOffset ?? 0) + (source.byteOffset ?? 0);
  const stride = view?.byteStride ?? size * unit;
  const end = offset + (count > 0 ? (count - 1) * stride + size * unit : 0);
  if (!isIndex(offset, Infinity) || !Number.isInteger(stride) || stride < size * unit || !(end <= buffer?.byteLength)) {
    throw new Error('The model has an accessor outside of its data');
  }
  if (stride === size * unit && offset % unit === 0) {
    return new Type(buffer, offset, count * size);
  }
  const result = new Type(count * size);
  if (stride % unit === 0 && offset % unit === 0) {
    const values = new Type(buffer, offset, Math.floor((end - offset) / unit));
    const step = stride / unit;
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < size; c++) result[i * size + c] = values[i * step + c];
    }
    return result;
  }
  const bytes = new Uint8Array(result.buffer);
  for (let i = 0; i < count; i++) {
    bytes.set(new Uint8Array(buffer, offset + i * stride, size * unit), i * size * unit);
  }
  return result;
}

/** Values an accessor holds. They come from the file: a count that makes no sense would ask for all the memory. */
function accessorValues(accessor: any): number {
  const values = accessor.count * COMPONENTS[accessor.type];
  if (!isIndex(values, MAX_ACCESSOR_VALUES + 1)) {
    throw new Error('The model has an accessor that is too large');
  }
  return values;
}

/** Reads an accessor as a typed array, unpacking interleaved and normalized data. */
function readAccessor(json: any, buffers: ArrayBuffer[], accessor: any): Values {
  const count = accessorValues(accessor);
  const size = COMPONENTS[accessor.type];
  const Type = NUMBERS.get(accessor.componentType);
  let result = readElements(json, buffers, accessor, accessor.count, size);
  if (accessor.sparse) {
    const sparse = accessor.sparse;
    if (!isIndex(sparse.count, accessor.count + 1)) {
      throw new Error('The model has an accessor that is too large');
    }
    const copy = new Type(result);
    const indices = readElements(json, buffers, sparse.indices, sparse.count, 1);
    const values = readElements(json, buffers, { ...sparse.values, componentType: accessor.componentType }, sparse.count, size);
    for (let i = 0; i < sparse.count; i++) {
      for (let c = 0; c < size; c++) copy[indices[i] * size + c] = values[i * size + c];
    }
    result = copy;
  }
  if (Type === Float32Array || Type === Uint32Array || (!accessor.normalized && (Type === Uint16Array || Type === Uint8Array))) {
    return result;
  }
  // Normalized or signed integers become floats.
  const max = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[accessor.componentType as 5120] ?? 1;
  const floats = new Float32Array(count);
  for (let i = 0; i < count; i++) floats[i] = accessor.normalized ? Math.max(result[i] / max, -1) : result[i];
  return floats;
}

function toFloat(array: ArrayLike<number>): Float32Array {
  return array instanceof Float32Array ? array : Float32Array.from(array);
}

function textureRef(json: any, info: any): CyrGltfTextureRef | undefined {
  if (!info) return undefined;
  const texture = json.textures?.[info.index];
  const image = texture?.source;
  if (!isIndex(image, json.images?.length)) return undefined;
  const sampler = texture.sampler === undefined ? undefined : json.samplers?.[texture.sampler];
  return { image, texCoord: info.texCoord ?? 0, repeat: (sampler?.wrapS ?? 10497) === 10497 };
}

function readMaterial(json: any, source: any): CyrGltfMaterial {
  const pbr = source.pbrMetallicRoughness ?? {};
  const strength = source.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
  const emissive = (numbers(source.emissiveFactor, 3) ?? [0, 0, 0]).map((v) => v * strength) as [number, number, number];
  return {
    name: source.name ?? '',
    baseColor: (numbers(pbr.baseColorFactor, 4) ?? [1, 1, 1, 1]) as [number, number, number, number],
    baseColorTexture: textureRef(json, pbr.baseColorTexture),
    metallic: pbr.metallicFactor ?? 1,
    roughness: pbr.roughnessFactor ?? 1,
    metallicRoughnessTexture: textureRef(json, pbr.metallicRoughnessTexture),
    normalTexture: textureRef(json, source.normalTexture),
    normalScale: source.normalTexture?.scale ?? 1,
    occlusionTexture: textureRef(json, source.occlusionTexture),
    emissive,
    emissiveTexture: textureRef(json, source.emissiveTexture),
    alphaMode: source.alphaMode ?? 'OPAQUE',
    alphaCutoff: source.alphaCutoff ?? 0.5,
    doubleSided: source.doubleSided ?? false,
  };
}

const DEFAULT_MATERIAL: CyrGltfMaterial = {
  name: 'Default',
  baseColor: [0.8, 0.8, 0.8, 1],
  metallic: 0,
  roughness: 0.6,
  normalScale: 1,
  emissive: [0, 0, 0],
  alphaMode: 'OPAQUE',
  alphaCutoff: 0.5,
  doubleSided: false,
};

/** Box around some positions, leaving out the ones that are not numbers. */
function boxOf(positions: Float32Array): { min: Vec3; max: Vec3 } {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const value = positions[i + k];
      if (value < min[k] && value > -Infinity) min[k] = value;
      if (value > max[k] && value < Infinity) max[k] = value;
    }
  }
  return min.every((value, k) => value <= max[k]) ? { min, max } : { min: [0, 0, 0], max: [0, 0, 0] };
}

/** Remembers what a function gave for each value: many primitives can share one accessor. */
function once<K, V>(work: (key: K) => V): (key: K) => V {
  const done = new Map<K, V>();
  return (key) => {
    if (!done.has(key)) done.set(key, work(key));
    return done.get(key)!;
  };
}

/**
 * Builds a model from the JSON of a glTF and its buffers. The file is not trusted: its nodes come out
 * as a tree, and every index of the model points to something that is there. `images` are resolved by
 * `resolve`, which turns a relative URI into a URL.
 */
export function cyrBuildGltfModel(json: any, buffers: ArrayBuffer[], resolve: (uri: string) => string): CyrGltfModel {
  const materials = (json.materials ?? []).map((m: any) => readMaterial(json, m));
  materials.push(DEFAULT_MATERIAL);
  const fallback = materials.length - 1;

  // A value takes a byte at least, so a file that is right holds fewer values than bytes. A small one
  // that names the same bytes again and again would grow without end.
  let room = SPARE_VALUES + buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0) * 2;
  const read = once((index: number): Values => {
    const accessor = json.accessors?.[index];
    if (!accessor) {
      throw new Error('The model names an accessor it does not have');
    }
    room -= accessorValues(accessor);
    if (room < 0) {
      throw new Error('The model is too large');
    }
    return readAccessor(json, buffers, accessor);
  });
  const floats = once((index: number) => toFloat(read(index)));
  const largest = once((indices: Values) => {
    let max = 0;
    for (let i = 0; i < indices.length; i++) if (indices[i] > max) max = indices[i];
    return max;
  });
  const boxes = once(boxOf);
  const blank = once((length: number) => new Float32Array(length));

  let parts = 0;
  const readPrimitive = (p: any): CyrGltfPrimitive | null => {
    if (++parts > MAX_PRIMITIVES) {
      throw new Error('The model is too large');
    }
    const positions = floats(p.attributes.POSITION);
    if (json.accessors[p.attributes.POSITION].type !== 'VEC3') {
      throw new Error('The model has positions that are not points');
    }
    const vertices = positions.length / 3;
    const attribute = (name: string, type: 'VEC2' | 'VEC3'): Float32Array | undefined => {
      const index = p.attributes[name];
      const values = index === undefined ? undefined : floats(index);
      // Without a value for each vertex, the graphics card would refuse the whole primitive.
      return values && json.accessors[index].type === type && values.length === vertices * COMPONENTS[type] ? values : undefined;
    };
    const uvs: Float32Array[] = [];
    for (let set = 0; p.attributes[`TEXCOORD_${set}`] !== undefined; set++) {
      uvs.push(attribute(`TEXCOORD_${set}`, 'VEC2') ?? blank(vertices * 2));
    }
    const indices = p.indices === undefined ? undefined : read(p.indices);
    if (indices && (indices instanceof Float32Array || (indices.length > 0 && largest(indices) >= vertices))) {
      return null;
    }
    return { positions, normals: attribute('NORMAL', 'VEC3'), uvs, indices, material: isIndex(p.material, fallback) ? p.material : fallback, ...boxes(positions) };
  };
  const meshes: CyrGltfMesh[] = (json.meshes ?? []).map((mesh: any) => ({
    name: mesh.name ?? '',
    primitives: mesh.primitives
      .filter((p: any) => (p.mode ?? 4) === 4 && p.attributes.POSITION !== undefined)
      .map(readPrimitive)
      .filter((p: CyrGltfPrimitive | null) => p !== null),
  }));

  if (json.nodes?.length > MAX_NODES) {
    throw new Error('The model is too large');
  }
  const nodes: CyrGltfNode[] = (json.nodes ?? []).map((node: any, index: number) => ({
    index,
    name: typeof node.name === 'string' ? node.name : `Node ${index}`,
    children: [],
    mesh: isIndex(node.mesh, meshes.length) ? node.mesh : undefined,
    local: node.matrix
      ? Float32Array.from(numbers(node.matrix, 16) ?? identity())
      : fromTrs(numbers(node.translation, 3) ?? [0, 0, 0], numbers(node.rotation, 4) ?? [0, 0, 0, 1], numbers(node.scale, 3) ?? [1, 1, 1]),
    world: identity(),
  }));

  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  let vertices = 0;
  let primitives = 0;
  let drawn = 0;
  /** Places a node of the scene: its part of the box and of the counts. */
  const place = (node: CyrGltfNode): void => {
    for (const primitive of node.mesh === undefined ? [] : meshes[node.mesh].primitives) {
      const count = primitive.indices?.length ?? primitive.positions.length / 3;
      primitives++;
      vertices += primitive.positions.length / 3;
      triangles += count / 3;
      drawn += count;
      if (primitives > MAX_PRIMITIVES || drawn > MAX_DRAWN_VERTICES) {
        throw new Error('The model is too large');
      }
      const [a, b] = [primitive.min, primitive.max];
      for (const corner of [
        [a[0], a[1], a[2]], [b[0], a[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]],
        [b[0], b[1], a[2]], [b[0], a[1], b[2]], [a[0], b[1], b[2]], [b[0], b[1], b[2]],
      ]) {
        const p = transformPoint(node.world, corner[0], corner[1], corner[2]);
        if (!p.every(Number.isFinite)) continue;
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], p[k]);
          max[k] = Math.max(max[k], p[k]);
        }
      }
    }
  };

  // The nodes of a file should be a tree. Here they become one: each node keeps the first parent that
  // names it, so a node inside itself, one with two parents and one that is not there are left out.
  const taken = new Set<number>();
  const plant = (starts: readonly unknown[], roots: number[] | null): void => {
    const stack: { index: unknown; parent: CyrGltfNode | null }[] = [];
    const add = (list: unknown, parent: CyrGltfNode | null): void => {
      if (!Array.isArray(list)) return;
      for (let i = list.length - 1; i >= 0; i--) stack.push({ index: list[i], parent });
    };
    add(starts, null);
    while (stack.length > 0) {
      const { index, parent } = stack.pop()!;
      if (!isIndex(index, nodes.length) || taken.has(index)) continue;
      taken.add(index);
      const node = nodes[index];
      if (parent) parent.children.push(index);
      else roots?.push(index);
      if (roots) {
        node.world = multiply(parent?.world ?? identity(), node.local);
        place(node);
      }
      add(json.nodes[index].children, node);
    }
  };
  const scene = json.scenes?.[json.scene ?? 0];
  const roots: number[] = [];
  if (scene) plant(scene.nodes ?? [], roots);
  // Without a scene everything is in it. With one, the rest is not drawn, but an annotation can name it.
  const inside = new Set<unknown>();
  for (const node of json.nodes ?? []) {
    if (Array.isArray(node.children)) for (const child of node.children) inside.add(child);
  }
  const all = nodes.map((node) => node.index);
  plant(all.filter((index) => !inside.has(index)), scene ? null : roots);
  // What is left has no start: a loop.
  plant(all, scene ? null : roots);
  if (min[0] === Infinity) {
    min.fill(-1);
    max.fill(1);
  }

  if (json.images?.length > MAX_IMAGES) {
    throw new Error('The model is too large');
  }
  // One file for the images that share their bytes: the renderer decodes it once.
  const files = new Map<number, Blob>();
  const images: (Blob | string)[] = (json.images ?? []).map((image: any) => {
    if (image.uri !== undefined) {
      return image.uri.startsWith('data:') ? image.uri : resolve(image.uri);
    }
    let blob = files.get(image.bufferView);
    if (!blob) {
      const view = json.bufferViews[image.bufferView];
      const bytes = new Uint8Array(buffers[view.buffer], view.byteOffset ?? 0, view.byteLength).slice();
      blob = new Blob([bytes], { type: image.mimeType ?? 'image/png' });
      files.set(image.bufferView, blob);
    }
    return blob;
  });

  return {
    nodes,
    roots,
    meshes,
    materials,
    images,
    min,
    max,
    stats: {
      nodes: nodes.length,
      meshes: meshes.length,
      primitives,
      triangles: Math.round(triangles),
      vertices,
      materials: materials.length - 1,
      textures: json.textures?.length ?? 0,
    },
    ignoredExtensions: (json.extensionsUsed ?? []).filter((name: string) => !SUPPORTED_EXTENSIONS.has(name)),
    copyright: json.asset?.copyright,
  };
}

/** Loads a .gltf (with its .bin and images next to it) or a .glb file. */
export async function cyrLoadGltf(url: string, init?: RequestInit): Promise<CyrGltfModel> {
  const base = new URL(url, globalThis.location?.href);
  const resolve = (uri: string): string => new URL(uri, base).href;
  const response = await fetch(base.href, init);
  if (!response.ok) {
    throw new Error(`Could not load ${url}: ${response.status}`);
  }
  const data = await response.arrayBuffer();
  const isGlb = data.byteLength >= 4 && new DataView(data).getUint32(0, true) === GLB_MAGIC;
  const { json, bin } = isGlb ? cyrParseGlb(data) : { json: JSON.parse(new TextDecoder().decode(data)), bin: undefined };
  const required: string[] = (json.extensionsRequired ?? []).filter((name: string) => !SUPPORTED_EXTENSIONS.has(name));
  if (required.length > 0) {
    throw new Error(`Unsupported extensions: ${required.join(', ')}`);
  }
  const buffers = await Promise.all(
    (json.buffers ?? []).map(async (buffer: any, index: number) => {
      if (buffer.uri === undefined) {
        if (index === 0 && bin) return bin;
        throw new Error('Missing binary chunk');
      }
      if (buffer.uri.startsWith('data:')) return dataUri(buffer.uri);
      // The options (credentials, headers) are for the server of the model: a file that names a
      // buffer somewhere else does not get them.
      const address = new URL(buffer.uri, base);
      const res = await fetch(address.href, address.origin === base.origin ? init : undefined);
      if (!res.ok) throw new Error(`Could not load ${buffer.uri}: ${res.status}`);
      return res.arrayBuffer();
    }),
  );
  return cyrBuildGltfModel(json, buffers, resolve);
}
