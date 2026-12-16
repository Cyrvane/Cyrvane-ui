import { Component, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucidePause, LucidePlay } from '@lucide/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrButtonComponent } from '@cyrvane/ui';
import { BLOCK_GROUPS, BLOCK_PAGES } from '../../docs/blocks/block-index';
import { BLOCK_PAGE_SLUGS, pageTextKey } from '../../docs/blocks/block-nav';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { DOCS_NAV } from '../../docs/docs-nav';
import { A11yShowcaseComponent } from './a11y-showcase.component';
import { BrandGridComponent } from '../../shared/brand-grid/brand-grid.component';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';

interface HomeStat {
  readonly value: string;
  readonly label: string;
}

/** A page of blocks shown in the moving rows of the home. */
interface HomeBlock {
  readonly page: string;
  readonly nameKey: string;
  readonly variants: number;
  /** Name of its category, shown when the page has a single block. */
  readonly categoryKey: string;
}

/**
 * The pages of blocks that show the range of the catalog, split in two rows. Their names, counts and
 * pictures come from the index of blocks.
 */
const FEATURED_BLOCKS: readonly (readonly string[])[] = [
  ['ai-chat', 'dashboard', 'kanban', 'store-admin', 'product-detail', 'app-shell'],
  ['scheduling', 'rich-text-editor', 'data-table', 'invoices', 'settings', 'support-inbox'],
];

function categoryOf(page: string): string {
  for (const group of BLOCK_GROUPS) {
    const category = group.categories.find((item) => item.blocks.includes(page));
    if (category) {
      return category.id;
    }
  }
  return '';
}

interface HomeArea {
  readonly id: string;
  readonly labelKey: string;
  readonly count: number;
  readonly link: string;
  /** A few component names, as a preview of the category. */
  readonly sample: string;
}

@Component({
  selector: 'app-home-page',
  imports: [NgOptimizedImage, RouterLink, TranslocoPipe, LucidePause, LucidePlay, SiteHeaderComponent, CyrButtonComponent, A11yShowcaseComponent, BrandGridComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
})
export class HomePage {
  /** The area under the pointer or focus, for the frame that glides between areas. */
  protected readonly hover = signal<{ x: number; y: number; w: number; h: number } | null>(null);

  /** Moves the frame over an area, covering the lines around it. */
  protected track(event: Event): void {
    const cell = event.currentTarget as HTMLElement;
    this.hover.set({ x: cell.offsetLeft - 1, y: cell.offsetTop - 1, w: cell.offsetWidth + 2, h: cell.offsetHeight + 2 });
  }

  /** Whether the moving rows of blocks are stopped by their button. */
  protected readonly paused = signal(false);

  protected readonly blockPages = BLOCK_PAGE_SLUGS.length;

  /** Each row of blocks; the template draws it twice so the loop has no seam. */
  protected readonly blockRows: readonly (readonly HomeBlock[])[] = FEATURED_BLOCKS.map((row) =>
    row
      .filter((page) => BLOCK_PAGES[page])
      .map((page) => ({
        page,
        nameKey: `${pageTextKey(page)}.name`,
        variants: BLOCK_PAGES[page].variants.length,
        categoryKey: `blocks.categories.${categoryOf(page)}.name`,
      })),
  );

  /**
   * The rows stop while a card has focus, but it may stand at an edge, where the rows fade out. Its row
   * is nudged just enough to show the whole card and its focus ring.
   */
  protected reveal(event: FocusEvent, reel: HTMLElement): void {
    const card = (event.target as HTMLElement).closest('a');
    const row = card?.closest<HTMLElement>('.reel__row');
    // Without motion the rows scroll by hand, and the browser brings the card into view itself.
    if (!card || !row || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const box = reel.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    const margin = box.width * 0.1;
    const offset = rect.left < box.left + margin ? box.left + margin - rect.left : rect.right > box.right - margin ? box.right - margin - rect.right : 0;
    if (offset !== 0) {
      row.style.translate = `${(parseFloat(row.style.translate) || 0) + offset}px`;
    }
  }

  /** When focus leaves the rows, they go back to where the loop has them. */
  protected settle(event: FocusEvent, reel: HTMLElement): void {
    if (!reel.contains(event.relatedTarget as Node | null)) {
      reel.querySelectorAll<HTMLElement>('.reel__row').forEach((row) => (row.style.translate = ''));
    }
  }

  protected preview(page: string, scheme: 'light' | 'dark'): string {
    return `/images/blocks/${page}-${scheme}.jpg`;
  }

  protected readonly stats: readonly HomeStat[] = [
    { value: String(COMPONENT_INDEX.length), label: 'home.stats.components' },
    { value: 'AA', label: 'home.stats.wcag' },
    { value: '22', label: 'home.stats.angular' },
    { value: 'MCP', label: 'home.stats.mcp' },
  ];

  /** Every component category, in the order of the docs nav. */
  protected readonly areas: readonly HomeArea[] = DOCS_NAV.filter((category) => category.id !== 'guides').map(
    (category) => ({
      id: category.id,
      labelKey: category.labelKey,
      count: category.links.length,
      link: `/categories/${category.id}`,
      sample: category.links
        .slice(0, 3)
        .map((link) => COMPONENT_INDEX.find((item) => item.slug === link.slug)?.name ?? link.slug)
        .join(' · '),
    }),
  );
}
