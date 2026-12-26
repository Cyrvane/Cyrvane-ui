import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { combineLatest, filter, map, startWith, switchMap } from 'rxjs';

/** Public address of the site: canonical links and shared images point here. */
export const SITE_URL = 'https://ui.cyrvane.com';
const SITE_NAME = 'Cyrvane UI';
const SHARE_IMAGE = `${SITE_URL}/og-image.png`;

interface PageSeo {
  /** Page title without the site name; the home page has none. */
  readonly title: string | null;
  readonly description: string;
  /** Pages that should stay out of search results. */
  readonly noindex?: boolean;
}

/**
 * Keeps the document head in step with the route and the language: title, description,
 * canonical link, Open Graph and Twitter tags, and robots. Runs on the server too, so
 * every prerendered page ships its own tags.
 */
@Service()
export class SeoService {
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Starts following navigations. Call once, from an app initializer. */
  init(): void {
    const subscription = combineLatest([
      this.router.events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => this.path()),
        startWith(this.path()),
      ),
      this.transloco.langChanges$.pipe(
        switchMap((lang) => this.transloco.selectTranslation(lang).pipe(map(() => lang))),
      ),
    ]).subscribe(([path, lang]) => this.apply(path, lang));
    this.destroyRef.onDestroy(() => subscription.unsubscribe());
  }

  /** Current path without query string or fragment, with no trailing slash. */
  private path(): string {
    const path = this.router.url.split(/[?#]/)[0].replace(/\/+$/, '');
    return path === '' ? '/' : path;
  }

  private apply(path: string, lang: string): void {
    const found = this.page(path);
    // Pages without a text of their own (such as versioning) borrow the home description.
    const page = { ...found, description: found.description || this.t('home.lede') };
    const fullTitle = page.title === null ? `${SITE_NAME}: ${this.t('home.headline')}` : `${page.title} · ${SITE_NAME}`;
    const url = SITE_URL + (path === '/' ? '' : path);

    this.title.setTitle(fullTitle);
    this.tag('name', 'description', page.description);
    this.tag('name', 'robots', page.noindex ? 'noindex, follow' : 'index, follow');
    this.tag('property', 'og:type', 'website');
    this.tag('property', 'og:site_name', SITE_NAME);
    this.tag('property', 'og:title', fullTitle);
    this.tag('property', 'og:description', page.description);
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', SHARE_IMAGE);
    this.tag('property', 'og:image:width', '1200');
    this.tag('property', 'og:image:height', '630');
    this.tag('property', 'og:image:alt', `${SITE_NAME}: ${this.t('home.headline')}`);
    this.tag('property', 'og:locale', lang === 'en' ? 'en_US' : 'es_AR');
    this.tag('name', 'twitter:card', 'summary_large_image');
    this.tag('name', 'twitter:title', fullTitle);
    this.tag('name', 'twitter:description', page.description);
    this.tag('name', 'twitter:image', SHARE_IMAGE);
    this.canonical(url);
  }

  /** Title and description of a route, from the same texts the page shows. */
  private page(path: string): PageSeo {
    const [, first = '', second = '', third = ''] = path.split('/');
    switch (first) {
      case 'blocks':
        if (second === '') {
          return { title: this.t('blocks.index.title'), description: this.t('blocks.index.lede') };
        }
        // The page the preview iframe loads stays out of search results; the block page is indexed.
        if (second === 'view') {
          return {
            title: this.t(`blocks.items.${third}.name`),
            description: this.t(`blocks.items.${third}.description`),
            noindex: true,
          };
        }
        {
          // A page with variants has texts of its own; a page of one block shows those of the block.
          const key = this.t(`blocks.pages.${second}.name`) !== '' ? `blocks.pages.${second}` : `blocks.items.${second}`;
          return { title: this.t(`${key}.name`), description: this.t(`${key}.description`) };
        }
      case 'theme':
        if (second !== '' && second !== 'preview') {
          return { title: this.t('notFound.title'), description: this.t('notFound.body'), noindex: true };
        }
        // The sheet the preview frame loads stays out of search results.
        return { title: this.t('theme.title'), description: this.t('theme.description'), noindex: second !== '' };
      case '':
        return { title: null, description: this.t('home.lede') };
      case 'components':
        if (second === '') {
          return { title: this.t('nav.components'), description: this.t('home.areas.text') };
        }
        // The preview alone, for the pictures of the cards, stays out of search results.
        if (second === 'view') {
          return {
            title: this.t(`components.${third}.name`),
            description: this.t(`components.${third}.description`),
            noindex: true,
          };
        }
        return {
          title: this.t(`components.${second}.name`),
          description: this.t(`components.${second}.description`),
        };
      case 'categories':
        return { title: this.t(`nav.${second}`), description: this.t(`home.areas.${second}`) };
      case 'installation':
        return { title: this.t('nav.guide.installation'), description: this.plain(this.t('guides.installation.lede')) };
      case 'guides':
        return {
          title: this.t(`nav.guide.${second}`),
          description: this.plain(this.t(second === 'mcp-server' ? 'mcpServer.lede' : `guides.${second}.lede`)),
        };
      default:
        // Any other address is the not-found page.
        return { title: this.t('notFound.title'), description: this.t('notFound.body'), noindex: true };
    }
  }

  private t(key: string): string {
    const value = this.transloco.translate(key);
    return value === key ? '' : value;
  }

  /** Drops the inline markup of the docs texts (`code` and [label](/route)). */
  private plain(text: string): string {
    return text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private tag(attr: 'name' | 'property', key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }

  private canonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (link === null) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}
