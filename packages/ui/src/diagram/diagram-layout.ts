import type { CyrDiagramEdge, CyrDiagramNode } from './diagram.models';

export interface CyrDiagramLayoutOptions {
  /** Where the connections flow: to the right (layers are columns) or down (layers are rows). */
  readonly direction?: 'right' | 'down';
  /** Space between the nodes of a layer, in diagram units. */
  readonly gap?: number;
  /** Space between layers, in diagram units. */
  readonly layerGap?: number;
  /** Size of each node; the node's own width and height win, and 160 × 64 is the fallback. */
  readonly sizes?: Readonly<Record<string, { width: number; height: number }>>;
  /** Top left corner of the result. Default: the top left corner of the nodes as they are. */
  readonly origin?: { x: number; y: number };
}

/**
 * Places the nodes in layers that follow the connections: each node goes one layer after the
 * nodes that lead to it, the order inside a layer reduces crossings, and each node lines up with
 * the ones before it when there is room. Loops are allowed. Returns new nodes; the input is not
 * changed.
 */
export function cyrDiagramLayout(
  nodes: readonly CyrDiagramNode[],
  edges: readonly CyrDiagramEdge[],
  options: CyrDiagramLayoutOptions = {},
): CyrDiagramNode[] {
  if (nodes.length === 0) {
    return [];
  }
  const down = options.direction === 'down';
  const gap = options.gap ?? 40;
  const layerGap = options.layerGap ?? 100;
  const ids = nodes.map((node) => node.id);
  const known = new Set(ids);
  const size = (node: CyrDiagramNode) => {
    const measured = options.sizes?.[node.id];
    return { width: node.width ?? measured?.width ?? 160, height: node.height ?? measured?.height ?? 64 };
  };
  // Length along the flow and across it, for the chosen direction.
  const along = (node: CyrDiagramNode) => (down ? size(node).height : size(node).width);
  const across = (node: CyrDiagramNode) => (down ? size(node).width : size(node).height);

  // Connections without loops: a depth-first walk drops the ones that go back to a node on the path.
  const next = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const edge of edges) {
    if (known.has(edge.source) && known.has(edge.target) && edge.source !== edge.target) {
      next.get(edge.source)!.push(edge.target);
    }
  }
  const state = new Map<string, 1 | 2>();
  const forward: [string, string][] = [];
  const visit = (id: string) => {
    state.set(id, 1);
    for (const target of next.get(id)!) {
      if (state.get(target) === 1) {
        continue;
      }
      forward.push([id, target]);
      if (!state.has(target)) {
        visit(target);
      }
    }
    state.set(id, 2);
  };
  for (const id of ids) {
    if (!state.has(id)) {
      visit(id);
    }
  }

  // Layer of each node: the longest path that reaches it.
  const incoming = new Map<string, string[]>(ids.map((id) => [id, []]));
  const outgoing = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const [source, target] of forward) {
    incoming.get(target)!.push(source);
    outgoing.get(source)!.push(target);
  }
  const rank = new Map<string, number>();
  const pending = new Map(ids.map((id) => [id, incoming.get(id)!.length]));
  const queue = ids.filter((id) => pending.get(id) === 0);
  while (queue.length > 0) {
    const id = queue.shift()!;
    const level = Math.max(-1, ...incoming.get(id)!.map((source) => rank.get(source) ?? 0)) + 1;
    rank.set(id, level);
    for (const target of outgoing.get(id)!) {
      pending.set(target, pending.get(target)! - 1);
      if (pending.get(target) === 0) {
        queue.push(target);
      }
    }
  }
  const layers: string[][] = [];
  for (const id of ids) {
    const level = rank.get(id) ?? 0;
    (layers[level] ??= []).push(id);
  }
  for (let i = 0; i < layers.length; i++) {
    layers[i] ??= [];
  }

  // Order inside each layer: a few sweeps that sort by the mean position of the neighbors.
  const position = new Map<string, number>();
  const index = () => layers.forEach((layer) => layer.forEach((id, i) => position.set(id, i)));
  index();
  const sortBy = (layer: string[], neighbors: (id: string) => string[]) => {
    const weight = new Map(
      layer.map((id) => {
        const list = neighbors(id);
        return [id, list.length ? list.reduce((sum, other) => sum + position.get(other)!, 0) / list.length : position.get(id)!];
      }),
    );
    layer.sort((a, b) => weight.get(a)! - weight.get(b)!);
    layer.forEach((id, i) => position.set(id, i));
  };
  for (let sweep = 0; sweep < 4; sweep++) {
    for (let i = 1; i < layers.length; i++) {
      sortBy(layers[i], (id) => incoming.get(id)!);
    }
    for (let i = layers.length - 2; i >= 0; i--) {
      sortBy(layers[i], (id) => outgoing.get(id)!);
    }
  }
  index();

  // Coordinates: layers one after another; inside a layer, each node centered on the nodes that
  // lead to it, without overlapping its neighbors.
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const start = new Map<string, number>();
  const middle = new Map<string, number>();
  let offset = 0;
  const flow = new Map<string, number>();
  for (const layer of layers) {
    const depth = Math.max(0, ...layer.map((id) => along(byId.get(id)!)));
    for (const id of layer) {
      flow.set(id, offset + (depth - along(byId.get(id)!)) / 2);
    }
    offset += depth + layerGap;
  }
  const placeLayer = (layer: string[], wanted: (id: string, extent: number) => number | null) => {
    let cursor = -Infinity;
    for (const id of layer) {
      const extent = across(byId.get(id)!);
      const value = Math.max(cursor, wanted(id, extent) ?? start.get(id)!);
      start.set(id, value);
      middle.set(id, value + extent / 2);
      cursor = value + extent + gap;
    }
  };
  const mean = (ids: string[]) => ids.reduce((sum, id) => sum + middle.get(id)!, 0) / ids.length;
  for (const layer of layers) {
    let cursor = -(layer.reduce((sum, id) => sum + across(byId.get(id)!), 0) + gap * (layer.length - 1)) / 2;
    for (const id of layer) {
      start.set(id, cursor);
      middle.set(id, cursor + across(byId.get(id)!) / 2);
      cursor += across(byId.get(id)!) + gap;
    }
  }
  // Forward: each node centered on the nodes that lead to it; backward: each node centered on the
  // nodes it leads to, so branches open around their source.
  for (let level = 1; level < layers.length; level++) {
    placeLayer(layers[level], (id, extent) => (incoming.get(id)!.length ? mean(incoming.get(id)!) - extent / 2 : null));
  }
  for (let level = layers.length - 2; level >= 0; level--) {
    placeLayer(layers[level], (id, extent) => (outgoing.get(id)!.length ? mean(outgoing.get(id)!) - extent / 2 : null));
  }

  const origin = options.origin ?? { x: Math.min(...nodes.map((node) => node.x)), y: Math.min(...nodes.map((node) => node.y)) };
  const minAcross = Math.min(...start.values());
  return nodes.map((node) => {
    const a = Math.round(flow.get(node.id)!);
    const b = Math.round(start.get(node.id)! - minAcross);
    return { ...node, x: origin.x + (down ? b : a), y: origin.y + (down ? a : b) };
  });
}
