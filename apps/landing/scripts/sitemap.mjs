// After the build: writes sitemap.xml from the prerendered routes and copies the not-found page to
// 404.html, which static hosts such as Cloudflare Pages serve with a 404 status for unknown paths.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_URL = 'https://ui.cyrvane.com';
const dist = join(import.meta.dirname, '..', 'dist', 'cyrvane-ui-landing');
const { routes } = JSON.parse(readFileSync(join(dist, 'prerendered-routes.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);

const urls = Object.keys(routes)
  // The page of a block alone is what its preview frame loads; the block page is the one indexed.
  .filter((route) => route !== '/404' && !route.startsWith('/blocks/view/') && !route.startsWith('/templates'))
  .sort()
  .map((route) => `  <url><loc>${SITE_URL}${route === '/' ? '' : route}</loc><lastmod>${today}</lastmod></url>`);

writeFileSync(
  join(dist, 'browser', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`sitemap.xml: ${urls.length} URLs`);

const browser = join(dist, 'browser');
copyFileSync(join(browser, '404', 'index.html'), join(browser, '404.html'));
rmSync(join(browser, '404'), { recursive: true });
console.log('404.html written');
