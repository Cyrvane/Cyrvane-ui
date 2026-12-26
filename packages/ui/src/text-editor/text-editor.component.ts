import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  type AbstractControl,
  type ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { cyrFieldDisabledStateClass, cyrHelpTextClass, cyrInvalidTextClass } from '../utils/classes';
import { cn } from '../utils/cn';
import { injectCyrFormField, joinCyrIds, nextCyrFieldId, cyrRequiredError } from '../utils/form-field';
import { CyrI18n } from '../utils/i18n';
import { CyrInputColorComponent } from '../input-color/input-color.component';
import { CyrSelectComponent } from '../select/select.component';
import { type EditorEditKind, EditorHistory, type EditorSelection, findSelection, readSelection, writeHtml } from './text-editor-history';
import { cleanEditorElement, cleanEditorHtml, cleanEditorStyles, isSafeEditorUrl } from './text-editor-html';
import {
  type TextEditorAlign,
  type TextEditorBlock,
  type TextEditorFormats,
  type TextEditorSelectionChangeEvent,
  type TextEditorTextChangeEvent,
  type TextEditorTool,
  type TextEditorToolbar,
  type TextEditorWrapAttributes,
} from './text-editor.models';

type ButtonTool = Exclude<TextEditorTool, 'heading' | 'align' | 'textColor' | 'highlight'>;
type TextKey = keyof ReturnType<CyrI18n['texts']>['textEditor'];

interface ToolDef {
  label: TextKey;
  paths: readonly string[];
  /** Tools that toggle on and off (they carry `aria-pressed`). */
  toggle: boolean;
  shortcut?: string;
}

