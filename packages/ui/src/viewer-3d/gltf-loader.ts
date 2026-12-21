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

function dataUri(uri: string): ArrayBuffer {
  const base64 = uri.slice(uri.indexOf(',') + 1);
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}

/** The most values an accessor can hold (100 million, some 400 MB as floats). */
const MAX_ACCESSOR_VALUES = 100_000_000;

/** Reads an accessor as a typed array, unpacking interleaved and normalized data. */
function readAccessor(json: any, buffers: ArrayBuffer[], index: number): Float32Array | Uint32Array | Uint16Array | Uint8Array {
  const accessor = json.accessors[index];
  const size = COMPONENTS[accessor.type];
  const count = accessor.count * size;
  // The count comes from the file: one that makes no sense would ask for all the memory.
  if (!Number.isInteger(count) || count < 0 || count > MAX_ACCESSOR_VALUES) {
    throw new Error('The model has an accessor that is too large');
  }
  const Type = ({ 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as any)[
    accessor.componentType
  ];
  let result: any;
  if (accessor.bufferView === undefined) {
    result = new Type(count);
  } else {
    const view = json.bufferViews[accessor.bufferView];
    const buffer = buffers[view.buffer];
    const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const elementBytes = size * Type.BYTES_PER_ELEMENT;
    const stride = view.byteStride ?? elementBytes;
    if (stride === elementBytes && offset % Type.BYTES_PER_ELEMENT === 0) {
      result = new Type(buffer, offset, count);
    } else {
      result = new Type(count);
      const source = new Uint8Array(buffer);
      const bytes = new Uint8Array(result.buffer);
      for (let i = 0; i < accessor.count; i++) {
        bytes.set(source.subarray(offset + i * stride, offset + i * stride + elementBytes), i * elementBytes);
      }
    }
  }
  if (accessor.sparse) {
    const sparse = accessor.sparse;
    const copy = new Type(result);
    const indices = readAccessor(
      { accessors: [{ ...sparse.indices, type: 'SCALAR', count: sparse.count, bufferView: sparse.indices.bufferView }], bufferViews: json.bufferViews },
      buffers,
      0,
    );
    const values = readAccessor(
      { accessors: [{ ...sparse.values, type: accessor.type, componentType: accessor.componentType, count: sparse.count }], bufferViews: json.bufferViews },
      buffers,
      0,
    );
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
  if (image === undefined) return undefined;
  const sampler = texture.sampler === undefined ? undefined : json.samplers?.[texture.sampler];
  return { image, texCoord: info.texCoord ?? 0, repeat: (sampler?.wrapS ?? 10497) === 10497 };
}

function readMaterial(json: any, source: any): CyrGltfMaterial {
  const pbr = source.pbrMetallicRoughness ?? {};
  const strength = source.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
  const emissive = (source.emissiveFactor ?? [0, 0, 0]).map((v: number) => v * strength);
  return {
    name: source.name ?? '',
    baseColor: pbr.baseColorFactor ?? [1, 1, 1, 1],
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

/**
 * Builds a model from the JSON of a glTF and its buffers. `images` are resolved by `resolve`,
 * which turns a relative URI into a URL.
 */
export function cyrBuildGltfModel(json: any, buffers: ArrayBuffer[], resolve: (uri: string) => string): CyrGltfModel {
  const materials = (json.materials ?? []).map((m: any) => readMaterial(json, m));
  materials.push(DEFAULT_MATERIAL);
  const fallback = materials.length - 1;

  const meshes: CyrGltfMesh[] = (json.meshes ?? []).map((mesh: any) => ({
    name: mesh.name ?? '',
    primitives: mesh.primitives
      .filter((p: any) => (p.mode ?? 4) === 4 && p.attributes.POSITION !== undefined)
      .map((p: any): CyrGltfPrimitive => {
        const uvs: Float32Array[] = [];
        for (let set = 0; p.attributes[`TEXCOORD_${set}`] !== undefined; set++) {
          uvs.push(toFloat(readAccessor(json, buffers, p.attributes[`TEXCOORD_${set}`])));
        }
        const accessor = json.accessors[p.attributes.POSITION];
        return {
          positions: toFloat(readAccessor(json, buffers, p.attributes.POSITION)),
          normals: p.attributes.NORMAL === undefined ? undefined : toFloat(readAccessor(json, buffers, p.attributes.NORMAL)),
          uvs,
          indices: p.indices === undefined ? undefined : (readAccessor(json, buffers, p.indices) as Uint32Array | Uint16Array | Uint8Array),
          material: p.material ?? fallback,
          min: accessor.min ?? [0, 0, 0],
          max: accessor.max ?? [0, 0, 0],
        };
      }),
  }));

  const nodes: CyrGltfNode[] = (json.nodes ?? []).map((node: any, index: number) => ({
    index,
    name: node.name ?? `Node ${index}`,
    children: node.children ?? [],
    mesh: node.mesh,
    local: node.matrix
      ? Float32Array.from(node.matrix)
      : fromTrs(node.translation ?? [0, 0, 0], node.rotation ?? [0, 0, 0, 1], node.scale ?? [1, 1, 1]),
    world: identity(),
  }));
  const scene = json.scenes?.[json.scene ?? 0];
  const roots: number[] = scene?.nodes ?? nodes.map((n) => n.index).filter((i) => !nodes.some((n) => n.children.includes(i)));

  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  // The nodes of a file are a tree; one that names itself, or a node that is not there, is skipped.
  const visited = new Set<number>();
  const visit = (index: number, parent: Mat4): void => {
    const node = nodes[index];
    if (node === undefined || visited.has(index)) return;
    visited.add(index);
    node.world = multiply(parent, node.local);
    if (node.mesh !== undefined) {
      for (const primitive of meshes[node.mesh]?.primitives ?? []) {
        const [a, b] = [primitive.min, primitive.max];
        for (const corner of [
          [a[0], a[1], a[2]], [b[0], a[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]],
          [b[0], b[1], a[2]], [b[0], a[1], b[2]], [a[0], b[1], b[2]], [b[0], b[1], b[2]],
        ]) {
          const p = transformPoint(node.world, corner[0], corner[1], corner[2]);
          for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], p[k]);
            max[k] = Math.max(max[k], p[k]);
          }
        }
      }
    }
    for (const child of node.children) visit(child, node.world);
  };
  for (const root of roots) visit(root, identity());
  if (min[0] === Infinity) {
    min.fill(-1);
    max.fill(1);
  }

  const images: (Blob | string)[] = (json.images ?? []).map((image: any) => {
    if (image.uri !== undefined) {
      return image.uri.startsWith('data:') ? image.uri : resolve(image.uri);
    }
    const view = json.bufferViews[image.bufferView];
    const bytes = new Uint8Array(buffers[view.buffer], view.byteOffset ?? 0, view.byteLength);
    return new Blob([bytes.slice()], { type: image.mimeType ?? 'image/png' });
  });

  let triangles = 0;
  let vertices = 0;
  let primitives = 0;
  const counted = new Set<number>();
  const countNode = (index: number): void => {
    const node = nodes[index];
    if (node === undefined || counted.has(index)) return;
    counted.add(index);
    for (const primitive of node.mesh === undefined ? [] : (meshes[node.mesh]?.primitives ?? [])) {
      primitives++;
      vertices += primitive.positions.length / 3;
      triangles += (primitive.indices?.length ?? primitive.positions.length / 3) / 3;
    }
    node.children.forEach(countNode);
  };
  roots.forEach(countNode);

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
