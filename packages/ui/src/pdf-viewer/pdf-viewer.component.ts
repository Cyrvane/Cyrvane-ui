import {
  Component,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';
import {
  CYR_PDF_ENGINE,
  type CyrPdfDocument,
  type CyrPdfEngine,
  type CyrPdfPageSize,
  type CyrPdfRotation,
  type CyrPdfSource,
} from './pdf-engine';
import { CyrPdfJsEngine } from './pdfjs-engine';

/** Scheme of an address, read as the browser does: spaces and control characters do not hide it. */
function schemeOf(url: string): string | undefined {
  return /^([a-z][a-z0-9+.-]*):/i.exec(url.replace(/[\u0000-\u0020\u007f]/g, ''))?.[1]?.toLowerCase();
}

/** Whether the viewer makes its own address for a source: for files, and for blob addresses. */
function needsOwnUrl(src: CyrPdfSource): boolean {
  return typeof src !== 'string' || schemeOf(src) === 'blob';
}

const actionClass =
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';

/** Zoom of the viewer: fit the width, fit the whole page, or a factor (1 is 100%). */
export type CyrPdfZoom = 'fit-width' | 'fit-page' | number;

export interface CyrPdfLoadEvent {
  pageCount: number;
}

const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const PADDING = 32;
const THUMB_WIDTH = 112;
const DEFAULT_SIZE: CyrPdfPageSize = { width: 612, height: 792 };
/** Pages a document can have: a file of a few bytes can say it has millions. */
const MAX_PAGES = 20_000;
/** Pages measured before letting the app go on. */
const PAGE_BATCH = 250;

/** Leaves room for the events of the app. A timer would take a second for each step in a tab in the background. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

let nextId = 0;

let defaultEngine: CyrPdfEngine | null = null;

/**
 * Shows a PDF, drawing the pages itself with thumbnails, zoom and rotation. The engine is the
 * built-in one, unless another is given or provided with CYR_PDF_ENGINE. With native, the viewer of
 * the browser is used instead.
 */
@Component({
  selector: 'cyr-pdf-viewer',
  imports: [CyrBuiltinIconComponent],
  host: { class: 'block cyr-chrome' },
  template: `
    @if (activeEngine()) {
      <section
        [class]="frameClass()"
        [style.height]="height()"
        [attr.aria-label]="resolvedTitle()"
        [attr.aria-busy]="status() === 'loading' || null"
      >
        @if (toolbar()) {
          <div
            role="toolbar"
            [attr.aria-label]="texts().pdfViewer.toolbar"
            class="flex shrink-0 items-center gap-1 border-b border-border bg-background px-2 py-1.5"
            (keydown)="onToolbarKeydown($event)"
          >
            @if (thumbnailsAvailable()) {
              <button
                type="button"
                [class]="actionClass"
                [class.bg-accent]="thumbnails()"
                [attr.aria-label]="texts().pdfViewer.thumbnails"
                [attr.aria-pressed]="thumbnails()"
                [attr.aria-controls]="thumbnails() && thumbnailsAvailable() ? id + '-thumbs' : null"
                (click)="thumbnails.set(!thumbnails())"
              >
                <cyr-builtin-icon icon="panel-left" sizeClass="size-4" aria-hidden="true" />
              </button>
            }
            <div class="flex items-center gap-1.5 px-1 text-sm">
              <label [for]="id + '-page'" class="sr-only">{{ texts().pdfViewer.pageNumber }}</label>
              <input
                [id]="id + '-page'"
                type="text"
                inputmode="numeric"
                class="h-7 w-10 rounded-md border border-input bg-transparent text-center text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
                [value]="current()"
                [disabled]="pageCount() === 0"
                (change)="goToInput($event)"
                (keydown.enter)="goToInput($event)"
              />
              <span class="whitespace-nowrap text-muted-foreground tabular-nums">{{ ofText() }}</span>
            </div>
            <span class="flex-1"></span>
            <button type="button" [class]="actionClass" [attr.aria-label]="texts().pdfViewer.rotateLeft" [disabled]="pageCount() === 0" (click)="rotate(-90)">
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" /></svg>
            </button>
            <button type="button" [class]="actionClass" [attr.aria-label]="texts().pdfViewer.rotateRight" [disabled]="pageCount() === 0" (click)="rotate(90)">
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /></svg>
            </button>
            <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
            <button type="button" [class]="actionClass" [attr.aria-label]="texts().pdfViewer.zoomOut" [disabled]="pageCount() === 0 || scale() <= zoomSteps[0]" (click)="zoomBy(-1)">
              <cyr-builtin-icon icon="minus" sizeClass="size-4" aria-hidden="true" />
            </button>
            <select
              class="h-8 cursor-pointer rounded-md border border-input bg-background px-2 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
              [attr.aria-label]="texts().pdfViewer.zoom"
              [disabled]="pageCount() === 0"
              (change)="onZoomSelect($event)"
            >
              <option value="fit-width" [selected]="zoom() === 'fit-width'">{{ texts().pdfViewer.fitWidth }}</option>
              <option value="fit-page" [selected]="zoom() === 'fit-page'">{{ texts().pdfViewer.fitPage }}</option>
              @if (typeof zoom() === 'number' && !zoomSteps.includes($any(zoom()))) {
                <option [value]="zoom()" selected>{{ percent(scale()) }}</option>
              }
              @for (step of zoomSteps; track step) {
                <option [value]="step" [selected]="zoom() === step">{{ percent(step) }}</option>
              }
            </select>
            <button type="button" [class]="actionClass" [attr.aria-label]="texts().pdfViewer.zoomIn" [disabled]="pageCount() === 0 || scale() >= zoomSteps[zoomSteps.length - 1]" (click)="zoomBy(1)">
              <cyr-builtin-icon icon="plus" sizeClass="size-4" aria-hidden="true" />
            </button>
            @if (fileUrl(); as url) {
              <span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>
              <a [class]="actionClass" [href]="url" target="_blank" rel="noopener" [attr.aria-label]="texts().common.openInNewTab" [attr.title]="texts().common.openInNewTab">
                <cyr-builtin-icon icon="external-link" sizeClass="size-4" aria-hidden="true" />
              </a>
              @if (downloadable()) {
                <a [class]="actionClass" [href]="url" [attr.download]="fileName() ?? ''" [attr.aria-label]="texts().common.download" [attr.title]="texts().common.download">
                  <cyr-builtin-icon icon="download" sizeClass="size-4" aria-hidden="true" />
                </a>
              }
            }
          </div>
        }

        <div class="relative flex min-h-0 flex-1">
          @if (thumbnails() && thumbnailsAvailable()) {
            <nav
              #thumbs
              [id]="id + '-thumbs'"
              [attr.aria-label]="texts().pdfViewer.thumbnails"
              class="flex w-40 shrink-0 flex-col gap-3 overflow-y-auto border-e border-border bg-muted/40 p-3"
            >
              @for (size of sizes(); track $index; let i = $index) {
                <button
                  type="button"
                  [attr.data-thumb]="i + 1"
                  [attr.aria-label]="pageLabel(i + 1)"
                  [attr.aria-current]="current() === i + 1 ? 'page' : null"
                  class="group flex cursor-pointer flex-col items-center gap-1.5 rounded-lg p-2 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-accent"
                  (click)="goTo(i + 1)"
                >
                  <span
                    class="block overflow-hidden rounded-sm bg-white shadow-sm ring-1 ring-black/10"
                    [style.width.px]="thumbBox(size).width"
                    [style.height.px]="thumbBox(size).height"
                  >
                    <canvas class="block size-full" aria-hidden="true"></canvas>
                  </span>
                  <span class="text-xs tabular-nums text-muted-foreground group-aria-[current=page]:font-semibold group-aria-[current=page]:text-foreground">{{ i + 1 }}</span>
                </button>
              }
            </nav>
          }
          <div
            #scroller
            tabindex="0"
            role="document"
            [attr.aria-label]="resolvedTitle()"
            class="min-w-0 flex-1 overflow-auto bg-muted/60 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            (scroll)="onScroll()"
            (keydown)="onKeydown($event)"
            (wheel)="onWheel($event)"
          >
            <div class="mx-auto flex w-max min-w-full flex-col items-center gap-4 p-4">
              @for (size of sizes(); track $index; let i = $index) {
                <div
                  [attr.data-page]="i + 1"
                  role="img"
                  [attr.aria-label]="pageLabel(i + 1)"
                  class="relative shrink-0 bg-white shadow-md ring-1 ring-black/5"
                  [style.width.px]="pageBox(size).width"
                  [style.height.px]="pageBox(size).height"
                >
                  <canvas class="absolute inset-0 size-full" aria-hidden="true"></canvas>
                </div>
              }
            </div>
          </div>
          @if (status() !== 'ready') {
            <div class="absolute inset-0 flex items-center justify-center gap-2 bg-background/70 text-sm text-muted-foreground" [attr.role]="status() === 'error' ? 'alert' : 'status'">
              @if (status() === 'loading') {
                <cyr-builtin-icon icon="spinner" sizeClass="size-4" class="animate-spin" aria-hidden="true" />
                {{ texts().pdfViewer.loading }}
              } @else {
                {{ texts().pdfViewer.loadError }}
              }
            </div>
          }
        </div>
      </section>
    } @else {
      <figure [class]="frameClass()">
        @if (showHeader()) {
          <figcaption class="flex items-center gap-ui-2 border-b border-border bg-muted/40 px-ui-3 py-ui-1.5">
            <cyr-builtin-icon icon="file" sizeClass="size-4" class="shrink-0 text-muted-foreground" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate font-medium">{{ resolvedTitle() }}</span>
            @if (fileUrl(); as url) {
              <a [class]="actionClass" [href]="url" target="_blank" rel="noopener" [attr.aria-label]="texts().common.openInNewTab" [attr.title]="texts().common.openInNewTab">
                <cyr-builtin-icon icon="external-link" sizeClass="size-4" aria-hidden="true" />
              </a>
              @if (downloadable()) {
                <a [class]="actionClass" [href]="url" [attr.download]="fileName() ?? ''" [attr.aria-label]="texts().common.download" [attr.title]="texts().common.download">
                  <cyr-builtin-icon icon="download" sizeClass="size-4" aria-hidden="true" />
                </a>
              }
            }
          </figcaption>
        }
        @if (resourceUrl(); as url) {
          <iframe class="block w-full border-0 bg-muted" [style.height]="height()" [title]="resolvedTitle()" [src]="url"></iframe>
        }
      </figure>
    }
  `,
})
export class CyrPdfViewerComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly sanitizer = inject(DomSanitizer);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly providedEngine = inject(CYR_PDF_ENGINE, { optional: true });
  protected readonly actionClass = actionClass;
  protected readonly zoomSteps = ZOOM_STEPS;
  protected readonly id = `cyr-pdf-viewer-${nextId++}`;

  /** The PDF: an address, or the file itself. With native, it is loaded in a frame. */
  readonly src = input.required<CyrPdfSource>();
  /** Engine that draws the pages. Defaults to CYR_PDF_ENGINE or the built-in one. */
  readonly engine = input<CyrPdfEngine | undefined>(undefined);
  /** Uses the viewer of the browser in a frame instead of an engine. */
  readonly native = input(false, { transform: booleanAttribute });
  /** Accessible name of the document and text of the header. */
  readonly title = input<string | undefined>(undefined);
  /** CSS height of the viewer. */
  readonly height = input('70vh');
  /** Page shown. Supports two-way binding; with native, only the first page. */
  readonly page = model<number | undefined>(undefined);
  /** Zoom with an engine. Supports two-way binding. */
  readonly zoom = model<CyrPdfZoom>('fit-width');
  /** Extra rotation of every page with an engine. Supports two-way binding. */
  readonly rotation = model<CyrPdfRotation>(0);
  /** Shows the thumbnail panel with an engine. Supports two-way binding. */
  readonly thumbnails = model(false);
  /** Shows the toolbar: the own one, or the browser one with native. */
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** Header of the browser viewer, with native. */
  readonly showHeader = input(true, { transform: booleanAttribute });
  readonly downloadable = input(true, { transform: booleanAttribute });
  /** Name of the downloaded file. */
  readonly fileName = input<string | undefined>(undefined);
  /** Lets the thumbnail panel be opened. */
  readonly showThumbnails = input(true, { transform: booleanAttribute });

  /** Emits when the engine has loaded the document. */
  readonly loaded = output<CyrPdfLoadEvent>();
  /** Emits when the engine cannot load the document. */
  readonly loadError = output<unknown>();

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly thumbsNav = viewChild<ElementRef<HTMLElement>>('thumbs');

  protected readonly activeEngine = computed(() =>
    this.native() ? null : (this.engine() ?? this.providedEngine ?? (defaultEngine ??= new CyrPdfJsEngine())),
  );
  protected readonly resolvedTitle = computed(() => this.title() ?? this.texts().common.pdfDocument);
  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly sizes = signal<readonly CyrPdfPageSize[]>([]);
  protected readonly pageCount = computed(() => this.sizes().length);
  protected readonly current = signal(1);
  protected readonly thumbnailsAvailable = computed(() => this.showThumbnails() && this.pageCount() > 1);
  private readonly viewport = signal({ width: 0, height: 0 });
  private document: CyrPdfDocument | null = null;
  private readonly rendered = new Map<number, { key: string; controller: AbortController }>();
  private readonly thumbRendered = new Map<number, { key: string; controller: AbortController }>();
  private readonly visible = new Set<number>();
  private pageObserver: IntersectionObserver | null = null;
  private thumbObserver: IntersectionObserver | null = null;
  private readonly ownUrl = signal<string | null>(null);

  /** Address for open and download: the given one, or one made for a file. */
  protected readonly fileUrl = computed(() => {
    const src = this.src();
    return needsOwnUrl(src) ? this.ownUrl() : (src as string);
  });

  protected readonly ofText = computed(() => cyrFormat(this.texts().pdfViewer.ofPages, this.pageCount() || '–'));

  /** Size of the page used for fitting: the current one, turned. */
  private readonly referenceSize = computed(() => {
    const size = this.sizes()[this.current() - 1] ?? this.sizes()[0] ?? DEFAULT_SIZE;
    return this.turned(size);
  });

  /** Zoom factor in use. */
  readonly scale = computed(() => {
    const zoom = this.zoom();
    if (typeof zoom === 'number') {
      return zoom;
    }
    const { width, height } = this.viewport();
    const page = this.referenceSize();
    if (width === 0) {
      return 1;
    }
    // Fit the widest page, so that no page needs sideways scrolling.
    const widest = this.sizes().reduce((width, size) => Math.max(width, this.turned(size).width), page.width);
    const byWidth = (width - PADDING) / (zoom === 'fit-width' ? widest : page.width);
    return zoom === 'fit-width' ? byWidth : Math.min(byWidth, (height - PADDING) / page.height);
  });

  protected readonly resourceUrl = computed(() => {
    const src = this.fileUrl();
    if (!src) {
      return null;
    }
    const params: string[] = [];
    if (this.page() !== undefined) {
      params.push(`page=${this.page()}`);
    }
    if (!this.toolbar()) {
      params.push('toolbar=0');
    }
    const base = src.split('#')[0];
    // Only web, blob and relative addresses reach the frame: never javascript: or data:.
    const scheme = schemeOf(base);
    if (scheme !== undefined && scheme !== 'https' && scheme !== 'http' && scheme !== 'blob') {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(params.length > 0 ? `${base}#${params.join('&')}` : src);
  });

  protected readonly frameClass = computed(() =>
    cn('flex flex-col overflow-hidden rounded-lg border border-border bg-background font-theme text-ui tracking-ui'),
  );

  constructor() {
    // A file opens in the origin of the app, so its address always says it is a PDF, whatever type
    // the file claims: an HTML file would run its scripts there. An address of a blob made by the
    // app has that risk too, so its content gets a new address.
    effect((onCleanup) => {
      const src = this.src();
      const used = this.activeEngine() === null || this.toolbar();
      if (!this.browser || !used || !needsOwnUrl(src)) {
        return;
      }
      let url: string | null = null;
      let active = true;
      const publish = (content: BlobPart, hash = '') => {
        url = URL.createObjectURL(new Blob([content], { type: 'application/pdf' }));
        this.ownUrl.set(url + hash);
      };
      if (typeof src === 'string') {
        fetch(src)
          .then((response) => response.blob())
          .then((content) => {
            if (active) {
              publish(content, /#.*$/s.exec(src)?.[0]);
            }
          })
          // Without its content there is no safe address: the viewer shows no links and no frame.
          .catch(() => undefined);
      } else {
        publish(src as BlobPart);
      }
      onCleanup(() => {
        active = false;
        this.ownUrl.set(null);
        if (url !== null) {
          URL.revokeObjectURL(url);
        }
      });
    });

    // Load the document when the source or the engine change.
    effect((onCleanup) => {
      const engine = this.activeEngine();
      const src = this.src();
      if (!engine || !this.browser) {
        return;
      }
      const controller = new AbortController();
      onCleanup(() => {
        controller.abort();
        this.release();
      });
      untracked(() => void this.load(engine, src, controller.signal));
    });

    // Follow the size of the scrolling area, for the fit zooms.
    effect((onCleanup) => {
      const scroller = this.scroller()?.nativeElement;
      if (!scroller || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.viewport.set({ width: scroller.clientWidth, height: scroller.clientHeight }));
      observer.observe(scroller);
      onCleanup(() => observer.disconnect());
    });

    // Redraw the visible pages when the zoom or the rotation change, keeping the place in the page.
    let lastSizes: readonly CyrPdfPageSize[] | null = null;
    effect(() => {
      const scale = this.scale();
      const rotation = this.rotation();
      const sizes = this.sizes();
      untracked(() => {
        // Another document opens at its own page, not at the place of the previous one.
        const anchor = sizes === lastSizes ? this.readAnchor() : null;
        lastSizes = sizes;
        afterNextRender(
          () => {
            this.restoreAnchor(anchor);
            this.observePages();
            this.renderVisible(scale, rotation);
          },
          { injector: this.injector },
        );
      });
    });

    // Draw the thumbnails when the panel opens, or the document or the rotation change.
    effect(() => {
      const open = this.thumbnails() && this.thumbnailsAvailable();
      this.sizes();
      this.rotation();
      if (!open) {
        untracked(() => this.thumbObserver?.disconnect());
        return;
      }
      untracked(() => afterNextRender(() => this.observeThumbs(), { injector: this.injector }));
    });

    // Go to a page set from outside.
    effect(() => {
      const page = this.page();
      if (page !== undefined && page !== untracked(this.current) && this.pageCount() > 0) {
        this.reportedPage = undefined;
        untracked(() => this.goTo(page));
      }
    });
  }

  /**
   * Last page the viewer wrote in `page` by itself, while its document was read. It is a place in
   * that document, so the next one does not open there; a page set from outside is kept.
   */
  private reportedPage: number | undefined;

  private reportPage(page: number): void {
    if (page !== this.page()) {
      this.reportedPage = page;
      this.page.set(page);
    }
  }

  /** The signal is aborted when another document is asked for, or the viewer is destroyed. */
  private async load(engine: CyrPdfEngine, src: CyrPdfSource, signal: AbortSignal): Promise<void> {
    this.status.set('loading');
    this.sizes.set([]);
    this.current.set(1);
    try {
      const document = await engine.load(src, signal);
      if (signal.aborted) {
        document.destroy?.();
        return;
      }
      this.document = document;
      const sizes = await this.readSizes(document, signal);
      if (signal.aborted) {
        // `release` already closed this one.
        return;
      }
      const asked = this.page();
      const wanted = asked === undefined || asked === this.reportedPage ? 1 : Math.round(asked);
      const start = Math.min(Math.max(1, wanted), sizes.length);
      this.sizes.set(sizes);
      this.status.set('ready');
      this.current.set(start);
      if (asked !== undefined) {
        this.reportPage(start);
      }
      afterNextRender(
        () => {
          if (start > 1 || (this.scroller()?.nativeElement.scrollTop ?? 0) > 0) {
            this.scrollToPage(start, 'instant');
          }
        },
        { injector: this.injector },
      );
      this.loaded.emit({ pageCount: document.pageCount });
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.release();
      this.status.set('error');
      this.loadError.emit(error);
    }
  }

  /** Size of every page, a few at a time, so that the app keeps answering while a long document opens. */
  private async readSizes(document: CyrPdfDocument, signal: AbortSignal): Promise<CyrPdfPageSize[]> {
    if (document.pageCount > MAX_PAGES) {
      throw new RangeError(`A document of ${document.pageCount} pages cannot be shown: the limit is ${MAX_PAGES}.`);
    }
    const sizes: CyrPdfPageSize[] = [];
    while (sizes.length < document.pageCount && !signal.aborted) {
      if (sizes.length > 0) {
        await nextTask();
      }
      const first = sizes.length + 1;
      const count = Math.min(PAGE_BATCH, document.pageCount - sizes.length);
      sizes.push(...(await Promise.all(Array.from({ length: count }, (_, i) => document.pageSize(first + i)))));
    }
    return sizes;
  }

  private release(): void {
    for (const entry of [...this.rendered.values(), ...this.thumbRendered.values()]) {
      entry.controller.abort();
    }
    this.rendered.clear();
    this.thumbRendered.clear();
    this.visible.clear();
    this.pageObserver?.disconnect();
    this.thumbObserver?.disconnect();
    this.document?.destroy?.();
    this.document = null;
  }

  private turned(size: CyrPdfPageSize): CyrPdfPageSize {
    return this.rotation() % 180 === 0 ? size : { width: size.height, height: size.width };
  }

  protected pageBox(size: CyrPdfPageSize): CyrPdfPageSize {
    const turned = this.turned(size);
    const scale = this.scale();
    return { width: Math.floor(turned.width * scale), height: Math.floor(turned.height * scale) };
  }

  protected thumbBox(size: CyrPdfPageSize): CyrPdfPageSize {
    const turned = this.turned(size);
    return { width: THUMB_WIDTH, height: Math.round((turned.height / turned.width) * THUMB_WIDTH) };
  }

  protected pageLabel(page: number): string {
    return cyrFormat(this.texts().pdfViewer.page, page);
  }

  protected percent(value: number): string {
    return `${Math.round(value * 100)}%`;
  }

  private pageElements(): HTMLElement[] {
    return [...(this.scroller()?.nativeElement.querySelectorAll<HTMLElement>('[data-page]') ?? [])];
  }

  private observePages(): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller || typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.pageObserver?.disconnect();
    this.pageObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const page = Number((entry.target as HTMLElement).dataset['page']);
          if (entry.isIntersecting) {
            this.visible.add(page);
          } else {
            this.visible.delete(page);
          }
        }
        this.renderVisible(this.scale(), this.rotation());
      },
      { root: scroller, rootMargin: '600px 0px' },
    );
    this.pageElements().forEach((element) => this.pageObserver!.observe(element));
  }

  private renderVisible(scale: number, rotation: CyrPdfRotation): void {
    const document = this.document;
    if (!document) {
      return;
    }
    const key = `${scale}:${rotation}`;
    const pixelRatio = globalThis.devicePixelRatio || 1;
    for (const page of this.visible) {
      if (this.rendered.get(page)?.key === key) {
        continue;
      }
      this.rendered.get(page)?.controller.abort();
      const canvas = this.scroller()?.nativeElement.querySelector<HTMLCanvasElement>(`[data-page="${page}"] canvas`);
      if (!canvas) {
        continue;
      }
      const controller = new AbortController();
      this.rendered.set(page, { key, controller });
      document.renderPage(page, canvas, { scale, rotation, pixelRatio, signal: controller.signal }).catch(() => {
        if (this.rendered.get(page)?.controller === controller) {
          this.rendered.delete(page);
        }
      });
    }
  }

  private observeThumbs(): void {
    const nav = this.thumbsNav()?.nativeElement;
    const document = this.document;
    if (!nav || !document || typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.thumbObserver?.disconnect();
    const rotation = this.rotation();
    this.thumbObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }
          const page = Number((entry.target as HTMLElement).dataset['thumb']);
          const key = String(rotation);
          if (this.thumbRendered.get(page)?.key === key) {
            continue;
          }
          const canvas = entry.target.querySelector('canvas');
          const size = this.sizes()[page - 1];
          if (!canvas || !size) {
            continue;
          }
          const controller = new AbortController();
          this.thumbRendered.get(page)?.controller.abort();
          this.thumbRendered.set(page, { key, controller });
          const scale = THUMB_WIDTH / this.turned(size).width;
          document
            .renderPage(page, canvas, { scale, rotation, pixelRatio: globalThis.devicePixelRatio || 1, signal: controller.signal })
            .catch(() => this.thumbRendered.delete(page));
        }
      },
      { root: nav, rootMargin: '300px 0px' },
    );
    nav.querySelectorAll<HTMLElement>('[data-thumb]').forEach((element) => this.thumbObserver!.observe(element));
    nav.querySelector(`[data-thumb="${this.current()}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  /** Page and place within it at the top of the view, to keep it across zoom changes. */
  private readAnchor(): { page: number; ratio: number; x: number } | null {
    const scroller = this.scroller()?.nativeElement;
    const element = this.pageElements()[this.current() - 1];
    if (!scroller || !element || element.offsetHeight === 0) {
      return null;
    }
    const top = element.offsetTop;
    return { page: this.current(), ratio: (scroller.scrollTop - top) / element.offsetHeight, x: scroller.scrollLeft / Math.max(1, scroller.scrollWidth) };
  }

  private restoreAnchor(anchor: { page: number; ratio: number; x: number } | null): void {
    const scroller = this.scroller()?.nativeElement;
    const element = anchor ? this.pageElements()[anchor.page - 1] : null;
    if (!scroller || !element || !anchor) {
      return;
    }
    scroller.scrollTop = element.offsetTop + anchor.ratio * element.offsetHeight;
    scroller.scrollLeft = anchor.x * scroller.scrollWidth;
  }

  /** Scrolls to a page (1-based). */
  goTo(page: number, behavior: ScrollBehavior = 'auto'): void {
    const count = this.pageCount();
    if (count === 0) {
      return;
    }
    const target = Math.min(Math.max(1, Math.round(page)), count);
    this.current.set(target);
    this.reportPage(target);
    this.scrollToPage(target, behavior);
  }

  private scrollToPage(page: number, behavior: ScrollBehavior): void {
    const element = this.pageElements()[page - 1];
    if (element) {
      this.scroller()?.nativeElement.scrollTo({ top: element.offsetTop - 16, behavior });
    }
    this.thumbsNav()?.nativeElement.querySelector(`[data-thumb="${page}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  /** Turns every page by 90 degree steps. */
  rotate(degrees: 90 | -90): void {
    this.rotation.update((rotation) => ((((rotation + degrees) % 360) + 360) % 360) as CyrPdfRotation);
  }

  /** Moves to the next or previous zoom step. */
  zoomBy(direction: 1 | -1): void {
    const scale = this.scale();
    const next =
      direction > 0 ? ZOOM_STEPS.find((step) => step > scale + 0.001) : [...ZOOM_STEPS].reverse().find((step) => step < scale - 0.001);
    if (next !== undefined) {
      this.zoom.set(next);
    }
  }

  protected onZoomSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.zoom.set(value === 'fit-width' || value === 'fit-page' ? value : Number(value));
  }

  protected goToInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const page = Number.parseInt(input.value, 10);
    if (Number.isFinite(page)) {
      this.goTo(page);
    }
    input.value = String(this.current());
  }

  protected onScroll(): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) {
      return;
    }
    // The current page is the one crossing the upper third of the view.
    const line = scroller.scrollTop + scroller.clientHeight / 3;
    const pages = this.pageElements();
    if (this.pageCount() === 0 || pages.length === 0) {
      // Taking away the pages of the previous document scrolls to the top too: that is not reading.
      return;
    }
    let current = 1;
    for (let i = 0; i < pages.length; i++) {
      if (pages[i].offsetTop <= line) {
        current = i + 1;
      } else {
        break;
      }
    }
    if (current !== this.current()) {
      this.current.set(current);
      this.reportPage(current);
      if (this.thumbnails()) {
        this.thumbsNav()?.nativeElement.querySelector(`[data-thumb="${current}"]`)?.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const mod = event.ctrlKey || event.metaKey;
    if (mod && (event.key === '+' || event.key === '=')) {
      event.preventDefault();
      this.zoomBy(1);
    } else if (mod && event.key === '-') {
      event.preventDefault();
      this.zoomBy(-1);
    } else if (mod && event.key === '0') {
      event.preventDefault();
      this.zoom.set('fit-width');
    } else if (event.key === 'Home' && !mod) {
      event.preventDefault();
      this.goTo(1);
    } else if (event.key === 'End' && !mod) {
      event.preventDefault();
      this.goTo(this.pageCount());
    } else if (event.key === 'n' || event.key === 'j') {
      this.goTo(this.current() + 1);
    } else if (event.key === 'p' || event.key === 'k') {
      this.goTo(this.current() - 1);
    }
  }

  protected onWheel(event: WheelEvent): void {
    if (!(event.ctrlKey || event.metaKey) || this.pageCount() === 0) {
      return;
    }
    event.preventDefault();
    const factor = Math.exp(-event.deltaY / 300);
    this.zoom.set(Math.min(ZOOM_STEPS[ZOOM_STEPS.length - 1], Math.max(ZOOM_STEPS[0], Math.round(this.scale() * factor * 100) / 100)));
  }

  protected onToolbarKeydown(event: KeyboardEvent): void {
    if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) {
      return;
    }
    const items = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button:not(:disabled), a, select, input')];
    const index = items.indexOf(event.target as HTMLElement);
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    event.preventDefault();
    items[(index + (forward ? 1 : -1) + items.length) % items.length]?.focus();
  }
}
