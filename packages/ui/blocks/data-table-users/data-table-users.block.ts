import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { LucideEllipsis, LucideUserPlus, LucideX } from '@lucide/angular';
import {
  ConfirmationService,
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrDialogComponent,
  CyrInputTagsComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrProgressBarComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  type CyrTableCellEditEvent,
  type CyrTableColumn,
} from '@ui';

type Role = 'Owner' | 'Admin' | 'Editor' | 'Viewer';
type State = 'Active' | 'Invited' | 'Suspended';

interface Member {
  id: number;
  name: string;
  email: string;
  role: Role;
  state: State;
  /** Days since the last sign in; null while the invitation is pending. */
  lastSeen: number | null;
  twoFactor: boolean;
}

const SEATS = 20;
const ROLES: Role[] = ['Admin', 'Editor', 'Viewer'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MEMBERS: readonly Member[] = [
  {
    id: 1,
    name: 'Ana Ortiz',
    email: 'ana@example.com',
    role: 'Owner',
    state: 'Active',
    lastSeen: 0,
    twoFactor: true,
  },
  {
    id: 2,
    name: 'Tomás Klein',
    email: 'tomas@example.com',
    role: 'Admin',
    state: 'Active',
    lastSeen: 0,
    twoFactor: true,
  },
  {
    id: 3,
    name: 'Lucía Méndez',
    email: 'lucia@example.com',
    role: 'Editor',
    state: 'Active',
    lastSeen: 1,
    twoFactor: true,
  },
  {
    id: 4,
    name: 'Jonas Berg',
    email: 'jonas@example.com',
    role: 'Editor',
    state: 'Active',
    lastSeen: 3,
    twoFactor: false,
  },
  {
    id: 5,
    name: 'Mei Tanaka',
    email: 'mei@example.com',
    role: 'Admin',
    state: 'Active',
    lastSeen: 0,
    twoFactor: true,
  },
  {
    id: 6,
    name: 'Priya Shah',
    email: 'priya@example.com',
    role: 'Viewer',
    state: 'Active',
    lastSeen: 12,
    twoFactor: false,
  },
  {
    id: 7,
    name: 'Marco Rossi',
    email: 'marco@example.com',
    role: 'Editor',
    state: 'Suspended',
    lastSeen: 45,
    twoFactor: false,
  },
  {
    id: 8,
    name: 'Sofia Lund',
    email: 'sofia@example.com',
    role: 'Viewer',
    state: 'Invited',
    lastSeen: null,
    twoFactor: false,
  },
  {
    id: 9,
    name: 'Diego Ramos',
    email: 'diego@example.com',
    role: 'Editor',
    state: 'Active',
    lastSeen: 2,
    twoFactor: true,
  },
  {
    id: 10,
    name: 'Emma Novak',
    email: 'emma@example.com',
    role: 'Viewer',
    state: 'Invited',
    lastSeen: null,
    twoFactor: false,
  },
  {
    id: 11,
    name: 'Noah Fischer',
    email: 'noah@example.com',
    role: 'Viewer',
    state: 'Active',
    lastSeen: 6,
    twoFactor: true,
  },
];

const STATE_SEVERITY: Record<State, 'success' | 'info' | 'danger'> = {
  Active: 'success',
  Invited: 'info',
  Suspended: 'danger',
};

/**
 * The members of an account: seats in use, search and filters by role and state, roles changed in the
 * cell (the owner keeps theirs), a menu per member to resend or revoke an invitation, suspend, reactivate
 * or remove, bulk actions on the selection, and invitations by email with a role and a message.
 */
@Component({
  selector: 'app-data-table-users-block',
  imports: [
    FormField,
    LucideEllipsis,
    LucideUserPlus,
    LucideX,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDialogComponent,
    CyrInputTagsComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrProgressBarComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrTextareaComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Members</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          People with access to the Acme workspace. Click a role to change it.
        </p>
      </div>
      <cyr-button ariaHaspopup="dialog" [disabled]="freeSeats() === 0" (click)="startInvite()">
        <svg lucideUserPlus size="16" /> Invite people
      </cyr-button>
    </div>

    <div class="mt-4 max-w-md">
      <div class="flex justify-between text-sm">
        <span id="seats-label" class="font-medium">Seats</span>
        <span class="text-muted-foreground">{{ usedSeats() }} of {{ seats }} used</span>
      </div>
      <cyr-progress-bar
        class="mt-1.5"
        ariaLabelledBy="seats-label"
        [value]="(usedSeats() / seats) * 100"
        [showValue]="false"
        [valueText]="usedSeats() + ' of ' + seats + ' seats used'"
      />
    </div>

    <div class="mt-4 flex flex-wrap items-end gap-3">
      <cyr-input-text
        class="w-full sm:w-64"
        label="Search members"
        type="search"
        placeholder="Name or email"
        [debounce]="0"
        [(value)]="query"
      />
      <cyr-select class="w-full sm:w-40" label="Role" [options]="roleFilters" [(value)]="role" />
      <cyr-select-button
        ariaLabel="State"
        [allowEmpty]="false"
        [options]="states"
        [(value)]="state"
      />
    </div>

    @if (selection().length > 0) {
      <div
        class="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2"
        role="region"
        aria-label="Selected members"
      >
        <p class="me-auto text-sm font-medium">{{ selection().length }} selected</p>
        <cyr-button size="sm" outlined ariaHaspopup="menu" (pressed)="bulkRoleMenu.toggle($event)"
          >Change role</cyr-button
        >
        <cyr-button size="sm" outlined (click)="confirmSuspend(selection())">Suspend</cyr-button>
        <cyr-button size="sm" outlined (click)="confirmRemove(selection())">Remove</cyr-button>
        <cyr-button
          size="sm"
          variant="ghost"
          ariaLabel="Clear the selection"
          (click)="selection.set([])"
        >
          <svg lucideX size="14" />
        </cyr-button>
      </div>
    }

    <cyr-table
      #table
      class="mt-4"
      caption="Members"
      selectionMode="multiple"
      editMode="cell"
      minWidth="48rem"
      [columns]="columns"
      [rows]="visible()"
      [search]="query()"
      [searchKeys]="['name', 'email']"
      emptyMessage="No members match these filters."
      [(selection)]="selection"
      (cellEdit)="roleEdited($event)"
    >
      <ng-template cyrTableCell="name" [cyrTableCellOf]="table" let-member>
        <span class="flex items-center gap-3">
          <cyr-avatar size="sm" [initials]="initials(member.name)" />
          <span class="min-w-0">
            <span class="block font-medium">{{ member.name }}</span>
            <span class="block text-xs text-muted-foreground">{{ member.email }}</span>
          </span>
        </span>
      </ng-template>
      <ng-template cyrTableCell="state" [cyrTableCellOf]="table" let-member>
        <cyr-badge size="sm" [value]="member.state" [severity]="stateSeverity(member.state)" />
      </ng-template>
      <ng-template cyrTableCell="twoFactor" [cyrTableCellOf]="table" let-member>
        <span [class]="member.twoFactor ? '' : 'text-muted-foreground'">{{
          member.twoFactor ? 'On' : 'Off'
        }}</span>
      </ng-template>
      <ng-template cyrTableCell="actions" [cyrTableCellOf]="table" let-member>
        @if (member.role !== 'Owner') {
          <cyr-button
            size="icon"
            variant="ghost"
            ariaHaspopup="menu"
            [ariaLabel]="'Actions for ' + member.name"
            (pressed)="openMenu($event, member)"
          >
            <svg lucideEllipsis size="16" />
          </cyr-button>
        }
      </ng-template>
    </cyr-table>

    <cyr-menu #rowMenu popup ariaLabel="Member actions" [items]="rowItems()" />
    <cyr-menu #bulkRoleMenu popup ariaLabel="New role" [items]="bulkRoleItems" />

    <cyr-dialog width="32rem" header="Invite people" [(visible)]="inviting">
      <form class="grid gap-4" novalidate (submit)="invite($event)">
        <cyr-input-tags
          label="Email addresses"
          placeholder="Type an address and press Enter"
          addOnBlur
          fluid
          [helpText]="freeSeats() + ' seats left'"
          [formField]="draft.emails"
        />
        <cyr-select label="Role" fluid [options]="roles" [formField]="draft.role" />
        <cyr-textarea label="Message (optional)" fluid [rows]="3" [formField]="draft.message" />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="inviting.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Send invitations</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    <cyr-confirm-dialog key="data-table-users" />
    <cyr-toast key="data-table-users" />
  `,
})
export class DataTableUsersBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly rowMenu = viewChild.required<CyrMenuComponent>('rowMenu');

  readonly seats = SEATS;
  readonly roles = ROLES;
  readonly roleFilters = ['All roles', 'Owner', ...ROLES];
  readonly states = ['All', 'Active', 'Invited', 'Suspended'];

  readonly members = signal<readonly Member[]>(MEMBERS);
  readonly query = signal('');
  readonly role = signal('All roles');
  readonly state = signal('All');
  readonly selection = signal<readonly Member[]>([]);
  readonly menuMember = signal<Member | null>(null);
  readonly inviting = signal(false);
  readonly announcement = signal('');
  private sequence = 100;

  readonly columns: CyrTableColumn<Member>[] = [
    { key: 'name', header: 'Member', sortable: true },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      editor: 'select',
      editorOptions: ROLES.map((role) => ({ label: role, value: role })),
      width: '9rem',
    },
    { key: 'state', header: 'State', sortable: true, width: '8rem' },
    {
      key: 'lastSeen',
      header: 'Last active',
      value: (member) => lastSeen(member.lastSeen),
      width: '9rem',
    },
    { key: 'twoFactor', header: 'Two-factor', width: '7rem' },
    { key: 'actions', header: 'Actions', exportable: false, width: '5rem', align: 'center' },
  ];

  readonly visible = computed(() =>
    this.members().filter(
      (member) =>
        (this.role() === 'All roles' || member.role === this.role()) &&
        (this.state() === 'All' || member.state === this.state()),
    ),
  );
  readonly usedSeats = computed(
    () => this.members().filter((member) => member.state !== 'Suspended').length,
  );
  readonly freeSeats = computed(() => SEATS - this.usedSeats());

  readonly rowItems = computed(() => {
    const member = this.menuMember();
    if (member === null) {
      return [];
    }
    return [
      ...(member.state === 'Invited'
        ? [
            {
              label: 'Resend invitation',
              command: () => this.done(`Invitation sent again to ${member.email}`),
            },
            { label: 'Revoke invitation', command: () => this.confirmRemove([member], true) },
          ]
        : member.state === 'Suspended'
          ? [{ label: 'Reactivate', command: () => this.setState([member], 'Active') }]
          : [{ label: 'Suspend', command: () => this.confirmSuspend([member]) }]),
      { separator: true },
      { label: 'Remove from workspace', command: () => this.confirmRemove([member]) },
    ];
  });

  readonly bulkRoleItems = ROLES.map((role) => ({
    label: role,
    command: () => this.setRole(this.selection(), role),
  }));

  readonly model = signal({ emails: [] as string[], role: 'Editor', message: '' });
  readonly draft = form(this.model, (path) => {
    required(path.emails, { message: 'Add at least one address.' });
    validate(path.emails, ({ value }) => {
      const wrong = value().filter((email) => !EMAIL.test(email));
      if (wrong.length > 0) {
        return { kind: 'email', message: `Check ${wrong.join(', ')}.` };
      }
      const taken = value().filter((email) =>
        this.members().some((member) => member.email === email.toLowerCase()),
      );
      if (taken.length > 0) {
        return {
          kind: 'member',
          message: `${taken.join(', ')} already ${taken.length === 1 ? 'has' : 'have'} access.`,
        };
      }
      return value().length > this.freeSeats()
        ? { kind: 'seats', message: `Only ${this.freeSeats()} seats are left.` }
        : undefined;
    });
    required(path.role, { message: 'Choose a role.' });
  });

  initials(name: string): string {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2);
  }

  stateSeverity(state: State): 'success' | 'info' | 'danger' {
    return STATE_SEVERITY[state];
  }

  openMenu(event: Event, member: Member): void {
    this.menuMember.set(member);
    this.rowMenu().toggle(event);
  }

  roleEdited(event: CyrTableCellEditEvent<Member>): void {
    if (event.row.role === 'Owner') {
      this.toasts.show({
        key: 'data-table-users',
        title: 'The owner keeps their role',
        description: 'Transfer the ownership in the workspace settings first.',
        severity: 'warn',
        life: 4000,
      });
      return;
    }
    this.setRole([event.row], event.value as Role);
  }

  startInvite(): void {
    this.model.set({ emails: [], role: 'Editor', message: '' });
    this.draft().reset();
    this.inviting.set(true);
  }

  invite(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const { emails, role } = this.model();
      // The same address written in another case is one invitation.
      const addresses = [...new Set(emails.map((email) => email.toLowerCase()))];
      const invited = addresses.map((email) => ({
        id: this.sequence++,
        name: email.split('@')[0].replace(/^\w/, (letter) => letter.toUpperCase()),
        email,
        role: role as Role,
        state: 'Invited' as State,
        lastSeen: null,
        twoFactor: false,
      }));
      this.members.update((members) => [...members, ...invited]);
      this.inviting.set(false);
      this.done(`${invited.length} ${invited.length === 1 ? 'invitation' : 'invitations'} sent`);
    });
  }

  confirmSuspend(members: readonly Member[]): void {
    const targets = members.filter(
      (member) => member.role !== 'Owner' && member.state === 'Active',
    );
    if (targets.length === 0) {
      this.done('Only active members other than the owner can be suspended');
      return;
    }
    this.confirmation.confirm({
      key: 'data-table-users',
      header:
        targets.length === 1 ? `Suspend ${targets[0].name}?` : `Suspend ${targets.length} members?`,
      message:
        'They are signed out and cannot sign in until you reactivate them. Their seat is freed.',
      acceptLabel: 'Suspend',
      rejectLabel: 'Cancel',
      acceptButtonClass:
        'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => this.setState(targets, 'Suspended'),
    });
  }

  confirmRemove(members: readonly Member[], revoke = false): void {
    const targets = members.filter((member) => member.role !== 'Owner');
    if (targets.length === 0) {
      return;
    }
    const one = targets.length === 1;
    this.confirmation.confirm({
      key: 'data-table-users',
      header: revoke
        ? `Revoke the invitation to ${targets[0].email}?`
        : one
          ? `Remove ${targets[0].name}?`
          : `Remove ${targets.length} members?`,
      message: revoke
        ? 'The link in the email stops working.'
        : 'They lose access to every project. Their work stays in the workspace.',
      acceptLabel: revoke ? 'Revoke' : 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonClass:
        'bg-destructive text-white hover:bg-destructive/90 dark:bg-red-600 dark:hover:bg-red-600/90',
      accept: () => {
        const ids = new Set(targets.map((member) => member.id));
        this.members.update((all) => all.filter((member) => !ids.has(member.id)));
        this.selection.update((selected) => selected.filter((member) => !ids.has(member.id)));
        this.done(
          revoke
            ? 'Invitation revoked'
            : one
              ? `${targets[0].name} removed`
              : `${targets.length} members removed`,
        );
      },
    });
  }

  private setRole(members: readonly Member[], role: Role): void {
    const ids = new Set(
      members.filter((member) => member.role !== 'Owner').map((member) => member.id),
    );
    this.update(ids, (member) => ({ ...member, role }));
    this.done(ids.size === 1 ? `Role changed to ${role}` : `${ids.size} members are now ${role}`);
  }

  private setState(members: readonly Member[], state: State): void {
    if (state === 'Active' && this.freeSeats() < members.length) {
      this.done('There are no free seats to reactivate them');
      return;
    }
    this.update(new Set(members.map((member) => member.id)), (member) => ({ ...member, state }));
    this.done(
      members.length === 1
        ? `${members[0].name} ${state === 'Active' ? 'reactivated' : 'suspended'}`
        : `${members.length} members ${state === 'Active' ? 'reactivated' : 'suspended'}`,
    );
  }

  private update(ids: ReadonlySet<number>, change: (member: Member) => Member): void {
    this.members.update((members) =>
      members.map((member) => (ids.has(member.id) ? change(member) : member)),
    );
    this.selection.update((selected) =>
      this.members().filter((member) => selected.some((s) => s.id === member.id)),
    );
  }

  private done(message: string): void {
    this.toasts.show({ key: 'data-table-users', title: message, severity: 'success', life: 3000 });
    this.announcement.set(message);
  }
}

function lastSeen(days: number | null): string {
  if (days === null) {
    return 'Never';
  }
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
}
