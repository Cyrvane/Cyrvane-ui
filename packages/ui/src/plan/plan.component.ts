import { Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrPlanStepStatus = 'pending' | 'running' | 'done';

export interface CyrPlanStep {
  label: string;
  status: CyrPlanStepStatus;
  /** Detail that opens below the step. */
  description?: string;
}

/**
 * Steps an agent decides before it starts, with their progress ("2 of 5 done"). Steps with a
 * description open to show it. Actions projected with `cyrTraceActions`, such as "Build", sit
 * beside the title; a footer projected with `cyrPlanFooter` closes the list.
 */
@Component({
  selector: 'cyr-plan',
  imports: [CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item
      icon="route"
      [label]="title()"
      [status]="streaming() ? 'running' : 'none'"
      [statusLabel]="streaming() ? undefined : ''"
      [detail]="progress()"
      [(open)]="open"
    >
      <ng-container ngProjectAs="[cyrTraceActions]"><ng-content select="[cyrTraceActions]" /></ng-container>
      <ng-template cyrTraceContent>
        @if (description()) {
          <p class="mb-ui-2 text-muted-foreground">{{ description() }}</p>
        }
        <ol class="flex flex-col">
          @for (step of steps(); track $index) {
            <li>
              <cyr-trace-item
                [label]="step.label"
                [status]="stepStatus(step)"
                [class.line-through]="step.status === 'done'"
              >
                @if (step.description) {
                  <ng-template cyrTraceContent>{{ step.description }}</ng-template>
                }
              </cyr-trace-item>
            </li>
          }
        </ol>
        <ng-content select="[cyrPlanFooter]" />
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrPlanComponent {
  readonly title = input('');
  readonly description = input<string | undefined>(undefined);
  readonly steps = input<readonly CyrPlanStep[]>([]);
  /** The plan is still being written: the title shines. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** Shows the steps. Supports two-way binding. */
  readonly open = model(true);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly progress = computed(() => {
    const steps = this.steps();
    if (steps.length === 0) {
      return undefined;
    }
    return cyrFormat(this.texts().ai.stepsDone, steps.filter((step) => step.status === 'done').length, steps.length);
  });

  protected stepStatus(step: CyrPlanStep): CyrTraceStatus {
    return step.status;
  }
}
