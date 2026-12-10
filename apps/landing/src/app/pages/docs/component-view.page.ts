import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ComponentDemoComponent } from '../../docs/component-demo.component';

/**
 * The preview of a component alone, without the site around it, filling the window on the
 * background of the demos: the page scripts/component-previews.mjs takes the pictures of the
 * component cards from. It runs in the browser only and stays out of search results.
 */
@Component({
  selector: 'app-component-view-page',
  imports: [ComponentDemoComponent, TranslocoPipe],
  template: `
    <main class="view">
      <h1 class="sr-only">{{ 'components.' + slug() + '.name' | transloco }}</h1>
      <app-component-demo class="view__demo" [slug]="slug()" />
    </main>
  `,
  styles: `
    :host {
      display: block;
    }

    /* The demo in the middle of the window, on the same background as in the docs. */
    .view {
      display: grid;
      place-items: center;
      min-height: 100dvh;
      padding: 2rem;
      background: var(--site-card);
    }

    /* Narrower than in the docs, so charts and tables that fill the width are less stretched. */
    .view__demo {
      display: block;
      width: 100%;
      max-width: 42rem;
    }
  `,
})
export class ComponentViewPage {
  /** From the route; the route only matches known components and loads their texts first. */
  readonly slug = input.required<string>();
}
