/**
 * One end of the selection, as steps from the editing area. Neighbouring text nodes count as one and
 * the empty ones do not count, so it finds the same place after the same HTML is written again.
 */
interface EditorPoint {
  path: readonly number[];
  offset: number;
}

export interface EditorSelection {
  start: EditorPoint;
  end: EditorPoint;
}

/** Edits that continue the previous one while the caret stays in place; the rest are a step on their own. */
export type EditorEditKind = 'type' | 'delete';

export interface EditorEdit {
  /** Selection right before and right after the change. */
  before: EditorSelection | null;
  after: EditorSelection | null;
  kind?: EditorEditKind;
  /** The change belongs to the previous step, wherever the caret is. */
  joins?: boolean;
}

interface EditorState {
  html: string;
  before: EditorSelection | null;
  after: EditorSelection | null;
}

/** Limits of the history: steps, and characters added up over all of them. */
const MAX_STATES = 200;
const MAX_CHARACTERS = 20_000_000;

/**
 * Undo history of the editor, as the content after each step.
 *
 * The one of the browser only knows the changes the browser makes: undoing over a list taken out of its
 * paragraph lost the text, and redoing a drop brought back what the cleaning had removed.
 */
export class EditorHistory {
  private states: EditorState[] = [{ html: '', before: null, after: null }];
  private index = 0;
  private characters = 0;
  private kind: EditorEditKind | undefined;

  /** Starts again from a content that came from outside: the previous one is not undone over it. */
  reset(html: string): void {
    this.states = [{ html, before: null, after: null }];
    this.index = 0;
    this.characters = html.length;
    this.kind = undefined;
  }

  /** The next edit starts a step of its own. */
  close(): void {
    this.kind = undefined;
  }

  record(html: string, edit: EditorEdit): void {
    const current = this.states[this.index] as EditorState;
    if (html === current.html) {
      return;
    }
    const last = this.index === this.states.length - 1;
    const continues = edit.kind !== undefined && edit.kind === this.kind && samePlace(edit.before, current.after);
    this.kind = edit.kind;
    if (last && this.index > 0 && (continues || edit.joins === true)) {
      this.characters += html.length - current.html.length;
      this.states[this.index] = { html, before: current.before, after: edit.after };
      return;
    }
    for (const dropped of this.states.splice(this.index + 1)) {
      this.characters -= dropped.html.length;
    }
    this.states.push({ html, before: edit.before, after: edit.after });
    this.characters += html.length;
    while (this.states.length > 2 && (this.states.length > MAX_STATES || this.characters > MAX_CHARACTERS)) {
      this.characters -= (this.states.shift() as EditorState).html.length;
    }
    this.index = this.states.length - 1;
  }

  /** Moves a step back or forward; null when there is none. */
  move(direction: 'undo' | 'redo'): { html: string; selection: EditorSelection | null } | null {
    this.kind = undefined;
    const from = this.states[this.index] as EditorState;
    const to = this.states[this.index + (direction === 'undo' ? -1 : 1)];
    if (to === undefined) {
      return null;
    }
    this.index += direction === 'undo' ? -1 : 1;
    return { html: to.html, selection: direction === 'undo' ? from.before : to.after };
  }

  /** Content of the current step. */
  html(): string {
    return (this.states[this.index] as EditorState).html;
  }

  /** The content of the current step once written, when the parser changes something of it. */
  settle(html: string): void {
    const current = this.states[this.index] as EditorState;
    this.characters += html.length - current.html.length;
    this.states[this.index] = { ...current, html };
  }
}

function samePlace(a: EditorSelection | null, b: EditorSelection | null): boolean {
  return a !== null && b !== null && samePoint(a.start, b.start) && samePoint(a.end, b.end);
}

function samePoint(a: EditorPoint, b: EditorPoint): boolean {
  return a.offset === b.offset && a.path.length === b.path.length && a.path.every((step, index) => step === b.path[index]);
}

/** Children of a node, with the neighbouring text nodes together and without the empty ones. */
function groupedChildren(node: Node): (Text[] | Node)[] {
  const groups: (Text[] | Node)[] = [];
  let texts: Text[] | null = null;
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType !== 3) {
      texts = null;
      groups.push(child);
    } else if ((child as Text).length > 0) {
      if (texts === null) {
        texts = [];
        groups.push(texts);
      }
      texts.push(child as Text);
    }
  }
  return groups;
}

