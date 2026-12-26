import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  LucideExternalLink,
  LucideMaximize,
  LucideMoon,
  LucideSquareDashedMousePointer,
  LucideSun,
  LucideX,
} from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrSkeletonComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrTooltipDirective,
} from '@cyrvane/ui';
import { applyTheme } from './theme-apply';
import { inspect, type InspectedToken } from './theme-inspect';
import { themeFragment } from './theme-share';
import { ThemeEditorStore, type ThemeTarget } from './theme-store';
import { THEME_VIEWS, viewAddress } from './theme-views';

interface Inspection {
  readonly tokens: readonly InspectedToken[];
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Chosen with a click: the list stays and can be used. */
  readonly fixed: boolean;
}

/**
 * The theme on real screens, in a frame of its own: the editor keeps the look of the site, and the menus and dialogs open inside. The frame is of the same site,
 * so the variables are written straight on its page, with nothing to load again.
 */
@Component({
  selector: 'app-theme-preview',
  imports: [
    RouterLink,
    TranslocoPipe,
    LucideExternalLink,
    LucideMaximize,
    LucideMoon,
    LucideSquareDashedMousePointer,
    LucideSun,
    LucideX,
    CyrButtonComponent,
    CyrSkeletonComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrTooltipDirective,
  ],
  template: `
    <div class="bar">
      <cyr-tab-nav
        #tabs
        class="views"
        [class.views--more]="moreViews()"
        [ariaLabel]="'theme.preview.views' | transloco"
      >
        @for (item of views; track item.id) {
          <a
            cyrTabNavLink
            routerLink="/theme"
            [queryParams]="item.id === views[0].id ? {} : { view: item.id }"
            replaceUrl
            [active]="item === current()"
            >{{ 'theme.views.' + item.id | transloco }}</a
          >
        }
      </cyr-tab-nav>
      <div class="flex shrink-0 items-center gap-1">
        <cyr-button
          size="icon"
          variant="ghost"
          [ariaLabel]="
            (store.scheme() === 'dark' ? 'theme.preview.light' : 'theme.preview.dark') | transloco
          "
          [cyrTooltip]="
            (store.scheme() === 'dark' ? 'theme.preview.light' : 'theme.preview.dark') | transloco
          "
          (pressed)="store.scheme.set(store.scheme() === 'dark' ? 'light' : 'dark')"
        >
          @if (store.scheme() === 'dark') {
            <svg lucideSun size="16" aria-hidden="true"></svg>
          } @else {
            <svg lucideMoon size="16" aria-hidden="true"></svg>
          }
        </cyr-button>
        <span class="wide">
          <cyr-button
            size="icon"
            variant="ghost"
            [ariaPressed]="inspecting()"
            [buttonClass]="
              inspecting()
                ? 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                : ''
            "
            [ariaLabel]="'theme.inspect.action' | transloco"
            [cyrTooltip]="'theme.inspect.action' | transloco"
            (pressed)="toggleInspector()"
          >
            <svg lucideSquareDashedMousePointer size="16" aria-hidden="true"></svg>
          </cyr-button>
          <cyr-button
            size="icon"
            variant="ghost"
            [ariaLabel]="'theme.preview.full' | transloco"
            [cyrTooltip]="'theme.preview.full' | transloco"
            (pressed)="fullScreen()"
          >
            <svg lucideMaximize size="16" aria-hidden="true"></svg>
          </cyr-button>
          <cyr-button
            size="icon"
            variant="ghost"
            [ariaLabel]="'theme.preview.newTab' | transloco"
            [cyrTooltip]="'theme.preview.newTab' | transloco"
            (pressed)="openTab()"
          >
            <svg lucideExternalLink size="16" aria-hidden="true"></svg>
          </cyr-button>
        </span>
      </div>
    </div>

    <div #stage class="stage">
      <div class="screen">
        <iframe
          #frame
          class="frame"
          [class.frame--ready]="ready()"
          [src]="address()"
          [title]="
            'theme.preview.frame' | transloco: { name: ('theme.views.' + current().id | transloco) }
          "
          (load)="onLoad()"
        ></iframe>
        @if (!ready()) {
          <div class="absolute inset-0 grid content-start gap-4 p-6" role="status">
            <span class="sr-only">{{ 'theme.preview.loading' | transloco }}</span>
            <cyr-skeleton height="2rem" width="40%" />
            <cyr-skeleton height="8rem" />
            <cyr-skeleton height="14rem" />
          </div>
        }
        @if (inspection(); as box) {
          <div
            class="outline"
            aria-hidden="true"
            [style.transform]="'translate(' + box.x + 'px, ' + box.y + 'px)'"
            [style.width.px]="box.width"
            [style.height.px]="box.height"
          ></div>
          <div
            #card
            class="card"
            [class.card--fixed]="box.fixed"
            [attr.role]="box.fixed ? 'dialog' : null"
            [attr.aria-label]="box.fixed ? ('theme.inspect.title' | transloco) : null"
            [attr.aria-hidden]="box.fixed ? null : true"
            [style.left.px]="cardLeft()"
            [style.top.px]="cardTop()"
            (keydown.escape)="release($event)"
          >
            @if (box.fixed) {
              <div class="mb-1 flex items-center justify-between gap-2 ps-2">
                <span class="text-xs font-medium">{{ 'theme.inspect.title' | transloco }}</span>
                <cyr-button
                  size="icon"
                  variant="ghost"
                  buttonClass="size-7"
                  [ariaLabel]="'theme.inspect.close' | transloco"
                  (pressed)="inspection.set(null)"
                >
                  <svg lucideX size="14" aria-hidden="true"></svg>
                </cyr-button>
              </div>
              @for (token of box.tokens; track token.key) {
                <cyr-button
                  fluid
                  size="sm"
                  variant="ghost"
                  buttonClass="justify-start gap-2 px-2 font-mono text-xs font-normal"
                  (pressed)="choose(token.target)"
                >
                  @if (swatch(token.target); as value) {
                    <span
                      class="size-3.5 shrink-0 border border-border"
                      aria-hidden="true"
                      [style.background]="value"
                    ></span>
                  }
                  {{ token.label }}
                </cyr-button>
              }
            } @else {
              @for (token of box.tokens.slice(0, 6); track token.key) {
                <span class="flex items-center gap-2 px-1 font-mono text-[0.6875rem] leading-5">
                  @if (swatch(token.target); as value) {
                    <span
                      class="size-3 shrink-0 border border-border"
                      [style.background]="value"
                    ></span>
                  }
                  {{ token.label }}
                </span>
              }
            }
          </div>
        }
      </div>
    </div>
    <p class="sr-only" aria-live="polite">
      {{ inspecting() ? ('theme.inspect.on' | transloco) : '' }}
    </p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }

    .bar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-inline: 0.75rem;
      border-bottom: 1px solid var(--site-line);
    }

    /* The line of the bar is under the tabs, so the one of the active screen sits on it. */
    .views {
      flex: 1;
      min-width: 0;
      align-self: end;
      margin-bottom: -1px;
    }

    /* There are more screens past the edge. */
    .views--more {
      mask-image: linear-gradient(to left, transparent, black 3rem);
    }

    :host-context([dir='rtl']) .views--more {
      mask-image: linear-gradient(to right, transparent, black 3rem);
    }

    .wide {
      display: none;
    }

    .stage {
      flex: 1;
      display: flex;
      justify-content: center;
      min-height: 0;
      overflow: hidden;
      background: var(--site-frame);
    }

    .screen {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    /* Hidden until it has the theme, so the default colors do not flash. */
    .frame {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      opacity: 0;
    }

    .frame--ready {
      opacity: 1;
    }

    .outline {
      position: absolute;
      inset: 0 auto auto 0;
      border: 2px solid var(--site-accent);
      background: color-mix(in oklab, var(--site-accent) 12%, transparent);
      pointer-events: none;
    }

    .card {
      position: absolute;
      width: 15rem;
      padding: 0.375rem;
      border: 1px solid var(--border);
      background: var(--popover);
      color: var(--popover-foreground);
      box-shadow: 0 8px 24px -8px rgb(0 0 0 / 0.3);
      pointer-events: none;
    }

    .card--fixed {
      max-height: 16rem;
      overflow: auto;
      pointer-events: auto;
    }

    @media (min-width: 960px) {
      .wide {
        display: flex;
        gap: 0.25rem;
      }
    }
  `,
})
export class ThemePreviewComponent {
  /** Id of the view, from the address of the page. */
  readonly view = input<string | undefined>(undefined);

