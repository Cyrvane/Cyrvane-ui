import { BLOCK_GROUPS, BLOCK_PAGES, BLOCKS } from './block-index';

/** Slugs of every page of blocks, in the order of blocks.json. */
export const BLOCK_PAGE_SLUGS: readonly string[] = BLOCK_GROUPS.flatMap((group) =>
  group.categories.flatMap((category) => category.blocks),
);

/** Slugs of every block, the variants of a page one after the other. */
export const BLOCK_SLUGS: readonly string[] = BLOCK_PAGE_SLUGS.flatMap((page) =>
  BLOCK_PAGES[page].variants.map((variant) => variant.block),
);

/**
 * Where the name and description of a page live: a page of one block with the same name shows
 * the texts of that block; a page with variants, or whose block has another name (the page
 * crm shows the block crm-contact), has texts of its own.
 */
export function pageTextKey(page: string): string {
  const variants = BLOCK_PAGES[page]?.variants ?? [];
  return variants.length === 1 && variants[0].block === page ? `blocks.items.${page}` : `blocks.pages.${page}`;
}

export interface BlockNavLink {
  readonly slug: string;
  readonly labelKey: string;
  readonly route: string;
}

export interface BlockNavCategory {
  readonly id: string;
  readonly labelKey: string;
  readonly links: readonly BlockNavLink[];
}

/** The pages of blocks in the docs nav: the index first, then one list per category. */
export const BLOCK_NAV: readonly BlockNavCategory[] = [
  {
    id: 'overview',
    labelKey: 'nav.blocks',
    links: [{ slug: 'overview', labelKey: 'blocks.index.all', route: '/blocks' }],
  },
  ...BLOCK_GROUPS.flatMap((group) =>
    group.categories.map((category) => ({
      id: category.id,
      labelKey: `blocks.categories.${category.id}.name`,
      links: category.blocks.map((slug) => ({
        slug,
        labelKey: `${pageTextKey(slug)}.name`,
        route: `/blocks/${slug}`,
      })),
    })),
  ),
];

/**
 * The categories in alphabetical order of their translated name, so each language reads A to Z.
 * The entry with id 'overview' (the link to all blocks) stays first.
 */
export function sortBlockCategories<T extends { id: string }>(
  categories: readonly T[],
  nameOf: (category: T) => string,
  lang: string,
): T[] {
  return [...categories].sort((a, b) =>
    a.id === 'overview' ? -1 : b.id === 'overview' ? 1 : nameOf(a).localeCompare(nameOf(b), lang),
  );
}

/** A block, as the page that shows it alone (/blocks/view/:slug) takes it. */
export function isBlockSlug(slug: string | undefined): boolean {
  return slug !== undefined && BLOCKS[slug] !== undefined;
}

/** A page of blocks, as /blocks/:slug takes it. */
export function isBlockPage(slug: string | undefined): boolean {
  return slug !== undefined && BLOCK_PAGES[slug] !== undefined;
}
