import { Component, signal } from '@angular/core';
import { FormField, email, form, submit, validate } from '@angular/forms/signals';
import { LucideCircleCheck, LucideMail, LucideRss } from '@lucide/angular';
import { CyrButtonComponent, CyrInputTextComponent, CyrSelectComponent } from '@ui';

const COLUMNS = [
  { title: 'Product', links: ['Features', 'Automations', 'Integrations', 'Pricing', 'What is new', 'Mobile apps'] },
  { title: 'Solutions', links: ['Operations', 'Product teams', 'Agencies', 'Nonprofits', 'Enterprise'] },
  { title: 'Resources', links: ['Help center', 'Templates', 'Guides', 'API reference', 'Community'] },
  { title: 'Company', links: ['About', 'Customers', 'Careers', 'Press', 'Contact'] },
];

const LEGAL = ['Terms', 'Privacy', 'Cookie settings', 'Security', 'Accessibility'];

/**
 * The bottom of a product site: the brand with one line of what it does, a newsletter that validates
 * and confirms in place, the site map in columns, the language and region, the live state of the
 * service, and the legal links with the year.
 */
@Component({
  selector: 'app-footer-block',
  imports: [FormField, LucideCircleCheck, LucideMail, LucideRss, CyrButtonComponent, CyrInputTextComponent, CyrSelectComponent],
  host: { class: 'block bg-background px-4 pt-16 text-foreground sm:px-6' },
  template: `
    <footer class="mx-auto grid w-full max-w-6xl gap-12" aria-label="Site">
      <div class="grid gap-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div class="grid content-start gap-6">
          <a class="flex w-fit items-center gap-2 text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
            <span class="grid size-8 place-items-center rounded-md bg-primary text-sm text-primary-foreground" aria-hidden="true">A</span>Acme
          </a>
          <p class="text-sm text-muted-foreground">Projects, tasks and the updates around them, in one place that moves work forward on its own.</p>

          <div class="min-h-24" aria-live="polite">
            @if (subscribed()) {
              <p class="flex items-start gap-2 text-sm"><svg lucideCircleCheck size="16" class="mt-0.5 shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Almost done. Confirm from the email we sent to {{ model().email }}.</p>
            } @else {
              <form class="grid gap-2" novalidate (submit)="subscribe($event)">
                <div class="flex items-end gap-2">
                  <cyr-input-text class="min-w-0 flex-1" label="Product news, once a month" type="email" autocomplete="email" placeholder="you@company.com" [showInvalidText]="false" [formField]="newsletter.email" />
                  <cyr-button type="submit" variant="outline">Subscribe</cyr-button>
                </div>
                @if (error()) {
                  <p class="text-sm text-destructive" role="alert">{{ error() }}</p>
                } @else {
                  <p class="text-xs text-muted-foreground">No spam. Unsubscribe with one click.</p>
                }
              </form>
            }
          </div>
        </div>

        <nav class="grid grid-cols-2 gap-8 sm:grid-cols-4" aria-label="Footer">
          @for (column of columns; track column.title) {
            <div>
              <h2 class="text-sm font-semibold">{{ column.title }}</h2>
              <ul class="mt-3 grid gap-2 text-sm">
                @for (link of column.links; track link) {
                  <li><a class="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">{{ link }}</a></li>
                }
              </ul>
            </div>
          }
        </nav>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 border-t border-border py-6 text-sm">
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground">
          <span>© {{ year }} Acme Inc.</span>
          @for (link of legal; track link) {
            <a class="hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">{{ link }}</a>
          }
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <a class="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" (click)="$event.preventDefault()">
            <span class="size-2 rounded-full bg-green-500" aria-hidden="true"></span>All systems normal
          </a>
          <a class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" aria-label="Blog feed" (click)="$event.preventDefault()"><svg lucideRss size="16" /></a>
          <a class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#" aria-label="Email us" (click)="$event.preventDefault()"><svg lucideMail size="16" /></a>
          <cyr-select class="w-44" size="sm" ariaLabel="Language and region" [options]="languages" [(value)]="language" />
        </div>
      </div>
    </footer>
  `,
})
export class FooterBlock {
  protected readonly columns = COLUMNS;
  protected readonly legal = LEGAL;
  protected readonly year = new Date().getFullYear();
  protected readonly languages = ['English (US)', 'English (UK)', 'Español', 'Português', 'Français', 'Deutsch'];
  protected readonly language = signal('English (US)');

  protected readonly model = signal({ email: '' });
  protected readonly newsletter = form(this.model, (path) => {
    validate(path.email, ({ value }) => (value().trim() ? undefined : { kind: 'empty', message: 'Enter your email.' }));
    email(path.email, { message: 'Enter a valid email.' });
  });
  protected readonly tried = signal(false);
  protected readonly subscribed = signal(false);

  protected error(): string {
    return this.tried() ? (this.newsletter.email().errors()[0]?.message ?? '') : '';
  }

  protected subscribe(event: Event): void {
    event.preventDefault();
    this.tried.set(true);
    void submit(this.newsletter, async () => {
      this.subscribed.set(true);
      return undefined;
    });
  }
}
