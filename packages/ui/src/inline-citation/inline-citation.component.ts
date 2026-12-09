import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import {
  CyrHoverCardComponent,
  CyrHoverCardContentDirective,
  CyrHoverCardTriggerDirective,
} from '../hover-card/hover-card.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { type CyrSource, cyrSourceHost, cyrUniqueSources } from '../sources/sources.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';

/**
 * Sentence followed by a small badge with the site it comes from. Resting on the badge, or
 * focusing it, opens a card with the title, the link and the quoted passage; with several
 * sources the card pages through them.
 */
@Component({
  selector: 'cyr-inline-citation',
  imports: [CyrBuiltinIconComponent, CyrHoverCardComponent, CyrHoverCardContentDirective, CyrHoverCardTriggerDirective],
  template: `
    <ng-content />
    @if (unique().length > 0) {
      <cyr-hover-card class="ms-1 align-baseline" [ariaLabel]="badgeLabel()" panelStyleClass="w-80">
        <button
          type="button"
          cyrHoverCardTrigger
          class="inline-flex h-5 max-w-40 cursor-pointer items-center gap-1 rounded-full bg-secondary px-2 align-baseline text-ui-xs font-medium text-secondary-foreground outline-none hover:bg-secondary/80 focus-visible:ring-2 focus-visible:ring-ring"
          [attr.aria-label]="triggerLabel()"
        >
          <span class="min-w-0 truncate">{{ host(unique()[0].url) }}</span>
          @if (unique().length > 1) {
            <span>{{ more() }}</span>
          }
        </button>
        <ng-template cyrHoverCardContent>
          @let source = current();
          @if (unique().length > 1) {
            <div class="mb-ui-2 flex items-center justify-between gap-ui-2 text-ui-xs text-muted-foreground">
              <button
                type="button"
                class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
                [attr.aria-label]="texts().ai.previousSource"
                [disabled]="index() === 0"
                (click)="index.set(index() - 1)"
              >
                <cyr-builtin-icon icon="chevron-left" sizeClass="size-3.5" class="rtl:-scale-x-100" />
              </button>
              <span aria-live="polite">{{ position() }}</span>
              <button
                type="button"
                class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
                [attr.aria-label]="texts().ai.nextSource"
                [disabled]="index() === unique().length - 1"
                (click)="index.set(index() + 1)"
              >
                <cyr-builtin-icon icon="chevron-right" sizeClass="size-3.5" class="rtl:-scale-x-100" />
              </button>
            </div>
          }
          <div class="flex flex-col gap-ui-1">
            <a
              [href]="source.url"
              target="_blank"
              rel="noopener noreferrer"
              class="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {{ source.title || host(source.url) }}<span class="sr-only"> {{ texts().ai.opensInNewTab }}</span>
            </a>
            <span class="truncate text-ui-xs text-muted-foreground">{{ host(source.url) }}</span>
            @if (source.description) {
              <blockquote class="mt-ui-1 border-s-2 border-border ps-ui-2 text-ui-xs text-muted-foreground">
                {{ source.description }}
              </blockquote>
            }
          </div>
        </ng-template>
      </cyr-hover-card>
    }
  `,
  host: { class: 'cyr-chrome inline font-theme' },
})
export class CyrInlineCitationComponent {
  /** Sources of the sentence; repeated URLs are shown once. */
  readonly sources = input<readonly CyrSource[]>([]);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly unique = computed(() => cyrUniqueSources(this.sources()));
  protected readonly index = linkedSignal({ source: this.unique, computation: () => 0 });
  protected readonly current = computed(() => this.unique()[Math.min(this.index(), this.unique().length - 1)]);
  protected readonly more = computed(() => cyrFormat(this.texts().ai.moreSources, this.unique().length - 1));
  protected readonly position = computed(() => cyrFormat(this.texts().ai.sourceOf, this.index() + 1, this.unique().length));
  protected readonly badgeLabel = computed(() => {
    const sites = this.unique().map((source) => cyrSourceHost(source.url));
    return cyrFormat(this.texts().ai.citation, sites.join(', '));
  });
  /** Name of the badge: its visible text ("site +2"), so voice users can say what they see. */
  protected readonly triggerLabel = computed(() => {
    const sources = this.unique();
    const visible = sources.length > 1 ? `${this.host(sources[0].url)} ${this.more()}` : this.host(sources[0]?.url ?? '');
    return cyrFormat(this.texts().ai.citation, visible);
  });

  protected host(url: string): string {
    return cyrSourceHost(url);
  }
}
