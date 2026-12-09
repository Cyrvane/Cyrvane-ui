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
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200',
  info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200',
  warn: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
  danger: 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200',
  contrast: 'border-foreground bg-foreground text-background',
};

const textClass: Record<CyrMessageSeverity, string> = {
  primary: 'border-primary text-primary',
  secondary: 'border-border text-muted-foreground',
  success: 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300',
  info: 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300',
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
      <div class="cyr-message-motion" animate.enter="cyr-message-enter" animate.leave="cyr-message-leave">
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
