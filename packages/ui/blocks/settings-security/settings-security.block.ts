import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucideFingerprint, LucideKeyRound, LucideLaptop, LucideMessageSquare, LucideMonitor, LucideShieldCheck, LucideSmartphone, LucideTablet } from '@lucide/angular';
import {
  ConfirmationService,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrCopyComponent,
  CyrDialogComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type Device = 'laptop' | 'desktop' | 'phone' | 'tablet';

interface Session {
  id: number;
  device: Device;
  name: string;
  place: string;
  ip: string;
  active: string;
  current?: boolean;
}

interface Passkey {
  id: number;
  name: string;
  added: string;
  used: string;
}

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const KEY = 'settings-security';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';

const SESSIONS: Session[] = [
  { id: 1, device: 'laptop', name: 'Browser on macOS', place: 'Portland, United States', ip: '203.0.113.24', active: 'Active now', current: true },
  { id: 2, device: 'phone', name: 'Mobile app on iOS', place: 'Portland, United States', ip: '203.0.113.24', active: '2 hours ago' },
  { id: 3, device: 'desktop', name: 'Browser on Windows', place: 'Seattle, United States', ip: '198.51.100.7', active: '3 days ago' },
  { id: 4, device: 'tablet', name: 'Browser on Android', place: 'Lisbon, Portugal', ip: '192.0.2.181', active: '2 weeks ago' },
];

const PASSKEYS: Passkey[] = [
  { id: 1, name: 'MacBook fingerprint', added: 'Added Mar 4, 2026', used: 'Used today' },
  { id: 2, name: 'Security key', added: 'Added Jan 18, 2026', used: 'Used 3 weeks ago' },
];

/**
 * Random characters from the browser's cryptographic source, for keys, codes and links that must not
 * be guessed. Bytes that would favor some characters of the alphabet are skipped.
 */
function secureRandom(length: number, alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'): string {
  const limit = 256 - (256 % alphabet.length);
  let out = '';
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (byte < limit && out.length < length) out += alphabet[byte % alphabet.length];
    }
  }
  return out;
}

const makeCodes = () =>
  Array.from({ length: 10 }, () =>
    Array.from({ length: 2 }, () => secureRandom(5, 'abcdefghijkmnpqrstuvwxyz23456789')).join('-'),
  );

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The security page of the account settings: password change with the current one and a strength meter,
 * two-factor methods with recovery codes to view, copy and replace, passkeys to add, rename and remove, and
 * the active sessions with their device, place and last activity, each one closed remotely or all at once.
 */
