import { Component, signal } from '@angular/core';
import { FormField, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { LucideCircleCheck, LucideUsers } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrAvatarGroupComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrLinkDirective,
  CyrTextDirective,
} from '@ui';

interface Member {
  initials: string;
  name: string;
}

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Component({
  selector: 'app-accept-invite-block',
  imports: [
    FormField,
    LucideCircleCheck,
    LucideUsers,
    CyrAvatarComponent,
    CyrAvatarGroupComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrLinkDirective,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <div class="flex items-center gap-3">
        <cyr-avatar initials="ND" size="lg" shape="square" ariaLabel="Northwind Design" />
        <div class="min-w-0">
          <h2 class="text-xl font-semibold">Join Northwind Design</h2>
          <p class="text-sm text-muted-foreground">Tomás Ruiz invited you to the workspace.</p>
        </div>
      </div>

      <div class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div class="flex items-center gap-2">
          <cyr-avatar-group aria-label="Members">
            @for (member of members; track member.initials) {
              <cyr-avatar [initials]="member.initials" [ariaLabel]="member.name" />
            }
          </cyr-avatar-group>
          <span class="inline-flex items-center gap-1 text-sm text-muted-foreground"><svg lucideUsers size="14" /> 14 members</span>
        </div>
        <span class="inline-flex items-center gap-1.5 text-sm text-muted-foreground">Your role <cyr-badge value="Editor" severity="secondary" /></span>
      </div>

      @switch (state()) {
        @case ('joined') {
          <div class="mt-6 text-center" role="status">
            <span class="mx-auto grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><svg lucideCircleCheck size="22" /></span>
            <p class="mt-3 font-medium">You are in, {{ firstName() }}.</p>
            <p class="mt-1 text-sm text-muted-foreground">The team can now see you in the members list.</p>
            <a cyrLink variant="primary" class="mt-4 inline-block text-sm" href="/workspace">Open the workspace</a>
          </div>
        }
        @case ('declined') {
          <div class="mt-6 text-center" role="status">
            <p class="font-medium">Invitation declined</p>
            <p class="mt-1 text-sm text-muted-foreground">We let Tomás know. The link stops working in 7 days.</p>
            <cyr-button class="mt-4" variant="outline" (onClick)="state.set('open')">Changed your mind?</cyr-button>
          </div>
        }
        @default {
          <form class="mt-6 grid gap-4" novalidate (submit)="accept($event)">
            <cyr-input-text label="Email" type="email" [value]="invitee" readonly fluid helpText="The invitation was sent to this address." />
            <cyr-input-text label="Full name" autocomplete="name" fluid [formField]="account.name" />
            <cyr-input-password label="Password" autocomplete="new-password" requirements fluid [formField]="account.password" />
            <cyr-button type="submit" fluid [loading]="account().submitting()">Accept and join</cyr-button>
            <cyr-button variant="ghost" fluid [loading]="declining()" (onClick)="decline()">Decline</cyr-button>
          </form>

          <p cyrText class="mt-6 text-center text-sm text-muted-foreground">
            Already have an account? <a href="/sign-in">Sign in to accept</a>
          </p>
        }
      }
    </div>
  `,
})
export class AcceptInviteBlock {
  readonly invitee = 'sofia.vidal@northwind.dev';
  readonly members: readonly Member[] = [
    { initials: 'TR', name: 'Tomás Ruiz' },
    { initials: 'AO', name: 'Ana Ortiz' },
    { initials: 'LM', name: 'Lucía Méndez' },
    { initials: 'JP', name: 'Julián Paz' },
  ];
  private readonly model = signal({ name: '', password: '' });
  readonly account = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.password, { message: 'Choose a password.' });
    minLength(path.password, 8, { message: 'Use at least 8 characters.' });
    validate(path.password, ({ value }) =>
      /\p{Ll}/u.test(value()) && /\p{Lu}/u.test(value()) && /\d/.test(value())
        ? undefined
        : { kind: 'weak', message: 'Meet every requirement of the list.' },
    );
  });
  readonly state = signal<'open' | 'joined' | 'declined'>('open');
  readonly declining = signal(false);

  firstName(): string {
    return this.model().name.trim().split(/\s+/)[0];
  }

  accept(event: Event): void {
    event.preventDefault();
    void submit(this.account, async () => {
      await wait(800);
      this.state.set('joined');
      return undefined;
    });
  }

  async decline(): Promise<void> {
    this.declining.set(true);
    await wait(600);
    this.declining.set(false);
    this.state.set('declined');
  }
}
