import { Component, booleanAttribute, computed, effect, input, model, output, signal, untracked } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { cn } from '../utils/cn';

export type CyrTaskStatus = 'running' | 'done' | 'error';

export interface CyrTaskStep {
  label: string;
  /** Built-in icon, such as `search`, `book-open` or `pencil`. */
  icon?: string;
  /** `running` turns a spinner and `error` shows a red cross; other steps show their icon. */
  status?: CyrTraceStatus;
  /** File the step works on, shown as a chip after the label. */
  file?: string;
}

/**
 * Work an agent does step by step, when the steps are not known in advance. Its title can
 * change with the status ("Updating the page" while it runs, "Updated the page" when done).
 * It opens while it runs and closes when it ends, until the user toggles it.
 */
@Component({
  selector: 'cyr-task',
  imports: [CyrBuiltinIconComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item
      [label]="title()"
      [icon]="icon()"
      [status]="traceStatus()"
      [detail]="detail()"
      [disabled]="steps().length === 0"
      [(open)]="open"
      (toggled)="manual.set(true)"
    >
      <ng-container ngProjectAs="[cyrTraceActions]"><ng-content select="[cyrTraceActions]" /></ng-container>
      <ng-template cyrTraceContent>
        <ul class="flex flex-col gap-ui-1">
          @for (step of steps(); track $index) {
            <li class="flex min-h-6 min-w-0 items-center gap-ui-2" [attr.aria-busy]="step.status === 'running' ? true : null">
              <cyr-builtin-icon [icon]="stepIcon(step)" sizeClass="size-3.5" [class]="stepIconClass(step)" />
              <span [class]="step.status === 'error' ? 'min-w-0 text-destructive' : 'min-w-0'">{{ step.label }}</span>
              @if (step.file) {
                <button
                  type="button"
                  class="inline-flex max-w-48 cursor-pointer items-center gap-1 rounded-md border border-border bg-muted/50 px-1.5 font-mono text-ui-xs text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  (click)="fileClick.emit(step)"
                >
                  <cyr-builtin-icon icon="file-code" sizeClass="size-3" />
                  <span class="truncate">{{ step.file }}</span>
                </button>
              }
            </li>
          }
        </ul>
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrTaskComponent {
  readonly title = input('');
  readonly status = input<CyrTaskStatus>('done');
  readonly steps = input<readonly CyrTaskStep[]>([]);
  readonly icon = input<string | undefined>(undefined);
  /** Secondary text, such as the duration. */
  readonly detail = input<string | undefined>(undefined);
  /** Shows the steps. Supports two-way binding. */
  readonly open = model(false);
  /** Opens while it runs and closes when it ends, until the user toggles it. */
  readonly autoToggle = input(true, { transform: booleanAttribute });
  /** Emits the step whose file chip was clicked. */
  readonly fileClick = output<CyrTaskStep>();

  protected readonly manual = signal(false);
  private wasRunning = false;

  protected readonly traceStatus = computed<CyrTraceStatus>(() => (this.status() === 'done' ? (this.icon() ? 'none' : 'done') : this.status()));

  constructor() {
    effect(() => {
      const running = this.status() === 'running';
      untracked(() => {
        const changed = running || this.wasRunning;
        this.wasRunning = running;
        if (changed && this.autoToggle() && !this.manual()) {
          this.open.set(running);
        }
      });
    });
  }

  protected stepIcon(step: CyrTaskStep): string {
    if (step.status === 'running') {
      return 'spinner';
    }
    if (step.status === 'error') {
      return 'danger';
    }
    return step.icon ?? (step.status === 'pending' ? 'circle' : 'circle-check');
  }

  protected stepIconClass(step: CyrTaskStep): string {
    return cn(
      'shrink-0',
      step.status === 'error' ? 'text-destructive' : step.status === 'running' ? 'text-foreground' : 'text-muted-foreground',
      step.status === 'pending' && 'opacity-60',
    );
  }
}
