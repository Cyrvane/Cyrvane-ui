import { Component, computed, inject, input } from '@angular/core';
import {
  CyrHoverCardComponent,
  CyrHoverCardContentDirective,
  CyrHoverCardTriggerDirective,
} from '../hover-card/hover-card.component';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/** Tokens of a conversation, by kind. */
export interface CyrContextUsage {
  input?: number;
  output?: number;
  reasoning?: number;
  cached?: number;
}

/**
 * How much of the context window of a model is used: a small ring with the percentage that
 * opens a card with the tokens by kind and, optionally, the cost.
 */
@Component({
  selector: 'cyr-context',
  imports: [CyrHoverCardComponent, CyrHoverCardContentDirective, CyrHoverCardTriggerDirective],
  template: `
    <cyr-hover-card [ariaLabel]="texts().ai.context" [align]="align()">
      <button
        type="button"
        cyrHoverCardTrigger
        class="inline-flex h-8 cursor-pointer items-center gap-ui-2 rounded-md border border-border bg-background px-ui-2 text-ui-xs font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <svg viewBox="0 0 20 20" class="size-4 -rotate-90" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2.5" class="opacity-20" />
          <circle
            cx="10"
            cy="10"
            r="8"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            [attr.stroke-dasharray]="circumference"
            [attr.stroke-dashoffset]="circumference * (1 - ratio())"
          />
        </svg>
        <span>{{ percentLabel() }}</span>
      </button>
      <ng-template cyrHoverCardContent>
        <div class="flex flex-col gap-ui-2">
          <div class="flex items-baseline justify-between gap-ui-3">
            <span class="font-medium">{{ texts().ai.context }}</span>
            <span class="text-ui-xs text-muted-foreground">{{ tokensLabel() }}</span>
          </div>
          <div
            role="progressbar"
            class="h-1.5 overflow-hidden rounded-full bg-muted"
            [attr.aria-label]="texts().ai.contextUsage"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="percent()"
            [attr.aria-valuetext]="percentLabel()"
          >
            <div class="h-full rounded-full bg-primary transition-[width]" [style.width.%]="percent()"></div>
          </div>
          @if (rows().length > 0) {
            <dl class="mt-ui-1 grid grid-cols-[1fr_auto] gap-x-ui-3 gap-y-ui-1 text-ui-xs">
              @for (row of rows(); track row.label) {
                <dt class="text-muted-foreground">{{ row.label }}</dt>
                <dd class="m-0 text-end tabular-nums">{{ row.value }}</dd>
              }
            </dl>
          }
          @if (cost()) {
            <div class="flex justify-between border-t border-border pt-ui-2 text-ui-xs">
              <span class="text-muted-foreground">{{ texts().ai.cost }}</span>
              <span class="tabular-nums">{{ cost() }}</span>
            </div>
          }
        </div>
      </ng-template>
    </cyr-hover-card>
  `,
  host: { class: 'cyr-chrome inline-flex font-theme text-ui' },
})
export class CyrContextComponent {
  /** Tokens used; by default the sum of usage. */
  readonly usedTokens = input<number | undefined>(undefined);
  /** Size of the context window of the model. */
  readonly maxTokens = input.required<number>();
  readonly usage = input<CyrContextUsage>({});
  /** Cost already formatted, such as "$0.04". */
  readonly cost = input<string | undefined>(undefined);
  readonly locale = input<string | undefined>(undefined);
  readonly align = input<'start' | 'center' | 'end'>('start');

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly circumference = 2 * Math.PI * 8;

  protected readonly used = computed(() => {
    const usage = this.usage();
    return this.usedTokens() ?? (usage.input ?? 0) + (usage.output ?? 0) + (usage.reasoning ?? 0);
  });
  protected readonly ratio = computed(() => {
    const max = this.maxTokens();
    return max > 0 ? Math.min(1, Math.max(0, this.used() / max)) : 0;
  });
  protected readonly percent = computed(() => Math.round(this.ratio() * 1000) / 10);
  private readonly number = computed(() => new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 1 }));
  private readonly compact = computed(() => new Intl.NumberFormat(this.locale(), { notation: 'compact', maximumFractionDigits: 1 }));
  protected readonly percentLabel = computed(() => cyrFormat(this.texts().ai.contextUsed, this.number().format(this.percent())));
  protected readonly tokensLabel = computed(() =>
    cyrFormat(this.texts().ai.tokensOf, this.compact().format(this.used()), this.compact().format(this.maxTokens())),
  );

  protected readonly rows = computed(() => {
    const ai = this.texts().ai;
    const usage = this.usage();
    const entries: [string, number | undefined][] = [
      [ai.inputTokens, usage.input],
      [ai.outputTokens, usage.output],
      [ai.reasoningTokens, usage.reasoning],
      [ai.cachedTokens, usage.cached],
    ];
    return entries
      .filter((entry): entry is [string, number] => entry[1] !== undefined)
      .map(([label, value]) => ({ label, value: this.compact().format(value) }));
  });
}
