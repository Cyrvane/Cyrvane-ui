import { Component, signal } from '@angular/core';
import { FormField, form, minLength, pattern, required, submit } from '@angular/forms/signals';
import { LucideShieldCheck, LucideSmartphone } from '@lucide/angular';
import { CyrButtonComponent, CyrCountdownComponent, CyrInputOtpComponent, CyrInputTextComponent, CyrMessageComponent } from '@ui';

/** Seconds to wait before another code can be sent. */
const RESEND_AFTER = 30;

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-two-factor-block',
  imports: [
    FormField,
    LucideShieldCheck,
    LucideSmartphone,
    CyrButtonComponent,
    CyrCountdownComponent,
    CyrInputOtpComponent,
    CyrInputTextComponent,
    CyrMessageComponent,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
        @if (backup()) {
          <svg lucideShieldCheck size="22" />
        } @else {
          <svg lucideSmartphone size="22" />
        }
      </span>
      <h2 class="mt-4 text-xl font-semibold">Two-step verification</h2>

      @if (verified()) {
        <cyr-message class="mt-6" severity="success" text="Verified. You are signed in." />
      }

      @if (backup()) {
        <p class="mt-1 text-sm text-muted-foreground">Enter one of the backup codes you saved when you turned on two-step verification.</p>
        <form class="mt-6 grid gap-4" novalidate (submit)="verify($event, backupForm)">
          <cyr-input-text label="Backup code" autocomplete="one-time-code" placeholder="xxxx-xxxx" fluid [formField]="backupForm.code" />
          <cyr-button type="submit" fluid [loading]="backupForm().submitting()">Verify</cyr-button>
        </form>
      } @else {
        <p class="mt-1 text-sm text-muted-foreground">We sent a 6-digit code to the phone that ends in 42.</p>
        <form class="mt-6 grid gap-4" novalidate (submit)="verify($event, codeForm)">
          <cyr-input-otp label="Verification code" [length]="6" integerOnly [separatorInterval]="3" [formField]="codeForm.code" />
          <cyr-button type="submit" fluid [loading]="codeForm().submitting()">Verify</cyr-button>
        </form>
        <p class="mt-4 text-center text-sm text-muted-foreground">
          @if (resendAt(); as at) {
            Send a new code in <cyr-countdown variant="inline" [to]="at" (finished)="resendAt.set(null)" />.
          } @else {
            Did not get it?
            <cyr-button variant="link" buttonClass="h-auto p-0 text-sm" (onClick)="resend()">Send a new code</cyr-button>
          }
        </p>
      }

      <div class="mt-6 border-t border-border pt-4 text-center">
        <cyr-button variant="ghost" size="sm" (onClick)="toggle()">
          {{ backup() ? 'Use a code from your phone' : 'Use a backup code instead' }}
        </cyr-button>
      </div>
    </div>
  `,
})
export class TwoFactorBlock {
  private readonly codeModel = signal({ code: '' });
  readonly codeForm = form(this.codeModel, (path) => {
    required(path.code, { message: 'Enter the code.' });
    minLength(path.code, 6, { message: 'Enter the 6 digits.' });
  });
  private readonly backupModel = signal({ code: '' });
  readonly backupForm = form(this.backupModel, (path) => {
    required(path.code, { message: 'Enter a backup code.' });
    pattern(path.code, /^[a-z0-9]{4}-?[a-z0-9]{4}$/i, { message: 'A backup code has 8 letters or digits.' });
  });
  readonly backup = signal(false);
  readonly verified = signal(false);
  readonly resendAt = signal<Date | null>(this.later());

  verify(event: Event, target: typeof this.codeForm): void {
    event.preventDefault();
    void submit(target, async () => {
      await wait(700);
      this.verified.set(true);
      return undefined;
    });
  }

  resend(): void {
    this.resendAt.set(this.later());
  }

  toggle(): void {
    this.backup.update((value) => !value);
    this.verified.set(false);
  }

  private later(): Date {
    return new Date(Date.now() + RESEND_AFTER * 1000);
  }
}
