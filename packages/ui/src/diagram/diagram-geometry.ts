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

''/** Binary heap of states by cost, for the route search. */
class Queue {
  private readonly costs: number[] = [];
  private readonly states: number[] = [];
  get size(): number {
    return this.costs.length;
  }
  private swap(i: number, j: number): void {
    const { costs, states } = this;
    [costs[i], costs[j]] = [costs[j], costs[i]];
    [states[i], states[j]] = [states[j], states[i]];
  }
  push(cost: number, state: number): void {
    const { costs, states } = this;
    costs.push(cost);
    states.push(state);
    let i = costs.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (costs[parent] <= costs[i]) {
        break;
      }
      this.swap(parent, i);
      i = parent;
    }
  }
  pop(): { cost: number; state: number } {
    const { costs, states } = this;
    const top = { cost: costs[0], state: states[0] };
    const cost = costs.pop()!;
    const state = states.pop()!;
    if (costs.length > 0) {
      costs[0] = cost;
      states[0] = state;
      let i = 0;
      for (;;) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        if (left < costs.length && costs[left] < costs[smallest]) {
          smallest = left;
        }
        if (right < costs.length && costs[right] < costs[smallest]) {
          smallest = right;
        }
        if (smallest === i) {
          break;
        }
        this.swap(smallest, i);
        i = smallest;
      }
    }
    return top;
  }
}

/** Cost of a turn, as a length: a route takes a longer way rather than one more corner. */
const TURN = 40;

/** Positions of the first and the last value strictly between `from` and `to`, in a sorted list. */
function between(values: ArrayLike<number>, from: number, to: number): [number, number] {
  let first = 0;
  while (first < values.length && values[first] <= from) {
    first++;
  }
  let last = first;
  while (last < values.length && values[last] < to) {
    last++;
  }
  return [first, last - 1];
}

/**
 * Right-angle route from `a` (leaving along `n1`) to `b` (arriving against `n2`) that goes around
 * the boxes, with as few turns as it can. Null when there is no way through.
 */
function detour(a: Point, n1: Point, b: Point, n2: Point, boxes: readonly Box[], ahead: boolean): Point[] | null {
  const sorted = (values: number[]) => [...new Set(values.map((value) => Math.round(value * 2) / 2))].sort((p, q) => p - q);
  // The lines are at half units. The ones along a box go out to the next one: inside of it, nothing could follow them.
  const out = (from: number, size: number) => [Math.floor(from * 2) / 2, Math.ceil((from + size) * 2) / 2];
  const xs = sorted([a.x, b.x, ...boxes.flatMap((box) => out(box.x, box.width))]);
  const ys = sorted([a.y, b.y, ...boxes.flatMap((box) => out(box.y, box.height))]);
  // Lines halfway between two boxes keep the route in the middle of the channels.
  const middles = (values: number[]) => values.slice(1).map((value, i) => (value + values[i]) / 2);
  const gridX = sorted([...xs, ...middles(xs)]);
  const gridY = sorted([...ys, ...middles(ys)]);
  const rows = gridY.length;
  // What the boxes cover, marked once: the crossings, and the steps from each one to the right and down.
  const stepX = middles(gridX);
  const stepY = middles(gridY);
  const cells = gridX.length * rows;
  const closed = new Uint8Array(cells);
  const closedRight = new Uint8Array(cells);
  const closedDown = new Uint8Array(cells);
  const mark = (marks: Uint8Array, [i0, i1]: [number, number], [j0, j1]: [number, number]) => {
    for (let i = i0; i <= i1; i++) {
      marks.fill(1, i * rows + j0, i * rows + j1 + 1);
    }
  };
  for (const box of boxes) {
    const right = box.x + box.width;
    const bottom = box.y + box.height;
    const columns = between(gridX, box.x, right);
    const lines = between(gridY, box.y, bottom);
    mark(closed, columns, lines);
    mark(closedRight, between(stepX, box.x, right), lines);
    mark(closedDown, columns, between(stepY, box.y, bottom));
  }
  // Directions: 0 right, 1 down, 2 left, 3 up. A state is a crossing and the direction it is reached in.
  const dirOf = (n: Point) => (n.x > 0 ? 0 : n.y > 0 ? 1 : n.x < 0 ? 2 : 3);
  const cellOf = (p: Point) => gridX.indexOf(Math.round(p.x * 2) / 2) * rows + gridY.indexOf(Math.round(p.y * 2) / 2);
  const goal = cellOf(b);
  const arrive = dirOf({ x: -n2.x, y: -n2.y });
  const best = new Float64Array(cells * 4).fill(Infinity);
  const from = new Int32Array(cells * 4).fill(-1);
  const queue = new Queue();
  const first = cellOf(a) * 4 + dirOf(n1);
  // The search goes first where the line looks shorter: a state counts what is left at the least,
  // as if there were nothing in the way.
  const left = (cell: number, dir: number): number => {
    if (!ahead) {
      return 0;
    }
    const x = gridX[Math.floor(goal / rows)] - gridX[Math.floor(cell / rows)];
    const y = gridY[goal % rows] - gridY[cell % rows];
    const along = dir === 0 ? x : dir === 1 ? y : dir === 2 ? -x : -y;
    const aside = dir % 2 === 0 ? y : x;
    const turns = along < 0 ? 2 : aside !== 0 ? 1 : along > 0 && dir !== arrive ? 2 : 0;
    return Math.abs(x) + Math.abs(y) + turns * TURN;
  };
  best[first] = 0;
  queue.push(left(first >> 2, first & 3), first);
  while (queue.size > 0) {
    const { cost: guess, state } = queue.pop();
    const cost = best[state];
    if (guess > cost + left(state >> 2, state & 3)) {
      continue;
    }
    const cell = state >> 2;
    if (cell === goal) {
      const points: Point[] = [];
      for (let k = state; k !== -1; k = from[k]) {
        points.push({ x: gridX[Math.floor((k >> 2) / rows)], y: gridY[(k >> 2) % rows] });
      }
      return points.reverse();
    }
    const heading = state & 3;
    const i = Math.floor(cell / rows);
    const j = cell % rows;
    for (let dir = 0; dir < 4; dir++) {
      if (dir === (heading + 2) % 4 || (dir === 0 && i === gridX.length - 1) || (dir === 1 && j === rows - 1) || (dir === 2 && i === 0) || (dir === 3 && j === 0)) {
        continue;
      }
      const next = dir === 0 ? cell + rows : dir === 1 ? cell + 1 : dir === 2 ? cell - rows : cell - 1;
      if ((next !== goal && closed[next]) || (dir === 0 ? closedRight[cell] : dir === 1 ? closedDown[cell] : dir === 2 ? closedRight[next] : closedDown[next])) {
        continue;
      }
      const length = dir === 0 ? gridX[i + 1] - gridX[i] : dir === 1 ? gridY[j + 1] - gridY[j] : dir === 2 ? gridX[i] - gridX[i - 1] : gridY[j] - gridY[j - 1];
      const total = cost + length + (dir === heading ? 0 : TURN) + (next === goal && dir !== arrive ? TURN * 2 : 0);
      const k = next * 4 + dir;
      if (total < best[k]) {
        best[k] = total;
        from[k] = state;
        queue.push(total + left(next, dir), k);
      }
    }
  }
  return null;
}

