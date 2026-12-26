/** Elements the editor keeps; the rest are replaced by their content. */
const ALLOWED_TAGS = new Set([
  'P', 'BR', 'H1', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE', 'DEL', 'CODE', 'PRE',
  'BLOCKQUOTE', 'UL', 'OL', 'LI', 'A', 'HR', 'SPAN', 'FONT', 'MARK', 'DIV', 'INS',
]);

/** `data-*` names the editor keeps: letters, digits and dashes. */
const DATA_ATTRIBUTE = /^data-[a-z0-9-]+$/;

/** Elements removed along with all their content. */
const DROPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TITLE', 'META', 'LINK']);

/** Style properties the editor uses: color, highlight and alignment. */
const ALLOWED_STYLES = ['color', 'background-color', 'text-align'];

/** Bold taken off a part of a heading, which is bold as a whole; other weights are written with elements. */
function isPlainWeight(name: string, value: string): boolean {
  return name === 'font-weight' && value === 'normal';
}

const SAFE_URL = /^(?:https?:|mailto:|tel:|\/|#|\.{0,2}\/)/i;

/** Whether a URL is safe for a link (no `javascript:` or other schemes). */
export function isSafeEditorUrl(url: string): boolean {
  // Browsers drop tabs, newlines and control characters from a URL, so "java\tscript:" is
  // still a script: remove them before looking at the scheme.
  const trimmed = url.replace(/[\u0000-\u0020\u007f]/g, '');
  if (trimmed.length === 0) {
    return false;
  }
  if (SAFE_URL.test(trimmed)) {
    return true;
  }
  // No scheme (for example "example.com/page"): treated as relative.
  return !/^[a-z][a-z0-9+.-]*:/i.test(trimmed);
}

/**
 * Member of a node as its class defines it. The fields of a form, and some named elements of a
 * document, hide the members with their name (`<input name="childNodes">`), so markup from outside
 * could hide its content from the cleaning if they were read from the node itself.
 */
function member<T extends Node, K extends keyof T>(node: T, name: K): T[K] {
  let prototype: object | null = Object.getPrototypeOf(node);
  while (prototype !== null) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, name);
    if (descriptor !== undefined) {
      return (descriptor.get === undefined ? descriptor.value : descriptor.get.call(node)) as T[K];
    }
    prototype = Object.getPrototypeOf(prototype) as object | null;
  }
  return node[name];
}

/**
 * Normalizes HTML for the editor: keeps only the elements and attributes the editor can
 * display and edit. Applied to the value coming from outside and to pasted content.
 */
export function cleanEditorHtml(html: string, doc: Document): string {
  const Parser = doc.defaultView?.DOMParser;
  if (Parser) {
    // Parsed into a document of its own, which runs no scripts and loads nothing.
    const body = member(new Parser().parseFromString(html, 'text/html'), 'body');
    cleanChildren(body);
    return body.innerHTML;
  }
  // Without a parser (rendering on the server): a template, whose content is also inert.
  const template = doc.createElement('template');
  template.innerHTML = html;
  cleanChildren(template.content);
  return template.innerHTML;
}

/** Cleans the content of the editor in place, after the browser inserted something by itself (a drop). */
export function cleanEditorElement(element: HTMLElement): void {
  cleanChildren(element);
}

/**
 * Takes away the styles the browser copies when it joins or moves lines (`font-size`, `font-family`), which
 * the editor does not keep. Only attributes change: the caret stays, and so does what is being typed.
 */
export function cleanEditorStyles(element: HTMLElement): void {
  element.querySelectorAll<HTMLElement>('[style]').forEach((node) => {
    // Read as text first: this runs on every key.
    if (/^(?:(?:color|background-color|text-align): [^;]*; ?)*$/.test(node.getAttribute('style') ?? '')) {
      return;
    }
    for (const name of Array.from(node.style)) {
      if (!ALLOWED_STYLES.includes(name) && !isPlainWeight(name, node.style.getPropertyValue(name))) {
        node.style.removeProperty(name);
      }
    }
    if (node.style.length === 0) {
      node.removeAttribute('style');
    }
  });
}

function cleanChildren(parent: Node): void {
  for (const node of Array.from(member(parent, 'childNodes'))) {
    const type = member(node, 'nodeType');
    if (type === 3) {
      continue;
    }
    if (type !== 1) {
      member(parent, 'removeChild').call(parent, node);
      continue;
    }
    const element = node as Element;
    const tag = member(element, 'tagName').toUpperCase();
    if (DROPPED_TAGS.has(tag)) {
      member(parent, 'removeChild').call(parent, element);
      continue;
    }
    cleanChildren(element);
    if (!ALLOWED_TAGS.has(tag)) {
      member(element, 'replaceWith').call(element, ...Array.from(member(element, 'childNodes')));
      continue;
    }
    cleanAttributes(element);
  }
}

function cleanAttributes(element: Element): void {
  for (const attr of Array.from(element.attributes)) {
    const name = attr.name.toLowerCase();
    if (name === 'href' && element.tagName === 'A') {
      if (!isSafeEditorUrl(attr.value)) {
        element.removeAttribute(attr.name);
      }
      continue;
    }
    if (name === 'color' && element.tagName === 'FONT') {
      continue;
    }
    // Data attributes mark task lists, suggestions and comments; they never run code.
    if (DATA_ATTRIBUTE.test(name) || name === 'title') {
      continue;
    }
    if (name === 'style' && element instanceof HTMLElement) {
      const kept = [...ALLOWED_STYLES, 'font-weight']
        .map((prop) => [prop, element.style.getPropertyValue(prop)] as const)
        .filter(([prop, value]) => value.length > 0 && !/url\(|expression\(/i.test(value) && (prop !== 'font-weight' || isPlainWeight(prop, value)));
      element.removeAttribute('style');
      for (const [prop, value] of kept) {
        element.style.setProperty(prop, value);
      }
      if (element.getAttribute('style') === '') {
        element.removeAttribute('style');
      }
      continue;
    }
    element.removeAttribute(attr.name);
  }
  if (element.tagName === 'A' && element.hasAttribute('href')) {
    element.setAttribute('rel', 'noopener noreferrer');
  }
}
