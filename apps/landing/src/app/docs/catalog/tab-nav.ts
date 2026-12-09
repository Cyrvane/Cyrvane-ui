import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tab-nav',
  name: 'Tab Nav',
  category: 'navigation',
  descriptionKey: 'components.tab-nav.description',
  importStatement: `import { CyrTabNavComponent, CyrTabNavLinkDirective } from '@cyrvane/ui';`,
  selector: 'cyr-tab-nav, a[cyrTabNavLink]',
  usageHtml: `<cyr-tab-nav ariaLabel="Project">
  <a cyrTabNavLink routerLink="overview" routerLinkActive #overview="routerLinkActive" [active]="overview.isActive">Overview</a>
</cyr-tab-nav>`,
  api: [
    { name: 'ariaLabel', type: `string`, defaultValue: `—`, descriptionKey: 'components.tab-nav.api.ariaLabel' },
    { name: 'variant', type: `'underline' | 'pills'`, defaultValue: `'underline'`, descriptionKey: 'components.tab-nav.api.variant' },
    { name: 'fluid', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tab-nav.api.fluid' },
    { name: 'active', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tab-nav.api.active' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tab-nav.api.disabled' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tab-nav.examples.basic.title',
      descriptionKey: 'components.tab-nav.examples.basic.description',
      usageHtml: `<cyr-tab-nav ariaLabel="Project sections">
  @for (tab of tabs; track tab) {
    <a cyrTabNavLink [href]="'#' + tab" [active]="current() === tab" (click)="$event.preventDefault(); current.set(tab)">{{ tab }}</a>
  }
</cyr-tab-nav>
<p class="m-0 mt-3 text-sm text-muted-foreground">Showing {{ current() }}.</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrTabNavComponent, CyrTabNavLinkDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-tab-nav-basic-example',
  imports: [CyrTabNavComponent, CyrTabNavLinkDirective],
  templateUrl: './tab-nav-basic-example.html',
})
export class TabNavBasicExample {
  readonly tabs = ['Overview', 'Activity', 'Settings'];
  readonly current = signal('Overview');
}
`,
      keyboard: [],
    },
    {
      id: 'pills',
      titleKey: 'components.tab-nav.examples.pills.title',
      descriptionKey: 'components.tab-nav.examples.pills.description',
      usageHtml: `<cyr-tab-nav ariaLabel="Report period" variant="pills">
  @for (tab of tabs; track tab) {
    <a cyrTabNavLink [href]="'#' + tab" [active]="current() === tab" [disabled]="tab === 'Year'" (click)="$event.preventDefault(); current.set(tab)">{{ tab }}</a>
  }
</cyr-tab-nav>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrTabNavComponent, CyrTabNavLinkDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-tab-nav-pills-example',
  imports: [CyrTabNavComponent, CyrTabNavLinkDirective],
  templateUrl: './tab-nav-pills-example.html',
})
export class TabNavPillsExample {
  readonly tabs = ['Day', 'Week', 'Month', 'Year'];
  readonly current = signal('Week');
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tab-nav.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
