import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export type CyrAttachmentState = 'idle' | 'uploading' | 'processing' | 'error' | 'done';
export type CyrAttachmentSize = 'md' | 'sm' | 'xs';
export type CyrAttachmentOrientation = 'horizontal' | 'vertical';

/** Horizontal row of attachments that scrolls when they do not fit. */
@Component({
  selector: 'cyr-attachment-group',
  template: `<ng-content />`,
  host: { class: 'flex max-w-full gap-ui-2 overflow-x-auto pb-ui-1', role: 'list', '[attr.aria-label]': 'ariaLabel() ?? null' },
})
export class CyrAttachmentGroupComponent {
  readonly ariaLabel = input<string | undefined>(undefined);
}

/** File or image attached to a message or form, with its upload state and actions. */
@Component({
  selector: 'cyr-attachment',
  imports: [CyrBuiltinIconComponent],
  template: `
    <div [class]="rootClasses()" [attr.aria-busy]="busy()">
      <div [class]="mediaClasses()">
        @if (busy()) {
          <cyr-builtin-icon icon="spinner" [sizeClass]="size() === 'xs' ? 'size-3.5' : 'size-5'" class="animate-spin" aria-hidden="true" />
        } @else if (image() && state() !== 'error') {
          <img [src]="image()" [alt]="imageAlt()" class="size-full object-cover" />
        } @else {
          <cyr-builtin-icon [icon]="mediaIcon()" [sizeClass]="size() === 'xs' ? 'size-3.5' : 'size-5'" aria-hidden="true" />
        }
      </div>
      @if (size() !== 'xs' || orientation() === 'horizontal') {
        <div class="flex min-w-0 flex-1 flex-col">
          @if (href(); as url) {
            <a [href]="url" [attr.target]="target() ?? null" [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null" class="truncate font-medium text-foreground after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring">{{ name() }}</a>
          } @else if (interactive()) {
            <button type="button" [attr.aria-haspopup]="popup() ?? null" class="cursor-pointer truncate text-start font-medium text-foreground after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring" (click)="activate.emit()">{{ name() }}</button>
          } @else {
            <span class="truncate font-medium text-foreground">{{ name() }}</span>
          }
          @if (size() !== 'xs') {
            <span [class]="descriptionClasses()" [attr.aria-live]="state() === 'done' ? null : 'polite'">{{ statusText() }}</span>
          }
          @if (state() === 'uploading' && progress() != null && size() !== 'xs') {
            <span class="mt-ui-1 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" [attr.aria-label]="name()" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="progress()">
              <span class="block h-full rounded-full bg-primary transition-[width]" [style.width.%]="progress()"></span>
            </span>
          }
        </div>
      }
      <div [class]="orientation() === 'vertical' ? 'absolute end-ui-3 top-ui-3 z-10 flex items-center gap-0.5 rounded-md bg-background/80' : 'relative z-10 flex shrink-0 items-center gap-0.5'">
        <ng-content select="[cyrAttachmentActions]" />
        @if (state() === 'error' && retryable()) {
          <button
            type="button"
            class="inline-flex size-6 cursor-pointer select-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-label]="retryLabel()"
            (click)="retry.emit()"
          >
            <cyr-builtin-icon icon="refresh" sizeClass="size-3.5" aria-hidden="true" />
          </button>
        }
        @if (removable()) {
          <button
            type="button"
            class="inline-flex size-6 cursor-pointer select-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [attr.aria-label]="removeLabel()"
            (click)="removed.emit()"
          >
            <cyr-builtin-icon icon="times" sizeClass="size-3.5" aria-hidden="true" />
          </button>
        }
      </div>
    </div>
  `,
  host: { class: 'block shrink-0 font-theme', '[class.w-full]': 'fluid()', '[attr.role]': "group ? 'listitem' : null" },
})
export class CyrAttachmentComponent {
  readonly name = input.required<string>();
  /** Secondary text, such as the size or the type. Replaced by the state while it is not done. */
  readonly description = input<string | undefined>(undefined);
  readonly state = input<CyrAttachmentState>('done');
  /** Upload percentage (0 to 100) while uploading. */
  readonly progress = input<number | undefined>(undefined);
  /** Text of the error state. */
  readonly errorText = input<string | undefined>(undefined);
  /** Image preview; without it, the icon. */
  readonly image = input<string | undefined>(undefined);
  readonly imageAlt = input('');
  readonly icon = input('file');
  readonly size = input<CyrAttachmentSize>('md');
  readonly orientation = input<CyrAttachmentOrientation>('horizontal');
  /** Turns the whole card into a link to the file. */
  readonly href = input<string | undefined>(undefined);
  readonly target = input<string | undefined>(undefined);
  /** Turns the whole card into a button that emits activate, such as to open a preview. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** aria-haspopup of the interactive card, such as 'dialog'. */
  readonly popup = input<'dialog' | 'menu' | undefined>(undefined);
  readonly removable = input(false, { transform: booleanAttribute });
  /** Shows a retry button in the error state. */
  readonly retryable = input(false, { transform: booleanAttribute });
  /** Takes the width of its container instead of the width of its size. */
  readonly fluid = input(false, { transform: booleanAttribute });

