import { Component, computed, signal } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { LucideArrowLeft, LucideChevronRight, LucideSparkles, LucideUserPlus, LucideX } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrInputPasswordComponent,
  CyrLinkDirective,
  CyrMessageComponent,
  CyrProgressSpinnerComponent,
} from '@ui';

interface Account {
  initials: string;
  name: string;
  email: string;
  /** Signed out accounts ask for the password again. */
  signedIn: boolean;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-choose-account-block',
  imports: [
    FormField,
    LucideArrowLeft,
    LucideChevronRight,
    LucideSparkles,
    LucideUserPlus,
    LucideX,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrInputPasswordComponent,
    CyrLinkDirective,
    CyrMessageComponent,
    CyrProgressSpinnerComponent,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <div class="text-center">
        <span class="mx-auto grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideSparkles size="22" /></span>
        <h2 class="mt-4 text-xl font-semibold">{{ asking() ? 'Welcome back' : 'Choose an account' }}</h2>
        <p class="mt-1 text-sm text-muted-foreground">to continue to Northwind</p>
      </div>

      <p class="sr-only" role="status">{{ announcement() }}</p>

      @if (continued(); as account) {
        <cyr-message class="mt-6" severity="success" [text]="'Continuing as ' + account.name + '.'" />
        <cyr-button class="mt-4" variant="outline" fluid (onClick)="reset()">Choose another account</cyr-button>
      } @else if (asking(); as account) {
        <div class="mt-6 flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
          <cyr-avatar [initials]="account.initials" shape="circle" />
          <div class="min-w-0">
            <p class="truncate text-sm font-medium">{{ account.name }}</p>
            <p class="truncate text-xs text-muted-foreground">{{ account.email }}</p>
          </div>
        </div>
        <form class="mt-4 grid gap-4" novalidate (submit)="signIn($event)">
          <cyr-input-password label="Password" autocomplete="current-password" fluid [formField]="password.value" />
          <cyr-button type="submit" fluid [loading]="password().submitting()">Sign in</cyr-button>
          <cyr-button variant="ghost" fluid (onClick)="back()"><svg lucideArrowLeft size="16" /> All accounts</cyr-button>
        </form>
      } @else if (accounts().length === 0) {
        <div class="mt-6 rounded-lg border border-dashed border-border px-4 py-6 text-center">
          <p class="text-sm font-medium">No accounts on this device</p>
          <p class="mt-1 text-sm text-muted-foreground">Sign in to add one.</p>
        </div>
      } @else {
        <ul class="mt-6 grid gap-2" aria-label="Accounts on this device">
          @for (account of accounts(); track account.email) {
            <li class="flex items-center gap-2">
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                [disabled]="managing() || opening() !== null"
                (click)="choose(account)"
              >
                <cyr-avatar [initials]="account.initials" shape="circle" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">{{ account.name }}</span>
                  <span class="block truncate text-xs text-muted-foreground">{{ account.email }}</span>
                </span>
                @if (opening() === account.email) {
                  <cyr-progress-spinner size="sm" label="Continuing" />
                } @else if (!account.signedIn) {
                  <cyr-badge value="Signed out" severity="secondary" />
                } @else {
                  <svg lucideChevronRight size="16" class="text-muted-foreground" />
                }
              </button>
              @if (managing()) {
                <cyr-button
                  variant="ghost"
                  size="icon"
                  [ariaLabel]="'Remove ' + account.email + ' from this device'"
                  (onClick)="remove(account)"
                >
                  <svg lucideX size="16" />
                </cyr-button>
              }
            </li>
          }
        </ul>
      }

      @if (!continued() && !asking()) {
        <div class="mt-4 grid gap-2">
          <a cyrLink class="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-sm" href="/sign-in">
            <svg lucideUserPlus size="16" /> Use another account
          </a>
          @if (accounts().length > 0) {
            <cyr-button class="justify-self-center" variant="ghost" size="sm" (onClick)="managing.set(!managing())">
              {{ managing() ? 'Done' : 'Remove an account' }}
            </cyr-button>
          }
        </div>
      }
    </div>
  `,
})
export class ChooseAccountBlock {
  private readonly initial: readonly Account[] = [
    { initials: 'AO', name: 'Ana Ortiz', email: 'ana.ortiz@northwind.dev', signedIn: true },
    { initials: 'AO', name: 'Ana Ortiz', email: 'ana@tidewater.io', signedIn: true },
    { initials: 'LM', name: 'Lucía Méndez', email: 'lucia.mendez@northwind.dev', signedIn: false },
  ];
  readonly accounts = signal<readonly Account[]>(this.initial);
  readonly managing = signal(false);
  readonly opening = signal<string | null>(null);
  readonly asking = signal<Account | null>(null);
  readonly continued = signal<Account | null>(null);
  readonly removed = signal<string | null>(null);

  private readonly model = signal({ value: '' });
  readonly password = form(this.model, (path) => {
    required(path.value, { message: 'Enter your password.' });
  });

  /** What a screen reader hears after a change that has no visible focus target. */
  readonly announcement = computed(() => (this.removed() ? `${this.removed()} was removed from this device.` : ''));

  async choose(account: Account): Promise<void> {
    if (!account.signedIn) {
      this.model.set({ value: '' });
      this.asking.set(account);
      return;
    }
    this.opening.set(account.email);
    await wait(700);
    this.opening.set(null);
    this.continued.set(account);
  }

  signIn(event: Event): void {
    event.preventDefault();
    void submit(this.password, async () => {
      await wait(700);
      const account = this.asking();
      if (account) {
        this.accounts.update((list) => list.map((item) => (item.email === account.email ? { ...item, signedIn: true } : item)));
        this.continued.set({ ...account, signedIn: true });
        this.asking.set(null);
      }
      return undefined;
    });
  }

  back(): void {
    this.asking.set(null);
  }

  remove(account: Account): void {
    this.accounts.update((list) => list.filter((item) => item.email !== account.email));
    this.removed.set(account.email);
    if (this.accounts().length === 0) this.managing.set(false);
  }

  reset(): void {
    this.continued.set(null);
    this.removed.set(null);
  }
}
