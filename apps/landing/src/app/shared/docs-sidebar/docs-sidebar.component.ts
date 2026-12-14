import { NgOptimizedImage, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { type IsActiveMatchOptions, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CyrInputTextComponent } from '@cyrvane/ui';
import { DOCS_NAV } from '../../docs/docs-nav';
import { BLOCK_NAV, sortBlockCategories } from '../../docs/blocks/block-nav';
import { SHOW_BLOCKS, SHOW_TEMPLATES, TEMPLATE_LINKS } from '../../docs/sections';

type SidebarSection = 'guides' | 'components' | 'blocks' | 'templates';

/** Normalizes to compare ignoring case, accents and spaces. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
}

@Component({
  selector: 'app-docs-sidebar',
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive, TranslocoPipe, CyrInputTextComponent],
  host: { '(window:scroll)': 'hidePeek()' },
  template: `
    <aside class="sidebar">
      <div class="sections">
        @for (item of sectionLinks; track item.id) {
          <a
            class="section-btn"
            [routerLink]="item.route"
            [class.is-active]="section() === item.id"
            [attr.aria-current]="section() === item.id ? 'true' : null"
            (click)="onSectionClick(item.id)"
          >
            <span class="section-btn__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                @switch (item.id) {
                  @case ('guides') {
                    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
                    <path d="M9 8h6M9 12h6" />
                  }
                  @case ('components') {
                    <rect x="4" y="4" width="6" height="6" rx="1.5" />
                    <rect x="14" y="4" width="6" height="6" rx="1.5" />
                    <rect x="4" y="14" width="6" height="6" rx="1.5" />
                    <rect x="14" y="14" width="6" height="6" rx="1.5" />
                  }
                  @case ('blocks') {
                    <rect x="4" y="4" width="16" height="7" rx="1.5" />
                    <rect x="4" y="14" width="7" height="6" rx="1.5" />
                    <rect x="14" y="14" width="6" height="6" rx="1.5" />
                  }
                  @case ('templates') {
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <path d="M4 9h16M10 9v11" />
                  }
                }
              </svg>
            </span>
            {{ item.labelKey | transloco }}
          </a>
        }
      </div>

      @if (section() === 'components') {
        <form class="filter" role="search" (submit)="$event.preventDefault()">
          <cyr-input-text
            type="search"
            icon="search"
            size="sm"
            name="component-filter"
            autocomplete="off"
            showClear
            fluid
            [(value)]="query"
            [placeholder]="'docs.filterPlaceholder' | transloco"
            [ariaLabel]="'docs.filterLabel' | transloco"
            [clearAriaLabel]="'docs.filterClear' | transloco"
          />
        </form>
      } @else if (section() === 'blocks') {
        <form class="filter" role="search" (submit)="$event.preventDefault()">
          <cyr-input-text
            type="search"
            icon="search"
            size="sm"
            name="block-filter"
            autocomplete="off"
            showClear
            fluid
            [(value)]="blockQuery"
            [placeholder]="'docs.filterBlocksPlaceholder' | transloco"
            [ariaLabel]="'docs.filterBlocksLabel' | transloco"
            [clearAriaLabel]="'docs.filterClear' | transloco"
          />
        </form>
      }

      <nav
        id="docs-sidebar-nav"
        class="sidebar__list"
        [attr.aria-label]="'nav.' + section() | transloco"
        (scroll)="hidePeek()"
      >
        @for (category of visible(); track category.id) {
          <section class="group">
            @if ((section() === 'components' || section() === 'blocks') && category.id !== 'overview') {
              <h2>{{ category.labelKey | transloco }}</h2>
            }
            <ul>
              @for (link of category.links; track link.slug) {
                <li>
                  <a
                    [routerLink]="link.route"
                    routerLinkActive="is-active"
                    [routerLinkActiveOptions]="activeOptions"
                    (pointerenter)="showPeek($event, category, link)"
                    (pointerleave)="hidePeek()"
                    (focus)="showPeek($event, category, link)"
                    (blur)="hidePeek()"
                    >{{ link.labelKey | transloco }}</a
                  >
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="empty">{{ (section() === 'blocks' ? 'docs.filterBlocksEmpty' : 'docs.filterEmpty') | transloco }}</p>
        }
      </nav>
      <span class="sr-only" aria-live="polite">{{ resultsMessage() }}</span>
    </aside>

    <!-- A picture of the block or component next to its link; the link already says what it is, so it is decorative. -->
    @if (peek(); as card) {
      <div class="peek" aria-hidden="true" [style.top.px]="card.top" [style.left.px]="card.left">
        <span class="peek__thumb">
          <img class="peek__image peek__image--light" [ngSrc]="card.folder + card.slug + '-light.jpg'" width="960" height="600" alt="" />
          <img class="peek__image peek__image--dark" [ngSrc]="card.folder + card.slug + '-dark.jpg'" width="960" height="600" alt="" />
        </span>
        <span class="peek__path">{{ card.categoryKey | transloco }} / {{ card.labelKey | transloco }}</span>
        <span class="peek__name">{{ card.labelKey | transloco }}</span>
      </div>
    }
  `,
  styles: `
    /* The section buttons and the filter stay fixed; only the list scrolls. */
    .sidebar {
      position: sticky;
      top: 3.875rem;
      display: flex;
      flex-direction: column;
      height: calc(100vh - 3.875rem);
      padding: 0 0.75rem;
      border-right: 1px solid var(--site-line);
    }

    .sections {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      padding: 1rem 0;
      border-bottom: 1px solid var(--site-line);
    }

    /* Flat rows with square corners; the active one gets a thin graphite bar, as in the landing. */
    .section-btn {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
      border: 0;
      background: transparent;
      padding: 0.55rem 0.65rem;
      font-family: var(--font-title);
      font-size: 0.95rem;
      font-weight: 500;
      letter-spacing: -0.01em;
      color: var(--site-muted);
      cursor: pointer;
      user-select: none;
      text-align: start;
      text-decoration: none;
      transition: color 0.15s, background-color 0.15s;
    }

    .section-btn::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--site-ink);
      transform: scaleY(0);
      transition: transform 0.2s ease;
    }

    .section-btn:hover {
      color: var(--site-ink);
    }

    .section-btn:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .section-btn.is-active {
      color: var(--site-ink);
      font-weight: 600;
      background: color-mix(in oklab, var(--site-ink) 4%, transparent);
    }

    .section-btn.is-active::before {
      transform: scaleY(1);
    }

    .section-btn__icon {
      display: grid;
      place-items: center;
      color: inherit;
    }

    .section-btn__icon svg {
      width: 1rem;
      height: 1rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.75;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .filter {
      /* Square corners for the input, as in the rest of the menu. */
      --radius: 0.125rem;
      position: relative;
      z-index: 1;
      flex-shrink: 0;
      margin: 1rem -0.75rem 0;
      padding: 0 0.75rem 0.75rem;
      background: var(--site-paper);
      /* Separates the filter from the list that scrolls under it. */
      box-shadow: 0 10px 10px -10px rgb(0 0 0 / 0.1);
    }

    :host-context(.dark) .filter {
      box-shadow: 0 10px 14px -8px rgb(0 0 0 / 0.7);
    }

    .sidebar__list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      margin-inline: -0.75rem;
      padding: 1rem 0.75rem 2rem;
    }

    .group + .group {
      margin-top: 1.4rem;
    }

    h2 {
      margin: 0 0 0.55rem;
      padding-inline: 0.65rem;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .sidebar__list a {
      display: block;
      padding: 0.4rem 0.65rem;
      border-left: 1px solid var(--site-line);
      text-decoration: none;
      color: var(--site-ink-soft);
      font-size: 0.92rem;
    }

    .sidebar__list a:hover {
      color: var(--site-ink);
      border-left-color: color-mix(in oklab, var(--site-ink) 35%, transparent);
    }

    .sidebar__list a:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .sidebar__list a.is-active {
      border-left: 2px solid var(--site-ink);
      padding-left: calc(0.65rem - 1px);
      background: color-mix(in oklab, var(--site-ink) 4%, transparent);
      color: var(--site-ink);
      font-weight: 600;
    }

    .empty {
      margin: 0;
      padding: 0.42rem 0.65rem;
      color: var(--site-muted);
      font-size: 0.88rem;
    }

    /* Preview of a block or a component, next to the menu at the height of its link. */
    .peek {
      position: fixed;
      z-index: 70;
      display: grid;
      gap: 0.3rem;
      width: 21rem;
      padding: 0.5rem 0.5rem 0.85rem;
      border: 1px solid var(--site-line);
      border-radius: 0.75rem;
      background: var(--site-card);
      box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.35);
      pointer-events: none;
      animation: peek-in 0.15s ease-out;
    }

    @keyframes peek-in {
      from {
        opacity: 0;
        transform: translateX(-4px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .peek {
        animation: none;
      }
    }

    .peek__thumb {
      display: block;
      overflow: hidden;
      aspect-ratio: 16 / 10;
      margin-bottom: 0.35rem;
      border: 1px solid var(--site-line);
      border-radius: 0.45rem;
      background: var(--site-card);
    }

    .peek__image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* The picture of the scheme in use. */
    .peek__image--dark,
    :host-context(.dark) .peek__image--light {
      display: none;
    }

    :host-context(.dark) .peek__image--dark {
      display: block;
    }

    .peek__path {
      padding-inline: 0.35rem;
      font-size: 0.78rem;
      color: var(--site-muted);
    }

    .peek__name {
      padding-inline: 0.35rem;
      font-family: var(--font-title);
      font-size: 1rem;
      font-weight: 600;
      color: var(--site-ink);
    }
  `,
})
export class DocsSidebarComponent {
  /** The block or component whose preview shows, and where; null while none does. */
  protected readonly peek = signal<{
    folder: string;
    slug: string;
    categoryKey: string;
    labelKey: string;
    top: number;
    left: number;
  } | null>(null);

  /**
   * Shows the preview of a block or a component next to its link, for a pointer that can hover and
   * while the menu sits beside the page. The links to all blocks and all components have no picture.
   */
  protected showPeek(event: Event, category: { id: string; labelKey: string }, link: { slug: string; labelKey: string }): void {
    const section = this.section();
    if ((section !== 'blocks' && section !== 'components') || category.id === 'overview' || !matchMedia('(hover: hover) and (min-width: 960px)').matches) {
      return;
    }
    const anchor = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menu = this.host.nativeElement.querySelector('.sidebar')?.getBoundingClientRect();
    if (menu === undefined) {
      return;
    }
    // About the height of the card: a 16:10 picture 21rem wide and two lines of text.
    const height = 300;
    const top = Math.min(Math.max(anchor.top + anchor.height / 2 - height / 2, 72), window.innerHeight - height - 12);
    const folder = section === 'blocks' ? '/images/blocks/' : '/images/components/';
    this.peek.set({ folder, slug: link.slug, categoryKey: category.labelKey, labelKey: link.labelKey, top, left: menu.right + 12 });
  }

  protected hidePeek(): void {
    if (this.peek() !== null) {
      this.peek.set(null);
    }
  }

  private readonly transloco = inject(TranslocoService);
  /** Re-read on language change to filter by the translated name. */
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  private readonly guides = DOCS_NAV.filter((category) => category.id === 'guides');
  /** The catalog of all components first, then one list per category. */
  private readonly componentNav = [
    {
      id: 'overview',
      labelKey: 'nav.components',
      links: [{ slug: 'overview', labelKey: 'docs.allComponents', route: '/components' }],
    },
    ...DOCS_NAV.filter((category) => category.id !== 'guides'),
  ];
  private readonly guideRoutes = new Set(
    this.guides.flatMap((category) => category.links.map((link) => link.route)),
  );
  /** Templates have a single list without a title; blocks, the index and one list per category. */
  private readonly templates = [{ id: 'templates', labelKey: 'nav.templates', links: TEMPLATE_LINKS }];
  private readonly blocks = BLOCK_NAV;
  /** Only the link of the page itself: /blocks is not active on the page of a block. */
  protected readonly activeOptions: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };

  protected readonly sectionLinks: readonly { id: SidebarSection; labelKey: string; route: string }[] = [
    { id: 'guides', labelKey: 'nav.guides', route: '/installation' },
    { id: 'components', labelKey: 'nav.components', route: '/components' },
    ...(SHOW_BLOCKS ? ([{ id: 'blocks', labelKey: 'nav.blocks', route: '/blocks' }] as const) : []),
    ...(SHOW_TEMPLATES ? ([{ id: 'templates', labelKey: 'nav.templates', route: TEMPLATE_LINKS[0].route }] as const) : []),
  ];

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** Follows the current page; the section links navigate to the first page of each list. */
  readonly section = computed<SidebarSection>(() => {
    const url = this.url();
    if (this.isGuide(url)) {
      return 'guides';
    }
    if (url.startsWith('/templates')) {
      return 'templates';
    }
    return url.startsWith('/blocks') ? 'blocks' : 'components';
  });

  /** Set when the Components or Blocks link is used, so its filter gets focus once the list renders. */
  private focusFilterOnNavigation = false;

  readonly query = signal('');
  /** The blocks have a filter of their own, so each list keeps its search. */
  readonly blockQuery = signal('');

  constructor() {
    // On load or navigation, the list scrolls to the active link if it is out of view.
    afterNextRender(() => this.revealActiveLink());
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        this.revealActiveLink();
        this.focusFilter();
      });
  }

  onSectionClick(section: SidebarSection): void {
    this.focusFilterOnNavigation = (section === 'components' || section === 'blocks') && this.section() !== section;
  }

  private focusFilter(): void {
    if (!this.focusFilterOnNavigation) {
      return;
    }
    this.focusFilterOnNavigation = false;
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLInputElement>('.filter input')?.focus(),
      {
        injector: this.injector,
      },
    );
  }

  private isGuide(url: string): boolean {
    return this.guideRoutes.has(url.split(/[?#]/)[0]);
  }

  /**
   * Finds the link by the current URL (routerLinkActive may still mark the previous page)
   * and retries for a few frames until it is in the DOM.
   */
  private revealActiveLink(attempt = 0): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const list = this.host.nativeElement.querySelector<HTMLElement>('.sidebar__list');
    const path = this.router.url.split(/[?#]/)[0];
    const link = list?.querySelector<HTMLElement>(`a[href="${path}"]`);
    if (list == null || link == null) {
      if (attempt < 30) {
        requestAnimationFrame(() => this.revealActiveLink(attempt + 1));
      }
      return;
    }
    const listRect = list.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (linkRect.top >= listRect.top && linkRect.bottom <= listRect.bottom) {
      return;
    }
    // Centers it in the list without moving the page.
    list.scrollTop += linkRect.top - listRect.top - (list.clientHeight - link.offsetHeight) / 2;
  }

  /** Keeps the links whose translated name holds the query, and the categories left with any. */
  private filterNav<T extends { links: readonly { labelKey: string }[] }>(nav: readonly T[], value: string): readonly T[] {
    const query = normalize(value);
    if (query.length === 0) {
      return nav;
    }
    return nav
      .map((category) => ({
        ...category,
        links: category.links.filter((link) => normalize(this.transloco.translate(link.labelKey)).includes(query)),
      }))
      .filter((category) => category.links.length > 0);
  }

  private readonly filtered = computed(() => {
    this.lang();
    // While filtering, the link to the catalog of all components steps aside so only matches are listed.
    const query = this.query();
    return normalize(query).length === 0
      ? this.componentNav
      : this.filterNav(
          this.componentNav.filter((category) => category.id !== 'overview'),
          query,
        );
  });

  /** While filtering, the link to the index of all blocks steps aside so only matches are listed. */
  private readonly filteredBlocks = computed(() => {
    // The categories read A to Z in the language of the page.
    const blocks = sortBlockCategories(this.blocks, (category) => this.transloco.translate(category.labelKey), this.lang());
    const query = this.blockQuery();
    if (normalize(query).length === 0) {
      return blocks;
    }
    return this.filterNav(
      blocks.filter((category) => category.id !== 'overview'),
      query,
    );
  });

  readonly visible = computed(() => {
    switch (this.section()) {
      case 'guides':
        return this.guides;
      case 'templates':
        return this.templates;
      case 'blocks':
        return this.filteredBlocks();
      default:
        return this.filtered();
    }
  });

  readonly resultsMessage = computed(() => {
    this.lang();
    const section = this.section();
    const query = section === 'components' ? this.query() : section === 'blocks' ? this.blockQuery() : '';
    if (query.trim().length === 0) {
      return '';
    }
    const list = section === 'blocks' ? this.filteredBlocks() : this.filtered();
    const count = list.reduce((total, category) => total + category.links.length, 0);
    return this.transloco.translate('docs.filterResults', { count });
  });
}
