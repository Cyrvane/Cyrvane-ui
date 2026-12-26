import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  DestroyRef,
  inject,
  provideBrowserGlobalErrorListeners,
  PLATFORM_ID,
  provideEnvironmentInitializer,
} from '@angular/core';
import { provideClientHydration, withIncrementalHydration } from '@angular/platform-browser';
import {
  Router,
  Scroll,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { DOCUMENT, ViewportScroller, isPlatformBrowser } from '@angular/common';
import { TranslocoService, provideTransloco } from '@jsverse/transloco';
import { CYR_TEXTS_EN, CyrI18n } from '@cyrvane/ui';
import { routes } from './app.routes';
import { TranslocoHttpLoader } from './core/i18n/transloco-loader';
import { ComponentPrefetch } from './core/prefetch/component-prefetch';
import { SeoService } from './core/seo/seo.service';
import { readStored, writeStored } from './core/storage';

const LANG_STORAGE_KEY = 'cyrvane-lang';
const LANGS = ['en', 'es'];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Emit Scroll events without scrolling: the initializer below handles scrolling.
      withInMemoryScrolling({ anchorScrolling: 'disabled', scrollPositionRestoration: 'disabled' }),
    ),
    // Custom scrolling: a new page starts at the top instantly; only anchors are animated.
    provideEnvironmentInitializer(() => {
      const scroller = inject(ViewportScroller);
      const subscription = inject(Router).events.subscribe((event) => {
        if (!(event instanceof Scroll)) {
          return;
        }
        if (event.position !== null) {
          scroller.scrollToPosition(event.position, { behavior: 'instant' });
        } else if (event.anchor !== null) {
          const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          scroller.scrollToAnchor(event.anchor, { behavior: reduced ? 'instant' : 'smooth' });
        } else {
          scroller.scrollToPosition([0, 0], { behavior: 'instant' });
        }
      });
      inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
    }),
    provideClientHydration(withIncrementalHydration()),
    provideHttpClient(),
    provideTransloco({
      config: {
        availableLangs: ['en', 'es'],
        defaultLang: 'en',
        reRenderOnLangChange: true,
        prodMode: true,
      },
      loader: TranslocoHttpLoader,
    }),
    // The chosen language is remembered between visits; the components' internal texts and
    // the document's lang attribute follow the landing's language.
    provideEnvironmentInitializer(() => {
      const ui = inject(CyrI18n);
      const transloco = inject(TranslocoService);
      const document = inject(DOCUMENT);
      const browser = isPlatformBrowser(inject(PLATFORM_ID));
      if (browser) {
        const stored = readStored(LANG_STORAGE_KEY);
        if (stored !== null && LANGS.includes(stored)) {
          transloco.setActiveLang(stored);
        }
      }
      const subscription = transloco.langChanges$.subscribe((lang) => {
        document.documentElement.lang = lang;
        if (browser) {
          writeStored(LANG_STORAGE_KEY, lang);
        }
        if (lang === 'en') {
          ui.use(CYR_TEXTS_EN, 'en-US');
        } else {
          ui.use({}, 'es-AR');
        }
      });
      inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
    }),
    // Title, description, canonical and share tags for every route, prerendered too.
    provideEnvironmentInitializer(() => inject(SeoService).init()),
    // Component pages start loading when a link to them is pointed at, focused or touched.
    provideEnvironmentInitializer(() => inject(ComponentPrefetch).init()),
  ],
};
