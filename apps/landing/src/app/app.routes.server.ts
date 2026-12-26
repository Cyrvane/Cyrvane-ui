import { RenderMode, type ServerRoute } from '@angular/ssr';
import { COMPONENT_SLUGS } from './docs/docs-nav';
import { GUIDE_SLUGS } from './docs/guides';
import { BLOCK_PAGE_SLUGS, BLOCK_SLUGS } from './docs/blocks/block-nav';
import { COMPONENT_CATEGORY_IDS, SHOW_BLOCKS } from './docs/sections';

/** The blocks pages, only while they are public; see SHOW_BLOCKS. */
const BLOCK_ROUTES: ServerRoute[] = [
  { path: 'blocks', renderMode: RenderMode.Prerender },
  {
    path: 'blocks/view/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return BLOCK_SLUGS.map((slug) => ({ slug }));
    },
  },
  {
    path: 'blocks/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return BLOCK_PAGE_SLUGS.map((slug) => ({ slug }));
    },
  },
];

export const serverRoutes: ServerRoute[] = [
  ...(SHOW_BLOCKS ? BLOCK_ROUTES : []),
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'components',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'theme',
    renderMode: RenderMode.Prerender,
  },
  // Only for the frame of the theme editor, which hides it until it has the theme.
  {
    path: 'theme/preview',
    renderMode: RenderMode.Client,
  },
  {
    path: 'theme/preview/text',
    renderMode: RenderMode.Client,
  },
  {
    path: 'installation',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'guides/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return GUIDE_SLUGS.map((slug) => ({ slug }));
    },
  },
  {
    path: 'categories/:id',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return COMPONENT_CATEGORY_IDS.map((id) => ({ id }));
    },
  },
  // Only for the pictures of the component cards, so it renders in the browser and is not prerendered.
  {
    path: 'components/view/:slug',
    renderMode: RenderMode.Client,
  },
  {
    path: 'components/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return COMPONENT_SLUGS.map((slug) => ({ slug }));
    },
  },
  // Rendered by the catch-all route as the "Page not found" page; the build copies it to 404.html.
  {
    path: '404',
    renderMode: RenderMode.Prerender,
  },
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
