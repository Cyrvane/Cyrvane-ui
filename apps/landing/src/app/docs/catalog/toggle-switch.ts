import type { ComponentDoc } from './types';
import { toggleSwitchApi, toggleSwitchEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'toggle-switch',
  name: 'Toggle Switch',
  category: 'form',
  descriptionKey: 'components.toggle-switch.description',
  importStatement: `import { CyrToggleSwitchComponent } from '@cyrvane/ui';`,
  selector: 'cyr-toggle-switch',
  usageHtml: `<cyr-toggle-switch [(value)]="enabled" label="Notifications" />`,
  api: toggleSwitchApi,
  emitters: toggleSwitchEmitters,
  templates: [
    { name: 'handle', type: 'TemplateRef<ToggleSwitchHandleTemplateContext>', descriptionKey: 'components.toggle-switch.templates.handle' },
  ],
  interfaces: [
    {
      name: 'ToggleSwitchHandleTemplateContext',
      descriptionKey: 'components.toggle-switch.interfaces.handleContext.description',
      props: [
        { name: 'checked', type: 'boolean', descriptionKey: 'components.toggle-switch.interfaces.handleContext.checked' },
      ],
    },
    {
      name: 'ToggleSwitchChangeEvent',
      descriptionKey: 'components.toggle-switch.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.toggle-switch.interfaces.changeEvent.originalEvent' },
        { name: 'checked', type: 'TValue', descriptionKey: 'components.toggle-switch.interfaces.changeEvent.checked' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-toggle-switch [(value)]="notifications" label="Notifications" />`,
      usageTs: `readonly notifications = signal(true);`,
      keyboard: [],
    },
    {
      id: 'values',
      titleKey: 'components.toggle-switch.examples.values.title',
      descriptionKey: 'components.toggle-switch.examples.values.description',
      usageHtml: `<cyr-toggle-switch [(value)]="theme" label="Dark theme" trueValue="dark" falseValue="light" />`,
      usageTs: `readonly theme = signal<'dark' | 'light'>('light');`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.toggle-switch.examples.template.title',
      descriptionKey: 'components.toggle-switch.examples.template.description',
      usageHtml: `<cyr-toggle-switch [(value)]="darkMode" label="Dark mode">
  <ng-template #handle let-checked="checked">
    <cyr-builtin-icon [fallback]="checked ? 'check' : 'times'" sizeClass="size-3" />
  </ng-template>
</cyr-toggle-switch>`,
      usageTs: `readonly darkMode = signal(false);`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.toggle-switch.examples.readonly.title',
      descriptionKey: 'components.toggle-switch.examples.readonly.description',
      usageHtml: `<cyr-toggle-switch [value]="true" label="Two-factor authentication" readonly />`,
      keyboard: [],
    },
    {
      id: 'controlled',
      titleKey: 'components.toggle-switch.examples.controlled.title',
      descriptionKey: 'components.toggle-switch.examples.controlled.description',
      usageHtml: `<div class="flex flex-col gap-4">
  <cyr-toggle-switch
    controlled
    [value]="airplaneMode()"
    label="Airplane mode"
    (onChange)="setAirplaneMode($event.checked)"
  />
  <cyr-toggle-switch
    controlled
    [value]="wifi()"
    label="Wi-Fi"
    [helpText]="airplaneMode() ? 'Turn off airplane mode to use Wi-Fi.' : ''"
    (onChange)="setWifi($event.checked)"
  />
</div>`,
      usageTs: `readonly airplaneMode = signal(false);
readonly wifi = signal(true);

setAirplaneMode(on: boolean): void {
  this.airplaneMode.set(on);
  if (on) {
    this.wifi.set(false);
  }
}

setWifi(on: boolean): void {
  if (!this.airplaneMode()) {
    this.wifi.set(on);
  }
}`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.shared.examples.size.title',
      descriptionKey: 'components.shared.examples.size.description',
      usageHtml: `<cyr-toggle-switch size="small" label="Small" />
<cyr-toggle-switch label="Normal" />
<cyr-toggle-switch size="large" label="Large" />`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-toggle-switch invalid invalidText="You must accept the terms." label="Accept terms" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-toggle-switch disabled label="Notifications" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-toggle-switch label="Notifications" helpText="We only send important updates." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.toggle-switch.accessibility.screenReader',
    snippet: `<cyr-toggle-switch label="Notifications" />

<span id="notif">Notifications</span>
<cyr-toggle-switch ariaLabelledBy="notif" />

<cyr-toggle-switch ariaLabel="Notifications" />`,
    keyboardTitleKey: 'components.toggle-switch.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.toggle-switch.accessibility.tab' },
      { key: 'space', descriptionKey: 'components.toggle-switch.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
