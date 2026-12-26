import { Component, computed, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { LucideCircleCheck, LucideMail, LucidePencil } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCountdownComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrMessageComponent,
} from '@ui';

/** Seconds to wait before another email can be sent. */
const RESEND_AFTER = 30;

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-verify-email-block',
  imports: [
    FormField,
    LucideCircleCheck,
    LucideMail,
    LucidePencil,
    CyrButtonComponent,
    CyrCountdownComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrMessageComponent,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-center text-card-foreground shadow-sm sm:p-8">
      @if (verified()) {
        <span class="mx-auto grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><svg lucideCircleCheck size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Email verified</h2>
        <p class="mt-2 text-sm text-muted-foreground" role="status">
          <span class="font-medium text-foreground">{{ address() }}</span> is confirmed. Your account is ready.
        </p>
        <a cyrLink variant="primary" class="mt-6 inline-block text-sm" href="/dashboard">Go to your dashboard</a>
      } @else {
        <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideMail size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Verify your email</h2>
        <p class="mt-2 text-sm text-muted-foreground">
          Open the link we sent to confirm the address. Until then, some features stay locked.
        </p>

        @if (editing()) {
          <form class="mt-6 grid gap-3 text-start" novalidate (submit)="change($event)">
            <cyr-input-text label="New email" type="email" autocomplete="email" fluid [formField]="changeForm.email" />
            <div class="grid grid-cols-2 gap-2">
              <cyr-button variant="ghost" fluid [disabled]="busy()" (onClick)="editing.set(false)">Cancel</cyr-button>
              <cyr-button type="submit" fluid [disabled]="busy()" [loading]="changeForm().submitting()">Save and send</cyr-button>
            </div>
          </form>
        } @else {
          <div class="mt-6 flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-start">
            <span class="min-w-0 truncate text-sm font-medium">{{ address() }}</span>
            <cyr-button variant="ghost" size="sm" [disabled]="busy()" (onClick)="edit()">
              <svg lucidePencil size="14" /> Change
            </cyr-button>
          </div>
        }

        <div role="status">
          @if (pending()) {
            <cyr-message class="mt-4 text-start" severity="warn" text="Not verified yet. Open the link in the email, then check again." />
          }
        </div>

        <div class="mt-6 grid gap-2">
          <cyr-button fluid [disabled]="busy()" [loading]="checking()" (onClick)="check()">I have verified it</cyr-button>
          @if (resendAt(); as at) {
            <p class="text-sm text-muted-foreground">
              Send it again in <cyr-countdown variant="inline" [to]="at" (finished)="resendAt.set(null)" />.
            </p>
          } @else {
            <cyr-button variant="outline" fluid [disabled]="busy()" [loading]="resending()" (onClick)="resend()">Send the email again</cyr-button>
          }
        </div>
      }
    </div>
  `,
})
export class VerifyEmailBlock {
  readonly address = signal('lucia@northwind.dev');
  private readonly changeModel = signal({ email: '' });
  readonly changeForm = form(this.changeModel, (path) => {
    required(path.email, { message: 'Enter the new email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });
  readonly editing = signal(false);
  readonly checking = signal(false);
  readonly resending = signal(false);
  /** One request at a time: an answer about an address never lands on another one. */
  readonly busy = computed(() => this.checking() || this.resending() || this.changeForm().submitting());
  readonly pending = signal(false);
  readonly verified = signal(false);
  readonly resendAt = signal<Date | null>(this.later());
  /** The demo confirms the address on the second check, as if the link had been opened in between. */
  private checks = 0;

  edit(): void {
    this.changeForm.email().value.set('');
    this.editing.set(true);
  }

  change(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    void submit(this.changeForm, async () => {
      const address = this.changeModel().email;
      await wait(700);
      this.address.set(address);
      this.editing.set(false);
      this.pending.set(false);
      this.checks = 0;
      this.resendAt.set(this.later());
      return undefined;
    });
  }

  async check(): Promise<void> {
    if (this.busy()) return;
    this.checking.set(true);
    await wait(700);
    this.checking.set(false);
    this.checks++;
    if (this.checks > 1) {
      this.verified.set(true);
    } else {
      this.pending.set(true);
    }
  }

  async resend(): Promise<void> {
    if (this.busy()) return;
    this.resending.set(true);
    await wait(700);
    this.resending.set(false);
    this.resendAt.set(this.later());
  }

  private later(): Date {
    return new Date(Date.now() + RESEND_AFTER * 1000);
  }
}
