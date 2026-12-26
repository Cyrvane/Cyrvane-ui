import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CyrButtonComponent } from '../button/button.component';
import { type ButtonProps } from '../button/button.models';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { resolveFieldLabelClass } from '../utils/field-label';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId } from '../utils/form-field';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  type FileBeforeUploadEvent,
  type FileProgressEvent,
  type FileRemoveEvent,
  type FileRemoveUploadedEvent,
  type FileSelectEvent,
  type FileSendEvent,
  type FileUploadContentTemplateContext,
  type FileUploadErrorEvent,
  type FileUploadEvent,
  type FileUploadFileLabelTemplateContext,
  type FileUploadFileTemplateContext,
  type FileUploadHandlerEvent,
  type FileUploadHeaderTemplateContext,
  type FileUploadMessage,
  type FileUploadMethod,
  type FileUploadMode,
} from './file-upload.models';

/** `true` if the file matches the `accept` attribute (extensions, `type/*` or exact MIME). */
function matchesAccept(file: File, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter((rule) => rule.length > 0);
  if (rules.length === 0) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) {
      return name.endsWith(rule);
    }
    if (rule.endsWith('/*')) {
      return type.startsWith(rule.slice(0, -1));
    }
    return type === rule;
  });
}

function sameFile(a: File, b: File): boolean {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/** Human-readable size (1024 per unit), for example `2.4 MB`. */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) {
    return '0 B';
  }
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), SIZE_UNITS.length - 1);
  const amount = bytes / 1024 ** exponent;
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: exponent === 0 ? 0 : 1 }).format(amount);
  return `${formatted} ${SIZE_UNITS[exponent]}`;
}

