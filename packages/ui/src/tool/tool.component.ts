import { Component, booleanAttribute, computed, inject, input, model, output } from '@angular/core';
import { CyrCodeBlockComponent } from '../code-block/code-block.component';
import { CyrConfirmationComponent } from '../confirmation/confirmation.component';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type CyrToolState, cyrFormatToolValue } from './tool.models';

/**
 * A tool call of an agent, from its input to its result: "Running npm test", "Ran npm test" or
 * "Failed to run npm test". Once it has a result the line opens to show the input and the output.
 * When it needs approval it shows the approve and deny buttons below.
 */
@Component({
  selector: 'cyr-tool',
  imports: [CyrCodeBlockComponent, CyrConfirmationComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item
      statusLabel=""
      [icon]="icon()"
      [label]="label()"
      [status]="status()"
      [detail]="detail()"
      [disabled]="!hasResult()"
      [(open)]="open"
    >
      <ng-container ngProjectAs="[cyrTraceActions]"><ng-content select="[cyrTraceActions]" /></ng-container>
      <ng-template cyrTraceContent>
        <div class="flex flex-col gap-ui-2">
          @if (input() !== undefined) {
            <cyr-code-block size="sm" [title]="texts().ai.input" [code]="format(input())" maxHeight="12rem" />
          }
          @if (state() === 'output-error') {
            <cyr-code-block size="sm" variant="destructive" [title]="texts().ai.error" [code]="errorText() ?? ''" wrap />
          } @else if (output() !== undefined) {
            <cyr-code-block size="sm" [title]="texts().ai.output" [code]="format(output())" maxHeight="16rem" />
          }
        </div>
      </ng-template>
    </cyr-trace-item>
    @if (state() === 'approval-requested') {
      <cyr-confirmation
        class="mt-ui-1"
        [icon]="icon()"
        [title]="approvalTitle() ?? name()"
        [description]="approvalDescription()"
        (approve)="approve.emit()"
        (deny)="deny.emit()"
      />
    }
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrToolComponent {
  /** What runs, such as a command or "the weather tool". */
  readonly name = input('');
  readonly state = input<CyrToolState>('input-available');
  readonly input = input<unknown>(undefined);
  readonly output = input<unknown>(undefined);
  readonly errorText = input<string | undefined>(undefined);
  /** With `approval-responded`: whether the user approved the call. */
  readonly approved = input<boolean | undefined>(undefined);
  /** The conversation stopped: a call that never finished reads as failed. */
  readonly stopped = input(false, { transform: booleanAttribute });
  readonly icon = input('terminal');
  /** Secondary text, such as the duration. */
  readonly detail = input<string | undefined>(undefined);
  readonly approvalTitle = input<string | undefined>(undefined);
  readonly approvalDescription = input<string | undefined>(undefined);
  /** Shows the input and the output. Supports two-way binding. */
  readonly open = model(false);
  readonly approve = output<void>();
  readonly deny = output<void>();

  protected readonly texts = inject(CyrI18n).texts;

  private readonly phase = computed<'running' | 'waiting' | 'done' | 'error' | 'denied'>(() => {
    switch (this.state()) {
      case 'input-streaming':
      case 'input-available':
        return this.stopped() ? 'error' : 'running';
      case 'approval-requested':
        return 'waiting';
      case 'approval-responded':
        return this.approved() === false ? 'denied' : this.stopped() ? 'error' : 'running';
      case 'output-available':
        return 'done';
      case 'output-error':
        return 'error';
      case 'output-denied':
        return 'denied';
    }
  });

  protected readonly status = computed<CyrTraceStatus>(() => {
    const phase = this.phase();
    return phase === 'waiting' || phase === 'denied' ? 'none' : phase;
  });

  protected readonly label = computed(() => {
    const ai = this.texts().ai;
    const name = this.name();
    switch (this.phase()) {
      case 'running':
        return cyrFormat(ai.running, name);
      case 'waiting':
        return cyrFormat(ai.awaitingApproval, name);
      case 'done':
        return cyrFormat(ai.ran, name);
      case 'error':
        return cyrFormat(ai.runFailed, name);
      case 'denied':
        return cyrFormat(ai.runDenied, name);
    }
  });

  protected readonly hasResult = computed(
    () => this.state() === 'output-error' || (this.state() === 'output-available' && this.output() !== undefined),
  );

  protected format(value: unknown): string {
    return cyrFormatToolValue(value);
  }
}
