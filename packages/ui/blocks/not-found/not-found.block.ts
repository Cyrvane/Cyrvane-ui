import { Component, computed, signal } from '@angular/core';
import { LucideArrowLeft, LucideCompass, LucideHouse } from '@lucide/angular';
import { CyrButtonComponent, CyrInputTextComponent, CyrTextDirective } from '@ui';

interface Page {
  title: string;
  path: string;
  hint: string;
}

const PAGES: Page[] = [
  { title: 'Dashboard', path: '/dashboard', hint: 'Your numbers at a glance' },
  { title: 'Projects', path: '/projects', hint: 'Every project of the workspace' },
  { title: 'Project settings', path: '/projects/settings', hint: 'Members, permissions and archive' },
  { title: 'Reports', path: '/reports', hint: 'Exports and scheduled reports' },
  { title: 'Billing', path: '/settings/billing', hint: 'Plan, invoices and payment cards' },
  { title: 'Help center', path: '/help', hint: 'Guides and answers' },
];

const MISSING = '/projets/q4-launch';

/**
 * A page that does not exist, with the address that failed and a guess at what was meant, a search
 * across the pages of the app, the most visited places, going back or home, and a way to report the
 * broken link that brought the person here.
 */
@Component({
  selector: 'app-not-found-block',
  imports: [LucideArrowLeft, LucideCompass, LucideHouse, CyrButtonComponent, CyrInputTextComponent, CyrTextDirective],
  host: { class: 'flex min-h-[36rem] flex-col bg-background p-4 text-foreground sm:p-6' },
  template: `
    <header class="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 border-b border-border pb-4">
      <a class="flex items-center gap-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
        <span class="grid size-7 place-items-center rounded-md bg-primary text-sm text-primary-foreground" aria-hidden="true">A</span>Acme
      </a>
      <a class="text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">Help center</a>
    </header>
    <main class="grid flex-1 place-items-center">
    <div class="mx-auto grid w-full max-w-xl gap-8 py-12">
      <div>
        <span class="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground" aria-hidden="true"><svg lucideCompass size="22" /></span>
        <p class="mt-4 font-mono text-sm font-semibold text-primary">Error 404</p>
        <h2 class="mt-2 text-3xl font-semibold tracking-tight">This page does not exist</h2>
        <p class="mt-3 text-muted-foreground">
          Nothing lives at <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">{{ missing }}</code>.
          It may have moved, or the address has a typo.
        </p>
        <p class="mt-3 rounded-md border border-border px-4 py-3 text-sm" cyrText>
          Did you mean <a href="#" (click)="$event.preventDefault()">/projects/q4-launch</a>?
        </p>
      </div>

      <form class="grid gap-3" role="search" novalidate (submit)="$event.preventDefault()">
        <cyr-input-text icon="search" label="Search the app" placeholder="A page, a project or a setting" [(value)]="query" />
        <ul class="grid min-h-48 content-start gap-1" aria-live="polite" aria-label="Results">
          @for (page of results(); track page.path) {
            <li>
              <a class="flex items-center justify-between gap-4 rounded-md px-3 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
                <span><span class="font-medium">{{ page.title }}</span><span class="block text-muted-foreground">{{ page.hint }}</span></span>
                <span class="shrink-0 font-mono text-xs text-muted-foreground">{{ page.path }}</span>
              </a>
            </li>
          } @empty {
            <li class="px-3 py-2 text-sm text-muted-foreground">No page matches “{{ query() }}”. Try the help center.</li>
          }
        </ul>
      </form>

      <div class="flex flex-wrap gap-2">
        <cyr-button variant="outline"><svg lucideArrowLeft size="16" aria-hidden="true" />Go back</cyr-button>
        <cyr-button><svg lucideHouse size="16" aria-hidden="true" />Home</cyr-button>
      </div>

      <p class="border-t border-border pt-6 text-sm text-muted-foreground" aria-live="polite">
        @if (reported()) {
          Thanks. We will fix the link that brought you here.
        } @else {
          Followed a link from our app or emails?
          <cyr-button variant="link" buttonClass="!h-auto !px-0 !py-0" (pressed)="reported.set(true)">Report a broken link</cyr-button>
        }
      </p>
    </div>
    </main>
  `,
})
export class NotFoundBlock {
  protected readonly missing = MISSING;
  protected readonly query = signal('');
  protected readonly reported = signal(false);

  protected readonly results = computed(() => {
    const query = this.query().trim().toLowerCase();
    return query ? PAGES.filter((page) => `${page.title} ${page.hint} ${page.path}`.toLowerCase().includes(query)) : PAGES.slice(0, 4);
  });

}
