import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { BLOCK_NAV } from '../../docs/blocks/block-nav';
import { DOCS_NAV } from '../../docs/docs-nav';
import { SHOW_BLOCKS } from '../../docs/sections';
import { DocsSidebarComponent } from '../../shared/docs-sidebar/docs-sidebar.component';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';

@Component({
  selector: 'app-docs-shell-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, DocsSidebarComponent, SiteHeaderComponent, TranslocoPipe],
  template: `
    <app-site-header [solid]="true" />
    <div class="shell">
      <app-docs-sidebar class="shell__sidebar" />
      <main class="shell__content">
        <label class="mobile-nav">
          <span>{{ 'nav.docs' | transloco }}</span>
          <select [value]="router.url" (change)="go($event)">
            @for (category of nav; track category.id) {
              <optgroup [label]="category.labelKey | transloco">
                @for (link of category.links; track link.slug) {
                  <option [value]="link.route">{{ link.labelKey | transloco }}</option>
                }
              </optgroup>
            }
          </select>
        </label>
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: var(--site-paper);
    }

    /* The full width of the window, so docs, components and blocks share one layout. */
    .shell {
      display: grid;
      grid-template-columns: 1fr;
    }

    .shell__sidebar {
      display: none;
    }

    .shell__content {
      min-width: 0;
      padding: 1.5rem 1.15rem 3rem;
    }

    .mobile-nav {
      display: grid;
      gap: 0.4rem;
      margin-bottom: 1.25rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--site-muted);
    }

    .mobile-nav select {
      width: 100%;
      border: 1px solid var(--site-line);
      border-radius: 0.65rem;
      background: var(--site-card);
      color: var(--site-ink);
      padding: 0.7rem 0.8rem;
      font: inherit;
    }

    @media (min-width: 960px) {
      .shell {
        grid-template-columns: 16.5rem minmax(0, 1fr);
      }

      .shell__sidebar {
        display: block;
      }

      .shell__content {
        padding: 2rem 3rem 4rem;
      }

      .mobile-nav {
        display: none;
      }
    }
  `,
})
export class DocsShellPage {
  readonly router = inject(Router);
  readonly nav = SHOW_BLOCKS ? [...DOCS_NAV, ...BLOCK_NAV] : DOCS_NAV;

  go(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      throw new Error('Se esperaba un select de navegación.');
    }
    void this.router.navigateByUrl(target.value);
  }
}
