import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { ComponentGridComponent } from '../../shared/component-grid/component-grid.component';

/** Listing of one component category: a card with a picture of each component. Inside the docs layout. */
@Component({
  selector: 'app-category-page',
  imports: [RouterLink, TranslocoPipe, ComponentGridComponent],
  template: `
    <article class="category category--docs">
      <header class="category__header">
        <p class="eyebrow">
          <a routerLink="/components">{{ 'home.areas.label' | transloco }}</a>
          <span aria-hidden="true">/</span>
          <span>{{ 'home.areas.count' | transloco: { count: items().length } }}</span>
        </p>
        <h1>{{ 'nav.' + id() | transloco }}</h1>
        <p class="lede">{{ 'home.areas.' + id() | transloco }}</p>
      </header>

      <app-component-grid [items]="items()" [priorityCount]="8" />
    </article>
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
