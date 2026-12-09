import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'alert',
  name: 'Alert',
  category: 'feedback',
  descriptionKey: 'components.alert.description',
  importStatement: `import { CyrAlertComponent } from '@cyrvane/ui';`,
  selector: 'cyr-alert',
  usageHtml: `<cyr-alert severity="warn" header="Payment due" description="Your plan renews in 3 days." />`,
  api: [
    { name: 'header', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.alert.api.header' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.alert.api.description' },
    { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, defaultValue: `'info'`, descriptionKey: 'components.alert.api.severity' },
    { name: 'variant', type: `'soft' | 'accent'`, defaultValue: `'soft'`, descriptionKey: 'components.alert.api.variant' },
    { name: 'icon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.alert.api.icon' },
    { name: 'headingLevel', type: `number`, defaultValue: `3`, descriptionKey: 'components.alert.api.headingLevel' },
    { name: 'closable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.alert.api.closable' },
    { name: 'closeAriaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.alert.api.closeAriaLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.alert.api.class' },
  ],
  emitters: [
    { name: 'closed', parameters: 'void', descriptionKey: 'components.alert.emitters.closed' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.alert.examples.basic.title',
      descriptionKey: 'components.alert.examples.basic.description',
      usageHtml: `<div class="flex flex-col gap-3">
  <cyr-alert severity="info" header="New version" description="Version 4.2 adds dark mode to the reports." />
  <cyr-alert severity="success" header="Backup complete" description="All 1,204 files were saved." />
  <cyr-alert severity="warn" header="Payment due" description="Your plan renews in 3 days." />
  <cyr-alert severity="danger" header="Sync failed" description="Check your connection and try again." />
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrAlertComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-alert-basic-example',
  imports: [CyrAlertComponent],
  templateUrl: './alert-basic-example.html',
})
export class AlertBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'actions',
      titleKey: 'components.alert.examples.actions.title',
      descriptionKey: 'components.alert.examples.actions.description',
      usageHtml: `<cyr-alert severity="primary" variant="accent" closable header="Invite your team" description="Projects are easier with more people.">
  <cyr-button cyrAlertActions label="Send invites" size="small" />
  <cyr-button cyrAlertActions label="Later" size="small" outlined />
</cyr-alert>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrAlertComponent, CyrButtonComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-alert-actions-example',
  imports: [CyrAlertComponent, CyrButtonComponent],
  templateUrl: './alert-actions-example.html',
})
export class AlertActionsExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.alert.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
