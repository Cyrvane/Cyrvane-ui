import { isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, PLATFORM_ID, booleanAttribute, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideExternalLink } from '@lucide/angular';
import { CyrSelectButtonComponent } from '@cyrvane/ui';
import { BLOCKS, BLOCK_SOURCES } from '../../docs/blocks/block-index';
import { BLOCK_HEIGHT_MESSAGE } from '../../docs/blocks/block-frame';
import { COMPONENT_SLUGS } from '../../docs/docs-nav';
import { type CodeTab, CodeBlockComponent } from '../../shared/code-block/code-block.component';

type Mode = 'preview' | 'code';
type Width = 'desktop' | 'tablet' | 'mobile';

const WIDTHS: Readonly<Record<Width, string>> = { desktop: '100%', tablet: '768px', mobile: '375px' };
/** Height of the frame until the block inside reports its own. */
const INITIAL_HEIGHT = 640;
/** Tallest each preview gets, like the screen of that device; a longer block scrolls inside the frame. */
const MAX_HEIGHTS: Readonly<Record<Width, number>> = { desktop: 900, tablet: 1024, mobile: 812 };

/**
 * One block on its page: its preview in an iframe at real size, the code of its files and the CLI
 * command. A page shows one of these, or one per variant.
 */
@Component({
  selector: 'app-block-variant',
  imports: [RouterLink, TranslocoPipe, LucideExternalLink, CyrSelectButtonComponent, CodeBlockComponent],
  template: `
    @let name = 'blocks.items.' + slug() + '.name' | transloco;
    <div class="toolbar">
      <cyr-select-button
        size="sm"
        [(value)]="mode"
        [allowEmpty]="false"
        [options]="[
          { label: 'blocks.ui.preview' | transloco, value: 'preview' },
          { label: 'blocks.ui.code' | transloco, value: 'code' },
        ]"
        [ariaLabel]="'blocks.ui.mode' | transloco: { name }"
      />
      @if (mode() === 'preview') {
        <cyr-select-button
          class="toolbar__widths"
          size="sm"
          [(value)]="width"
          [allowEmpty]="false"
          [options]="[
            { label: 'blocks.ui.desktop' | transloco, value: 'desktop' },
            { label: 'blocks.ui.tablet' | transloco, value: 'tablet' },
            { label: 'blocks.ui.mobile' | transloco, value: 'mobile' },
          ]"
          [ariaLabel]="'blocks.ui.width' | transloco: { name }"
        />
      }
      <a class="toolbar__open" [href]="viewPath()" target="_blank" rel="noopener" [attr.aria-label]="'blocks.ui.open' | transloco: { name }">
        <svg lucideExternalLink size="16" aria-hidden="true"></svg>
        {{ 'blocks.ui.newTab' | transloco }}
      </a>
    </div>

    <!-- The frame stays loaded while the code shows, so the block keeps its state. -->
    <div class="stage" [hidden]="mode() !== 'preview'">
      <iframe
        #frame
        class="frame"
        [src]="frameUrl()"
        [title]="'blocks.ui.frame' | transloco: { name }"
        [style.width]="frameWidth()"
        [style.height.px]="frameHeight()"
        (window:message)="onMessage($event)"
      ></iframe>
    </div>

    @if (mode() === 'code') {
      <section class="files" [attr.aria-label]="'blocks.ui.files' | transloco: { name }">
        @if (tabs(); as files) {
          <app-code-block [tabs]="files" />
        } @else {
          <p class="loading" role="status">{{ 'blocks.ui.loading' | transloco }}</p>
        }
      </section>
    }

    <section class="install" [attr.aria-labelledby]="installId()">
      @if (nested()) {
        <h3 [id]="installId()">{{ 'blocks.ui.install' | transloco }}</h3>
      } @else {
        <h2 [id]="installId()">{{ 'blocks.ui.install' | transloco }}</h2>
      }
      <p>{{ 'blocks.ui.cliBody' | transloco }}</p>
      <app-code-block [code]="command()" language="bash" />
      <dl class="uses">
        <div>
          <dt>{{ 'blocks.ui.uses' | transloco }}</dt>
          <dd>
            <ul>
              @for (dependency of dependencies(); track dependency.name) {
                <li>
                  @if (dependency.documented) {
                    <a [routerLink]="['/components', dependency.name]">{{ 'components.' + dependency.name + '.name' | transloco }}</a>
                  } @else {
                    <code>{{ dependency.name }}</code>
                  }
                </li>
              }
            </ul>
          </dd>
        </div>
        @if (entry().packages.length > 0) {
          <div>
            <dt>{{ 'blocks.ui.packages' | transloco }}</dt>
            <dd>
              <ul>
                @for (item of entry().packages; track item) {
                  <li><code>{{ item }}</code></li>
                }
              </ul>
            </dd>
          </div>
        }
      </dl>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .toolbar__open {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      margin-inline-start: auto;
      padding: 0.35rem 0.6rem;
      border: 1px solid var(--site-line);
      border-radius: 0.375rem;
      font-size: 0.85rem;
      color: var(--site-ink-soft);
      text-decoration: none;
    }

    .toolbar__open:hover {
      color: var(--site-ink);
      border-color: color-mix(in oklab, var(--site-ink) 45%, transparent);
    }

    .toolbar__open:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }

    /* Narrow screens cannot show the wider widths. */
    @media (max-width: 767px) {
      .toolbar__widths {
        display: none;
      }
    }

    /* The card owns the border and the corners and clips the block, which brings neither. */
    .stage {
      display: flex;
      justify-content: center;
      overflow: hidden;
      border: 1px solid var(--site-line);
      border-radius: 1rem;
      background: var(--site-frame);
    }

    .stage[hidden] {
      display: none;
    }

    .frame {
      display: block;
      max-width: 100%;
      border: 0;
      background: transparent;
      transition: width 0.25s ease;
    }

    .loading {
      margin: 0;
      padding: 1rem;
      color: var(--site-muted);
    }

    /* As the sections of the docs pages. */
    .install {
      max-width: 48rem;
      margin-top: 2.4rem;
    }

    .install h2,
    .install h3 {
      /* Room above it when the table of contents scrolls to it, under the sticky header. */
      scroll-margin-top: 5rem;
      margin: 0 0 0.7rem;
      font-family: var(--font-title);
      font-weight: 600;
      letter-spacing: -0.03em;
      color: var(--site-ink);
    }

    .install h2 {
      font-size: 1.35rem;
    }

    .install h3 {
      font-size: 1.1rem;
    }

    .install p {
      margin: 0 0 1rem;
      line-height: 1.65;
      color: var(--site-ink-soft);
    }

    .uses {
      display: grid;
      gap: 0.75rem;
      margin: 1.25rem 0 0;
    }

    .uses dt {
      margin-bottom: 0.35rem;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    .uses dd {
      margin: 0;
    }

    .uses ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .uses a {
      color: var(--site-ink);
    }

    .uses code {
      font-family: var(--font-mono);
      font-size: 0.85rem;
      color: var(--site-ink-soft);
    }
  `,
})
export class BlockVariantComponent {
  /** The block to show. */
  readonly slug = input.required<string>();
  /** Id of the installation heading, unique on the page. */
  readonly installId = input('install');
  /** Inside the section of a variant, so its installation heading is one level lower. */
  readonly nested = input(false, { transform: booleanAttribute });

