import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CyrMessageComponent, CyrTagComponent } from '@cyrvane/ui';
import { BLOCK_GROUPS, BLOCK_PAGES } from '../../docs/blocks/block-index';
import { pageTextKey, sortBlockCategories } from '../../docs/blocks/block-nav';

/** Lowercase, without accents nor spaces, to compare names. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/**
 * Every page of blocks, by group and category, as blocks.json orders them, in the same grid as the
 * component listings: a picture of each page, its name and description, and a frame that glides
 * after the pointer or focus. The pictures come from scripts/block-previews.mjs, one per scheme.
 * A search box filters the pages by name, as in the catalog of components.
 */
@Component({
  selector: 'app-blocks-index-page',
  imports: [NgOptimizedImage, RouterLink, TranslocoPipe, CyrMessageComponent, CyrTagComponent],
  template: `
    <article class="doc">
      <header class="doc__header">
        <p class="eyebrow">
          <span>{{ 'home.areas.label' | transloco }}</span>
          <span aria-hidden="true">/</span>
          <span>{{ total === 1 ? ('blocks.index.countOne' | transloco) : ('blocks.index.countOther' | transloco: { count: total }) }}</span>
        </p>
        <div class="title">
          <h1 id="blocks">{{ 'blocks.index.title' | transloco }}</h1>
          <cyr-tag [label]="'blocks.preview.tag' | transloco" severity="warn" rounded />
        </div>
        <p class="lede">{{ 'blocks.index.lede' | transloco }}</p>
        <cyr-message class="notice" severity="warn" [animate]="false" size="sm" [text]="'blocks.preview.notice' | transloco" />

        <label class="search">
          <span class="sr-only">{{ 'blocks.index.search' | transloco }}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            type="search"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            [placeholder]="'blocks.index.search' | transloco"
            autocomplete="off"
          />
        </label>
      </header>

      <p class="sr-only" aria-live="polite">
        {{ query().trim() === '' ? '' : (found() === 1 ? ('blocks.index.countOne' | transloco) : ('blocks.index.countOther' | transloco: { count: found() })) }}
      </p>

      @for (group of groups(); track group.id; let firstGroup = $first) {
        <div class="group">
          @for (category of group.categories; track category.id; let firstCategory = $first) {
            <section class="category" [id]="category.id" [attr.aria-labelledby]="'category-' + category.id">
              <div class="category__head">
                <h2 [id]="'category-' + category.id">{{ 'blocks.categories.' + category.id + '.name' | transloco }}</h2>
                <span class="category__count">
                  {{
                    category.blocks.length === 1
                      ? ('blocks.index.countOne' | transloco)
                      : ('blocks.index.countOther' | transloco: { count: category.blocks.length })
                  }}
                </span>
              </div>
              <p class="category__text">{{ 'blocks.categories.' + category.id + '.description' | transloco }}</p>

              <ul class="grid" (pointerleave)="leave(category.id)" (focusout)="leave(category.id)">
                @if (hover()?.category === category.id) {
                  @let box = hover()!.box;
                  <li
                    class="glide"
                    aria-hidden="true"
                    [style.transform]="'translate(' + box.x + 'px, ' + box.y + 'px)'"
                    [style.width.px]="box.w"
                    [style.height.px]="box.h"
                  ></li>
                }
                @for (slug of category.blocks; track slug; let index = $index) {
                  <!-- The first two rows can be in view when the page opens, so their pictures load first. -->
                  @let priority = firstGroup && firstCategory && index < 8;
                  <li (pointerenter)="track(category.id, $event)" (focusin)="track(category.id, $event)">
                    <a class="card" [routerLink]="['/blocks', slug]">
                      <!-- The name says what it is, so the picture is decorative. -->
                      <span class="card__thumb">
                        <img class="card__image card__image--light" [ngSrc]="preview(slug, 'light')" width="960" height="600" [priority]="priority" alt="" />
                        <img class="card__image card__image--dark" [ngSrc]="preview(slug, 'dark')" width="960" height="600" [priority]="priority" alt="" />
                      </span>
                      <span class="card__body">
                        <span class="card__name">
                          {{ textKey(slug) + '.name' | transloco }}
                          @if (variantCount(slug) > 1) {
                            <span class="card__variants">{{ 'blocks.index.variants' | transloco: { count: variantCount(slug) } }}</span>
                          }
                        </span>
                        <span class="card__text">{{ textKey(slug) + '.description' | transloco }}</span>
                      </span>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
        </div>
      } @empty {
        <p class="empty">{{ 'blocks.index.empty' | transloco }}</p>
      }
    </article>
  `,
  styleUrl: '../docs/installation.page.css',
  styles: `
    .doc {
      max-width: none;
    }

    .doc__header {
      max-width: 48rem;
    }

    /* As the eyebrow of the catalog of components: the name, a slash and the count. */
    .eyebrow {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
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

    /* As the search box of the catalog of components. */
    .search {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      max-width: 28rem;
      margin-top: 1.75rem;
      padding: 0 0.9rem;
      border: 1px solid var(--site-line);
      background: var(--site-card);
      transition: border-color 0.2s;
    }

    .search:focus-within {
      border-color: color-mix(in oklab, var(--site-ink) 55%, transparent);
    }

    .search svg {
      width: 1rem;
      height: 1rem;
      flex: none;
      fill: none;
      stroke: var(--site-muted);
      stroke-width: 2;
      stroke-linecap: round;
    }

    .search input {
      flex: 1;
      min-width: 0;
      height: 2.75rem;
      border: 0;
      outline: 0;
      background: transparent;
      font: inherit;
      color: var(--site-ink);
    }

    .search input::placeholder {
      color: var(--site-muted);
    }

    .empty {
      padding: 3rem 0;
      color: var(--site-muted);
    }

    .group + .group {
      margin-top: 2.5rem;
    }

    .category + .category {
      margin-top: 2.5rem;
    }

    .category__head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.75rem;
    }

    h2 {
      margin: 0;
      font-family: var(--font-title);
      font-size: 1.35rem;
      font-weight: 600;
      letter-spacing: -0.03em;
      color: var(--site-ink);
    }

    .category__count {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: var(--site-muted);
    }

    .category__text {
      max-width: 48rem;
      margin: 0.5rem 0 1.25rem;
      line-height: 1.6;
      color: var(--site-ink-soft);
    }

    /* As in the component listings: cells that share their borders, four columns at most. */
    .grid {
      position: relative;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(max(15rem, 25%), 1fr));
      margin: 0;
      padding: 0 1px 1px 0;
      list-style: none;
    }

    /* Each cell draws its own border and overlaps its neighbours, so an incomplete last row leaves page background. */
    .grid > li {
      position: relative;
      margin: 0 -1px -1px 0;
      border: 1px solid var(--site-line);
    }

    /* Frame that glides from card to card after the pointer or focus. */
    .grid > .glide {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 2;
      margin: 0;
      border: 1px solid color-mix(in oklab, var(--site-ink) 55%, transparent);
      pointer-events: none;
      animation: glide-in 0.2s ease-out;
      transition:
        transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes glide-in {
      from {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .grid > .glide {
        transition: none;
      }
    }

    .card {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      height: 100%;
      padding: 0.75rem 0.75rem 1.1rem;
      text-decoration: none;
      background: var(--site-card);
      transition: background-color 0.2s;
    }

    /* As the areas of the home: the card under the pointer darkens a little. */
    .card:hover {
      background: color-mix(in oklab, var(--site-card) 70%, var(--site-paper));
    }

    .card:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .card__thumb {
      display: block;
      overflow: hidden;
      aspect-ratio: 16 / 10;
      border: 1px solid var(--site-line);
      border-radius: 3px;
      background: var(--site-card);
    }

    .card__image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* The picture of the scheme in use. */
    .card__image--dark,
    :host-context(.dark) .card__image--light {
      display: none;
    }

    :host-context(.dark) .card__image--dark {
      display: block;
    }

    .card__body {
      display: grid;
      gap: 0.3rem;
      padding: 0 0.25rem;
    }

    .card__name {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.25rem 0.75rem;
      font-family: var(--font-title);
      font-size: 1.02rem;
      font-weight: 500;
      letter-spacing: -0.02em;
      color: var(--site-ink);
    }

    .card__variants {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 400;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    .card__text {
      display: -webkit-box;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      font-size: 0.86rem;
      line-height: 1.5;
      color: var(--site-muted);
    }
  `,
})
export class BlocksIndexPage {
  private readonly transloco = inject(TranslocoService);
  /** Read again when the language changes, as the search looks at the translated names. */
  private readonly lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  protected readonly query = signal('');
  protected readonly textKey = pageTextKey;