const TOOL_DEFS: Record<ButtonTool, ToolDef> = {
  bold: { label: 'bold', toggle: true, shortcut: 'Control+B', paths: ['M7 5h6a3.5 3.5 0 0 1 0 7H7z', 'M7 12h7a3.5 3.5 0 0 1 0 7H7z'] },
  italic: { label: 'italic', toggle: true, shortcut: 'Control+I', paths: ['M14 5h5', 'M5 19h5', 'M15 5l-6 14'] },
  underline: { label: 'underline', toggle: true, shortcut: 'Control+U', paths: ['M7 4v7a5 5 0 0 0 10 0V4', 'M5 20h14'] },
  strike: {
    label: 'strike',
    toggle: true,
    paths: ['M4 12h16', 'M16 7.5C15.4 5.9 13.9 5 12 5c-2.5 0-4.5 1.4-4.5 3.4 0 1.4.8 2.4 2.5 3.1', 'M8 16.5c.6 1.6 2.1 2.5 4 2.5 2.5 0 4.5-1.4 4.5-3.4 0-.6-.1-1.1-.4-1.6'],
  },
  code: { label: 'code', toggle: true, paths: ['M9 8l-4 4 4 4', 'M15 8l4 4-4 4'] },
  bulletList: { label: 'bulletList', toggle: true, paths: ['M10 6h10', 'M10 12h10', 'M10 18h10', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'] },
  orderedList: {
    label: 'orderedList',
    toggle: true,
    paths: ['M10 6h10', 'M10 12h10', 'M10 18h10', 'M4 5l1.5-1v5', 'M3.5 14.5a1.5 1.5 0 0 1 3 0c0 1-3 2.5-3 4h3'],
  },
  taskList: {
    label: 'taskList',
    toggle: true,
    paths: ['M4 5h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3 17l2 2 4-4', 'M13 6h8', 'M13 12h8', 'M13 18h8'],
  },
  blockquote: { label: 'blockquote', toggle: true, paths: ['M5 6v12', 'M9 8h10', 'M9 12h10', 'M9 16h7'] },
  codeBlock: {
    label: 'codeBlock',
    toggle: true,
    paths: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M10 9.5L8 12l2 2.5', 'M14 9.5l2 2.5-2 2.5'],
  },
  link: {
    label: 'link',
    toggle: true,
    shortcut: 'Control+K',
    paths: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
  },
  divider: { label: 'divider', toggle: false, paths: ['M3 12h18', 'M8 7h8', 'M8 17h8'] },
  clear: { label: 'clear', toggle: false, paths: ['M8 5h10', 'M13 5l-2.5 9', 'M4 4l16 16'] },
  undo: { label: 'undo', toggle: false, shortcut: 'Control+Z', paths: ['M9 14L4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'] },
  redo: { label: 'redo', toggle: false, shortcut: 'Control+Y', paths: ['M15 14l5-5-5-5', 'M20 9H9.5a5.5 5.5 0 0 0 0 11H13'] },
};

const ALIGN_DEFS: readonly { align: TextEditorAlign; label: TextKey; paths: readonly string[] }[] = [
  { align: 'left', label: 'alignLeft', paths: ['M4 6h16', 'M4 10h10', 'M4 14h16', 'M4 18h10'] },
  { align: 'center', label: 'alignCenter', paths: ['M4 6h16', 'M7 10h10', 'M4 14h16', 'M7 18h10'] },
  { align: 'right', label: 'alignRight', paths: ['M4 6h16', 'M10 10h10', 'M4 14h16', 'M10 18h10'] },
  { align: 'justify', label: 'alignJustify', paths: ['M4 6h16', 'M4 10h16', 'M4 14h16', 'M4 18h16'] },
];

const ALIGN_COMMAND: Record<TextEditorAlign, string> = {
  left: 'justifyLeft',
  center: 'justifyCenter',
  right: 'justifyRight',
  justify: 'justifyFull',
};

const TEXT_COLOR_PATHS = ['M6 16l6-12 6 12', 'M8.5 11h7'];
const HIGHLIGHT_PATHS = ['M9 11l-5 5v3h3l5-5', 'M14.5 5.5l4 4L12 16l-4-4z'];

export const TEXT_EDITOR_DEFAULT_TOOLBAR: TextEditorToolbar = [
  ['undo', 'redo'],
  ['heading'],
  ['bold', 'italic', 'underline', 'strike', 'code'],
  ['textColor', 'highlight'],
  ['bulletList', 'orderedList', 'blockquote'],
  ['align'],
  ['link', 'divider', 'clear'],
];

const EMPTY_FORMATS: TextEditorFormats = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  code: false,
  link: false,
  bulletList: false,
  orderedList: false,
  taskList: false,
  block: 'p',
  align: 'left',
};

/** Edits that only write or delete text. The browser may bring in elements and attributes with the rest. */
const TEXT_INPUT = /^(?:insertText|insertCompositionText|insertFromComposition|insertParagraph|insertLineBreak|delete)/;

let textEditorSequence = 0;

/** Task lists draw their checkbox before each line; a checked line is struck through. */
const TASK_LIST_CLASS = [
  '[&_ul[data-type=task]]:list-none [&_ul[data-type=task]]:ps-0.5',
  '[&_li[data-checked]]:relative [&_li[data-checked]]:ps-7',
  "[&_li[data-checked]]:before:absolute [&_li[data-checked]]:before:start-0 [&_li[data-checked]]:before:top-[0.2em] [&_li[data-checked]]:before:flex [&_li[data-checked]]:before:size-4 [&_li[data-checked]]:before:cursor-pointer [&_li[data-checked]]:before:items-center [&_li[data-checked]]:before:justify-center [&_li[data-checked]]:before:rounded-sm [&_li[data-checked]]:before:border [&_li[data-checked]]:before:border-input [&_li[data-checked]]:before:bg-background [&_li[data-checked]]:before:text-[11px] [&_li[data-checked]]:before:leading-none",
  "[&_ul_li[data-checked=true]]:text-muted-foreground [&_ul_li[data-checked=true]]:line-through [&_ul_li[data-checked=true]]:before:border-primary [&_ul_li[data-checked=true]]:before:bg-primary [&_ul_li[data-checked=true]]:before:text-primary-foreground [&_ul_li[data-checked=true]]:before:content-['✓']",
].join(' ');

/** Suggested insertions and deletions, and text marked for a comment. */
const MARKS_CLASS = [
  '[&_pre]:my-ui-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-ui-3 [&_pre]:font-mono [&_pre]:text-[0.9em] [&_pre]:whitespace-pre-wrap',
  '[&_ins]:bg-emerald-500/15 [&_ins]:text-emerald-800 [&_ins]:decoration-emerald-600 dark:[&_ins]:text-emerald-300',
  '[&_del]:bg-red-500/10 [&_del]:text-red-700 dark:[&_del]:text-red-300',
  '[&_mark[data-comment]]:rounded-sm [&_mark[data-comment]]:bg-amber-200/70 [&_mark[data-comment]]:text-inherit dark:[&_mark[data-comment]]:bg-amber-400/25',
].join(' ');

const TOOL_BUTTON_CLASS =
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground active:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:text-foreground disabled:cursor-not-allowed disabled:opacity-50';

@Component({
  selector: 'cyr-text-editor',
  exportAs: 'cyrTextEditor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrInputColorComponent, CyrSelectComponent],
  host: { class: 'cyr-chrome block w-full' },
  template: `
    @if (label().length > 0) {
      <label [id]="labelId" [class]="labelClass()" (click)="focus()">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
    }
    <div [class]="frameClass()">
      @if (showToolbar()) {
        <div
          #toolbarEl
          role="toolbar"
          [attr.aria-label]="texts().textEditor.toolbar"
          [attr.aria-controls]="editorId()"
          class="flex flex-wrap items-center gap-ui-1 border-b border-border px-ui-2 py-ui-1"
          (keydown)="onToolbarKeydown($event)"
          (focusin)="onToolbarFocusIn($event)"
        >
          @for (group of toolbar(); track $index; let groupIndex = $index) {
            @if (groupIndex > 0) {
              <span role="separator" aria-orientation="vertical" class="mx-ui-1 h-5 w-px bg-border"></span>
            }
            @for (tool of group; track tool) {
              @switch (tool) {
                @case ('heading') {
                  <cyr-select
                    data-tool
                    class="w-36 shrink-0"
                    size="sm"
                    appendTo="body"
                    optionLabel="label"
                    optionValue="value"
                    [ariaLabel]="texts().textEditor.blockStyle"
                    [disabled]="!editable()"
                    [options]="headingOptions()"
                    [value]="headingValue()"
                    (valueChange)="onHeadingChange($event)"
                  />
                }
                @case ('align') {
                  @for (def of alignDefs; track def.align) {
                    <button
                      type="button"
                      data-tool
                      [class]="toolButtonClass"
                      [attr.aria-label]="texts().textEditor[def.label]"
                      [attr.title]="texts().textEditor[def.label]"
                      [attr.aria-pressed]="formats().align === def.align"
                      [disabled]="!editable()"
                      (mousedown)="$event.preventDefault()"
                      (click)="align(def.align)"
                    >
                      <ng-container *ngTemplateOutlet="iconTpl; context: { $implicit: def.paths }" />
                    </button>
                  }
                }
                @case ('textColor') {
                  <span [class]="colorToolClass()">
                    <ng-container *ngTemplateOutlet="iconTpl; context: { $implicit: textColorPaths }" />
                    <span aria-hidden="true" class="absolute inset-x-2 bottom-1 h-0.5 rounded-full" [style.background-color]="textColor()"></span>
                    <cyr-input-color
                      data-tool
                      mode="popover"
                      appendTo="body"
                      format="hexa"
                      showInput
                      showEyeDropper
                      [class]="colorPickerClass"
                      [attr.title]="texts().textEditor.textColor"
                      [ariaLabel]="texts().textEditor.textColor"
                      [disabled]="!editable()"
                      [value]="textColor()"
                      (valueChange)="pickColor('textColor', $event)"
                      (onHide)="applyColor('textColor')"
                    />
                  </span>
                }
                @case ('highlight') {
                  <span [class]="colorToolClass()">
                    <ng-container *ngTemplateOutlet="iconTpl; context: { $implicit: highlightPaths }" />
                    <span aria-hidden="true" class="absolute inset-x-2 bottom-1 h-0.5 rounded-full" [style.background-color]="highlightColor()"></span>
                    <cyr-input-color
                      data-tool
                      mode="popover"
                      appendTo="body"
                      format="hexa"
                      showInput
                      showEyeDropper
                      [class]="colorPickerClass"
                      [attr.title]="texts().textEditor.highlight"
                      [ariaLabel]="texts().textEditor.highlight"
                      [disabled]="!editable()"
                      [value]="highlightColor()"
                      (valueChange)="pickColor('highlight', $event)"
                      (onHide)="applyColor('highlight')"
                    />
                  </span>
                }
                @default {
                  @if (toolDef(tool); as def) {
                    <button
                      type="button"
                      data-tool
                      [class]="toolButtonClass"
                      [attr.aria-label]="texts().textEditor[def.label]"
                      [attr.title]="texts().textEditor[def.label]"
                      [attr.aria-keyshortcuts]="def.shortcut ?? null"
                      [attr.aria-pressed]="def.toggle ? isToolActive(tool) : null"
                      [attr.aria-expanded]="tool === 'link' ? linkOpen() : null"
                      [disabled]="!editable()"
                      (mousedown)="$event.preventDefault()"
                      (click)="run(tool)"
                    >
                      <ng-container *ngTemplateOutlet="iconTpl; context: { $implicit: def.paths }" />
                    </button>
                  }
                }
              }
            }
          }
          @if (toolbarEndTemplate(); as endTpl) {
            <span role="separator" aria-orientation="vertical" class="mx-ui-1 h-5 w-px bg-border"></span>
            <ng-container *ngTemplateOutlet="endTpl; context: { $implicit: formats() }" />
          }
        </div>
        @if (linkOpen()) {
          <div class="flex flex-wrap items-center gap-ui-2 border-b border-border px-ui-2 py-ui-2" (keydown)="onLinkKeydown($event)">
            <input
              #linkInput
              type="url"
              [id]="linkInputId"
              class="h-8 min-w-40 flex-1 rounded-md border border-input bg-background px-ui-2 text-ui text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
              placeholder="https://"
              [attr.aria-label]="texts().textEditor.linkUrl"
              [attr.aria-invalid]="linkInvalid() || null"
              [value]="linkUrl()"
              (input)="onLinkInput($event)"
            />
            <button type="button" [class]="linkButtonClass" (click)="applyLink()">{{ texts().textEditor.applyLink }}</button>
            @if (formats().link) {
              <button type="button" [class]="linkButtonClass" (click)="removeLink()">{{ texts().textEditor.removeLink }}</button>
            }
            <button type="button" [class]="linkButtonClass" (click)="closeLink(true)">{{ texts().textEditor.cancel }}</button>
          </div>
        }
      }
      <div class="relative">
        @if (isEmpty() && placeholder().length > 0) {
          <span aria-hidden="true" class="pointer-events-none absolute top-ui-2 left-ui-3 text-ui text-muted-foreground">{{ placeholder() }}</span>
        }
        <div
          #editorEl
          role="textbox"
          aria-multiline="true"
          [id]="editorId()"
          [attr.contenteditable]="editable() ? 'true' : 'false'"
          [attr.tabindex]="isDisabled() ? null : 0"
          [attr.aria-label]="ariaLabel() ?? null"
          [attr.aria-labelledby]="resolvedLabelledBy()"
          [attr.aria-describedby]="resolvedDescribedBy()"
          [attr.aria-placeholder]="placeholder() || null"
          [attr.aria-invalid]="isInvalid() || null"
          [attr.aria-required]="isRequired() || null"
          [attr.aria-readonly]="readonly() || null"
          [attr.aria-disabled]="isDisabled() || null"
          [class]="contentClass()"
          (beforeinput)="onEditorBeforeInput()"
          (input)="onEditorInput($event)"
          (compositionstart)="compositionStarted = false"
          (keydown)="onEditorKeydown($event)"
          (click)="onEditorClick($event)"
          (paste)="onPaste($event)"
          (focus)="onEditorFocus($event)"
          (blur)="onEditorBlur($event)"
        ></div>
      </div>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }

    <ng-template #iconTpl let-paths>
      <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        @for (d of paths; track $index) {
          <path [attr.d]="d" />
        }
      </svg>
    </ng-template>
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CyrTextEditorComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CyrTextEditorComponent), multi: true },
  ],
})
export class CyrTextEditorComponent implements ControlValueAccessor, Validator, AfterViewInit {
  /** Content as HTML. Empty when the editor has no text. */
  readonly value = model('');
  readonly label = input('');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly inputId = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  /** Toolbar tools, in groups. */
  readonly toolbar = input<TextEditorToolbar>(TEXT_EDITOR_DEFAULT_TOOLBAR);
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Extra classes for the editing area, for example to change its height. */
  readonly editorClass = input('');
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);

  readonly onTextChange = output<TextEditorTextChangeEvent>();
  readonly onSelectionChange = output<TextEditorSelectionChangeEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  /** Extra content at the end of the toolbar; receives the active format. */
  readonly toolbarEndTemplate = contentChild<TemplateRef<{ $implicit: TextEditorFormats }>>('toolbarEnd');

  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly formField = injectCyrFormField();
  private readonly editorElement = viewChild<ElementRef<HTMLElement>>('editorEl');
  private readonly toolbarElement = viewChild<ElementRef<HTMLElement>>('toolbarEl');
  private readonly linkInput = viewChild<ElementRef<HTMLInputElement>>('linkInput');

  readonly alignDefs = ALIGN_DEFS;
  readonly textColorPaths = TEXT_COLOR_PATHS;
  readonly highlightPaths = HIGHLIGHT_PATHS;
  readonly toolButtonClass = TOOL_BUTTON_CLASS;
  /** The library color picker covers the tool, invisible: the tool shows the icon and the color, the picker takes the clicks. */
  readonly colorPickerClass =
    '!absolute inset-0 opacity-0 [&>button]:size-full [&>button]:min-h-0 [&>button]:min-w-0 [&>button]:rounded-md';
  readonly linkButtonClass =
    'inline-flex h-8 cursor-pointer items-center rounded-md border border-input bg-background px-ui-3 text-ui text-foreground outline-none hover:bg-accent active:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring';
  readonly helpTextClass = cyrHelpTextClass;
  readonly labelId = nextCyrFieldId('cyr-text-editor-label');
  readonly helpTextId = nextCyrFieldId('cyr-text-editor-help');
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly linkInputId = nextCyrFieldId('cyr-text-editor-link');
  private readonly generatedId = `cyr-text-editor-${++textEditorSequence}`;

  private readonly formDisabled = signal(false);
  readonly formats = signal<TextEditorFormats>(EMPTY_FORMATS);
  readonly isEmpty = signal(true);
  readonly linkOpen = signal(false);
  readonly linkUrl = signal('');
  readonly linkInvalid = signal(false);
  readonly textColor = signal('#dc2626');
  readonly highlightColor = signal('#fde047');

  /** Last HTML written in the editor, so it is not rewritten (losing the caret) when emitted. */
  private renderedHtml: string | null = null;
  private savedRange: Range | null = null;
  private colorPicked = false;
  private readonly history = new EditorHistory();
  /** Selection before the change under way, for the undo to put it back. */
  private selectionBefore: EditorSelection | null = null;
  private lastInputType = '';
  /** A command of the editor is running; the event the browser sends meanwhile goes with the finished change. */
  private commandRunning = false;
  private commandEvent: Event | undefined;
  /** The composition under way already has a step: the rest of its text belongs to it. */
  protected compositionStarted = false;

  private cvaChange: (value: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private validatorChange: () => void = () => undefined;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly editable = computed(() => !this.isDisabled() && !this.readonly());
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly editorId = computed(() => {
    const id = this.inputId();
    return id !== undefined && id.length > 0 ? id : this.generatedId;
  });
  readonly headingOptions = computed(() => {
    const texts = this.texts().textEditor;
    return [
      { label: texts.paragraph, value: 'p' },
      { label: texts.heading1, value: 'h1' },
      { label: texts.heading2, value: 'h2' },
      { label: texts.heading3, value: 'h3' },
    ];
  });
  readonly headingValue = computed(() => {
    const block = this.formats().block;
    return block === 'blockquote' || block === 'pre' ? 'p' : block;
  });
  readonly resolvedLabelledBy = computed<string | null>(() => {
    if (this.ariaLabel() !== undefined) {
      return null;
    }
    const own = this.label().length > 0 ? this.labelId : null;
    return joinCyrIds(own, this.ariaLabelledBy());
  });
  readonly resolvedDescribedBy = computed<string | null>(() =>
    joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
      this.ariaDescribedBy(),
    ),
  );

  readonly labelClass = computed(() =>
    cn('mb-ui-2 block text-ui font-ui', this.isInvalid() ? 'text-destructive' : this.isDisabled() ? 'text-muted-foreground' : 'text-foreground'),
  );

  readonly frameClass = computed(() =>
    cn(
      'w-full overflow-hidden rounded-md border bg-background transition-[color,border-color,box-shadow] focus-within:ring-[3px]',
      this.isInvalid()
        ? 'border-destructive focus-within:ring-destructive/25'
        : 'border-input shadow-field focus-within:border-ring focus-within:ring-ring/25',
      this.editable() && !this.isInvalid() ? 'hover:border-ring/60' : '',
      this.isDisabled() ? cyrFieldDisabledStateClass : '',
    ),
  );

  readonly colorToolClass = computed(() =>
    cn(
      'relative inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
      this.editable() ? 'hover:bg-accent hover:text-foreground' : 'opacity-50',
    ),
  );

  readonly contentClass = computed(() =>
    cn(
      'min-h-40 w-full overflow-y-auto px-ui-3 py-ui-2 text-ui font-normal text-foreground break-words outline-none',
      '[&_p]:my-ui-1 [&_h1]:my-ui-2 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:my-ui-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:my-ui-2 [&_h3]:text-lg [&_h3]:font-semibold',
      '[&_ul]:my-ui-1 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-ui-1 [&_ol]:list-decimal [&_ol]:pl-6',
      '[&_blockquote]:my-ui-2 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-ui-3 [&_blockquote]:text-muted-foreground',
      '[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]',
      '[&_a]:underline [&_a]:underline-offset-2 [&_hr]:my-ui-3 [&_hr]:border-border',
      TASK_LIST_CLASS,
      MARKS_CLASS,
      this.editable() ? 'cursor-text' : '',
      this.editorClass(),
    ),
  );

  constructor() {
    // Value coming from outside: it is cleaned and written to the editor.
    effect(() => {
      const value = this.value();
      const ref = this.editorElement();
      if (ref === undefined) {
        return;
      }
      untracked(() => this.render(ref.nativeElement, value));
    });
    effect(() => {
      this.required();
      untracked(() => this.validatorChange());
    });
    if (isPlatformBrowser(this.platformId)) {
      const onSelection = (): void => this.updateFormats();
      this.document.addEventListener('selectionchange', onSelection);
      inject(DestroyRef).onDestroy(() => this.document.removeEventListener('selectionchange', onSelection));
    }
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.resetToolbarTabindex();
    if (this.autofocus()) {
      this.focus();
    }
  }

  toolDef(tool: TextEditorTool): ToolDef | undefined {
    return tool in TOOL_DEFS ? TOOL_DEFS[tool as ButtonTool] : undefined;
  }

  isToolActive(tool: TextEditorTool): boolean {
    const f = this.formats();
    switch (tool) {
      case 'bold':
      case 'italic':
      case 'underline':
      case 'strike':
      case 'code':
      case 'link':
      case 'bulletList':
      case 'orderedList':
      case 'taskList':
        return f[tool];
      case 'blockquote':
        return f.block === 'blockquote';
      case 'codeBlock':
        return f.block === 'pre';
      default:
        return false;
    }
  }

  focus(): void {
    this.editorElement()?.nativeElement.focus();
  }

  // --- comandos

  run(tool: TextEditorTool): void {
    if (!this.editable()) {
      return;
    }
    switch (tool) {
      case 'bold':
        this.exec('bold');
        break;
      case 'italic':
        this.exec('italic');
        break;
      case 'underline':
        this.exec('underline');
        break;
      case 'strike':
        this.exec('strikeThrough');
        break;
      case 'code':
        this.toggleCode();
        break;
      case 'bulletList':
        this.exec('insertUnorderedList');
        this.unwrapListsFromParagraphs();
        break;
      case 'orderedList':
        this.exec('insertOrderedList');
        this.unwrapListsFromParagraphs();
        break;
      case 'taskList':
        this.toggleTaskList();
        break;
      case 'blockquote':
        this.exec('formatBlock', this.formats().block === 'blockquote' ? '<p>' : '<blockquote>');
        break;
      case 'codeBlock':
        this.exec('formatBlock', this.formats().block === 'pre' ? '<p>' : '<pre>');
        break;
      case 'link':
        this.openLink();
        return;
      case 'divider':
        this.exec('insertHorizontalRule');
        break;
      case 'clear':
        this.exec('removeFormat');
        this.exec('unlink');
        break;
      case 'undo':
      case 'redo':
        this.restoreSelection();
        this.travel(tool);
        return;
      default:
        return;
    }
    this.afterCommand();
  }

  align(align: TextEditorAlign): void {
    if (!this.editable()) {
      return;
    }
    this.exec(ALIGN_COMMAND[align]);
    this.afterCommand();
  }

  /** Turns the block at the caret into a paragraph, a heading, a quote or a code block. */
  setBlock(block: TextEditorBlock): void {
    if (!this.editable()) {
      return;
    }
    this.exec('formatBlock', `<${block}>`);
    this.afterCommand();
  }

  /** Inserts HTML at the caret, replacing the selection. The HTML is cleaned like pasted content. */
  insertHtml(html: string): void {
    if (!this.editable()) {
      return;
    }
    this.exec('insertHTML', cleanEditorHtml(html, this.document));
    this.unwrapListsFromParagraphs();
    this.removeInsertStyles();
    this.afterCommand();
  }

  /** Inserts plain text at the caret, replacing the selection. */
  insertText(text: string): void {
    if (!this.editable()) {
      return;
    }
    this.exec('insertText', text);
    this.afterCommand();
  }

  /** Text of the current block from its start to the caret, for example to find a `/` or `@` typed before it. */
  textBeforeCaret(): string {
    const range = this.currentRange();
    if (range === null) {
      return '';
    }
    const element = this.editorElement()?.nativeElement;
    const start = range.startContainer;
    const from = (start instanceof HTMLElement ? start : start.parentElement)?.closest('p, h1, h2, h3, li, blockquote, pre, div');
    const before = this.document.createRange();
    before.setStart(from !== null && from !== undefined && element?.contains(from) ? from : (element as Node), 0);
    before.setEnd(range.startContainer, range.startOffset);
    return before.toString();
  }

  /**
   * Replaces the last `length` characters before the caret with HTML, or deletes them when the HTML is empty.
   * For a command typed in the text: `/heading` or `@ana` becomes the block or the mention.
   */
  replaceTextBeforeCaret(length: number, html: string): void {
    const range = this.currentRange();
    if (range === null || !this.editable()) {
      return;
    }
    const node = range.startContainer;
    if (node.nodeType === 3 && range.startOffset >= length) {
      const target = this.document.createRange();
      target.setStart(node, range.startOffset - length);
      target.setEnd(node, range.startOffset);
      this.selectRange(target);
    }
    if (html.length > 0) {
      this.insertHtml(html);
    } else {
      this.exec('delete');
      this.afterCommand();
    }
  }

  /** Selected text, or an empty string when the caret is collapsed or outside the editor. */
  selectedText(): string {
    return this.currentRange()?.toString() ?? '';
  }

  /** Position of the selection or the caret on the screen, to place a menu next to it. */
  selectionRect(): DOMRect | null {
    const range = this.currentRange();
    if (range === null) {
      return null;
    }
    const rect = range.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return rect;
    }
    // An empty line has no box: the block that holds the caret is used instead.
    const node = range.startContainer;
    const element = node instanceof HTMLElement ? node : node.parentElement;
    return element?.getBoundingClientRect() ?? null;
  }

  /**
   * Wraps the selection in an element with `data-*` attributes, for example
   * `<mark data-comment="c1">` to anchor a comment. Returns false when nothing is selected.
   */
  wrapSelection(tag: 'mark' | 'span' | 'ins' | 'del', attributes: TextEditorWrapAttributes = {}): boolean {
    const range = this.currentRange();
    if (range === null || range.collapsed || !this.editable()) {
      return false;
    }
    this.rememberSelection();
    const wrapper = this.document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (/^data-[a-z0-9-]+$/.test(name) || name === 'title') {
        wrapper.setAttribute(name, value);
      }
    }
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);
    const after = this.document.createRange();
    after.selectNodeContents(wrapper);
    this.selectRange(after);
    this.afterCommand();
    return true;
  }

  /** Editing area, to read or change its content from outside. Call `syncContent()` after a change. */
  contentElement(): HTMLElement | null {
    return this.editorElement()?.nativeElement ?? null;
  }

  /** Emits the value after the content was changed through `contentElement()`. */
  syncContent(): void {
    this.afterCommand();
  }

  /** Checks or unchecks a line of a task list. */
  toggleTask(item: HTMLElement): void {
    if (!this.editable() || !item.hasAttribute('data-checked')) {
      return;
    }
    this.rememberSelection();
    this.history.close();
    item.setAttribute('data-checked', item.getAttribute('data-checked') === 'true' ? 'false' : 'true');
    this.sync();
  }

  onHeadingChange(block: string): void {
    if (block === this.headingValue()) {
      return;
    }
    this.exec('formatBlock', `<${block}>`);
    this.afterCommand();
  }

  /** The picker shows the color as it changes; it is applied when the picker closes, with the focus back in the text. */
  pickColor(kind: 'textColor' | 'highlight', color: string): void {
    (kind === 'textColor' ? this.textColor : this.highlightColor).set(color);
    this.colorPicked = true;
  }

  applyColor(kind: 'textColor' | 'highlight'): void {
    const picked = this.colorPicked;
    this.colorPicked = false;
    // Closing without a new color applies it only to a selection, as a click on the tool would.
    if (!this.editable() || (!picked && (this.savedRange?.collapsed ?? true))) {
      return;
    }
    const color = kind === 'textColor' ? this.textColor() : this.highlightColor();
    // With inline styles the color ends up in a `span style`, which the editor keeps.
    this.exec('styleWithCSS', 'true');
    this.exec(kind === 'textColor' ? 'foreColor' : 'hiliteColor', color);
    this.exec('styleWithCSS', 'false');
    this.afterCommand();
  }

  // --- enlaces

  openLink(): void {
    if (!this.editable()) {
      return;
    }
    this.restoreSelection();
    this.linkUrl.set(this.currentAnchor()?.getAttribute('href') ?? '');
    this.linkInvalid.set(false);
    this.linkOpen.set(true);
    afterNextRender(() => this.linkInput()?.nativeElement.focus(), { injector: this.injector });
  }

  onLinkInput(event: Event): void {
    this.linkUrl.set((event.target as HTMLInputElement).value);
    this.linkInvalid.set(false);
  }

  onLinkKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.closeLink(true);
    } else if (event.key === 'Enter' && event.target === this.linkInput()?.nativeElement) {
      event.preventDefault();
      this.applyLink();
    }
  }

  applyLink(): void {
    const url = this.linkUrl().trim();
    if (!isSafeEditorUrl(url)) {
      this.linkInvalid.set(true);
      this.linkInput()?.nativeElement.focus();
      return;
    }
    this.restoreSelection();
    const anchor = this.currentAnchor();
    if (anchor !== null) {
      this.rememberSelection();
      anchor.setAttribute('href', url);
    } else if (this.document.getSelection()?.isCollapsed ?? true) {
      const safe = escapeHtml(url);
      this.exec('insertHTML', `<a href="${safe}">${safe}</a>`);
    } else {
      this.exec('createLink', url);
    }
    this.closeLink(false);
    this.afterCommand();
  }

  removeLink(): void {
    this.restoreSelection();
    const anchor = this.currentAnchor();
    if (anchor !== null) {
      const range = this.document.createRange();
      range.selectNodeContents(anchor);
      this.selectRange(range);
    }
    this.exec('unlink');
    this.closeLink(false);
    this.afterCommand();
  }

  closeLink(restore: boolean): void {
    this.linkOpen.set(false);
    this.linkInvalid.set(false);
    if (restore) {
      this.restoreSelection();
    }
  }

  // --- editor

  onEditorBeforeInput(): void {
    this.selectionBefore = readSelection(this.editorElement()?.nativeElement as Node, this.liveRange());
  }

  onEditorInput(event: Event): void {
    if (this.commandRunning) {
      // The content is still half done: a list inside its paragraph, for example.
      this.commandEvent = event;
      return;
    }
    const type = (event as InputEvent).inputType ?? '';
    if (type === 'historyUndo' || type === 'historyRedo') {
      // From the menu of the browser, a gesture or a script: the step is one of the editor,
      // whatever the browser wrote.
      this.travel(type === 'historyUndo' ? 'undo' : 'redo', event);
      return;
    }
    const element = this.editorElement()?.nativeElement;
    if (element !== undefined && !TEXT_INPUT.test(type)) {
      // What is dragged into the editor, for example, is inserted by the browser and not by the
      // paste handler: it is cleaned in place, like pasted content.
      cleanEditorElement(element);
      this.removeInsertStyles();
    }
    if (type === 'insertParagraph') {
      // A new line of a task list copies the attributes of the previous one: it starts unchecked.
      const item = this.liveClosest('li[data-checked]');
      if (item !== null && (item.textContent ?? '').length === 0) {
        item.setAttribute('data-checked', 'false');
      }
      // A new line starts a step.
      this.history.close();
    }
    const composing = (event as InputEvent).isComposing === true || /Composition/.test(type);
    const joins = composing ? this.compositionStarted : type === 'insertFromDrop' && this.lastInputType === 'deleteByDrag';
    this.compositionStarted ||= composing;
    this.lastInputType = type;
    this.sync(event, editKind(type), joins);
  }

  onEditorClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('li[data-checked]')) {
      return;
    }
    // The checkbox is drawn before the text: a click in that space checks the line.
    const box = target.getBoundingClientRect();
    const rtl = this.document.defaultView?.getComputedStyle(target).direction === 'rtl';
    const start = rtl ? box.right - event.clientX : event.clientX - box.left;
    if (start >= 0 && start <= 24) {
      event.preventDefault();
      this.toggleTask(target);
    }
  }

  onEditorKeydown(event: KeyboardEvent): void {
    const mod = event.ctrlKey || event.metaKey;
    if (mod && !event.altKey && event.key.toLowerCase() === 'k') {
      // The shortcut belongs to the editor: it must not reach the page's global shortcuts.
      event.preventDefault();
      event.stopPropagation();
      this.openLink();
      return;
    }
    if (mod && event.key === 'Enter') {
      const item = this.liveClosest('li[data-checked]');
      if (item !== null) {
        event.preventDefault();
        this.toggleTask(item);
        return;
      }
    }
    const step = this.historyKey(event);
    if (step !== null && this.editable() && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      this.travel(step, event);
      return;
    }
    if (mod && ['b', 'i', 'u'].includes(event.key.toLowerCase())) {
      this.history.close();
      // The browser applies the format; the toolbar state is updated afterwards.
      queueMicrotask(() => {
        this.updateFormats();
        this.sync(event);
      });
    }
  }

  onPaste(event: ClipboardEvent): void {
    const data = event.clipboardData;
    if (data === null || !this.editable()) {
      return;
    }
    const html = data.getData('text/html');
    const text = data.getData('text/plain');
    event.preventDefault();
    if (html.length > 0) {
      this.exec('insertHTML', cleanEditorHtml(html, this.document));
      this.removeInsertStyles();
    } else if (text.length > 0) {
      this.exec('insertText', text);
    }
    this.afterCommand(event);
  }

  onEditorFocus(event: FocusEvent): void {
    this.exec('defaultParagraphSeparator', 'p');
    this.onFocus.emit(event);
  }

  onEditorBlur(event: FocusEvent): void {
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  // --- toolbar: a single control with tabindex 0, the arrows move through the rest

  onToolbarKeydown(event: KeyboardEvent): void {
    if (event.target instanceof HTMLInputElement && event.target.type !== 'color') {
      return;
    }
    const controls = this.toolbarControls();
    const index = controls.indexOf(event.target as HTMLElement);
    if (index === -1) {
      return;
    }
    let next = -1;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % controls.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + controls.length) % controls.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = controls.length - 1;
    }
    if (next === -1) {
      return;
    }
    event.preventDefault();
    this.setToolbarTabindex(controls, next);
    controls[next]?.focus();
  }

  onToolbarFocusIn(event: FocusEvent): void {
    const controls = this.toolbarControls();
    const index = controls.indexOf(event.target as HTMLElement);
    if (index !== -1) {
      this.setToolbarTabindex(controls, index);
    }
  }

  // --- forms

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return cyrRequiredError(this.required(), this.value().length === 0);
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }

  // --- internos

  private render(element: HTMLElement, value: string): void {
    if (value === this.renderedHtml) {
      return;
    }
    element.innerHTML = value.length > 0 ? cleanEditorHtml(value, this.document) : '';
    this.renderedHtml = value;
    this.isEmpty.set(isEditorEmpty(element));
    this.history.reset(element.innerHTML);
  }

  private sync(event?: Event, kind?: EditorEditKind, joins = false): void {
    const element = this.editorElement()?.nativeElement;
    if (element === undefined) {
      return;
    }
    cleanEditorStyles(element);
    const content = element.innerHTML;
    this.history.record(content, { before: this.selectionBefore, after: readSelection(element, this.liveRange()), kind, joins });
    this.selectionBefore = null;
    // The value stays empty while there is no text, even if an empty list is shown.
    const html = hasContent(element) ? content : '';
    this.isEmpty.set(isEditorEmpty(element));
    if (html === this.renderedHtml) {
      return;
    }
    this.renderedHtml = html;
    this.value.set(html);
    this.cvaChange(html);
    this.onTextChange.emit({ htmlValue: html, textValue: element.textContent ?? '', originalEvent: event });
  }

  private afterCommand(event?: Event): void {
    const source = event ?? this.commandEvent;
    this.commandEvent = undefined;
    this.updateFormats();
    this.sync(source);
  }

  /** Goes back or forward one step, with the content and the selection it had. */
  private travel(direction: 'undo' | 'redo', event?: Event): void {
    const element = this.editorElement()?.nativeElement;
    if (element === undefined) {
      return;
    }
    // A browser can undo in a field that is now disabled: the content it had is written again.
    const step = this.editable() ? this.history.move(direction) : null;
    writeHtml(element, step?.html ?? this.history.html());
    this.history.settle(element.innerHTML);
    if (step !== null && step.selection !== null && this.document.activeElement === element) {
      const range = findSelection(element, step.selection);
      this.selectRange(range);
      const node = range.startContainer;
      (node instanceof Element ? node : node.parentElement)?.scrollIntoView?.({ block: 'nearest' });
    }
    this.selectionBefore = null;
    this.afterCommand(event);
  }

  /** Step of the history a key asks for. In Apple systems Ctrl+Y belongs to the text, and Command does this. */
  private historyKey(event: KeyboardEvent): 'undo' | 'redo' | null {
    const apple = /Mac|iPhone|iPad/.test(this.document.defaultView?.navigator.platform ?? '');
    if (event.altKey || !(apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) {
      return null;
    }
    const key = event.key.toLowerCase();
    if (key === 'z') {
      return event.shiftKey ? 'redo' : 'undo';
    }
    return key === 'y' && !apple && !event.shiftKey ? 'redo' : null;
  }

  private rememberSelection(): void {
    const element = this.editorElement()?.nativeElement;
    if (element !== undefined) {
      this.selectionBefore ??= readSelection(element, this.currentRange());
    }
  }

  private exec(command: string, arg?: string): void {
    if (!isPlatformBrowser(this.platformId) || typeof this.document.execCommand !== 'function') {
      return;
    }
    if (command !== 'styleWithCSS' && command !== 'defaultParagraphSeparator') {
      this.restoreSelection();
      this.rememberSelection();
      this.history.close();
    }
    // Some browsers take the caret to the start of the line when it becomes a list, or stops being one.
    const range = /^insert(?:Uno|O)rderedList$/.test(command) ? this.currentRange() : null;
    const start = range && this.textPlace(range.startContainer, range.startOffset);
    const end = range && this.textPlace(range.endContainer, range.endOffset);
    this.commandRunning = true;
    try {
      this.document.execCommand(command, false, arg);
    } catch {
      // Command not supported by the browser: ignored.
    } finally {
      this.commandRunning = false;
    }
    const from = start && this.findPlace(start);
    const to = end && this.findPlace(end);
    if (from && to) {
      const selection = this.document.createRange();
      selection.setStart(...from);
      selection.setEnd(...to);
      this.selectRange(selection);
    }
  }

  /**
   * Place of a point of a text, counted in characters from the start of the content. A list changes the elements
   * around its lines, and even the text nodes, but not what they say. `null` when the point is not in a text.
   */
  private textPlace(node: Node, offset: number): { at: number; first: boolean } | null {
    const element = this.editorElement()?.nativeElement;
    if (element === undefined || node.nodeType !== 3 || !element.contains(node)) {
      return null;
    }
    const before = this.document.createRange();
    before.setStart(element, 0);
    before.setEnd(node, offset);
    return { at: before.toString().length, first: offset === 0 };
  }

  /** Text node and offset of a place. Between two lines, the end of the first or the start of the second. */
  private findPlace({ at, first }: { at: number; first: boolean }): [Text, number] | null {
    const texts = this.document.createTreeWalker(this.editorElement()?.nativeElement as Node, NodeFilter.SHOW_TEXT);
    let start = 0;
    for (let text = texts.nextNode() as Text | null; text !== null; text = texts.nextNode() as Text | null) {
      const end = start + text.length;
      if (first ? at >= start && at < end : at > start && at <= end) {
        return [text, at - start];
      }
      start = end;
    }
    return null;
  }

  /**
   * Some browsers copy the computed font of the block into the inserted HTML (`style="font-size; color"`).
   * The editor never sets a font size, so a style with one is removed. The span stays, to keep the caret in place.
   */
  private removeInsertStyles(): void {
    const element = this.editorElement()?.nativeElement;
    element?.querySelectorAll<HTMLElement>('[style*="font-size"]').forEach((node) => {
      for (const prop of ['font-size', 'font-weight', 'font-style', 'line-height', 'color', 'letter-spacing']) {
        node.style.removeProperty(prop);
      }
      if (node.getAttribute('style') === '') {
        node.removeAttribute('style');
      }
    });
  }

  /** Some browsers leave the list inside the paragraph (`<p><ul>`), which is not valid HTML. */
  private unwrapListsFromParagraphs(): void {
    const element = this.editorElement()?.nativeElement;
    const range = this.currentRange();
    let start: [Node, number] | null = range === null ? null : [range.startContainer, range.startOffset];
    let end: [Node, number] | null = range === null ? null : [range.endContainer, range.endOffset];
    let moved = false;
    element?.querySelectorAll('p > ul, p > ol').forEach((list) => {
      const paragraph = list.parentElement;
      const parent = paragraph?.parentNode ?? null;
      if (paragraph === null || parent === null || paragraph.tagName !== 'P') {
        return;
      }
      const children = Array.from(paragraph.childNodes);
      const index = Array.from(parent.childNodes).indexOf(paragraph);
      // Moving the nodes takes the selection out of them: it is put back in the same place.
      const place = ([node, offset]: [Node, number]): [Node, number] =>
        node === paragraph
          ? [parent, index + offset]
          : node === parent && offset > index
            ? [parent, offset + children.length - 1]
            : [node, offset];
      start = start === null ? null : place(start);
      end = end === null ? null : place(end);
      paragraph.replaceWith(...children);
      moved = true;
    });
    if (range?.collapsed === true) {
      // In an empty editor the caret can stay before the new list: it goes in the line.
      let line: Node | undefined = start?.[0].childNodes[start[1]];
      while (line instanceof HTMLElement && /^(?:UL|OL|LI)$/.test(line.tagName)) {
        start = end = [line, 0];
        moved = true;
        line = line.childNodes[0];
      }
    }
    if (moved && start !== null && end !== null) {
      const selection = this.document.createRange();
      selection.setStart(...(start as [Node, number]));
      selection.setEnd(...(end as [Node, number]));
      this.selectRange(selection);
    }
  }

  private queryState(command: string): boolean {
    try {
      return typeof this.document.queryCommandState === 'function' && this.document.queryCommandState(command);
    } catch {
      return false;
    }
  }

  private toggleTaskList(): void {
    const current = this.closestInEditor('ul');
    if (current !== null && current.getAttribute('data-type') === 'task') {
      // Leaving the task list: the browser turns the lines back into paragraphs.
      this.exec('insertUnorderedList');
      this.unwrapListsFromParagraphs();
      return;
    }
    if (current === null || this.closestInEditor('ol') !== null) {
      this.exec('insertUnorderedList');
      this.unwrapListsFromParagraphs();
    }
    const range = this.currentRange();
    const node = range?.startContainer ?? null;
    const list = (node instanceof HTMLElement ? node : node?.parentElement)?.closest('ul') ?? null;
    if (list === null || !this.editorElement()?.nativeElement.contains(list)) {
      return;
    }
    list.setAttribute('data-type', 'task');
    list.querySelectorAll(':scope > li').forEach((item) => {
      if (!item.hasAttribute('data-checked')) {
        item.setAttribute('data-checked', 'false');
      }
    });
  }

  /** Selection of the page, when it is inside the editor. */
  private liveRange(): Range | null {
    const selection = this.document.getSelection();
    const range = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    return range !== null && this.editorElement()?.nativeElement.contains(range.startContainer) === true ? range : null;
  }

  /** Live selection inside the editor, or the last one saved while it had the focus. */
  private currentRange(): Range | null {
    const element = this.editorElement()?.nativeElement;
    if (element === undefined) {
      return null;
    }
    const live = this.liveRange();
    if (live !== null) {
      return live;
    }
    return this.savedRange !== null && element.contains(this.savedRange.startContainer) ? this.savedRange : null;
  }

  private liveClosest(selector: string): HTMLElement | null {
    const element = this.editorElement()?.nativeElement;
    const node = this.currentRange()?.startContainer ?? null;
    const start = node instanceof HTMLElement ? node : (node?.parentElement ?? null);
    const found = start?.closest<HTMLElement>(selector) ?? null;
    return found !== null && element?.contains(found) === true && found !== element ? found : null;
  }

  private toggleCode(): void {
    const code = this.closestInEditor('code');
    if (code !== null) {
      const range = this.document.createRange();
      range.selectNode(code);
      this.selectRange(range);
      this.exec('insertHTML', escapeHtml(code.textContent ?? ''));
      return;
    }
    const text = this.document.getSelection()?.toString() ?? '';
    if (text.length > 0) {
      this.exec('insertHTML', `<code>${escapeHtml(text)}</code>`);
    }
  }

  private updateFormats(): void {
    const element = this.editorElement()?.nativeElement;
    const selection = this.document.getSelection();
    if (element === undefined || selection === null || selection.rangeCount === 0) {
      return;
    }
    const anchor = selection.anchorNode;
    if (anchor === null || !element.contains(anchor)) {
      return;
    }
    this.savedRange = selection.getRangeAt(0).cloneRange();
    const blockEl = this.closestInEditor('h1, h2, h3, blockquote, p, li, div');
    const blockTag = this.closestInEditor('h1, h2, h3, blockquote, pre')?.tagName.toLowerCase();
    const taskList = this.closestInEditor('ul[data-type="task"]') !== null;
    const next: TextEditorFormats = {
      bold: this.queryState('bold'),
      italic: this.queryState('italic'),
      underline: this.queryState('underline'),
      strike: this.queryState('strikeThrough'),
      code: this.closestInEditor('code') !== null,
      link: this.closestInEditor('a') !== null,
      bulletList: !taskList && this.closestInEditor('ul') !== null,
      orderedList: this.closestInEditor('ol') !== null,
      taskList,
      block: (blockTag ?? 'p') as TextEditorBlock,
      align: resolveAlign(blockEl ?? element),
    };
    const previous = this.formats();
    if ((Object.keys(next) as (keyof TextEditorFormats)[]).some((key) => next[key] !== previous[key])) {
      this.formats.set(next);
      this.onSelectionChange.emit({ formats: next });
    }
  }

  private closestInEditor(selector: string): HTMLElement | null {
    const element = this.editorElement()?.nativeElement;
    const node = this.savedRange?.startContainer ?? null;
    if (element === undefined || node === null) {
      return null;
    }
    const start = node instanceof HTMLElement ? node : node.parentElement;
    const found = start?.closest<HTMLElement>(selector) ?? null;
    return found !== null && element.contains(found) && found !== element ? found : null;
  }

  private currentAnchor(): HTMLAnchorElement | null {
    const anchor = this.closestInEditor('a');
    return anchor instanceof HTMLAnchorElement ? anchor : null;
  }

  private restoreSelection(): void {
    const element = this.editorElement()?.nativeElement;
    if (element === undefined) {
      return;
    }
    // A selection set in the editor from code (before `selectionchange` saves it) wins over the saved one.
    const selection = this.document.getSelection();
    const live = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    const range =
      live !== null && element.contains(live.startContainer)
        ? live.cloneRange()
        : this.savedRange !== null && element.contains(this.savedRange.startContainer)
          ? this.savedRange
          : null;
    if (this.document.activeElement !== element) {
      element.focus({ preventScroll: true });
    }
    if (range !== null) {
      this.selectRange(range);
    }
  }

  private selectRange(range: Range): void {
    const selection = this.document.getSelection();
    if (selection === null) {
      return;
    }
    selection.removeAllRanges();
    selection.addRange(range);
    this.savedRange = range.cloneRange();
  }

  private toolbarControls(): HTMLElement[] {
    const toolbar = this.toolbarElement()?.nativeElement;
    if (toolbar === undefined) {
      return [];
    }
    // The block style and the colors are library controls: their focusable part is inside them.
    return Array.from(toolbar.querySelectorAll<HTMLElement>('[data-tool]'))
      .map((el) =>
        el.tagName === 'CYR-SELECT'
          ? el.querySelector<HTMLElement>('[role="combobox"]')
          : el.tagName === 'CYR-INPUT-COLOR'
            ? el.querySelector<HTMLElement>(':scope > button')
            : el,
      )
      .filter((el): el is HTMLElement => el !== null && !(el as HTMLButtonElement).disabled);
  }

  private resetToolbarTabindex(): void {
    this.setToolbarTabindex(this.toolbarControls(), 0);
  }

  private setToolbarTabindex(controls: readonly HTMLElement[], active: number): void {
    controls.forEach((el, index) => el.setAttribute('tabindex', index === active ? '0' : '-1'));
  }
}

function editKind(inputType: string): EditorEditKind | undefined {
  if (inputType === 'deleteByCut' || inputType === 'deleteByDrag') {
    return undefined;
  }
  return /^delete(?!Composition)/.test(inputType) ? 'delete' : TEXT_INPUT.test(inputType) ? 'type' : undefined;
}

function hasContent(element: HTMLElement): boolean {
  return (element.textContent ?? '').trim().length > 0 || element.querySelector('hr') !== null;
}

/** No text and no block that shows something on its own (a list marker, a checkbox, a rule, a quote bar). */
function isEditorEmpty(element: HTMLElement): boolean {
  return (
    (element.textContent ?? '').trim().length === 0 &&
    element.querySelector('hr, li, pre, blockquote, h1, h2, h3') === null
  );
}

function resolveAlign(element: HTMLElement): TextEditorAlign {
  const value = element.ownerDocument.defaultView?.getComputedStyle(element).textAlign ?? 'left';
  if (value === 'center' || value === 'right' || value === 'justify') {
    return value;
  }
  if (value === 'end') {
    return 'right';
  }
  return 'left';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
