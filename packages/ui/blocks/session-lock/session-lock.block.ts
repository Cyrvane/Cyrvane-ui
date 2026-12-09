import { Component, signal } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { LucideLock } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrInputPasswordComponent,
  CyrMessageComponent,
  CyrTextDirective,
} from '@ui';


/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-session-lock-block',
  imports: [
    FormField,
    LucideLock,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrInputPasswordComponent,
    CyrMessageComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-center text-card-foreground shadow-sm sm:p-8">
      <cyr-avatar class="mx-auto" initials="AO" size="xl" shape="circle" ariaLabel="Ana Ortiz" />
      <h2 class="mt-4 text-xl font-semibold">Ana Ortiz</h2>
      <p class="text-sm text-muted-foreground">ana.ortiz&#64;northwind.dev</p>
      <p class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
        <svg lucideLock size="14" /> Locked after 15 minutes away
      </p>

      @if (unlocked()) {
        <cyr-message class="mt-6 text-start" severity="success" text="Welcome back. Your work is where you left it." />
      } @else {
        <form class="mt-6 grid gap-4 text-start" novalidate (submit)="send($event)">
          <cyr-input-password label="Password" autocomplete="current-password" fluid [formField]="unlock.password" />
          <cyr-button type="submit" fluid [loading]="unlock().submitting()">Unlock</cyr-button>
        </form>
      }

      <p cyrText class="mt-6 text-sm text-muted-foreground">Not Ana? <a href="/sign-in">Sign in with another account</a></p>
    </div>
  `,
})
export class SessionLockBlock {
  private readonly model = signal({ password: '' });
  readonly unlock = form(this.model, (path) => {
    required(path.password, { message: 'Enter your password to continue.' });
  });
  readonly unlocked = signal(false);

  send(event: Event): void {
    event.preventDefault();
    void submit(this.unlock, async () => {
      await wait(700);
      this.unlocked.set(true);
      return undefined;
    });
  }
}
