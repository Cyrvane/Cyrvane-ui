import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucideCircleAlert, LucideCircleCheck, LucideEye, LucideEyeOff, LucideSend, LucideTriangleAlert } from '@lucide/angular';
import {
  ConfirmationService,
  CyrAlertComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrConfirmDialogComponent,
  CyrCopyComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  type CyrTableColumn,
} from '@ui';

type Access = 'Read only' | 'Read and write';

interface ApiKey {
  id: number;
  name: string;
  prefix: string;
  access: Access;
  created: string;
  used: string;
  expires: string;
}

interface Delivery {
  event: string;
  code: number;
  time: string;
  ms: number;
}

interface Hook {
  id: number;
  url: string;
  events: readonly string[];
  enabled: boolean;
  secret: string;
  deliveries: readonly Delivery[];
}

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const KEY = 'settings-api';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const EVENTS = ['task.created', 'task.updated', 'task.completed', 'project.archived', 'member.joined', 'invoice.paid'];
const EXPIRY = ['30 days', '90 days', '1 year', 'Never'];

const KEYS: ApiKey[] = [
  { id: 1, name: 'Production sync', prefix: 'sk_live_4fQ2', access: 'Read and write', created: 'Aug 12, 2026', used: '3 minutes ago', expires: 'Aug 12, 2027' },
  { id: 2, name: 'Reporting', prefix: 'sk_live_9mXa', access: 'Read only', created: 'Oct 2, 2026', used: 'Yesterday', expires: 'Never' },
  { id: 3, name: 'Old import script', prefix: 'sk_live_c1Rt', access: 'Read and write', created: 'Jan 5, 2026', used: '5 months ago', expires: 'Jan 5, 2027' },
];

