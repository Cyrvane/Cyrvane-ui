/** Templates and blocks of the docs nav. Their pages share the guide page until they have content. */
export type DocsPageSection = 'guide' | 'template' | 'block';

/**
 * Blocks and templates are not public yet: while false, their routes and their entries in the
 * sidebar do not exist, so they are neither prerendered nor indexed. Set to true to bring them back.
 */
export const SHOW_BLOCKS_AND_TEMPLATES = false;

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

export const BLOCK_SLUGS: readonly string[] = ['data-view', 'diagram', 'scheduler', 'taskboard'];

export interface DocsSectionLink {
  readonly slug: string;
  readonly labelKey: string;
  readonly route: string;
}

function links(section: 'template' | 'block', slugs: readonly string[]): readonly DocsSectionLink[] {
  return slugs.map((slug) => ({ slug, labelKey: `nav.${section}.${slug}`, route: `/${section}s/${slug}` }));
}

export const TEMPLATE_LINKS = links('template', TEMPLATE_SLUGS);
export const BLOCK_LINKS = links('block', BLOCK_SLUGS);
