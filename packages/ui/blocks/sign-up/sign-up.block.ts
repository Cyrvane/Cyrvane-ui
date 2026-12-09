import { Component, signal } from '@angular/core';
import { FormField, email, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { LucideMailCheck, LucideUserPlus } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrTextDirective,
} from '@ui';

interface SignUp {
  name: string;
  email: string;
  password: string;
  terms: boolean;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-sign-up-block',
  imports: [
    FormField,
    LucideMailCheck,
    LucideUserPlus,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @if (created(); as address) {
        <div class="text-center" role="status">
          <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideMailCheck size="22" /></span>
          <h2 class="mt-4 text-xl font-semibold">Confirm your email</h2>
          <p class="mt-2 text-sm text-muted-foreground">
            We sent a link to <span class="font-medium text-foreground">{{ address }}</span>. Open it to activate your account.
          </p>
          <cyr-button class="mt-6" variant="outline" fluid (onClick)="restart()">Use another email</cyr-button>
        </div>
      } @else {
        <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideUserPlus size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Create your account</h2>
        <p class="mt-1 text-sm text-muted-foreground">Free for 14 days. No card needed.</p>

        <form class="mt-6 grid gap-4" novalidate (submit)="send($event)">
          <cyr-input-text label="Full name" autocomplete="name" fluid [formField]="account.name" />
          <cyr-input-text label="Work email" type="email" autocomplete="email" fluid [formField]="account.email" />
          <cyr-input-password label="Password" autocomplete="new-password" requirements fluid [formField]="account.password" />
          <cyr-checkbox [formField]="account.terms" label="I agree to the terms of service and the privacy policy" />
          <cyr-button type="submit" fluid [loading]="account().submitting()">Create account</cyr-button>
        </form>

        <p cyrText class="mt-6 text-center text-sm text-muted-foreground">
          Already have an account? <a href="/sign-in">Sign in</a>
        </p>
      }
    </div>
  `,
})
export class SignUpBlock {
  private readonly model = signal<SignUp>({ name: '', email: '', password: '', terms: false });
  readonly account = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.email, { message: 'Enter your work email.' });
    email(path.email, { message: 'Enter a valid email.' });
    required(path.password, { message: 'Choose a password.' });
    minLength(path.password, 8, { message: 'Use at least 8 characters.' });
    validate(path.password, ({ value }) =>
      /\p{Ll}/u.test(value()) && /\p{Lu}/u.test(value()) && /\d/.test(value())
        ? undefined
        : { kind: 'weak', message: 'Meet every requirement of the list.' },
    );
    validate(path.terms, ({ value }) =>
      value() ? undefined : { kind: 'terms', message: 'Accept the terms to continue.' },
    );
  });
  readonly created = signal<string | null>(null);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.account, async () => {
      await wait(800);
      this.created.set(this.model().email);
      return undefined;
    });
  }

  restart(): void {
    this.created.set(null);
    this.account.email().value.set('');
  }
}