/** Whether a right-angle line goes through the inside of a box. */
function passes(points: readonly Point[], box: Box): boolean {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1];
    const q = points[i];
    if (
      Math.max(p.x, q.x) > box.x &&
      Math.min(p.x, q.x) < box.x + box.width &&
      Math.max(p.y, q.y) > box.y &&
      Math.min(p.y, q.y) < box.y + box.height
    ) {
      return true;
    }
  }
  return false;
}

/** Up to this many nodes, a route looks at all of them at once; past it, only at the ones it meets. */
const FEW_NODES = 16;

/** A connection to draw: its two ends, how it leaves and arrives, and what was set by hand. */
export interface EdgeRequest {
  readonly kind: CyrDiagramEdgeKind;
  readonly s: Point;
  readonly n1: Point;
  readonly t: Point;
  readonly n2: Point;
  readonly controls?: Controls;
  readonly elbow?: number;
}

/** The shape of a connection and what it depends on. */
interface Routed {
  readonly shape: EdgeShape;
  /** Points along its usual shape. */
  readonly usual: readonly Point[];
  /** Nodes it goes around, by position; null when it looked at all of them. Empty for the usual shape. */
  readonly around: ReadonlySet<number> | null;
  /** Every route tried on the way to the last one: a node that lands on any of them changes the result. */
  readonly tried: readonly (readonly Point[])[];
}

/** Margin of a node for the usual shape: other nodes count a little larger; the ones it joins, only when the line goes through them. */
const near = (box: Box, own: boolean) => grow(box, own ? -2 : 4);
/** Room a route leaves around the nodes. */
const clear = (box: Box) => grow(box, 16);

