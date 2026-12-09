import { Component, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideArrowLeft, LucideKeyRound, LucideMailCheck } from '@lucide/angular';
import { CyrButtonComponent, CyrCountdownComponent, CyrInputTextComponent, CyrLinkDirective } from '@ui';


/** Seconds to wait before another email can be sent. */
const RESEND_AFTER = 30;

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-forgot-password-block',
  imports: [
    FormField,
    LucideArrowLeft,
    LucideKeyRound,
    LucideMailCheck,
    CyrButtonComponent,
    CyrCountdownComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @if (sentTo(); as address) {
        <div class="text-center" role="status">
          <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideMailCheck size="22" /></span>
          <h2 class="mt-4 text-xl font-semibold">Check your email</h2>
          <p class="mt-2 text-sm text-muted-foreground">
            If <span class="font-medium text-foreground">{{ address }}</span> has an account, a link to choose a new password is on its
            way. It works for one hour.
          </p>
        </div>
        <div class="mt-6 grid gap-3">
          <cyr-button fluid [disabled]="resendAt() !== null" [loading]="resending()" (onClick)="resend()">Send it again</cyr-button>
          @if (resendAt(); as at) {
            <p class="text-center text-sm text-muted-foreground">
              You can ask again in <cyr-countdown variant="inline" [to]="at" (finished)="resendAt.set(null)" />.
            </p>
          }
          <cyr-button variant="ghost" fluid (onClick)="sentTo.set(null)">Use another email</cyr-button>
        </div>
      } @else {
        <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideKeyRound size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Forgot your password?</h2>
        <p class="mt-1 text-sm text-muted-foreground">Enter the email of your account and we will send you a link to reset it.</p>

        <form class="mt-6 grid gap-4" novalidate (submit)="send($event)">
          <cyr-input-text label="Email" type="email" autocomplete="email" fluid [formField]="request.email" />
          <cyr-button type="submit" fluid [loading]="request().submitting()">Send reset link</cyr-button>
        </form>
      }

      <p class="mt-6 text-center text-sm">
        <a cyrLink class="inline-flex items-center gap-1.5" href="/sign-in"><svg lucideArrowLeft size="16" /> Back to sign in</a>
      </p>
    </div>
  `,
})
export class ForgotPasswordBlock {
  private readonly model = signal({ email: '' });
  readonly request = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  readonly sentTo = signal<string | null>(null);
  readonly resendAt = signal<Date | null>(null);
  readonly resending = signal(false);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.request, async () => {
      await wait(700);
      this.sentTo.set(this.model().email);
      this.wait();
      return undefined;
    });
  }

  async resend(): Promise<void> {
    this.resending.set(true);
    await wait(700);
    this.resending.set(false);
    this.wait();
  }

  private wait(): void {
    this.resendAt.set(new Date(Date.now() + RESEND_AFTER * 1000));
  }
}
