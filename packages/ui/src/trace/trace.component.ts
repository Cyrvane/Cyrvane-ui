import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';
import { type CyrTraceStatus } from './trace.models';

let traceSequence = 0;

/** Closest trace container of a line: the list itself, or another line whose content holds it. */
const CYR_TRACE_PARENT = new InjectionToken<'list' | 'item'>('CYR_TRACE_PARENT');

/** List of trace lines: the steps, tool calls and thoughts of an agent. */
@Component({
  selector: 'cyr-trace',
  template: `<ng-content />`,
  providers: [{ provide: CYR_TRACE_PARENT, useValue: 'list' }],
  host: {
    class: 'cyr-chrome flex flex-col font-theme text-ui text-foreground',
    role: 'list',
    '[attr.aria-label]': 'ariaLabel() ?? null',
  },
})
export class CyrTraceComponent {
  readonly ariaLabel = input<string | undefined>(undefined);
}

/** Content shown when a trace line opens: `<ng-template cyrTraceContent>`. Rendered only while open. */
@Directive({ selector: 'ng-template[cyrTraceContent]' })
export class CyrTraceContentDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/**
 * One line of a trace: a status icon, a label and, when it has content, a button that shows it.
 * Actions projected with `cyrTraceActions` sit beside the line, outside the button.
 */
@Component({
  selector: 'cyr-trace-item',
  providers: [{ provide: CYR_TRACE_PARENT, useValue: 'item' }],
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  template: `
    <div class="flex min-h-7 items-center gap-ui-2">
      @if (expandable()) {
        <button
          type="button"
          [id]="headerId"
          [class]="headerClass()"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="contentId"
          (click)="toggle()"
        >
          <ng-container [ngTemplateOutlet]="head" />
          <cyr-builtin-icon
            icon="chevron-down"
            sizeClass="size-3.5"
            [class]="open() ? 'rotate-180 text-muted-foreground transition-transform' : 'text-muted-foreground transition-transform'"
          />
        </button>
      } @else {
        <div [id]="headerId" [class]="headerClass()">
          <ng-container [ngTemplateOutlet]="head" />
        </div>
      }
      <ng-content select="[cyrTraceActions]" />
    </div>
    @if (expandable() && open()) {
      <div
        [id]="contentId"
        role="region"
        [attr.aria-labelledby]="headerId"
        class="ms-[0.4375rem] min-w-0 border-s border-border pb-ui-2 ps-[1.0625rem] pt-ui-1 text-ui text-muted-foreground"
      >
        <ng-container [ngTemplateOutlet]="content()!.template" />
      </div>
    }
    <ng-content />

    <ng-template #head>
      <span [class]="iconClass()">
        <cyr-builtin-icon [icon]="resolvedIcon()" sizeClass="size-4" />
      </span>
      <span [class]="labelClass()">{{ label() }}</span>
      @if (statusText(); as text) {
        <span class="sr-only">({{ text }})</span>
      }
      @if (detail()) {
        <span class="shrink-0 text-ui-xs text-muted-foreground">{{ detail() }}</span>
      }
    </ng-template>
  `,
  host: {
    class: 'block min-w-0',
    '[attr.role]': "inTrace() ? 'listitem' : null",
    '[attr.aria-busy]': "status() === 'running' ? true : null",
  },
})
export class CyrTraceItemComponent {
  readonly label = input('');
  readonly status = input<CyrTraceStatus>('none');
  /** Icon for the none, pending and done statuses; running and error always show their own. */
  readonly icon = input<string | undefined>(undefined);
  /** Secondary text at the end of the line, such as a duration or "2 of 5 done". */
  readonly detail = input<string | undefined>(undefined);
  /**
   * Status read by screen readers after the label. By default it comes from the status;
   * pass an empty string when the label already says it.
   */
  readonly statusLabel = input<string | undefined>(undefined);
  /** Shows the content. Supports two-way binding. */
  readonly open = model(false);
  /** Turns the line into plain text even if it has content. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emits when the user opens or closes the line. */
  readonly toggled = output<boolean>();

  protected readonly content = contentChild(CyrTraceContentDirective);
  protected readonly texts = inject(CyrI18n).texts;
  /**
   * Directly inside a cyr-trace the line is one of its list items; inside another line's content
   * it is not. Read from the injector rather than the DOM, so the role is also in the
   * server-rendered HTML before the page hydrates.
   */
  protected readonly inTrace = signal(inject(CYR_TRACE_PARENT, { optional: true, skipSelf: true }) === 'list');
  private readonly id = ++traceSequence;
  protected readonly headerId = `cyr-trace-${this.id}-header`;
  protected readonly contentId = `cyr-trace-${this.id}-content`;
  private readonly touched = signal(false);
  /** True once the user opened or closed the line: automatic opening then leaves it alone. */
  readonly userToggled = this.touched.asReadonly();

  readonly expandable = computed(() => this.content() !== undefined && !this.disabled());

  protected readonly resolvedIcon = computed(() => {
    switch (this.status()) {
      case 'running':
        return 'spinner';
      case 'error':
        return 'danger';
      case 'done':
        return this.icon() ?? 'circle-check';
      case 'pending':
        return this.icon() ?? 'circle';
      default:
        return this.icon() ?? 'circle-dot';
    }
  });

  protected readonly statusText = computed(() => {
    const custom = this.statusLabel();
    if (custom !== undefined) {
      return custom;
    }
    const ai = this.texts().ai;
    switch (this.status()) {
      case 'pending':
        return ai.pending;
      case 'running':
        return ai.inProgress;
      case 'done':
        return ai.completed;
      case 'error':
        return ai.failed;
      default:
        return '';
    }
  });

  protected readonly headerClass = computed(() =>
    cn(
      'flex min-w-0 flex-1 items-center gap-ui-2 rounded-md py-ui-1 text-start text-ui outline-none',
      this.expandable() &&
        'cursor-pointer hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
    ),
  );

  protected readonly iconClass = computed(() =>
    cn(
      'inline-flex size-4 shrink-0 items-center justify-center',
      this.status() === 'error'
        ? 'text-destructive'
        : this.status() === 'running'
          ? 'text-foreground'
          : 'text-muted-foreground',
      this.status() === 'pending' && 'opacity-60',
    ),
  );

  protected readonly labelClass = computed(() =>
    cn(
      'min-w-0 truncate',
      this.status() === 'error' ? 'text-destructive' : 'text-muted-foreground',
      this.status() === 'running' && 'cyr-marker-shimmer',
    ),
  );

  toggle(): void {
    if (!this.expandable()) {
      return;
    }
    this.touched.set(true);
    this.open.update((open) => !open);
    this.toggled.emit(this.open());
  }
}
