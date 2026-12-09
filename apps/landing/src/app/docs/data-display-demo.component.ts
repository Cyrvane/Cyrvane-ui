// Live examples of the layout pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrButtonComponent,
  CyrAspectRatioComponent,
  CyrDescriptionListComponent,
  CyrEmptyStateComponent,
  CyrScrollAreaComponent,
  CyrStatCardComponent,
  type CyrDescriptionItem,
} from '@cyrvane/ui';

@Component({
  selector: 'app-scroll-area-basic-demo',
  imports: [CyrScrollAreaComponent],
  template: `
    <cyr-scroll-area class="max-w-sm border border-border p-3" maxHeight="180px" label="Release history">
      @for (version of versions; track version) {
        <p class="m-0 border-b border-border py-2 text-sm">Version {{ version }}: fixes and small improvements.</p>
      }
    </cyr-scroll-area>
  `,
})
export class ScrollAreaBasicDemo {
  readonly versions = ['3.4', '3.3', '3.2', '3.1', '3.0', '2.9', '2.8', '2.7'];
}

@Component({
  selector: 'app-scroll-area-horizontal-demo',
  imports: [CyrScrollAreaComponent],
  template: `
    <cyr-scroll-area orientation="horizontal" label="Color swatches" class="max-w-md">
      <div class="flex w-max gap-3 p-1">
        @for (color of colors; track color) {
          <div class="h-20 w-28 shrink-0 rounded-md" [style.background]="color"></div>
        }
      </div>
    </cyr-scroll-area>
  `,
})
export class ScrollAreaHorizontalDemo {
  readonly colors = ['#0f766e', '#1d4ed8', '#7e22ce', '#be185d', '#b45309', '#15803d', '#475569', '#9f1239'];
}

@Component({
  selector: 'app-scroll-area-demo',
  imports: [ScrollAreaBasicDemo, ScrollAreaHorizontalDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('horizontal') {
        <app-scroll-area-horizontal-demo />
      }
      @default {
        <app-scroll-area-basic-demo />
      }
    }
  `,
})
export class ScrollAreaDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-aspect-ratio-basic-demo',
  imports: [CyrAspectRatioComponent],
  template: `
    <cyr-aspect-ratio ratio="16:9" class="max-w-md rounded-md">
      <div class="flex items-center justify-center bg-gradient-to-br from-indigo-700 to-teal-700 text-sm text-white">16:9</div>
    </cyr-aspect-ratio>
  `,
})
export class AspectRatioBasicDemo {}

@Component({
  selector: 'app-aspect-ratio-ratios-demo',
  imports: [CyrAspectRatioComponent],
  template: `
    <div class="grid max-w-lg grid-cols-3 gap-3">
      @for (ratio of ratios; track ratio) {
        <cyr-aspect-ratio [ratio]="ratio" class="rounded-md">
          <div class="flex items-center justify-center bg-muted text-sm">{{ ratio }}</div>
        </cyr-aspect-ratio>
      }
    </div>
  `,
})
export class AspectRatioRatiosDemo {
  readonly ratios = ['1:1', '4:3', '3:4'];
}

@Component({
  selector: 'app-aspect-ratio-demo',
  imports: [AspectRatioBasicDemo, AspectRatioRatiosDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('ratios') {
        <app-aspect-ratio-ratios-demo />
      }
      @default {
        <app-aspect-ratio-basic-demo />
      }
    }
  `,
})
export class AspectRatioDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-empty-state-basic-demo',
  imports: [CyrEmptyStateComponent, CyrButtonComponent],
  template: `
    <cyr-empty-state bordered header="No projects yet" description="Projects group your files and the people who work on them.">
      <cyr-button cyrEmptyStateActions label="Create project" icon="plus" />
    </cyr-empty-state>
  `,
})
export class EmptyStateBasicDemo {}

