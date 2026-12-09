import { invert, transformDirection, transformPoint, type Mat4, type Vec3 } from './math';
import type { CyrGltfModel } from './gltf-loader';

/** Where a ray meets the model. */
export interface CyrRayHit {
  /** Distance from the origin, in scene units. */
  readonly distance: number;
  readonly point: Vec3;
  /** Index of the node whose mesh was hit. */
  readonly node: number;
}

export interface CyrRayOptions {
  /** Nodes not drawn: they and their children are skipped. */
  readonly hidden?: ReadonlySet<number>;
  /** Nodes that do not count, such as the part an annotation sits on. */
  readonly ignore?: ReadonlySet<number>;
  /** Hits beyond this distance do not count. */
  readonly maxDistance?: number;
  /** Stop at the first hit, for a visibility test, instead of finding the nearest. */
  readonly any?: boolean;
}

/** Inverse world matrices, computed once per model. */
const inverses = new WeakMap<CyrGltfModel, Mat4[]>();

function inverseOf(model: CyrGltfModel, node: number): Mat4 {
  let list = inverses.get(model);
  if (!list) {
    list = [];
    inverses.set(model, list);
  }
  return (list[node] ??= invert(model.nodes[node].world));
}

/** Entry distance of a ray into a box, or Infinity when it misses. */
function boxEntry(origin: Vec3, dir: Vec3, min: Vec3, max: Vec3): number {
  let near = -Infinity;
  let far = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(dir[k]) < 1e-12) {
      if (origin[k] < min[k] || origin[k] > max[k]) return Infinity;
      continue;
    }
    const a = (min[k] - origin[k]) / dir[k];
    const b = (max[k] - origin[k]) / dir[k];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return far >= Math.max(near, 0) ? Math.max(near, 0) : Infinity;
}

/**
 * Casts a ray against the triangles of the model, on the CPU. `dir` must have length 1, so the
 * distances are in scene units. Transparent (blended) materials let the ray through.
 */
export function cyrRaycast(model: CyrGltfModel, origin: Vec3, dir: Vec3, options: CyrRayOptions = {}): CyrRayHit | null {
  let best: CyrRayHit | null = null;
  let limit = options.maxDistance ?? Infinity;
  const stack = [...model.roots];
  while (stack.length) {
    const index = stack.pop()!;
    if (options.hidden?.has(index) || options.ignore?.has(index)) continue;
    const node = model.nodes[index];
    stack.push(...node.children);
    if (node.mesh === undefined) continue;
    const inverse = inverseOf(model, index);
    // In the space of the mesh the parameter t keeps measuring scene distance.
    const o = transformPoint(inverse, origin[0], origin[1], origin[2]);
    const d = transformDirection(inverse, dir[0], dir[1], dir[2]);
    for (const primitive of model.meshes[node.mesh].primitives) {
      if (model.materials[primitive.material]?.alphaMode === 'BLEND') continue;
      if (boxEntry(o, d, primitive.min, primitive.max) > limit) continue;
      const p = primitive.positions;
      const indices = primitive.indices;
      const count = indices ? indices.length : p.length / 3;
      for (let i = 0; i + 2 < count; i += 3) {
        const ia = (indices ? indices[i] : i) * 3;
        const ib = (indices ? indices[i + 1] : i + 1) * 3;
        const ic = (indices ? indices[i + 2] : i + 2) * 3;
        // Möller–Trumbore, both faces.
        const e1x = p[ib] - p[ia], e1y = p[ib + 1] - p[ia + 1], e1z = p[ib + 2] - p[ia + 2];
        const e2x = p[ic] - p[ia], e2y = p[ic + 1] - p[ia + 1], e2z = p[ic + 2] - p[ia + 2];
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det;
        const tx = o[0] - p[ia], ty = o[1] - p[ia + 1], tz = o[2] - p[ia + 2];
        const u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t <= 1e-6 || t >= limit) continue;
        best = { distance: t, point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t], node: index };
        if (options.any) return best;
        limit = t;
      }
    }
  }
  return best;
}

/** Bounds of a node and its children in the scene, or null when it has no mesh. */
export function cyrNodeBounds(model: CyrGltfModel, node: number): { min: Vec3; max: Vec3 } | null {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  const stack = [node];
  while (stack.length) {
    const index = stack.pop()!;
    const current = model.nodes[index];
    stack.push(...current.children);
    if (current.mesh === undefined) continue;
    for (const primitive of model.meshes[current.mesh].primitives) {
      for (let corner = 0; corner < 8; corner++) {
        const q = transformPoint(
          current.world,
          corner & 1 ? primitive.max[0] : primitive.min[0],
          corner & 2 ? primitive.max[1] : primitive.min[1],
          corner & 4 ? primitive.max[2] : primitive.min[2],
        );
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], q[k]);
          max[k] = Math.max(max[k], q[k]);
        }
      }
    }
  }
  return Number.isFinite(min[0]) ? { min, max } : null;
}

/** Indices of a node and all of its children. */
export function cyrNodeBranch(model: CyrGltfModel, node: number): Set<number> {
  const branch = new Set<number>();
  const stack = [node];
  while (stack.length) {
    const index = stack.pop()!;
    branch.add(index);
    stack.push(...model.nodes[index].children);
  }
  return branch;
}
