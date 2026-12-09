import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'progress-bar',
  name: 'Progress Bar',
  category: 'feedback',
  descriptionKey: 'components.progress-bar.description',
  importStatement: `import { CyrProgressBarComponent } from '@cyrvane/ui';`,
  selector: 'cyr-progress-bar',
  usageHtml: `<cyr-progress-bar [value]="50" ariaLabel="Upload" />`,
  api: [
    { name: 'value', type: `number`, defaultValue: `0`, descriptionKey: 'components.progress-bar.api.value' },
    { name: 'mode', type: `'determinate' | 'indeterminate'`, defaultValue: `'determinate'`, descriptionKey: 'components.progress-bar.api.mode' },
    { name: 'showValue', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.progress-bar.api.showValue' },
    { name: 'unit', type: `string`, defaultValue: `'%'`, descriptionKey: 'components.progress-bar.api.unit' },
    { name: 'severity', type: `'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast'`, defaultValue: `'primary'`, descriptionKey: 'components.progress-bar.api.severity' },
    { name: 'size', type: `'sm' | 'md' | 'lg'`, defaultValue: `'lg'`, descriptionKey: 'components.progress-bar.api.size' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.progress-bar.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.progress-bar.api.ariaLabelledBy' },
    { name: 'valueText', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.progress-bar.api.valueText' },
  ],
  templates: [
    { name: 'value', type: 'TemplateRef<CyrProgressBarValueContext>', descriptionKey: 'components.progress-bar.templates.value' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.progress-bar.examples.basic.title',
      descriptionKey: 'components.progress-bar.examples.basic.description',
      usageHtml: `<cyr-progress-bar [value]="50" ariaLabel="Upload" />`,
      keyboard: [],
    },
    {
      id: 'dynamic',
      titleKey: 'components.progress-bar.examples.dynamic.title',
      descriptionKey: 'components.progress-bar.examples.dynamic.description',
      usageHtml: `<cyr-progress-bar [value]="progress()" ariaLabel="Processing" />
<cyr-button label="Restart" variant="outline" (pressed)="restart()" />`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.progress-bar.examples.template.title',
      descriptionKey: 'components.progress-bar.examples.template.description',
      usageHtml: `<cyr-progress-bar [value]="40" ariaLabel="Files" valueText="4 of 10 files">
  <ng-template #value let-value>{{ value / 10 }}/10</ng-template>
</cyr-progress-bar>`,
      keyboard: [],
    },
    {
      id: 'severity',
      titleKey: 'components.progress-bar.examples.severity.title',
      descriptionKey: 'components.progress-bar.examples.severity.description',
      usageHtml: `<cyr-progress-bar [value]="80" severity="success" ariaLabel="Storage" />
<cyr-progress-bar [value]="60" severity="warn" ariaLabel="Memory" />
<cyr-progress-bar [value]="92" severity="danger" ariaLabel="Disk" />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.progress-bar.examples.size.title',
      descriptionKey: 'components.progress-bar.examples.size.description',
      usageHtml: `<cyr-progress-bar [value]="70" size="sm" ariaLabel="Small" />
<cyr-progress-bar [value]="70" size="md" ariaLabel="Medium" />
<cyr-progress-bar [value]="70" ariaLabel="Large" />`,
      keyboard: [],
    },
    {
      id: 'indeterminate',
      titleKey: 'components.progress-bar.examples.indeterminate.title',
      descriptionKey: 'components.progress-bar.examples.indeterminate.description',
      usageHtml: `<cyr-progress-bar mode="indeterminate" size="sm" ariaLabel="Loading" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.progress-bar.accessibility.screenReader',
    snippet: `<span id="upload-label">Uploading report.pdf</span>
<cyr-progress-bar [value]="35" ariaLabelledBy="upload-label" />

<cyr-progress-bar mode="indeterminate" ariaLabel="Loading results" />`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