const HOOKS: Hook[] = [
  {
    id: 1,
    url: 'https://hooks.example.com/tasks',
    events: ['task.created', 'task.completed'],
    enabled: true,
    secret: 'whsec_8Jd2kQpZ1mN4vR7x',
    deliveries: [
      { event: 'task.completed', code: 200, time: '2 minutes ago', ms: 142 },
      { event: 'task.created', code: 200, time: '18 minutes ago', ms: 188 },
      { event: 'task.created', code: 200, time: '1 hour ago', ms: 131 },
    ],
  },
  {
    id: 2,
    url: 'https://billing.example.org/webhook',
    events: ['invoice.paid'],
    enabled: true,
    secret: 'whsec_Tq5yB0cLw3aE9hUs',
    deliveries: [
      { event: 'invoice.paid', code: 500, time: '10 minutes ago', ms: 2004 },
      { event: 'invoice.paid', code: 500, time: '40 minutes ago', ms: 2011 },
      { event: 'invoice.paid', code: 200, time: 'Yesterday', ms: 220 },
    ],
  },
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

const randomKey = () => secureRandom(32);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The API page of the account settings: keys with their access, last use and expiry, created in a dialog
 * that shows the full key only once to copy, and revoked with confirmation; webhooks with their events,
 * a switch to pause them, the signing secret hidden until asked, the last deliveries with a failing
 * endpoint marked, and a test delivery that shows the response.
 */
@Component({
  selector: 'app-settings-api-block',
  imports: [
    FormField,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideEye,
    LucideEyeOff,
    LucideSend,
    LucideTriangleAlert,
    CyrAlertComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrConfirmDialogComponent,
    CyrCopyComponent,
    CyrDialogComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrToastComponent,
    CyrToggleSwitchComponent,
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
          <a cyrTabNavLink href="#" [active]="tab === 'API'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="api-keys">
        <div>
          <h3 id="api-keys" class="font-semibold">API keys</h3>
          <p class="mt-1 text-sm text-muted-foreground">Act as this workspace. Keep them on your server, never in a browser or an app.</p>
        </div>
        <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <cyr-table #table caption="API keys" size="sm" minWidth="40rem" emptyMessage="No keys yet." [columns]="columns" [rows]="keys()">
            <ng-template cyrTableCell="name" [cyrTableCellOf]="table" let-key>
              <span class="block font-medium">{{ key.name }}</span>
              <span class="block font-mono text-xs text-muted-foreground">{{ key.prefix }}••••••••</span>
            </ng-template>
            <ng-template cyrTableCell="access" [cyrTableCellOf]="table" let-key>
              <cyr-badge size="sm" [severity]="key.access === 'Read only' ? 'secondary' : 'info'" [value]="key.access" />
            </ng-template>
            <ng-template cyrTableCell="used" [cyrTableCellOf]="table" let-key>
              <span [class.text-amber-700]="key.used.includes('months')" [class.dark:text-amber-400]="key.used.includes('months')">{{ key.used }}</span>
            </ng-template>
            <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-key>
              <span class="flex justify-end">
                <cyr-button variant="ghost" [ariaLabel]="'Revoke ' + key.name" (pressed)="revoke(key)">Revoke</cyr-button>
              </span>
            </ng-template>
          </cyr-table>
          <div>
            <cyr-button (pressed)="openCreate()">Create key</cyr-button>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="api-hooks">
        <div>
          <h3 id="api-hooks" class="font-semibold">Webhooks</h3>
          <p class="mt-1 text-sm text-muted-foreground">We send a POST to your URL when something happens. After 5 failures in a row the endpoint is paused.</p>
        </div>
        <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          @for (hook of hooks(); track hook.id) {
            @let failing = hook.deliveries[0].code >= 400;
            <article class="rounded-lg border border-border" [attr.aria-label]="hook.url">
              <div class="flex flex-wrap items-start gap-4 p-4">
                <div class="min-w-0 flex-1 basis-56">
                  <p class="flex flex-wrap items-center gap-2">
                    <span class="truncate font-mono text-sm font-medium">{{ hook.url }}</span>
                    @if (!hook.enabled) {
                      <cyr-badge size="sm" severity="secondary" value="Paused" />
                    } @else if (failing) {
                      <cyr-badge size="sm" severity="danger" value="Failing" />
                    } @else {
                      <cyr-badge size="sm" severity="success" value="Healthy" />
                    }
                  </p>
                  <p class="mt-1.5 flex flex-wrap gap-1.5">
                    @for (event of hook.events; track event) {
                      <span class="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{{ event }}</span>
                    }
                  </p>
                </div>
                <cyr-toggle-switch [ariaLabel]="'Send to ' + hook.url" [value]="hook.enabled" (valueChange)="toggle(hook, $event)" />
              </div>

              @if (failing && hook.enabled) {
                <p class="mx-4 mb-4 flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
                  <svg lucideTriangleAlert size="16" class="mt-0.5 shrink-0" aria-hidden="true" />The last 2 deliveries got a 500 from your server. We retry each one for 24 hours.
                </p>
              }

              <div class="grid gap-2 border-t border-border p-4">
                <p class="text-sm font-medium" [id]="'secret-' + hook.id">Signing secret</p>
                <div class="flex flex-wrap items-center gap-2">
                  <code class="min-w-0 flex-1 truncate rounded-md bg-muted px-3 py-2 text-sm" [attr.aria-labelledby]="'secret-' + hook.id">{{ revealed().has(hook.id) ? hook.secret : 'whsec_••••••••••••••••' }}</code>
                  <cyr-button size="icon" variant="ghost" [ariaLabel]="revealed().has(hook.id) ? 'Hide the secret' : 'Show the secret'" [ariaPressed]="revealed().has(hook.id)" (pressed)="reveal(hook.id)">
                    @if (revealed().has(hook.id)) { <svg lucideEyeOff size="16" /> } @else { <svg lucideEye size="16" /> }
                  </cyr-button>
                  <cyr-copy variant="outline" size="md" ariaLabel="Copy the secret" [value]="hook.secret" />
                </div>
              </div>

              <div class="border-t border-border p-4">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <h4 class="text-sm font-medium">Recent deliveries</h4>
                  <cyr-button size="sm" variant="outline" [disabled]="!hook.enabled" [loading]="testing() === hook.id" (pressed)="test(hook)"><svg lucideSend size="14" aria-hidden="true" />Send test</cyr-button>
                </div>
                <ul class="grid gap-1 text-sm" aria-live="polite">
                  @for (delivery of hook.deliveries; track $index) {
                    <li class="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-md px-2 py-1.5 even:bg-muted/50">
                      @if (delivery.code < 400) {
                        <svg lucideCircleCheck size="14" class="text-green-600 dark:text-green-400" aria-hidden="true" />
                      } @else {
                        <svg lucideCircleAlert size="14" class="text-destructive" aria-hidden="true" />
                      }
                      <span class="w-10 font-mono" [class.text-red-700]="delivery.code >= 400" [class.dark:text-red-400]="delivery.code >= 400">{{ delivery.code }}</span>
                      <span class="min-w-0 flex-1 truncate font-mono text-xs">{{ delivery.event }}</span>
                      <span class="text-xs text-muted-foreground">{{ delivery.ms }} ms · {{ delivery.time }}</span>
                    </li>
                  }
                </ul>
              </div>

              <div class="flex justify-end border-t border-border p-2">
                <cyr-button variant="ghost" [ariaLabel]="'Delete endpoint ' + hook.url" (pressed)="deleteHook(hook)">Delete endpoint</cyr-button>
              </div>
            </article>
          }
          <div>
            <cyr-button variant="outline" (pressed)="addingHook.set(true)">Add endpoint</cyr-button>
          </div>
        </div>
      </section>
    </div>

    <cyr-dialog width="30rem" [header]="createdKey() ? 'Copy your new key' : 'Create an API key'" [closable]="!createdKey()" [closeButtonProps]="{ disabled: saving() }" [closeOnEscape]="!saving() && !createdKey()" [dismissableMask]="!saving() && !createdKey()" [(visible)]="creating">
      @if (createdKey(); as secret) {
        <div class="grid gap-4">
          <cyr-alert severity="warn" header="This is the only time you see it" description="Store it in your server's secrets. If you lose it, revoke it and create another." />
          <div class="flex items-center gap-2">
            <code class="min-w-0 flex-1 break-all rounded-md bg-muted px-3 py-2 font-mono text-sm">{{ secret }}</code>
            <cyr-copy variant="outline" size="md" label="Copy" copiedLabel="Copied" [value]="secret" (copied)="copiedOnce.set(true)" />
          </div>
          <cyr-checkbox label="I saved the key somewhere safe" [(value)]="savedKey" />
          <div class="flex justify-end">
            <cyr-button [disabled]="!savedKey()" (pressed)="finishCreate()">Done</cyr-button>
          </div>
        </div>
      } @else {
        <form class="grid gap-4" novalidate (submit)="create($event)">
          <cyr-input-text label="Name" helpText="Where it is used, so you know what breaks if you revoke it." [formField]="keyForm.name" />
          <div class="grid gap-2">
            <span id="key-access" class="text-sm font-medium">Access</span>
            <cyr-select-button ariaLabelledBy="key-access" [allowEmpty]="false" [options]="accessOptions" [formField]="keyForm.access" />
            <p class="text-sm text-muted-foreground">{{ keyDraft().access === 'Read only' ? 'Reads tasks, projects and members. Cannot change anything.' : 'Reads and changes tasks and projects. Cannot touch billing or members.' }}</p>
          </div>
          <cyr-select label="Expires in" [options]="expiry" [formField]="keyForm.expires" />
          <div class="flex justify-end gap-2">
            <cyr-button variant="ghost" [disabled]="saving()" (pressed)="creating.set(false)">Cancel</cyr-button>
            <cyr-button type="submit" [loading]="saving()">Create key</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>

    <cyr-dialog width="32rem" header="Add endpoint" [(visible)]="addingHook">
      <form class="grid gap-4" novalidate (submit)="addHook($event)">
        <cyr-input-text label="Endpoint URL" type="url" placeholder="https://" helpText="Must use HTTPS and answer with a 2xx within 10 seconds." [formField]="hookForm.url" />
        <fieldset class="grid gap-2">
          <legend class="mb-2 text-sm font-medium">Events</legend>
          <div class="grid gap-2 sm:grid-cols-2">
            @for (event of events; track event) {
              <cyr-checkbox [value]="hookDraft().events.includes(event)" (valueChange)="toggleEvent(event, $event)"><span class="font-mono text-sm">{{ event }}</span></cyr-checkbox>
            }
          </div>
          @if (eventsError()) {
            <p class="text-sm text-destructive" role="alert">Choose at least one event.</p>
          }
        </fieldset>
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="addingHook.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Add endpoint</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class SettingsApiBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);

  protected readonly tabs = TABS;
  protected readonly key = KEY;
  protected readonly events = EVENTS;
  protected readonly expiry = EXPIRY;
  protected readonly accessOptions: Access[] = ['Read only', 'Read and write'];
  protected readonly columns: CyrTableColumn<ApiKey>[] = [
    { key: 'name', header: 'Name' },
    { key: 'access', header: 'Access' },
    { key: 'used', header: 'Last used' },
    { key: 'expires', header: 'Expires' },
    { key: 'actions', header: 'Actions', align: 'right' },
  ];

  protected readonly keys = signal<readonly ApiKey[]>(KEYS);
  protected readonly creating = signal(false);
  protected readonly saving = signal(false);
  protected readonly createdKey = signal('');
  protected readonly copiedOnce = signal(false);
  protected readonly savedKey = signal(false);
  protected readonly keyDraft = signal({ name: '', access: 'Read only' as Access, expires: '90 days' });
  protected readonly keyForm = form(this.keyDraft, (path) => {
    required(path.name, { message: 'Name the key.' });
  });

  protected readonly hooks = signal<readonly Hook[]>(HOOKS);
  protected readonly revealed = signal<ReadonlySet<number>>(new Set());
  protected readonly testing = signal(0);
  protected readonly addingHook = signal(false);
  protected readonly eventsError = signal(false);
  protected readonly hookDraft = signal({ url: '', events: [] as string[] });
  protected readonly hookForm = form(this.hookDraft, (path) => {
    required(path.url, { message: 'Enter the URL.' });
    validate(path.url, ({ value }) => (!value() || /^https:\/\/[^\s/]+\.[^\s]+$/.test(value()) ? undefined : { kind: 'https', message: 'Enter a full URL that starts with https://.' }));
  });

  private sequence = 100;

  protected openCreate(): void {
    // A key on its way, or one that was not saved yet, is shown again before starting another.
    if (!this.saving() && !this.createdKey()) {
      this.savedKey.set(false);
      this.keyDraft.set({ name: '', access: 'Read only', expires: '90 days' });
    }
    this.creating.set(true);
  }

  protected create(event: Event): void {
    event.preventDefault();
    void submit(this.keyForm, async () => {
      const { name, access, expires } = this.keyDraft();
      this.saving.set(true);
      await wait(700);
      this.saving.set(false);
      const secret = `sk_live_${randomKey()}`;
      this.keys.update((list) => [{ id: ++this.sequence, name, access, prefix: secret.slice(0, 12), created: 'Today', used: 'Never', expires: expires === 'Never' ? 'Never' : `In ${expires}` }, ...list]);
      this.createdKey.set(secret);
      // It is shown only once, so it is always shown.
      this.creating.set(true);
      return undefined;
    });
  }

  protected finishCreate(): void {
    this.creating.set(false);
    this.createdKey.set('');
  }

  protected revoke(key: ApiKey): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Revoke ${key.name}?`,
      message: `Requests with ${key.prefix}… fail from now on. It was last used ${key.used.toLowerCase()}.`,
      acceptLabel: 'Revoke key',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => {
        this.keys.update((list) => list.filter((item) => item.id !== key.id));
        this.toasts.show({ key: KEY, title: 'Key revoked', description: key.name, severity: 'success', life: 4000 });
      },
    });
  }

  protected toggle(hook: Hook, enabled: boolean): void {
    this.hooks.update((list) => list.map((item) => (item.id === hook.id ? { ...item, enabled } : item)));
  }

  protected reveal(id: number): void {
    this.revealed.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected async test(hook: Hook): Promise<void> {
    this.testing.set(hook.id);
    await wait(900);
    this.testing.set(0);
    const ok = !hook.url.includes('billing');
    const delivery: Delivery = { event: 'ping', code: ok ? 200 : 500, time: 'Just now', ms: ok ? 120 + Math.round(Math.random() * 80) : 2003 };
    this.hooks.update((list) => list.map((item) => (item.id === hook.id ? { ...item, deliveries: [delivery, ...item.deliveries].slice(0, 5) } : item)));
    this.toasts.show({
      key: KEY,
      title: ok ? 'Test delivered' : 'Test failed',
      description: ok ? `Your server answered 200 in ${delivery.ms} ms.` : 'Your server answered 500. Check its logs for the ping event.',
      severity: ok ? 'success' : 'danger',
      life: 5000,
    });
  }

  protected toggleEvent(event: string, on: boolean): void {
    this.eventsError.set(false);
    this.hookDraft.update((draft) => ({ ...draft, events: on ? [...draft.events, event] : draft.events.filter((item) => item !== event) }));
  }

  protected addHook(event: Event): void {
    event.preventDefault();
    if (!this.hookDraft().events.length) {
      this.eventsError.set(true);
    }
    void submit(this.hookForm, async () => {
      if (!this.hookDraft().events.length) {
        return undefined;
      }
      const { url, events } = this.hookDraft();
      this.hooks.update((list) => [...list, { id: ++this.sequence, url, events, enabled: true, secret: `whsec_${randomKey().slice(0, 16)}`, deliveries: [{ event: 'ping', code: 200, time: 'Just now', ms: 164 }] }]);
      this.hookDraft.set({ url: '', events: [] });
      this.addingHook.set(false);
      return undefined;
    });
  }

  protected deleteHook(hook: Hook): void {
    this.confirmation.confirm({
      key: KEY,
      header: 'Delete this endpoint?',
      message: `${hook.url} stops receiving events. Pending retries are dropped.`,
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.hooks.update((list) => list.filter((item) => item.id !== hook.id)),
    });
  }
}