  /** The groups and categories with the pages whose name holds the search, ignoring case and accents. */
  protected readonly groups = computed(() => {
    const lang = this.lang();
    const query = normalize(this.query());
    // The categories read A to Z in the language of the page.
    const sorted = BLOCK_GROUPS.map((group) => ({
      ...group,
      categories: sortBlockCategories(
        group.categories,
        (category) => this.transloco.translate(`blocks.categories.${category.id}.name`),
        lang,
      ),
    }));
    if (query === '') {
      return sorted;
    }
    return sorted.map((group) => ({
      ...group,
      categories: group.categories
        .map((category) => ({
          ...category,
          blocks: category.blocks.filter((slug) => normalize(this.transloco.translate(`${pageTextKey(slug)}.name`)).includes(query)),
        }))
        .filter((category) => category.blocks.length > 0),
    })).filter((group) => group.categories.length > 0);
  });

  /** Every page of blocks in the index, as the catalog of components counts its components. */
  protected readonly total = BLOCK_GROUPS.reduce(
    (sum, group) => sum + group.categories.reduce((count, category) => count + category.blocks.length, 0),
    0,
  );

  protected readonly found = computed(() =>
    this.groups().reduce((total, group) => total + group.categories.reduce((sum, category) => sum + category.blocks.length, 0), 0),
  );

  /** The card under the pointer or focus, by category, as each category has a grid of its own. */
  protected readonly hover = signal<{ category: string; box: Box } | null>(null);

  protected track(category: string, event: Event): void {
    const cell = event.currentTarget as HTMLElement;
    this.hover.set({ category, box: { x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight } });
  }

  protected leave(category: string): void {
    if (this.hover()?.category === category) {
      this.hover.set(null);
    }
  }

  protected preview(page: string, scheme: 'light' | 'dark'): string {
    return `/images/blocks/${page}-${scheme}.jpg`;
  }

  protected variantCount(page: string): number {
    return BLOCK_PAGES[page]?.variants.length ?? 1;
  }
}
