import { Component, RESPONSE_INIT, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';

/** Page for addresses that do not exist. On the server it answers with status 404. */
@Component({
  selector: 'app-not-found-page',
  imports: [SiteHeaderComponent, RouterLink, TranslocoPipe],
  template: `
    <app-site-header />
    <main class="category">
      <header class="category__header">
        <p class="eyebrow">404</p>
        <h1>{{ 'notFound.title' | transloco }}</h1>
        <p class="lede">{{ 'notFound.body' | transloco }}</p>
        <p class="actions">
          <a routerLink="/">{{ 'notFound.home' | transloco }}</a>
          <a routerLink="/components">{{ 'notFound.components' | transloco }}</a>
        </p>
      </header>
    </main>
  `,
  styleUrl: '../docs/catalog.css',
  styles: `
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 1.5rem;
      margin-top: 1.5rem;
    }

    .actions a {
      color: var(--site-ink);
      font-weight: 500;
      text-underline-offset: 0.25em;
    }
  `,
})
export class NotFoundPage {
  constructor() {
    // Only set while rendering on the server.
    const response = inject(RESPONSE_INIT, { optional: true });
    if (response !== null) {
      response.status = 404;
    }
  }
}
