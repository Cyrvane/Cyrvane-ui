import { Component, booleanAttribute, computed, effect, inject, input, numberAttribute, output, signal } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { type CyrStatusSeverity } from '../utils/classes';
import { CyrI18n } from '../utils/i18n';

export type CyrMessageSeverity = CyrStatusSeverity;
export type CyrMessageVariant = 'soft' | 'outlined' | 'simple';
export type CyrMessageSize = 'sm' | 'md' | 'lg';

export const cyrMessageSoftClass: Record<CyrMessageSeverity, string> = {
  primary: 'border-primary/30 bg-primary/10 text-foreground',
  secondary: 'border-border bg-secondary text-secondary-foreground',
  success: 'border-green-200 bg-green-50 text-green-900 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-200',
  info: 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200',
  warn: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
  danger: 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200',
  contrast: 'border-foreground bg-foreground text-background',
};

const textClass: Record<CyrMessageSeverity, string> = {
  primary: 'border-primary text-primary',
  secondary: 'border-border text-muted-foreground',
  success: 'border-green-600 text-green-700 dark:border-green-400 dark:text-green-300',
  info: 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300',
  warn: 'border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-300',
  danger: 'border-red-600 text-red-700 dark:border-red-400 dark:text-red-300',
  contrast: 'border-foreground text-foreground',
};

export const cyrMessageDefaultIcon: Partial<Record<CyrMessageSeverity, string>> = {
  success: 'check',
  info: 'info',
  warn: 'warning',
  danger: 'danger',
};

const sizeClass: Record<CyrMessageSize, string> = {
  sm: 'gap-ui-2 px-ui-3 py-ui-1.5 text-ui-xs',
  md: 'gap-ui-2 px-ui-3 py-ui-2 text-ui',
  lg: 'gap-ui-3 px-ui-4 py-ui-3 text-ui-base',
};

/** Inline message that gives feedback about a section or a field. */
@Component({
  selector: 'cyr-message',
  imports: [CyrBuiltinIconComponent],
  template: `
    @if (visible()) {
      <div
        class="cyr-message-motion"
        [animate.enter]="animate() ? 'cyr-message-enter' : ''"
        [animate.leave]="animate() ? 'cyr-message-leave' : ''"
      >
      <div class="min-h-0 overflow-hidden">
      <div [class]="classes()" [attr.role]="role()">
        @if (resolvedIcon(); as name) {
          <cyr-builtin-icon [icon]="name" sizeClass="size-4 shrink-0" aria-hidden="true" />
        }
        <div class="min-w-0 flex-1">
          @if (text(); as value) {
            {{ value }}
          }
          <ng-content />
        </div>
        @if (closable()) {
          <button
            type="button"
            class="-me-ui-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 outline-none hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-label]="closeAriaLabel() ?? texts().common.close"
            (click)="close()"
          >
            <cyr-builtin-icon icon="times" sizeClass="size-3.5" />
          </button>
        }
      </div>
      </div>
      </div>
    }
  `,
  host: { class: 'block cyr-chrome' },
})
export class CyrMessageComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly text = input<string | undefined>(undefined);
  readonly severity = input<CyrMessageSeverity>('info');
  readonly variant = input<CyrMessageVariant>('soft');
  readonly size = input<CyrMessageSize>('md');
  /** Built-in icon. Each severity has its own by default; an empty string removes it. */
  readonly icon = input<string | undefined>(undefined);
  readonly closable = input(false, { transform: booleanAttribute });
  readonly closeAriaLabel = input<string | undefined>(undefined);
  /** Plays the entrance and exit animations. False shows and hides the message at once, as for a notice that is part of the page. */
  readonly animate = input(true, { transform: booleanAttribute });
  /** Milliseconds after which the message closes by itself. */
  readonly life = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined || value === null || value === '' ? undefined : numberAttribute(value)),
  });
  readonly closed = output<void>();

  protected readonly visible = signal(true);
  protected readonly resolvedIcon = computed(() => {
    const icon = this.icon();
    return icon === undefined ? cyrMessageDefaultIcon[this.severity()] : icon || undefined;
  });
  /** Errors and warnings interrupt; the rest are announced politely. */
  protected readonly role = computed(() =>
    this.severity() === 'danger' || this.severity() === 'warn' ? 'alert' : 'status',
  );
  protected readonly classes = computed(() => {
    const variant = this.variant();
    const severity = this.severity();
    return cn(
      'flex items-center rounded-md font-theme font-ui tracking-ui',
      sizeClass[this.size()],
      variant === 'soft' && cn('border', cyrMessageSoftClass[severity]),
      variant === 'outlined' && cn('border bg-transparent', textClass[severity]),
      variant === 'simple' && cn('px-0 py-0', textClass[severity]),
    );
  });

  constructor() {
    effect((onCleanup) => {
      const life = this.life();
      if (life === undefined || life <= 0 || !this.visible()) {
        return;
      }
      const timer = setTimeout(() => this.close(), life);
      onCleanup(() => clearTimeout(timer));
    });
  }

  close(): void {
    this.visible.set(false);
    this.closed.emit();
  }

  /** Shows the message again after it was closed. */
  show(): void {
    this.visible.set(true);
  }
}
