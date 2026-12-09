import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SHOW_BLOCKS_AND_TEMPLATES } from '../../docs/sections';
import { CodeBlockComponent } from '../../shared/code-block/code-block.component';

/** Guide of the MCP server: what it offers and how to connect an assistant to it. */
@Component({
  selector: 'app-mcp-server-page',
  imports: [TranslocoPipe, CodeBlockComponent],
  template: `
    <article class="doc">
      <header class="doc__header">
        <p class="eyebrow">{{ 'nav.guides' | transloco }}</p>
        <h1 id="mcp-server">{{ 'mcpServer.title' | transloco }}</h1>
        <p class="lede">{{ 'mcpServer.lede' | transloco }}</p>
      </header>

      <section id="tools" class="doc__section" aria-labelledby="mcp-tools-title">
        <h2 id="mcp-tools-title">{{ 'mcpServer.tools.title' | transloco }}</h2>
        <p>{{ (showBlocks ? 'mcpServer.tools.bodyWithBlocks' : 'mcpServer.tools.body') | transloco }}</p>
        <dl class="tools">
          @for (tool of tools; track tool) {
            <div class="tools__row">
              <dt><code>{{ tool }}</code></dt>
              <dd>{{ 'mcpServer.tools.' + tool | transloco }}</dd>
            </div>
          }
        </dl>
      </section>

      <section id="requirements" class="doc__section" aria-labelledby="mcp-requirements-title">
        <h2 id="mcp-requirements-title">{{ 'mcpServer.requirements.title' | transloco }}</h2>
        <p>{{ 'mcpServer.requirements.body' | transloco }}</p>
      </section>

      <section id="setup" class="doc__section" aria-labelledby="mcp-setup-title">
        <h2 id="mcp-setup-title">{{ 'mcpServer.setup.title' | transloco }}</h2>
        <p>{{ 'mcpServer.setup.body' | transloco }}</p>
        <app-code-block [code]="config" language="json" />
        <p>{{ 'mcpServer.setup.servers' | transloco }}</p>
        <p>{{ 'mcpServer.setup.local' | transloco }}</p>
        <app-code-block [code]="localConfig" language="json" />
        <p>{{ 'mcpServer.setup.terminal' | transloco }}</p>
        <app-code-block [code]="command" language="bash" />
      </section>

      <section id="usage" class="doc__section" aria-labelledby="mcp-usage-title">
        <h2 id="mcp-usage-title">{{ 'mcpServer.usage.title' | transloco }}</h2>
        <p>{{ 'mcpServer.usage.body' | transloco }}</p>
        <ul class="prompts">
          @for (prompt of prompts; track prompt) {
            <li>{{ 'mcpServer.usage.' + prompt | transloco }}</li>
          }
        </ul>
        <p>{{ 'mcpServer.usage.language' | transloco }}</p>
      </section>
    </article>
  `,
  styleUrl: './installation.page.css',
  styles: `
    .tools {
      margin: 0;
      border: 1px solid var(--site-line, currentColor);
      border-radius: 0.75rem;
    }

    .tools__row {
      display: grid;
      grid-template-columns: minmax(9rem, max-content) 1fr;
      gap: 0.35rem 1.25rem;
      padding: 0.85rem 1rem;
    }

    .tools__row + .tools__row {
      border-top: 1px solid var(--site-line, currentColor);
    }

    .tools dt code {
      font-size: 0.9rem;
      color: var(--site-ink);
    }

    .tools dd {
      margin: 0;
      line-height: 1.6;
      color: var(--site-ink-soft);
    }

    .prompts {
      margin: 0 0 1rem;
      padding-left: 1.25rem;
      line-height: 1.8;
      color: var(--site-ink-soft);
    }

    @media (max-width: 40rem) {
      .tools__row {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class McpServerPage {
  /** The block tools exist once the blocks are public. */
  protected readonly showBlocks = SHOW_BLOCKS_AND_TEMPLATES;
  protected readonly tools = [
    'list_components',
    'get_component',
    'get_example',
    'get_install',
    ...(SHOW_BLOCKS_AND_TEMPLATES ? (['list_blocks', 'get_block'] as const) : []),
  ] as const;
  protected readonly prompts = ['first', 'second', 'third'] as const;

  protected readonly config = `{
  "mcpServers": {
    "cyrvane-ui": {
      "command": "npx",
      "args": ["-y", "@cyrvane/ui", "mcp"]
    }
  }
}`;
  protected readonly localConfig = `{
  "mcpServers": {
    "cyrvane-ui": {
      "command": "npx",
      "args": ["cyrvane-ui", "mcp"]
    }
  }
}`;
  protected readonly command = `npx -y @cyrvane/ui mcp`;
}
