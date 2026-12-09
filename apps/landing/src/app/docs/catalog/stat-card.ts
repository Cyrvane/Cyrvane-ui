import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'stat-card',
  name: 'Stat Card',
  category: 'data',
  descriptionKey: 'components.stat-card.description',
  importStatement: `import { CyrStatCardComponent } from '@cyrvane/ui';`,
  selector: 'cyr-stat-card',
  usageHtml: `<cyr-stat-card label="Revenue" value="$48,200" [change]="12.4" changeLabel="vs last month" />`,
  api: [
    { name: 'label', type: `string`, defaultValue: `—`, descriptionKey: 'components.stat-card.api.label' },
    { name: 'value', type: `string | number`, defaultValue: `—`, descriptionKey: 'components.stat-card.api.value' },
    { name: 'change', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.stat-card.api.change' },
    { name: 'changeLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.stat-card.api.changeLabel' },
    { name: 'positiveIsGood', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.stat-card.api.positiveIsGood' },
    { name: 'trendLabels', type: `Record<CyrStatTrend, string>`, defaultValue: `{ up: 'Increase', down: 'Decrease', flat: 'No change' }`, descriptionKey: 'components.stat-card.api.trendLabels' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.stat-card.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.stat-card.examples.basic.title',
      descriptionKey: 'components.stat-card.examples.basic.description',
      usageHtml: `<cyr-stat-card class="max-w-xs" label="Revenue" value="$48,200" [change]="12.4" changeLabel="vs last month" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrStatCardComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-stat-card-basic-example',
  imports: [CyrStatCardComponent],
  templateUrl: './stat-card-basic-example.html',
})
export class StatCardBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'grid',
      titleKey: 'components.stat-card.examples.grid.title',
      descriptionKey: 'components.stat-card.examples.grid.description',
      usageHtml: `<div class="grid gap-3 sm:grid-cols-3">
  <cyr-stat-card label="Active users" value="2,310" [change]="4.1" changeLabel="this week" />
  <cyr-stat-card label="Errors" value="37" [change]="18" [positiveIsGood]="false" changeLabel="this week" />
  <cyr-stat-card label="Uptime" value="99.9%" [change]="0" changeLabel="this week" />
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrStatCardComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-stat-card-grid-example',
  imports: [CyrStatCardComponent],
  templateUrl: './stat-card-grid-example.html',
})
export class StatCardGridExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.stat-card.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
