import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Injectable,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { type CyrStatusSeverity } from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrToastSeverity = CyrStatusSeverity;
export type CyrToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface CyrToastRequest {
  title?: string;
  description?: string;
  severity?: CyrToastSeverity;
  /** Milliseconds before it closes. 5000 by default. */
  life?: number;
  /** Stays open until it is closed. */
  sticky?: boolean;
  /** Shows the close button. True by default. */
  closable?: boolean;
  /** Built-in icon. Each severity has its own; an empty string removes it. */
  icon?: string;
  /** Sends the toast only to the cyr-toast with the same key. */
  key?: string;
  /** Free data for the #message template. */
  data?: unknown;
  /** A button in the toast, such as "Retry" or "Undo". Pressing it also closes the toast. */
  action?: CyrToastAction;
}

export interface CyrToastAction {
  label: string;
  run: () => void;
}

export interface CyrToastItem extends CyrToastRequest {
  id: string;
  /** Goes up on every `update`, so the toast restarts its time to close. */
  revision?: number;
}

export interface CyrToastMessageContext {
  $implicit: CyrToastItem;
  close: () => void;
}

/** Sends and removes toasts. */
@Injectable({ providedIn: 'root' })
export class CyrToastService {
  private readonly items = signal<readonly CyrToastItem[]>([]);
  private sequence = 0;
  readonly toasts = this.items.asReadonly();

  /** Shows a toast and returns its id. */
  show(request: CyrToastRequest): string {
    const id = `cyr-toast-${++this.sequence}`;
    this.items.update((current) => [...current, { ...request, id }]);
    return id;
  }

  dismiss(id: string): void {
    this.items.update((current) => current.filter((item) => item.id !== id));
  }

  /**
   * Changes a toast on screen in place, such as "Saving…" that turns into "Saved": no new toast
   * comes in and no other one moves. Returns false if it is no longer shown (it closed or was
   * dismissed). Its time to close starts again with the new values.
   */
  update(id: string, changes: Partial<CyrToastRequest>): boolean {
    let found = false;
    this.items.update((current) =>
      current.map((item) => {
        if (item.id !== id) {
          return item;
        }
        found = true;
        return { ...item, ...changes, id, revision: (item.revision ?? 0) + 1 };
      }),
    );
    return found;
  }

  /** Removes every toast, or only the ones with the given key. */
  clear(key?: string): void {
    this.items.update((current) => (key === undefined ? [] : current.filter((item) => item.key !== key)));
  }
}

const severityClass: Record<CyrToastSeverity, string> = {
  primary: 'border-primary/40 bg-[color-mix(in_oklab,var(--color-primary)_14%,var(--color-background))] [--ui-toast-accent:var(--color-primary)]',
  secondary: 'border-border bg-muted [--ui-toast-accent:var(--color-muted-foreground)]',
  success: 'border-green-500/40 bg-green-50 dark:bg-green-950 [--ui-toast-accent:var(--color-green-600)] dark:[--ui-toast-accent:var(--color-green-400)]',
  info: 'border-blue-500/40 bg-blue-50 dark:bg-blue-950 [--ui-toast-accent:var(--color-blue-600)] dark:[--ui-toast-accent:var(--color-blue-400)]',
  warn: 'border-amber-500/40 bg-amber-50 dark:bg-amber-950 [--ui-toast-accent:var(--color-amber-600)] dark:[--ui-toast-accent:var(--color-amber-400)]',
  danger: 'border-red-500/40 bg-red-50 dark:bg-red-950 [--ui-toast-accent:var(--color-red-600)] dark:[--ui-toast-accent:var(--color-red-400)]',
  contrast: 'border-foreground bg-foreground text-background [--ui-toast-accent:var(--color-background)]',
};

const defaultIcon: Partial<Record<CyrToastSeverity, string>> = {
  success: 'check',
  info: 'info',
  warn: 'warning',
  danger: 'danger',
};

const positionClass: Record<CyrToastPosition, string> = {
  'top-left': 'top-4 start-4 items-start',
  'top-center': 'top-4 left-1/2 -translate-x-1/2 items-center',
  'top-right': 'top-4 end-4 items-end',
  'bottom-left': 'bottom-4 start-4 items-start flex-col-reverse',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2 items-center flex-col-reverse',
  'bottom-right': 'bottom-4 end-4 items-end flex-col-reverse',
};

