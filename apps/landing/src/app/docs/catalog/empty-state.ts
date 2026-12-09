import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'empty-state',
  name: 'Empty State',
  category: 'feedback',
  descriptionKey: 'components.empty-state.description',
  importStatement: `import { CyrEmptyStateComponent } from '@cyrvane/ui';`,
  selector: 'cyr-empty-state',
  usageHtml: `<cyr-empty-state header="No projects yet" description="Create a project to start." />`,
  api: [
    { name: 'header', type: `string`, defaultValue: `—`, descriptionKey: 'components.empty-state.api.header' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.empty-state.api.description' },
    { name: 'icon', type: `BuiltinIconKind | undefined`, defaultValue: `'folder'`, descriptionKey: 'components.empty-state.api.icon' },
    { name: 'headingLevel', type: `number`, defaultValue: `3`, descriptionKey: 'components.empty-state.api.headingLevel' },
    { name: 'size', type: `'sm' | 'md'`, defaultValue: `'md'`, descriptionKey: 'components.empty-state.api.size' },
    { name: 'bordered', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.empty-state.api.bordered' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.empty-state.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.empty-state.examples.basic.title',
      descriptionKey: 'components.empty-state.examples.basic.description',
      usageHtml: `<cyr-empty-state bordered header="No projects yet" description="Projects group your files and the people who work on them.">
  <cyr-button cyrEmptyStateActions label="Create project" icon="plus" />
</cyr-empty-state>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrEmptyStateComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-empty-state-basic-example',
  imports: [CyrEmptyStateComponent, CyrButtonComponent],
  templateUrl: './empty-state-basic-example.html',
})
export class EmptyStateBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'search',
      titleKey: 'components.empty-state.examples.search.title',
      descriptionKey: 'components.empty-state.examples.search.description',
      usageHtml: `<cyr-empty-state size="sm" icon="search" header="No matches" description="Try other words or clear the filters.">
  <cyr-button cyrEmptyStateActions label="Clear filters" outlined />
</cyr-empty-state>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrEmptyStateComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-empty-state-search-example',
  imports: [CyrEmptyStateComponent, CyrButtonComponent],
  templateUrl: './empty-state-search-example.html',
})
export class EmptyStateSearchExample {}
`,
      keyboard: [],
    },
    {
      id: 'custom-icon',
      titleKey: 'components.empty-state.examples.custom-icon.title',
      descriptionKey: 'components.empty-state.examples.custom-icon.description',
      usageHtml: `<cyr-empty-state [icon]="undefined" header="Inbox zero" description="You answered every message.">
  <span cyrEmptyStateIcon class="text-2xl">✓</span>
</cyr-empty-state>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrEmptyStateComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-empty-state-custom-icon-example',
  imports: [CyrEmptyStateComponent],
  templateUrl: './empty-state-custom-icon-example.html',
})
export class EmptyStateCustomIconExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.empty-state.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
