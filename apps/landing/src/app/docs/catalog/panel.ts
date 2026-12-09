import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'panel',
  name: 'Panel',
  category: 'layout',
  descriptionKey: 'components.panel.description',
  importStatement: `import { CyrPanelComponent } from '@cyrvane/ui';`,
  selector: 'cyr-panel',
  usageHtml: `<cyr-panel header="Settings" toggleable>Content</cyr-panel>`,
  api: [
    { name: 'header', type: `string`, defaultValue: `—`, descriptionKey: 'components.panel.api.header' },
    { name: 'headingLevel', type: `number`, defaultValue: `3`, descriptionKey: 'components.panel.api.headingLevel' },
    { name: 'toggleable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.panel.api.toggleable' },
    { name: 'collapsed', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.panel.api.collapsed' },
    { name: 'toggleAriaLabel', type: `string`, defaultValue: `'Toggle {header}'`, descriptionKey: 'components.panel.api.toggleAriaLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.panel.api.class' },
    { name: 'contentClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.panel.api.contentClass' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.panel.examples.basic.title',
      descriptionKey: 'components.panel.examples.basic.description',
      usageHtml: `<cyr-panel header="Shipping">
  Orders placed before noon leave the warehouse the same day.
</cyr-panel>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPanelComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-panel-basic-example',
  imports: [CyrPanelComponent],
  templateUrl: './panel-basic-example.html',
})
export class PanelBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'toggleable',
      titleKey: 'components.panel.examples.toggleable.title',
      descriptionKey: 'components.panel.examples.toggleable.description',
      usageHtml: `<cyr-panel header="Advanced options" toggleable [(collapsed)]="collapsed">
  Cache size, retry count and the timeout of each request.
</cyr-panel>
<p class="mt-2 text-sm text-muted-foreground">Collapsed: {{ collapsed() }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrPanelComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-panel-toggleable-example',
  imports: [CyrPanelComponent],
  templateUrl: './panel-toggleable-example.html',
})
export class PanelToggleableExample {
  readonly collapsed = signal(true);
}
`,
      keyboard: [],
    },
    {
      id: 'actions',
      titleKey: 'components.panel.examples.actions.title',
      descriptionKey: 'components.panel.examples.actions.description',
      usageHtml: `<cyr-panel header="Team members">
  <cyr-button cyrPanelActions label="Invite" size="small" outlined />
  Five people can edit this project.
  <div cyrPanelFooter class="text-sm text-muted-foreground">Last change two hours ago.</div>
</cyr-panel>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrPanelComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-panel-actions-example',
  imports: [CyrPanelComponent, CyrButtonComponent],
  templateUrl: './panel-actions-example.html',
})
export class PanelActionsExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.panel.accessibility.screenReader',
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.panel.accessibility.enter' },
      { key: 'Space', descriptionKey: 'components.panel.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
