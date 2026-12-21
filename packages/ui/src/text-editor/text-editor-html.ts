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
 * Normalizes HTML for the editor: keeps only the elements and attributes the editor can
 * display and edit. Applied to the value coming from outside and to pasted content.
 */
export function cleanEditorHtml(html: string, doc: Document): string {
  const Parser = doc.defaultView?.DOMParser;
  if (Parser) {
    // Parsed into a document of its own, which runs no scripts and loads nothing.
    const body = new Parser().parseFromString(html, 'text/html').body;
    cleanChildren(body, doc);
    return body.innerHTML;
  }
  // Without a parser (rendering on the server): a template, whose content is also inert.
  const template = doc.createElement('template');
  template.innerHTML = html;
  cleanChildren(template.content, doc);
  return template.innerHTML;
}

/** Cleans the content of the editor in place, after the browser inserted something by itself (a drop). */
export function cleanEditorElement(element: HTMLElement): void {
  cleanChildren(element, element.ownerDocument);
}

function cleanChildren(parent: ParentNode, doc: Document): void {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 3) {
      continue;
    }
    if (node.nodeType !== 1) {
      node.parentNode?.removeChild(node);
      continue;
    }
    const element = node as Element;
    const tag = element.tagName.toUpperCase();
    if (DROPPED_TAGS.has(tag)) {
      element.remove();
      continue;
    }
    cleanChildren(element, doc);
    if (!ALLOWED_TAGS.has(tag)) {
      element.replaceWith(...Array.from(element.childNodes));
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
      const kept = ALLOWED_STYLES.map((prop) => [prop, element.style.getPropertyValue(prop)] as const).filter(
        ([, value]) => value.length > 0 && !/url\(|expression\(/i.test(value),
      );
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
