import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { BLOCK_GROUPS } from '../../docs/blocks/block-index';

/** Every block, by group and category, as blocks.json orders them. */
@Component({
  selector: 'app-blocks-index-page',
  imports: [RouterLink, TranslocoPipe],
  template: `
    <article class="doc">
      <header class="doc__header">
        <p class="eyebrow">{{ 'nav.blocks' | transloco }}</p>
        <h1 id="blocks">{{ 'blocks.index.title' | transloco }}</h1>
        <p class="lede">{{ 'blocks.index.lede' | transloco }}</p>
      </header>

      @for (group of groups; track group.id) {
        <section class="group" [attr.aria-labelledby]="'group-' + group.id">
          <h2 [id]="'group-' + group.id">{{ 'blocks.groups.' + group.id | transloco }}</h2>
          @for (category of group.categories; track category.id) {
            <section class="category" [id]="category.id" [attr.aria-labelledby]="'category-' + category.id">
              <div class="category__head">
                <h3 [id]="'category-' + category.id">{{ 'blocks.categories.' + category.id + '.name' | transloco }}</h3>
                <span class="category__count">
                  {{
                    category.blocks.length === 1
                      ? ('blocks.index.countOne' | transloco)
                      : ('blocks.index.countOther' | transloco: { count: category.blocks.length })
                  }}
                </span>
              </div>
              <p class="category__text">{{ 'blocks.categories.' + category.id + '.description' | transloco }}</p>
              <ul class="cards">
                @for (slug of category.blocks; track slug) {
                  <li>
                    <a class="card" [routerLink]="['/blocks', slug]">
                      <span class="card__name">{{ 'blocks.items.' + slug + '.name' | transloco }}</span>
                      <span class="card__text">{{ 'blocks.items.' + slug + '.description' | transloco }}</span>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
        </section>
      }
    </article>
  `,
  styleUrl: '../docs/installation.page.css',
  styles: `
    .doc {
      max-width: 64rem;
    }

    .doc__header {
      max-width: 48rem;
    }

    .group + .group {
      margin-top: 3rem;
    }

    h2 {
      margin: 0 0 1.25rem;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--site-muted);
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

    h3 {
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

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
      gap: 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .card {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      height: 100%;
      padding: 1.1rem 1.2rem 1.25rem;
      border: 1px solid var(--site-line);
      background: var(--site-card);
      text-decoration: none;
      transition: border-color 0.2s, background-color 0.2s;
    }

    .card:hover {
      border-color: color-mix(in oklab, var(--site-ink) 45%, transparent);
    }

    .card:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }

    .card__name {
      font-family: var(--font-title);
      font-size: 1.05rem;
      font-weight: 600;
      color: var(--site-ink);
    }

    .card__text {
      font-size: 0.92rem;
      line-height: 1.55;
      color: var(--site-ink-soft);
    }
  `,
})
export class BlocksIndexPage {
  protected readonly groups = BLOCK_GROUPS;
}
