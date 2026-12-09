import { Component, signal } from '@angular/core';
import { FormField, email, form, minLength, required, submit } from '@angular/forms/signals';
import { LucideMailOpen, LucideWandSparkles } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCountdownComponent,
  CyrInputOtpComponent,
  CyrInputTextComponent,
  CyrMessageComponent,
  CyrTextDirective,
} from '@ui';

/** Seconds to wait before another link can be sent. */
const RESEND_AFTER = 30;

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-magic-link-block',
  imports: [
    FormField,
    LucideMailOpen,
    LucideWandSparkles,
    CyrButtonComponent,
    CyrCountdownComponent,
    CyrInputOtpComponent,
    CyrInputTextComponent,
    CyrMessageComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @if (sentTo(); as address) {
        <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideMailOpen size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Check your inbox</h2>
        <p class="mt-1 text-sm text-muted-foreground" role="status">
          We sent a sign-in link to <span class="font-medium text-foreground">{{ address }}</span>. Open it on this device, or type
          the code from the same email.
        </p>

        @if (signedIn()) {
          <cyr-message class="mt-6" severity="success" text="You are signed in." />
        } @else {
          <form class="mt-6 grid gap-4" novalidate (submit)="verify($event)">
            <cyr-input-otp label="Code from the email" [length]="6" [separatorInterval]="3" [formField]="code.value" />
            <cyr-button type="submit" fluid [loading]="code().submitting()">Sign in with the code</cyr-button>
          </form>
        }

        <div class="mt-6 grid gap-2 border-t border-border pt-4 text-center text-sm text-muted-foreground">
          @if (resendAt(); as at) {
            <p>You can ask for a new link in <cyr-countdown variant="inline" [to]="at" (finished)="resendAt.set(null)" />.</p>
          } @else {
            <cyr-button variant="outline" fluid [loading]="resending()" (onClick)="resend()">Send a new link</cyr-button>
          }
          <cyr-button variant="ghost" fluid (onClick)="restart()">Use another email</cyr-button>
        </div>
      } @else {
        <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideWandSparkles size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Sign in without a password</h2>
        <p class="mt-1 text-sm text-muted-foreground">We will email you a link that signs you in. It works once, for 15 minutes.</p>

        <form class="mt-6 grid gap-4" novalidate (submit)="send($event)">
          <cyr-input-text label="Email" type="email" autocomplete="email" fluid [formField]="request.email" />
          <cyr-button type="submit" fluid [loading]="request().submitting()">Email me a link</cyr-button>
        </form>

        <p cyrText class="mt-6 text-center text-sm text-muted-foreground">
          Prefer a password? <a href="/sign-in">Sign in with a password</a>
        </p>
      }
    </div>
  `,
})
export class MagicLinkBlock {
  private readonly requestModel = signal({ email: '' });
  readonly request = form(this.requestModel, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  private readonly codeModel = signal({ value: '' });
  readonly code = form(this.codeModel, (path) => {
    required(path.value, { message: 'Enter the code.' });
    minLength(path.value, 6, { message: 'The code has 6 characters.' });
  });
  readonly sentTo = signal<string | null>(null);
  readonly resendAt = signal<Date | null>(null);
  readonly resending = signal(false);
  readonly signedIn = signal(false);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.request, async () => {
      await wait(700);
      this.sentTo.set(this.requestModel().email);
      this.later();
      return undefined;
    });
  }

  verify(event: Event): void {
    event.preventDefault();
    void submit(this.code, async () => {
      await wait(700);
      this.signedIn.set(true);
      return undefined;
    });
  }

  async resend(): Promise<void> {
    this.resending.set(true);
    await wait(700);
    this.resending.set(false);
    this.later();
  }

  restart(): void {
    this.sentTo.set(null);
    this.signedIn.set(false);
    this.resendAt.set(null);
    this.code.value().value.set('');
  }

  private later(): void {
    this.resendAt.set(new Date(Date.now() + RESEND_AFTER * 1000));
  }
}
