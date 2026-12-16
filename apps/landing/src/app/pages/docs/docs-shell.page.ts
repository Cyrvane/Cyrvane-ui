import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideMenu } from '@lucide/angular';
import { CyrButtonComponent, CyrDrawerComponent } from '@cyrvane/ui';
import { DocsSidebarComponent } from '../../shared/docs-sidebar/docs-sidebar.component';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';

@Component({
  selector: 'app-docs-shell-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, DocsSidebarComponent, SiteHeaderComponent, TranslocoPipe, LucideMenu, CyrButtonComponent, CyrDrawerComponent],
  template: `
    <app-site-header [solid]="true">
      <!-- On narrow screens the sidebar lives in a drawer, opened from the end of the header. -->
      <span siteHeaderEnd class="menu-toggle">
        <cyr-button
          size="icon"
          variant="ghost"
          [ariaLabel]="'nav.openMenu' | transloco"
          ariaHaspopup="dialog"
          [ariaExpanded]="menuOpen()"
          (pressed)="menuOpen.set(true)"
        >
          <svg lucideMenu size="20"></svg>
        </cyr-button>
      </span>
    </app-site-header>
    <div class="shell">
      <app-docs-sidebar class="shell__sidebar" />
      <main class="shell__content">
        <cyr-drawer
          size="min(20rem, 88vw)"
          contentClass="!p-0 flex min-h-0 flex-col"
          [header]="'nav.menu' | transloco"
          [(visible)]="menuOpen"
        >
          <app-docs-sidebar class="drawer-sidebar" (click)="pick($event)" />
        </cyr-drawer>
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

    .menu-toggle {
      display: inline-flex;
    }

    /* The sidebar of wide screens, filling the drawer instead of standing beside the page. */
    .drawer-sidebar {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
    }

    .drawer-sidebar ::ng-deep .sidebar {
      position: static;
      flex: 1;
      min-height: 0;
      height: auto;
      border-right: 0;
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

      .menu-toggle {
        display: none;
      }
    }
  `,
})
export class DocsShellPage {
  /** The drawer with the sidebar, on narrow screens. */
  protected readonly menuOpen = signal(false);

  /** A page chosen in the list closes the drawer; a section button only changes the list. */
  protected pick(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('.sidebar__list a')) {
      this.menuOpen.set(false);
    }
  }
}
