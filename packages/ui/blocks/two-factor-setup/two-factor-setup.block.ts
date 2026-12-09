import { Component, signal } from '@angular/core';
import { FormField, form, minLength, required, submit } from '@angular/forms/signals';
import { LucideKeyRound, LucideShieldCheck } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrCopyComponent,
  CyrInputOtpComponent,
  CyrMessageComponent,
  CyrQrCodeComponent,
  CyrTimelineComponent,
  CyrTimelineContentDirective,
  CyrTimelineMarkerDirective,
} from '@ui';

/** The shared secret the server creates for this account, in base32. */
const SECRET = 'JBSWY3DPEHPK3PXP';
const ACCOUNT = 'ana@northwind.dev';
const ISSUER = 'Northwind';

/** The codes that sign in once each when the phone is not at hand. */
const BACKUP_CODES = ['7k2m-9xqp', 'h4vt-3ncw', 'p8rd-6yzb', 'm2qf-5gjk', 'c9wl-4tse', 'x3bn-8hum', 'r6dy-2kav', 'f5zp-7wqe'];

interface Step {
  id: 'app' | 'scan' | 'code';
  title: string;
  text: string;
}

const STEPS: readonly Step[] = [
  { id: 'app', title: 'Download an app', text: 'Install an authenticator app on your phone.' },
  { id: 'scan', title: 'Scan the QR code', text: 'Add an account in the app and point the camera at the code. The app will start showing codes.' },
  { id: 'code', title: 'Enter the code', text: 'Type the 6-digit code the app shows to finish.' },
];

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-two-factor-setup-block',
  imports: [
    FormField,
    LucideKeyRound,
    LucideShieldCheck,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrCopyComponent,
    CyrInputOtpComponent,
    CyrMessageComponent,
    CyrQrCodeComponent,
    CyrTimelineComponent,
    CyrTimelineContentDirective,
    CyrTimelineMarkerDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      @switch (stage()) {
        @case ('scan') {
          <div class="text-center">
            <span class="mx-auto grid size-16 place-items-center rounded-full bg-muted/60">
              <span class="grid size-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-sm">
                <svg lucideShieldCheck size="20" />
              </span>
            </span>
            <h2 class="mt-4 text-xl font-semibold">Enable two-factor authentication</h2>
            <p class="mt-1 text-sm text-muted-foreground">Secure your account with a second step when you sign in.</p>
          </div>

          <!-- -ms-9 moves the QR code and the code back by the marker and its gap (36px), so they center on the card. -->
          <cyr-timeline class="mt-6 border-t border-border pt-6" ariaLabel="Setup steps" [events]="steps">
            <ng-template cyrTimelineMarker let-step let-i="index">
              <span class="grid size-6 place-items-center rounded-full border border-border bg-muted text-xs font-medium">{{ i + 1 }}</span>
            </ng-template>
            <ng-template cyrTimelineContent let-step>
              <h3 class="text-sm font-medium">{{ step.title }}</h3>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ step.text }}</p>

              @switch (step.id) {
                @case ('scan') {
                  <div class="mt-4 -ms-9 flex flex-col items-center gap-3">
                    <div class="rounded-lg border border-border bg-white p-2">
                      <cyr-qr-code [value]="uri" [size]="148" [margin]="1" label="QR code to add Northwind to an authenticator app" />
                    </div>
                    <p class="text-xs text-muted-foreground">Cannot scan it? Type this key instead:</p>
                    <div class="flex items-center gap-1 rounded-md border border-border bg-muted/40 py-0.5 ps-3 pe-0.5">
                      <code class="font-mono text-sm tracking-wider text-foreground">{{ groupedSecret }}</code>
                      <cyr-copy [value]="secret" ariaLabel="Copy the setup key" />
                    </div>
                  </div>
                }
                @case ('code') {
                  <form class="mt-4 -ms-9 flex flex-col items-center gap-6" novalidate (submit)="verify($event)">
                    <cyr-input-otp ariaLabel="Verification code" [length]="6" integerOnly [formField]="code.value" />
                    <cyr-button type="submit" class="w-full" fluid [loading]="code().submitting()">Verify and turn on</cyr-button>
                  </form>
                }
              }
            </ng-template>
          </cyr-timeline>
        }
        @case ('backup') {
          <span class="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><svg lucideKeyRound size="22" /></span>
          <h2 class="mt-4 text-xl font-semibold">Save your backup codes</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            If you lose your phone, each code signs you in once. Keep them somewhere safe: they will not be shown again.
          </p>

          <ul class="mt-6 grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-4 font-mono text-sm" aria-label="Backup codes">
            @for (code of backupCodes; track code) {
              <li class="text-center tracking-wider">{{ code }}</li>
            }
          </ul>
          <div class="mt-3 flex justify-end">
            <cyr-copy [value]="allCodes" label="Copy all codes" copiedLabel="Codes copied" variant="outline" size="md" />
          </div>

          <div class="mt-6 grid gap-4">
            <cyr-checkbox label="I saved my backup codes" [(value)]="saved" />
            <cyr-button fluid [disabled]="!saved()" (onClick)="stage.set('done')">Finish</cyr-button>
          </div>
        }
        @default {
          <div class="text-center" role="status">
            <span class="mx-auto grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><svg lucideShieldCheck size="22" /></span>
            <h2 class="mt-4 text-xl font-semibold">Two-step verification is on</h2>
            <p class="mt-2 text-sm text-muted-foreground">From now on we will ask for a code from the app when you sign in on a new device.</p>
          </div>
          <cyr-message class="mt-6" severity="info" text="You have 8 backup codes left." />
          <cyr-button class="mt-6" variant="outline" fluid (onClick)="restart()">Set it up again</cyr-button>
        }
      }
    </div>
  `,
})
export class TwoFactorSetupBlock {
  readonly steps = STEPS;
  readonly secret = SECRET;
  readonly groupedSecret = SECRET.replace(/(.{4})(?=.)/g, '$1 ');
  readonly uri = `otpauth://totp/${ISSUER}:${encodeURIComponent(ACCOUNT)}?secret=${SECRET}&issuer=${ISSUER}`;
  readonly backupCodes = BACKUP_CODES;
  readonly allCodes = BACKUP_CODES.join('\n');
  private readonly model = signal({ value: '' });
  readonly code = form(this.model, (path) => {
    required(path.value, { message: 'Enter the code from the app.' });
    minLength(path.value, 6, { message: 'Enter the 6 digits.' });
  });
  readonly stage = signal<'scan' | 'backup' | 'done'>('scan');
  readonly saved = signal(false);

  verify(event: Event): void {
    event.preventDefault();
    void submit(this.code, async () => {
      await wait(700);
      this.stage.set('backup');
      return undefined;
    });
  }

  restart(): void {
    this.code.value().value.set('');
    this.code().reset();
    this.saved.set(false);
    this.stage.set('scan');
  }
}
