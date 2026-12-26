import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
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
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { injectCyrFormField, nextCyrFieldId, joinCyrIds } from '../utils/form-field';
import { CyrCountryFlagDirective } from '../country-flag/country-flag.directive';
import { type CyrCountryCodeFormat, readOptionCountryCode } from '../country-flag/country-codes';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer, cyrOverlayContains } from '../overlay/overlay';
import { CyrI18n } from '../utils/i18n';
import {
  cyrFieldDisabledStateClass,
  cyrHelpTextClass,
  cyrInvalidTextClass,
  cyrInputInvalidClass,
  cyrInputVariantClass,
} from '../utils/classes';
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
  type CyrAppendToTarget,
  type CyrOption,
} from '../utils/models';
import { type CascadeSelectChangeEvent, type CascadeSelectOptionTemplateContext } from './cascade-select.models';

interface CascadeNode<TOption> {
  option: TOption;
  label: string;
  value: unknown;
  children: CascadeNode<TOption>[];
  disabled: boolean;
}

/** Counter for the ids of each instance, unique within the page. */
let nextId = 0;

/** What a press on the panel is left to focus: fields to write in. */
const WRITABLE = 'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]';

@Component({
  selector: 'cyr-cascade-select',
  exportAs: 'cyrCascadeSelect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent, CyrCountryFlagDirective],
  host: { class: 'relative block cyr-chrome' },
  template: `
    <div [class]="shellClass()">
      @if (label().length > 0) {
        <label [id]="labelId" [attr.for]="triggerId" [class]="computedLabelClass()" (mousedown)="onFieldMouseDown($event)">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
      }
      <div
        #triggerWrap
        [class]="triggerWrapClasses()"
        (mousedown)="onFieldMouseDown($event)"
        (click)="onWrapClick($event)"
        (focusin)="focused.set(true)"
        (focusout)="onFocusOut($event)"
      >
        <button
          #trigger
          type="button"
          [id]="triggerId"
          class="flex min-w-0 flex-1 cursor-pointer items-center justify-between self-stretch bg-transparent text-left outline-none disabled:cursor-not-allowed"
          role="combobox"
          aria-haspopup="tree"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="panelId"
          [disabled]="isDisabled()"
          [attr.aria-label]="ariaLabel() ?? placeholderName()"
          [attr.aria-labelledby]="labelledBy()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="isInvalid() ? true : null"
          [attr.aria-required]="isRequired() ? true : null"
          (click)="onTriggerClick()"
          (keydown)="onTriggerKey($event)"
        >
          <span class="min-w-0 flex-1 truncate" [class.pt-5]="labelType() === 'in'">
            @if (valueTemplate(); as valueTpl) {
              @if (valueContext(); as context) {
                <ng-container *ngTemplateOutlet="valueTpl; context: context" />
              } @else {
                <span [class]="displayLabelClasses()">{{ displayText() }}</span>
              }
            } @else {
              <span [class]="displayLabelClasses()">{{ displayText() }}</span>
            }
          </span>
          <span class="inline-flex items-center text-muted-foreground" aria-hidden="true">
            @if (loading()) {
              @if (loadingIconTemplate(); as loadTpl) {
                <ng-container *ngTemplateOutlet="loadTpl" />
              } @else {
                <cyr-builtin-icon [icon]="loadingIcon()" fallback="spinner" spin />
              }
            } @else if (triggerIconTemplate(); as triggerTpl) {
              <ng-container *ngTemplateOutlet="triggerTpl" />
            } @else {
              <cyr-builtin-icon [icon]="triggerIcon()" fallback="chevron-down" />
            }
          </span>
        </button>
        @if (showClear() && hasValue() && !isDisabled()) {
          <button type="button" class="inline-flex size-5 items-center justify-center text-muted-foreground" [attr.aria-label]="texts().common.clear" (click)="clear($event)">
            @if (clearIconTemplate(); as clearTpl) {
              <ng-container *ngTemplateOutlet="clearTpl" />
            } @else {
              <cyr-builtin-icon [icon]="clearIcon()" fallback="times" sizeClass="size-3.5" />
            }
          </button>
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
        [style.z-index]="layer()"
        role="tree"
        (keydown)="onTreeKey($event)"
        (mousedown)="onPanelMouseDown($event)"
        (focusin)="focused.set(true)"
        (focusout)="onPanelFocusOut($event)"
      >
        @if (headerTemplate(); as headerTpl) {
          <div class="px-ui-3 pt-ui-3 pb-ui-1">
            <ng-container *ngTemplateOutlet="headerTpl" />
          </div>
        }
        <ng-container *ngTemplateOutlet="nodeList; context: { $implicit: roots(), level: 0 }" />
        @if (footerTemplate(); as footerTpl) {
          <div class="px-ui-1 pb-ui-1">
            <ng-container *ngTemplateOutlet="footerTpl" />
          </div>
        }
      </div>
    </ng-template>

    <!-- Each open level is shown as a floating panel next to its parent item. -->
    <ng-template #nodeList let-nodes let-level="level">
      <ul [attr.role]="level === 0 ? 'none' : 'group'" class="flex flex-col gap-px p-ui-1">
        @for (node of nodes; track node.label; let index = $index) {
          <li role="none" class="relative">
            <button
              data-cyr-ripple="item"
              type="button"
              role="treeitem"
              class="flex w-full cursor-pointer items-center gap-ui-2 rounded-sm px-ui-3 py-ui-2 text-left text-ui text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50"
              [id]="itemId(level, index)"
              [class.bg-accent]="isFocusedItem(node, level) || expandedAttr(node) === true"
              [attr.tabindex]="isFocusedItem(node, level) ? 0 : -1"
              [attr.aria-label]="node.label"
              [attr.aria-expanded]="expandedAttr(node)"
              [attr.aria-selected]="isSelected(node)"
              [attr.aria-level]="level + 1"
              [attr.aria-posinset]="index + 1"
              [attr.aria-setsize]="nodes.length"
              [disabled]="node.disabled"
              (click)="activate($event, node, level)"
              (mouseenter)="hover(node, level)"
            >
              <span class="flex min-w-0 flex-1 items-center gap-ui-2">
                @if (optionTemplate(); as optionTpl) {
                  <ng-container *ngTemplateOutlet="optionTpl; context: optionContext(node)" />
                } @else {
                  @if (countryFlags() && countryCodeOf(node.option); as code) {
                    <span [cyrCountryFlag]="code" [flagFormat]="countryCodeFormat()"></span>
                  }
                  <span class="truncate">{{ node.label }}</span>
                }
              </span>
              @if (node.children.length > 0) {
                <span class="inline-flex text-muted-foreground" aria-hidden="true">
                  @if (groupIconTemplate(); as iconTpl) {
                    <ng-container *ngTemplateOutlet="iconTpl" />
                  } @else {
                    <cyr-builtin-icon [icon]="groupIcon()" fallback="chevron-right" sizeClass="size-3.5" />
                  }
                </span>
              }
            </button>
            @if (node.children.length > 0 && expandedAttr(node) === true) {
              <div
                data-cascade-submenu
                class="cyr-overlay-panel absolute top-[calc(-0.25rem-1px)] left-full z-10 ml-ui-1 min-w-48 origin-top-left rounded-md border border-border bg-popover shadow-md data-flip:right-full data-flip:left-auto data-flip:mr-ui-1 data-flip:ml-0 data-flip:origin-top-right"
              >
                <ng-container *ngTemplateOutlet="nodeList; context: { $implicit: node.children, level: level + 1 }" />
              </div>
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrCascadeSelectComponent),
      multi: true,
    },
  ],
})
export class CyrCascadeSelectComponent<TValue = string, TOption = CyrOption> implements ControlValueAccessor {
  readonly value = model<TValue | null>(null);
  readonly options = input<readonly TOption[]>([]);
  readonly optionLabel = input('label');
  readonly optionValue = input('value');
  readonly optionGroupChildren = input('items');
  /** Shows the country flag of each option (`cyrCountryFlag` directive). */
  readonly countryFlags = input(false, { transform: booleanAttribute });
  /** Option property that holds the country code (ISO-2 or ISO-3). */
  readonly countryCodeField = input('code');
  /** Code format: `auto` (by length), `iso2` or `iso3`. */
  readonly countryCodeFormat = input<CyrCountryCodeFormat>('auto');
  readonly label = input('');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input<string | undefined>(undefined);
  /** Text that replaces the placeholder while `loading` is active. */
  readonly loadingText = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  private readonly formField = injectCyrFormField();
  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly loading = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly triggerIcon = input<string | undefined>(undefined);
  readonly loadingIcon = input<string | undefined>(undefined);
  readonly clearIcon = input<string | undefined>(undefined);
  readonly groupIcon = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Id of one or more elements (space separated) that label the combobox. */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly onChange = output<CascadeSelectChangeEvent<TValue>>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly open = signal(false);
  readonly focused = signal(false);
  /** z-index of the panel, taken each time it opens. */
  protected readonly layer = signal(0);
  readonly activePath = signal<readonly CascadeNode<TOption>[]>([]);
  /** Item with visual focus (keyboard / hover), independent of the open groups. */
  readonly focusedItem = signal<{ node: CascadeNode<TOption>; level: number } | null>(null);
  readonly panelId = `cyr-cascade-select-panel-${nextId}`;
  readonly helpTextId = `cyr-cascade-select-help-${nextId++}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );
  readonly resolvedAriaDescribedBy = computed<string | null>(() => {
    return joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
    );
  });
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;
  private readonly destroyRef = inject(DestroyRef);
  private readonly triggerElement = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly triggerWrap = viewChild<ElementRef<HTMLElement>>('triggerWrap');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');
  readonly valueTemplate = contentChild<TemplateRef<CascadeSelectOptionTemplateContext<TOption>>>('value');
  readonly optionTemplate = contentChild<TemplateRef<CascadeSelectOptionTemplateContext<TOption>>>('option');
  readonly headerTemplate = contentChild<TemplateRef<void>>('header');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly triggerIconTemplate = contentChild<TemplateRef<void>>('triggericon');
  readonly loadingIconTemplate = contentChild<TemplateRef<void>>('loadingicon');
  readonly groupIconTemplate = contentChild<TemplateRef<void>>('groupicon');
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  private readonly formDisabled = signal(false);
  private cvaChange: (value: TValue | null) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.triggerElement()?.nativeElement,
    container: () => this.resolveAppendContainer(),
    placement: () => ({ matchWidth: 'min' }),
    place: (panel, anchor, container) => this.placeInside(panel, anchor, container),
    inside: () => [this.hostRef.nativeElement],
    outside: (event) => this.handleOutside(event),
  });

  /** The open panel. */
  private get portalRootEl(): HTMLElement | undefined {
    return this.overlay.element;
  }

  private portalGeneration = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.unmountPortal();
    });
    effect(() => {
      if ((this.loading() || this.isDisabled()) && this.open()) {
        untracked(() => this.close());
      }
    });
    // Whenever the open path changes, submenus that do not fit open to the left.
    effect(() => {
      this.activePath();
      if (this.open() && isPlatformBrowser(this.platformId)) {
        setTimeout(() => this.placeSubmenus());
      }
    });
    // On close, submenus return to their initial state.
    effect(() => {
      if (!this.open()) {
        this.activePath.set([]);
        this.focusedItem.set(null);
      }
    });
    effect(() => {
      const opened = this.open();
      this.appendTo();
      if (!opened) {
        this.unmountPortal();
        return;
      }
      const generation = this.portalGeneration + 1;
      this.portalGeneration = generation;
      this.unmountPortal();
      queueMicrotask(() => {
        if (this.portalGeneration !== generation || !this.open()) {
          return;
        }
        this.mountPortal();
      });
    });
  }

  portalClass(): string {
    let position = 'absolute';
    if (this.usesBodyAppend()) {
      position = 'fixed';
    }
    return `cyr-chrome cyr-overlay-panel flex min-w-56 flex-col rounded-md border border-border bg-popover shadow-md ${position}`;
  }
  readonly roots = computed(() => this.toNodes(this.options()));
  readonly columns = computed(() => {
    const levels: CascadeNode<TOption>[][] = [this.roots()];
    for (const node of this.activePath()) {
      if (node.children.length > 0) {
        levels.push(node.children);
      }
    }
    return levels;
  });
  readonly selectedLabel = computed(() => {
    const current = this.value();
    const found = this.findNode(this.roots(), current);
    if (found === undefined) {
      return this.placeholder() ?? this.texts().common.select;
    }
    return found.label;
  });
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly triggerId = nextCyrFieldId('cyr-cascade-select');
  readonly labelId = nextCyrFieldId('cyr-cascade-select-label');
  /** Without a label, the placeholder names the trigger, as it does for a native input. */
  protected readonly placeholderName = computed(() => (this.labelledBy() === null ? this.placeholder() || null : null));

  readonly labelledBy = computed<string | null>(() => {
    const external = this.ariaLabelledBy();
    if (external !== undefined && external.length > 0) {
      return external;
    }
    if (this.label().length > 0 && this.ariaLabel() === undefined) {
      return this.labelId;
    }
    return null;
  });
  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused() || this.open() || this.loading(), this.hasValue()),
  );
  readonly resolvedLoadingText = computed(() => this.loadingText() ?? this.texts().options.loading);
  readonly visiblePlaceholder = computed(() => {
    if (this.loading()) {
      return this.resolvedLoadingText();
    }
    return resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder() ?? this.texts().common.select);
  });
  readonly displayText = computed(() => {
    if (!this.hasValue()) {
      return this.visiblePlaceholder();
    }
    return this.selectedLabel();
  });
  readonly displayLabelClasses = computed(() => {
    if (!this.hasValue()) {
      return 'text-muted-foreground';
    }
    return 'text-foreground';
  });
  readonly labelSize = computed(() => resolveFieldLabelSize(this.controlSize()));
  readonly shellClass = computed(() =>
    resolveFieldLabelShellClass({
      labelType: this.labelType(),
      size: this.labelSize(),
      invalid: this.isInvalid(),
      disabled: this.isDisabled(),
    }),
  );
  readonly computedLabelClass = computed(() =>
    cn(
      resolveFieldLabelClass({
        labelType: this.labelType(),
        floated: this.floated(),
        invalid: this.isInvalid(),
        disabled: this.isDisabled(),
        hasIconLeft: false,
      }),
      // Opens the panel: button cursor, not text cursor (relevant for inset).
      'cursor-pointer',
    ),
  );
  readonly triggerWrapClasses = computed(() => {
    const labelType = this.labelType();
    const sizeKey = this.labelSize();
    const isInset = labelType === 'inset';
    const triggerExtras = resolveFieldLabelTriggerExtras(labelType, sizeKey);
    let invalidClass = '';
    if (this.isInvalid()) {
      invalidClass = cyrInputInvalidClass;
    }
    let variantClass = '';
    if (!isInset) {
      variantClass = cyrInputVariantClass[this.resolvedVariant()];
    }
    let disabledClass = '';
    if (this.isDisabled()) {
      disabledClass = cyrFieldDisabledStateClass;
    }
    return cn(
      'flex w-full cursor-pointer items-center gap-ui-1 rounded-md px-ui-3 text-ui',
      isInset
        ? 'border-0 bg-transparent shadow-none'
        : 'border focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25',
      variantClass,
      labelType === 'in' ? '' : resolveFieldLabelControlHeight(sizeKey),
      invalidClass,
      disabledClass,
      triggerExtras,
    );
  });

  private resolvedVariant(): InputVariant {
    const v = this.variant();
    if (v !== undefined) {
      return v;
    }
    return 'outlined';
  }

  hasValue(): boolean {
    const current: unknown = this.value();
    if (current === null || current === undefined) {
      return false;
    }
    // A form without a value can write an empty text, which can also be the value of an option.
    return current !== '' || this.findNode(this.roots(), current) !== undefined;
  }

  /** The focus leaves the field, or the panel, for something that is in neither. */
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && cyrOverlayContains([this.portalRootEl, this.triggerWrap()?.nativeElement], next)) {
      return;
    }
    this.focused.set(false);
    this.close();
    this.cvaTouched();
  }

  /** The panel stays open when the focus is lost to nowhere, as when a mobile keyboard is hidden. */
  onPanelFocusOut(event: FocusEvent): void {
    if (event.relatedTarget !== null) {
      this.onFocusOut(event);
    }
  }

  /**
   * A press on the field keeps the focus it already has: losing it would close the panel, and the
   * click would open it again.
   */
  onFieldMouseDown(event: MouseEvent): void {
    if (this.focused()) {
      event.preventDefault();
    }
  }

  /** A press on the panel keeps the focus too, except on what is written in. */
  onPanelMouseDown(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest(WRITABLE) === null) {
      event.preventDefault();
    }
  }

  onTriggerClick(): void {
    this.toggle();
    // Some browsers do not focus a button when it is pressed.
    this.focusTrigger();
  }

  onWrapClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    if (target.closest('button') !== null) {
      return;
    }
    this.toggle();
    const trigger = this.triggerElement();
    if (trigger !== undefined) {
      trigger.nativeElement.focus();
    }
  }

  toggle(): void {
    // While loading there are no options to show.
    if (this.isDisabled() || (this.loading() && !this.open())) {
      return;
    }
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    this.onShow.emit();
  }

  onTriggerKey(event: KeyboardEvent): void {
    const key = event.key;
    if (key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (key === ' ' || key === 'Enter' || key === 'ArrowDown') {
      event.preventDefault();
      if (this.isDisabled() || this.loading()) {
        return;
      }
      if (!this.open()) {
        this.openWithFocus();
        return;
      }
      this.focusCurrentItem();
    }
  }

  onTreeKey(event: KeyboardEvent): void {
    const key = event.key;
    if (key === 'Tab') {
      // No preventDefault: focus returns to the combobox and native Tab moves to the previous/next element.
      // The panel becomes inert right away, before native Tab computes the next focus.
      if (this.portalRootEl !== undefined) {
        this.portalRootEl.inert = true;
      }
      this.close();
      this.focusTrigger();
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      this.focusTrigger();
      return;
    }
    const current = this.focusedItem();
    if (current === null) {
      return;
    }
    const { node, level } = current;
    const column = this.columns()[level] ?? [];
    const index = column.indexOf(node);
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Home':
      case 'End': {
        event.preventDefault();
        const next = this.findEnabled(column, index, key);
        if (next !== undefined) {
          // Moving to a sibling closes the deeper levels.
          this.activePath.set(this.activePath().slice(0, level));
          this.moveFocus(next, level);
        }
        return;
      }
      case 'ArrowRight': {
        event.preventDefault();
        if (node.children.length === 0) {
          return;
        }
        if (this.activePath()[level] !== node) {
          this.replaceActive(level, node);
          return;
        }
        this.focusFirstChild(node, level);
        return;
      }
      case 'ArrowLeft': {
        event.preventDefault();
        if (node.children.length > 0 && this.activePath()[level] === node) {
          this.activePath.set(this.activePath().slice(0, level));
          return;
        }
        const parent = this.activePath()[level - 1];
        if (level > 0 && parent !== undefined) {
          this.moveFocus(parent, level - 1);
        }
        return;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (node.children.length > 0) {
          this.replaceActive(level, node);
          this.focusFirstChild(node, level);
          return;
        }
        this.activate(event, node, level);
        this.focusTrigger();
        return;
      }
      default:
        return;
    }
  }

  itemId(level: number, index: number): string {
    return `${this.panelId}-${level}-${index}`;
  }

  isFocusedItem(node: CascadeNode<TOption>, level: number): boolean {
    const current = this.focusedItem();
    return current !== null && current.node === node && current.level === level;
  }

  activate(event: Event, node: CascadeNode<TOption>, level: number): void {
    if (node.disabled || this.isDisabled()) {
      return;
    }
    this.replaceActive(level, node);
    this.focusedItem.set({ node, level });
    if (node.children.length > 0) {
      // The keyboard goes on from the item that was pressed.
      this.scheduleDomFocus();
      return;
    }
    const selected = node.value as TValue;
    this.value.set(selected);
    this.cvaChange(selected);
    this.cvaTouched();
    this.onChange.emit({ originalEvent: event, value: selected });
    this.close();
  }

  /** On hover, the item's submenu opens and deeper levels close. */
  hover(node: CascadeNode<TOption>, level: number): void {
    if (node.disabled) {
      return;
    }
    this.focusedItem.set({ node, level });
    if (node.children.length > 0) {
      this.replaceActive(level, node);
      return;
    }
    this.activePath.set(this.activePath().slice(0, level));
  }

  expandedAttr(node: CascadeNode<TOption>): boolean | null {
    if (node.children.length === 0) {
      return null;
    }
    return this.activePath().includes(node);
  }

  isSelected(node: CascadeNode<TOption>): boolean {
    return Object.is(node.value, this.value());
  }

  optionContext(node: CascadeNode<TOption>): CascadeSelectOptionTemplateContext<TOption> {
    return { $implicit: node.option };
  }

  valueContext(): CascadeSelectOptionTemplateContext<TOption> | null {
    const found = this.findNode(this.roots(), this.value());
    if (found !== undefined) {
      return { $implicit: found.option };
    }
    return null;
  }

  clear(event: Event): void {
    event.stopPropagation();
    if (this.isDisabled()) {
      return;
    }
    this.value.set(null);
    this.cvaChange(null);
    this.cvaTouched();
    this.onChange.emit({ originalEvent: event, value: null });
    // The button goes away, with the focus if it had it.
    this.focusTrigger();
  }

  writeValue(value: TValue | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: TValue | null) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  /**
   * If any submenu overflows the viewport on the right, the whole open chain unfolds
   * to the left (each level next to its parent), unless that side clips more.
   */
  private placeSubmenus(): void {
    const root = this.portalRootEl;
    if (root === undefined) {
      return;
    }
    const margin = 8;
    const viewport = this.document.documentElement.clientWidth;
    const menus = Array.from(root.querySelectorAll<HTMLElement>('[data-cascade-submenu]'));
    if (menus.length === 0) {
      return;
    }
    const setFlip = (flip: boolean): void => {
      for (const menu of menus) {
        menu.toggleAttribute('data-flip', flip);
      }
    };
    setFlip(false);
    const overflowRight = Math.max(...menus.map((menu) => menu.getBoundingClientRect().right)) - (viewport - margin);
    if (overflowRight <= 0) {
      return;
    }
    setFlip(true);
    const overflowLeft = margin - Math.min(...menus.map((menu) => menu.getBoundingClientRect().left));
    if (overflowLeft > overflowRight) {
      setFlip(false);
    }
  }

  private close(): void {
    if (!this.open()) {
      return;
    }
    if (this.focused()) {
      // The focus the panel has goes back to the field, before the panel goes away with it.
      this.triggerElement()?.nativeElement.focus({ preventScroll: true });
    }
    this.open.set(false);
    this.onHide.emit();
  }

  /** Opens the panel with focus on the selected option (expanding its parents) or on the first one. */
  private openWithFocus(): void {
    const path = this.findPath(this.roots(), this.value());
    const leaf = path?.[path.length - 1];
    if (path !== undefined && leaf !== undefined) {
      this.activePath.set(path.slice(0, -1));
      this.focusedItem.set({ node: leaf, level: path.length - 1 });
    } else {
      const first = this.findEnabled(this.roots(), -1, 'ArrowDown');
      this.activePath.set([]);
      this.focusedItem.set(first === undefined ? null : { node: first, level: 0 });
    }
    this.open.set(true);
    this.onShow.emit();
    this.focusCurrentItem();
  }

  private focusCurrentItem(): void {
    if (this.focusedItem() === null) {
      const first = this.findEnabled(this.roots(), -1, 'ArrowDown');
      if (first === undefined) {
        return;
      }
      this.focusedItem.set({ node: first, level: 0 });
    }
    this.scheduleDomFocus();
  }

  private moveFocus(node: CascadeNode<TOption>, level: number): void {
    this.focusedItem.set({ node, level });
    this.scheduleDomFocus();
  }

  private focusFirstChild(node: CascadeNode<TOption>, level: number): void {
    const child = this.findEnabled(node.children, -1, 'ArrowDown');
    if (child !== undefined) {
      this.moveFocus(child, level + 1);
    }
  }

  /** Moves real focus to the active item once the panel is rendered. */
  private scheduleDomFocus(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    setTimeout(() => {
      const current = this.focusedItem();
      if (current === null || !this.open()) {
        return;
      }
      this.overlay.view?.detectChanges();
      const index = (this.columns()[current.level] ?? []).indexOf(current.node);
      this.document.getElementById(this.itemId(current.level, index))?.focus();
    });
  }

  private focusTrigger(): void {
    this.triggerElement()?.nativeElement.focus();
  }

  private findEnabled(
    column: readonly CascadeNode<TOption>[],
    from: number,
    key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End',
  ): CascadeNode<TOption> | undefined {
    if (key === 'Home') {
      return column.find((node) => !node.disabled);
    }
    if (key === 'End') {
      return [...column].reverse().find((node) => !node.disabled);
    }
    const step = key === 'ArrowDown' ? 1 : -1;
    for (let i = from + step; i >= 0 && i < column.length; i += step) {
      const node = column[i];
      if (node !== undefined && !node.disabled) {
        return node;
      }
    }
    return undefined;
  }

  private findPath(nodes: readonly CascadeNode<TOption>[], value: unknown): CascadeNode<TOption>[] | undefined {
    if (value === null || value === undefined) {
      return undefined;
    }
    for (const node of nodes) {
      if (node.children.length === 0 && Object.is(node.value, value)) {
        return [node];
      }
      const nested = this.findPath(node.children, value);
      if (nested !== undefined) {
        return [node, ...nested];
      }
    }
    return undefined;
  }

  private replaceActive(level: number, node: CascadeNode<TOption>): void {
    const next = this.activePath().slice(0, level);
    next.push(node);
    this.activePath.set(next);
  }

  private toNodes(options: readonly TOption[]): CascadeNode<TOption>[] {
    return options.map((option) => {
      let children: CascadeNode<TOption>[] = [];
      if (this.isRecord(option)) {
        const nested = option[this.optionGroupChildren()];
        if (Array.isArray(nested)) {
          children = this.toNodes(nested as TOption[]);
        }
      }
      return {
        option,
        label: this.read(option, this.optionLabel()),
        value: this.readValue(option),
        children,
        disabled: this.isRecord(option) && option['disabled'] === true,
      };
    });
  }

  private findNode(nodes: readonly CascadeNode<TOption>[], value: unknown): CascadeNode<TOption> | undefined {
    for (const node of nodes) {
      if (Object.is(node.value, value) && node.children.length === 0) {
        return node;
      }
      const nested = this.findNode(node.children, value);
      if (nested !== undefined) {
        return nested;
      }
    }
    return undefined;
  }

  private read(option: TOption, key: string): string {
    const label = this.isRecord(option) ? option[key] : undefined;
    if (typeof label === 'string' || typeof label === 'number') {
      return String(label);
    }
    return String(option);
  }

  private readValue(option: TOption): unknown {
    if (!this.isRecord(option)) {
      return option;
    }
    const key = this.optionValue();
    if (key in option) {
      return option[key];
    }
    return option;
  }

  private isRecord(value: TOption): value is TOption & Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    this.layer.set(cyrNextLayer());
    this.overlay.attach();
  }

  private unmountPortal(): void {
    this.overlay.detach();
  }

  /** With appendTo self the panel hangs below the field, not the host: it also holds the label. */
  private placeInside(panel: HTMLElement, anchor: HTMLElement, container: HTMLElement): boolean {
    if (container !== this.hostRef.nativeElement) {
      return false;
    }
    const field = anchor.parentElement ?? anchor;
    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    panel.style.top = `${field.getBoundingClientRect().bottom - hostRect.top}px`;
    panel.style.left = '0px';
    panel.style.marginTop = '4px';
    cyrFlipInside(panel, field, container);
    return true;
  }

  private resolveAppendContainer(): HTMLElement {
    const target = this.appendTo();
    if (target === 'self' || target === null || target === undefined) {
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
    this.close();
    // On some touch devices a tap on something that takes no focus leaves it in the field.
    if (event.pointerType === 'touch') {
      this.triggerElement()?.nativeElement.blur();
    }
  }

  countryCodeOf(option: unknown): string | null {
    return readOptionCountryCode(option, this.countryCodeField());
  }
}
