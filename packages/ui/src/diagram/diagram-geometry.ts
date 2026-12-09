import type { CyrDiagramEdge, CyrDiagramEdgeKind, CyrDiagramMarker, CyrDiagramSide } from './diagram.models';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Direction that leaves a node through each side. */
export const NORMALS: Record<CyrDiagramSide, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

const round = (value: number) => Math.round(value * 100) / 100;
const pt = (p: Point) => `${round(p.x)},${round(p.y)}`;

export const center = (box: Box): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

/** Point on a side of a box; `offset` goes from 0 (top or left) to 1. */
export function anchor(box: Box, side: CyrDiagramSide, offset = 0.5): Point {
  switch (side) {
    case 'top':
      return { x: box.x + box.width * offset, y: box.y };
    case 'bottom':
      return { x: box.x + box.width * offset, y: box.y + box.height };
    case 'left':
      return { x: box.x, y: box.y + box.height * offset };
    default:
      return { x: box.x + box.width, y: box.y + box.height * offset };
  }
}

/** Side of `from` that faces `to`: horizontal when the boxes are farther apart across than down. */
export function facingSide(from: Box, to: Box | Point): CyrDiagramSide {
  const other: Box = 'width' in to ? to : { ...to, width: 0, height: 0 };
  const gapX = Math.max(other.x - (from.x + from.width), from.x - (other.x + other.width));
  const gapY = Math.max(other.y - (from.y + from.height), from.y - (other.y + other.height));
  const a = center(from);
  const b = center(other);
  if (gapX >= gapY) {
    return b.x >= a.x ? 'right' : 'left';
  }
  return b.y >= a.y ? 'bottom' : 'top';
}

