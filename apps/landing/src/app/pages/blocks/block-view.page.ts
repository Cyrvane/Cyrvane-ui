import { DOCUMENT, NgComponentOutlet, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  type Type,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { cyrStyles } from '@cyrvane/ui';
import { isThemeFrame } from '../../core/theme/theme-frame';
import { BLOCK_HEIGHT_MESSAGE } from '../../docs/blocks/block-frame';
import { BLOCK_LOADERS } from '../../docs/blocks/block-index';

/** Keys of the site settings the frame follows while the page around it changes them. */
const SCHEME_KEY = 'cyrvane-color-scheme';
const VARS_KEY = 'cyrvane-theme-vars';
const CONFIG_KEY = 'cyrvane-theme-config';
const LANG_KEY = 'cyrvane-lang';

/**
 * A block alone, without the header and menu of the site: the page the preview iframe of the
 * block page loads, also opened in a new tab. It runs in the browser only, as the blocks are
 * interactive applications.
 */
@Component({
  selector: 'app-block-view-page',
  imports: [NgComponentOutlet, TranslocoPipe],
  template: `
    <main #main class="view" [class.view--page]="standalone()" (click)="stayOnPage($event)" (auxclick)="stayOnPage($event)">
      <h1 class="sr-only">{{ 'blocks.items.' + slug() + '.name' | transloco }}</h1>
      @if (block(); as component) {
        <ng-container *ngComponentOutlet="component" />
      }
    </main>
  `,
  styles: `
    :host {
      display: block;
    }

    .view {
      display: flow-root;
    }

    /*
     * Opened on its own, the block fills the screen and its content sits in the middle. Not inside
     * the preview frame: that frame takes the height of the block, so a full-screen block would
     * keep it from ever getting shorter.
     */
    .view--page {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }

    /* A page has no frame: the block loses the border and corners it has in the preview. */
    /* The block is created at run time, outside the scope of these styles, so they reach it with ::ng-deep. */
    :host ::ng-deep .view--page > :not(h1) {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
      border-width: 0;
      border-radius: 0;
    }

    /* A block with one piece (a card) sits in the middle; one with a toolbar and a canvas starts at the top. */
    :host ::ng-deep .view--page > :not(h1) > :only-child {
      margin-block: auto;
    }

    /*
     * An app-like block (chat, inbox, admin shell) has a fixed height, on itself or on its frame,
     * so the preview keeps a sensible size. On its own page it takes the whole screen instead and
     * its content scrolls inside it.
     */
    :host ::ng-deep .view--page:has(> :is([class^='h-['], [class*=' h-[']), > * > :is([class^='h-['], [class*=' h-['])) {
      height: 100dvh;
    }
    :host ::ng-deep .view--page > :is([class^='h-['], [class*=' h-[']),
    :host ::ng-deep .view--page > :not(h1) > :is([class^='h-['], [class*=' h-[']) {
      flex: 1 1 0;
      height: auto;
      min-height: 0;
      border-width: 0;
      border-radius: 0;
    }
    /* The block's padding only framed that box in the preview. */
    :host ::ng-deep .view--page > :not(h1):has(> :is([class^='h-['], [class*=' h-['])) {
      padding: 0;
    }
  `,
})
export class BlockViewPage {
  /** From the route; the route only matches known blocks. */
  readonly slug = input.required<string>();

  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  protected readonly block = signal<Type<unknown> | null>(null);
  /** Whether the page is open on its own rather than inside the preview frame of the block page. */
  protected readonly standalone = signal(false);

  /**
   * The links of a block point to the pages of a real app (/sign-up, /forgot-password…). In the
   * preview they would load the site inside the frame, so a click on them does nothing here.
   */
  protected stayOnPage(event: MouseEvent): void {
    if (event.target instanceof Element && event.target.closest('a[href]')) {
      event.preventDefault();
    }
  }

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (this.browser) {
        void BLOCK_LOADERS[slug]?.().then((component) => {
          if (this.slug() === slug) {
            this.block.set(component);
          }
        });
      }
    });

    afterNextRender(() => {
      const view = this.document.defaultView;
      if (view == null) {
        return;
      }
      const themeFrame = isThemeFrame(this.document);
      // The preview of the theme editor has the size of a screen, so there the block fills it too.
      this.standalone.set(view.parent === view || themeFrame);
      if (themeFrame) {
        void import('../../theme/theme-apply').then((theme) => theme.applyThemeFromAddress(this.document));
      }
      if (!this.standalone()) {
        // The frame takes the height of the block and never scrolls: no room kept for a scroll bar at the edge.
        this.document.documentElement.style.scrollbarGutter = 'auto';
      }
      // The page that frames the block sizes the frame to it.
      const observer = new ResizeObserver(() => this.reportHeight());
      observer.observe(this.main().nativeElement);
      const onStorage = (event: StorageEvent) => this.follow(event);
      view.addEventListener('storage', onStorage);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        view.removeEventListener('storage', onStorage);
      });
    });
  }

  private reportHeight(): void {
    const view = this.document.defaultView;
    if (view == null || view.parent === view) {
      return;
    }
    const height = this.main().nativeElement.getBoundingClientRect().height;
    view.parent.postMessage({ type: BLOCK_HEIGHT_MESSAGE, height }, view.location.origin);
  }

  /** Mode, theme and language chosen in the page around the frame, which shares the storage. */
  private follow(event: StorageEvent): void {
    if (event.key !== LANG_KEY && isThemeFrame(this.document)) {
      return;
    }
    const root = this.document.documentElement;
    switch (event.key) {
      case SCHEME_KEY:
        root.classList.toggle('dark', event.newValue === 'dark');
        break;
      case VARS_KEY: {
        const vars = JSON.parse(event.newValue ?? '{}') as Record<string, string>;
        for (const [key, value] of Object.entries(vars)) {
          root.style.setProperty(key, value);
        }
        break;
      }
      case CONFIG_KEY: {
        const style = (JSON.parse(event.newValue ?? '{}') as { style?: string }).style;
        for (const name of cyrStyles) {
          root.classList.toggle(`cyr-${name}`, name === style && name !== 'quartz');
        }
        break;
      }
      case LANG_KEY:
        if (event.newValue === 'en' || event.newValue === 'es') {
          this.transloco.setActiveLang(event.newValue);
        }
        break;
    }
  }
}
