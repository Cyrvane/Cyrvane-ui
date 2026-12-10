import { Component, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideArrowLeft, LucideArrowRight, LucideBuilding2, LucideShieldCheck } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrInputTextComponent,
  CyrMessageComponent,
  CyrTextDirective,
} from '@ui';

interface Organization {
  initials: string;
  name: string;
  /** The sign-in page of its identity provider, where single sign-on continues. */
  host: string;
}

/** Domains with single sign-on set up, as the server would know them. */
const ORGANIZATIONS: Readonly<Record<string, Organization>> = {
  'tidewater.io': { initials: 'TW', name: 'Tidewater', host: 'id.tidewater.io' },
  'northwind.dev': { initials: 'NW', name: 'Northwind', host: 'login.northwind.dev' },
};

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-sso-sign-in-block',
  imports: [
    FormField,
    LucideArrowLeft,
    LucideArrowRight,
    LucideBuilding2,
    LucideShieldCheck,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrMessageComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <div class="text-center">
        <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideBuilding2 size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Sign in with single sign-on</h2>
        <p class="mt-1 text-sm text-muted-foreground">Use the work email your company set up with Northwind.</p>
      </div>

      @if (found(); as organization) {
        <div class="mt-6 rounded-lg border border-border p-4" role="status">
          <div class="flex items-center gap-3">
            <cyr-avatar [initials]="organization.initials" shape="square" size="lg" />
            <div class="min-w-0">
              <p class="font-medium">{{ organization.name }}</p>
              <p class="truncate text-sm text-muted-foreground">{{ model().email }}</p>
            </div>
          </div>
          <p class="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
            <svg lucideShieldCheck size="16" class="mt-0.5 shrink-0 text-primary" />
            <span>You sign in on {{ organization.host }} and come back here when you are done.</span>
          </p>
        </div>

        @if (redirecting()) {
          <cyr-message class="mt-4" severity="info" [text]="'The sign-in page of ' + organization.name + ' would open here.'" />
        }

        <div class="mt-4 grid gap-2">
          <cyr-button fluid [loading]="continuing()" (onClick)="continueTo()">
            Continue to {{ organization.name }} <svg lucideArrowRight size="16" />
          </cyr-button>
          <cyr-button variant="ghost" fluid (onClick)="useAnother()"><svg lucideArrowLeft size="16" /> Use another email</cyr-button>
        </div>
      } @else {
        @if (missing(); as domain) {
          <cyr-message class="mt-6" severity="warn" [text]="'Single sign-on is not set up for ' + domain + '.'" />
        }

        <form class="mt-6 grid gap-4" novalidate (submit)="find($event)">
          <cyr-input-text
            label="Work email"
            type="email"
            autocomplete="email"
            fluid
            [formField]="lookup.email"
          />
          <cyr-button type="submit" fluid [loading]="lookup().submitting()">Continue</cyr-button>
        </form>

        <p class="mt-4 text-center text-xs text-muted-foreground">Try ana&#64;tidewater.io, or any other domain to see the warning.</p>
      }

      <p cyrText class="mt-6 text-center text-sm text-muted-foreground">
        Your company does not use single sign-on? <a href="/sign-in">Sign in with a password</a>
      </p>
    </div>
  `,
})
export class SsoSignInBlock {
  readonly model = signal({ email: '' });
  readonly lookup = form(this.model, (path) => {
    required(path.email, { message: 'Enter your work email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  readonly found = signal<Organization | null>(null);
  readonly missing = signal<string | null>(null);
  readonly continuing = signal(false);
  readonly redirecting = signal(false);

  find(event: Event): void {
    event.preventDefault();
    void submit(this.lookup, async () => {
      await wait(700);
      const domain = this.model().email.split('@')[1]?.toLowerCase() ?? '';
      const organization = ORGANIZATIONS[domain];
      this.found.set(organization ?? null);
      this.missing.set(organization ? null : domain);
      return undefined;
    });
  }

  async continueTo(): Promise<void> {
    this.continuing.set(true);
    await wait(800);
    this.continuing.set(false);
    this.redirecting.set(true);
  }

  useAnother(): void {
    this.found.set(null);
    this.redirecting.set(false);
  }
}
