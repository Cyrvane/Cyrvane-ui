import { Component, computed, inject, input, model } from '@angular/core';
import { CyrToolComponent } from '../tool/tool.component';
import { type CyrToolCall } from '../tool/tool.models';
import { CyrTraceComponent, CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrSubagentState = 'running' | 'done' | 'error';

/**
 * Work delegated to another agent: "Running the research agent", then "Ran the research agent".
 * It opens to show the task it got, its tool calls, its result and badges with the model and
 * the tools it used.
 */
@Component({
  selector: 'cyr-subagent',
  imports: [CyrToolComponent, CyrTraceComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item icon="bot" statusLabel="" [label]="label()" [status]="status()" [detail]="detail()" [(open)]="open">
      <ng-container ngProjectAs="[cyrTraceActions]"><ng-content select="[cyrTraceActions]" /></ng-container>
      <ng-template cyrTraceContent>
        <div class="flex flex-col gap-ui-2">
          @if (task()) {
            <p class="m-0 whitespace-pre-wrap break-words">{{ task() }}</p>
          }
          @if (tools().length > 0) {
            <cyr-trace [ariaLabel]="texts().ai.tools">
              @for (call of tools(); track call.id) {
                <cyr-tool
                  [name]="call.name"
                  [state]="call.state"
                  [input]="call.input"
                  [output]="call.output"
                  [errorText]="call.errorText"
                  [approved]="call.approved"
                  [stopped]="state() === 'error'"
                />
              }
            </cyr-trace>
          }
          @if (result()) {
            <div class="flex flex-col gap-0.5">
              <span class="text-ui-xs font-medium text-foreground">{{ texts().ai.result }}</span>
              <p class="m-0 whitespace-pre-wrap break-words text-foreground">{{ result() }}</p>
            </div>
          }
          @if (model() || toolNames().length > 0) {
            <ul class="flex flex-wrap gap-ui-1" [attr.aria-label]="texts().ai.tools">
              @if (model()) {
                <li class="rounded-md bg-secondary px-1.5 py-0.5 text-ui-xs text-secondary-foreground">
                  <span class="sr-only">{{ texts().ai.model }}: </span>{{ model() }}
                </li>
              }
              @for (name of toolNames(); track name) {
                <li class="rounded-md border border-border px-1.5 py-0.5 font-mono text-ui-xs text-muted-foreground">{{ name }}</li>
              }
            </ul>
          }
        </div>
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrSubagentComponent {
  /** Name of the agent, as it reads in "Ran the research agent". */
  readonly name = input('');
  readonly state = input<CyrSubagentState>('done');
  /** Instructions the agent received. */
  readonly task = input<string | undefined>(undefined);
  readonly tools = input<readonly CyrToolCall[]>([]);
  readonly result = input<string | undefined>(undefined);
  readonly model = input<string | undefined>(undefined);
  /** Secondary text, such as the duration. */
  readonly detail = input<string | undefined>(undefined);
  /** Shows the work of the agent. Supports two-way binding. */
  readonly open = model(false);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly status = computed<CyrTraceStatus>(() => this.state());
  protected readonly toolNames = computed(() => [...new Set(this.tools().map((call) => call.name))]);
  protected readonly label = computed(() => {
    const ai = this.texts().ai;
    const template = this.state() === 'running' ? ai.running : this.state() === 'error' ? ai.runFailed : ai.ran;
    return cyrFormat(template, this.name());
  });
}
