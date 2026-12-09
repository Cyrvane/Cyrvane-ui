import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';
import { ComponentGridComponent } from '../../shared/component-grid/component-grid.component';

/** Listing of one component category: a card with a schematic drawing for each component. */
@Component({
  selector: 'app-category-page',
  imports: [SiteHeaderComponent, RouterLink, TranslocoPipe, ComponentGridComponent],
  template: `
    <app-site-header />
    <main class="category">
      <header class="category__header">
        <p class="eyebrow">
          <a routerLink="/components">{{ 'home.areas.label' | transloco }}</a>
          <span aria-hidden="true">/</span>
          <span>{{ 'home.areas.count' | transloco: { count: items().length } }}</span>
        </p>
        <h1>{{ 'nav.' + id() | transloco }}</h1>
        <p class="lede">{{ 'home.areas.' + id() | transloco }}</p>
      </header>

      <app-component-grid [items]="items()" />
    </main>
  `,
  styleUrl: './catalog.css',
})
export class CategoryPage {
  /** Category id, from the route (`/categories/:id`). */
  readonly id = input.required<string>();

  protected readonly items = computed(() =>
    COMPONENT_INDEX.filter((item) => item.category === this.id()).sort((a, b) => a.name.localeCompare(b.name)),
  );
}
