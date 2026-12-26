import {
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrAutoResizeDirective } from '../auto-resize/auto-resize.directive';
import { CyrAttachmentComponent, CyrAttachmentGroupComponent } from '../attachment/attachment.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

/** `ready` waits for a message, `submitted` waits for the answer, `streaming` receives it. */
export type CyrPromptInputStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export interface CyrPromptInputSubmitEvent {
  text: string;
  files: readonly File[];
}

let promptInputSequence = 0;

/**
 * Message box of an assistant: a text area that grows with the text, attached files, a slot for
 * tools such as a model selector and a send button that turns into a stop button while the
 * answer streams. Enter sends and Shift+Enter starts a new line; files can also be pasted or
 * dropped on the box.
 */
@Component({
  selector: 'cyr-prompt-input',
  imports: [CyrAutoResizeDirective, CyrAttachmentComponent, CyrAttachmentGroupComponent, CyrBuiltinIconComponent],
  template: `
    <form
      [class]="boxClass()"
      (submit)="$event.preventDefault(); onAction()"
      (dragover)="onDragOver($event)"
      (dragleave)="dragging.set(false)"
      (drop)="onDrop($event)"
    >
      @if (files().length > 0) {
        <cyr-attachment-group class="px-ui-3 pt-ui-3" [ariaLabel]="texts().ai.attachments">
          @for (file of files(); track $index) {
            <cyr-attachment
              size="sm"
              removable
              [name]="file.name"
              [description]="fileSize(file)"
              [image]="previews()[$index]"
              (removed)="removeFile($index)"
            />
          }
        </cyr-attachment-group>
      }
      <textarea
        #field
        [id]="fieldId"
        rows="1"
        class="max-h-48 min-h-14 w-full resize-none bg-transparent px-ui-3 pt-ui-3 text-ui text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        [placeholder]="placeholder() ?? texts().ai.promptPlaceholder"
        [attr.aria-label]="ariaLabel() ?? placeholder() ?? texts().ai.promptPlaceholder"
        [attr.aria-describedby]="ariaDescribedBy() ?? null"
        [disabled]="disabled()"
        [value]="value()"
        [cyrAutoResize]="value()"
        (input)="value.set($any($event.target).value)"
        (keydown.enter)="onEnter($any($event))"
        (paste)="onPaste($event)"
      ></textarea>
      <div class="flex items-center gap-ui-2 px-ui-2 pb-ui-2">
        @if (attachable()) {
          <button
            type="button"
            class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="texts().ai.attach"
            [disabled]="disabled()"
            (click)="picker.click()"
          >
            <cyr-builtin-icon icon="paperclip" sizeClass="size-4" />
          </button>
          <input #picker type="file" class="hidden" tabindex="-1" aria-hidden="true" [accept]="accept() ?? ''" [multiple]="multiple()" (change)="onPick($event)" />
        }
        <div class="flex min-w-0 flex-1 items-center gap-ui-2">
          <ng-content select="[cyrPromptInputTools]" />
        </div>
        <button
          type="submit"
          [class]="actionClass()"
          [attr.aria-label]="busy() ? texts().ai.stop : texts().ai.send"
          [disabled]="actionDisabled()"
        >
          @if (status() === 'submitted') {
            <cyr-builtin-icon icon="spinner" sizeClass="size-4" />
          } @else if (status() === 'streaming') {
            <cyr-builtin-icon icon="stop" sizeClass="size-4" />
          } @else {
            <cyr-builtin-icon icon="arrow-up" sizeClass="size-4" />
          }
        </button>
      </div>
    </form>
  `,
  host: { class: 'cyr-chrome block font-theme' },
})
export class CyrPromptInputComponent {
  /** Text of the message. Supports two-way binding. */
  readonly value = model('');
  /** Attached files. Supports two-way binding. */
  readonly files = model<readonly File[]>([]);
  readonly status = input<CyrPromptInputStatus>('ready');
  readonly placeholder = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the attach button and accepts pasted and dropped files. */
  readonly attachable = input(true, { transform: booleanAttribute });
  /** File types for the picker, as in the native `accept` attribute. */
  readonly accept = input<string | undefined>(undefined);
  readonly multiple = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  /** Emits the message and its files; the box empties itself afterwards. */
  readonly submitted = output<CyrPromptInputSubmitEvent>();
  /** Emits when the stop button is pressed while the answer streams or is awaited. */
  readonly stop = output<void>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly fieldId = `cyr-prompt-input-${++promptInputSequence}`;
  protected readonly dragging = signal(false);
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  protected readonly busy = computed(() => this.status() === 'submitted' || this.status() === 'streaming');
  protected readonly canSend = computed(
    () => !this.disabled() && (this.value().trim().length > 0 || this.files().length > 0),
  );
  protected readonly actionDisabled = computed(() => (this.busy() ? this.disabled() : !this.canSend()));

