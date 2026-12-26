import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  booleanAttribute,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrEmptyStateComponent } from '../empty-state/empty-state.component';
import { cyrIsComposing } from '../overlay/modal-stack';
import { CyrOverlayRef, cyrNextLayer } from '../overlay/overlay';
import { cyrFormatRelativeTime } from '../pipes/format.pipes';
import { cyrSoftSeverityClass, type CyrStatusSeverity } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/** One notification of the center. */
export interface CyrNotification {
  id: string;
  title: string;
  body?: string;
  /** When it happened: shown as relative time. */
  date?: Date | string | number;
  read?: boolean;
  severity?: CyrStatusSeverity;
  /** Built-in icon of the row. */
  icon?: string;
}

export interface CyrNotificationContext {
  $implicit: CyrNotification;
}

let centerSequence = 0;

/**
 * Bell button with the count of unread notifications and a panel that lists them. The list is
 * a model: marking as read and removing update it, and `itemClick` tells which one was opened.
 */
@Component({
  selector: 'cyr-notification-center',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrEmptyStateComponent],
  template: `
    <button
      #trigger
      type="button"
      class="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? panelId : null"
      [attr.aria-label]="triggerLabel()"
      (click)="toggle()"
      (keydown)="onKeydown($event)"
    >
      <cyr-builtin-icon icon="bell" sizeClass="size-5" />
      @if (unread() > 0) {
        <span class="absolute end-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive-solid px-1 text-[0.625rem] font-semibold leading-none text-destructive-foreground" aria-hidden="true">
          {{ unread() > 99 ? '99+' : unread() }}
        </span>
      }
    </button>

    <ng-template #panel>
      <div
        [id]="panelId"
        role="dialog"
        tabindex="-1"
        [attr.aria-labelledby]="panelId + '-title'"
        class="cyr-overlay-panel fixed flex max-h-[min(32rem,80vh)] w-[min(24rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-lg border border-border bg-popover font-theme text-ui text-popover-foreground shadow-lg outline-none"
        [style.z-index]="layer()"
        (keydown)="onKeydown($event)"
      >
        <div class="flex items-center gap-ui-2 border-b border-border px-ui-4 py-ui-3">
          <h2 [id]="panelId + '-title'" class="m-0 flex-1 text-ui font-semibold">{{ header() ?? texts().notificationCenter.title }}</h2>
          @if (unread() > 0) {
            <button type="button" class="cursor-pointer rounded-sm text-ui-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" (click)="markAllRead()">
              {{ texts().notificationCenter.markAllRead }}
            </button>
          }
        </div>
        @if (notifications().length === 0) {
          <cyr-empty-state size="sm" icon="bell" [header]="texts().notificationCenter.empty" [description]="texts().notificationCenter.emptyDescription" />
        } @else {
          <ul class="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
            @for (item of notifications(); track item.id) {
              <li class="group relative flex gap-ui-3 border-b border-border px-ui-4 py-ui-3 last:border-b-0" [class.bg-primary/5]="!item.read">
                @if (item.icon || item.severity) {
                  <span [class]="iconClasses(item)" aria-hidden="true">
                    <cyr-builtin-icon [icon]="item.icon ?? 'info'" sizeClass="size-4" />
                  </span>
                }
                <div class="min-w-0 flex-1">
                  <button type="button" class="block w-full cursor-pointer text-start outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring" (click)="openItem(item)">
                    @if (!item.read) {
                      <span class="sr-only">{{ texts().notificationCenter.unread }}: </span>
                    }
                    @if (itemTemplate(); as tpl) {
                      <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item }" />
                    } @else {
                      <span class="block text-ui-sm font-medium text-foreground" [class.font-semibold]="!item.read">{{ item.title }}</span>
                      @if (item.body) {
                        <span class="mt-0.5 block text-ui-sm text-muted-foreground">{{ item.body }}</span>
                      }
                    }
                  </button>
                  @if (item.date !== undefined) {
                    <span class="mt-1 block text-ui-xs text-muted-foreground">{{ relative(item.date) }}</span>
                  }
                </div>
                <div class="relative z-10 flex shrink-0 items-start gap-0.5">
                  @if (!item.read) {
                    <button type="button" [class]="actionClasses" [attr.aria-label]="texts().notificationCenter.markRead + ': ' + item.title" (click)="markRead(item)">
                      <cyr-builtin-icon icon="check" sizeClass="size-3.5" />
                    </button>
                  }
                  <button type="button" [class]="actionClasses" [attr.aria-label]="texts().notificationCenter.remove + ': ' + item.title" (click)="remove(item)">
                    <cyr-builtin-icon icon="times" sizeClass="size-3.5" />
                  </button>
                </div>
              </li>
            }
          </ul>
        }
        <ng-content select="[cyrNotificationFooter]" />
      </div>
    </ng-template>
  `,
  host: { class: 'inline-block' },
})
export class CyrNotificationCenterComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly i18n = inject(CyrI18n);
  private readonly injector = inject(Injector);

  readonly notifications = model<readonly CyrNotification[]>([]);
  /** Title of the panel. By default, "Notifications". */
  readonly header = input<string | undefined>(undefined);
  /**
   * Unread notifications in all, when the list holds only the latest ones (the rest are on the
   * server). By default, the unread ones of the list.
   */
  readonly unreadCount = input<number | undefined>(undefined);
  /** Close the panel when a notification is opened, as when it takes to another page. */
  readonly closeOnItemClick = input(false, { transform: booleanAttribute });
  /** A notification was opened. Its read state is already true. */
  readonly itemClick = output<CyrNotification>();
  readonly removed = output<CyrNotification>();
  /** A notification was marked as read with its button. */
  readonly markedRead = output<CyrNotification>();
  /** "Mark all as read" was pressed. */
  readonly markedAllRead = output<void>();

  protected readonly itemTemplate = contentChild<TemplateRef<CyrNotificationContext>>('item');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<TemplateRef<void>>('panel');

  protected readonly panelId = `cyr-notification-center-${++centerSequence}`;
  protected readonly open = signal(false);
  protected readonly layer = signal(1050);
  protected readonly unread = computed(() => this.unreadCount() ?? this.notifications().filter((item) => !item.read).length);
  protected readonly triggerLabel = computed(() => cyrFormat(this.texts().notificationCenter.trigger, this.unread()));
  protected readonly actionClasses =
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring';

  private readonly overlay = new CyrOverlayRef({
    viewContainer: inject(ViewContainerRef),
    template: () => this.panel(),
    anchor: () => this.trigger().nativeElement,
    placement: () => ({ side: 'bottom', align: 'end', gap: 6 }),
    outside: () => this.close(false),
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.overlay.detach(false));
  }

  toggle(): void {
    if (this.open()) {
      this.close(false);
      return;
    }
    this.open.set(true);
    this.layer.set(cyrNextLayer());
    const panel = this.overlay.attach();
    afterNextRender(() => (panel?.querySelector<HTMLElement>('h2 ~ button, li button, [tabindex]') ?? panel)?.focus(), { injector: this.injector });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.open() || cyrIsComposing(event)) {
      return;
    }
    // The key is for the panel: a dialog that holds it does not close too.
    event.preventDefault();
    event.stopPropagation();
    this.close(true);
  }

  close(restoreFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.overlay.detach();
    if (restoreFocus) {
      this.trigger().nativeElement.focus();
    }
  }

  markAllRead(): void {
    this.notifications.update((list) => list.map((item) => (item.read ? item : { ...item, read: true })));
    this.markedAllRead.emit();
  }

  markRead(item: CyrNotification): void {
    this.setRead(item);
    this.markedRead.emit({ ...item, read: true });
  }

  remove(item: CyrNotification): void {
    this.notifications.update((list) => list.filter((entry) => entry.id !== item.id));
    this.removed.emit(item);
    // Keep the focus inside the panel after the row goes away.
    afterNextRender(
      () => (this.overlay.element?.querySelector<HTMLElement>('li button') ?? this.overlay.element)?.focus(),
      { injector: this.injector },
    );
  }

  protected openItem(item: CyrNotification): void {
    this.setRead(item);
    this.itemClick.emit({ ...item, read: true });
    if (this.closeOnItemClick()) {
      this.close(false);
    }
  }

  private setRead(item: CyrNotification): void {
    this.notifications.update((list) => list.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)));
  }

  protected relative(date: Date | string | number): string {
    return cyrFormatRelativeTime(date, this.i18n.locale());
  }

  protected iconClasses(item: CyrNotification): string {
    return cn(
      'mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full',
      cyrSoftSeverityClass[item.severity ?? 'secondary'],
    );
  }
}
