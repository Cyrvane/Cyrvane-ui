import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { DestroyRef, PLATFORM_ID, Service, inject } from '@angular/core';
import { ComponentTexts } from '../i18n/transloco-loader';

/** How long the pointer has to rest on a link before its page is fetched; skips links crossed on the way. */
const HOVER_DELAY_MS = 60;
const COMPONENT_PATH = /^\/components\/([a-z0-9-]+)\/?$/;

/**
 * Downloads the code and texts of a component page as soon as the user points at, focuses or
 * touches a link to it, so the page is ready, or nearly, when the click lands.
 */
@Service()
export class ComponentPrefetch {
  private readonly document = inject(DOCUMENT);
  private readonly texts = inject(ComponentTexts);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly done = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | undefined;

  init(): void {
    if (!this.browser) {
      return;
    }
    const hover = (event: Event) => {
      clearTimeout(this.timer);
      const slug = this.slugOf(event.target);
      if (slug !== undefined) {
        this.timer = setTimeout(() => this.prefetch(slug), HOVER_DELAY_MS);
      }
    };
    const now = (event: Event) => {
      const slug = this.slugOf(event.target);
      if (slug !== undefined) {
        this.prefetch(slug);
      }
    };
    const options = { passive: true, capture: true };
    this.document.addEventListener('pointerover', hover, options);
    this.document.addEventListener('focusin', now, options);
    this.document.addEventListener('touchstart', now, options);
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.timer);
      this.document.removeEventListener('pointerover', hover, options);
      this.document.removeEventListener('focusin', now, options);
      this.document.removeEventListener('touchstart', now, options);
    });
  }

  private slugOf(target: EventTarget | null): string | undefined {
    const link = target instanceof Element ? target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || link.origin !== this.document.location.origin) {
      return undefined;
    }
    return COMPONENT_PATH.exec(link.pathname)?.[1];
  }

  private prefetch(slug: string): void {
    if (this.done.has(slug)) {
      return;
    }
    this.done.add(slug);
    void import('../../docs/docs-nav').then(({ COMPONENT_SLUGS, loadComponentDoc }) => {
      if (!COMPONENT_SLUGS.includes(slug)) {
        return;
      }
      this.texts.prefetch(slug);
      void loadComponentDoc(slug).catch(() => this.done.delete(slug));
      void import('../../pages/docs/component-doc.page');
    });
  }
}
