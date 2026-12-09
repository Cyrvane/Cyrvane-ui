import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { CyrTraceComponent, CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrQueueItemStatus = 'pending' | 'in_progress' | 'completed';

export interface CyrQueueItem {
  id: string;
  title: string;
  status: CyrQueueItemStatus;
  /** Detail that opens below the item. */
  description?: string;
}

/**
 * To-do list of an agent, split into "To do" and "Completed". The item in progress turns a
 * spinner while the agent works; items with a description open to show it.
 */
@Component({
  selector: 'cyr-queue',
  imports: [NgTemplateOutlet, CyrTraceComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace [ariaLabel]="ariaLabel()">
      @if (todo().length > 0) {
        <cyr-trace-item icon="list-todo" statusLabel="" [label]="todoLabel()" [(open)]="todoOpen">
          <ng-template cyrTraceContent>
            <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: todo() }" />
          </ng-template>
        </cyr-trace-item>
      }
      @if (completed().length > 0) {
        <cyr-trace-item icon="list-checks" statusLabel="" [label]="completedLabel()" [(open)]="completedOpen">
          <ng-template cyrTraceContent>
            <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: completed() }" />
          </ng-template>
        </cyr-trace-item>
      }
    </cyr-trace>

    <ng-template #list let-items>
      <ul class="flex flex-col">
        @for (item of asItems(items); track item.id) {
          <li>
            <cyr-trace-item
              [label]="item.title"
              [status]="status(item)"
              [icon]="item.status === 'in_progress' ? 'circle-dot' : undefined"
              [statusLabel]="item.status === 'in_progress' && !streaming() ? texts().ai.inProgress : undefined"
              [class.line-through]="item.status === 'completed'"
            >
              @if (item.description) {
                <ng-template cyrTraceContent>{{ item.description }}</ng-template>
              }
            </cyr-trace-item>
          </li>
        }
      </ul>
    </ng-template>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrQueueComponent {
  readonly items = input<readonly CyrQueueItem[]>([]);
  /** The agent is working: the item in progress turns a spinner. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** Shows the pending items. Supports two-way binding. */
  readonly todoOpen = model(true);
  /** Shows the completed items. Supports two-way binding. */
  readonly completedOpen = model(false);
  readonly ariaLabel = input<string | undefined>(undefined);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly todo = computed(() => this.items().filter((item) => item.status !== 'completed'));
  protected readonly completed = computed(() => this.items().filter((item) => item.status === 'completed'));
  protected readonly todoLabel = computed(() => cyrFormat(this.texts().ai.toDo, this.todo().length));
  protected readonly completedLabel = computed(() => cyrFormat(this.texts().ai.doneCount, this.completed().length));

  protected status(item: CyrQueueItem): CyrTraceStatus {
    switch (item.status) {
      case 'pending':
        return 'pending';
      case 'completed':
        return 'done';
      default:
        return this.streaming() ? 'running' : 'none';
    }
  }

  protected asItems(items: unknown): readonly CyrQueueItem[] {
    return items as readonly CyrQueueItem[];
  }
}