function readPoint(root: Node, container: Node, offset: number): EditorPoint | null {
  let node = container;
  let position = offset;
  if (node.nodeType !== 3) {
    // Beside a text, the place is one of the text.
    const previous = node.childNodes[offset - 1];
    const next = node.childNodes[offset];
    if (previous?.nodeType === 3 && (previous as Text).length > 0) {
      node = previous;
      position = (previous as Text).length;
    } else if (next?.nodeType === 3 && (next as Text).length > 0) {
      node = next;
      position = 0;
    } else {
      const before = new Set<Node>(Array.from(node.childNodes).slice(0, offset));
      position = groupedChildren(node).filter((group) => before.has(Array.isArray(group) ? (group[0] as Node) : group)).length;
    }
  }
  const path: number[] = [];
  while (node !== root) {
    const parent: Node | null = node.parentNode;
    if (parent === null) {
      return null;
    }
    if (node.nodeType === 3 && (node as Text).length === 0) {
      // An empty text node: the place is one of its parent.
      return readPoint(root, parent, Array.from(parent.childNodes).indexOf(node as ChildNode));
    }
    // Same count as `groupedChildren`, without building it: this runs twice on every key.
    let index = 0;
    let after: Node = node;
    for (let sibling = node.previousSibling; sibling !== null; sibling = sibling.previousSibling) {
      if (sibling.nodeType === 3 && (sibling as Text).length === 0) {
        continue;
      }
      if (sibling.nodeType !== 3 || after.nodeType !== 3) {
        index++;
      } else if (index === 0) {
        position += (sibling as Text).length;
      }
      after = sibling;
    }
    path.unshift(index);
    node = parent;
  }
  return { path, offset: position };
}

export function readSelection(root: Node, range: Range | null): EditorSelection | null {
  if (range === null) {
    return null;
  }
  const start = readPoint(root, range.startContainer, range.startOffset);
  const end = readPoint(root, range.endContainer, range.endOffset);
  return start === null || end === null ? null : { start, end };
}

function findPoint(root: Node, point: EditorPoint): [Node, number] {
  let node = root;
  for (const step of point.path) {
    const group = groupedChildren(node)[step];
    if (group === undefined) {
      return [node, node.childNodes.length];
    }
    if (Array.isArray(group)) {
      let left = point.offset;
      for (const text of group) {
        if (left <= text.length) {
          return [text, left];
        }
        left -= text.length;
      }
      const last = group[group.length - 1] as Text;
      return [last, last.length];
    }
    node = group;
  }
  const next = groupedChildren(node)[point.offset];
  if (next === undefined) {
    return [node, node.childNodes.length];
  }
  return [node, Array.from(node.childNodes).indexOf((Array.isArray(next) ? next[0] : next) as ChildNode)];
}

export function findSelection(root: Node, selection: EditorSelection): Range {
  const range = (root.ownerDocument as Document).createRange();
  range.setStart(...findPoint(root, selection.start));
  range.setEnd(...findPoint(root, selection.end));
  return range;
}

/** Writes the HTML of a step. Only the blocks that differ are replaced, so the rest keep their elements and the scroll. */
export function writeHtml(root: HTMLElement, html: string): void {
  const doc = root.ownerDocument;
  const template = doc.createElement('template');
  // The parser drops a line break right after `<pre>`; written twice, one stays.
  template.innerHTML = html.replace(/<pre(?: [^>]*)?>(?=\n)/g, '$&\n');
  const next = Array.from(template.content.childNodes);
  const current = Array.from(root.childNodes);
  // The new nodes compare: a field of a form can hide the methods of a node that is still there.
  const same = (a: ChildNode | undefined, b: ChildNode | undefined): boolean =>
    a !== undefined && b !== undefined && a.isEqualNode(b);
  let start = 0;
  while (same(next[start], current[start])) {
    start++;
  }
  let end = 0;
  while (end < Math.min(next.length, current.length) - start && same(next[next.length - 1 - end], current[current.length - 1 - end])) {
    end++;
  }
  for (const node of current.slice(start, current.length - end)) {
    root.removeChild(node);
  }
  const fragment = doc.createDocumentFragment();
  fragment.append(...next.slice(start, next.length - end));
  root.insertBefore(fragment, current[current.length - end] ?? null);
}
