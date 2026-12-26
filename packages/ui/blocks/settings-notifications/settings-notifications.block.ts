import { Component, computed, signal } from '@angular/core';
import { LucideBellOff, LucideCircleCheck, LucideLock } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrCheckboxComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrToggleSwitchComponent,
} from '@ui';

type Channel = 'email' | 'app' | 'mobile';

interface Event {
  id: string;
  name: string;
  hint: string;
  /** Channels that cannot be turned off, such as security alerts by email. */
  locked?: readonly Channel[];
}

interface Group {
  name: string;
  events: readonly Event[];
}

interface Prefs {
  channels: Record<Channel, boolean>;
  matrix: Record<string, Record<Channel, boolean>>;
  digest: string;
  quiet: boolean;
  quietFrom: string;
  quietTo: string;
  weekends: boolean;
}

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const CHANNELS: { id: Channel; name: string }[] = [
  { id: 'email', name: 'Email' },
  { id: 'app', name: 'In the app' },
  { id: 'mobile', name: 'Mobile push' },
];

const GROUPS: Group[] = [
  {
    name: 'Your work',
    events: [
      { id: 'mention', name: 'Mentions', hint: 'Someone writes @ and your name.' },
      { id: 'assigned', name: 'Assigned to you', hint: 'A task or review lands on you.' },
      { id: 'comment', name: 'Comments on your tasks', hint: 'Replies in tasks you created or follow.' },
      { id: 'due', name: 'Due soon', hint: 'A day before the due date of your tasks.' },
    ],
  },
  {
    name: 'Projects',
    events: [
      { id: 'status', name: 'Status changes', hint: 'A project you follow moves to another stage.' },
      { id: 'joined', name: 'New members', hint: 'Someone joins a project you own.' },
    ],
  },
  {
    name: 'Account',
    events: [
      { id: 'billing', name: 'Billing', hint: 'Receipts, failed payments and plan changes.' },
      { id: 'security', name: 'Security alerts', hint: 'New sign-ins and changes to your password.', locked: ['email'] },
    ],
  },
];

const on = (email: boolean, app: boolean, mobile: boolean) => ({ email, app, mobile });

const SAVED: Prefs = {
  channels: { email: true, app: true, mobile: true },
  matrix: {
    mention: on(true, true, true),
    assigned: on(true, true, true),
    comment: on(false, true, false),
    due: on(true, true, false),
    status: on(false, true, false),
    joined: on(false, true, false),
    billing: on(true, false, false),
    security: on(true, true, true),
  },
  digest: 'Daily digest',
  quiet: true,
  quietFrom: '10:00 PM',
  quietTo: '8:00 AM',
  weekends: true,
};

const HOURS = Array.from({ length: 24 }, (_, hour) => `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`);
const PAUSES = ['1 hour', 'Until tomorrow', '1 week'];

const clone = (prefs: Prefs): Prefs => JSON.parse(JSON.stringify(prefs)) as Prefs;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The notifications page of the account settings: a pause for all of them, the channels (email, in the
 * app and mobile push) turned on or off as a whole, a grid of events by channel where security alerts by
 * email cannot be turned off, how often emails arrive, quiet hours with weekends, and the same bar for
 * unsaved changes as the profile page.
 */
