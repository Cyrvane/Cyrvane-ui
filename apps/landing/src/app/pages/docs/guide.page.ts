import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { GUIDE_CONTENT } from '../../docs/guide-content';
import type { DocsPageSection } from '../../docs/sections';
import { CodeBlockComponent } from '../../shared/code-block/code-block.component';

/** Piece of a guide text: plain text, inline code or a link. */
interface InlinePart {
  readonly kind: 'text' | 'code' | 'link';
  readonly value: string;
  readonly href?: string;
}

/** Splits `code` and [label](/route) out of a translated text. */
function inlineParts(value: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const match of value.matchAll(pattern)) {
    if (match.index > last) {
      parts.push({ kind: 'text', value: value.slice(last, match.index) });
    }
    if (match[1] !== undefined) {
      parts.push({ kind: 'code', value: match[1] });
    } else {
      parts.push({ kind: 'link', value: match[2], href: match[3] });
    }
    last = match.index + match[0].length;
  }
  if (last < value.length) {
    parts.push({ kind: 'text', value: value.slice(last) });
  }
  return parts;
}

/** A guide built from GUIDE_CONTENT; guides without content show a placeholder. */
@Component({
  selector: 'app-guide-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, RouterLink, NgTemplateOutlet, CodeBlockComponent],
  template: `
    <ng-template #inline let-key>
      @for (part of parts(key | transloco); track $index) {
        @switch (part.kind) {
          @case ('code') {
            <code>{{ part.value }}</code>
          }
          @case ('link') {
            @if (part.href?.startsWith('/') && !part.href?.endsWith('.txt')) {
              <a [routerLink]="part.href">{{ part.value }}</a>
            } @else {
              <a [href]="part.href">{{ part.value }}</a>
            }
          }
          @default {
            <!-- In an element, so the template's line breaks do not add spaces around the text. -->
            <ng-container>{{ part.value }}</ng-container>
          }
        }
      }
    </ng-template>

    <article class="doc">
      <header class="doc__header">
        <p class="eyebrow">{{ 'nav.' + section() + 's' | transloco }}</p>
        <h1 [id]="slug()">{{ titleKey() | transloco }}</h1>
        <p class="lede">
          @if (sections()) {
            <ng-container *ngTemplateOutlet="inline; context: { $implicit: base() + 'lede' }" />
          } @else {
            {{ (section() === 'guide' ? 'docs.guideSoon' : 'docs.sectionSoon') | transloco }}
          }
        </p>
      </header>

      @for (section of sections() ?? []; track section.id) {
        @let prefix = base() + section.id + '.';
        <section class="doc__section" [id]="section.id" [attr.aria-labelledby]="section.id + '-title'">
          <h2 [id]="section.id + '-title'">{{ prefix + 'title' | transloco }}</h2>
          @for (block of section.blocks; track $index) {
            @switch (block.kind) {
              @case ('text') {
                <p><ng-container *ngTemplateOutlet="inline; context: { $implicit: prefix + block.key }" /></p>
              }
              @case ('heading') {
                <h3 [id]="block.id">{{ prefix + block.key | transloco }}</h3>
              }
              @case ('note') {
                <p class="note"><ng-container *ngTemplateOutlet="inline; context: { $implicit: prefix + block.key }" /></p>
              }
              @case ('list') {
                <ul class="items">
                  @for (key of block.keys; track key) {
                    <li><ng-container *ngTemplateOutlet="inline; context: { $implicit: prefix + key }" /></li>
                  }
                </ul>
              }
              @case ('code') {
                <app-code-block [code]="block.code" [language]="block.language" />
              }
              @case ('table') {
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{{ prefix + block.head[0] | transloco }}</th>
                        <th scope="col">{{ prefix + block.head[1] | transloco }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of block.rows; track row[0]) {
                        <tr>
                          <th scope="row"><code>{{ row[0] }}</code></th>
                          <td><ng-container *ngTemplateOutlet="inline; context: { $implicit: prefix + row[1] }" /></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            }
          }
        </section>
      }
    </article>
  `,
  styleUrl: './installation.page.css',
  styles: `
    code {
      border-radius: 0.3rem;
      background: color-mix(in oklab, var(--site-ink) 7%, transparent);
      padding: 0.1rem 0.3rem;
      font-size: 0.88em;
    }

    a {
      color: var(--site-accent);
      text-decoration: underline;
      text-underline-offset: 0.15em;
    }

    .doc__section h3 {
      margin: 1.6rem 0 0.5rem;
      font-family: var(--font-title);
      font-weight: 600;
      font-size: 1.05rem;
      color: var(--site-ink);
    }

    .note {
      border-left: 3px solid var(--site-accent);
      padding: 0.15rem 0 0.15rem 0.85rem;
    }

    .items {
      margin: 0 0 1rem;
      padding-left: 1.2rem;
      line-height: 1.65;
      color: var(--site-ink-soft);
    }

    .items li + li {
      margin-top: 0.35rem;
    }

    app-code-block {
      display: block;
      margin-bottom: 1rem;
    }

    app-code-block + app-code-block {
      margin-top: -0.25rem;
    }

    .table-wrap {
      margin: 0 0 1rem;
      overflow-x: auto;
      border: 1px solid var(--site-line);
      border-radius: 0.75rem;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
      color: var(--site-ink-soft);
    }

    th,
    td {
      padding: 0.65rem 0.9rem;
      text-align: left;
      vertical-align: top;
      line-height: 1.55;
    }

    thead th {
      font-weight: 600;
      color: var(--site-ink);
      background: color-mix(in oklab, var(--site-ink) 4%, transparent);
    }

    tbody tr + tr > * {
      border-top: 1px solid var(--site-line);
    }

    tbody th {
      font-weight: 400;
      white-space: nowrap;
    }
  `,
})
export class GuidePage {
  /** Route parameter; the installation route passes it as data. */
  readonly slug = input.required<string>();
  /** Route data: guides, templates and blocks share this page. */
  readonly section = input<DocsPageSection, DocsPageSection | undefined>('guide', { transform: (value: DocsPageSection | undefined) => value ?? 'guide' });
  protected readonly titleKey = computed(() => `nav.${this.section()}.${this.slug()}`);
  protected readonly base = computed(() => `guides.${this.slug()}.`);
  protected readonly sections = computed(() => (this.section() === 'guide' ? GUIDE_CONTENT[this.slug()] : undefined));
  protected readonly parts = inlineParts;
}
