import { ViewportScroller, isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrMessageComponent, CyrTagComponent } from '@cyrvane/ui';
import { BLOCKS, BLOCK_PAGES } from '../../docs/blocks/block-index';
import { pageTextKey } from '../../docs/blocks/block-nav';
import { BlockVariantComponent } from './block-variant.component';

interface TocItem {
  readonly id: string;
  readonly labelKey: string;
}

/**
 * A page of blocks: one block with its preview, code and CLI command, or one section per variant
 * when the page groups several blocks. A table of contents follows the sections.
 */
@Component({
  selector: 'app-block-page',
  imports: [RouterLink, TranslocoPipe, BlockVariantComponent, CyrMessageComponent, CyrTagComponent],
  host: { '(window:scroll)': 'onScroll()' },
  template: `
    <div class="page">
      <article class="doc">
        <header class="doc__header">
          <p class="eyebrow">
            <a routerLink="/blocks">{{ 'nav.blocks' | transloco }}</a>
            <span aria-hidden="true"> / </span>
            <a routerLink="/blocks" [fragment]="category()">{{ 'blocks.categories.' + category() + '.name' | transloco }}</a>
          </p>
          <div class="title">
            <h1 [id]="slug()">{{ textKey() + '.name' | transloco }}</h1>
            <cyr-tag [label]="'blocks.preview.tag' | transloco" severity="warn" rounded />
          </div>
          <p class="lede">{{ textKey() + '.description' | transloco }}</p>
          <cyr-message class="notice" severity="warn" [animate]="false" size="sm" [text]="'blocks.preview.notice' | transloco" />
        </header>

        @if (variants().length > 1) {
          @for (variant of variants(); track variant.id) {
            <section class="variant" [id]="variant.id" [attr.aria-labelledby]="variant.id + '-title'">
              <h2 [id]="variant.id + '-title'">{{ 'blocks.items.' + variant.block + '.variant' | transloco }}</h2>
              <p class="variant__text">{{ 'blocks.items.' + variant.block + '.description' | transloco }}</p>
              <app-block-variant [slug]="variant.block" [installId]="variant.id + '-install'" nested />
            </section>
          }
        } @else {
          <section id="preview" [attr.aria-label]="'blocks.ui.preview' | transloco">
            <app-block-variant [slug]="variants()[0].block" />
          </section>
        }
      </article>

      <aside class="toc" [attr.aria-label]="'docs.onThisPage' | transloco">
        <p>{{ 'docs.onThisPage' | transloco }}</p>
        @for (item of toc(); track item.id) {
          <a [routerLink]="['/blocks', slug()]" [fragment]="item.id" [class.is-active]="active() === item.id">
            {{ item.labelKey | transloco }}
          </a>
        }
      </aside>
    </div>
  `,
  styleUrl: '../docs/installation.page.css',
  styles: `
    .page {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem;
    }

    .doc {
      max-width: none;
      min-width: 0;
    }

    .doc__header {
      max-width: 48rem;
    }

    /* The title with the tag that marks the section as a preview. */
    .title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 0.85rem;
    }

    .title h1 {
      margin: 0;
    }

    .notice {
      display: block;
      max-width: 42rem;
      margin-top: 1.25rem;
    }

    .eyebrow a {
      color: inherit;
      text-decoration: none;
    }

    .eyebrow a:hover {
      text-decoration: underline;
    }

    .variant + .variant {
      margin-top: 4rem;
    }

    .variant h2 {
      margin: 0 0 0.5rem;
      font-family: var(--font-title);
      font-weight: 600;
      font-size: 1.35rem;
      letter-spacing: -0.03em;
      color: var(--site-ink);
    }

    .variant__text {
      max-width: 48rem;
      margin: 0 0 1.25rem;
      line-height: 1.65;
      color: var(--site-ink-soft);
    }

    .toc {
      display: none;
    }

    @media (min-width: 1200px) {
      .page {
        grid-template-columns: minmax(0, 1fr) 11rem;
        align-items: start;
        column-gap: 3.5rem;
      }

      .toc {
        position: sticky;
        top: 5rem;
        display: grid;
        gap: 0.55rem;
        padding-top: 0.35rem;
      }

      .toc p {
        margin: 0 0 0.25rem;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--site-muted);
      }

      .toc a {
        color: var(--site-ink-soft);
        text-decoration: none;
        font-size: 0.9rem;
      }

      .toc a:hover {
        color: var(--site-accent);
      }

      .toc a:focus-visible {
        outline: 2px solid var(--ring);
        outline-offset: 2px;
      }

      .toc a.is-active,
      .toc a.is-active:hover {
        color: var(--site-ink);
        font-weight: 700;
      }
    }
  `,
})
export class BlockPage {
  /** From the route; the route only matches known pages. */
  readonly slug = input.required<string>();

  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private scrollFrame: number | null = null;

  protected readonly variants = computed(() => BLOCK_PAGES[this.slug()].variants);
  protected readonly category = computed(() => BLOCKS[this.variants()[0].block].category);
  protected readonly textKey = computed(() => pageTextKey(this.slug()));

  /** The variants of the page, or the preview and the installation of its one block. */
  protected readonly toc = computed<readonly TocItem[]>(() => {
    const variants = this.variants();
    if (variants.length > 1) {
      return variants.map((variant) => ({ id: variant.id, labelKey: `blocks.items.${variant.block}.variant` }));
    }
    return [
      { id: 'preview', labelKey: 'blocks.ui.preview' },
      { id: 'install', labelKey: 'blocks.ui.install' },
    ];
  });

  protected readonly active = signal('');

  constructor() {
    // The table of contents scrolls to a section below the sticky header, as on the component pages.
    inject(ViewportScroller).setOffset([0, 80]);
    effect(() => {
      this.active.set(this.toc()[0]?.id ?? '');
    });
  }

  protected onScroll(): void {
    if (!this.browser || this.scrollFrame !== null) {
      return;
    }
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = null;
      this.markSection();
    });
  }

  /** The last section whose top has passed the upper part of the window; the last one at the bottom. */
  private markSection(): void {
    const ids = this.toc().map((item) => item.id);
    let active = ids[0] ?? '';
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll > 0 && window.scrollY >= maxScroll - 4) {
      active = ids[ids.length - 1] ?? active;
    } else {
      for (const id of ids) {
        const section = document.getElementById(id);
        if (section !== null && section.getBoundingClientRect().top <= 220) {
          active = id;
        }
      }
    }
    if (active !== this.active()) {
      this.active.set(active);
    }
  }
}
