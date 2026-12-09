import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { COMPONENT_CATEGORY_IDS } from '../../docs/sections';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';
import { ComponentGridComponent } from '../../shared/component-grid/component-grid.component';

/** Every component, grouped by category, with a search box that filters by name. */
@Component({
  selector: 'app-catalog-page',
  imports: [SiteHeaderComponent, RouterLink, TranslocoPipe, ComponentGridComponent],
  template: `
    <app-site-header />
    <main class="category">
      <header class="category__header">
        <p class="eyebrow">
          <span>{{ 'home.areas.label' | transloco }}</span>
          <span aria-hidden="true">/</span>
          <span>{{ 'home.areas.count' | transloco: { count: total } }}</span>
        </p>
        <h1>{{ 'home.areas.title' | transloco }}</h1>
        <p class="lede">{{ 'home.catalog.lede' | transloco }}</p>

        <label class="search">
          <span class="sr-only">{{ 'home.catalog.search' | transloco }}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            type="search"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            [placeholder]="'home.catalog.search' | transloco"
            autocomplete="off"
          />
        </label>
      </header>

      <p class="sr-only" aria-live="polite">{{ 'home.areas.count' | transloco: { count: found() } }}</p>

      @for (group of groups(); track group.id) {
        <section class="group" [attr.aria-labelledby]="'cat-' + group.id">
          <h2 [id]="'cat-' + group.id">
            <a [routerLink]="['/categories', group.id]">{{ 'nav.' + group.id | transloco }}</a>
            <span class="group__count">{{ group.items.length }}</span>
          </h2>
          <app-component-grid [items]="group.items" />
        </section>
      } @empty {
        <p class="empty">{{ 'home.catalog.empty' | transloco }}</p>
      }
    </main>
  `,
  styleUrl: './catalog.css',
  styles: `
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

    .group + .group {
      margin-top: 3.5rem;
    }
    .group h2 {
      display: flex;
      align-items: baseline;
      gap: 0.75rem;
      margin: 0 0 1rem;
      font-family: var(--font-title);
      font-size: 1.3rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .group h2 a {
      color: var(--site-ink);
      text-decoration: none;
    }
    .group h2 a:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    .group h2 a:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 3px;
    }
    .group__count {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 500;
      color: var(--site-muted);
    }

    .empty {
      padding: 3rem 0;
      color: var(--site-muted);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  `,
})
export class CatalogPage {
  protected readonly total = COMPONENT_INDEX.length;
  protected readonly query = signal('');

  protected readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    return COMPONENT_CATEGORY_IDS.map((id) => ({
      id,
      items: COMPONENT_INDEX.filter(
        (item) => item.category === id && (!q || item.name.toLowerCase().includes(q) || item.slug.includes(q)),
      ).sort((a, b) => a.name.localeCompare(b.name)),
    })).filter((group) => group.items.length > 0);
  });

  protected readonly found = computed(() => this.groups().reduce((sum, group) => sum + group.items.length, 0));
}
