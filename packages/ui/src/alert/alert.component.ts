import { Component, booleanAttribute, computed, inject, input, numberAttribute, output, signal } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrMessageDefaultIcon, cyrMessageSoftClass, type CyrMessageSeverity } from '../message/message.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrAlertVariant = 'soft' | 'accent';

const accentClass: Record<CyrMessageSeverity, string> = {
  primary: 'border-s-primary',
  secondary: 'border-s-muted-foreground',
  success: 'border-s-emerald-600 dark:border-s-emerald-400',
  info: 'border-s-sky-600 dark:border-s-sky-400',
  warn: 'border-s-amber-500 dark:border-s-amber-400',
  danger: 'border-s-red-600 dark:border-s-red-400',
  contrast: 'border-s-foreground',
};

/**
 * Callout with a title, a description and actions, for news that concerns a whole page or
 * section. It shares the colors of `cyr-message`, which is the one-line version.
 */
@Component({
  selector: 'cyr-alert',
  imports: [CyrBuiltinIconComponent],
  template: `
    @if (visible()) {
      <div class="cyr-message-motion" animate.enter="cyr-message-enter" animate.leave="cyr-message-leave">
        <div class="min-h-0 overflow-hidden">
          <div [class]="classes()" [attr.role]="role()">
            @if (resolvedIcon(); as name) {
              <cyr-builtin-icon [icon]="name" sizeClass="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            }
            <div class="min-w-0 flex-1">
              @if (header()) {
                <div role="heading" [attr.aria-level]="headingLevel()" class="font-semibold">{{ header() }}</div>
              }
              @if (description()) {
                <p class="m-0 mt-0.5 opacity-90">{{ description() }}</p>
              }
              <ng-content />
              <div class="mt-ui-3 flex flex-wrap gap-ui-2 empty:hidden"><ng-content select="[cyrAlertActions]" /></div>
            </div>
            @if (closable()) {
              <button
                type="button"
                class="-me-ui-1 -mt-0.5 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 outline-none hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
                [attr.aria-label]="closeAriaLabel() ?? texts().common.close"
                (click)="close()"
              >
                <cyr-builtin-icon icon="times" sizeClass="size-4" />
              </button>
            }
          </div>
        </div>
      </div>
    }
  `,
  host: { class: 'block cyr-chrome' },
})
export class CyrAlertComponent {
  protected readonly texts = inject(CyrI18n).texts;
  readonly header = input<string | undefined>(undefined);
  readonly description = input<string | undefined>(undefined);
  readonly severity = input<CyrMessageSeverity>('info');
  readonly variant = input<CyrAlertVariant>('soft');
  /** Built-in icon. Each severity has its own by default; an empty string removes it. */
  readonly icon = input<string | undefined>(undefined);
  readonly headingLevel = input(3, { transform: numberAttribute });
  readonly closable = input(false, { transform: booleanAttribute });
  readonly closeAriaLabel = input<string | undefined>(undefined);
  readonly class = input('');
  readonly closed = output<void>();

  protected readonly visible = signal(true);
  protected readonly resolvedIcon = computed(() => {
    const icon = this.icon();
    return icon === undefined ? (cyrMessageDefaultIcon[this.severity()] ?? 'info') : icon || undefined;
  });
  /** Errors and warnings interrupt; the rest are announced politely. */
  protected readonly role = computed(() =>
    this.severity() === 'danger' || this.severity() === 'warn' ? 'alert' : 'status',
  );
  protected readonly classes = computed(() =>
    cn(
      'flex items-start gap-ui-3 rounded-md border p-ui-4 font-theme text-ui tracking-ui',
      cyrMessageSoftClass[this.severity()],
      this.variant() === 'accent' && cn('border-s-4', accentClass[this.severity()]),
      this.class(),
    ),
  );

  close(): void {
    this.visible.set(false);
    this.closed.emit();
  }

  /** Shows the alert again after it was closed. */
  show(): void {
    this.visible.set(true);
  }
}