@Component({
  selector: 'app-settings-notifications-block',
  imports: [
    LucideBellOff,
    LucideCircleCheck,
    LucideLock,
    CyrButtonComponent,
    CyrCheckboxComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrToggleSwitchComponent,
  ],
  host: { class: 'block bg-background p-4 pb-24 text-foreground sm:p-6 sm:pb-24' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <header>
        <h2 class="text-2xl font-semibold tracking-tight">Settings</h2>
        <p class="mt-1 text-sm text-muted-foreground">Manage your account and how the workspace works for you.</p>
      </header>
      <cyr-tab-nav class="mt-6" ariaLabel="Settings">
        @for (tab of tabs; track tab) {
          <a cyrTabNavLink href="#" [active]="tab === 'Notifications'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      <div class="mt-8 flex flex-wrap items-center gap-4 rounded-lg border border-border p-4" [class.bg-muted]="pausedUntil()">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true"><svg lucideBellOff size="18" /></span>
        <div class="min-w-0 flex-1 basis-56">
          <p class="font-medium">{{ pausedUntil() ? 'Notifications paused' : 'Pause notifications' }}</p>
          <p class="mt-0.5 text-sm text-muted-foreground">{{ pausedUntil() ? 'Nothing reaches you until ' + pausedUntil() + '. Security alerts still do.' : 'Focus for a while. Everything waits in the inbox of the app.' }}</p>
        </div>
        @if (pausedUntil()) {
          <cyr-button variant="outline" (pressed)="pausedUntil.set('')">Resume</cyr-button>
        } @else {
          <div class="flex items-end gap-2">
            <cyr-select ariaLabel="Pause for" [options]="pauses" [(value)]="pauseFor" />
            <cyr-button variant="outline" (pressed)="pause()">Pause</cyr-button>
          </div>
        }
      </div>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="notify-channels">
        <div>
          <h3 id="notify-channels" class="font-semibold">Channels</h3>
          <p class="mt-1 text-sm text-muted-foreground">Turn a channel off to silence it everywhere, keeping your choices below.</p>
        </div>
        <ul class="divide-y divide-border rounded-lg border border-border">
          @for (channel of channels; track channel.id) {
            <li class="flex items-center justify-between gap-4 p-4">
              <div>
                <p class="font-medium" [id]="'channel-' + channel.id">{{ channel.name }}</p>
                <p class="mt-0.5 text-sm text-muted-foreground">{{ channelHint(channel.id) }}</p>
              </div>
              <cyr-toggle-switch [ariaLabelledBy]="'channel-' + channel.id" [value]="prefs().channels[channel.id]" (valueChange)="setChannel(channel.id, $event)" />
            </li>
          }
        </ul>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="notify-events">
        <div>
          <h3 id="notify-events" class="font-semibold">What to tell you about</h3>
          <p class="mt-1 text-sm text-muted-foreground">Choose per event where it reaches you.</p>
        </div>
        <div class="min-w-0 overflow-x-auto rounded-lg border border-border">
          <table class="w-full min-w-[34rem] text-sm">
            <caption class="sr-only">Notifications by event and channel</caption>
            @for (group of groups; track group.name) {
              <thead>
                <tr class="border-b border-border bg-muted/50">
                  <th scope="col" class="px-4 py-2.5 text-left font-semibold">{{ group.name }}</th>
                  @for (channel of channels; track channel.id) {
                    <th scope="col" class="w-28 px-2 py-2.5 text-center font-medium text-muted-foreground">{{ channel.name }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (event of group.events; track event.id) {
                  <tr class="border-b border-border last:border-b-0">
                    <th scope="row" class="px-4 py-3 text-left font-normal">
                      <span class="block font-medium">{{ event.name }}</span>
                      <span class="block text-muted-foreground">{{ event.hint }}</span>
                    </th>
                    @for (channel of channels; track channel.id) {
                      <td class="px-2 py-3 text-center">
                        @if (event.locked?.includes(channel.id)) {
                          <span class="inline-flex items-center gap-1 text-xs text-muted-foreground" [attr.aria-label]="event.name + ' by ' + channel.name + ': always on'">
                            <svg lucideLock size="12" aria-hidden="true" />Always
                          </span>
                        } @else {
                          <span class="inline-flex">
                            <cyr-checkbox
                              [ariaLabel]="event.name + ' by ' + channel.name"
                              [disabled]="!prefs().channels[channel.id]"
                              [value]="prefs().matrix[event.id][channel.id] && prefs().channels[channel.id]"
                              (valueChange)="setCell(event.id, channel.id, $event)"
                            />
                          </span>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            }
          </table>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="notify-email">
        <div>
          <h3 id="notify-email" class="font-semibold">Email frequency</h3>
          <p class="mt-1 text-sm text-muted-foreground">Security alerts and billing are always sent right away.</p>
        </div>
        <cyr-radio-group label="Email frequency" [disabled]="!prefs().channels.email" [value]="prefs().digest" (valueChange)="patch({ digest: $event })">
          @for (digest of digests; track digest.id) {
            <cyr-radio-button [option]="digest.id">
              <span>
                <span class="block font-medium">{{ digest.id }}</span>
                <span class="block text-sm text-muted-foreground">{{ digest.hint }}</span>
              </span>
            </cyr-radio-button>
          }
        </cyr-radio-group>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="notify-quiet">
        <div>
          <h3 id="notify-quiet" class="font-semibold">Quiet hours</h3>
          <p class="mt-1 text-sm text-muted-foreground">No mobile push in these hours, in your time zone (Pacific Time).</p>
        </div>
        <div class="grid gap-4 rounded-lg border border-border p-4">
          <cyr-toggle-switch label="Mute mobile push at night" [value]="prefs().quiet" (valueChange)="patch({ quiet: $event })" />
          <div class="grid gap-4 sm:grid-cols-2">
            <cyr-select label="From" [options]="hours" [disabled]="!prefs().quiet" [value]="prefs().quietFrom" (valueChange)="patch({ quietFrom: $event })" />
            <cyr-select label="To" [options]="hours" [disabled]="!prefs().quiet" [value]="prefs().quietTo" (valueChange)="patch({ quietTo: $event })" />
          </div>
          <cyr-checkbox label="Also mute all day on weekends" [disabled]="!prefs().quiet" [value]="prefs().weekends" (valueChange)="patch({ weekends: $event })" />
        </div>
      </section>
    </div>

    @if (dirty() || saved()) {
      <div class="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 backdrop-blur" role="region" aria-label="Unsaved changes">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          @if (saved() && !dirty()) {
            <p class="flex items-center gap-2 text-sm" role="status"><svg lucideCircleCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" />Changes saved</p>
          } @else {
            <p class="text-sm" role="status">You have unsaved changes</p>
            <div class="flex gap-2">
              <cyr-button variant="ghost" [disabled]="saving()" (pressed)="discard()">Discard</cyr-button>
              <cyr-button [loading]="saving()" (pressed)="save()">Save changes</cyr-button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class SettingsNotificationsBlock {
  protected readonly tabs = TABS;
  protected readonly channels = CHANNELS;
  protected readonly groups = GROUPS;
  protected readonly hours = HOURS;
  protected readonly pauses = PAUSES;
  protected readonly digests = [
    { id: 'Right away', hint: 'One email per event, as it happens.' },
    { id: 'Daily digest', hint: 'One summary every morning at 9:00 AM, only on days with news.' },
    { id: 'Weekly digest', hint: 'One summary on Monday at 9:00 AM.' },
  ];

  private readonly savedPrefs = signal<Prefs>(clone(SAVED));
  protected readonly prefs = signal<Prefs>(clone(SAVED));
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly pauseFor = signal(PAUSES[0]);
  protected readonly pausedUntil = signal('');

  protected readonly dirty = computed(() => JSON.stringify(this.prefs()) !== JSON.stringify(this.savedPrefs()));


  protected channelHint(channel: Channel): string {
    const count = Object.values(this.prefs().matrix).filter((cell) => cell[channel]).length;
    const where = { email: 'avery@example.com', app: 'The bell at the top of the app', mobile: '2 devices with the app' }[channel];
    return this.prefs().channels[channel] ? `${where} · ${count} events` : 'Off';
  }

  protected setChannel(channel: Channel, value: boolean): void {
    this.prefs.update((prefs) => ({ ...prefs, channels: { ...prefs.channels, [channel]: value } }));
  }

  protected setCell(event: string, channel: Channel, value: boolean): void {
    this.prefs.update((prefs) => ({
      ...prefs,
      matrix: { ...prefs.matrix, [event]: { ...prefs.matrix[event], [channel]: value } },
    }));
  }

  protected patch(change: Partial<Prefs>): void {
    this.prefs.update((prefs) => ({ ...prefs, ...change }));
  }

  protected pause(): void {
    const until = { '1 hour': 'in an hour', 'Until tomorrow': 'tomorrow at 8:00 AM', '1 week': 'next week' }[this.pauseFor()] ?? 'later';
    this.pausedUntil.set(until);
  }

  protected discard(): void {
    this.prefs.set(clone(this.savedPrefs()));
  }

  protected async save(): Promise<void> {
    // What is on the screen now; a change made while it is saved stays unsaved.
    const prefs = clone(this.prefs());
    this.saving.set(true);
    await wait(700);
    this.savedPrefs.set(prefs);
    this.saving.set(false);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }
}
