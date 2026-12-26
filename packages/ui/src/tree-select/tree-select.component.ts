import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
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
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { injectCyrFormField, joinCyrIds, optionalBooleanAttribute } from '../utils/form-field';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrOverlayRef, cyrFlipInside, cyrNextLayer, cyrOverlayContains } from '../overlay/overlay';
import { toMinHeight } from '../utils/min-height';
import { CyrI18n, cyrFormat } from '../utils/i18n';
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
import { type InputSize, type InputVariant, type LabelType, type CyrAppendToTarget } from '../utils/models';
import {
  type TreeSelectChangeEvent,
  type TreeSelectCheckboxIconTemplateContext,
  type TreeSelectDisplay,
  type TreeSelectFilterEvent,
  type TreeSelectFilterMode,
  type TreeSelectHeaderTemplateContext,
  type TreeSelectNodeEvent,
  type TreeSelectNodeTemplateContext,
  type TreeSelectSelectionMode,
  type TreeSelectTogglerIconTemplateContext,
  type TreeSelectValue,
  type TreeSelectValueTemplateContext,
  type CyrTreeSelectNode,
} from './tree-select.models';

/** Visible row of the tree (nodes are flattened for keyboard navigation). */
interface TreeRow<TData> {
  node: CyrTreeSelectNode<TData>;
  level: number;
  posinset: number;
  setsize: number;
  parentKey: string | null;
  domId: string;
}

let treeSelectSequence = 0;

/** What a press on the panel is left to focus: fields to write in and the nodes. */
const PRESS_FOCUSES = 'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable], [role="treeitem"]';

