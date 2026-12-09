import { Component, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideLogIn } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrMessageComponent,
  CyrTextDirective,
} from '@ui';

interface SignIn {
  email: string;
  password: string;
  remember: boolean;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-sign-in-block',
  imports: [
    FormField,
    LucideLogIn,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrMessageComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <div class="text-center">
        <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideLogIn size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Sign in to Northwind</h2>
        <p class="mt-1 text-sm text-muted-foreground">Welcome back. Enter your details to continue.</p>
      </div>

      @if (signedIn(); as address) {
        <cyr-message class="mt-6" severity="success" [text]="'Signed in as ' + address + '.'" />
      }

      <form class="mt-6 grid gap-4" novalidate (submit)="send($event)">
        <cyr-input-text label="Email" type="email" autocomplete="email" fluid [formField]="account.email" />
        <cyr-input-password label="Password" autocomplete="current-password" fluid [formField]="account.password" />
        <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
          <cyr-checkbox label="Remember me" [formField]="account.remember" />
          <a cyrLink href="/forgot-password">Forgot password?</a>
        </div>
        <cyr-button type="submit" fluid [loading]="account().submitting()">Sign in</cyr-button>
      </form>

      <p cyrText class="mt-6 text-center text-sm text-muted-foreground">
        New to Northwind? <a href="/sign-up">Create an account</a>
      </p>
    </div>
  `,
})
export class SignInBlock {
  private readonly model = signal<SignIn>({ email: '', password: '', remember: true });
  readonly account = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.password, { message: 'Enter your password.' });
  });
  readonly signedIn = signal<string | null>(null);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.account, async () => {
      await wait(700);
      this.signedIn.set(this.model().email);
      return undefined;
    });
  }
}
