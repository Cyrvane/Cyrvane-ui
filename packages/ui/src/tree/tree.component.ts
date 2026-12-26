import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export interface CyrTreeNode {
  /** Unique identifier inside the tree. */
  key: string;
  label: string;
  icon?: string;
  children?: readonly CyrTreeNode[];
  disabled?: boolean;
  /** Free data for the #node template. */
  data?: unknown;
}

export type CyrTreeSelectionMode = 'none' | 'single' | 'multiple';

export interface CyrTreeNodeContext {
  $implicit: CyrTreeNode;
  expanded: boolean;
  selected: boolean;
  level: number;
}

export interface CyrTreeNodeEvent {
  originalEvent: Event;
  node: CyrTreeNode;
}

export type CyrTreeDropPosition = 'before' | 'after' | 'inside';

export interface CyrTreeNodeDropEvent {
  /** Pointer or keyboard event that caused the move. */
  originalEvent: Event;
  dragNode: CyrTreeNode;
  dropNode: CyrTreeNode;
  position: CyrTreeDropPosition;
  /** Nodes after the move. They were already set in nodes. */
  nodes: readonly CyrTreeNode[];
}

const removeNode = (list: readonly CyrTreeNode[], key: string): readonly CyrTreeNode[] =>
  list
    .filter((node) => node.key !== key)
    .map((node) => (node.children ? { ...node, children: removeNode(node.children, key) } : node));

const insertNode = (
  list: readonly CyrTreeNode[],
  moved: CyrTreeNode,
  target: string,
  position: CyrTreeDropPosition,
): readonly CyrTreeNode[] => {
  const out: CyrTreeNode[] = [];
  for (const node of list) {
    if (node.key !== target) {
      out.push(node.children ? { ...node, children: insertNode(node.children, moved, target, position) } : node);
      continue;
    }
    if (position === 'before') {
      out.push(moved, node);
    } else if (position === 'after') {
      out.push(node, moved);
    } else {
      out.push({ ...node, children: [...(node.children ?? []), moved] });
    }
  }
  return out;
};

const containsKey = (node: CyrTreeNode, key: string): boolean =>
  node.key === key || (node.children ?? []).some((child) => containsKey(child, key));

interface VisibleNode {
  node: CyrTreeNode;
  parent: string | null;
  siblings: readonly CyrTreeNode[];
}

/** Hierarchy of nodes that expand and collapse, with optional selection. */
@Component({
  selector: 'cyr-tree',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: { class: 'block cyr-chrome' },
  template: `
    <ul
      #tree
      role="tree"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      [attr.aria-multiselectable]="selectionMode() === 'multiple' || null"
      class="flex flex-col font-theme text-ui tracking-ui"
      (keydown)="onKeydown($event)"
    >
      <ng-container *ngTemplateOutlet="branch; context: { $implicit: nodes(), level: 1 }" />
    </ul>
    @if (dragDrop()) {
      <div class="sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
    }

    <ng-template #branch let-list let-level="level">
      @for (node of list; track node.key; let i = $index) {
        <li
          role="treeitem"
          [attr.data-key]="node.key"
          [attr.aria-level]="level"
          [attr.aria-setsize]="list.length"
          [attr.aria-posinset]="i + 1"
          [attr.aria-expanded]="hasChildren(node) ? isExpanded(node.key) : null"
          [attr.aria-selected]="selectionMode() === 'none' ? null : isSelected(node.key)"
          [attr.aria-disabled]="node.disabled || null"
          [tabindex]="tabbable() === node.key ? 0 : -1"
          class="outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-ring [&:focus-visible>div]:ring-inset"
          (focus)="onFocus($event, node.key)"
        >
          <div
            [class]="rowClass(node)"
            [style.padding-inline-start.rem]="(level - 1) * 1.25 + 0.25"
            [attr.draggable]="dragDrop() && !node.disabled ? 'true' : null"
            (click)="onRowClick($event, node)"
            (dragstart)="onDragStart($event, node)"
            (dragover)="onDragOver($event, node)"
            (dragleave)="onDragLeave($event, node)"
            (drop)="onDrop($event, node)"
            (dragend)="onDragEnd()"
          >
            @if (hasChildren(node)) {
              <span
                aria-hidden="true"
                [class]="chevronClass(isExpanded(node.key))"
                (click)="onChevronClick($event, node)"
              >
                <cyr-builtin-icon icon="chevron-right" sizeClass="size-4 rtl:-scale-x-100" />
              </span>
            } @else {
              <span class="size-5 shrink-0" aria-hidden="true"></span>
            }
            @if (nodeTemplate(); as tpl) {
              <ng-container
                *ngTemplateOutlet="tpl; context: { $implicit: node, expanded: isExpanded(node.key), selected: isSelected(node.key), level }"
              />
            } @else {
              @if (node.icon) {
                <cyr-builtin-icon [icon]="node.icon" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
              }
              <span class="min-w-0 truncate">{{ node.label }}</span>
            }
          </div>
          @if (hasChildren(node) && isExpanded(node.key)) {
            <ul role="group" class="flex flex-col">
              <ng-container *ngTemplateOutlet="branch; context: { $implicit: node.children, level: level + 1 }" />
            </ul>
          }
        </li>
      }
    </ng-template>
  `,
})
export class CyrTreeComponent {
  /** Root nodes. Supports two-way binding, so moves made with drag and drop are written back. */
  readonly nodes = model.required<readonly CyrTreeNode[]>();
  /** Lets nodes be moved with the pointer, or with Alt and the arrows. */
  readonly dragDrop = input(false, { transform: booleanAttribute });
  /** Decides whether a move is allowed. Without it, any move that keeps the hierarchy valid is allowed. */
  readonly canDrop = input<((dragNode: CyrTreeNode, dropNode: CyrTreeNode, position: CyrTreeDropPosition) => boolean) | undefined>(undefined);
  /** Keys of the expanded nodes. Supports two-way binding. */
  readonly expandedKeys = model<readonly string[]>([]);
  readonly selectionMode = input<CyrTreeSelectionMode>('none');
  /** Keys of the selected nodes. Supports two-way binding. */
  readonly selection = model<readonly string[]>([]);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly ariaLabelledBy = input<string | undefined>(undefined);

