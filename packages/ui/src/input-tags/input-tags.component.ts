import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type EmbeddedViewRef,
  PLATFORM_ID,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  viewChildren,
  contentChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionalBooleanAttribute, injectCyrFormField, joinCyrIds } from '../utils/form-field';
import { CyrChipComponent } from '../chip/chip.component';
import {
  cyrFieldDisabledStateClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
} from '../utils/classes';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer } from '../overlay/overlay';
import { toMinHeight } from '../utils/min-height';
import { CyrFieldIconComponent } from '../icon/field-icon.component';
import {
  isLabelFloated,
  resolveFieldLabelClass,
  resolveFieldLabelControlHeight,
  resolveFieldLabelShellClass,
  resolveFieldLabelSize,
  resolveFieldLabelTriggerExtras,
  resolveVisiblePlaceholder,
} from '../utils/field-label';
import {
  type InputSize,
  type InputVariant,
  type LabelType,
  type MotionOptions,
  type CyrAppendToTarget,
  type FieldIconPosition,
} from '../utils/models';
import {
  type InputTagsCompleteEvent,
  type InputTagsOptionAccessor,
  type InputTagsSelectEvent,
} from './input-tags.models';

let inputTagsSequence = 0;

interface InputTagsRow<TOption> {
  option: TOption;
  label: string;
  header: boolean;
}

