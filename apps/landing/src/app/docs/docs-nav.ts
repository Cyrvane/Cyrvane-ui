import type { ComponentDoc, DocsCategory, DocsCategoryId } from './catalog/types';
import { COMPONENT_INDEX, COMPONENT_LOADERS } from './component-index';
import { GUIDE_SLUGS } from './guides';

export { GUIDE_SLUGS };

/** One group of the components nav, sorted by name. */
function componentCategory(id: Exclude<DocsCategoryId, 'guides'>): DocsCategory {
  return {
    id,
    labelKey: `nav.${id}`,
    links: COMPONENT_INDEX.filter((item) => item.category === id)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => ({
        slug: item.slug,
        labelKey: `components.${item.slug}.name`,
        route: `/components/${item.slug}`,
      })),
  };
}

export const DOCS_NAV: readonly DocsCategory[] = [
  {
    id: 'guides',
    labelKey: 'nav.guides',
    links: [
      { slug: 'installation', labelKey: 'nav.guide.installation', route: '/installation' },
      ...GUIDE_SLUGS.map((slug) => ({ slug, labelKey: `nav.guide.${slug}`, route: `/guides/${slug}` })),
    ],
  },
  componentCategory('form'),
  componentCategory('button'),
  componentCategory('navigation'),
  componentCategory('layout'),
  componentCategory('overlay'),
  componentCategory('data'),
  componentCategory('charts'),
  componentCategory('display'),
  componentCategory('media'),
  componentCategory('feedback'),
  componentCategory('ai'),
  componentCategory('utility'),
];

export const COMPONENT_SLUGS = COMPONENT_INDEX.map((doc) => doc.slug);

/** The full doc of a component, loaded on demand; undefined for an unknown slug. */
export function loadComponentDoc(slug: string): Promise<ComponentDoc | undefined> {
  return Object.hasOwn(COMPONENT_LOADERS, slug) ? COMPONENT_LOADERS[slug]() : Promise.resolve(undefined);
}