  protected readonly store = inject(ThemeEditorStore);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly frame = viewChild.required<ElementRef<HTMLIFrameElement>>('frame');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  private readonly tabs = viewChild.required('tabs', { read: ElementRef<HTMLElement> });
  /** Whether the list of screens goes on past its end. */
  protected readonly moreViews = signal(false);

  protected readonly views = THEME_VIEWS;
  protected readonly current = computed(
    () => THEME_VIEWS.find((view) => view.id === this.view()) ?? THEME_VIEWS[0],
  );
  /**
   * The first address of the frame, set only in the browser: in the server page it would load twice. The other
   * views replace it, so that the Back button leaves the editor instead of going through them.
   */
  protected readonly address = signal<SafeResourceUrl | null>(null);
  /** The view whose page has loaded and has the theme. */
  private readonly loadedView = signal('');
  protected readonly ready = computed(() => this.loadedView() === this.current().id);

  protected readonly inspecting = signal(false);
  protected readonly inspection = signal<Inspection | null>(null);
  private stopInspecting: (() => void) | undefined;
  private pending = 0;

  protected readonly cardLeft = computed(() => {
    const box = this.inspection();
    const room = this.stageWidth() - 248;
    return box === null ? 0 : Math.max(8, Math.min(box.x, room));
  });
  protected readonly cardTop = computed(() => {
    const box = this.inspection();
    if (box === null) {
      return 0;
    }
    const height = box.fixed
      ? Math.min(256, 48 + box.tokens.length * 32)
      : 16 + Math.min(6, box.tokens.length) * 20;
    const below = box.y + box.height + 8;
    return below + height < this.stageHeight() ? below : Math.max(8, box.y - height - 8);
  });
  private readonly stageWidth = signal(0);
  private readonly stageHeight = signal(0);