@Component({
  selector: 'cyr-input-tags',
  exportAs: 'cyrInputTags',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyrChipComponent, CyrFieldIconComponent],
  host: { class: 'block cyr-chrome' },
  template: `
    <div #root [class]="shellClass()">
      @if (label().length > 0) {
        <label [class]="computedLabelClass()" [attr.for]="inputId">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
      }
      <div [class]="fieldClasses()" (click)="focus()">
        @if (hasIconLeft()) {
          <cyr-field-icon class="mr-ui-1" [icon]="icon()" [template]="iconTemplate()" />
        }
        <!-- A list beside the input, not around it: "contents" keeps the tags and the input on the same lines. -->
        @if (value().length > 0) {
          <ul class="contents" [attr.aria-label]="ariaLabel() ?? (label() || null)">
            @for (tag of value(); track tag + '-' + $index; let index = $index) {
              <li #tagEl class="list-none rounded-full" tabindex="-1" (keydown)="onTagKeydown($event, index)">
                <cyr-chip [label]="tag" [removable]="!isDisabled() && !readonly()" (removed)="remove(index)" />
              </li>
            }
          </ul>
        }
        <input
          #inputEl
          [id]="inputId"
          [attr.aria-label]="label() ? null : (ariaLabel() ?? null)"
          [attr.aria-invalid]="ariaInvalidAttr()"
          class="min-w-24 flex-1 cursor-text bg-transparent text-ui outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          [attr.name]="name()"
          [attr.placeholder]="inputPlaceholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="isRequired()"
          [attr.tabindex]="tabindex()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [value]="query()"
          (input)="onQuery($event)"
          (keydown)="onInputKeydown($event)"
          (focus)="onFocus()"
          (blur)="onBlur($event)"
          (paste)="onPaste($event)"
        />
        @if (hasIconRight()) {
          <cyr-field-icon class="ml-ui-1" [icon]="icon()" [template]="iconTemplate()" />
        }
      </div>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
    <ng-template #panelPortal>
      <div
        [id]="panelId"
        [class]="portalClass()"
        [style.max-height]="scrollHeight()"
        [style.z-index]="panelZIndex()"
        [attr.data-motion-disabled]="motionDisabled()"
        role="listbox"
      >
        @for (row of rows(); track $index) {
          @if (row.header) {
            <div class="px-ui-3 py-ui-1 text-ui-xs font-ui text-muted-foreground" role="presentation">{{ row.label }}</div>
          } @else {
            <button
              data-cyr-ripple="item"
              type="button"
              role="option"
              class="flex w-full rounded-md px-ui-3 py-ui-2 text-left text-ui hover:bg-accent"
              [class.bg-accent]="$index === highlighted()"
              (mousedown)="choose($event, row.option)"
              (mouseenter)="hoverOption($index)"
            >
              {{ row.label }}
            </button>
          }
        }
      </div>
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrInputTagsComponent),
      multi: true,
    },
  ],
})
export class CyrInputTagsComponent<TOption = string> implements ControlValueAccessor, AfterViewInit {
  readonly value = model<string[]>([]);
  readonly label = input('');
  /** Decorative field icon: a builtin icon or a CSS class. */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<FieldIconPosition>('left');
  readonly iconTemplate = contentChild<TemplateRef<void>>('icon');
  readonly hasIcon = computed(() => this.iconTemplate() !== undefined || (this.icon() ?? '').length > 0);
  readonly hasIconLeft = computed(() => this.hasIcon() && this.iconPos() === 'left');
  readonly hasIconRight = computed(() => this.hasIcon() && this.iconPos() === 'right');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  /** Maximum number of tags. Values that are not a number (for example from Signal Forms) are ignored. */
  readonly max = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (typeof value === 'number' ? value : undefined),
  });
  readonly delimiter = input<string | RegExp | undefined>(undefined);
  readonly allowDuplicate = input(false, { transform: booleanAttribute });
  readonly addOnBlur = input(false, { transform: booleanAttribute });
  readonly addOnTab = input(false, { transform: booleanAttribute });
  readonly addOnPaste = input(true, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly typeahead = input(false, { transform: booleanAttribute });
  readonly suggestions = input<readonly TOption[] | undefined>(undefined);
  readonly optionLabel = input<InputTagsOptionAccessor<TOption, string> | undefined>(undefined);
  readonly optionValue = input<InputTagsOptionAccessor<TOption, string> | undefined>(undefined);
  readonly optionDisabled = input<InputTagsOptionAccessor<TOption, boolean> | undefined>(undefined);
  readonly delay = input(300, { transform: numberAttribute });
  readonly minQueryLength = input(1, { transform: numberAttribute });
  readonly completeOnFocus = input(false, { transform: booleanAttribute });
  readonly scrollHeight = input('200px');
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly motionOptions = input<MotionOptions | undefined>(undefined);
  readonly group = input(false, { transform: booleanAttribute });
  readonly optionGroupChildren = input('items');
  readonly autoOptionFocus = input(false, { transform: booleanAttribute });
  readonly focusOnHover = input(true, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly ariaLabel = input<string | undefined>(undefined);

  readonly completeMethod = output<InputTagsCompleteEvent>();
  readonly onSelect = output<InputTagsSelectEvent<TOption>>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly inputElement = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly rootElement = viewChild<ElementRef<HTMLElement>>('root');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');
  private readonly tagElements = viewChildren<ElementRef<HTMLElement>>('tagEl');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formDisabled = signal(false);
  private readonly focused = signal(false);
  private readonly layer = signal(0);
  readonly query = signal('');
  readonly open = signal(false);
  readonly highlighted = signal(-1);
  readonly panelId = `cyr-input-tags-${++inputTagsSequence}`;
  readonly helpTextId = `cyr-input-tags-help-${inputTagsSequence}`;
  readonly inputId = `cyr-input-tags-input-${inputTagsSequence}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  private queryTimer: ReturnType<typeof setTimeout> | undefined;
  private cvaChange: (value: string[]) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.rootElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ matchWidth: 'equal' }),
    place: (panel, anchor, container) => this.placeInside(panel, anchor, container),
    inside: () => [this.hostRef.nativeElement],
    outside: (event) => this.handleOutside(event),
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private portalGeneration = 0;

  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));
  readonly floated = computed(() =>
    isLabelFloated(
      this.labelType(),
      this.focused() || this.open(),
      this.value().length > 0 || this.query().length > 0,
    ),
  );
  readonly inputPlaceholder = computed(() => {
    if (this.value().length > 0) {
      return '';
    }
    return resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder());
  });
  readonly shellClass = computed(() =>
    resolveFieldLabelShellClass({
      labelType: this.labelType(),
      size: this.labelSize(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
    }),
  );
  readonly computedLabelClass = computed(() =>
    resolveFieldLabelClass({
      labelType: this.labelType(),
      floated: this.floated(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
      hasIconLeft: this.hasIconLeft(),
    }),
  );
  readonly rows = computed(() => this.buildRows());
  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    return joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
    );
  });
  readonly ariaInvalidAttr = computed<boolean | null>(() => {
    if (this.isInvalid()) {
      return true;
    }
    return null;
  });
  readonly fieldClasses = computed(() => {
    const sizeKey = this.labelSize();
    const labelType = this.labelType();
    const isInset = labelType === 'inset';
    let minHeight = resolveFieldLabelControlHeight(sizeKey).replace(/^h-/, 'min-h-');
    if (labelType === 'in') {
      minHeight = 'min-h-12';
    }
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    const variant = this.variant();
    let variantKey: InputVariant = 'outlined';
    if (variant !== undefined) {
      variantKey = variant;
    }
    // Tags span several lines: the height of each label type is a minimum.
    const triggerExtras = toMinHeight(resolveFieldLabelTriggerExtras(labelType, sizeKey));
    // With an "in" label, the tags go below the floating label.
    const paddingY = labelType === 'in' ? 'pt-6 pb-ui-1' : 'py-ui-1';
    let disabledClass = '';
    if (this.isDisabled()) {
      disabledClass = cyrFieldDisabledStateClass;
    }
    return cn(
      'flex w-full cursor-text flex-wrap items-center gap-ui-1 rounded-md px-ui-3',
      paddingY,
      isInset
        ? 'border-0 bg-transparent shadow-none'
        : 'border transition-[color,border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25',
      // Hover only when editable and not focused.
      !isInset && !this.isDisabled() && !this.readonly() && !this.isInvalid() ? 'hover:border-ring/60' : '',
      isInset ? '' : cyrInputVariantClass[variantKey],
      minHeight,
      invalidClass,
      disabledClass,
      triggerExtras,
    );
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cancelSearch();
      this.unmountPortal();
    });
    effect(() => {
      const opened = this.open();
      const count = this.rows().length;
      this.appendTo();
      if (!opened || count === 0) {
        this.unmountPortal();
        return;
      }
      const generation = this.portalGeneration + 1;
      this.portalGeneration = generation;
      this.unmountPortal();
      queueMicrotask(() => {
        if (this.portalGeneration !== generation || !this.open() || this.rows().length === 0) {
          return;
        }
        this.mountPortal();
      });
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
  }

  hoverOption(index: number): void {
    if (!this.focusOnHover()) {
      return;
    }
    this.highlighted.set(index);
  }

  motionDisabled(): string | null {
    const motion = this.motionOptions();
    if (motion !== undefined && motion.disabled === true) {
      return 'true';
    }
    return null;
  }

  portalClass(): string {
    let position = 'absolute';
    if (this.usesBodyAppend()) {
      position = 'fixed';
    }
    const classes = [
      'cyr-chrome overflow-auto rounded-md border border-border bg-popover p-ui-1 text-popover-foreground shadow-md',
      position,
    ];
    const motion = this.motionOptions();
    if (motion !== undefined && motion.enterClass !== undefined) {
      classes.push(motion.enterClass);
    }
    return classes.join(' ');
  }

  panelZIndex(): number {
    return this.layer();
  }

  focus(): void {
    const inputRef = this.inputElement();
    if (inputRef !== undefined) {
      inputRef.nativeElement.focus();
    }
  }

  onQuery(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const separator = this.delimiter();
    if (separator !== undefined && this.containsDelimiter(target.value, separator)) {
      this.addMany(this.splitByDelimiter(target.value, separator), event);
      return;
    }
    this.query.set(target.value);
    this.search(target.value, event);
  }

  onInputKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape') {
      const visible = this.overlay.attached;
      this.closePanel();
      if (visible) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commitHighlightedOrQuery(event);
      return;
    }
    if (event.key === 'Tab' && this.addOnTab() && this.query().trim().length > 0) {
      event.preventDefault();
      this.addTag(this.query(), event);
      return;
    }
    if (event.key === 'Backspace' && this.query().length === 0 && this.value().length > 0) {
      this.remove(this.value().length - 1);
      return;
    }
    if (event.key === 'ArrowDown' && this.open()) {
      event.preventDefault();
      this.moveHighlight(1);
      return;
    }
    if (event.key === 'ArrowUp' && this.open()) {
      event.preventDefault();
      this.moveHighlight(-1);
      return;
    }
    if (event.key === 'ArrowLeft' && this.query().length === 0) {
      const tags = this.tagElements();
      const last = tags[tags.length - 1];
      if (last !== undefined) {
        event.preventDefault();
        last.nativeElement.focus();
      }
    }
  }

  onTagKeydown(event: KeyboardEvent, index: number): void {
    const tags = this.tagElements();
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      const previous = tags[index - 1];
      if (previous !== undefined) {
        previous.nativeElement.focus();
      }
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = tags[index + 1];
      if (next !== undefined) {
        next.nativeElement.focus();
        return;
      }
      this.focus();
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      this.remove(index);
      this.focus();
    }
  }

  onFocus(): void {
    this.focused.set(true);
    if (this.completeOnFocus()) {
      this.search(this.query(), new FocusEvent('focus'));
    }
  }

  onBlur(event: FocusEvent): void {
    this.focused.set(false);
    if (this.addOnBlur()) {
      this.addTag(this.query(), event);
    }
    this.closePanel();
    this.cvaTouched();
  }

  onPaste(event: ClipboardEvent): void {
    if (!this.addOnPaste() || this.isDisabled() || this.readonly()) {
      return;
    }
    const clipboard = event.clipboardData;
    if (clipboard === null) {
      return;
    }
    const text = clipboard.getData('text');
    if (text === undefined || text.length === 0) {
      return;
    }
    const separator = this.delimiter();
    if (separator === undefined && !text.includes(',')) {
      return;
    }
    event.preventDefault();
    let pattern: string | RegExp = ',';
    if (separator !== undefined) {
      pattern = separator;
    }
    // What was typed stays, except the part that was selected, which a paste replaces.
    let rest = this.query();
    const field = this.inputElement()?.nativeElement;
    if (field !== undefined) {
      const start = field.selectionStart ?? field.value.length;
      rest = field.value.slice(0, start) + field.value.slice(field.selectionEnd ?? start);
    }
    this.addMany(this.splitByDelimiter(text, pattern), event, rest);
  }

  choose(event: Event, option: TOption): void {
    event.preventDefault();
    this.addTag(this.optionValueText(option), event);
    this.onSelect.emit({ originalEvent: event, value: option });
    this.closePanel();
  }

  remove(index: number): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }
    const next = this.value().filter((_, itemIndex) => itemIndex !== index);
    this.commit(next);
  }

  optionLabelText(option: TOption): string {
    const accessor = this.optionLabel();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && this.isRecord(option)) {
      const value = option[accessor];
      if (typeof value === 'string') {
        return value;
      }
    }
    if (typeof option === 'string') {
      return option;
    }
    return String(option);
  }

  writeValue(value: string[] | null | undefined): void {
    // A form control without a value, or a model not set yet, writes undefined.
    if (value === null || value === undefined) {
      this.value.set([]);
      return;
    }
    this.value.set(value);
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  private commitHighlightedOrQuery(event: Event): void {
    const row = this.rows()[this.highlighted()];
    if (this.open() && row !== undefined && !row.header) {
      this.choose(event, row.option);
      return;
    }
    this.addTag(this.query(), event);
  }

  private addTag(raw: string, event: Event): void {
    const text = raw.trim();
    if (text.length === 0 || this.isDisabled() || this.readonly()) {
      return;
    }
    if (!this.allowDuplicate() && this.value().includes(text)) {
      this.setQuery('');
      return;
    }
    const limit = this.max();
    if (limit !== undefined && this.value().length >= limit) {
      return;
    }
    this.commit([...this.value(), text]);
    this.setQuery('');
    void event;
  }

  private addMany(parts: readonly string[], event: Event, rest = ''): void {
    let next = [...this.value()];
    for (const part of parts) {
      const text = part.trim();
      if (text.length === 0) {
        continue;
      }
      if (!this.allowDuplicate() && next.includes(text)) {
        continue;
      }
      const limit = this.max();
      if (limit !== undefined && next.length >= limit) {
        break;
      }
      next = [...next, text];
    }
    this.commit(next);
    this.setQuery(rest);
    void event;
  }

  /** Text left in the field after adding tags. The suggestions of the text that was there close. */
  private setQuery(text: string): void {
    this.query.set(text);
    const field = this.inputElement()?.nativeElement;
    if (field !== undefined && field.value !== text) {
      field.value = text;
    }
    this.closePanel();
  }

  private commit(next: string[]): void {
    this.value.set(next);
    this.cvaChange(next);
  }

  private search(query: string, event: Event): void {
    this.cancelSearch();
    if (!this.typeahead() && this.suggestions() === undefined) {
      this.closePanel();
      return;
    }
    if (query.trim().length < this.minQueryLength()) {
      this.closePanel();
      return;
    }
    this.queryTimer = setTimeout(() => {
      this.queryTimer = undefined;
      this.completeMethod.emit({ originalEvent: event, query });
      this.openPanel();
    }, this.delay());
  }

  private openPanel(): void {
    if (this.rows().length === 0 && this.suggestions() === undefined) {
      return;
    }
    if (!this.open()) {
      this.layer.set(cyrNextLayer());
      this.onShow.emit();
    }
    this.open.set(true);
    if (this.autoOptionFocus()) {
      this.highlighted.set(this.firstSelectableIndex());
      return;
    }
    this.highlighted.set(-1);
  }

  private cancelSearch(): void {
    if (this.queryTimer !== undefined) {
      clearTimeout(this.queryTimer);
      this.queryTimer = undefined;
    }
  }

  private closePanel(): void {
    // A search still waiting for its delay would open the panel again.
    this.cancelSearch();
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.highlighted.set(-1);
    this.onHide.emit();
  }

  private moveHighlight(direction: number): void {
    const rows = this.rows();
    if (rows.length === 0) {
      return;
    }
    let next = this.highlighted();
    for (let step = 0; step < rows.length; step += 1) {
      next += direction;
      if (next < 0) {
        next = rows.length - 1;
      }
      if (next >= rows.length) {
        next = 0;
      }
      const row = rows[next];
      if (row !== undefined && !row.header) {
        this.highlighted.set(next);
        return;
      }
    }
  }

  private firstSelectableIndex(): number {
    const index = this.rows().findIndex((row) => !row.header);
    if (index < 0) {
      return -1;
    }
    return index;
  }

  private buildRows(): InputTagsRow<TOption>[] {
    const source = this.suggestions();
    if (source === undefined) {
      return [];
    }
    const query = this.query().trim().toLowerCase();
    if (!this.group()) {
      const rows: InputTagsRow<TOption>[] = [];
      for (const option of source) {
        if (!this.matchesQuery(option, query)) {
          continue;
        }
        rows.push({ option, label: this.optionLabelText(option), header: false });
      }
      return rows;
    }
    const rows: InputTagsRow<TOption>[] = [];
    for (const groupOption of source) {
      const children = this.groupChildren(groupOption).filter((option) => this.matchesQuery(option, query));
      if (children.length === 0) {
        continue;
      }
      rows.push({ option: groupOption, label: this.optionLabelText(groupOption), header: true });
      for (const option of children) {
        rows.push({ option, label: this.optionLabelText(option), header: false });
      }
    }
    return rows;
  }

  private matchesQuery(option: TOption, query: string): boolean {
    if (this.isOptionDisabled(option)) {
      return false;
    }
    if (query.length === 0) {
      return true;
    }
    return this.optionLabelText(option).toLowerCase().includes(query);
  }

  private groupChildren(option: TOption): TOption[] {
    if (!this.isRecord(option)) {
      return [];
    }
    const nested = option[this.optionGroupChildren()];
    if (!Array.isArray(nested)) {
      return [];
    }
    const children: TOption[] = [];
    for (const item of nested) {
      children.push(item as TOption);
    }
    return children;
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    this.overlay.attach();
  }

  private unmountPortal(): void {
    this.overlay.detach(false);
  }

  /** With appendTo self the panel hangs below the field, as wide as it. */
  private placeInside(panel: HTMLElement, anchor: HTMLElement, container: HTMLElement): boolean {
    if (container !== this.hostRef.nativeElement && container !== anchor) {
      return false;
    }
    panel.style.top = '100%';
    panel.style.left = '0px';
    panel.style.marginTop = '4px';
    panel.style.width = '100%';
    cyrFlipInside(panel, container, container);
    return true;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.appendTo();
    if (target === 'self' || target === null || target === undefined) {
      const root = this.rootElement();
      if (root !== undefined) {
        return root.nativeElement;
      }
      return this.hostRef.nativeElement;
    }
    if (target instanceof HTMLElement) {
      return target;
    }
    if (typeof target === 'object' && 'nativeElement' in target && target.nativeElement instanceof HTMLElement) {
      return target.nativeElement;
    }
    return this.document.body;
  }

  private usesBodyAppend(): boolean {
    return this.resolveAppendContainer() === this.document.body;
  }

  private handleOutside(event: PointerEvent): void {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (this.hostRef.nativeElement.contains(target)) {
      return;
    }
    if (this.portalRootEl !== undefined && this.portalRootEl.contains(target)) {
      return;
    }
    this.closePanel();
  }

  private containsDelimiter(text: string, separator: string | RegExp): boolean {
    if (typeof separator === 'string') {
      return text.includes(separator);
    }
    return separator.test(text);
  }

  private splitByDelimiter(text: string, separator: string | RegExp): string[] {
    return text.split(separator);
  }

  private optionValueText(option: TOption): string {
    const accessor = this.optionValue();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && this.isRecord(option)) {
      const value = option[accessor];
      if (typeof value === 'string') {
        return value;
      }
    }
    return this.optionLabelText(option);
  }

  private isOptionDisabled(option: TOption): boolean {
    const accessor = this.optionDisabled();
    if (typeof accessor === 'function') {
      return accessor(option);
    }
    if (typeof accessor === 'string' && this.isRecord(option)) {
      return option[accessor] === true;
    }
    return false;
  }

  private isRecord(value: TOption): value is TOption & Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