@Component({
  selector: 'cyr-file-upload',
  exportAs: 'cyrFileUpload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block cyr-chrome' },
  imports: [NgTemplateOutlet, CyrButtonComponent, CyrBuiltinIconComponent],
  template: `
    @if (label().length > 0) {
      <span [id]="labelId" [class]="labelClass()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</span>
    }

    <ng-template #chooseContent>
      @if (chooseIconTemplate(); as chooseTpl) {
        <ng-container *ngTemplateOutlet="chooseTpl" />
      } @else if (chooseIcon(); as chooseIcn) {
        <cyr-builtin-icon [icon]="chooseIcn" />
      }
      <span>{{ resolvedChooseLabel() }}</span>
    </ng-template>

    <ng-template #uploadContent>
      @if (uploadIconTemplate(); as uploadTpl) {
        <ng-container *ngTemplateOutlet="uploadTpl" />
      } @else if (uploadIcon(); as uploadIcn) {
        <cyr-builtin-icon [icon]="uploadIcn" />
      }
      <span>{{ resolvedUploadLabel() }}</span>
    </ng-template>

    @if (mode() === 'basic') {
      <div
        class="flex flex-wrap items-center gap-ui-3"
        role="group"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-disabled]="ariaDisabledAttr()"
      >
        <cyr-button
          [buttonProps]="chooseButtonProps()"
          [disabled]="isDisabled() || uploading()"
          (pressed)="choose()"
        >
          <ng-container *ngTemplateOutlet="chooseContent" />
        </cyr-button>
        @if (canShowUpload() && !auto() && files().length > 0) {
          <cyr-button
            [buttonProps]="uploadButtonProps()"
            [disabled]="isDisabled() || uploading()"
            [loading]="uploading()"
            (pressed)="upload()"
          >
            <ng-container *ngTemplateOutlet="uploadContent" />
          </cyr-button>
        }
        @if (showFileLabel()) {
        <span class="min-w-0 truncate text-ui text-muted-foreground">
          @if (fileLabelTemplate(); as labelTpl) {
            <ng-container *ngTemplateOutlet="labelTpl; context: fileLabelContext()" />
          } @else {
            {{ basicFileLabel() }}
          }
        </span>
        }
      </div>
      <!-- A file of another type or too large is refused here too: say why, or the pick looks ignored. -->
      @if (messages().length > 0) {
        <div role="alert" class="mt-ui-2 flex flex-col gap-ui-1 rounded-md border border-destructive/40 bg-destructive/10 p-ui-3 text-ui text-destructive">
          @for (message of messages(); track $index) {
            <p><span class="font-medium">{{ message.summary }}</span> {{ message.detail }}</p>
          }
        </div>
      }
    } @else {
      <div
        [class]="panelClass()"
        role="group"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="resolvedAriaLabelledBy()"
        [attr.aria-describedby]="resolvedAriaDescribedBy()"
        [attr.aria-invalid]="ariaInvalidAttr()"
        [attr.aria-disabled]="ariaDisabledAttr()"
        (dragenter)="onDragOver($event)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        @if (headerTemplate(); as headerTpl) {
          <ng-container *ngTemplateOutlet="headerTpl; context: headerContext()" />
        } @else {
          <div class="flex flex-wrap items-center gap-ui-2 border-b border-border p-ui-3">
            <cyr-button
              [buttonProps]="chooseButtonProps()"
              [disabled]="isDisabled() || uploading()"
              (pressed)="choose()"
            >
              <ng-container *ngTemplateOutlet="chooseContent" />
            </cyr-button>
            @if (canShowUpload()) {
              <cyr-button
                [buttonProps]="uploadButtonProps()"
                variant="outline"
                [disabled]="isDisabled() || uploading() || files().length === 0"
                [loading]="uploading()"
                (pressed)="upload()"
              >
                <ng-container *ngTemplateOutlet="uploadContent" />
              </cyr-button>
            }
            @if (showCancelButton()) {
              <cyr-button
                [buttonProps]="cancelButtonProps()"
                variant="outline"
                severity="secondary"
                [disabled]="isDisabled() || uploading() || files().length === 0"
                (pressed)="clear()"
              >
                @if (cancelIconTemplate(); as cancelTpl) {
                  <ng-container *ngTemplateOutlet="cancelTpl" />
                } @else if (cancelIcon(); as cancelIcn) {
                  <cyr-builtin-icon [icon]="cancelIcn" />
                }
                <span>{{ resolvedCancelLabel() }}</span>
              </cyr-button>
            }
            @if (toolbarTemplate(); as toolbarTpl) {
              <ng-container *ngTemplateOutlet="toolbarTpl" />
            }
          </div>
        }

        <div class="flex flex-col gap-ui-3 p-ui-4">
          @if (contentTemplate(); as contentTpl) {
            <ng-container *ngTemplateOutlet="contentTpl; context: contentContext()" />
          } @else {
            @if (uploading()) {
              <div
                class="h-2 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-valuenow]="progress()"
                [attr.aria-label]="texts().fileUpload.progress"
              >
                <div class="h-full bg-primary transition-[width]" [style.width.%]="progress()"></div>
              </div>
            }

            @if (messages().length > 0) {
              <div role="alert" class="flex flex-col gap-ui-1 rounded-md border border-destructive/40 bg-destructive/10 p-ui-3 text-ui text-destructive">
                @for (message of messages(); track $index) {
                  <p><span class="font-medium">{{ message.summary }}</span> {{ message.detail }}</p>
                }
              </div>
            }

            @if (files().length > 0) {
              <ul class="flex flex-col gap-ui-2" [attr.aria-label]="texts().fileUpload.pending">
                @for (file of files(); track $index) {
                  <li class="flex items-center gap-ui-3 text-ui">
                    @if (fileTemplate(); as fileTpl) {
                      <ng-container *ngTemplateOutlet="fileTpl; context: fileContext(file, $index)" />
                    } @else {
                      @if (previewUrl(file); as preview) {
                        <img
                          [src]="preview"
                          alt=""
                          class="shrink-0 rounded-sm object-cover"
                          [style.width.px]="previewWidth()"
                          (error)="onImageError.emit($event)"
                        />
                      }
                      <span class="flex min-w-0 flex-1 flex-col">
                        <span class="truncate text-foreground">{{ file.name }}</span>
                        <span class="text-ui-xs text-muted-foreground">{{ formatSize(file.size) }}</span>
                      </span>
                      <cyr-button
                        variant="ghost"
                        size="sm"
                        icon="times"
                        [disabled]="isDisabled() || uploading()"
                        [ariaLabel]="cyrFormat(texts().common.removeItem, file.name)"
                        (pressed)="remove($event, $index)"
                      />
                    }
                  </li>
                }
              </ul>
            }

            @if (uploadedFiles().length > 0) {
              <ul class="flex flex-col gap-ui-2" [attr.aria-label]="texts().fileUpload.completed">
                @for (file of uploadedFiles(); track $index) {
                  <li class="flex items-center gap-ui-3 text-ui">
                    <cyr-builtin-icon fallback="check" class="text-primary" />
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class="truncate text-foreground">{{ file.name }}</span>
                      <span class="text-ui-xs text-muted-foreground">{{ formatSize(file.size) }}</span>
                    </span>
                    <cyr-button
                      variant="ghost"
                      size="sm"
                      icon="times"
                      [disabled]="isDisabled()"
                      [ariaLabel]="cyrFormat(texts().common.removeItem, file.name)"
                      (pressed)="removeUploadedFile($index)"
                    />
                  </li>
                }
              </ul>
            }

            @if (files().length === 0 && uploadedFiles().length === 0) {
              @if (emptyTemplate(); as emptyTpl) {
                <ng-container *ngTemplateOutlet="emptyTpl" />
              } @else {
                <p class="text-ui text-muted-foreground">{{ texts().fileUpload.drop }}</p>
              }
            }
          }
        </div>
      </div>
    }

    <input
      #picker
      class="sr-only"
      type="file"
      tabindex="-1"
      aria-hidden="true"
      [id]="resolvedId()"
      [attr.name]="resolvedName()"
      [accept]="accept()"
      [multiple]="multiple()"
      [disabled]="isDisabled()"
      [required]="pickRequired()"
      (click)="onPickerOpen($event)"
      (cancel)="syncPicker()"
      (change)="onFiles($event)"
    />
    <span class="sr-only" role="status" aria-live="polite">{{ liveMessage() }}</span>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrFileUploadComponent),
      multi: true,
    },
  ],
})
export class CyrFileUploadComponent implements ControlValueAccessor {
  protected readonly texts = inject(CyrI18n).texts;
  protected readonly cyrFormat = cyrFormat;
  protected readonly formatSize = formatFileSize;

  /** Queued files (not uploaded yet). */
  readonly files = model<readonly File[]>([]);
  /** Successfully uploaded files. */
  readonly uploadedFiles = model<readonly File[]>([]);
  readonly mode = input<FileUploadMode>('advanced');
  readonly name = input<string | undefined>(undefined);
  readonly url = input<string | undefined>(undefined);
  readonly method = input<FileUploadMethod>('post');
  readonly headers = input<Readonly<Record<string, string>> | undefined>(undefined);
  readonly withCredentials = input(false, { transform: booleanAttribute });
  readonly customUpload = input(false, { transform: booleanAttribute });
  readonly auto = input(false, { transform: booleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly accept = input('');
  readonly maxFileSize = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly fileLimit = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly previewWidth = input(50, { transform: numberAttribute });
  readonly chooseLabel = input<string | undefined>(undefined);
  readonly uploadLabel = input<string | undefined>(undefined);
  readonly cancelLabel = input<string | undefined>(undefined);
  readonly chooseIcon = input<string | undefined>('plus');
  readonly uploadIcon = input<string | undefined>(undefined);
  readonly cancelIcon = input<string | undefined>('times');
  readonly showUploadButton = input(true, { transform: booleanAttribute });
  readonly showCancelButton = input(true, { transform: booleanAttribute });
  /** In basic mode, shows the name of the chosen file next to the button. */
  readonly showFileLabel = input(true, { transform: booleanAttribute });
  readonly chooseButtonProps = input<ButtonProps | undefined>(undefined);
  readonly uploadButtonProps = input<ButtonProps | undefined>(undefined);
  readonly cancelButtonProps = input<ButtonProps | undefined>(undefined);
  readonly invalidFileSizeMessageSummary = input<string | undefined>(undefined);
  readonly invalidFileSizeMessageDetail = input<string | undefined>(undefined);
  readonly invalidFileTypeMessageSummary = input<string | undefined>(undefined);
  readonly invalidFileTypeMessageDetail = input<string | undefined>(undefined);
  readonly invalidFileLimitMessageSummary = input<string | undefined>(undefined);
  readonly invalidFileLimitMessageDetail = input<string | undefined>(undefined);
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly inputId = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);

  readonly onSelect = output<FileSelectEvent>();
  readonly onRemove = output<FileRemoveEvent>();
  readonly onRemoveUploadedFile = output<FileRemoveUploadedEvent>();
  readonly onClear = output<void>();
  readonly onBeforeUpload = output<FileBeforeUploadEvent>();
  readonly onSend = output<FileSendEvent>();
  readonly onProgress = output<FileProgressEvent>();
  readonly onUpload = output<FileUploadEvent>();
  readonly onError = output<FileUploadErrorEvent>();
  readonly uploadHandler = output<FileUploadHandlerEvent>();
  readonly onImageError = output<Event>();

  readonly fileTemplate = contentChild<TemplateRef<FileUploadFileTemplateContext>>('file');
  readonly headerTemplate = contentChild<TemplateRef<FileUploadHeaderTemplateContext>>('header');
  readonly contentTemplate = contentChild<TemplateRef<FileUploadContentTemplateContext>>('content');
  readonly toolbarTemplate = contentChild<TemplateRef<void>>('toolbar');
  readonly emptyTemplate = contentChild<TemplateRef<void>>('empty');
  readonly fileLabelTemplate = contentChild<TemplateRef<FileUploadFileLabelTemplateContext>>('filelabel');
  readonly chooseIconTemplate = contentChild<TemplateRef<void>>('chooseicon');
  readonly uploadIconTemplate = contentChild<TemplateRef<void>>('uploadicon');
  readonly cancelIconTemplate = contentChild<TemplateRef<void>>('cancelicon');

  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  /** Whether the native input asks for a file: not while some are queued or already uploaded. */
  protected readonly pickRequired = computed(
    () => this.isRequired() && this.files().length === 0 && this.uploadedFiles().length === 0,
  );

  private readonly picker = viewChild<ElementRef<HTMLInputElement>>('picker');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly formDisabled = signal(false);
  private readonly dragging = signal(false);
  private readonly previews = new Map<File, string>();
  /** Files given to `uploadHandler` whose upload has not been completed. */
  private readonly handedOver = new WeakSet<File>();
  private readonly generatedId = nextCyrFieldId('cyr-file-upload');
  private onChange: (value: readonly File[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly uploading = signal(false);
  readonly progress = signal(0);
  readonly messages = signal<readonly FileUploadMessage[]>([]);
  readonly liveMessage = signal('');

  readonly labelId = nextCyrFieldId('cyr-file-upload-label');
  readonly helpTextId = nextCyrFieldId('cyr-file-upload-help');
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const url of this.previews.values()) {
        URL.revokeObjectURL(url);
      }
      this.previews.clear();
    });

    effect(() => this.syncPicker());
  }

  readonly resolvedId = computed(() => {
    const provided = this.inputId();
    if (provided !== undefined && provided.length > 0) {
      return provided;
    }
    return this.generatedId;
  });

  readonly resolvedName = computed<string | null>(() => {
    const raw = this.name();
    if (raw === undefined || raw.length === 0) {
      return null;
    }
    return raw;
  });

  readonly resolvedChooseLabel = computed(() => this.chooseLabel() ?? this.texts().fileUpload.choose);
  readonly resolvedUploadLabel = computed(() => this.uploadLabel() ?? this.texts().fileUpload.upload);
  readonly resolvedCancelLabel = computed(() => this.cancelLabel() ?? this.texts().fileUpload.cancel);

  /** The upload button only makes sense with a destination (url) or a custom upload. */
  readonly canShowUpload = computed(() => {
    if (!this.showUploadButton()) {
      return false;
    }
    const url = this.url();
    return this.customUpload() || (url !== undefined && url.length > 0);
  });

  readonly basicFileLabel = computed(() => {
    const files = this.files();
    if (files.length === 0) {
      return this.texts().fileUpload.noFile;
    }
    return files.map((file) => file.name).join(', ');
  });

  readonly labelClass = computed(() =>
    cn(
      resolveFieldLabelClass({
        labelType: 'static',
        floated: true,
        invalid: this.isInvalid(),
        disabled: this.isDisabled(),
        hasIconLeft: false,
      }),
      'mb-ui-2 block',
    ),
  );

  readonly panelClass = computed(() => {
    let stateClass = 'border-border';
    if (this.isInvalid()) {
      stateClass = 'border-destructive';
    }
    if (this.dragging()) {
      stateClass = 'border-primary bg-accent/40';
    }
    if (this.isDisabled()) {
      stateClass = cn(stateClass, 'opacity-50');
    }
    return cn('flex w-full flex-col rounded-md border border-dashed transition-colors', stateClass);
  });

  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return external;
    }
    if (this.label().length > 0) {
      return this.labelId;
    }
    return null;
  });

  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    let help: string | null = null;
    if (this.helpText().length > 0) {
      help = this.helpTextId;
    }
    return joinCyrIds(this.invalidTextVisible() ? this.invalidTextId : null, help, this.ariaDescribedBy());
  });

  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });

  readonly ariaDisabledAttr = computed<boolean | null>(() => {
    if (this.isDisabled()) {
      return true;
    }
    return null;
  });

  readonly headerContext = computed<FileUploadHeaderTemplateContext>(() => ({
    files: this.files(),
    uploadedFiles: this.uploadedFiles(),
    chooseCallback: () => this.choose(),
    clearCallback: () => this.clear(),
    uploadCallback: () => this.upload(),
  }));

  readonly contentContext = computed<FileUploadContentTemplateContext>(() => ({
    files: this.files(),
    uploadedFiles: this.uploadedFiles(),
    progress: this.progress(),
    messages: this.messages(),
    chooseCallback: () => this.choose(),
    clearCallback: () => this.clear(),
    removeFileCallback: (event: Event, index: number) => this.remove(event, index),
    removeUploadedFileCallback: (index: number) => this.removeUploadedFile(index),
  }));

  readonly fileLabelContext = computed<FileUploadFileLabelTemplateContext>(() => ({ files: this.files() }));

  fileContext(file: File, index: number): FileUploadFileTemplateContext {
    return { $implicit: file, index, remove: (event: Event) => this.remove(event, index) };
  }

  /** Temporary URL for an image thumbnail; `null` if not applicable. */
  previewUrl(file: File): string | null {
    if (!isPlatformBrowser(this.platformId) || this.previewWidth() <= 0 || !file.type.startsWith('image/')) {
      return null;
    }
    let url = this.previews.get(file);
    if (url === undefined) {
      url = URL.createObjectURL(file);
      this.previews.set(file, url);
    }
    return url;
  }

  /** Opens the system file picker. */
  choose(): void {
    if (this.isDisabled() || this.uploading()) {
      return;
    }
    const picker = this.picker();
    if (picker === undefined) {
      throw new Error('cyr-file-upload no encontró el input de archivos.');
    }
    picker.nativeElement.click();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (this.isDisabled() || this.uploading()) {
      return;
    }
    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = 'copy';
    }
    this.dragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    const next = event.relatedTarget;
    const zone = event.currentTarget;
    if (zone instanceof HTMLElement && next instanceof Node && zone.contains(next)) {
      return;
    }
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (this.isDisabled() || this.uploading()) {
      return;
    }
    const transfer = event.dataTransfer;
    if (transfer === null) {
      return;
    }
    this.addFiles(Array.from(transfer.files), event);
  }

  /** The browser does not report a file chosen again, such as one edited since: start from none. */
  protected onPickerOpen(event: Event): void {
    (event.target as HTMLInputElement).value = '';
  }

  /** Puts the queue in the native input, so a plain HTML form sends the files. */
  protected syncPicker(): void {
    const files = this.files();
    const picker = this.picker()?.nativeElement;
    if (picker === undefined || typeof DataTransfer === 'undefined') {
      return;
    }
    const transfer = new DataTransfer();
    for (const file of files) {
      if (file instanceof File) {
        transfer.items.add(file);
      }
    }
    picker.files = transfer.files;
  }

  onFiles(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      throw new Error('cyr-file-upload esperaba un HTMLInputElement.');
    }
    this.addFiles(Array.from(target.files ?? []), event);
    // The input holds the queue, not the last pick: some files may have been rejected or uploaded.
    target.value = '';
    this.syncPicker();
  }

  /**
   * Uploads the queued files to `url`, or emits `uploadHandler` with `customUpload`. The handler gets
   * the files it has not received yet; when it has received them all, it gets them again, to retry.
   */
  upload(): void {
    const files = this.files();
    if (this.isDisabled() || this.uploading() || files.length === 0) {
      return;
    }
    this.messages.set([]);
    if (this.customUpload()) {
      const waiting = files.filter((file) => !this.handedOver.has(file));
      const batch = waiting.length > 0 ? waiting : files;
      for (const file of batch) {
        this.handedOver.add(file);
      }
      this.uploadHandler.emit({ files: batch, complete: () => this.completeUpload(batch) });
      return;
    }
    const url = this.url();
    if (url === undefined || url.length === 0 || !isPlatformBrowser(this.platformId)) {
      return;
    }
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    const field = this.name() ?? 'files';
    for (const file of files) {
      formData.append(field, file, file.name);
    }
    this.onBeforeUpload.emit({ xhr, formData });
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        const value = Math.round((event.loaded * 100) / event.total);
        this.progress.set(value);
        this.onProgress.emit({ originalEvent: event, progress: value });
      }
    });
    xhr.addEventListener('load', (event) => {
      this.uploading.set(false);
      this.progress.set(0);
      if (xhr.status >= 200 && xhr.status < 300) {
        this.markUploaded(files);
        this.onUpload.emit({ originalEvent: event, xhr, files });
        return;
      }
      this.failUpload(xhr, files);
    });
    xhr.addEventListener('error', () => {
      this.uploading.set(false);
      this.progress.set(0);
      this.failUpload(xhr, files);
    });
    // A request that runs out of time failed; one the app aborted only stops.
    xhr.addEventListener('timeout', () => {
      this.uploading.set(false);
      this.progress.set(0);
      this.failUpload(xhr, files);
    });
    xhr.addEventListener('abort', () => {
      this.uploading.set(false);
      this.progress.set(0);
    });
    xhr.open(this.method().toUpperCase(), url, true);
    const headers = this.headers();
    if (headers !== undefined) {
      for (const [key, value] of Object.entries(headers)) {
        xhr.setRequestHeader(key, value);
      }
    }
    xhr.withCredentials = this.withCredentials();
    this.uploading.set(true);
    this.progress.set(0);
    this.onSend.emit({ xhr, formData });
    xhr.send(formData);
  }

  /** Clears the queue without uploading and discards the validation messages. */
  clear(): void {
    for (const file of this.files()) {
      this.revokePreview(file);
      this.handedOver.delete(file);
    }
    this.files.set([]);
    this.messages.set([]);
    this.onChange([]);
    this.onTouched();
    this.onClear.emit();
  }

  remove(event: Event, index: number): void {
    if (this.isDisabled() || this.uploading()) {
      return;
    }
    const file = this.files()[index];
    if (file === undefined) {
      return;
    }
    this.revokePreview(file);
    this.handedOver.delete(file);
    const next = this.files().filter((_, position) => position !== index);
    this.files.set(next);
    this.onChange(next);
    this.onTouched();
    this.onRemove.emit({ originalEvent: event, file });
    this.liveMessage.set(this.queueMessage(next.length));
  }

  removeUploadedFile(index: number): void {
    const file = this.uploadedFiles()[index];
    if (file === undefined) {
      return;
    }
    this.uploadedFiles.set(this.uploadedFiles().filter((_, position) => position !== index));
    this.onRemoveUploadedFile.emit({ file });
  }

  writeValue(value: readonly File[] | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    const next = value ?? [];
    // The thumbnails of the files that are no longer in the list are released.
    for (const file of [...this.previews.keys()]) {
      if (!next.includes(file)) {
        this.revokePreview(file);
      }
    }
    this.files.set(next);
  }

  registerOnChange(fn: (value: readonly File[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private addFiles(list: readonly File[], event: Event): void {
    const texts = this.texts().fileUpload;
    const messages: FileUploadMessage[] = [];
    const current = this.multiple() ? this.files() : [];
    const accepted: File[] = [];
    // The browser only applies `accept` and `multiple` in the picker, not when dropping files.
    for (const file of list) {
      if (current.some((queued) => sameFile(queued, file)) || accepted.some((added) => sameFile(added, file))) {
        continue;
      }
      if (!matchesAccept(file, this.accept())) {
        messages.push({
          kind: 'type',
          summary: cyrFormat(this.invalidFileTypeMessageSummary() ?? texts.invalidTypeSummary, file.name),
          detail: cyrFormat(this.invalidFileTypeMessageDetail() ?? texts.invalidTypeDetail, this.accept()),
        });
        continue;
      }
      const maxSize = this.maxFileSize();
      if (maxSize !== undefined && file.size > maxSize) {
        messages.push({
          kind: 'size',
          summary: cyrFormat(this.invalidFileSizeMessageSummary() ?? texts.invalidSizeSummary, file.name),
          detail: cyrFormat(this.invalidFileSizeMessageDetail() ?? texts.invalidSizeDetail, formatFileSize(maxSize)),
        });
        continue;
      }
      accepted.push(file);
    }
    let added = accepted;
    if (!this.multiple()) {
      added = accepted.slice(0, 1);
    }
    const limit = this.fileLimit();
    if (limit !== undefined) {
      const room = Math.max(limit - this.uploadedFiles().length - current.length, 0);
      if (added.length > room) {
        added = added.slice(0, room);
        messages.push({
          kind: 'limit',
          summary: this.invalidFileLimitMessageSummary() ?? texts.invalidLimitSummary,
          detail: cyrFormat(this.invalidFileLimitMessageDetail() ?? texts.invalidLimitDetail, limit),
        });
      }
    }
    this.messages.set(messages);
    this.onTouched();
    if (added.length === 0) {
      return;
    }
    if (!this.multiple()) {
      for (const file of this.files()) {
        this.revokePreview(file);
      }
    }
    const next = [...current, ...added];
    this.files.set(next);
    this.onChange(next);
    this.onSelect.emit({ originalEvent: event, files: added, currentFiles: next });
    this.liveMessage.set(this.queueMessage(next.length));
    if (this.auto()) {
      this.upload();
      // Uploading clears the messages, but the files refused in this pick still need their reason.
      this.messages.set(messages);
    }
  }

  /** Files removed meanwhile, or completed by another call, are not marked as uploaded. */
  private completeUpload(files: readonly File[]): void {
    const pending = files.filter((file) => this.handedOver.delete(file));
    if (pending.length > 0) {
      this.markUploaded(pending);
    }
  }

  private markUploaded(files: readonly File[]): void {
    const remaining = this.files().filter((file) => !files.includes(file));
    for (const file of files) {
      this.revokePreview(file);
    }
    this.uploadedFiles.set([...this.uploadedFiles(), ...files]);
    this.files.set(remaining);
    this.onChange(remaining);
    this.uploading.set(false);
    this.progress.set(0);
    this.liveMessage.set(this.texts().fileUpload.uploaded);
  }

  private failUpload(xhr: XMLHttpRequest, files: readonly File[]): void {
    this.liveMessage.set(this.texts().fileUpload.failed);
    this.onError.emit({ xhr, files });
  }

  private queueMessage(count: number): string {
    const texts = this.texts().fileUpload;
    if (count === 1) {
      return texts.queuedOne;
    }
    return cyrFormat(texts.queued, count);
  }

  private revokePreview(file: File): void {
    const url = this.previews.get(file);
    if (url !== undefined) {
      URL.revokeObjectURL(url);
      this.previews.delete(file);
    }
  }
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return numberAttribute(value);
}
