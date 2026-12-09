import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { buttonVariants } from '../button/button.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrCopyVariant = 'ghost' | 'outline' | 'secondary';
export type CyrCopySize = 'sm' | 'md';

/** Button that copies a text to the clipboard and confirms it with an icon and an announcement. */
@Component({
  selector: 'cyr-copy',
  imports: [CyrBuiltinIconComponent],
  template: `
    <button
      type="button"
      [class]="classes()"
      [disabled]="disabled()"
      [attr.aria-label]="label() ? null : (ariaLabel() ?? texts().common.copy)"
      (click)="copy()"
    >
      <cyr-builtin-icon [icon]="state() === 'copied' ? 'check' : 'copy'" [sizeClass]="size() === 'sm' ? 'size-3.5' : 'size-4'" aria-hidden="true" />
      @if (label(); as text) {
        <span>{{ state() === 'copied' ? (copiedLabel() ?? texts().common.copied) : text }}</span>
      }
    </button>
    <span class="sr-only" aria-live="polite">{{ announcement() }}</span>
  `,
  host: { class: 'inline-flex' },
})
export class CyrCopyComponent {
  readonly value = input.required<string>();
  /** Visible text; without it the button shows only the icon. */
  readonly label = input<string | undefined>(undefined);
  readonly copiedLabel = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly variant = input<CyrCopyVariant>('ghost');
  readonly size = input<CyrCopySize>('sm');
  readonly disabled = input(false);
  /** Time in ms that the confirmation stays. */
  readonly resetDelay = input(2000);

  readonly copied = output<string>();
  readonly copyError = output<unknown>();

  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  protected readonly state = signal<'idle' | 'copied' | 'error'>('idle');
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly announcement = computed(() =>
    this.state() === 'copied' ? this.texts().common.copied : this.state() === 'error' ? this.texts().common.copyFailed : '',
  );

  protected readonly classes = computed(() =>
    cn(
      buttonVariants({ variant: this.variant() }),
      this.label() == null
        ? this.size() === 'sm' ? 'size-7 p-0' : 'size-ui-control-md p-0'
        : this.size() === 'sm' ? 'h-7 px-ui-2 text-ui-xs' : 'h-ui-control-md px-ui-3',
      this.state() === 'copied' && 'text-emerald-600 dark:text-emerald-400',
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Copies the value now. */
  async copy(): Promise<void> {
    const value = this.value();
    try {
      await this.document.defaultView?.navigator.clipboard.writeText(value);
      this.state.set('copied');
      this.copied.emit(value);
    } catch (error) {
      this.state.set('error');
      this.copyError.emit(error);
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), this.resetDelay());
  }
}
