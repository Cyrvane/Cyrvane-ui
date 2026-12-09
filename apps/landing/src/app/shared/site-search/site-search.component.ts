import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { filter, map, merge } from 'rxjs';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { DOCS_NAV } from '../../docs/docs-nav';
import { GUIDE_CONTENT } from '../../docs/guide-content';
import { ComponentThumbComponent } from '../component-thumb/component-thumb.component';

interface DocsSearchEntry {
  slug: string;
  title: string;
  titleKey: string;
  descriptionKey: string;
  selector: string;
  route: string;
}

interface DocsSearchHit {
  slug: string;
  title: string;
  description: string;
  route: string;
}

@Component({
  selector: 'app-site-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, ComponentThumbComponent],
  template: `
    <dialog
      #searchDialog
      class="search-dialog"
      [attr.aria-label]="'search.label' | transloco"
      (click)="onDialogClick($event)"
      (cancel)="onCancel($event)"
      (keydown)="onKeydown($event)"
    >
      <div class="search-dialog__bar">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16.5 20.5 21" />
        </svg>
        <input
          #queryInput
          class="search-dialog__input"
          type="text"
          autocomplete="off"
          spellcheck="false"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="docs-search-results"
          [attr.aria-expanded]="results().length > 0"
          [attr.aria-activedescendant]="activeDescendant()"
          [attr.placeholder]="'search.placeholder' | transloco"
          [value]="query()"
          (input)="onQuery(queryInput.value)"
        />
        <button
          type="button"
          class="search-dialog__esc"
          [attr.aria-label]="'search.close' | transloco"
          (click)="dismissed.emit()"
        >
          Esc
        </button>
      </div>
      <div class="search-dialog__body">
        @if (query().trim().length === 0) {
          <p class="search-dialog__empty">{{ 'search.empty' | transloco }}</p>
        } @else if (results().length === 0) {
          <p class="search-dialog__empty">{{ 'search.noResults' | transloco }}</p>
        } @else {
          <ul id="docs-search-results" class="search-dialog__list" role="listbox">
            @for (hit of results(); track hit.slug; let index = $index) {
              <li role="presentation">
                <button
                  #option
                  type="button"
                  role="option"
                  class="search-dialog__hit"
                  [id]="'docs-search-option-' + hit.slug"
                  [class.is-active]="index === safeIndex()"
                  [attr.aria-selected]="index === safeIndex()"
                  (mouseenter)="activeIndex.set(index)"
                  (click)="openHit(hit)"
                >
                  @if (hit.route.startsWith('/components/')) {
                    <app-component-thumb class="search-dialog__thumb" [slug]="hit.slug" />
                  }
                  <span class="search-dialog__text">
                    <span class="search-dialog__title">{{ hit.title }}</span>
                    <span class="search-dialog__description">{{ hit.description }}</span>
                  </span>
                </button>
              </li>
            }
          </ul>
        }
      </div>
    </dialog>
  `,
  styles: `
    .search-dialog {
      width: min(36rem, calc(100vw - 2rem));
      max-height: min(34rem, calc(100vh - 6rem));
      margin: 12vh auto auto;
      padding: 0;
      border: 1px solid var(--site-line);
      border-radius: 0.9rem;
      background: var(--site-card);
      color: var(--site-ink);
      box-shadow: 0 18px 48px color-mix(in oklab, #0c1210 16%, transparent);
      overflow: hidden;
    }

    .search-dialog::backdrop {
      background: color-mix(in oklab, #0c1210 30%, transparent);
      backdrop-filter: blur(2px);
    }

    .search-dialog__bar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem 0.95rem;
      border-bottom: 1px solid var(--site-line);
    }

    .search-dialog__bar svg {
      width: 1.15rem;
      height: 1.15rem;
      flex: none;
      fill: none;
      stroke: var(--site-muted);
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .search-dialog__input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: none;
      background: transparent;
      color: var(--site-ink);
      font: inherit;
      font-size: 1rem;
    }

    .search-dialog__input::placeholder {
      color: var(--site-muted);
    }

    .search-dialog__esc {
      flex: none;
      border: 1px solid var(--site-line);
      border-radius: 0.125rem;
      background: transparent;
      color: var(--site-muted);
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 500;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      line-height: 1.2;
      padding: 0.28rem 0.55rem;
      cursor: pointer;
    }

    .search-dialog__esc:hover {
      color: var(--site-ink);
    }

    .search-dialog__esc:focus-visible,
    .search-dialog__hit:focus-visible {
      outline: 2px solid var(--site-accent);
      outline-offset: 2px;
    }

    .search-dialog__body {
      max-height: min(24rem, 52vh);
      overflow: auto;
      overscroll-behavior: contain;
    }

    .search-dialog__empty {
      display: grid;
      place-items: center;
      min-height: 12.5rem;
      margin: 0;
      color: var(--site-muted);
      font-size: 0.95rem;
    }

    .search-dialog__list {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .search-dialog__hit {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      width: 100%;
      position: relative;
      border: 0;
      border-bottom: 1px solid var(--site-line);
      border-radius: 0;
      background: transparent;
      color: inherit;
      text-align: left;
      font: inherit;
      padding: 0.8rem 1rem;
      cursor: pointer;
    }

    .search-dialog__hit:hover,
    .search-dialog__hit.is-active {
      background: color-mix(in oklab, var(--site-ink) 4%, transparent);
    }

    /* The component's schematic drawing, as in the catalog. */
    .search-dialog__thumb {
      flex: none;
      width: 5.5rem;
    }

    .search-dialog__text {
      display: grid;
      gap: 0.2rem;
      min-width: 0;
    }

    .search-dialog__title {
      font-family: var(--font-title);
      font-size: 0.98rem;
      font-weight: 500;
      color: var(--site-ink);
    }

    .search-dialog__description {
      font-size: 0.88rem;
      line-height: 1.35;
      color: var(--site-muted);
    }
  `,
})
export class SiteSearchComponent {
  readonly dismissed = output<void>();
  readonly query = signal('');
  readonly activeIndex = signal(0);
  readonly entries: readonly DocsSearchEntry[] = [
    // Guides with content; the others are still placeholders.
    ...(DOCS_NAV.find((category) => category.id === 'guides')?.links ?? [])
      .filter((link) => GUIDE_CONTENT[link.slug] !== undefined || link.slug === 'mcp-server')
      .map((link) => ({
        slug: link.slug,
        title: link.slug.replace(/-/g, ' '),
        titleKey: link.labelKey,
        descriptionKey: link.slug === 'mcp-server' ? 'mcpServer.lede' : `guides.${link.slug}.lede`,
        selector: '',
        route: link.route,
      })),
    ...COMPONENT_INDEX.map((doc) => ({
      slug: doc.slug,
      title: doc.name,
      titleKey: `components.${doc.slug}.name`,
      descriptionKey: doc.descriptionKey,
      selector: doc.selector,
      route: `/components/${doc.slug}`,
    })),
  ];
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('searchDialog');
  private readonly queryInput = viewChild.required<ElementRef<HTMLInputElement>>('queryInput');
  private readonly optionButtons = viewChildren<ElementRef<HTMLButtonElement>>('option');
  private readonly lang = toSignal(
    merge(
      this.transloco.langChanges$,
      this.transloco.events$.pipe(
        filter((event) => event.type === 'translationLoadSuccess'),
        map(() => this.transloco.getActiveLang()),
      ),
    ),
    { initialValue: this.transloco.getActiveLang() },
  );
  readonly results = computed(() => {
    this.lang();
    const query = this.query().trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (query.length === 0) {
      return [];
    }
    const titleHits: DocsSearchHit[] = [];
    const textHits: DocsSearchHit[] = [];
    for (const entry of this.entries) {
      const title = this.transloco.translate(entry.titleKey);
      const description = this.transloco.translate(entry.descriptionKey);
      const hit: DocsSearchHit = {
        slug: entry.slug,
        title,
        description,
        route: entry.route,
      };
      const titleHaystack = `${entry.title} ${title} ${entry.slug} ${entry.selector}`
        .toLocaleLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (titleHaystack.includes(query)) {
        titleHits.push(hit);
        continue;
      }
      const descriptionHaystack = description
        .toLocaleLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (descriptionHaystack.includes(query)) {
        textHits.push(hit);
      }
    }
    return [...titleHits, ...textHits];
  });
  readonly safeIndex = computed(() => {
    const count = this.results().length;
    if (count === 0) {
      return 0;
    }
    const index = this.activeIndex();
    if (index < count) {
      return index;
    }
    return count - 1;
  });
  readonly activeDescendant = computed(() => {
    const hits = this.results();
    if (hits.length === 0) {
      return null;
    }
    return `docs-search-option-${hits[this.safeIndex()].slug}`;
  });

