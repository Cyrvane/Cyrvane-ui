import { RenderMode, type ServerRoute } from '@angular/ssr';
import { COMPONENT_SLUGS } from './docs/docs-nav';
import { GUIDE_SLUGS } from './docs/guides';
import { COMPONENT_CATEGORY_IDS } from './docs/sections';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'components',
    renderMode: RenderMode.Prerender,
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
