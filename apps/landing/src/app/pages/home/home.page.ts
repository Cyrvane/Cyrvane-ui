import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrButtonComponent } from '@cyrvane/ui';
import { COMPONENT_INDEX } from '../../docs/component-index';
import { DOCS_NAV } from '../../docs/docs-nav';
import { A11yShowcaseComponent } from './a11y-showcase.component';
import { BrandGridComponent } from '../../shared/brand-grid/brand-grid.component';
import { SiteHeaderComponent } from '../../shared/site-header/site-header.component';

interface HomeStat {
  readonly value: string;
  readonly label: string;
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
  imports: [RouterLink, TranslocoPipe, SiteHeaderComponent, CyrButtonComponent, A11yShowcaseComponent, BrandGridComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
})
export class HomePage {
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
