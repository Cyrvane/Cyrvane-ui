import { Component, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrTabComponent, CyrTabsComponent } from '@cyrvane/ui';
import { AutomationStudioBlock } from '@cyrvane/blocks/automation-studio/automation-studio.block';
import { DataModelerBlock } from '@cyrvane/blocks/data-modeler/data-modeler.block';
import { FlowchartBuilderBlock } from '@cyrvane/blocks/flowchart-builder/flowchart-builder.block';
import { SystemArchitectureBlock } from '@cyrvane/blocks/system-architecture/system-architecture.block';
import { BLOCK_SOURCES } from '../../docs/blocks/block-index';
import { type CodeTab, CodeBlockComponent } from '../../shared/code-block/code-block.component';

interface DiagramBlock {
  readonly id: string;
  readonly name: string;
  readonly file: string;
}

const BLOCKS: readonly DiagramBlock[] = [
  { id: 'automation-studio', name: 'Automation Studio', file: 'automation-studio.block.ts' },
  { id: 'data-modeler', name: 'Data Modeler', file: 'data-modeler.block.ts' },
  { id: 'flowchart-builder', name: 'Flowchart Builder', file: 'flowchart-builder.block.ts' },
  { id: 'system-architecture', name: 'System Architecture', file: 'system-architecture.block.ts' },
];

/** Applications built on cyr-diagram, each with its preview and its code. */
@Component({
  selector: 'app-diagram-blocks-page',
  imports: [TranslocoPipe, CyrTabsComponent, CyrTabComponent, CodeBlockComponent, AutomationStudioBlock, DataModelerBlock, FlowchartBuilderBlock, SystemArchitectureBlock],
  template: `
    <article class="doc">
      <header class="doc__header">
        <p class="eyebrow">{{ 'nav.blocks' | transloco }}</p>
        <h1 id="diagram">{{ 'nav.block.diagram' | transloco }}</h1>
        <p class="lede">{{ 'blocks.categories.diagram.description' | transloco }}</p>
      </header>

      <cyr-tabs variant="pills" [ariaLabel]="'blocks.categories.diagram.name' | transloco">
        @for (block of blocks; track block.id) {
          <cyr-tab [header]="block.name">
            <section class="doc__section" [attr.aria-label]="block.name">
              <p class="block-text">{{ 'blocks.items.' + block.id + '.description' | transloco }}</p>
              <div class="preview">
                @switch (block.id) {
                  @case ('automation-studio') {
                    @defer (on viewport; prefetch on idle) {
                      <app-automation-studio-block />
                    } @placeholder {
                      <div class="h-[44rem]" aria-hidden="true"></div>
                    }
                  }
                  @case ('data-modeler') {
                    @defer (on viewport; prefetch on idle) {
                      <app-data-modeler-block />
                    } @placeholder {
                      <div class="h-[44rem]" aria-hidden="true"></div>
                    }
                  }
                  @case ('flowchart-builder') {
                    @defer (on viewport; prefetch on idle) {
                      <app-flowchart-builder-block />
                    } @placeholder {
                      <div class="h-[44rem]" aria-hidden="true"></div>
                    }
                  }
                  @case ('system-architecture') {
                    @defer (on viewport; prefetch on idle) {
                      <app-system-architecture-block />
                    } @placeholder {
                      <div class="h-[44rem]" aria-hidden="true"></div>
                    }
                  }
                }
              </div>
              <app-code-block [tabs]="tabs(block)" />
            </section>
          </cyr-tab>
        }
      </cyr-tabs>
    </article>
  `,
  styleUrl: './installation.page.css',
  styles: `
    .doc {
      max-width: none;
    }

    .doc__header {
      max-width: 48rem;
    }

    cyr-tabs {
      display: block;
    }

    .doc__section {
      padding-top: 1rem;
    }

    .block-text {
      max-width: 48rem;
      margin: 0 0 1rem;
      line-height: 1.6;
      color: var(--site-ink-soft);
    }

    .preview {
      margin-bottom: 1rem;
      border: 1px solid var(--site-line);
      border-radius: 1rem;
      padding: 0.25rem;
      background: var(--site-frame);
    }
  `,
})
export class DiagramBlocksPage {
  protected readonly blocks = BLOCKS;

  /** The text of each file, loaded once. */
  private readonly sources = signal<Readonly<Record<string, Readonly<Record<string, string>>>>>({});

  constructor() {
    for (const block of BLOCKS) {
      void BLOCK_SOURCES[block.id]?.().then((files) => this.sources.update((all) => ({ ...all, [block.id]: files })));
    }
  }

  /** The block is one file: its component, data and template. */
  protected tabs(block: DiagramBlock): readonly CodeTab[] {
    return [{ label: block.file, language: 'ts', code: this.sources()[block.id]?.[block.file] ?? '' }];
  }
}