/** Shows the toasts sent with CyrToastService. Timers pause while the pointer or the focus is on a toast. */
@Component({
  selector: 'cyr-toast',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <section
      [class]="containerClass()"
      [attr.aria-label]="ariaLabel() ?? texts().common.notifications"
      (mouseenter)="pause()"
      (mouseleave)="resume()"
      (focusin)="pause()"
      (focusout)="resume()"
    >
      @for (toast of visibleToasts(); track toast.id) {
        <div
          [class]="toastClass(toast)"
          [attr.role]="toast.severity === 'danger' || toast.severity === 'warn' ? 'alert' : 'status'"
          aria-atomic="true"
          animate.enter="cyr-toast-enter"
          animate.leave="cyr-toast-leave"
        >
          @if (messageTemplate(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl; context: { $implicit: toast, close: closer(toast.id) }" />
          } @else {
            @if (iconFor(toast); as name) {
              <span class="mt-0.5 inline-flex shrink-0 text-(--ui-toast-accent)" aria-hidden="true">
                <cyr-builtin-icon [icon]="name" sizeClass="size-5" />
              </span>
            }
            <div class="min-w-0 flex-1">
              @if (toast.title) {
                <p class="font-semibold leading-snug">{{ toast.title }}</p>
              }
              @if (toast.description) {
                <p class="mt-0.5 leading-snug opacity-80">{{ toast.description }}</p>
              }
            </div>
          }
          @if (toast.action; as action) {
            <button
              type="button"
              class="-my-1 inline-flex h-8 shrink-0 cursor-pointer items-center rounded-md border border-current/25 px-ui-3 text-ui-sm font-medium outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
              (click)="runAction(toast.id, action)"
            >
              {{ action.label }}
            </button>
          }
          @if (toast.closable !== false) {
            <button
              type="button"
              class="-me-1 -mt-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 outline-none hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
              [attr.aria-label]="texts().common.close"
              (click)="dismiss(toast.id)"
            >
              <cyr-builtin-icon icon="times" sizeClass="size-4" />
            </button>
          }
        </div>
      }
    </section>
  `,
  host: { class: 'cyr-chrome' },
})
export class CyrToastComponent {
  readonly toastService = inject(CyrToastService);
  protected readonly texts = inject(CyrI18n).texts;
  readonly position = input<CyrToastPosition>('bottom-right');
  /** Shows only the toasts sent with this key. */
  readonly key = input<string | undefined>(undefined);
  /** Default life in milliseconds of the toasts without their own. */
  readonly life = input(5000);
  readonly ariaLabel = input<string | undefined>(undefined);
  protected readonly messageTemplate = contentChild<TemplateRef<CyrToastMessageContext>>('message');

  private readonly timers = new Map<string, { remaining: number; started: number; handle?: ReturnType<typeof setTimeout> }>();
  private readonly paused = signal(false);

  protected readonly visibleToasts = computed(() => {
    const key = this.key();
    const toasts = this.toastService.toasts().filter((toast) => toast.key === key);
    this.syncTimers(toasts);
    return toasts;
  });

  protected readonly containerClass = computed(() =>
    cn('pointer-events-none fixed z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-ui-2', positionClass[this.position()]),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer.handle)));
  }

  protected toastClass(toast: CyrToastItem): string {
    return cn(
      'pointer-events-auto flex w-full items-start gap-ui-3 rounded-lg border p-ui-4 font-theme text-ui tracking-ui text-foreground shadow-lg',
      severityClass[toast.severity ?? 'secondary'],
    );
  }

  protected iconFor(toast: CyrToastItem): string | undefined {
    if (toast.icon !== undefined) {
      return toast.icon || undefined;
    }
    return defaultIcon[toast.severity ?? 'secondary'];
  }

  protected runAction(id: string, action: CyrToastAction): void {
    this.dismiss(id);
    action.run();
  }

  protected closer(id: string): () => void {
    return () => this.dismiss(id);
  }

  dismiss(id: string): void {
    clearTimeout(this.timers.get(id)?.handle);
    this.timers.delete(id);
    this.timerRevisions.delete(id);
    this.toastService.dismiss(id);
  }

  protected pause(): void {
    this.paused.set(true);
    const now = Date.now();
    this.timers.forEach((timer) => {
      if (timer.handle !== undefined) {
        clearTimeout(timer.handle);
        timer.handle = undefined;
        timer.remaining -= now - timer.started;
      }
    });
  }

  protected resume(): void {
    this.paused.set(false);
    this.timers.forEach((timer, id) => this.start(id, timer));
  }

  /** Revision each timer was started for: an updated toast starts its time again. */
  private readonly timerRevisions = new Map<string, number>();

  private syncTimers(toasts: readonly CyrToastItem[]): void {
    for (const toast of toasts) {
      const existing = this.timers.get(toast.id);
      if (existing !== undefined && (toast.sticky || this.timerRevisions.get(toast.id) !== (toast.revision ?? 0))) {
        clearTimeout(existing.handle);
        this.timers.delete(toast.id);
      }
      if (toast.sticky || this.timers.has(toast.id)) {
        continue;
      }
      this.timerRevisions.set(toast.id, toast.revision ?? 0);
      const timer = { remaining: toast.life ?? this.life(), started: 0 } as {
        remaining: number;
        started: number;
        handle?: ReturnType<typeof setTimeout>;
      };
      this.timers.set(toast.id, timer);
      if (!this.paused()) {
        this.start(toast.id, timer);
      }
    }
  }

  private start(id: string, timer: { remaining: number; started: number; handle?: ReturnType<typeof setTimeout> }): void {
    timer.started = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), Math.max(0, timer.remaining));
  }
}
