import { DOCUMENT } from '@angular/common';
import { Component, afterNextRender, inject, signal } from '@angular/core';
import {
  LucideArrowRight,
  LucideBell,
  LucideMail,
  LucidePlus,
  LucideSettings,
} from '@lucide/angular';
import {
  CyrAccordionComponent,
  CyrAccordionItemComponent,
  CyrAlertComponent,
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrBarChartComponent,
  CyrButtonComponent,
  CyrCardComponent,
  CyrChatComponent,
  CyrCheckboxComponent,
  CyrDatepickerComponent,
  CyrDialogComponent,
  CyrInputNumberComponent,
  CyrInputPasswordComponent,
  CyrInputTextComponent,
  CyrKbdComponent,
  CyrLineChartComponent,
  CyrMenuComponent,
  CyrMessageComponent,
  CyrPieChartComponent,
  CyrPopoverComponent,
  CyrProgressBarComponent,
  CyrRadioButtonComponent,
  CyrRadioGroupComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
  CyrSkeletonComponent,
  CyrSliderComponent,
  CyrStatCardComponent,
  CyrTabComponent,
  CyrTableCellDirective,
  CyrTableComponent,
  CyrTabsComponent,
  CyrTagComponent,
  CyrTextareaComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  CyrTooltipDirective,
  type CyrChatMessage,
  type CyrChatUser,
  type CyrMenuItem,
  type CyrTableColumn,
} from '@cyrvane/ui';
import { applyThemeFromAddress } from './theme-apply';

