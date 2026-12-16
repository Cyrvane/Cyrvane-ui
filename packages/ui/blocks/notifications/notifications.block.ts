import { Component, computed, signal } from '@angular/core';
import { LucideCheck, LucideCheckCheck, LucideMail, LucideMailOpen, LucideSettings } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrEmptyStateComponent,
  CyrNotificationCenterComponent,
  CyrSelectButtonComponent,
  CyrTextareaComponent,
  type CyrNotification,
} from '@ui';

type Kind = 'mention' | 'request' | 'update' | 'system';

interface Item {
  id: string;
  kind: Kind;
  actor: string;
  action: string;
  target: string;
  quote?: string;
  minutes: number;
  read: boolean;
  /** For requests and mentions, what the person already did. */
  done?: string;
}

const ITEMS: Item[] = [
  { id: 'n1', kind: 'mention', actor: 'Priya Nair', action: 'mentioned you in', target: 'Homepage redesign', quote: '@Avery can you check the new hero copy before Friday?', minutes: 4, read: false },
  { id: 'n2', kind: 'request', actor: 'Tomás Ortega', action: 'asked to join', target: 'Finance reports', minutes: 38, read: false },
  { id: 'n3', kind: 'update', actor: 'Jordan Blake', action: 'moved', target: 'Billing page polish to Done', minutes: 95, read: false },
  { id: 'n4', kind: 'system', actor: 'Workspace', action: 'Your export is ready:', target: 'Customers report (2,410 rows)', minutes: 180, read: true },
  { id: 'n5', kind: 'mention', actor: 'Mei Tanaka', action: 'replied to you in', target: 'Onboarding emails', quote: 'Agreed, the second version reads better. Shipping it.', minutes: 60 * 20, read: true },
  { id: 'n6', kind: 'request', actor: 'Sam Okafor', action: 'requested a review of', target: 'Pricing page copy', minutes: 60 * 26, read: false },
  { id: 'n7', kind: 'update', actor: 'Priya Nair', action: 'assigned you', target: 'Accessibility audit', minutes: 60 * 30, read: true },
  { id: 'n8', kind: 'system', actor: 'Workspace', action: 'Your plan renews on', target: 'January 1', minutes: 60 * 72, read: true },
];

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'mention', label: 'Mentions' },
  { value: 'request', label: 'Requests' },
];

/**
 * A notifications page: grouped by day, filtered by unread, mentions or requests with their counts,
 * requests answered in place, mentions replied to without leaving, read on open and marked unread
 * again, everything marked as read at once, and the bell of the header kept in step with the page.
 */
