import type { CyrGltfModel } from './gltf-loader';

/**
 * Nodes from some starting ones down, each before its children, without the branches left out. It keeps
 * its own stack instead of calling itself: a file can nest thousands of levels.
 */
export function nodesUnder(model: CyrGltfModel, starts: readonly number[], skip?: (index: number) => boolean): number[] {
  const found: number[] = [];
  const stack: number[] = [];
  const add = (list: readonly number[]) => {
    for (let i = list.length - 1; i >= 0; i--) stack.push(list[i]);
  };
  add(starts);
  while (stack.length) {
    const index = stack.pop()!;
    const node = model.nodes[index];
    if (!node || skip?.(index)) continue;
    found.push(index);
    add(node.children);
  }
  return found;
}