interface Payment {
  readonly id: string;
  readonly customer: string;
  readonly state: 'Paid' | 'Pending' | 'Failed';
  readonly amount: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

/**
 * The components together, as the theme editor shows them in its frame: every token of a theme is used by
 * at least one of them. The content is an example, in English as in the blocks.
 */
@Component({
  selector: 'app-theme-preview-page',
  imports: [
    LucideArrowRight,
    LucideBell,
    LucideMail,
    LucidePlus,
    LucideSettings,
    CyrAccordionComponent,
    CyrAccordionItemComponent,
    CyrAlertComponent,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrBarChartComponent,
    CyrButtonComponent,
    CyrCardComponent,
    CyrChatComponent,
    CyrCheckboxComponent,
    CyrDatepickerComponent,
    CyrDialogComponent,
    CyrInputNumberComponent,
    CyrInputPasswordComponent,
    CyrInputTextComponent,
    CyrKbdComponent,
    CyrLineChartComponent,
    CyrMenuComponent,
    CyrMessageComponent,
    CyrPieChartComponent,
    CyrPopoverComponent,
    CyrProgressBarComponent,
    CyrRadioButtonComponent,
    CyrRadioGroupComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CyrSkeletonComponent,
    CyrSliderComponent,
    CyrStatCardComponent,
    CyrTabComponent,
    CyrTableCellDirective,
    CyrTableComponent,
    CyrTabsComponent,
    CyrTagComponent,
    CyrTextareaComponent,
    CyrToggleSwitchComponent,
    CyrTooltipDirective,
  ],
  template: `
    <main class="min-h-dvh bg-background p-4 font-theme text-foreground sm:p-6">
      <h1 class="sr-only">Theme preview</h1>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <cyr-stat-card
          label="Revenue"
          value="$48,210"
          changeLabel="vs last month"
          [change]="12.4"
        />
        <cyr-stat-card
          label="Subscriptions"
          value="2,350"
          changeLabel="vs last month"
          [change]="4.1"
        />
        <cyr-stat-card label="Active now" value="573" changeLabel="vs last hour" [change]="-2.3" />
        <cyr-stat-card
          label="Average order"
          value="$84.60"
          changeLabel="vs last month"
          [change]="1.8"
        />
      </div>

      <div class="sheet mt-4">
        <cyr-card>
          <cyr-line-chart
            heading="Revenue and costs"
            height="14rem"
            description="Revenue grew from 31 to 48 thousand dollars while costs stayed close to 20 thousand."
            [labels]="months"
            [series]="trend"
          />
        </cyr-card>

        <cyr-card header="Buttons">
          <div class="flex flex-wrap items-center gap-2">
            <cyr-button label="Primary" />
            <cyr-button variant="secondary" label="Secondary" />
            <cyr-button variant="outline" label="Outline" />
            <cyr-button variant="ghost" label="Ghost" />
            <cyr-button variant="destructive" label="Delete" />
            <cyr-button variant="link" label="Link" />
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <cyr-button size="sm" label="Small" />
            <cyr-button label="Medium" />
            <cyr-button size="lg" label="Large" />
            <cyr-button size="icon" ariaLabel="Add"
              ><svg lucidePlus size="16" aria-hidden="true"></svg
            ></cyr-button>
            <cyr-button size="icon" variant="outline" ariaLabel="Settings"
              ><svg lucideSettings size="16" aria-hidden="true"></svg
            ></cyr-button>
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <cyr-button loading label="Saving" />
            <cyr-button disabled label="Disabled" />
            <cyr-button variant="outline"
              ><svg lucideMail size="16" aria-hidden="true"></svg>Invite</cyr-button
            >
            <cyr-button variant="secondary"
              >Next<svg lucideArrowRight size="16" aria-hidden="true"></svg
            ></cyr-button>
          </div>
        </cyr-card>

        <cyr-card header="Create an account" subheader="Use your work email to join your team.">
          <form class="grid gap-4" (submit)="$event.preventDefault()">
            <cyr-input-text fluid label="Name" placeholder="Ana Ortiz" autocomplete="off" />
            <cyr-input-text
              fluid
              type="email"
              label="Email"
              placeholder="ana@example.com"
              autocomplete="off"
            />
            <cyr-input-password fluid label="Password" autocomplete="new-password" />
            <cyr-input-text
              fluid
              label="Team code"
              value="acme"
              invalid
              invalidText="This code has expired. Ask for a new one."
              autocomplete="off"
            />
            <cyr-checkbox binary label="Send me product news" [value]="true" />
            <cyr-button fluid type="submit" label="Create account" />
          </form>
        </cyr-card>

        <cyr-card header="Payments" subheader="The last five.">
          <cyr-table #table caption="Last payments" size="sm" [columns]="columns" [rows]="payments">
            <ng-template cyrTableCell="state" [cyrTableCellOf]="table" let-row>
              <cyr-tag
                [label]="row.state"
                [severity]="
                  row.state === 'Paid' ? 'success' : row.state === 'Pending' ? 'warn' : 'danger'
                "
              />
            </ng-template>
          </cyr-table>
        </cyr-card>

        <cyr-card>
          <cyr-bar-chart
            heading="Orders by channel"
            height="13rem"
            description="Web sells the most every month, followed by the store and the phone."
            [labels]="months.slice(4)"
            [series]="channels"
          />
        </cyr-card>

        <cyr-card header="Plan" subheader="Change it whenever you want.">
          <div class="grid gap-5">
            <cyr-radio-group ariaLabel="Plan" [(value)]="plan">
              <cyr-radio-button option="starter">
                <span
                  ><span class="font-medium">Starter</span
                  ><span class="block text-ui-xs text-muted-foreground">Up to 5 people</span></span
                >
              </cyr-radio-button>
              <cyr-radio-button option="team">
                <span
                  ><span class="font-medium">Team</span
                  ><span class="block text-ui-xs text-muted-foreground"
                    >Unlimited people and roles</span
                  ></span
                >
              </cyr-radio-button>
            </cyr-radio-group>
            <cyr-select fluid label="Billing" [options]="['Monthly', 'Yearly']" value="Yearly" />
            <cyr-input-number fluid showButtons label="Seats" [min]="1" [max]="50" [value]="8" />
            <cyr-slider label="Storage" [(value)]="storage" />
            <cyr-toggle-switch label="Renew automatically" [value]="true" />
          </div>
        </cyr-card>

        <cyr-card header="Appointments">
          <cyr-datepicker inline ariaLabel="Appointment date" [(value)]="date" />
        </cyr-card>

        <cyr-card>
          <cyr-pie-chart
            heading="Traffic sources"
            height="14rem"
            [innerRadius]="0.6"
            description="Search brings 42% of the visits, followed by direct visits with 24%."
            [data]="sources"
          />
        </cyr-card>

        <cyr-card header="Over the page">
          <div class="flex flex-wrap items-center gap-2">
            <cyr-button
              variant="outline"
              ariaHaspopup="menu"
              label="Menu"
              (pressed)="menu.toggle($event)"
            />
            <cyr-menu #menu popup ariaLabel="Actions" [items]="actions" />
            <cyr-button
              variant="outline"
              ariaHaspopup="dialog"
              label="Popover"
              (pressed)="popover.toggle($event)"
            />
            <cyr-popover #popover ariaLabel="Shipping">
              <div class="w-56 text-ui">
                <p class="font-medium">Free shipping</p>
                <p class="mt-1 text-muted-foreground">
                  For orders over $50, in three to five days.
                </p>
              </div>
            </cyr-popover>
            <cyr-button
              variant="outline"
              ariaHaspopup="dialog"
              label="Dialog"
              (pressed)="dialog.set(true)"
            />
            <cyr-button variant="outline" label="Toast" (pressed)="notify()" />
            <cyr-button
              size="icon"
              variant="outline"
              ariaLabel="Notifications"
              cyrTooltip="Notifications"
              ><svg lucideBell size="16" aria-hidden="true"></svg
            ></cyr-button>
          </div>
          <cyr-dialog width="min(26rem, 92vw)" header="Delete the project?" [(visible)]="dialog">
            <p class="text-ui text-muted-foreground">
              Its files and its history are deleted for everyone. This cannot be undone.
            </p>
            <div class="mt-5 flex justify-end gap-2">
              <cyr-button variant="outline" label="Cancel" (pressed)="dialog.set(false)" />
              <cyr-button variant="destructive" label="Delete" (pressed)="dialog.set(false)" />
            </div>
          </cyr-dialog>
        </cyr-card>

        <cyr-card header="Messages">
          <div class="grid gap-3">
            <cyr-message severity="info" [animate]="false" text="A new version is ready." />
            <cyr-message severity="success" [animate]="false" text="Your changes were saved." />
            <cyr-message severity="warn" [animate]="false" text="Your trial ends in three days." />
            <cyr-message severity="danger" [animate]="false" text="The payment was declined." />
            <cyr-alert
              header="Two-step verification"
              description="Protect your account with a second step when you sign in."
            />
          </div>
        </cyr-card>

        <cyr-card header="Support" subheader="Usually answers in five minutes.">
          <cyr-chat
            class="block h-72"
            ariaLabel="Chat with support"
            currentUserId="me"
            [messages]="messages"
            [users]="users"
          />
        </cyr-card>

        <cyr-card header="Team">
          <ul class="m-0 grid list-none gap-3 p-0">
            @for (person of team; track person.name) {
              <li class="flex items-center gap-3">
                <cyr-avatar [initials]="person.initials" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-ui font-medium">{{ person.name }}</span>
                  <span class="block truncate text-ui-xs text-muted-foreground">{{
                    person.email
                  }}</span>
                </span>
                <cyr-tag severity="secondary" [label]="person.role" />
              </li>
            }
          </ul>
        </cyr-card>

        <cyr-card header="Tabs and panels">
          <cyr-tabs ariaLabel="Project">
            <cyr-tab header="Overview"
              ><p class="text-ui text-muted-foreground">
                Twelve tasks are open and three are due this week.
              </p></cyr-tab
            >
            <cyr-tab header="Files"
              ><p class="text-ui text-muted-foreground">
                Contract.pdf, Budget.xlsx and four more.
              </p></cyr-tab
            >
            <cyr-tab header="Activity"
              ><p class="text-ui text-muted-foreground">
                Ana changed the due date an hour ago.
              </p></cyr-tab
            >
          </cyr-tabs>
          <cyr-accordion class="mt-4" value="shipping">
            <cyr-accordion-item value="shipping" header="When will it arrive?"
              >In three to five working days.</cyr-accordion-item
            >
            <cyr-accordion-item value="returns" header="Can I return it?"
              >Within 30 days, at no cost.</cyr-accordion-item
            >
          </cyr-accordion>
        </cyr-card>

        <cyr-card header="Small pieces">
          <div class="grid gap-4">
            <div class="flex flex-wrap items-center gap-2">
              <cyr-badge [value]="8" />
              <cyr-badge severity="secondary" value="New" />
              <cyr-badge severity="danger" [value]="3" />
              <cyr-tag label="Design" />
              <cyr-tag severity="info" label="In review" />
              <cyr-kbd [keys]="['Ctrl', 'K']" />
            </div>
            <cyr-select-button
              ariaLabel="Period"
              [allowEmpty]="false"
              [options]="['Day', 'Week', 'Month']"
              value="Week"
            />
            <cyr-progress-bar ariaLabel="Storage used" [value]="64" />
            <div class="flex items-center gap-3">
              <cyr-skeleton shape="circle" size="2.5rem" />
              <div class="grid flex-1 gap-2">
                <cyr-skeleton width="60%" /><cyr-skeleton width="85%" />
              </div>
            </div>
            <cyr-textarea fluid label="Notes" placeholder="Anything we should know?" [rows]="3" />
            <pre
              class="m-0 overflow-x-auto rounded-md border border-border bg-muted p-ui-3 font-mono text-ui-xs text-muted-foreground"
            >
npm run build</pre>
          </div>
        </cyr-card>
      </div>
    </main>
  `,
  styles: `
    /* Cards of different heights, one under the other in as many columns as fit. */
    .sheet {
      columns: 21rem;
      column-gap: calc(var(--spacing) * 4);
    }

    .sheet > * {
      display: block;
      margin-bottom: calc(var(--spacing) * 4);
      break-inside: avoid;
    }
  `,
})
export class ThemePreviewPage {
  private readonly toasts = inject(CyrToastService);