  /** Object URLs for the images, revoked when the files change. */
  private urls: string[] = [];
  protected readonly previews = computed(() => {
    for (const url of this.urls) {
      URL.revokeObjectURL(url);
    }
    this.urls = [];
    return this.files().map((file) => {
      if (!file.type.startsWith('image/')) {
        return undefined;
      }
      const url = URL.createObjectURL(file);
      this.urls.push(url);
      return url;
    });
  });

  protected readonly boxClass = computed(() =>
    cn(
      'flex flex-col rounded-xl border border-input bg-background shadow-xs transition-colors focus-within:ring-2 focus-within:ring-ring',
      this.dragging() && 'border-primary bg-primary/5',
      this.disabled() && 'opacity-60',
    ),
  );

  protected readonly actionClass = computed(() =>
    cn(
      'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40',
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.urls.forEach((url) => URL.revokeObjectURL(url)));
  }

  focus(): void {
    this.field()?.nativeElement.focus();
  }

  /** Sends the message, or stops the answer while one is on its way. */
  protected onAction(): void {
    if (this.busy()) {
      this.stop.emit();
      return;
    }
    if (!this.canSend()) {
      return;
    }
    this.submitted.emit({ text: this.value().trim(), files: this.files() });
    this.value.set('');
    this.files.set([]);
    // The binding may not have rendered the typed text yet, so it would not see a change.
    const field = this.field()?.nativeElement;
    if (field) {
      field.value = '';
    }
  }

  protected onEnter(event: KeyboardEvent): void {
    // Safari reports the Enter that confirms a composition only with keyCode 229.
    if (event.shiftKey || event.isComposing || event.keyCode === 229) {
      return;
    }
    event.preventDefault();
    if (!this.busy()) {
      this.onAction();
    }
  }

  protected onPick(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.addFiles(Array.from(target.files ?? []));
    target.value = '';
    this.focus();
  }

  protected onPaste(event: ClipboardEvent): void {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length > 0 && this.attachable()) {
      event.preventDefault();
      this.addFiles(files);
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (!this.attachable() || this.disabled() || !event.dataTransfer?.types.includes('Files')) {
      return;
    }
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    this.dragging.set(false);
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!this.attachable() || this.disabled() || files.length === 0) {
      return;
    }
    event.preventDefault();
    this.addFiles(files);
  }

  protected removeFile(index: number): void {
    this.files.update((files) => files.filter((_, i) => i !== index));
    this.focus();
  }

  protected fileSize(file: File): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = file.size;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit++;
    }
    return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
  }

  private addFiles(files: File[]): void {
    const accepted = files.filter((file) => this.accepts(file));
    if (accepted.length === 0) {
      return;
    }
    this.files.update((current) => (this.multiple() ? [...current, ...accepted] : [accepted[0]]));
  }

  private accepts(file: File): boolean {
    const accept = this.accept();
    if (!accept) {
      return true;
    }
    return accept.split(',').some((rule) => {
      const pattern = rule.trim().toLowerCase();
      if (pattern.startsWith('.')) {
        return file.name.toLowerCase().endsWith(pattern);
      }
      if (pattern.endsWith('/*')) {
        return file.type.startsWith(pattern.slice(0, -1));
      }
      return file.type === pattern;
    });
  }
}