  readonly nodeExpand = output<CyrTreeNodeEvent>();
  readonly nodeCollapse = output<CyrTreeNodeEvent>();
  readonly nodeSelect = output<CyrTreeNodeEvent>();
  readonly nodeUnselect = output<CyrTreeNodeEvent>();
  readonly nodeDrop = output<CyrTreeNodeDropEvent>();

  protected readonly nodeTemplate = contentChild<TemplateRef<CyrTreeNodeContext>>('node');
  private readonly tree = viewChild.required<ElementRef<HTMLElement>>('tree');
  private readonly current = signal<string | null>(null);
  private readonly texts = inject(CyrI18n).texts;
  private readonly injector = inject(Injector);
  private readonly dragKey = signal<string | null>(null);
  protected readonly dropTarget = signal<{ key: string; position: CyrTreeDropPosition } | null>(null);
  protected readonly announcement = signal('');

  private readonly expandedSet = computed(() => new Set(this.expandedKeys()));
  private readonly selectedSet = computed(() => new Set(this.selection()));

  /** Nodes that can be reached with the keyboard, in visual order. */
  private readonly visible = computed(() => {
    const out: VisibleNode[] = [];
    const walk = (list: readonly CyrTreeNode[], parent: string | null) => {
      for (const node of list) {
        out.push({ node, parent, siblings: list });
        if (this.hasChildren(node) && this.expandedSet().has(node.key)) {
          walk(node.children ?? [], node.key);
        }
      }
    };
    walk(this.nodes(), null);
    return out;
  });

  protected readonly tabbable = computed(() => {
    const visible = this.visible();
    const current = this.current();
    if (current !== null && visible.some((entry) => entry.node.key === current)) {
      return current;
    }
    const selected = visible.find((entry) => this.selectedSet().has(entry.node.key));
    return (selected ?? visible[0])?.node.key ?? null;
  });

  protected hasChildren(node: CyrTreeNode): boolean {
    return (node.children?.length ?? 0) > 0;
  }

  protected isExpanded(key: string): boolean {
    return this.expandedSet().has(key);
  }

  protected isSelected(key: string): boolean {
    return this.selectedSet().has(key);
  }

  protected chevronClass(expanded: boolean): string {
    return cn(
      'inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-transform duration-150 hover:bg-foreground/10 motion-reduce:transition-none',
      expanded && 'rotate-90 rtl:-rotate-90',
    );
  }

  protected rowClass(node: CyrTreeNode): string {
    const selected = this.selectionMode() !== 'none' && this.isSelected(node.key);
    const drop = this.dropTarget();
    const target = drop?.key === node.key ? drop.position : null;
    return cn(
      'relative flex min-h-8 cursor-pointer select-none items-center gap-ui-1.5 rounded-md py-1 pe-ui-2 transition-colors',
      this.dragKey() === node.key && 'opacity-40',
      target === 'inside' && 'bg-primary/15 ring-2 ring-primary ring-inset',
      target === 'before' && 'before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:rounded-full before:bg-primary',
      target === 'after' && 'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary',
      selected ? 'bg-primary/15 text-foreground' : 'hover:bg-accent hover:text-accent-foreground',
      node.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
    );
  }

