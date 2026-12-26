import { Component, inject, signal } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { LucideCheck, LucideFingerprint, LucideKeyRound, LucideLaptop, LucidePlus, LucideTrash2 } from '@lucide/angular';
import {
  ConfirmationService,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrMessageComponent,
  CyrProgressSpinnerComponent,
} from '@ui';

interface Passkey {
  id: number;
  name: string;
  created: string;
}

const KEY = 'passkey-setup';

/** Waits like the device would while the person confirms. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-passkey-setup-block',
  imports: [
    FormField,
    LucideCheck,
    LucideFingerprint,
    LucideKeyRound,
    LucideLaptop,
    LucidePlus,
    LucideTrash2,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrMessageComponent,
    CyrProgressSpinnerComponent,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideFingerprint size="22" /></span>
      <h2 class="mt-4 text-xl font-semibold">Sign in faster with a passkey</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        A passkey replaces your password with the fingerprint, face or screen lock you already use on this device.
      </p>

      @switch (step()) {
        @case ('waiting') {
          <div class="mt-6 flex flex-col items-center gap-3 rounded-lg border border-border px-4 py-6 text-center" role="status">
            <cyr-progress-spinner label="Waiting for your device" />
            <p class="text-sm font-medium">Follow the steps on your device</p>
            <p class="text-sm text-muted-foreground">Confirm with your fingerprint, face or screen lock.</p>
            <cyr-button variant="ghost" size="sm" (onClick)="cancel()">Cancel</cyr-button>
          </div>
        }
        @case ('naming') {
          <form class="mt-6 grid gap-4" novalidate (submit)="save($event)">
            <cyr-message severity="success" text="Passkey created. Give it a name you will recognize." />
            <cyr-input-text label="Passkey name" fluid helpText="For example, the device it lives on." [formField]="naming.name" />
            <cyr-button type="submit" fluid [loading]="naming().submitting()">Save passkey</cyr-button>
          </form>
        }
        @default {
          @if (cancelled()) {
            <cyr-message class="mt-6" severity="warn" text="The passkey was not created. You can try again when you are ready." />
          }

          @if (passkeys().length === 0) {
            <ul class="mt-6 grid gap-2 text-sm">
              <li class="flex items-start gap-2"><svg lucideCheck size="16" class="mt-0.5 shrink-0 text-primary" /> No password to remember or type.</li>
              <li class="flex items-start gap-2"><svg lucideCheck size="16" class="mt-0.5 shrink-0 text-primary" /> It only works on northwind.dev, so it cannot be phished.</li>
              <li class="flex items-start gap-2"><svg lucideCheck size="16" class="mt-0.5 shrink-0 text-primary" /> Your fingerprint or face never leaves the device.</li>
            </ul>
          } @else {
            <ul class="mt-6 grid gap-2" aria-label="Your passkeys">
              @for (passkey of passkeys(); track passkey.id) {
                <li class="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
                  <svg lucideLaptop size="18" class="shrink-0 text-muted-foreground" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium">{{ passkey.name }}</p>
                    <p class="text-xs text-muted-foreground">Created {{ passkey.created }}</p>
                  </div>
                  <cyr-button variant="ghost" size="icon" [ariaLabel]="'Remove the passkey ' + passkey.name" (onClick)="remove(passkey)">
                    <svg lucideTrash2 size="16" />
                  </cyr-button>
                </li>
              }
            </ul>
          }

          <p class="sr-only" role="status">{{ announcement() }}</p>

          <div class="mt-6 grid gap-2">
            @if (passkeys().length === 0) {
              <cyr-button fluid (onClick)="create()"><svg lucideKeyRound size="16" /> Create a passkey</cyr-button>
              <a cyrLink class="justify-self-center text-sm" href="/workspace">Skip for now</a>
            } @else {
              <cyr-button fluid (onClick)="finish()">Done</cyr-button>
              <cyr-button variant="outline" fluid (onClick)="create()"><svg lucidePlus size="16" /> Add another passkey</cyr-button>
            }
          </div>

          @if (finished()) {
            <cyr-message class="mt-4" severity="success" text="You can now sign in with your passkey." />
          }
        }
      }
    </div>

    <cyr-confirm-dialog [key]="key" />
  `,
})
export class PasskeySetupBlock {
  private readonly confirmation = inject(ConfirmationService);

  readonly key = KEY;
  readonly step = signal<'start' | 'waiting' | 'naming'>('start');
  readonly passkeys = signal<readonly Passkey[]>([]);
  readonly cancelled = signal(false);
  readonly finished = signal(false);
  readonly announcement = signal('');
  /** Each request to the device; a cancelled one is ignored when it ends. */
  private attempt = 0;
  private nextId = 1;

  private readonly model = signal({ name: '' });
  readonly naming = form(this.model, (path) => {
    required(path.name, { message: 'Name the passkey.' });
    maxLength(path.name, 40, { message: 'Use 40 characters or fewer.' });
  });

  async create(): Promise<void> {
    const attempt = ++this.attempt;
    this.cancelled.set(false);
    this.finished.set(false);
    this.announcement.set('');
    this.step.set('waiting');
    await wait(1600);
    if (attempt !== this.attempt) return;
    this.model.set({ name: this.passkeys().length === 0 ? 'Work laptop' : 'Phone' });
    this.step.set('naming');
  }

  cancel(): void {
    this.attempt++;
    this.cancelled.set(true);
    this.step.set('start');
  }

  save(event: Event): void {
    event.preventDefault();
    void submit(this.naming, async () => {
      const name = this.model().name.trim();
      await wait(500);
      this.passkeys.update((list) => [...list, { id: this.nextId++, name, created: 'just now' }]);
      this.announcement.set(`The passkey ${name} was saved.`);
      this.step.set('start');
      return undefined;
    });
  }

  remove(passkey: Passkey): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Remove ${passkey.name}?`,
      message: 'You can no longer sign in with it. Remove it from the device too, so it does not keep offering it.',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass: 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => {
        this.passkeys.update((list) => list.filter((item) => item.id !== passkey.id));
        this.announcement.set(`The passkey ${passkey.name} was removed.`);
      },
    });
  }

  finish(): void {
    this.finished.set(true);
  }
}