@Component({
  selector: 'app-settings-security-block',
  imports: [
    FormField,
    LucideFingerprint,
    LucideKeyRound,
    LucideLaptop,
    LucideMessageSquare,
    LucideMonitor,
    LucideShieldCheck,
    LucideSmartphone,
    LucideTablet,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrCopyComponent,
    CyrDialogComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <header>
        <h2 class="text-2xl font-semibold tracking-tight">Settings</h2>
        <p class="mt-1 text-sm text-muted-foreground">Manage your account and how the workspace works for you.</p>
      </header>
      <cyr-tab-nav class="mt-6" ariaLabel="Settings">
        @for (tab of tabs; track tab) {
          <a cyrTabNavLink href="#" [active]="tab === 'Security'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="security-password">
        <div>
          <h3 id="security-password" class="font-semibold">Password</h3>
          <p class="mt-1 text-sm text-muted-foreground">Changing it signs you out of the other sessions.</p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <p class="font-medium">••••••••••••</p>
            <p class="mt-0.5 text-sm text-muted-foreground">Last changed {{ passwordChanged() }}</p>
          </div>
          <cyr-button variant="outline" (pressed)="changingPassword.set(true)">Change password</cyr-button>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="security-2fa">
        <div>
          <h3 id="security-2fa" class="font-semibold">Two-factor authentication</h3>
          <p class="mt-1 text-sm text-muted-foreground">A second step after the password, so a leaked password is not enough.</p>
        </div>
        <ul class="divide-y divide-border rounded-lg border border-border">
          <li class="flex flex-wrap items-center gap-4 p-4">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideShieldCheck size="18" /></span>
            <div class="min-w-0 flex-1 basis-56">
              <p class="flex flex-wrap items-center gap-2 font-medium">Authenticator app
                @if (appOn()) { <cyr-badge size="sm" severity="success" value="On" /> <cyr-badge size="sm" severity="secondary" value="Preferred" /> }
              </p>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ appOn() ? 'Codes from the app on your phone. Set up Feb 2, 2026.' : 'Use codes from an authenticator app.' }}</p>
            </div>
            @if (appOn()) {
              <cyr-button variant="ghost" (pressed)="turnOffApp()">Turn off</cyr-button>
            } @else {
              <cyr-button variant="outline" (pressed)="appOn.set(true)">Set up</cyr-button>
            }
          </li>
          <li class="flex flex-wrap items-center gap-4 p-4">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideMessageSquare size="18" /></span>
            <div class="min-w-0 flex-1 basis-56">
              <p class="flex flex-wrap items-center gap-2 font-medium">Text message
                @if (phone()) { <cyr-badge size="sm" severity="success" value="On" /> }
              </p>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ phone() ? 'Codes sent to ' + phone() + '. Backup method.' : 'A backup for when you do not have the app.' }}</p>
            </div>
            @if (phone()) {
              <cyr-button variant="ghost" (pressed)="removePhone()">Remove</cyr-button>
            } @else {
              <cyr-button variant="outline" (pressed)="addingPhone.set(true)">Add phone</cyr-button>
            }
          </li>
          <li class="flex flex-wrap items-center gap-4 p-4">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideKeyRound size="18" /></span>
            <div class="min-w-0 flex-1 basis-56">
              <p class="font-medium">Recovery codes</p>
              <p class="mt-0.5 text-sm" [class.text-muted-foreground]="codesLeft() > 3" [class.text-amber-700]="codesLeft() <= 3" [class.dark:text-amber-400]="codesLeft() <= 3">
                {{ codesLeft() }} of 10 left. Each one works once if you lose your phone.
              </p>
            </div>
            <cyr-button variant="outline" (pressed)="showingCodes.set(true)">View codes</cyr-button>
          </li>
        </ul>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="security-passkeys">
        <div>
          <h3 id="security-passkeys" class="font-semibold">Passkeys</h3>
          <p class="mt-1 text-sm text-muted-foreground">Sign in with your fingerprint, face or a security key, without a password.</p>
        </div>
        <div class="grid gap-3">
          @if (passkeys().length) {
            <ul class="divide-y divide-border rounded-lg border border-border">
              @for (key of passkeys(); track key.id) {
                <li class="flex flex-wrap items-center gap-4 p-4">
                  <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideFingerprint size="18" /></span>
                  <div class="min-w-0 flex-1 basis-56">
                    <p class="font-medium">{{ key.name }}</p>
                    <p class="mt-0.5 text-sm text-muted-foreground">{{ key.added }} · {{ key.used }}</p>
                  </div>
                  <div class="flex gap-1">
                    <cyr-button variant="ghost" [ariaLabel]="'Rename ' + key.name" (pressed)="startRename(key)">Rename</cyr-button>
                    <cyr-button variant="ghost" [ariaLabel]="'Remove ' + key.name" (pressed)="removePasskey(key)">Remove</cyr-button>
                  </div>
                </li>
              }
            </ul>
          } @else {
            <p class="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No passkeys yet.</p>
          }
          <div>
            <cyr-button variant="outline" [loading]="addingPasskey()" (pressed)="addPasskey()">Add a passkey</cyr-button>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="security-sessions">
        <div>
          <h3 id="security-sessions" class="font-semibold">Where you are signed in</h3>
          <p class="mt-1 text-sm text-muted-foreground">Sign out of a device you do not recognize, then change your password.</p>
        </div>
        <div class="grid gap-3">
          <ul class="divide-y divide-border rounded-lg border border-border">
            @for (session of sessions(); track session.id) {
              <li class="flex flex-wrap items-center gap-4 p-4">
                <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true">
                  @switch (session.device) {
                    @case ('phone') { <svg lucideSmartphone size="18" /> }
                    @case ('tablet') { <svg lucideTablet size="18" /> }
                    @case ('desktop') { <svg lucideMonitor size="18" /> }
                    @default { <svg lucideLaptop size="18" /> }
                  }
                </span>
                <div class="min-w-0 flex-1 basis-56">
                  <p class="flex flex-wrap items-center gap-2 font-medium">{{ session.name }}
                    @if (session.current) { <cyr-badge size="sm" severity="info" value="This device" /> }
                  </p>
                  <p class="mt-0.5 text-sm text-muted-foreground">{{ session.place }} · {{ session.ip }} · {{ session.active }}</p>
                </div>
                @if (!session.current) {
                  <cyr-button variant="ghost" [ariaLabel]="'Sign out of ' + session.name + ' in ' + session.place" (pressed)="signOut(session)">Sign out</cyr-button>
                }
              </li>
            }
          </ul>
          @if (sessions().length > 1) {
            <div>
              <cyr-button variant="outline" (pressed)="signOutOthers()">Sign out of all other sessions</cyr-button>
            </div>
          }
        </div>
      </section>
    </div>

    <cyr-dialog width="28rem" header="Change password" [(visible)]="changingPassword">
      <form class="grid gap-4" novalidate (submit)="savePassword($event)">
        <cyr-input-password label="Current password" autocomplete="current-password" helpText="Try anything except 'wrong'." [formField]="passwordForm.current" />
        <cyr-input-password label="New password" autocomplete="new-password" [feedback]="true" [formField]="passwordForm.next" />
        <cyr-input-password label="Confirm new password" autocomplete="new-password" [formField]="passwordForm.confirm" />
        @if (wrongPassword()) {
          <p class="text-sm text-destructive" role="alert">The current password is not right.</p>
        }
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="changingPassword.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [loading]="savingPassword()">Change password</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="28rem" header="Add a phone" [(visible)]="addingPhone">
      <form class="grid gap-4" novalidate (submit)="savePhone($event)">
        <p class="text-sm text-muted-foreground">We text a code to this number when you sign in on a new device and the app is not at hand.</p>
        <cyr-input-text label="Mobile number" type="tel" autocomplete="tel" [(value)]="phoneDraft" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="addingPhone.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [disabled]="phoneDraft().replace(nonDigits, '').length < 10">Add phone</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="30rem" header="Recovery codes" [(visible)]="showingCodes">
      <div class="grid gap-4">
        <p class="text-sm text-muted-foreground">Keep them somewhere safe, like a password manager. Used codes are crossed out.</p>
        <ul class="grid grid-cols-2 gap-2 rounded-lg bg-muted p-4 font-mono text-sm">
          @for (code of codes(); track code; let i = $index) {
            <li [class.line-through]="i < usedCodes()" [class.text-muted-foreground]="i < usedCodes()">{{ code }}</li>
          }
        </ul>
        <div class="flex flex-wrap justify-between gap-2">
          <cyr-button variant="ghost" (pressed)="regenerate()">Replace with new codes</cyr-button>
          <cyr-copy variant="outline" size="md" label="Copy codes" copiedLabel="Copied" [value]="codes().slice(usedCodes()).join('\\n')" />
        </div>
      </div>
    </cyr-dialog>

    <cyr-dialog width="26rem" header="Rename passkey" [(visible)]="renaming">
      <form class="grid gap-4" novalidate (submit)="saveRename($event)">
        <cyr-input-text label="Name" helpText="So you can tell your passkeys apart." [(value)]="renameDraft" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="renaming.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [disabled]="!renameDraft().trim()">Save</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class SettingsSecurityBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);

  protected readonly tabs = TABS;
  protected readonly key = KEY;
  protected readonly nonDigits = /\D/g;

  protected readonly passwordChanged = signal('4 months ago');
  protected readonly changingPassword = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly wrongPassword = signal(false);
  protected readonly passwords = signal({ current: '', next: '', confirm: '' });
  protected readonly passwordForm = form(this.passwords, (path) => {
    required(path.current, { message: 'Enter your current password.' });
    required(path.next, { message: 'Enter a new password.' });
    validate(path.next, ({ value }) => (value().length === 0 || value().length >= 10 ? undefined : { kind: 'length', message: 'Use at least 10 characters.' }));
    validate(path.confirm, ({ value, valueOf }) => (value() === valueOf(path.next) ? undefined : { kind: 'match', message: 'The passwords do not match.' }));
  });

  protected readonly appOn = signal(true);
  protected readonly phone = signal('');
  protected readonly addingPhone = signal(false);
  protected readonly phoneDraft = signal('');

  protected readonly codes = signal(makeCodes());
  protected readonly usedCodes = signal(2);
  protected readonly codesLeft = computed(() => this.codes().length - this.usedCodes());
  protected readonly showingCodes = signal(false);

  protected readonly passkeys = signal<readonly Passkey[]>(PASSKEYS);
  protected readonly addingPasskey = signal(false);
  protected readonly renaming = signal(false);
  protected readonly renameDraft = signal('');
  private renameId = 0;
  private passkeySequence = 10;

  protected readonly sessions = signal<readonly Session[]>(SESSIONS);

  protected savePassword(event: Event): void {
    event.preventDefault();
    void submit(this.passwordForm, async () => {
      const { current } = this.passwords();
      this.savingPassword.set(true);
      this.wrongPassword.set(false);
      await wait(800);
      this.savingPassword.set(false);
      if (current === 'wrong') {
        this.wrongPassword.set(true);
        return undefined;
      }
      this.passwords.set({ current: '', next: '', confirm: '' });
      this.changingPassword.set(false);
      this.passwordChanged.set('just now');
      this.sessions.update((list) => list.filter((session) => session.current));
      this.notify('Password changed', 'You were signed out of the other sessions.');
      return undefined;
    });
  }

  protected turnOffApp(): void {
    this.confirmation.confirm({
      key: KEY,
      header: 'Turn off the authenticator app?',
      message: this.phone()
        ? 'Text messages become your only second step. They are easier to intercept than app codes.'
        : 'Your account is protected only by the password until you set up a method again.',
      acceptLabel: 'Turn off',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.appOn.set(false),
    });
  }

  protected removePhone(): void {
    this.confirmation.confirm({
      key: KEY,
      header: 'Remove text messages?',
      message: this.appOn()
        ? 'You can no longer get a code by text when you do not have the app.'
        : 'Your account is protected only by the password until you set up a method again.',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.phone.set(''),
    });
  }

  protected savePhone(event: Event): void {
    event.preventDefault();
    const digits = this.phoneDraft().replace(/\D/g, '');
    this.phone.set(`•••• ${digits.slice(-4)}`);
    this.phoneDraft.set('');
    this.addingPhone.set(false);
  }

  protected regenerate(): void {
    this.confirmation.confirm({
      key: KEY,
      header: 'Replace your recovery codes?',
      message: 'The current codes stop working right away. Save the new ones before you close this window.',
      acceptLabel: 'Replace codes',
      rejectLabel: 'Cancel',
      accept: () => {
        this.codes.set(makeCodes());
        this.usedCodes.set(0);
      },
    });
  }

  protected async addPasskey(): Promise<void> {
    this.addingPasskey.set(true);
    await wait(1200);
    this.addingPasskey.set(false);
    const id = ++this.passkeySequence;
    this.passkeys.update((list) => [...list, { id, name: 'Phone face unlock', added: 'Added today', used: 'Never used' }]);
    this.notify('Passkey added', 'Next time, sign in with it instead of your password.');
  }

  protected startRename(key: Passkey): void {
    this.renameId = key.id;
    this.renameDraft.set(key.name);
    this.renaming.set(true);
  }

  protected saveRename(event: Event): void {
    event.preventDefault();
    const name = this.renameDraft().trim();
    this.passkeys.update((list) => list.map((key) => (key.id === this.renameId ? { ...key, name } : key)));
    this.renaming.set(false);
  }

  protected removePasskey(key: Passkey): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Remove ${key.name}?`,
      message: 'You can no longer sign in with it. Remove it from the device too, so it does not keep offering it.',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.passkeys.update((list) => list.filter((item) => item.id !== key.id)),
    });
  }

  protected signOut(session: Session): void {
    this.sessions.update((list) => list.filter((item) => item.id !== session.id));
    this.notify('Signed out', `${session.name} in ${session.place} needs to sign in again.`);
  }

  protected signOutOthers(): void {
    const others = this.sessions().length - 1;
    this.confirmation.confirm({
      key: KEY,
      header: `Sign out of ${others} other ${others === 1 ? 'session' : 'sessions'}?`,
      message: 'Those devices need your password and second step to get back in.',
      acceptLabel: 'Sign out',
      rejectLabel: 'Cancel',
      accept: () => {
        this.sessions.update((list) => list.filter((session) => session.current));
        this.notify('Signed out everywhere else', 'Only this device stays signed in.');
      },
    });
  }

  private notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
