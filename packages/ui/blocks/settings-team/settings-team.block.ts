import { Component, computed, inject, signal } from '@angular/core';
import { LucideLink, LucideMail, LucideRefreshCw } from '@lucide/angular';
import {
  ConfirmationService,
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrCopyComponent,
  CyrInputTagsComponent,
  CyrProgressBarComponent,
  CyrSelectComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
} from '@ui';

type Role = 'Owner' | 'Admin' | 'Member' | 'Guest';

interface Member {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: string;
  you?: boolean;
}

interface Invite {
  id: number;
  email: string;
  role: Role;
  sent: string;
  expired?: boolean;
}

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const KEY = 'settings-team';
const DESTRUCTIVE = 'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90';
const SEATS = 10;
const ROLES: Role[] = ['Admin', 'Member', 'Guest'];
const ROLE_HINTS: Record<Role, string> = {
  Owner: 'Everything, including billing and deleting the workspace.',
  Admin: 'Manages members, settings and every project.',
  Member: 'Creates projects and works in the ones they join.',
  Guest: 'Sees only the projects shared with them. Does not take a seat.',
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MEMBERS: Member[] = [
  { id: 1, name: 'Avery Chen', email: 'avery@example.com', role: 'Owner', active: 'Active now', you: true },
  { id: 2, name: 'Jordan Blake', email: 'jordan@example.com', role: 'Admin', active: '5 minutes ago' },
  { id: 3, name: 'Priya Nair', email: 'priya@example.com', role: 'Member', active: '1 hour ago' },
  { id: 4, name: 'Tomás Ortega', email: 'tomas@example.com', role: 'Member', active: 'Yesterday' },
  { id: 5, name: 'Mei Tanaka', email: 'mei@example.com', role: 'Member', active: '3 days ago' },
  { id: 6, name: 'Sam Okafor', email: 'sam@partner.example.net', role: 'Guest', active: '2 weeks ago' },
];

const INVITES: Invite[] = [
  { id: 1, email: 'lena@example.com', role: 'Member', sent: 'Sent 2 days ago' },
  { id: 2, email: 'ravi@example.com', role: 'Admin', sent: 'Sent 9 days ago', expired: true },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/**
 * The team page of the account settings: seats in use, invitations by email for several people at once
 * with a role, an invite link to copy, turn off or reset, joining by company email, the members with their
 * role changed in place (the owner keeps theirs and an admin cannot be left without), pending and expired
 * invitations to resend or revoke, and removal with confirmation.
 *//**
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


@Component({
  selector: 'app-settings-team-block',
  imports: [
    LucideLink,
    LucideMail,
    LucideRefreshCw,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrCopyComponent,
    CyrInputTagsComponent,
    CyrProgressBarComponent,
    CyrSelectComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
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
          <a cyrTabNavLink href="#" [active]="tab === 'Team'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="team-invite">
        <div>
          <h3 id="team-invite" class="font-semibold">Invite people</h3>
          <p class="mt-1 text-sm text-muted-foreground">They get an email with a link that works for 7 days.</p>
        </div>
        <div class="grid gap-4">
          <div class="grid gap-2 rounded-lg border border-border p-4">
            <p class="flex flex-wrap justify-between gap-x-3 text-sm"><span id="team-seats" class="font-medium">Seats</span><span class="text-muted-foreground">{{ seatsUsed() }} of {{ seats }} used · guests are free</span></p>
            <cyr-progress-bar size="sm" ariaLabelledBy="team-seats" [showValue]="false" [value]="(seatsUsed() / seats) * 100" [severity]="seatsLeft() <= 2 ? 'warn' : 'primary'" />
          </div>
          <form class="grid gap-3" novalidate (submit)="invite($event)">
            <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-start">
              <cyr-input-tags label="Emails" placeholder="name@example.com" helpText="Press Enter or comma after each one." [invalid]="!!inviteError()" [invalidText]="inviteError()" [(value)]="emails" />
              <cyr-select label="Role" [options]="roles" [(value)]="inviteRole" />
            </div>
            <p class="text-sm text-muted-foreground">{{ roleHints[inviteRole()] }}</p>
            <div>
              <cyr-button type="submit" [disabled]="!emails().length"><svg lucideMail size="16" aria-hidden="true" />Send {{ emails().length > 1 ? emails().length + ' invitations' : 'invitation' }}</cyr-button>
            </div>
          </form>
        </div>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="team-link">
        <div>
          <h3 id="team-link" class="font-semibold">Other ways to join</h3>
          <p class="mt-1 text-sm text-muted-foreground">New people join as members and take a seat.</p>
        </div>
        <ul class="divide-y divide-border rounded-lg border border-border">
          <li class="grid grid-cols-[minmax(0,1fr)] gap-3 p-4">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p id="team-link-label" class="font-medium">Invite link</p>
                <p class="mt-0.5 text-sm text-muted-foreground">Anyone with the link can join. Reset it if it leaks.</p>
              </div>
              <cyr-toggle-switch ariaLabelledBy="team-link-label" [(value)]="linkOn" />
            </div>
            @if (linkOn()) {
              <div class="flex flex-wrap items-center gap-2">
                <code class="flex min-w-0 flex-1 items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm"><svg lucideLink size="14" class="shrink-0" aria-hidden="true" /><span class="truncate">{{ link() }}</span></code>
                <cyr-copy variant="outline" size="md" label="Copy link" copiedLabel="Copied" [value]="link()" />
                <cyr-button variant="ghost" (pressed)="resetLink()"><svg lucideRefreshCw size="16" aria-hidden="true" />Reset</cyr-button>
              </div>
            }
          </li>
          <li class="flex items-center justify-between gap-4 p-4">
            <div>
              <p id="team-domain-label" class="font-medium">Join with a company email</p>
              <p class="mt-0.5 text-sm text-muted-foreground">People who sign up with an &#64;example.com address join without an invitation.</p>
            </div>
            <cyr-toggle-switch ariaLabelledBy="team-domain-label" [(value)]="domainOn" />
          </li>
        </ul>
      </section>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="team-members">
        <div>
          <h3 id="team-members" class="font-semibold">Members</h3>
          <p class="mt-1 text-sm text-muted-foreground">{{ members().length }} people and {{ invites().length }} pending invitations.</p>
        </div>
        <div class="grid gap-6">
          <ul class="divide-y divide-border rounded-lg border border-border">
            @for (member of members(); track member.id) {
              <li class="flex flex-wrap items-center gap-4 p-4">
                <cyr-avatar [initials]="initials(member.name)" />
                <div class="min-w-0 flex-1 basis-56">
                  <p class="flex flex-wrap items-center gap-2 font-medium">{{ member.name }}
                    @if (member.you) { <cyr-badge size="sm" severity="secondary" value="You" /> }
                  </p>
                  <p class="mt-0.5 truncate text-sm text-muted-foreground">{{ member.email }} · {{ member.active }}</p>
                </div>
                <div class="flex items-center gap-2">
                  @if (member.role === 'Owner') {
                    <span class="w-36 px-3 text-sm text-muted-foreground">Owner</span>
                  } @else {
                    <cyr-select class="w-36" [ariaLabel]="'Role of ' + member.name" [options]="roles" [optionDisabled]="member.role === 'Guest' ? withoutSeat : undefined" tooltipPosition="top" [tooltip]="member.role === 'Guest' && seatsLeft() < 1 ? 'No seats left. Remove a member or add seats in Billing.' : undefined" [value]="member.role" (valueChange)="setRole(member, $event)" />
                  }
                  <cyr-button variant="ghost" [disabled]="member.role === 'Owner'" [ariaLabel]="'Remove ' + member.name" (pressed)="remove(member)">Remove</cyr-button>
                </div>
              </li>
            }
          </ul>

          @if (invites().length) {
            <div>
              <h4 class="mb-3 text-sm font-semibold">Pending invitations</h4>
              <ul class="divide-y divide-border rounded-lg border border-border">
                @for (pending of invites(); track pending.id) {
                  <li class="flex flex-wrap items-center gap-4 p-4">
                    <cyr-avatar icon="mail" [ariaLabel]="pending.email" />
                    <div class="min-w-0 flex-1 basis-56">
                      <p class="flex flex-wrap items-center gap-2 font-medium"><span class="truncate">{{ pending.email }}</span>
                        @if (pending.expired) { <cyr-badge size="sm" severity="warn" value="Expired" /> } @else { <cyr-badge size="sm" severity="info" value="Pending" /> }
                      </p>
                      <p class="mt-0.5 text-sm text-muted-foreground">{{ pending.role }} · {{ pending.sent }}</p>
                    </div>
                    <div class="flex gap-1">
                      <cyr-button variant="ghost" [ariaLabel]="'Resend the invitation to ' + pending.email" (pressed)="resend(pending)">Resend</cyr-button>
                      <cyr-button variant="ghost" [ariaLabel]="'Revoke the invitation to ' + pending.email" (pressed)="revoke(pending)">Revoke</cyr-button>
                    </div>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </section>
    </div>

    <cyr-confirm-dialog [key]="key" />
    <cyr-toast [key]="key" />
  `,
})
export class SettingsTeamBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);

  protected readonly tabs = TABS;
  protected readonly key = KEY;
  protected readonly seats = SEATS;
  protected readonly roles = ROLES;
  protected readonly roleHints = ROLE_HINTS;
  protected readonly initials = initials;

  protected readonly members = signal<readonly Member[]>(MEMBERS);
  protected readonly invites = signal<readonly Invite[]>(INVITES);
  protected readonly emails = signal<string[]>([]);
  protected readonly inviteRole = signal<Role>('Member');
  protected readonly inviteError = signal('');
  protected readonly linkOn = signal(true);
  protected readonly domainOn = signal(false);
  private readonly token = signal('k7Qm2xTa');
  private sequence = 100;

  protected readonly link = computed(() => `https://app.example.com/join/${this.token()}`);
  protected readonly seatsUsed = computed(
    () =>
      this.members().filter((member) => member.role !== 'Guest').length +
      this.invites().filter((pending) => pending.role !== 'Guest' && !pending.expired).length,
  );
  protected readonly seatsLeft = computed(() => SEATS - this.seatsUsed());
  /** Whether a role takes a seat and none is left, so a guest cannot change to it. */
  protected readonly withoutSeat = (role: Role) => role !== 'Guest' && this.seatsLeft() < 1;

  protected invite(event: Event): void {
    event.preventDefault();
    const list = [...new Set(this.emails().map((value) => value.trim().toLowerCase()))];
    const wrong = list.filter((value) => !EMAIL.test(value));
    const taken = list.filter((value) => this.members().some((member) => member.email === value) || this.invites().some((pending) => pending.email === value));
    if (wrong.length) {
      this.inviteError.set(`Check ${wrong.join(', ')}: ${wrong.length === 1 ? 'it is not' : 'they are not'} a valid email.`);
      return;
    }
    if (taken.length) {
      this.inviteError.set(`${taken.join(', ')} ${taken.length === 1 ? 'is' : 'are'} already in the team or invited.`);
      return;
    }
    if (this.inviteRole() !== 'Guest' && list.length > this.seatsLeft()) {
      this.inviteError.set(`Only ${this.seatsLeft()} seats left. Invite them as guests or add seats in Billing.`);
      return;
    }
    this.inviteError.set('');
    this.invites.update((current) => [...list.map((email) => ({ id: ++this.sequence, email, role: this.inviteRole(), sent: 'Sent just now' })), ...current]);
    this.emails.set([]);
    this.notify(list.length === 1 ? 'Invitation sent' : `${list.length} invitations sent`, `They join as ${this.inviteRole().toLowerCase()}s.`);
  }

  protected setRole(member: Member, role: Role): void {
    if (member.role === 'Guest' && !this.hasSeat(role)) return;
    this.members.update((list) => list.map((item) => (item.id === member.id ? { ...item, role } : item)));
    this.notify('Role changed', `${member.name} is ${role === 'Admin' ? 'an' : 'a'} ${role.toLowerCase()} now.`);
  }

  protected remove(member: Member): void {
    this.confirmation.confirm({
      key: KEY,
      header: `Remove ${member.name}?`,
      message: 'They lose access right away. Their tasks stay, unassigned, and their seat is freed.',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass: DESTRUCTIVE,
      accept: () => this.members.update((list) => list.filter((item) => item.id !== member.id)),
    });
  }

  protected resend(pending: Invite): void {
    // An expired invitation gave its seat back.
    if (pending.expired && !this.hasSeat(pending.role)) return;
    this.invites.update((list) => list.map((item) => (item.id === pending.id ? { ...item, sent: 'Sent just now', expired: false } : item)));
    this.notify('Invitation sent again', `The new link for ${pending.email} works for 7 days.`);
  }

  protected revoke(pending: Invite): void {
    this.invites.update((list) => list.filter((item) => item.id !== pending.id));
    this.notify('Invitation revoked', `The link sent to ${pending.email} no longer works.`);
  }

  protected resetLink(): void {
    this.confirmation.confirm({
      key: KEY,
      header: 'Reset the invite link?',
      message: 'The current link stops working. People who already joined stay.',
      acceptLabel: 'Reset link',
      rejectLabel: 'Cancel',
      accept: () => this.token.set(secureRandom(8)),
    });
  }

  private hasSeat(role: Role): boolean {
    if (!this.withoutSeat(role)) return true;
    this.toasts.show({ key: KEY, title: 'No seats left', description: 'Remove a member or add seats in Billing.', severity: 'danger', life: 5000 });
    return false;
  }

  private notify(title: string, description: string): void {
    this.toasts.show({ key: KEY, title, description, severity: 'success', life: 4000 });
  }
}
