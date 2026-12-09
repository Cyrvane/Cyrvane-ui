import { Component, booleanAttribute, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/**
 * Thoughts of a model while it answers. It reads "Thinking…" and opens while the text streams,
 * then closes and reads "Thought for 5 s". Opening or closing it by hand turns the automatic
 * behavior off.
 */
@Component({
  selector: 'cyr-reasoning',
  imports: [CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item
      statusLabel=""
      [label]="label()"
      [status]="streaming() ? 'running' : 'done'"
      [disabled]="!text()"
      [(open)]="open"
      (toggled)="manual.set(true)"
    >
      <ng-template cyrTraceContent>
        <div class="whitespace-pre-wrap break-words">{{ text() }}</div>
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrReasoningComponent {
  /** Reasoning text; it can grow while it streams. */
  readonly text = input('');
  /** The model is still thinking. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** Seconds it took; measured from streaming when not given. */
  readonly duration = input<number | undefined>(undefined);
  /** Shows the text. Supports two-way binding. */
  readonly open = model(false);
  /** Opens while it streams and closes when it ends, until the user toggles it. */
  readonly autoToggle = input(true, { transform: booleanAttribute });

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly manual = signal(false);
  private readonly measured = signal<number | undefined>(undefined);
  private startedAt: number | undefined;
  private wasStreaming = false;

  protected readonly label = computed(() => {
    const ai = this.texts().ai;
    if (this.streaming()) {
      return ai.thinking;
    }
    const seconds = this.duration() ?? this.measured();
    return seconds === undefined ? ai.thought : cyrFormat(ai.thoughtFor, cyrFormat(ai.seconds, Math.max(1, Math.round(seconds))));
  });

  constructor() {
    effect(() => {
      const streaming = this.streaming();
      untracked(() => {
        if (streaming) {
          this.startedAt ??= Date.now();
        } else if (this.startedAt !== undefined) {
          this.measured.set((Date.now() - this.startedAt) / 1000);
          this.startedAt = undefined;
        }
        // Only a change of streaming toggles it, so an initial open value is kept.
        const changed = streaming || this.wasStreaming;
        this.wasStreaming = streaming;
        if (changed && this.autoToggle() && !this.manual()) {
          this.open.set(streaming);
        }
      });
    });
  }
}