  private readonly sanitizer = inject(DomSanitizer);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly mode = signal<Mode>('preview');
  protected readonly width = signal<Width>('desktop');
  protected readonly height = signal(INITIAL_HEIGHT);
  private readonly sources = signal<Readonly<Record<string, string>> | null>(null);
  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');

  protected readonly entry = computed(() => BLOCKS[this.slug()]);
  protected readonly viewPath = computed(() => `/blocks/view/${this.slug()}`);
  /**
   * Only in the browser: an address in the server page would load the frame once, and hydration, which sets the
   * same address again, would load it a second time and cancel the modules of the first load half way.
   */
  protected readonly frameUrl = computed(() => (this.browser ? this.sanitizer.bypassSecurityTrustResourceUrl(this.viewPath()) : null));
  protected readonly frameWidth = computed(() => WIDTHS[this.width()] ?? WIDTHS.desktop);
  protected readonly frameHeight = computed(() =>
    Math.min(this.height(), MAX_HEIGHTS[this.width()] ?? MAX_HEIGHTS.desktop),
  );
  protected readonly command = computed(() => `npx @cyrvane/ui add ${this.slug()}`);
  protected readonly dependencies = computed(() =>
    this.entry().dependencies.map((name) => ({ name, documented: COMPONENT_SLUGS.includes(name) })),
  );

  /** One tab per file, once their text has loaded. */
  protected readonly tabs = computed<readonly CodeTab[] | null>(() => {
    const files = this.sources();
    if (files === null) {
      return null;
    }
    return this.entry().files.map((file) => ({
      label: file,
      language: file.endsWith('.css') ? 'css' : 'ts',
      code: files[file] ?? '',
    }));
  });

  constructor() {
    // The code loads with the block, and again when the page moves to another block.
    effect(() => {
      const slug = this.slug();
      this.sources.set(null);
      this.height.set(INITIAL_HEIGHT);
      if (this.browser) {
        void BLOCK_SOURCES[slug]?.().then((files) => {
          if (this.slug() === slug) {
            this.sources.set(files);
          }
        });
      }
    });
  }

  /** The view page reports the height of its block, so the page scrolls instead of the frame. */
  protected onMessage(event: MessageEvent): void {
    const frame = this.frame()?.nativeElement;
    if (frame == null || event.source !== frame.contentWindow || event.origin !== location.origin) {
      return;
    }
    const data: unknown = event.data;
    if (typeof data === 'object' && data !== null && (data as { type?: unknown }).type === BLOCK_HEIGHT_MESSAGE) {
      const height = Number((data as { height?: unknown }).height);
      if (Number.isFinite(height) && height > 0) {
        this.height.set(Math.ceil(height));
      }
    }
  }
}