  constructor() {
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      this.queryInput().nativeElement.focus();
    });
    this.destroyRef.onDestroy(() => {
      const dialog = this.dialog().nativeElement;
      if (!dialog.open) {
        return;
      }
      dialog.close();
    });
  }

  onQuery(value: string): void {
    this.query.set(value);
    this.activeIndex.set(0);
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  onDialogClick(event: MouseEvent): void {
    if (event.target !== this.dialog().nativeElement) {
      return;
    }
    this.dismissed.emit();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.move(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.move(-1);
      return;
    }
    if (event.key !== 'Enter') {
      return;
    }
    const hits = this.results();
    if (hits.length === 0) {
      return;
    }
    event.preventDefault();
    this.openHit(hits[this.safeIndex()]);
  }

  openHit(hit: DocsSearchHit): void {
    void this.router.navigateByUrl(hit.route);
    this.dismissed.emit();
  }

  move(step: number): void {
    const count = this.results().length;
    if (count === 0) {
      return;
    }
    const next = this.safeIndex() + step;
    if (next < 0) {
      this.activeIndex.set(count - 1);
    } else if (next >= count) {
      this.activeIndex.set(0);
    } else {
      this.activeIndex.set(next);
    }
    const button = this.optionButtons()[this.safeIndex()];
    if (button === undefined) {
      return;
    }
    button.nativeElement.scrollIntoView({ block: 'nearest' });
  }
}