  /** Expands every node with children. */
  expandAll(): void {
    const keys: string[] = [];
    const walk = (list: readonly CyrTreeNode[]) =>
      list.forEach((node) => {
        if (this.hasChildren(node)) {
          keys.push(node.key);
          walk(node.children ?? []);
        }
      });
    walk(this.nodes());
    this.expandedKeys.set(keys);
  }

  collapseAll(): void {
    this.expandedKeys.set([]);
  }

  protected onFocus(event: FocusEvent, key: string): void {
    if (event.target === event.currentTarget) {
      this.current.set(key);
    }
  }

  protected onChevronClick(event: Event, node: CyrTreeNode): void {
    event.stopPropagation();
    this.focusKey(node.key);
    this.toggle(event, node);
  }

  protected onRowClick(event: Event, node: CyrTreeNode): void {
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable]')) {
      // A control inside the node keeps the focus it just took.
      this.current.set(node.key);
    } else {
      this.focusKey(node.key);
    }
    if (node.disabled) {
      return;
    }
    if (this.selectionMode() === 'none') {
      this.toggle(event, node);
    } else {
      this.select(event, node);
    }
  }

  private toggle(event: Event, node: CyrTreeNode, expand = !this.isExpanded(node.key)): void {
    if (!this.hasChildren(node) || expand === this.isExpanded(node.key)) {
      return;
    }
    if (expand) {
      this.expandedKeys.update((keys) => [...keys, node.key]);
      this.nodeExpand.emit({ originalEvent: event, node });
    } else {
      this.expandedKeys.update((keys) => keys.filter((key) => key !== node.key));
      this.nodeCollapse.emit({ originalEvent: event, node });
    }
  }

  private select(event: Event, node: CyrTreeNode): void {
    const mode = this.selectionMode();
    if (mode === 'none' || node.disabled) {
      return;
    }
    const selected = this.isSelected(node.key);
    if (mode === 'single') {
      if (selected) {
        return;
      }
      this.selection.set([node.key]);
      this.nodeSelect.emit({ originalEvent: event, node });
      return;
    }
    if (selected) {
      this.selection.update((keys) => keys.filter((key) => key !== node.key));
      this.nodeUnselect.emit({ originalEvent: event, node });
    } else {
      this.selection.update((keys) => [...keys, node.key]);
      this.nodeSelect.emit({ originalEvent: event, node });
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Only the keys pressed on a node: a control inside its template has its own.
    const item = event.target as HTMLElement;
    const key = item.getAttribute('role') === 'treeitem' ? item.getAttribute('data-key') : null;
    const visible = this.visible();
    const index = visible.findIndex((entry) => entry.node.key === key);
    const entry = visible[index];
    if (entry === undefined) {
      return;
    }
    const node = entry.node;
    const typed = event.key.length === 1 && /\S/.test(event.key);
    if (event.altKey && this.dragDrop() && this.moveWithKeyboard(event, entry)) {
      event.preventDefault();
      return;
    }
    // A shortcut of the browser or the app, such as Ctrl+F, is not a letter to look for.
    if (typed && (event.ctrlKey || event.metaKey || event.altKey)) {
      return;
    }
    const rtl = getComputedStyle(this.tree().nativeElement).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: string | null | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = visible[index + 1]?.node.key;
        break;
      case 'ArrowUp':
        next = visible[index - 1]?.node.key;
        break;
      case 'Home':
        next = visible[0]?.node.key;
        break;
      case 'End':
        next = visible[visible.length - 1]?.node.key;
        break;
      case forward:
        if (this.hasChildren(node)) {
          if (this.isExpanded(node.key)) {
            next = node.children?.[0]?.key;
          } else {
            this.toggle(event, node, true);
          }
        }
        break;
      case backward:
        if (this.hasChildren(node) && this.isExpanded(node.key)) {
          this.toggle(event, node, false);
        } else {
          next = entry.parent;
        }
        break;
      case 'Enter':
      case ' ':
        if (this.selectionMode() === 'none') {
          this.toggle(event, node);
        } else {
          this.select(event, node);
        }
        break;
      case '*':
        entry.siblings.forEach((sibling) => this.toggle(event, sibling, true));
        break;
      default:
        if (typed) {
          const ordered = [...visible.slice(index + 1), ...visible.slice(0, index + 1)];
          next = ordered.find((candidate) => candidate.node.label.toLowerCase().startsWith(event.key.toLowerCase()))?.node.key;
          if (next === undefined) {
            return;
          }
          break;
        }
        return;
    }
    event.preventDefault();
    if (next) {
      this.focusKey(next);
    }
  }

  private find(key: string): VisibleNode | undefined {
    const walk = (list: readonly CyrTreeNode[], parent: string | null): VisibleNode | undefined => {
      for (const node of list) {
        if (node.key === key) {
          return { node, parent, siblings: list };
        }
        const found = walk(node.children ?? [], node.key);
        if (found) {
          return found;
        }
      }
      return undefined;
    };
    return walk(this.nodes(), null);
  }

  private allowed(drag: CyrTreeNode, drop: CyrTreeNode, position: CyrTreeDropPosition): boolean {
    if (containsKey(drag, drop.key)) {
      return false;
    }
    if (position === 'inside' && drop.disabled) {
      return false;
    }
    return this.canDrop()?.(drag, drop, position) ?? true;
  }

  /** Moves a node next to or inside another one. Returns false when the move is not allowed. */
  private move(event: Event, dragKey: string, dropKey: string, position: CyrTreeDropPosition): boolean {
    const drag = this.find(dragKey)?.node;
    const drop = this.find(dropKey)?.node;
    if (!drag || !drop || !this.allowed(drag, drop, position)) {
      return false;
    }
    const nodes = insertNode(removeNode(this.nodes(), dragKey), drag, dropKey, position);
    this.nodes.set(nodes);
    if (position === 'inside' && !this.isExpanded(dropKey)) {
      this.expandedKeys.update((keys) => [...keys, dropKey]);
    }
    const template = { before: this.texts().common.movedBefore, after: this.texts().common.movedAfter, inside: this.texts().common.movedInside }[position];
    this.announcement.set(cyrFormat(template, drag.label, drop.label));
    this.nodeDrop.emit({ originalEvent: event, dragNode: drag, dropNode: drop, position, nodes });
    return true;
  }

  private moveWithKeyboard(event: KeyboardEvent, entry: VisibleNode): boolean {
    const index = entry.siblings.indexOf(entry.node);
    const rtl = getComputedStyle(this.tree().nativeElement).direction === 'rtl';
    let target: { key: string; position: CyrTreeDropPosition } | undefined;
    switch (event.key) {
      case 'ArrowUp': {
        const previous = entry.siblings[index - 1];
        target = previous ? { key: previous.key, position: 'before' } : undefined;
        break;
      }
      case 'ArrowDown': {
        const next = entry.siblings[index + 1];
        target = next ? { key: next.key, position: 'after' } : undefined;
        break;
      }
      case rtl ? 'ArrowLeft' : 'ArrowRight': {
        const previous = entry.siblings[index - 1];
        target = previous ? { key: previous.key, position: 'inside' } : undefined;
        break;
      }
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        target = entry.parent !== null ? { key: entry.parent, position: 'after' } : undefined;
        break;
      default:
        return false;
    }
    // A disabled node stays in its place, as when dragging.
    if (target && !entry.node.disabled && this.move(event, entry.node.key, target.key, target.position)) {
      const key = entry.node.key;
      afterNextRender(() => this.focusKey(key), { injector: this.injector });
    }
    return true;
  }

  protected onDragStart(event: DragEvent, node: CyrTreeNode): void {
    if (!this.dragDrop() || node.disabled) {
      return;
    }
    event.stopPropagation();
    this.dragKey.set(node.key);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', node.label);
    }
  }

  protected onDragOver(event: DragEvent, node: CyrTreeNode): void {
    const dragKey = this.dragKey();
    const drag = dragKey === null ? undefined : this.find(dragKey)?.node;
    if (!drag) {
      return;
    }
    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();
    const offset = (event.clientY - rect.top) / rect.height;
    let position: CyrTreeDropPosition = offset < 0.25 ? 'before' : offset > 0.75 ? 'after' : 'inside';
    // Where it cannot go inside (a leaf, by canDrop), the middle of the row means next to it.
    if (position === 'inside' && !this.allowed(drag, node, position)) {
      position = offset < 0.5 ? 'before' : 'after';
    }
    if (!this.allowed(drag, node, position)) {
      this.dropTarget.set(null);
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const current = this.dropTarget();
    if (current?.key !== node.key || current.position !== position) {
      this.dropTarget.set({ key: node.key, position });
    }
  }

  protected onDragLeave(event: DragEvent, node: CyrTreeNode): void {
    const row = event.currentTarget as HTMLElement;
    if (!row.contains(event.relatedTarget as Node | null) && this.dropTarget()?.key === node.key) {
      this.dropTarget.set(null);
    }
  }

  protected onDrop(event: DragEvent, node: CyrTreeNode): void {
    const dragKey = this.dragKey();
    const target = this.dropTarget();
    event.preventDefault();
    if (dragKey !== null && target?.key === node.key) {
      this.move(event, dragKey, node.key, target.position);
    }
    this.onDragEnd();
  }

  protected onDragEnd(): void {
    this.dragKey.set(null);
    this.dropTarget.set(null);
  }

  private focusKey(key: string): void {
    this.current.set(key);
    const escaped = typeof CSS !== 'undefined' ? CSS.escape(key) : key;
    this.tree().nativeElement.querySelector<HTMLElement>(`[data-key="${escaped}"]`)?.focus();
  }
}