function findRoute(edge: EdgeRequest, boxes: readonly Box[], own: ReadonlySet<number>): Routed {
  const { kind, s, n1, t, n2 } = edge;
  const plain = edgePath(kind, s, n1, t, n2);
  const usual = trace(kind, s, n1, t, n2);
  const met = new Set<number>();
  boxes.forEach((box, i) => {
    const area = near(box, own.has(i));
    if (usual.some((p) => inside(p, area))) {
      met.add(i);
    }
  });
  if (met.size === 0) {
    return { shape: plain, usual, around: met, tried: [] };
  }
  const gap = 20;
  const a = { x: s.x + n1.x * gap, y: s.y + n1.y * gap };
  const b = { x: t.x + n2.x * gap, y: t.y + n2.y * gap };
  const few = boxes.length <= FEW_NODES;
  // Past a few nodes, the search starts with the ones in the way of the usual shape and adds the ones
  // each route meets, until one meets no more. A node far from the connection never counts, so the
  // cost follows what is in the way and not the size of the diagram.
  const areas = boxes.map(clear);
  const around = few ? new Set(boxes.keys()) : new Set([...own, ...met]);
  const tried: Point[][] = [];
  let route: Point[] | null;
  for (;;) {
    route = detour(a, n1, b, n2, few ? areas : [...around].map((i) => areas[i]), !few);
    if (!route || few) {
      break;
    }
    const line = simplify(route);
    tried.push(line);
    const count = around.size;
    areas.forEach((area, i) => {
      if (!around.has(i) && passes(line, area)) {
        around.add(i);
      }
    });
    if (around.size === count) {
      break;
    }
  }
  const depends = { usual, around: few ? null : around, tried };
  if (!route) {
    return { shape: plain, ...depends };
  }
  const points = simplify([s, ...route, t]);
  return {
    shape: { d: kind === 'straight' ? `M${points.map(pt).join('L')}` : rounded(points, kind === 'bezier' ? 18 : 8), middle: halfway(points), detoured: true },
    ...depends,
  };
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
  // A shape set by hand is kept.
  if (controls || elbow !== undefined || (obstacles.length === 0 && ends.length === 0)) {
    return edgePath(kind, s, n1, t, n2, controls, elbow);
  }
  return findRoute({ kind, s, n1, t, n2 }, [...obstacles, ...ends], new Set(ends.map((_, i) => obstacles.length + i))).shape;
}

const sameBox = (a: Box | undefined, b: Box | undefined) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/**
 * Routes of the connections of a diagram, kept from one drawing to the next. Moving a node works out
 * again only its connections, the ones that went around it and the ones it now stands in the way of.
 */
export class EdgeRouter {
  private ids: readonly string[] = [];
  private index = new Map<string, number>();
  private boxes: readonly Box[] = [];
  /** Nodes that moved, changed size, came or went since the last drawing. */
  private changed: { id: string; box: Box | undefined }[] = [];
  private routes = new Map<string, { key: string; around: ReadonlySet<string> | null; routed: Routed }>();
  private used = new Map<string, { key: string; around: ReadonlySet<string> | null; routed: Routed }>();

  /** Starts a drawing with the nodes as they are now. */
  begin(boxes: ReadonlyMap<string, Box>): void {
    const before = new Map(this.ids.map((id, i) => [id, this.boxes[i]]));
    const few = this.boxes.length <= FEW_NODES;
    this.changed = [];
    for (const id of new Set([...before.keys(), ...boxes.keys()])) {
      const box = boxes.get(id);
      if (!sameBox(before.get(id), box)) {
        this.changed.push({ id, box });
      }
    }
    this.ids = [...boxes.keys()];
    this.boxes = [...boxes.values()];
    this.index = new Map(this.ids.map((id, i) => [id, i]));
    this.routes = few === boxes.size <= FEW_NODES ? this.used : new Map();
    this.used = new Map();
  }

  /** Shape of a connection between two nodes of this drawing. */
  route(id: string, source: string, target: string, edge: EdgeRequest): EdgeShape {
    if (edge.controls || edge.elbow !== undefined) {
      return edgePath(edge.kind, edge.s, edge.n1, edge.t, edge.n2, edge.controls, edge.elbow);
    }
    const key = [edge.kind, source, target, edge.s.x, edge.s.y, edge.n1.x, edge.n1.y, edge.t.x, edge.t.y, edge.n2.x, edge.n2.y].join('|');
    let known = this.routes.get(id);
    if (known?.key !== key || this.affects(known, source, target)) {
      const routed = findRoute(edge, this.boxes, new Set([this.index.get(source)!, this.index.get(target)!]));
      known = { key, routed, around: routed.around && new Set([...routed.around].map((i) => this.ids[i])) };
    }
    this.used.set(id, known);
    return known.routed.shape;
  }

  private affects({ around, routed }: { around: ReadonlySet<string> | null; routed: Routed }, source: string, target: string): boolean {
    return this.changed.some(({ id, box }) => {
      if (!around || around.has(id) || id === source || id === target) {
        return true;
      }
      if (!box) {
        return false;
      }
      const area = near(box, false);
      const room = clear(box);
      return routed.usual.some((p) => inside(p, area)) || routed.tried.some((line) => passes(line, room));
    });
  }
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
