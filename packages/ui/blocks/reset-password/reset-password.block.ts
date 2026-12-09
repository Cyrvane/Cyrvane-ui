import { Component, signal } from '@angular/core';
import { FormField, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { LucideCircleCheck, LucideLockKeyhole } from '@lucide/angular';
import { CyrButtonComponent, CyrCheckboxComponent, CyrInputPasswordComponent, CyrLinkDirective } from '@ui';

interface Reset {
  password: string;
  confirm: string;
  signOutEverywhere: boolean;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-reset-password-block',
  imports: [
    FormField,
    LucideCircleCheck,
    LucideLockKeyhole,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrInputPasswordComponent,
    CyrLinkDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @if (done()) {
        <div class="text-center" role="status">
          <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideCircleCheck size="22" /></span>
          <h2 class="mt-4 text-xl font-semibold">Password changed</h2>
          <p class="mt-2 text-sm text-muted-foreground">
            Use your new password from now on.
            @if (model().signOutEverywhere) {
              Your other devices were signed out.
            }
          </p>
          <p class="mt-6 text-sm"><a cyrLink variant="primary" href="/sign-in">Continue to sign in</a></p>
        </div>
      } @else {
        <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideLockKeyhole size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">Choose a new password</h2>
        <p class="mt-1 text-sm text-muted-foreground">For the account of ana.ortiz&#64;northwind.dev.</p>

        <form class="mt-6 grid gap-4" novalidate (submit)="send($event)">
          <cyr-input-password label="New password" autocomplete="new-password" feedback requirements fluid [formField]="reset.password" />
          <cyr-input-password label="Repeat the password" autocomplete="new-password" fluid [formField]="reset.confirm" />
          <cyr-checkbox label="Sign out of every other device" [formField]="reset.signOutEverywhere" />
          <cyr-button type="submit" fluid [loading]="reset().submitting()">Change password</cyr-button>
        </form>
      }
    </div>
  `,
})
export class ResetPasswordBlock {
  protected readonly model = signal<Reset>({ password: '', confirm: '', signOutEverywhere: true });
  readonly reset = form(this.model, (path) => {
    required(path.password, { message: 'Choose a password.' });
    minLength(path.password, 8, { message: 'Use at least 8 characters.' });
    validate(path.password, ({ value }) =>
      /\p{Ll}/u.test(value()) && /\p{Lu}/u.test(value()) && /\d/.test(value())
        ? undefined
        : { kind: 'weak', message: 'Meet every requirement of the list.' },
    );
    required(path.confirm, { message: 'Repeat the password.' });
    validate(path.confirm, ({ value, valueOf }) =>
      value() === valueOf(path.password) ? undefined : { kind: 'mismatch', message: 'The passwords do not match.' },
    );
  });
  readonly done = signal(false);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.reset, async () => {
      await wait(800);
      this.done.set(true);
      return undefined;
    });
  }
}