@Component({
  selector: 'cyr-tree-select',
  exportAs: 'cyrTreeSelect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'relative cyr-chrome',
    '[class.block]': 'fluid() !== true',
    '[class.w-full]': 'fluid() === true',
  },
  template: `
    <div [class]="shellClass()">
      @if (label().length > 0) {
        <label [id]="labelId" [attr.for]="resolvedInputId()" [class]="computedLabelClass()" (mousedown)="onFieldMouseDown($event)">{{ label() }}@if (isRequired()) {<span aria-hidden="true" class="ms-0.5 text-destructive">*</span>}</label>
      }
      <div #triggerWrap [class]="triggerClasses()" (mousedown)="onFieldMouseDown($event)" (click)="onTriggerClick($event)">
        <button
          #trigger
          type="button"
          role="combobox"
          aria-haspopup="tree"
          [id]="resolvedInputId()"
          [attr.tabindex]="tabindex()"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="open() ? treeId : null"
          [disabled]="isDisabled()"
          [attr.aria-label]="ariaLabel() ?? placeholderName()"
          [attr.aria-labelledby]="resolvedAriaLabelledBy()"
          [attr.aria-describedby]="resolvedAriaDescribedBy()"
          [attr.aria-invalid]="isInvalid() ? true : null"
          [attr.aria-required]="isRequired() ? true : null"
          [attr.aria-busy]="loading() || null"
          class="flex min-w-0 flex-1 cursor-pointer items-center bg-transparent text-start outline-none disabled:cursor-not-allowed"
          [class.self-stretch]="labelType() === 'in'"
          [class.pt-6]="labelType() === 'in'"
          (keydown)="onTriggerKey($event)"
          (focus)="onTriggerFocus($event)"
          (blur)="onTriggerBlur($event)"
        >
          @if (valueTemplate(); as valTpl) {
            <ng-container *ngTemplateOutlet="valTpl; context: valueContext()" />
          } @else if (selectedNodes().length === 0) {
            <span class="truncate text-muted-foreground">{{ visiblePlaceholder() }}</span>
          } @else if (display() === 'chip') {
            <span class="flex min-w-0 flex-wrap gap-ui-1 py-ui-1">
              @for (node of selectedNodes(); track node.key) {
                <span class="inline-flex max-w-full items-center rounded-sm bg-muted px-ui-2 py-0.5 text-ui-xs text-foreground">
                  <span class="truncate">{{ node.label }}</span>
                </span>
              }
            </span>
          } @else {
            <span class="truncate text-foreground">{{ selectedText() }}</span>
          }
        </button>
        <div class="ml-ui-2 flex shrink-0 items-center gap-ui-1">
          @if (shouldShowClear()) {
            <button
              type="button"
              tabindex="-1"
              [attr.aria-label]="texts().common.clear"
              class="inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
              (click)="clear($event)"
            >
              @if (clearIconTemplate(); as clrTpl) {
                <ng-container *ngTemplateOutlet="clrTpl" />
              } @else {
                <cyr-builtin-icon fallback="times" sizeClass="size-3.5" />
              }
            </button>
          }
          <span class="inline-flex items-center text-muted-foreground" aria-hidden="true">
            @if (loading()) {
              <cyr-builtin-icon fallback="spinner" spin />
            } @else if (triggerIconTemplate(); as trgTpl) {
              <ng-container *ngTemplateOutlet="trgTpl" />
            } @else {
              <cyr-builtin-icon [icon]="dropdownIcon()" fallback="chevron-down" />
            }
          </span>
        </div>
      </div>
    </div>
    @if (invalidTextVisible()) {
      <small [id]="invalidTextId" [class]="invalidTextClass">{{ invalidMessage() }}</small>
    }
    @if (helpText().length > 0) {
      <small [id]="helpTextId" [class]="helpTextClass">{{ helpText() }}</small>
    }
    <span class="sr-only" role="status" aria-live="polite">{{ liveStatusMessage() }}</span>

    <ng-template #panelPortal>
      <div
        [class]="portalClass()"
        [style.z-index]="layer()"
        (keydown)="onPanelKeydown($event)"
        (mousedown)="onPanelMouseDown($event)"
        (focusin)="onPanelFocusIn($event)"
        (focusout)="onPanelFocusOut($event)"
      >
        @if (headerTemplate(); as hdrTpl) {
          <div class="border-b border-border px-ui-2 py-ui-1.5">
            <ng-container *ngTemplateOutlet="hdrTpl; context: headerContext()" />
          </div>
        }
        @if (filter()) {
          <div class="relative border-b border-border p-ui-1.5">
            <input
              #filterEl
              type="text"
              role="searchbox"
              autocomplete="off"
              class="flex h-ui-control-sm w-full rounded-md border border-input bg-background pr-7 pl-ui-2.5 text-ui-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
              [value]="query()"
              [placeholder]="filterPlaceholder() ?? texts().options.filterPlaceholder"
              [attr.aria-label]="ariaFilterLabel() ?? texts().options.filter"
              [attr.aria-controls]="treeId"
              (input)="onFilterInput($event)"
              (keydown)="onFilterKeydown($event)"
            />
            <span class="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true">
              @if (filterIconTemplate(); as fltTpl) {
                <ng-container *ngTemplateOutlet="fltTpl" />
              } @else {
                <cyr-builtin-icon fallback="search" sizeClass="size-3.5" />
              }
            </span>
          </div>
        }
        <div
          [id]="treeId"
          role="tree"
          class="overflow-auto p-ui-1"
          [style.max-height]="scrollHeight()"
          [attr.aria-multiselectable]="selectionMode() === 'single' ? null : true"
          [attr.aria-label]="ariaLabel() ?? (label().length > 0 ? label() : null)"
        >
          @for (row of rows(); track row.node.key) {
            <div
              data-cyr-ripple="item"
              #treeItem
              role="treeitem"
              [id]="row.domId"
              [attr.data-key]="row.node.key"
              [attr.tabindex]="row.node.key === activeKey() ? 0 : -1"
              [attr.aria-level]="row.level"
              [attr.aria-posinset]="row.posinset"
              [attr.aria-setsize]="row.setsize"
              [attr.aria-expanded]="hasChildren(row.node) ? expanded(row.node) : null"
              [attr.aria-selected]="selectionMode() === 'checkbox' ? null : isSelected(row.node)"
              [attr.aria-checked]="selectionMode() === 'checkbox' ? checkedState(row.node) : null"
              [attr.aria-disabled]="row.node.disabled || null"
              [class]="rowClass(row)"
              [style.padding-left.rem]="0.5 + (row.level - 1) * 1.25"
              (click)="onRowClick($event, row)"
              (focus)="activeKey.set(row.node.key)"
            >
              <span
                class="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent"
                aria-hidden="true"
                (click)="onTogglerClick($event, row.node)"
              >
                @if (hasChildren(row.node)) {
                  @if (togglerIconTemplate(); as tglTpl) {
                    <ng-container *ngTemplateOutlet="tglTpl; context: togglerContext(row.node)" />
                  } @else if (expanded(row.node)) {
                    <cyr-builtin-icon fallback="chevron-down" sizeClass="size-3.5" />
                  } @else {
                    <cyr-builtin-icon fallback="chevron-right" sizeClass="size-3.5" />
                  }
                }
              </span>
              @if (selectionMode() === 'checkbox') {
                @if (checkboxIconTemplate(); as chkTpl) {
                  <ng-container *ngTemplateOutlet="chkTpl; context: checkboxContext(row.node)" />
                } @else {
                  <span [class]="checkboxClass(row.node)" aria-hidden="true">
                    @if (isSelected(row.node)) {
                      <cyr-builtin-icon fallback="check" sizeClass="size-3" />
                    } @else if (isPartial(row.node)) {
                      <cyr-builtin-icon fallback="minus" sizeClass="size-3" />
                    }
                  </span>
                }
              }
              <span class="min-w-0 flex-1 truncate">
                @if (nodeTemplate(); as nodeTpl) {
                  <ng-container *ngTemplateOutlet="nodeTpl; context: nodeContext(row)" />
                } @else {
                  {{ row.node.label }}
                }
              </span>
            </div>
          } @empty {
            <div class="px-ui-3 py-ui-2 text-ui text-muted-foreground">
              @if (emptyTemplate(); as empTpl) {
                <ng-container *ngTemplateOutlet="empTpl" />
              } @else if (query().trim().length > 0) {
                {{ emptyFilterMessage() ?? texts().common.noResults }}
              } @else {
                {{ emptyMessage() ?? texts().common.noOptions }}
              }
            </div>
          }
        </div>
        @if (footerTemplate(); as ftrTpl) {
          <div class="border-t border-border px-ui-2 py-ui-1.5">
            <ng-container *ngTemplateOutlet="ftrTpl" />
          </div>
        }
      </div>
    </ng-template>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CyrTreeSelectComponent),
      multi: true,
    },
  ],
})
export class CyrTreeSelectComponent<TData = unknown> implements ControlValueAccessor, AfterViewInit {
  readonly value = model<TreeSelectValue<TData>>(null);
  readonly options = input<readonly CyrTreeSelectNode<TData>[] | null | undefined>([]);
  readonly selectionMode = input<TreeSelectSelectionMode>('single');
  readonly display = input<TreeSelectDisplay>('comma');
  /** In multiple mode, requires Ctrl/Cmd to add nodes to the selection on click. */
  readonly metaKeySelection = input(false, { transform: booleanAttribute });
  readonly filter = input(false, { transform: booleanAttribute });
  /** Node fields to search in, comma separated. */
  readonly filterBy = input('label');
  readonly filterMode = input<TreeSelectFilterMode>('lenient');
  readonly filterPlaceholder = input<string | undefined>(undefined);
  readonly filterLocale = input<string | undefined>(undefined);
  readonly filterInputAutoFocus = input(true, { transform: booleanAttribute });
  readonly resetFilterOnHide = input(true, { transform: booleanAttribute });
  readonly ariaFilterLabel = input<string | undefined>(undefined);
  readonly propagateSelectionDown = input(true, { transform: booleanAttribute });
  readonly propagateSelectionUp = input(true, { transform: booleanAttribute });
  readonly label = input('');
  readonly labelType = input<LabelType>('static');
  readonly helpText = input('');
  /** Fixed error message shown below the field while it is invalid; the form's validation messages replace it. */
  readonly invalidText = input('');
  /** Shows the error message below the field while it is invalid. */
  readonly showInvalidText = input(true, { transform: booleanAttribute });
  readonly placeholder = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly variant = input<InputVariant | undefined>(undefined);
  readonly size = input<InputSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  /** The size it is shown with: its own `size`, or the one of `CyrConfig` (`md` by default). */
  readonly controlSize = computed<InputSize>(() => this.size() ?? this.cyrConfig.size());
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string | undefined>(undefined);
  readonly emptyFilterMessage = input<string | undefined>(undefined);
  readonly scrollHeight = input('20rem');
  readonly inputId = input<string | undefined>(undefined);
  readonly tabindex = input<number | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  readonly ariaDescribedBy = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly dropdownIcon = input<string | undefined>(undefined);
  readonly appendTo = input<CyrAppendToTarget>('self');
  readonly panelClass = input<string | undefined>(undefined);
  /** Keys of the expanded nodes; supports two-way binding. */
  readonly expandedKeys = model<Readonly<Record<string, boolean>>>({});

  readonly onChange = output<TreeSelectChangeEvent<TData>>();
  readonly onNodeSelect = output<TreeSelectNodeEvent<TData>>();
  readonly onNodeUnselect = output<TreeSelectNodeEvent<TData>>();
  readonly onNodeExpand = output<TreeSelectNodeEvent<TData>>();
  readonly onNodeCollapse = output<TreeSelectNodeEvent<TData>>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onClear = output<void>();
  readonly onFilter = output<TreeSelectFilterEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly valueTemplate = contentChild<TemplateRef<TreeSelectValueTemplateContext<TData>>>('value');
  readonly headerTemplate = contentChild<TemplateRef<TreeSelectHeaderTemplateContext<TData>>>('header');
  readonly footerTemplate = contentChild<TemplateRef<void>>('footer');
  readonly emptyTemplate = contentChild<TemplateRef<void>>('empty');
  readonly nodeTemplate = contentChild<TemplateRef<TreeSelectNodeTemplateContext<TData>>>('node');
  readonly triggerIconTemplate = contentChild<TemplateRef<void>>('triggericon');
  readonly clearIconTemplate = contentChild<TemplateRef<void>>('clearicon');
  readonly filterIconTemplate = contentChild<TemplateRef<void>>('filtericon');
  readonly togglerIconTemplate = contentChild<TemplateRef<TreeSelectTogglerIconTemplateContext>>('itemtogglericon');
  readonly checkboxIconTemplate = contentChild<TemplateRef<TreeSelectCheckboxIconTemplateContext>>('itemcheckboxicon');

  readonly open = signal(false);
  readonly query = signal('');
  readonly focused = signal(false);
  /** z-index of the panel, taken each time it opens. */
  protected readonly layer = signal(0);
  /** Node with tabindex 0 inside the tree (roving focus). */
  readonly activeKey = signal<string | null>(null);

  private readonly instanceId = ++treeSelectSequence;
  readonly treeId = `cyr-tree-select-tree-${this.instanceId}`;
  readonly labelId = `cyr-tree-select-label-${this.instanceId}`;
  readonly helpTextId = `cyr-tree-select-help-${this.instanceId}`;
  private readonly generatedInputId = `cyr-tree-select-${this.instanceId}`;
  readonly helpTextClass = cyrHelpTextClass;
  readonly invalidTextId = `${this.helpTextId}-invalid`;
  readonly invalidTextClass = cyrInvalidTextClass;
  readonly invalidMessage = computed(() => this.formField.invalidMessage(this.invalidText()));
  readonly invalidTextVisible = computed(
    () => this.showInvalidText() && this.isInvalid() && this.invalidMessage().length > 0,
  );

  private readonly formField = injectCyrFormField();
  private readonly formDisabled = signal(false);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  protected readonly texts = inject(CyrI18n).texts;
  private readonly destroyRef = inject(DestroyRef);
  private readonly triggerElement = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly triggerWrap = viewChild<ElementRef<HTMLElement>>('triggerWrap');
  private readonly filterElement = viewChild<ElementRef<HTMLInputElement>>('filterEl');
  private readonly panelPortalTemplate = viewChild<TemplateRef<void>>('panelPortal');
  private cvaChange: (value: TreeSelectValue<TData>) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private readonly overlay = new CyrOverlayRef({
    viewContainer: this.viewContainer,
    template: () => this.panelPortalTemplate(),
    anchor: () => this.triggerWrap()?.nativeElement,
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

  private typeahead = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.unmountPortal();
      if (this.typeaheadTimer !== undefined) {
        clearTimeout(this.typeaheadTimer);
      }
    });
    effect(() => {
      if (this.open()) {
        this.mountPortal();
        return;
      }
      this.unmountPortal();
    });
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId) && this.autofocus()) {
      this.focus();
    }
  }

  readonly isInvalid = computed(() => this.formField.isInvalid(this.invalid()));
  readonly isRequired = computed(() => this.required() || this.formField.required());
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly safeOptions = computed(() => this.options() ?? []);

  readonly selectedNodes = computed<readonly CyrTreeSelectNode<TData>[]>(() => {
    const current = this.value();
    if (current === null || current === undefined) {
      return [];
    }
    return Array.isArray(current) ? current : [current as CyrTreeSelectNode<TData>];
  });

  private readonly selectedKeys = computed(() => new Set(this.selectedNodes().map((node) => node.key)));

  /** The nodes of `options` by key: while filtering, a row can hold a copy with part of its children. */
  private readonly nodesByKey = computed(() => {
    const map = new Map<string, CyrTreeSelectNode<TData>>();
    const add = (nodes: readonly CyrTreeSelectNode<TData>[]): void => {
      for (const node of nodes) {
        map.set(node.key, node);
        add(node.children ?? []);
      }
    };
    add(this.safeOptions());
    return map;
  });

  readonly hasValue = computed(() => this.selectedNodes().length > 0);
  readonly shouldShowClear = computed(() => this.showClear() && !this.isDisabled() && this.hasValue());

  /** Filtered nodes; with an active filter, the parents of the matches stay expanded. */
  readonly filteredNodes = computed(() => this.filterNodes(this.safeOptions()));

  readonly rows = computed<readonly TreeRow<TData>[]>(() => {
    const out: TreeRow<TData>[] = [];
    const filtering = this.query().trim().length > 0;
    const walk = (nodes: readonly CyrTreeSelectNode<TData>[], level: number, parentKey: string | null): void => {
      nodes.forEach((node, index) => {
        out.push({
          node,
          level,
          posinset: index + 1,
          setsize: nodes.length,
          parentKey,
          domId: `${this.treeId}-${out.length}`,
        });
        if (node.children !== undefined && node.children.length > 0 && (filtering || this.expanded(node))) {
          walk(node.children, level + 1, node.key);
        }
      });
    };
    walk(this.filteredNodes(), 1, null);
    return out;
  });

  readonly floated = computed(() =>
    isLabelFloated(this.labelType(), this.focused() || this.open(), this.hasValue()),
  );
  readonly visiblePlaceholder = computed(() =>
    resolveVisiblePlaceholder(this.labelType(), this.floated(), this.placeholder() ?? this.texts().common.select),
  );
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
      'cursor-pointer',
    ),
  );
  readonly triggerClasses = computed(() => {
    const labelType = this.labelType();
    const sizeKey = this.labelSize();
    const isInset = labelType === 'inset';
    let heightClass = labelType === 'in' ? '' : resolveFieldLabelControlHeight(sizeKey);
    let triggerExtras = resolveFieldLabelTriggerExtras(labelType, sizeKey);
    if (this.display() === 'chip' && this.selectedNodes().length > 0 && this.valueTemplate() === undefined) {
      // With chips the height becomes a minimum, so they fit in several lines.
      heightClass = toMinHeight(heightClass);
      triggerExtras = toMinHeight(triggerExtras);
    }
    return cn(
      'flex w-full cursor-pointer items-center justify-between rounded-md px-ui-3 text-start text-ui text-foreground transition-colors',
      isInset
        ? 'border-0 bg-transparent shadow-none'
        : 'border focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25',
      isInset ? '' : cyrInputVariantClass[this.variant() ?? 'outlined'],
      heightClass,
      this.isInvalid() ? cyrInputInvalidClass : '',
      this.isDisabled() ? cyrFieldDisabledStateClass : '',
      triggerExtras,
    );
  });

  readonly resolvedInputId = computed(() => {
    const explicit = this.inputId();
    return explicit !== undefined && explicit.length > 0 ? explicit : this.generatedInputId;
  });
  /** Without a label, the placeholder names the trigger, as it does for a native input. */
  protected readonly placeholderName = computed(() => (this.resolvedAriaLabelledBy() === null ? this.placeholder() || null : null));

  readonly resolvedAriaLabelledBy = computed<string | null>(() => {
    const explicit = this.ariaLabelledBy();
    if (explicit !== undefined && explicit.length > 0) {
      return explicit;
    }
    return this.label().length > 0 ? this.labelId : null;
  });
  readonly resolvedAriaDescribedBy = computed<string | null>(() =>
    joinCyrIds(
      this.invalidTextVisible() ? this.invalidTextId : null,
      this.helpText().length > 0 ? this.helpTextId : null,
      this.ariaDescribedBy(),
    ),
  );

  readonly liveStatusMessage = computed(() => {
    if (this.open() && this.query().trim().length > 0) {
      return cyrFormat(this.texts().options.resultsAvailable, this.rows().length);
    }
    return '';
  });

  portalClass(): string {
    return cn(
      'cyr-chrome cyr-overlay-panel overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md',
      this.usesBodyAppend() ? 'fixed' : 'absolute',
      this.panelClass(),
    );
  }

  rowClass(row: TreeRow<TData>): string {
    const selected = this.selectionMode() !== 'checkbox' && this.isSelected(row.node);
    return cn(
      'flex w-full items-center gap-ui-1.5 rounded-md py-ui-1.5 pe-ui-2 text-start text-ui outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
      selected ? 'bg-primary/10 font-medium text-foreground' : 'hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent',
      row.node.disabled === true ? 'pointer-events-none opacity-50' : 'cursor-pointer',
    );
  }

  checkboxClass(node: CyrTreeSelectNode<TData>): string {
    const on = this.isSelected(node) || this.isPartial(node);
    return cn(
      'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border',
      on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background',
    );
  }

  selectedText(): string {
    return this.selectedNodes()
      .map((node) => node.label)
      .join(', ');
  }

  expanded(node: CyrTreeSelectNode<TData>): boolean {
    return this.expandedKeys()[node.key] === true;
  }

  hasChildren(node: CyrTreeSelectNode<TData>): boolean {
    return (node.children !== undefined && node.children.length > 0) || node.leaf === false;
  }

  isSelected(node: CyrTreeSelectNode<TData>): boolean {
    return this.selectedKeys().has(node.key);
  }

  /** Some descendant selected, but not the node (mixed checkbox state). */
  isPartial(node: CyrTreeSelectNode<TData>): boolean {
    const children = this.originalOf(node).children;
    if (this.isSelected(node) || children === undefined) {
      return false;
    }
    return children.some((child) => this.isSelected(child) || this.isPartial(child));
  }

  private originalOf(node: CyrTreeSelectNode<TData>): CyrTreeSelectNode<TData> {
    return this.nodesByKey().get(node.key) ?? node;
  }

  checkedState(node: CyrTreeSelectNode<TData>): 'true' | 'false' | 'mixed' {
    if (this.isSelected(node)) {
      return 'true';
    }
    return this.isPartial(node) ? 'mixed' : 'false';
  }

  valueContext(): TreeSelectValueTemplateContext<TData> {
    return { $implicit: this.selectedNodes(), placeholder: this.visiblePlaceholder() };
  }

  headerContext(): TreeSelectHeaderTemplateContext<TData> {
    return { $implicit: this.value(), options: this.safeOptions() };
  }

  nodeContext(row: TreeRow<TData>): TreeSelectNodeTemplateContext<TData> {
    return { $implicit: row.node, selected: this.isSelected(row.node), expanded: this.expanded(row.node), level: row.level };
  }

  togglerContext(node: CyrTreeSelectNode<TData>): TreeSelectTogglerIconTemplateContext {
    return { expanded: this.expanded(node) };
  }

  checkboxContext(node: CyrTreeSelectNode<TData>): TreeSelectCheckboxIconTemplateContext {
    return { checked: this.isSelected(node), partialSelected: this.isPartial(node) };
  }

  show(): void {
    if (this.isDisabled() || this.open()) {
      return;
    }
    const first = this.selectedNodes()[0];
    if (first !== undefined) {
      this.expandAncestors(first.key);
    }
    this.activeKey.set(first?.key ?? this.rows()[0]?.node.key ?? null);
    this.layer.set(cyrNextLayer());
    this.open.set(true);
    this.onShow.emit();
  }

  hide(focusTrigger = false): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    if (this.resetFilterOnHide()) {
      this.query.set('');
    }
    this.onHide.emit();
    if (focusTrigger) {
      this.focus();
    } else if (this.focused()) {
      // The focus the panel has goes back to the field, before the panel goes away with it.
      this.focus({ preventScroll: true });
    }
  }

  focus(options?: FocusOptions): void {
    this.triggerElement()?.nativeElement.focus(options);
  }

  clear(event: Event): void {
    event.stopPropagation();
    const empty: TreeSelectValue<TData> = this.selectionMode() === 'single' ? null : [];
    this.commit(empty, event);
    this.onClear.emit();
    this.focus();
  }

  onTriggerClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const target = event.target;
    if (target instanceof Element && target.closest('button[tabindex="-1"]') !== null) {
      return;
    }
    if (this.open()) {
      this.hide(true);
    } else {
      this.show();
    }
  }

  onTriggerFocus(event: FocusEvent): void {
    this.focused.set(true);
    const from = event.relatedTarget;
    // Back from the panel: the focus had not left the component.
    if (from instanceof Node && cyrOverlayContains([this.portalRootEl], from)) {
      return;
    }
    this.onFocus.emit(event);
  }

  onTriggerBlur(event: FocusEvent): void {
    const related = event.relatedTarget;
    if (
      related instanceof Node &&
      cyrOverlayContains([this.portalRootEl, this.triggerElement()?.nativeElement], related)
    ) {
      return;
    }
    this.focused.set(false);
    this.hide();
    this.cvaTouched();
    this.onBlur.emit(event);
  }

  /** Opened from code, the panel can have the focus without the field having had it. */
  onPanelFocusIn(event: FocusEvent): void {
    if (!this.focused()) {
      this.focused.set(true);
      this.onFocus.emit(event);
    }
  }

  /** The panel stays open when the focus is lost to nowhere, as when a mobile keyboard is hidden. */
  onPanelFocusOut(event: FocusEvent): void {
    if (event.relatedTarget !== null) {
      this.onTriggerBlur(event);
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

  /** A press on the panel keeps the focus too, except on what takes it. */
  onPanelMouseDown(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest(PRESS_FOCUSES) === null) {
      event.preventDefault();
    }
  }

  onTriggerKey(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.open()) {
        this.show();
      } else {
        this.focusActiveItem();
      }
      return;
    }
    if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
      return;
    }
    if (event.key === 'Backspace' && this.showClear() && this.hasValue()) {
      event.preventDefault();
      this.clear(event);
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      // From the filter to the tree with Tab; from the tree, Tab closes and returns to the field.
      if (!event.shiftKey && event.target instanceof HTMLInputElement) {
        this.focusActiveItem();
        return;
      }
      if (event.shiftKey && this.filter() && !(event.target instanceof HTMLInputElement)) {
        this.filterElement()?.nativeElement.focus();
        return;
      }
      this.hide(true);
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.getAttribute('role') !== 'treeitem') {
      return;
    }
    const rows = this.rows();
    const index = rows.findIndex((row) => row.node.key === target.getAttribute('data-key'));
    const row = rows[index];
    if (row === undefined) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusRow(rows[index + 1]);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (index === 0 && this.filter()) {
          this.filterElement()?.nativeElement.focus();
          return;
        }
        this.focusRow(rows[index - 1]);
        return;
      case 'Home':
        event.preventDefault();
        this.focusRow(rows[0]);
        return;
      case 'End':
        event.preventDefault();
        this.focusRow(rows[rows.length - 1]);
        return;
      case 'ArrowRight':
        event.preventDefault();
        if (this.hasChildren(row.node)) {
          if (!this.expanded(row.node)) {
            this.setExpanded(row.node, true, event);
          } else {
            this.focusRow(rows[index + 1]);
          }
        }
        return;
      case 'ArrowLeft':
        event.preventDefault();
        if (this.hasChildren(row.node) && this.expanded(row.node)) {
          this.setExpanded(row.node, false, event);
        } else if (row.parentKey !== null) {
          this.focusRow(rows.find((candidate) => candidate.node.key === row.parentKey));
        }
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.selectNode(event, row.node, true);
        return;
      case '*':
        event.preventDefault();
        for (const sibling of rows.filter((candidate) => candidate.parentKey === row.parentKey)) {
          if (this.hasChildren(sibling.node)) {
            this.setExpanded(sibling.node, true, event);
          }
        }
        return;
      default:
        break;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.searchByTyping(event.key, index);
    }
  }

  onFilterInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    this.query.set(target.value);
    this.activeKey.set(this.rows()[0]?.node.key ?? null);
    this.onFilter.emit({ originalEvent: event, filter: target.value });
  }

  onFilterKeydown(event: KeyboardEvent): void {
    // Enter, Escape and the arrows belong to the input method while it composes a character.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.focusRow(this.rows()[0]);
    }
  }

  onRowClick(event: MouseEvent, row: TreeRow<TData>): void {
    if (row.node.disabled === true) {
      return;
    }
    this.activeKey.set(row.node.key);
    this.selectNode(event, row.node, event.ctrlKey || event.metaKey);
  }

  onTogglerClick(event: MouseEvent, node: CyrTreeSelectNode<TData>): void {
    event.stopPropagation();
    if (this.hasChildren(node)) {
      this.activeKey.set(node.key);
      this.setExpanded(node, !this.expanded(node), event);
    }
  }

  selectNode(event: Event, row: CyrTreeSelectNode<TData>, metaKey = false): void {
    if (row.selectable === false || row.disabled === true) {
      if (this.hasChildren(row)) {
        this.setExpanded(row, !this.expanded(row), event);
      }
      return;
    }
    const node = this.originalOf(row);
    const wasSelected = this.isSelected(node);
    const mode = this.selectionMode();
    if (mode === 'single') {
      this.commit(node, event);
      this.onNodeSelect.emit({ originalEvent: event, node });
      this.hide(true);
      return;
    }
    let next: CyrTreeSelectNode<TData>[];
    if (mode === 'multiple' && this.metaKeySelection() && !metaKey) {
      next = wasSelected ? [] : [node];
    } else {
      next = this.selectedNodes().filter((item) => item.key !== node.key);
      if (!wasSelected) {
        next.push(node);
      }
      if (mode === 'checkbox' && this.propagateSelectionDown()) {
        next = this.withDescendants(next, node, !wasSelected);
      }
      if (mode === 'checkbox' && this.propagateSelectionUp()) {
        next = this.syncAncestors(next, node);
      }
    }
    this.commit(next, event);
    if (wasSelected) {
      this.onNodeUnselect.emit({ originalEvent: event, node });
    } else {
      this.onNodeSelect.emit({ originalEvent: event, node });
    }
  }

  writeValue(value: TreeSelectValue<TData>): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: TreeSelectValue<TData>) => void): void {
    this.cvaChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
    if (isDisabled) {
      this.hide();
    }
  }

  private setExpanded(row: CyrTreeSelectNode<TData>, expanded: boolean, event: Event): void {
    const node = this.originalOf(row);
    this.expandedKeys.set({ ...this.expandedKeys(), [node.key]: expanded });
    if (expanded) {
      this.onNodeExpand.emit({ originalEvent: event, node });
    } else {
      this.onNodeCollapse.emit({ originalEvent: event, node });
    }
  }

  private expandAncestors(key: string): void {
    const next = { ...this.expandedKeys() };
    let parent = this.findParent(this.safeOptions(), key);
    while (parent !== undefined) {
      next[parent.key] = true;
      parent = this.findParent(this.safeOptions(), parent.key);
    }
    this.expandedKeys.set(next);
  }

  private focusRow(row: TreeRow<TData> | undefined): void {
    if (row === undefined) {
      return;
    }
    this.activeKey.set(row.node.key);
    queueMicrotask(() => {
      const el = this.portalRootEl?.querySelector<HTMLElement>(`#${row.domId}`);
      el?.focus();
      el?.scrollIntoView({ block: 'nearest' });
    });
  }

  private focusActiveItem(): void {
    const rows = this.rows();
    this.focusRow(rows.find((row) => row.node.key === this.activeKey()) ?? rows[0]);
  }

  private searchByTyping(char: string, fromIndex: number): void {
    this.typeahead += char.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeahead = '';
      this.typeaheadTimer = undefined;
    }, 500);
    const rows = this.rows();
    const ordered = [...rows.slice(fromIndex + 1), ...rows.slice(0, fromIndex + 1)];
    this.focusRow(ordered.find((row) => row.node.label.toLowerCase().startsWith(this.typeahead)));
  }

  private commit(value: TreeSelectValue<TData>, event: Event): void {
    this.value.set(value);
    this.cvaChange(value);
    this.onChange.emit({ originalEvent: event, value });
  }

  private withDescendants(
    selection: readonly CyrTreeSelectNode<TData>[],
    node: CyrTreeSelectNode<TData>,
    include: boolean,
  ): CyrTreeSelectNode<TData>[] {
    let next = [...selection];
    // A disabled node stays as it is, selected or not.
    if (node.disabled !== true) {
      next = next.filter((item) => item.key !== node.key);
      if (include && node.selectable !== false) {
        next.push(node);
      }
    }
    for (const child of node.children ?? []) {
      next = this.withDescendants(next, child, include);
    }
    return next;
  }

  private syncAncestors(
    selection: readonly CyrTreeSelectNode<TData>[],
    node: CyrTreeSelectNode<TData>,
  ): CyrTreeSelectNode<TData>[] {
    const parent = this.findParent(this.safeOptions(), node.key);
    if (parent === undefined || parent.children === undefined) {
      return [...selection];
    }
    let next = [...selection];
    if (parent.disabled !== true) {
      const keys = new Set(selection.map((item) => item.key));
      next = next.filter((item) => item.key !== parent.key);
      if (parent.selectable !== false && parent.children.every((child) => this.isComplete(child, keys))) {
        next.push(parent);
      }
    }
    return this.syncAncestors(next, parent);
  }

  /** Whether a node counts as selected for its parent: one that cannot be selected, by its children. */
  private isComplete(node: CyrTreeSelectNode<TData>, keys: ReadonlySet<string>): boolean {
    if (node.selectable === false) {
      return (node.children ?? []).every((child) => this.isComplete(child, keys));
    }
    return keys.has(node.key);
  }

  private findParent(
    nodes: readonly CyrTreeSelectNode<TData>[],
    key: string,
  ): CyrTreeSelectNode<TData> | undefined {
    for (const node of nodes) {
      const children = node.children;
      if (children === undefined) {
        continue;
      }
      if (children.some((child) => child.key === key)) {
        return node;
      }
      const nested = this.findParent(children, key);
      if (nested !== undefined) {
        return nested;
      }
    }
    return undefined;
  }

  private filterNodes(nodes: readonly CyrTreeSelectNode<TData>[]): CyrTreeSelectNode<TData>[] {
    const locale = this.filterLocale();
    const lower = (text: string): string => (locale ? text.toLocaleLowerCase(locale) : text.toLowerCase());
    const query = lower(this.query().trim());
    if (query.length === 0) {
      return [...nodes];
    }
    const fields = this.filterBy()
      .split(',')
      .map((field) => field.trim())
      .filter((field) => field.length > 0);
    const matches = (node: CyrTreeSelectNode<TData>): boolean =>
      fields.some((field) => {
        const raw = (node as unknown as Record<string, unknown>)[field];
        return raw !== undefined && raw !== null && lower(String(raw)).includes(query);
      });
    const result: CyrTreeSelectNode<TData>[] = [];
    for (const node of nodes) {
      const selfMatches = matches(node);
      if (this.filterMode() === 'strict') {
        // Strict: parents are kept as a path, but only with the matching descendants.
        const children = this.filterNodes(node.children ?? []);
        if (selfMatches || children.length > 0) {
          result.push({ ...node, children });
        }
        continue;
      }
      // Lenient: if the parent matches, all its children are shown.
      if (selfMatches) {
        result.push(node);
        continue;
      }
      const children = this.filterNodes(node.children ?? []);
      if (children.length > 0) {
        result.push({ ...node, children });
      }
    }
    return result;
  }

  private mountPortal(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.overlay.attached) {
      this.overlay.update();
      return;
    }
    const rootNode = this.overlay.attach();
    if (rootNode === undefined) {
      return;
    }
    queueMicrotask(() => {
      if (!this.open()) {
        return;
      }
      if (this.filter() && this.filterInputAutoFocus()) {
        this.filterElement()?.nativeElement.focus();
        return;
      }
      this.focusActiveItem();
    });
  }

  private unmountPortal(): void {
    this.overlay.detach();
  }

  /** With appendTo self the panel hangs below the field (not the label), as wide as it. */
  private placeInside(panel: HTMLElement, anchor: HTMLElement, container: HTMLElement): boolean {
    if (container !== this.hostRef.nativeElement) {
      return false;
    }
    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    panel.style.top = `${anchor.getBoundingClientRect().bottom - hostRect.top}px`;
    panel.style.left = '0px';
    panel.style.marginTop = '4px';
    panel.style.width = '100%';
    cyrFlipInside(panel, anchor, container);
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
    if (this.hostRef.nativeElement.contains(target) || this.portalRootEl?.contains(target)) {
      return;
    }
    this.hide();
    // On some touch devices a tap on something that takes no focus leaves it in the field.
    if (event.pointerType === 'touch') {
      this.triggerElement()?.nativeElement.blur();
    }
  }
}
