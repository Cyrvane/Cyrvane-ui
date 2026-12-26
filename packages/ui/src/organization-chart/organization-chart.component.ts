import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  model,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

export interface CyrOrganizationChartNode {
  /** Unique identifier inside the chart. */
  key: string;
  label?: string;
  /** Second line, such as a role. */
  description?: string;
  /** Free data for the node template. */
  data?: unknown;
  children?: readonly CyrOrganizationChartNode[];
  /** Starts collapsed; its children stay hidden until expanded. */
  collapsed?: boolean;
  selectable?: boolean;
  /** Extra classes for the node box. */
  nodeClass?: string;
}

export type CyrOrganizationChartSelectionMode = 'none' | 'single' | 'multiple';

export interface CyrOrganizationChartNodeContext {
  $implicit: CyrOrganizationChartNode;
  expanded: boolean;
  selected: boolean;
  level: number;
}

export interface CyrOrganizationChartNodeEvent {
  originalEvent: Event;
  node: CyrOrganizationChartNode;
}

/** Replaces the content of each node: `<ng-template cyrOrganizationChartNode let-node>`. */
@Directive({ selector: 'ng-template[cyrOrganizationChartNode]' })
export class CyrOrganizationChartNodeDirective {
  readonly template = inject<TemplateRef<CyrOrganizationChartNodeContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrOrganizationChartNodeDirective, context: unknown): context is CyrOrganizationChartNodeContext {
    return true;
  }
}

let nextId = 0;

/**
 * Hierarchy drawn as boxes joined by lines, from the top down: teams, family trees, decision trees.
 * Branches can collapse and nodes can be selected.
 */