@Component({
  selector: 'app-empty-state-search-demo',
  imports: [CyrEmptyStateComponent, CyrButtonComponent],
  template: `
    <cyr-empty-state size="sm" icon="search" header="No matches" description="Try other words or clear the filters.">
      <cyr-button cyrEmptyStateActions label="Clear filters" outlined />
    </cyr-empty-state>
  `,
})
export class EmptyStateSearchDemo {}

@Component({
  selector: 'app-empty-state-custom-icon-demo',
  imports: [CyrEmptyStateComponent],
  template: `
    <cyr-empty-state [icon]="undefined" header="Inbox zero" description="You answered every message.">
      <span cyrEmptyStateIcon class="text-2xl">✓</span>
    </cyr-empty-state>
  `,
})
export class EmptyStateCustomIconDemo {}

@Component({
  selector: 'app-empty-state-demo',
  imports: [EmptyStateBasicDemo, EmptyStateSearchDemo, EmptyStateCustomIconDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('search') {
        <app-empty-state-search-demo />
      }
      @case ('custom-icon') {
        <app-empty-state-custom-icon-demo />
      }
      @default {
        <app-empty-state-basic-demo />
      }
    }
  `,
})
export class EmptyStateDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-description-list-basic-demo',
  imports: [CyrDescriptionListComponent],
  template: `
    <cyr-description-list class="max-w-sm" [items]="order" />
  `,
})
export class DescriptionListBasicDemo {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}

@Component({
  selector: 'app-description-list-horizontal-demo',
  imports: [CyrDescriptionListComponent],
  template: `
    <cyr-description-list layout="horizontal" [items]="order" />
  `,
})
export class DescriptionListHorizontalDemo {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}

@Component({
  selector: 'app-description-list-grid-demo',
  imports: [CyrDescriptionListComponent],
  template: `
    <cyr-description-list layout="grid" [columns]="3" [items]="order">
      <ng-template #description let-item>
        <span [class.font-semibold]="item.term === 'Total'">{{ item.description }}</span>
      </ng-template>
    </cyr-description-list>
  `,
})
export class DescriptionListGridDemo {
  readonly order: CyrDescriptionItem[] = [
    { term: 'Order', description: '#48213' },
    { term: 'Customer', description: 'Lucia Romero' },
    { term: 'Status', description: 'Shipped' },
    { term: 'Total', description: '$184.50' },
  ];
}

@Component({
  selector: 'app-description-list-demo',
  imports: [DescriptionListBasicDemo, DescriptionListHorizontalDemo, DescriptionListGridDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('horizontal') {
        <app-description-list-horizontal-demo />
      }
      @case ('grid') {
        <app-description-list-grid-demo />
      }
      @default {
        <app-description-list-basic-demo />
      }
    }
  `,
})
export class DescriptionListDemoComponent {
  readonly example = input('preview');
}

@Component({
  selector: 'app-stat-card-basic-demo',
  imports: [CyrStatCardComponent],
  template: `
    <cyr-stat-card class="max-w-xs" label="Revenue" value="$48,200" [change]="12.4" changeLabel="vs last month" />
  `,
})
export class StatCardBasicDemo {}

@Component({
  selector: 'app-stat-card-grid-demo',
  imports: [CyrStatCardComponent],
  template: `
    <div class="grid gap-3 sm:grid-cols-3">
      <cyr-stat-card label="Active users" value="2,310" [change]="4.1" changeLabel="this week" />
      <cyr-stat-card label="Errors" value="37" [change]="18" [positiveIsGood]="false" changeLabel="this week" />
      <cyr-stat-card label="Uptime" value="99.9%" [change]="0" changeLabel="this week" />
    </div>
  `,
})
export class StatCardGridDemo {}

@Component({
  selector: 'app-stat-card-demo',
  imports: [StatCardBasicDemo, StatCardGridDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('grid') {
        <app-stat-card-grid-demo />
      }
      @default {
        <app-stat-card-basic-demo />
      }
    }
  `,
})
export class StatCardDemoComponent {
  readonly example = input('preview');
}
