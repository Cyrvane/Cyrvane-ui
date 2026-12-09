import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tabs',
  name: 'Tabs',
  category: 'navigation',
  descriptionKey: 'components.tabs.description',
  importStatement: `import { CyrTabsComponent, CyrTabComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tabs',
  usageHtml: `<cyr-tabs [(selected)]="tab">
  <cyr-tab header="Account">...</cyr-tab>
</cyr-tabs>`,
  api: [
    { name: 'selected', type: `number`, defaultValue: `0`, descriptionKey: 'components.tabs.api.selected' },
    { name: 'variant', type: `'underline' | 'pills'`, defaultValue: `'underline'`, descriptionKey: 'components.tabs.api.variant' },
    { name: 'activation', type: `'automatic' | 'manual'`, defaultValue: `'automatic'`, descriptionKey: 'components.tabs.api.activation' },
    { name: 'lazy', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.tabs.api.lazy' },
    { name: 'fluid', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tabs.api.fluid' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tabs.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tabs.api.ariaLabelledBy' },
  ],
  templates: [
    { name: 'header', type: 'TemplateRef<CyrTabHeaderContext>', descriptionKey: 'components.tabs.templates.header' },
  ],
  interfaces: [
    {
      name: 'CyrTabComponent',
      descriptionKey: 'components.tabs.interfaces.tab.description',
      props: [
        { name: 'header', type: `string | undefined`, descriptionKey: 'components.tabs.interfaces.tab.header' },
        { name: 'icon', type: `string | undefined`, descriptionKey: 'components.tabs.interfaces.tab.icon' },
        { name: 'disabled', type: `boolean`, descriptionKey: 'components.tabs.interfaces.tab.disabled' },
      ],
    },
    {
      name: 'CyrTabHeaderContext',
      descriptionKey: 'components.tabs.interfaces.context.description',
      props: [
        { name: '$implicit', type: `boolean`, descriptionKey: 'components.tabs.interfaces.context.implicit' },
        { name: 'index', type: `number`, descriptionKey: 'components.tabs.interfaces.context.index' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tabs.examples.basic.title',
      descriptionKey: 'components.tabs.examples.basic.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" ariaLabel="Settings">
  <cyr-tab header="Account">
    <p>Name, email and profile picture.</p>
  </cyr-tab>
  <cyr-tab header="Security">
    <p>Password and two-step verification.</p>
  </cyr-tab>
  <cyr-tab header="Notifications">
    <p>Choose which emails you receive.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'pills',
      titleKey: 'components.tabs.examples.pills.title',
      descriptionKey: 'components.tabs.examples.pills.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" variant="pills" ariaLabel="Settings">
  <cyr-tab header="Account">
    <p>Name, email and profile picture.</p>
  </cyr-tab>
  <cyr-tab header="Security">
    <p>Password and two-step verification.</p>
  </cyr-tab>
  <cyr-tab header="Notifications">
    <p>Choose which emails you receive.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'icons',
      titleKey: 'components.tabs.examples.icons.title',
      descriptionKey: 'components.tabs.examples.icons.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" fluid ariaLabel="Places">
  <cyr-tab header="Home" icon="home">
    <p>Your saved places.</p>
  </cyr-tab>
  <cyr-tab header="Map" icon="map">
    <p>Places near you.</p>
  </cyr-tab>
  <cyr-tab header="Favorites" icon="star">
    <p>Places you marked as favorite.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.tabs.examples.disabled.title',
      descriptionKey: 'components.tabs.examples.disabled.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" ariaLabel="Settings">
  <cyr-tab header="Account">
    <p>Name, email and profile picture.</p>
  </cyr-tab>
  <cyr-tab header="Security">
    <p>Password and two-step verification.</p>
  </cyr-tab>
  <cyr-tab header="Notifications" disabled>
    <p>Choose which emails you receive.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'manual',
      titleKey: 'components.tabs.examples.manual.title',
      descriptionKey: 'components.tabs.examples.manual.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" activation="manual" ariaLabel="Settings">
  <cyr-tab header="Account">
    <p>Name, email and profile picture.</p>
  </cyr-tab>
  <cyr-tab header="Security">
    <p>Password and two-step verification.</p>
  </cyr-tab>
  <cyr-tab header="Notifications">
    <p>Choose which emails you receive.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.tabs.examples.template.title',
      descriptionKey: 'components.tabs.examples.template.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" ariaLabel="Inbox">
  <cyr-tab>
    <ng-template #header let-active>
      Inbox
      <cyr-badge value="4" [severity]="active ? 'primary' : 'secondary'" size="sm" />
    </ng-template>
    <p>Four unread messages.</p>
  </cyr-tab>
  <cyr-tab header="Archive">
    <p>Archived messages.</p>
  </cyr-tab>
</cyr-tabs>`,
      keyboard: [],
    },
    {
      id: 'scrollable',
      titleKey: 'components.tabs.examples.scrollable.title',
      descriptionKey: 'components.tabs.examples.scrollable.description',
      usageHtml: `<cyr-tabs [(selected)]="tab" ariaLabel="Months">
  @for (month of months; track month) {
    <cyr-tab [header]="month">
      <p>Report for {{ month }}.</p>
    </cyr-tab>
  }
</cyr-tabs>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tabs.accessibility.screenReader',
    snippet: `<h2 id="settings-title">Settings</h2>
<cyr-tabs [(selected)]="tab" ariaLabelledBy="settings-title">
  <cyr-tab header="Account">...</cyr-tab>
</cyr-tabs>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.tabs.accessibility.tab' },
      { key: 'right arrow', descriptionKey: 'components.tabs.accessibility.right' },
      { key: 'left arrow', descriptionKey: 'components.tabs.accessibility.left' },
      { key: 'home', descriptionKey: 'components.tabs.accessibility.home' },
      { key: 'end', descriptionKey: 'components.tabs.accessibility.end' },
      { key: 'enter', descriptionKey: 'components.tabs.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.tabs.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
