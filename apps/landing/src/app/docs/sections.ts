/** Guides and templates of the docs nav. Templates share the guide page until they have content. */
export type DocsPageSection = 'guide' | 'template';

/**
 * Whether the blocks are public. While false, their routes, their entries in the sidebar, the MCP
 * tools and the llms files leave them out, so they are neither prerendered nor indexed.
 * The blocks themselves come from packages/ui/blocks (see docs/blocks/block-nav.ts).
 */
export const SHOW_BLOCKS = true;

/** Whether the templates are public. They have no content yet: while false they have no route or sidebar entry. */
export const SHOW_TEMPLATES = false;

export const TEMPLATE_SLUGS: readonly string[] = ['dashboard'];

/** Component categories, in the order of the docs nav; each one has a listing page at /categories/:id. */
export const COMPONENT_CATEGORY_IDS: readonly string[] = [
  'form',
  'button',
  'navigation',
  'layout',
  'overlay',
  'data',
  'charts',
  'display',
  'media',
  'feedback',
  'ai',
  'utility',
];

export interface DocsSectionLink {
  readonly slug: string;
  readonly labelKey: string;
  readonly route: string;
}

function links(section: 'template', slugs: readonly string[]): readonly DocsSectionLink[] {
  return slugs.map((slug) => ({ slug, labelKey: `nav.${section}.${slug}`, route: `/${section}s/${slug}` }));
}

export const TEMPLATE_LINKS = links('template', TEMPLATE_SLUGS);