@Component({
  selector: 'cyr-organization-chart',
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <ul
      role="tree"
      class="cyr-org-chart mx-auto flex w-max"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-multiselectable]="selectionMode() === 'multiple' || null"
      (keydown)="onKeydown($event)"
    >
      @for (node of roots(); track node.key) {
        <ng-container [ngTemplateOutlet]="branch" [ngTemplateOutletContext]="{ $implicit: node, level: 1 }" />
      }
    </ul>

    <ng-template #branch let-node let-level="level">
      @let open = isExpanded(node);
      @let chosen = isSelected(node);
      <!--
        The box is the tree item, so its visible text is its name; the branch below is not part of
        it in the DOM and joins it through aria-owns.
      -->
      <li role="none" class="cyr-org-chart-item">
        <div
          role="treeitem"
          [class]="boxClasses(node, chosen)"
          [id]="id + '-' + node.key"
          [attr.data-key]="node.key"
          [attr.aria-level]="level"
          [attr.aria-expanded]="node.children?.length ? open : null"
          [attr.aria-selected]="selectionMode() !== 'none' && node.selectable !== false ? chosen : null"
          [attr.aria-owns]="node.children?.length && open ? id + '-' + node.key + '-group' : null"
          [tabindex]="focusKey() === node.key ? 0 : -1"
          (focus)="focusKey.set(node.key)"
          (click)="onNodeClick($event, node)"
        >
          @if (nodeTemplate(); as custom) {
            <ng-container
              [ngTemplateOutlet]="custom.template"
              [ngTemplateOutletContext]="{ $implicit: node, expanded: open, selected: chosen, level: level }"
            />
          } @else {
            <span class="text-sm font-semibold">{{ node.label }}</span>
            @if (node.description) {
              <span class="text-xs text-muted-foreground">{{ node.description }}</span>
            }
          }
          @if (collapsible() && node.children?.length) {
            <button
              type="button"
              tabindex="-1"
              aria-hidden="true"
              class="absolute -bottom-3 left-1/2 z-10 inline-flex cursor-pointer size-6 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:bg-accent"
              (click)="toggle($event, node)"
            >
              <cyr-builtin-icon [icon]="open ? 'chevron-up' : 'chevron-down'" sizeClass="size-3.5" />
            </button>
          }
        </div>
        @if (node.children?.length && open) {
          <ul role="group" class="cyr-org-chart-children flex justify-center" [id]="id + '-' + node.key + '-group'">
            @for (child of node.children; track child.key) {
              <ng-container [ngTemplateOutlet]="branch" [ngTemplateOutletContext]="{ $implicit: child, level: level + 1 }" />
            }
          </ul>
        }
      </li>
    </ng-template>
  `,
  host: { class: 'cyr-chrome block overflow-x-auto pt-2 pb-5' },
})
export class CyrOrganizationChartComponent {
  /** Root node, or several roots side by side. */
  readonly value = input.required<CyrOrganizationChartNode | readonly CyrOrganizationChartNode[]>();
  /** Shows a button under each node with children to collapse its branch. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  readonly selectionMode = input<CyrOrganizationChartSelectionMode>('none');
  /** Keys of the selected nodes. Supports two-way binding. */
  readonly selection = model<readonly string[]>([]);
  /** Keys of the collapsed nodes. Supports two-way binding; starts from the collapsed flag of the nodes. */
  readonly collapsedKeys = model<readonly string[] | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);

  readonly nodeSelect = output<CyrOrganizationChartNodeEvent>();
  readonly nodeUnselect = output<CyrOrganizationChartNodeEvent>();
  readonly nodeExpand = output<CyrOrganizationChartNodeEvent>();
  readonly nodeCollapse = output<CyrOrganizationChartNodeEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly nodeTemplate = contentChild(CyrOrganizationChartNodeDirective);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly id = `cyr-org-chart-${nextId++}`;

  protected readonly roots = computed<readonly CyrOrganizationChartNode[]>(() => {
    const value = this.value();
    return Array.isArray(value) ? value : [value as CyrOrganizationChartNode];
  });

  private readonly collapsed = computed(() => {
    const given = this.collapsedKeys();
    if (given) {
      return new Set(given);
    }
    const keys = new Set<string>();
    const walk = (nodes: readonly CyrOrganizationChartNode[]) =>
      nodes.forEach((node) => {
        if (node.collapsed) {
          keys.add(node.key);
        }
        walk(node.children ?? []);
      });
    walk(this.roots());
    return keys;
  });

  /** Node in the tab order. */
  protected readonly focusKey = linkedSignal(() => this.roots()[0]?.key ?? null);

  protected isExpanded(node: CyrOrganizationChartNode): boolean {
    return !this.collapsed().has(node.key);
  }

  protected isSelected(node: CyrOrganizationChartNode): boolean {
    return this.selection().includes(node.key);
  }

  protected boxClasses(node: CyrOrganizationChartNode, selected: boolean): string {
    const selectable = this.selectionMode() !== 'none' && node.selectable !== false;
    return cn(
      'relative mx-auto flex min-w-32 flex-col items-center gap-0.5 rounded-lg border border-border bg-card px-4 py-3 text-center text-card-foreground shadow-sm transition-colors',
      selectable && 'cursor-pointer hover:bg-accent',
      selected && 'border-primary bg-primary/10 ring-1 ring-primary',
      node.nodeClass,
    );
  }

  /** Expands or collapses the branch of a node. */
  setExpanded(node: CyrOrganizationChartNode, expanded: boolean, event: Event = new Event('toggle')): void {
    if (!node.children?.length || this.isExpanded(node) === expanded) {
      return;
    }
    const keys = new Set(this.collapsed());
    if (expanded) {
      keys.delete(node.key);
      this.nodeExpand.emit({ originalEvent: event, node });
    } else {
      keys.add(node.key);
      this.nodeCollapse.emit({ originalEvent: event, node });
    }
    this.collapsedKeys.set([...keys]);
  }

  protected toggle(event: Event, node: CyrOrganizationChartNode): void {
    event.stopPropagation();
    // The button is not in the tab order: the keyboard goes on from its node.
    this.focusNode(node.key, { preventScroll: true });
    this.setExpanded(node, !this.isExpanded(node), event);
  }

  private focusNode(key: string, options?: FocusOptions): void {
    this.focusKey.set(key);
    const box = () => this.element.nativeElement.querySelector<HTMLElement>(`[id="${this.id}-${key}"]`);
    const element = box();
    if (element) {
      element.focus(options);
    } else {
      // Its branch has just opened: it is not drawn yet.
      afterNextRender(() => box()?.focus(options), { injector: this.injector });
    }
  }

  protected onNodeClick(event: Event, node: CyrOrganizationChartNode): void {
    event.stopPropagation();
    this.focusKey.set(node.key);
    this.select(event, node);
  }

  private select(event: Event, node: CyrOrganizationChartNode): void {
    const mode = this.selectionMode();
    if (mode === 'none' || node.selectable === false) {
      return;
    }
    if (this.isSelected(node)) {
      this.selection.update((keys) => keys.filter((key) => key !== node.key));
      this.nodeUnselect.emit({ originalEvent: event, node });
    } else {
      this.selection.update((keys) => (mode === 'single' ? [node.key] : [...keys, node.key]));
      this.nodeSelect.emit({ originalEvent: event, node });
    }
  }

  private find(key: string): { node: CyrOrganizationChartNode; parent: CyrOrganizationChartNode | null; siblings: readonly CyrOrganizationChartNode[] } | null {
    const walk = (nodes: readonly CyrOrganizationChartNode[], parent: CyrOrganizationChartNode | null): ReturnType<typeof this.find> => {
      for (const node of nodes) {
        if (node.key === key) {
          return { node, parent, siblings: nodes };
        }
        const found = walk(node.children ?? [], node);
        if (found) {
          return found;
        }
      }
      return null;
    };
    return walk(this.roots(), null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Only the keys pressed on a node: a control inside its template has its own.
    const item = event.target as HTMLElement;
    const key = item.getAttribute('role') === 'treeitem' ? item.getAttribute('data-key') : null;
    const found = key ? this.find(key) : null;
    if (!found) {
      return;
    }
    const { node, parent, siblings } = found;
    const rtl = getComputedStyle(this.element.nativeElement).direction === 'rtl';
    const position = siblings.indexOf(node);
    let target: CyrOrganizationChartNode | undefined;
    switch (event.key) {
      case 'ArrowDown':
        if (node.children?.length) {
          if (!this.isExpanded(node)) {
            this.setExpanded(node, true, event);
          }
          target = node.children[0];
        }
        break;
      case 'ArrowUp':
        target = parent ?? undefined;
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        target = siblings[position + 1];
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        target = siblings[position - 1];
        break;
      case 'Home':
        target = this.roots()[0];
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.selectionMode() !== 'none') {
          this.select(event, node);
        } else {
          this.setExpanded(node, !this.isExpanded(node), event);
        }
        return;
      case '+':
        this.setExpanded(node, true, event);
        return;
      case '-':
        this.setExpanded(node, false, event);
        return;
      default:
        return;
    }
    event.preventDefault();
    if (target) {
      this.focusNode(target.key);
    }
  }
}
