import { Component, computed, inject, input, model } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import { type CyrSource, cyrSourceHost, cyrUniqueSources } from './sources.models';

/** "Used 3 sources" line that opens the list of links an answer is based on. */
@Component({
  selector: 'cyr-sources',
  imports: [CyrBuiltinIconComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item icon="globe" statusLabel="" [label]="label()" [(open)]="open">
      <ng-template cyrTraceContent>
        <ul class="flex flex-col gap-ui-1">
          @for (source of unique(); track source.url) {
            <li>
              <a
                [href]="source.url"
                target="_blank"
                rel="noopener noreferrer"
                class="group inline-flex max-w-full items-center gap-ui-2 rounded-sm py-0.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <cyr-builtin-icon icon="globe" sizeClass="size-3.5" />
                <span class="min-w-0 truncate">{{ source.title || host(source.url) }}</span>
                <cyr-builtin-icon icon="arrow-up-right" sizeClass="size-3.5" class="opacity-60 group-hover:opacity-100 rtl:-scale-x-100" />
                <span class="sr-only">{{ texts().ai.opensInNewTab }}</span>
              </a>
            </li>
          }
        </ul>
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrSourcesComponent {
  /** Links; repeated URLs are shown once. */
  readonly sources = input<readonly CyrSource[]>([]);
  /** Shows the list. Supports two-way binding. */
  readonly open = model(false);

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly unique = computed(() => cyrUniqueSources(this.sources()));
  protected readonly label = computed(() => {
    const count = this.unique().length;
    return count === 1 ? this.texts().ai.usedSource : cyrFormat(this.texts().ai.usedSources, count);
  });

  protected host(url: string): string {
    return cyrSourceHost(url);
  }
}