/** Polyline with rounded corners. */
function rounded(points: Point[], radius = 8): string {
  let d = `M${pt(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const corner = points[i];
    const next = points[i + 1];
    const r = Math.min(radius, Math.hypot(corner.x - prev.x, corner.y - prev.y) / 2, Math.hypot(next.x - corner.x, next.y - corner.y) / 2);
    const before = towards(corner, prev, r);
    const after = towards(corner, next, r);
    d += `L${pt(before)}Q${pt(corner)} ${pt(after)}`;
  }
  return d + `L${pt(points[points.length - 1])}`;
}

function towards(from: Point, to: Point, distance: number): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: from.x + ((to.x - from.x) / length) * distance, y: from.y + ((to.y - from.y) / length) * distance };
}

/** Drops repeated points and the middle one of three in a row. */
function simplify(points: Point[]): Point[] {
  const result: Point[] = [];
  for (const point of points) {
    const last = result[result.length - 1];
    if (last && Math.abs(last.x - point.x) < 0.5 && Math.abs(last.y - point.y) < 0.5) {
      continue;
    }
    const before = result[result.length - 2];
    if (before && last && ((Math.abs(before.x - last.x) < 0.5 && Math.abs(last.x - point.x) < 0.5) || (Math.abs(before.y - last.y) < 0.5 && Math.abs(last.y - point.y) < 0.5))) {
      result[result.length - 1] = point;
      continue;
    }
    result.push(point);
  }
  return result;
}

/** Middle segment of a right-angle route, which can be dragged across: along `axis`, at `origin + elbow`. */
export interface Elbow {
  readonly point: Point;
  readonly axis: 'x' | 'y';
  /** Coordinate of the source end on `axis`; the segment sits at `origin + elbow`. */
  readonly origin: number;
}

/**
 * Right-angle route between two anchors that leave their nodes along `n1` and `n2`. `elbow` places
 * its middle segment, as a distance from the source end; by default it goes halfway.
 */
function stepPoints(s: Point, n1: Point, t: Point, n2: Point, elbow?: number): { points: Point[]; elbow?: Elbow } {
  const gap = 20;
  const p1 = { x: s.x + n1.x * gap, y: s.y + n1.y * gap };
  const p2 = { x: t.x + n2.x * gap, y: t.y + n2.y * gap };
  const horizontal1 = n1.x !== 0;
  const horizontal2 = n2.x !== 0;
  const at = (axis: 'x' | 'y', fallback: number) => (elbow === undefined ? fallback : s[axis] + elbow);
  if (horizontal1 && horizontal2) {
    const ahead = n1.x > 0 ? p2.x >= p1.x : p2.x <= p1.x;
    if (ahead && n1.x === -n2.x) {
      const mx = at('x', (s.x + t.x) / 2);
      return { points: [s, { x: mx, y: s.y }, { x: mx, y: t.y }, t], elbow: { point: { x: mx, y: (s.y + t.y) / 2 }, axis: 'x', origin: s.x } };
    }
    const my = at('y', (s.y + t.y) / 2);
    return { points: [s, p1, { x: p1.x, y: my }, { x: p2.x, y: my }, p2, t], elbow: { point: { x: (p1.x + p2.x) / 2, y: my }, axis: 'y', origin: s.y } };
  }
  if (!horizontal1 && !horizontal2) {
    const ahead = n1.y > 0 ? p2.y >= p1.y : p2.y <= p1.y;
    if (ahead && n1.y === -n2.y) {
      const my = at('y', (s.y + t.y) / 2);
      return { points: [s, { x: s.x, y: my }, { x: t.x, y: my }, t], elbow: { point: { x: (s.x + t.x) / 2, y: my }, axis: 'y', origin: s.y } };
    }
    const mx = at('x', (s.x + t.x) / 2);
    return { points: [s, p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2, t], elbow: { point: { x: mx, y: (p1.y + p2.y) / 2 }, axis: 'x', origin: s.x } };
  }
  return { points: horizontal1 ? [s, p1, { x: p2.x, y: p1.y }, p2, t] : [s, p1, { x: p1.x, y: p2.y }, p2, t] };
}

/** Point halfway along a polyline. */
function halfway(points: Point[]): Point {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  let left = lengths.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      return towards(points[i], points[i + 1], left);
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}

/** Where the curve of a connection is pulled, as offsets from its two ends. */
export interface Controls {
  readonly source: Point;
  readonly target: Point;
}

export interface EdgeShape {
  readonly d: string;
  readonly middle: Point;
  /** Control points of a curve, for the handles that bend it; absent on other shapes. */
  readonly c1?: Point;
  readonly c2?: Point;
  /** Middle segment of a right-angle route, for the handle that moves it. */
  readonly elbow?: Elbow;
  /** True when the path goes around nodes instead of taking its usual shape. */
  readonly detoured?: boolean;
}

/** SVG path of a connection and the point for its label; `controls` bends a curve by hand. */
export function edgePath(kind: CyrDiagramEdgeKind, s: Point, n1: Point, t: Point, n2: Point, controls?: Controls, elbow?: number): EdgeShape {
  if (kind === 'straight') {
    return { d: `M${pt(s)}L${pt(t)}`, middle: { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 } };
  }
  if (kind === 'step') {
    const route = stepPoints(s, n1, t, n2, elbow);
    const points = simplify(route.points);
    return { d: rounded(points), middle: halfway(points), elbow: route.elbow };
  }
  const reach = Math.max(24, Math.min(160, Math.hypot(t.x - s.x, t.y - s.y) / 2));
  const c1 = controls ? { x: s.x + controls.source.x, y: s.y + controls.source.y } : { x: s.x + n1.x * reach, y: s.y + n1.y * reach };
  const c2 = controls ? { x: t.x + controls.target.x, y: t.y + controls.target.y } : { x: t.x + n2.x * reach, y: t.y + n2.y * reach };
  const middle = {
    x: 0.125 * s.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * t.x,
    y: 0.125 * s.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * t.y,
  };
  return { d: `M${pt(s)}C${pt(c1)} ${pt(c2)} ${pt(t)}`, middle, c1, c2 };
}

const grow = (box: Box, by: number): Box => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const inside = (p: Point, box: Box) => p.x > box.x && p.x < box.x + box.width && p.y > box.y && p.y < box.y + box.height;

/** Points along the drawn shape of a connection, to test if it crosses a node. */
function trace(kind: CyrDiagramEdgeKind, s: Point, n1: Point, t: Point, n2: Point): Point[] {
  const corners = kind === 'step' ? simplify(stepPoints(s, n1, t, n2).points) : null;
  const points: Point[] = [];
  if (kind === 'bezier') {
    const reach = Math.max(24, Math.min(160, Math.hypot(t.x - s.x, t.y - s.y) / 2));
    const c1 = { x: s.x + n1.x * reach, y: s.y + n1.y * reach };
    const c2 = { x: t.x + n2.x * reach, y: t.y + n2.y * reach };
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const a = (1 - u) ** 3;
      const b = 3 * u * (1 - u) ** 2;
      const c = 3 * u * u * (1 - u);
      const d = u ** 3;
      points.push({ x: a * s.x + b * c1.x + c * c2.x + d * t.x, y: a * s.y + b * c1.y + c * c2.y + d * t.y });
    }
    return points;
  }
  const line = corners ?? [s, t];
  for (let i = 1; i < line.length; i++) {
    const length = Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
    const steps = Math.max(1, Math.ceil(length / 8));
    for (let j = 0; j <= steps; j++) {
      points.push(towards(line[i - 1], line[i], (length * j) / steps));
    }
  }
  return points;
}

/** Binary heap of states by cost, for the route search. */
class Queue<T> {
  private readonly items: { cost: number; value: T }[] = [];
  get size(): number {
    return this.items.length;
  }
  push(cost: number, value: T): void {
    const items = this.items;
    items.push({ cost, value });
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent].cost <= items[i].cost) {
        break;
      }
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }
  pop(): { cost: number; value: T } {
    const items = this.items;
    const top = items[0];
    const last = items.pop()!;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && items[left].cost < items[smallest].cost) {
          smallest = left;
        }
        if (right < items.length && items[right].cost < items[smallest].cost) {
          smallest = right;
        }
        if (smallest === i) {
          break;
        }
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

/**
 * Right-angle route from `a` (leaving along `n1`) to `b` (arriving against `n2`) that goes around
 * the boxes, with as few turns as it can. Null when there is no way through.
 */
function detour(a: Point, n1: Point, b: Point, n2: Point, boxes: readonly Box[]): Point[] | null {
  const sorted = (values: number[]) => [...new Set(values.map((value) => Math.round(value * 2) / 2))].sort((p, q) => p - q);
  const xs = sorted([a.x, b.x, ...boxes.flatMap((box) => [box.x, box.x + box.width])]);
  const ys = sorted([a.y, b.y, ...boxes.flatMap((box) => [box.y, box.y + box.height])]);
  // Lines halfway between two boxes keep the route in the middle of the channels.
  const middles = (values: number[]) => values.slice(1).map((value, i) => (value + values[i]) / 2);
  const gridX = sorted([...xs, ...middles(xs)]);
  const gridY = sorted([...ys, ...middles(ys)]);
  const blocked = (p: Point) => boxes.some((box) => inside(p, box));
  const indexX = new Map(gridX.map((value, i) => [value, i]));
  const indexY = new Map(gridY.map((value, i) => [value, i]));
  const key = (i: number, j: number, dir: number) => (i * gridY.length + j) * 4 + dir;
  // Directions: 0 right, 1 down, 2 left, 3 up.
  const DIRS = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const;
  const dirOf = (n: Point) => (n.x > 0 ? 0 : n.y > 0 ? 1 : n.x < 0 ? 2 : 3);
  const start = { i: indexX.get(Math.round(a.x * 2) / 2)!, j: indexY.get(Math.round(a.y * 2) / 2)! };
  const goal = { i: indexX.get(Math.round(b.x * 2) / 2)!, j: indexY.get(Math.round(b.y * 2) / 2)! };
  const arrive = dirOf({ x: -n2.x, y: -n2.y });
  const turn = 40;
  const best = new Map<number, number>();
  const from = new Map<number, number>();
  const queue = new Queue<{ i: number; j: number; dir: number }>();
  const first = key(start.i, start.j, dirOf(n1));
  best.set(first, 0);
  queue.push(0, { i: start.i, j: start.j, dir: dirOf(n1) });
  let end: number | null = null;
  while (queue.size > 0) {
    const { cost, value } = queue.pop();
    const here = key(value.i, value.j, value.dir);
    if (cost > (best.get(here) ?? Infinity)) {
      continue;
    }
    if (value.i === goal.i && value.j === goal.j) {
      end = here;
      break;
    }
    for (let dir = 0; dir < 4; dir++) {
      if (dir === (value.dir + 2) % 4) {
        continue;
      }
      const i = value.i + DIRS[dir][0];
      const j = value.j + DIRS[dir][1];
      if (i < 0 || j < 0 || i >= gridX.length || j >= gridY.length) {
        continue;
      }
      const p = { x: gridX[i], y: gridY[j] };
      const q = { x: gridX[value.i], y: gridY[value.j] };
      const isGoal = i === goal.i && j === goal.j;
      if ((!isGoal && blocked(p)) || blocked({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 })) {
        continue;
      }
      let next = cost + Math.abs(p.x - q.x) + Math.abs(p.y - q.y) + (dir === value.dir ? 0 : turn);
      if (isGoal && dir !== arrive) {
        next += turn * 2;
      }
      const k = key(i, j, dir);
      if (next < (best.get(k) ?? Infinity)) {
        best.set(k, next);
        from.set(k, here);
        queue.push(next, { i, j, dir });
      }
    }
  }
  if (end === null) {
    return null;
  }
  const points: Point[] = [];
  for (let k: number | undefined = end; k !== undefined; k = from.get(k)) {
    const cell = Math.floor(k / 4);
    points.push({ x: gridX[Math.floor(cell / gridY.length)], y: gridY[cell % gridY.length] });
  }
  return points.reverse();
}

/**
 * Path of a connection that does not pass under other nodes: the usual shape when it is clear,
 * otherwise a route around the nodes in its way (rounded for curves and steps).
 */
export function routePath(
  kind: CyrDiagramEdgeKind,
  s: Point,
  n1: Point,
  t: Point,
  n2: Point,
  obstacles: readonly Box[],
  ends: readonly Box[] = [],
  controls?: Controls,
  elbow?: number,
): EdgeShape {
  const plain = edgePath(kind, s, n1, t, n2, controls, elbow);
  // A shape set by hand is kept.
  if (controls || elbow !== undefined || (obstacles.length === 0 && ends.length === 0)) {
    return plain;
  }
  // Other nodes count with a small margin; the nodes it joins only when the line goes through them.
  const near = obstacles.map((box) => grow(box, 4));
  const own = ends.map((box) => grow(box, -2));
  const crosses = trace(kind, s, n1, t, n2).some((p) => near.some((box) => inside(p, box)) || own.some((box) => inside(p, box)));
  if (!crosses) {
    return plain;
  }
  const gap = 20;
  const a = { x: s.x + n1.x * gap, y: s.y + n1.y * gap };
  const b = { x: t.x + n2.x * gap, y: t.y + n2.y * gap };
  const route = detour(a, n1, b, n2, [...obstacles, ...ends].map((box) => grow(box, 16)));
  if (!route) {
    return plain;
  }
  const points = simplify([s, ...route, t]);
  return { d: kind === 'straight' ? `M${points.map(pt).join('L')}` : rounded(points, kind === 'bezier' ? 18 : 8), middle: halfway(points), detoured: true };
}

/** Drawing of an end: strokes, filled shapes and hollow circles. */
export interface MarkerShape {
  readonly stroke: string;
  readonly fill: string;
  readonly circles: readonly { cx: number; cy: number }[];
}

/**
 * Shape of a marker at `p`, the end of a line that leaves the node along `n`. `n` points away
 * from the node, towards the rest of the line.
 */
export function markerShape(marker: CyrDiagramMarker, p: Point, n: Point): MarkerShape {
  const v = { x: -n.y, y: n.x };
  const at = (along: number, across = 0): Point => ({ x: p.x + n.x * along + v.x * across, y: p.y + n.y * along + v.y * across });
  const bar = (along: number) => `M${pt(at(along, -6))}L${pt(at(along, 6))}`;
  const foot = `M${pt(at(0, -7))}L${pt(at(12))}L${pt(at(0, 7))}M${pt(at(0))}L${pt(at(12))}`;
  const circle = (along: number) => ({ cx: round(at(along).x), cy: round(at(along).y) });
  switch (marker) {
    case 'arrow':
      return { stroke: '', fill: `M${pt(at(0))}L${pt(at(10, -5))}L${pt(at(10, 5))}Z`, circles: [] };
    case 'arrow-open':
      return { stroke: `M${pt(at(10, -5))}L${pt(at(0))}L${pt(at(10, 5))}`, fill: '', circles: [] };
    case 'dot':
      return { stroke: '', fill: `M${pt(at(0, -3.5))}a3.5,3.5 0 1 0 0.01,0Z`, circles: [] };
    case 'circle':
      return { stroke: '', fill: '', circles: [circle(5)] };
    case 'many':
      return { stroke: foot, fill: '', circles: [] };
    case 'only-one':
      return { stroke: `${bar(8)}${bar(14)}M${pt(at(0))}L${pt(at(14))}`, fill: '', circles: [] };
    case 'zero-or-one':
      return { stroke: `${bar(8)}M${pt(at(0))}L${pt(at(8))}`, fill: '', circles: [circle(17)] };
    case 'one-or-many':
      return { stroke: `${foot}${bar(17)}`, fill: '', circles: [] };
    case 'zero-or-many':
      return { stroke: foot, fill: '', circles: [circle(17)] };
    default:
      return { stroke: '', fill: '', circles: [] };
  }
}

/** How far the line stops before an end, so a marker covers it cleanly. */
export function markerInset(marker: CyrDiagramMarker): number {
  return marker === 'arrow' ? 4 : marker === 'circle' ? 9 : marker === 'dot' ? 2 : 0;
}

/**
 * Nodes and connections reached from `start` by following the connections: forward (towards the
 * targets), backward (towards the sources) or both. The result includes the starting nodes, and
 * is ready for the `highlight` input.
 */
export function cyrDiagramReach(
  edges: readonly CyrDiagramEdge[],
  start: string | readonly string[],
  direction: 'forward' | 'backward' | 'both' = 'forward',
): string[] {
  const seen = new Set<string>(typeof start === 'string' ? [start] : start);
  const result = new Set<string>(seen);
  const queue = [...seen];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const edge of edges) {
      const next =
        direction !== 'backward' && edge.source === id ? edge.target : direction !== 'forward' && edge.target === id ? edge.source : null;
      if (next === null) {
        continue;
      }
      result.add(edge.id);
      if (!seen.has(next)) {
        seen.add(next);
        result.add(next);
        queue.push(next);
      }
    }
  }
  return [...result];
}
