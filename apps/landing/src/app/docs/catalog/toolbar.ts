import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'toolbar',
  name: 'Toolbar',
  category: 'layout',
  descriptionKey: 'components.toolbar.description',
  importStatement: `import { CyrToolbarComponent } from '@cyrvane/ui';`,
  selector: 'cyr-toolbar',
  usageHtml: `<cyr-toolbar ariaLabel="Document">
  <cyr-button cyrToolbarStart label="New" />
</cyr-toolbar>`,
  api: [
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.toolbar.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.toolbar.api.ariaLabelledBy' },
    { name: 'variant', type: `'bordered' | 'plain'`, defaultValue: `'bordered'`, descriptionKey: 'components.toolbar.api.variant' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.toolbar.examples.basic.title',
      descriptionKey: 'components.toolbar.examples.basic.description',
      usageHtml: `<cyr-toolbar ariaLabel="Document actions">
  <div cyrToolbarStart class="flex gap-2">
    <cyr-button label="New" icon="plus" />
    <cyr-button label="Refresh" icon="refresh" variant="outline" />
  </div>
  <div cyrToolbarEnd class="flex gap-2">
    <cyr-button icon="search" variant="ghost" ariaLabel="Search" />
    <cyr-button icon="trash" variant="ghost" severity="danger" ariaLabel="Delete" />
  </div>
</cyr-toolbar>`,
      keyboard: [],
    },
    {
      id: 'center',
      titleKey: 'components.toolbar.examples.center.title',
      descriptionKey: 'components.toolbar.examples.center.description',
      usageHtml: `<cyr-toolbar ariaLabel="Player">
  <span cyrToolbarStart class="text-sm font-medium">Track 4</span>
  <div cyrToolbarCenter class="flex gap-1">
    <cyr-button icon="chevrons-left" variant="ghost" ariaLabel="Previous" />
    <cyr-button icon="play" ariaLabel="Play" />
    <cyr-button icon="chevrons-right" variant="ghost" ariaLabel="Next" />
  </div>
  <span cyrToolbarEnd class="text-sm text-muted-foreground">3:42</span>
</cyr-toolbar>`,
      keyboard: [],
    },
    {
      id: 'search',
      titleKey: 'components.toolbar.examples.search.title',
      descriptionKey: 'components.toolbar.examples.search.description',
      usageHtml: `<cyr-toolbar ariaLabel="Products">
  <cyr-input-text cyrToolbarStart label="Search products" placeholder="Search" />
  <div cyrToolbarEnd class="flex gap-2">
    <cyr-button label="Filters" variant="outline" />
    <cyr-button label="Export" />
  </div>
</cyr-toolbar>`,
      keyboard: [],
    },
    {
      id: 'plain',
      titleKey: 'components.toolbar.examples.plain.title',
      descriptionKey: 'components.toolbar.examples.plain.description',
      usageHtml: `<cyr-toolbar ariaLabel="Text format" variant="plain">
  <div cyrToolbarStart class="flex gap-1">
    <cyr-button label="Bold" variant="ghost" size="sm" />
    <cyr-button label="Italic" variant="ghost" size="sm" />
    <cyr-button label="Underline" variant="ghost" size="sm" />
  </div>
</cyr-toolbar>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.toolbar.accessibility.screenReader',
    snippet: `<cyr-toolbar ariaLabel="Document actions">
  <cyr-button cyrToolbarStart icon="trash" ariaLabel="Delete" />
</cyr-toolbar>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.toolbar.accessibility.tab' },
      { key: 'right arrow', descriptionKey: 'components.toolbar.accessibility.right' },
      { key: 'left arrow', descriptionKey: 'components.toolbar.accessibility.left' },
      { key: 'home', descriptionKey: 'components.toolbar.accessibility.home' },
      { key: 'end', descriptionKey: 'components.toolbar.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
