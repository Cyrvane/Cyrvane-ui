import { Component, effect, signal, untracked } from '@angular/core';
import { FormField, form, pattern, required, submit, validate } from '@angular/forms/signals';
import { LucideArrowLeft, LucideChevronRight, LucidePlus, LucideUsers } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrInputTextComponent,
  CyrMessageComponent,
  CyrProgressSpinnerComponent,
  CyrTextDirective,
} from '@ui';

interface Workspace {
  initials: string;
  name: string;
  members: number;
  role: string;
}

interface NewWorkspace {
  name: string;
  url: string;
}

/** Addresses already taken, as the server would know them. */
const TAKEN = ['design', 'northwind', 'support'];

/** Waits like a request to the server would. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Turns a name into the part of an address: lowercase letters, digits and dashes. */
function toAddress(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

@Component({
  selector: 'app-workspace-picker-block',
  imports: [
    FormField,
    LucideArrowLeft,
    LucideChevronRight,
    LucidePlus,
    LucideUsers,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrMessageComponent,
    CyrProgressSpinnerComponent,
    CyrTextDirective,
  ],
  host: { class: 'block bg-muted/40 px-4 py-12 sm:py-16' },
  template: `
    <div class="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
      <h2 class="text-xl font-semibold">{{ creating() ? 'Create a workspace' : 'Choose a workspace' }}</h2>
      <p cyrText class="mt-1 text-sm text-muted-foreground">
        Signed in as ana.ortiz&#64;northwind.dev. <a href="/sign-in">Not you?</a>
      </p>

      @if (opened(); as workspace) {
        <cyr-message class="mt-6" severity="success" [text]="'Opening ' + workspace.name + '.'" />
        <cyr-button class="mt-4" variant="outline" fluid (onClick)="opened.set(null)">Choose another workspace</cyr-button>
      } @else if (creating()) {
        <form class="mt-6 grid gap-4" novalidate (submit)="create($event)">
          <cyr-input-text label="Workspace name" autocomplete="organization" fluid [formField]="draft.name" />
          <cyr-input-text
            label="Address"
            fluid
            helpText="Your team opens the workspace at northwind.app/ followed by this."
            [formField]="draft.url"
          />
          <cyr-button type="submit" fluid [loading]="draft().submitting()">Create workspace</cyr-button>
          <cyr-button variant="ghost" fluid (onClick)="creating.set(false)"><svg lucideArrowLeft size="16" /> Back to workspaces</cyr-button>
        </form>
      } @else {
        <ul class="mt-6 grid gap-2" aria-label="Your workspaces">
          @for (workspace of workspaces(); track workspace.name) {
            <li>
              <button
                type="button"
                class="flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                [disabled]="opening() !== null"
                (click)="open(workspace)"
              >
                <cyr-avatar [initials]="workspace.initials" shape="square" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">{{ workspace.name }}</span>
                  <span class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <svg lucideUsers size="12" /> {{ workspace.members }} {{ workspace.members === 1 ? 'member' : 'members' }}
                  </span>
                </span>
                <cyr-badge [value]="workspace.role" severity="secondary" />
                @if (opening() === workspace.name) {
                  <cyr-progress-spinner size="sm" label="Opening" />
                } @else {
                  <svg lucideChevronRight size="16" class="text-muted-foreground" />
                }
              </button>
            </li>
          }
        </ul>

        @if (invitation()) {
          <section class="mt-4 rounded-lg border border-border bg-muted/40 p-3" aria-labelledby="workspace-invite-title">
            <div class="flex items-center gap-3">
              <cyr-avatar initials="TW" shape="square" />
              <div class="min-w-0">
                <p id="workspace-invite-title" class="text-sm font-medium">Tidewater invited you</p>
                <p class="text-xs text-muted-foreground">Julián Paz asked you to join as an editor.</p>
              </div>
            </div>
            <div class="mt-3 flex gap-2">
              <cyr-button size="sm" [loading]="joining()" (onClick)="join()">Join</cyr-button>
              <cyr-button size="sm" variant="ghost" (onClick)="invitation.set(false)">Decline</cyr-button>
            </div>
          </section>
        }

        <cyr-button class="mt-4" variant="outline" fluid (onClick)="startCreating()"><svg lucidePlus size="16" /> Create a workspace</cyr-button>
      }
    </div>
  `,
})
export class WorkspacePickerBlock {
  readonly workspaces = signal<readonly Workspace[]>([
    { initials: 'ND', name: 'Northwind Design', members: 14, role: 'Admin' },
    { initials: 'NS', name: 'Northwind Support', members: 32, role: 'Member' },
    { initials: 'AO', name: 'Ana’s sandbox', members: 1, role: 'Owner' },
  ]);
  readonly opening = signal<string | null>(null);
  readonly opened = signal<Workspace | null>(null);
  readonly invitation = signal(true);
  readonly joining = signal(false);
  readonly creating = signal(false);

  private readonly model = signal<NewWorkspace>({ name: '', url: '' });
  readonly draft = form(this.model, (path) => {
    required(path.name, { message: 'Name the workspace.' });
    required(path.url, { message: 'Choose an address.' });
    pattern(path.url, /^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'Use lowercase letters, numbers and dashes.' });
    validate(path.url, ({ value }) =>
      TAKEN.includes(value()) ? { kind: 'taken', message: 'That address is taken. Try another one.' } : undefined,
    );
  });

  constructor() {
    // The address follows the name until it is edited by hand.
    // Only the name is tracked, and the model changes only when the address does, so it never loops.
    effect(() => {
      const address = toAddress(this.draft.name().value());
      untracked(() => {
        if (this.draft.url().dirty() || this.model().url === address) return;
        this.model.update((value) => ({ ...value, url: address }));
      });
    });
  }

  async open(workspace: Workspace): Promise<void> {
    this.opening.set(workspace.name);
    await wait(700);
    this.opening.set(null);
    this.opened.set(workspace);
  }

  async join(): Promise<void> {
    this.joining.set(true);
    await wait(700);
    this.joining.set(false);
    this.invitation.set(false);
    this.workspaces.update((list) => [...list, { initials: 'TW', name: 'Tidewater', members: 9, role: 'Editor' }]);
  }

  startCreating(): void {
    this.draft().reset({ name: '', url: '' });
    this.creating.set(true);
  }

  create(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      await wait(800);
      const { name } = this.model();
      const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? '')
        .join('');
      const workspace: Workspace = { initials, name: name.trim(), members: 1, role: 'Owner' };
      this.workspaces.update((list) => [workspace, ...list]);
      this.creating.set(false);
      this.opened.set(workspace);
      return undefined;
    });
  }
}
