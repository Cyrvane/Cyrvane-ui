import { Component, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideBuilding2, LucideFingerprint, LucideQuote, LucideSparkles } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrDividerComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrMessageComponent,
  CyrTextDirective,
} from '@ui';

interface SignIn {
  email: string;
  password: string;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-sign-in-split-block',
  imports: [
    FormField,
    LucideBuilding2,
    LucideFingerprint,
    LucideQuote,
    LucideSparkles,
    CyrButtonComponent,
    CyrDividerComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrMessageComponent,
    CyrTextDirective,
  ],
  host: { class: 'block overflow-hidden rounded-xl border border-border bg-card text-card-foreground' },
  template: `
    <div class="grid flex-1 lg:grid-cols-2">
      <aside
        class="flex flex-col justify-between gap-10 bg-primary p-8 text-primary-foreground sm:p-10"
        aria-label="About Northwind"
      >
        <p class="flex items-center gap-2 text-lg font-semibold"><svg lucideSparkles size="22" /> Northwind</p>
        <figure class="max-w-md">
          <svg lucideQuote size="28" class="opacity-80" />
          <blockquote class="mt-4 text-xl leading-relaxed font-medium">
            We moved our whole support team in a week. Everyone signs in with a passkey now, and nobody asks for a
            password reset anymore.
          </blockquote>
          <figcaption class="mt-6 text-sm">
            <span class="font-semibold">Renata Ibáñez</span>, head of operations at Tidewater
          </figcaption>
        </figure>
      </aside>

      <div class="flex items-center justify-center px-6 py-12 sm:px-10">
        <div class="w-full max-w-sm">
          <h2 class="text-2xl font-semibold">Welcome back</h2>
          <p class="mt-1 text-sm text-muted-foreground">Choose how you want to sign in.</p>

          @if (notice(); as text) {
            <cyr-message class="mt-6" severity="info" [text]="text" />
          }

          <div class="mt-6 grid gap-3">
            <cyr-button variant="outline" fluid (onClick)="other('passkey')">
              <svg lucideFingerprint size="18" /> Continue with a passkey
            </cyr-button>
            <cyr-button variant="outline" fluid (onClick)="other('single sign-on')">
              <svg lucideBuilding2 size="18" /> Continue with single sign-on
            </cyr-button>
          </div>

          <cyr-divider class="my-6" align="center"><span class="text-xs text-muted-foreground">or with your email</span></cyr-divider>

          <form class="grid gap-4" novalidate (submit)="send($event)">
            <cyr-input-text label="Work email" type="email" autocomplete="email" fluid [formField]="account.email" />
            <cyr-input-password label="Password" autocomplete="current-password" fluid [formField]="account.password" />
            <a cyrLink class="justify-self-end text-sm" href="/forgot-password">Forgot password?</a>
            <cyr-button type="submit" fluid [loading]="account().submitting()">Sign in</cyr-button>
          </form>

          <p cyrText class="mt-6 text-sm text-muted-foreground">
            New to Northwind? <a href="/sign-up">Start a free trial</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class SignInSplitBlock {
  private readonly model = signal<SignIn>({ email: '', password: '' });
  readonly account = form(this.model, (path) => {
    required(path.email, { message: 'Enter your work email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.password, { message: 'Enter your password.' });
  });
  readonly notice = signal<string | null>(null);

  other(method: string): void {
    this.notice.set(`Sign-in with ${method} would open here.`);
  }

  send(event: Event): void {
    event.preventDefault();
    void submit(this.account, async () => {
      await wait(700);
      this.notice.set(`Signed in as ${this.model().email}.`);
      return undefined;
    });
  }
}