  protected readonly months = MONTHS;
  protected readonly trend = [
    { name: 'Revenue', data: [31, 33, 32, 37, 39, 42, 44, 48] },
    { name: 'Costs', data: [19, 20, 18, 21, 20, 22, 21, 20] },
  ];
  protected readonly channels = [
    { name: 'Web', data: [420, 460, 510, 560] },
    { name: 'Store', data: [260, 240, 280, 300] },
    { name: 'Phone', data: [90, 110, 95, 120] },
  ];
  protected readonly sources = [
    { label: 'Search', value: 42 },
    { label: 'Direct', value: 24 },
    { label: 'Social', value: 18 },
    { label: 'Email', value: 11 },
    { label: 'Other', value: 5 },
  ];
  protected readonly columns: CyrTableColumn<Payment>[] = [
    { key: 'customer', header: 'Customer', sortable: true },
    { key: 'state', header: 'State' },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      value: (row) => `$${row.amount.toFixed(2)}`,
    },
  ];
  protected readonly payments: Payment[] = [
    { id: '1', customer: 'Ana Ortiz', state: 'Paid', amount: 316 },
    { id: '2', customer: 'Tomás Klein', state: 'Pending', amount: 242.5 },
    { id: '3', customer: 'Lucía Méndez', state: 'Paid', amount: 837 },
    { id: '4', customer: 'Jonas Berg', state: 'Failed', amount: 74 },
    { id: '5', customer: 'Mei Tanaka', state: 'Paid', amount: 721.9 },
  ];
  protected readonly actions: CyrMenuItem[] = [
    { label: 'Edit', icon: 'pencil' },
    { label: 'Duplicate', icon: 'copy' },
    { separator: true },
    { label: 'Share', items: [{ label: 'Copy link' }, { label: 'Send by email' }] },
    { label: 'Archive', disabled: true },
  ];
  protected readonly users: CyrChatUser[] = [
    { id: 'me', name: 'You' },
    { id: 'sofia', name: 'Sofía Reyes' },
  ];
  protected readonly messages: CyrChatMessage[] = [
    {
      id: '1',
      authorId: 'sofia',
      text: 'Hi! How can I help you today?',
      time: new Date(2026, 5, 12, 10, 2),
    },
    {
      id: '2',
      authorId: 'me',
      text: 'I would like to change the date of my order.',
      time: new Date(2026, 5, 12, 10, 3),
    },
    {
      id: '3',
      authorId: 'sofia',
      text: 'Of course. Which day suits you?',
      time: new Date(2026, 5, 12, 10, 4),
    },
  ];
  protected readonly team = [
    { name: 'Ana Ortiz', initials: 'AO', email: 'ana@example.com', role: 'Owner' },
    { name: 'Tomás Klein', initials: 'TK', email: 'tomas@example.com', role: 'Editor' },
    { name: 'Mei Tanaka', initials: 'MT', email: 'mei@example.com', role: 'Viewer' },
  ];

  protected readonly plan = signal('team');
  protected readonly storage = signal<number | [number, number]>(40);
  protected readonly date = signal<Date>(new Date());
  protected readonly dialog = signal(false);

  constructor() {
    const document = inject(DOCUMENT);
    afterNextRender(() => applyThemeFromAddress(document));
  }

  protected notify(): void {
    this.toasts.show({
      severity: 'success',
      title: 'Saved',
      description: 'Your changes are live.',
    });
  }
}