  constructor() {
    effect(() => {
      const address = viewAddress(this.current());
      if (!this.browser) {
        return;
      }
      untracked(() => {
        if (this.address() === null) {
          // The views are fixed paths of the site.
          this.address.set(this.sanitizer.bypassSecurityTrustResourceUrl(address));
        } else {
          this.frame().nativeElement.contentWindow?.location.replace(address);
        }
      });
    });
    effect(() => {
      const theme = this.store.theme();
      const scheme = this.store.scheme();
      if (!this.ready()) {
        return;
      }
      // Once per frame of the screen at most, while a control is dragged.
      cancelAnimationFrame(this.pending);
      this.pending = requestAnimationFrame(() => {
        const page = this.page();
        if (page !== null) {
          applyTheme(page, theme, scheme);
        }
      });
    });
    effect(() => {
      const active = this.inspecting() && this.ready();
      untracked(() => {
        this.stopInspecting?.();
        this.stopInspecting = active ? this.listen() : undefined;
        this.inspection.set(null);
      });
    });
    effect(() => {
      if (this.inspection()?.fixed === true) {
        this.card()?.nativeElement.querySelector('button')?.focus();
      }
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const list = (this.tabs().nativeElement as HTMLElement).querySelector('nav > div');
      if (list === null) {
        return;
      }
      const measure = () =>
        this.moreViews.set(list.scrollWidth - list.clientWidth - Math.abs(list.scrollLeft) > 4);
      const observer = new ResizeObserver(measure);
      observer.observe(list);
      list.addEventListener('scroll', measure, { passive: true });
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => {
      this.stopInspecting?.();
      if (this.browser) {
        cancelAnimationFrame(this.pending);
      }
    });
  }

  protected onLoad(): void {
    const page = this.page();
    if (page === null || page.location.pathname !== this.current().path) {
      return;
    }
    applyTheme(page, this.store.theme(), this.store.scheme());
    this.loadedView.set(this.current().id);
  }

  protected toggleInspector(): void {
    this.inspecting.update((value) => !value);
  }

  protected release(event: Event): void {
    event.stopPropagation();
    this.inspection.set(null);
  }

  protected choose(target: ThemeTarget): void {
    this.inspecting.set(false);
    this.store.target.set(target);
  }

  protected swatch(target: ThemeTarget): string | null {
    return target.kind === 'color' ? this.store.colors()[target.token] : null;
  }

  protected fullScreen(): void {
    void this.stage()
      .nativeElement.requestFullscreen?.()
      .catch(() => undefined);
  }

  /** The view alone, with the theme in its address since there is no editor around it. */
  protected openTab(): void {
    const address = `${viewAddress(this.current())}&scheme=${this.store.scheme()}#${themeFragment(this.store.theme())}`;
    window.open(address, '_blank', 'noopener');
  }

  private page(): Document | null {
    return this.browser ? this.frame().nativeElement.contentDocument : null;
  }

  /** Follows the pointer inside the frame. A click chooses the element instead of using it. */
  private listen(): () => void {
    const page = this.page();
    if (page === null) {
      return () => undefined;
    }
    const events = new AbortController();
    const options = { signal: events.signal, capture: true };
    const point = (event: Event, fixed: boolean) => {
      const element = event.target;
      const found = element !== null && 'classList' in element ? inspect(element as Element) : null;
      if (found === null) {
        this.inspection.set(null);
        return;
      }
      const { x, y, width, height } = found.element.getBoundingClientRect();
      const stage = this.frame().nativeElement;
      this.stageWidth.set(stage.clientWidth);
      this.stageHeight.set(stage.clientHeight);
      this.inspection.set({ tokens: found.tokens, x, y, width, height, fixed });
    };
    const stop = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.inspecting.set(false);
      }
    };
    page.addEventListener(
      'pointermove',
      (event) => (this.inspection()?.fixed === true ? undefined : point(event, false)),
      options,
    );
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const) {
      page.addEventListener(type, stop, options);
    }
    page.addEventListener('click', (event) => (stop(event), point(event, true)), options);
    page.addEventListener('scroll', () => this.inspection.set(null), options);
    page.addEventListener('keydown', escape, options);
    this.frame().nativeElement.ownerDocument.addEventListener('keydown', escape, {
      signal: events.signal,
    });
    page.documentElement.style.cursor = 'crosshair';
    return () => {
      events.abort();
      page.documentElement.style.cursor = '';
    };
  }
}