@Component({
  selector: 'app-notifications-block',
  imports: [LucideCheck, LucideCheckCheck, LucideMail, LucideMailOpen, LucideSettings, CyrAvatarComponent, CyrButtonComponent, CyrEmptyStateComponent, CyrNotificationCenterComponent, CyrSelectButtonComponent, CyrTextareaComponent],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto grid w-full max-w-3xl gap-4">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-2xl font-semibold tracking-tight">Notifications</h2>
        <div class="flex items-center gap-1">
          <cyr-button variant="ghost" [disabled]="!unreadCount()" (pressed)="markAll()"><svg lucideCheckCheck size="16" aria-hidden="true" />Mark all as read</cyr-button>
          <cyr-button size="icon" variant="ghost" ariaLabel="Notification settings"><svg lucideSettings size="16" /></cyr-button>
          <cyr-notification-center [notifications]="bell()" (notificationsChange)="syncFromBell($event)" (itemClick)="openById($event.id)" />
        </div>
      </header>

      <cyr-select-button class="block max-w-full overflow-x-auto" ariaLabel="Show" [allowEmpty]="false" optionLabel="label" optionValue="value" [options]="filterOptions()" [value]="filter()" (valueChange)="setFilter($event)" />

      <div class="min-h-[28rem]">
        @for (group of groups(); track group.name) {
          <section class="mb-6" [attr.aria-labelledby]="'group-' + group.name">
            <h3 [id]="'group-' + group.name" class="mb-2 text-sm font-semibold text-muted-foreground">{{ group.name }}</h3>
            <ul class="divide-y divide-border overflow-hidden rounded-xl border border-border">
              @for (item of group.items; track item.id) {
                <li class="relative flex gap-3 p-4" [class.bg-primary/5]="!item.read">
                  <cyr-avatar size="sm" [initials]="initials(item.actor)" />
                  <div class="grid min-w-0 flex-1 gap-2">
                    <div class="flex items-start justify-between gap-3">
                      <p class="text-sm">
                        @if (!item.read) { <span class="sr-only">Unread: </span> }
                        <span class="font-medium">{{ item.actor }}</span> {{ item.action }} <span class="font-medium">{{ item.target }}</span>
                        <span class="block text-xs text-muted-foreground">{{ ago(item.minutes) }}</span>
                      </p>
                      <div class="flex shrink-0 items-center gap-1">
                        @if (!item.read) { <span class="size-2 rounded-full bg-primary" aria-hidden="true"></span> }
                        <cyr-button size="icon" variant="ghost" [ariaLabel]="(item.read ? 'Mark as unread: ' : 'Mark as read: ') + item.target" (pressed)="toggleRead(item.id)">
                          @if (item.read) { <svg lucideMail size="16" /> } @else { <svg lucideMailOpen size="16" /> }
                        </cyr-button>
                      </div>
                    </div>
                    @if (item.quote) {
                      <p class="rounded-md border-l-2 border-border bg-muted px-3 py-2 text-sm">{{ item.quote }}</p>
                    }
                    @if (item.done) {
                      <p class="flex items-center gap-1.5 text-sm text-muted-foreground"><svg lucideCheck size="14" aria-hidden="true" />{{ item.done }}</p>
                    } @else if (item.kind === 'request') {
                      <div class="flex gap-2">
                        <cyr-button size="sm" (pressed)="answer(item.id, 'Approved')">Approve</cyr-button>
                        <cyr-button size="sm" variant="outline" (pressed)="answer(item.id, 'Declined')">Decline</cyr-button>
                      </div>
                    } @else if (item.kind === 'mention') {
                      @if (replying() === item.id) {
                        <form class="grid gap-2" novalidate (submit)="reply($event, item.id)">
                          <cyr-textarea [ariaLabel]="'Reply to ' + item.actor" [rows]="2" [autofocus]="true" [(value)]="draft" />
                          <div class="flex gap-2">
                            <cyr-button type="submit" size="sm" [disabled]="!draft().trim()">Send reply</cyr-button>
                            <cyr-button size="sm" variant="ghost" (pressed)="replying.set(null)">Cancel</cyr-button>
                          </div>
                        </form>
                      } @else {
                        <div><cyr-button size="sm" variant="outline" (pressed)="startReply(item.id)">Reply</cyr-button></div>
                      }
                    }
                  </div>
                </li>
              }
            </ul>
          </section>
        } @empty {
          <cyr-empty-state icon="bell" [header]="filter() === 'unread' ? 'You are all caught up' : 'Nothing here yet'" description="New notifications show up here and in the bell." />
        }
      </div>
    </div>
  `,
})
export class NotificationsBlock {
  protected readonly items = signal<readonly Item[]>(ITEMS);
  private readonly filterValue = signal('all');
  /** Items read while the Unread filter is on stay in view until the filter changes, so nothing jumps away mid-action. */
  private readonly kept = signal<ReadonlySet<string>>(new Set());
  protected readonly filter = computed(() => this.filterValue());
  protected readonly replying = signal<string | null>(null);
  protected readonly draft = signal('');

  protected readonly unreadCount = computed(() => this.items().filter((item) => !item.read).length);

  protected readonly filterOptions = computed(() =>
    FILTERS.map((option) => {
      const count = option.value === 'all' ? 0 : this.items().filter((item) => this.matches(item, option.value) && !item.read).length;
      return { value: option.value, label: count ? `${option.label} ${count}` : option.label };
    }),
  );

  protected readonly groups = computed(() => {
    const list = this.items().filter((item) => this.matches(item, this.filter()));
    const groups = [
      { name: 'Today', items: list.filter((item) => item.minutes < 60 * 12) },
      { name: 'Yesterday', items: list.filter((item) => item.minutes >= 60 * 12 && item.minutes < 60 * 36) },
      { name: 'Earlier', items: list.filter((item) => item.minutes >= 60 * 36) },
    ];
    return groups.filter((group) => group.items.length);
  });

  /** The same list in the shape of the bell in the header. */
  protected readonly bell = computed<CyrNotification[]>(() =>
    this.items().map((item) => ({
      id: item.id,
      title: `${item.actor} ${item.action} ${item.target}`,
      body: item.quote,
      date: new Date(Date.now() - item.minutes * 60_000),
      read: item.read,
      icon: item.kind === 'mention' ? 'user' : item.kind === 'request' ? 'question' : item.kind === 'system' ? 'info' : 'check',
    })),
  );

  protected initials(name: string): string {
    return name === 'Workspace' ? 'W' : name.split(' ').map((part) => part[0]).join('');
  }

  protected ago(minutes: number): string {
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
    return `${Math.round(minutes / 1440)} days ago`;
  }

  protected toggleRead(id: string): void {
    this.update(id, (item) => ({ read: !item.read }));
  }

  protected markAll(): void {
    this.items.update((list) => list.map((item) => ({ ...item, read: true })));
  }

  protected answer(id: string, result: 'Approved' | 'Declined'): void {
    this.update(id, (item) => ({ read: true, done: `${result}. ${item.actor} was told.` }));
  }

  protected startReply(id: string): void {
    this.draft.set('');
    this.replying.set(id);
  }

  protected reply(event: Event, id: string): void {
    event.preventDefault();
    this.update(id, () => ({ read: true, done: 'You replied in the thread.' }));
    this.replying.set(null);
  }

  protected openById(id: string): void {
    this.setFilter('all');
    this.update(id, () => ({ read: true }));
  }

  protected syncFromBell(list: readonly CyrNotification[]): void {
    const state = new Map(list.map((item) => [item.id, item.read]));
    this.items.update((items) => items.filter((item) => state.has(item.id)).map((item) => ({ ...item, read: !!state.get(item.id) })));
  }

  private matches(item: Item, filter: string): boolean {
    if (filter === 'unread') return !item.read || this.kept().has(item.id);
    if (filter === 'mention' || filter === 'request') return item.kind === filter;
    return true;
  }

  protected setFilter(value: string): void {
    this.kept.set(new Set());
    this.filterValue.set(value);
  }

  private update(id: string, change: (item: Item) => Partial<Item>): void {
    if (this.filterValue() === 'unread') this.kept.update((set) => new Set(set).add(id));
    this.items.update((list) => list.map((item) => (item.id === id ? { ...item, ...change(item) } : item)));
  }
}
