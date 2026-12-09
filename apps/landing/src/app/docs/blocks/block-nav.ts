import { BLOCK_GROUPS, BLOCKS } from './block-index';

/** Slugs of every block, in the order of blocks.json. */
export const BLOCK_SLUGS: readonly string[] = BLOCK_GROUPS.flatMap((group) =>
  group.categories.flatMap((category) => category.blocks),
);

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

/** The blocks of the docs nav: the index first, then one list per category. */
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
        labelKey: `blocks.items.${slug}.name`,
        route: `/blocks/${slug}`,
      })),
    })),
  ),
];

export function isBlockSlug(slug: string | undefined): boolean {
  return slug !== undefined && BLOCKS[slug] !== undefined;
}
