import { inject } from '@angular/core';
import { type ActivatedRouteSnapshot, RedirectCommand, Router, type Routes } from '@angular/router';
import { ComponentTexts } from './core/i18n/transloco-loader';
import { GUIDE_SLUGS } from './docs/guides';
import { isBlockPage, isBlockSlug } from './docs/blocks/block-nav';
import { COMPONENT_CATEGORY_IDS, SHOW_BLOCKS, SHOW_TEMPLATES, TEMPLATE_SLUGS } from './docs/sections';

/** A block alone, without the site around it: the page the preview iframe loads. */
const BLOCK_VIEW_ROUTES: Routes = [
  {
    path: 'blocks/view/:slug',
    canMatch: [(route: unknown, segments: { path: string }[]) => isBlockSlug(segments[2]?.path)],
    loadComponent: () => import('./pages/blocks/block-view.page').then((m) => m.BlockViewPage),
  },
];

/** Pages of templates inside the docs; see SHOW_TEMPLATES. */
const TEMPLATE_ROUTES: Routes = [
  { path: 'templates', pathMatch: 'full', redirectTo: `templates/${TEMPLATE_SLUGS[0]}` },
  {
    path: 'templates/:slug',
    data: { section: 'template' },
    canMatch: [(route: unknown, segments: { path: string }[]) => TEMPLATE_SLUGS.includes(segments[1]?.path ?? '')],
    loadComponent: () => import('./pages/docs/guide.page').then((m) => m.GuidePage),
  },
];

/** Pages of blocks inside the docs; see SHOW_BLOCKS. */
const BLOCK_ROUTES: Routes = [
  {
    path: 'blocks',
    pathMatch: 'full',
    loadComponent: () => import('./pages/blocks/blocks-index.page').then((m) => m.BlocksIndexPage),
  },
  {
    path: 'blocks/:slug',
    canMatch: [(route: unknown, segments: { path: string }[]) => isBlockPage(segments[1]?.path)],
    loadComponent: () => import('./pages/blocks/block.page').then((m) => m.BlockPage),
  },
];

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
  ...(SHOW_BLOCKS ? BLOCK_VIEW_ROUTES : []),
  {
    path: 'theme',
    loadComponent: () => import('./theme/theme-editor.page').then((m) => m.ThemeEditorPage),
  },
  {
    // The sheet of components the theme editor shows in its preview frame.
    path: 'theme/preview',
    loadComponent: () => import('./theme/theme-preview.page').then((m) => m.ThemePreviewPage),
  },
  {
    // The texts of the theme: an article and the weights of its fonts.
    path: 'theme/preview/text',
    loadComponent: () => import('./theme/theme-text.page').then((m) => m.ThemeTextPage),
  },
  {
    // The preview of a component alone, without the site around it: the pictures of the component
    // cards are taken from it. Its texts load before it shows, as on the page of the component.
    path: 'components/view/:slug',
    resolve: {
      texts: async (route: ActivatedRouteSnapshot) => {
        const router = inject(Router);
        const texts = inject(ComponentTexts);
        const { COMPONENT_SLUGS } = await import('./docs/docs-nav');
        const slug = route.paramMap.get('slug') ?? '';
        if (!COMPONENT_SLUGS.includes(slug)) {
          return new RedirectCommand(router.parseUrl('/components'));
        }
        await texts.load(slug);
        return true;
      },
    },
    loadComponent: () => import('./pages/docs/component-view.page').then((m) => m.ComponentViewPage),
  },
  {
    path: '',
    loadComponent: () => import('./pages/docs/docs-shell.page').then((m) => m.DocsShellPage),
    children: [
      {
        path: 'installation',
        data: { slug: 'installation' },
        loadComponent: () => import('./pages/docs/guide.page').then((m) => m.GuidePage),
      },
      {
        path: 'guides/mcp-server',
        loadComponent: () => import('./pages/docs/mcp-server.page').then((m) => m.McpServerPage),
      },
      {
        path: 'guides/:slug',
        canMatch: [(route: unknown, segments: { path: string }[]) => GUIDE_SLUGS.includes(segments[1]?.path ?? '')],
        loadComponent: () => import('./pages/docs/guide.page').then((m) => m.GuidePage),
      },
      {
        path: 'components',
        pathMatch: 'full',
        loadComponent: () => import('./pages/docs/catalog.page').then((m) => m.CatalogPage),
      },
      {
        path: 'categories/:id',
        canMatch: [
          (route: unknown, segments: { path: string }[]) => COMPONENT_CATEGORY_IDS.includes(segments[1]?.path ?? ''),
        ],
        loadComponent: () => import('./pages/docs/category.page').then((m) => m.CategoryPage),
      },
      ...(SHOW_BLOCKS ? BLOCK_ROUTES : []),
      ...(SHOW_TEMPLATES ? TEMPLATE_ROUTES : []),
      {
        path: 'components/:slug',
        // The doc of the component is a chunk of its own, loaded before the page shows, with its texts.
        resolve: {
          doc: async (route: ActivatedRouteSnapshot) => {
            const router = inject(Router);
            const texts = inject(ComponentTexts);
            const { COMPONENT_SLUGS, loadComponentDoc } = await import('./docs/docs-nav');
            const slug = route.paramMap.get('slug') ?? '';
            if (!COMPONENT_SLUGS.includes(slug)) {
              return new RedirectCommand(router.parseUrl('/components'));
            }
            const [doc] = await Promise.all([loadComponentDoc(slug), texts.load(slug)]);
            return doc ?? new RedirectCommand(router.parseUrl('/components'));
          },
        },
        loadComponent: () =>
          import('./pages/docs/component-doc.page').then((m) => m.ComponentDocPage),
      },
    ],
  },
  // Prerendered and copied to 404.html, which the host serves for unknown paths.
  {
    path: '404',
    loadComponent: () => import('./pages/not-found/not-found.page').then((m) => m.NotFoundPage),
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found.page').then((m) => m.NotFoundPage),
  },
];