  readonly removed = output<void>();
  readonly retry = output<void>();
  /** Emits when the interactive card is pressed. */
  readonly activate = output<void>();

  protected readonly group = inject(CyrAttachmentGroupComponent, { optional: true });
  protected readonly texts = inject(CyrI18n).texts;
  protected readonly busy = computed(() => this.state() === 'uploading' || this.state() === 'processing');

  protected readonly statusText = computed(() => {
    const common = this.texts().common;
    switch (this.state()) {
      case 'uploading':
        return this.progress() != null ? `${common.uploading} ${Math.round(this.progress()!)}%` : common.uploading;
      case 'processing':
        return common.processing;
      case 'error':
        return this.errorText() ?? common.uploadFailed;
      case 'idle':
        return this.description() ? `${common.readyToUpload} · ${this.description()}` : common.readyToUpload;
      default:
        return this.description() ?? '';
    }
  });

  protected readonly mediaIcon = computed(() => (this.state() === 'error' ? 'danger' : this.state() === 'idle' ? 'clock' : this.icon()));

  protected readonly retryLabel = computed(() => `${this.texts().common.retry}: ${this.name()}`);

  protected readonly removeLabel = computed(() => this.texts().common.removeItem.replace('{0}', this.name()));

  protected readonly rootClasses = computed(() =>
    cn(
      'relative flex rounded-lg border bg-background text-ui-sm transition-colors',
      this.state() === 'error' ? 'border-destructive/50 bg-destructive/5' : this.state() === 'idle' ? 'border-dashed border-border' : 'border-border',
      (this.href() || this.interactive()) && 'hover:bg-accent/50',
      this.orientation() === 'vertical' ? 'w-32 flex-col gap-ui-2 p-ui-2' : 'items-center gap-ui-2',
      this.orientation() === 'horizontal' && { md: 'p-ui-2', sm: 'p-ui-1.5 text-ui-xs', xs: 'px-ui-1.5 py-ui-1 text-ui-xs' }[this.size()],
      this.orientation() === 'horizontal' && (this.fluid() ? 'w-full' : { md: 'w-80', sm: 'w-64', xs: 'max-w-56' }[this.size()]),
    ),
  );

  protected readonly mediaClasses = computed(() =>
    cn(
      'relative flex shrink-0 items-center justify-center overflow-hidden rounded-md',
      this.state() === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground',
      this.orientation() === 'vertical' ? 'aspect-square w-full' : { md: 'size-10', sm: 'size-8', xs: 'size-5 rounded' }[this.size()],
    ),
  );

  protected readonly descriptionClasses = computed(() =>
    cn('truncate text-ui-xs', this.state() === 'error' ? 'text-red-700 dark:text-destructive' : 'text-muted-foreground'),
  );
}
