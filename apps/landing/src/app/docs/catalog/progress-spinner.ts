import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'progress-spinner',
  name: 'Progress Spinner',
  category: 'feedback',
  descriptionKey: 'components.progress-spinner.description',
  importStatement: `import { CyrProgressSpinnerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-progress-spinner',
  usageHtml: `<cyr-progress-spinner />`,
  api: [
    { name: 'size', type: `'sm' | 'md' | 'lg' | 'xl'`, defaultValue: `'md'`, descriptionKey: 'components.progress-spinner.api.size' },
    { name: 'strokeWidth', type: `number`, defaultValue: `4`, descriptionKey: 'components.progress-spinner.api.strokeWidth' },
    { name: 'fill', type: `string`, defaultValue: `'none'`, descriptionKey: 'components.progress-spinner.api.fill' },
    { name: 'animationDuration', type: `string`, defaultValue: `'1.4s'`, descriptionKey: 'components.progress-spinner.api.animationDuration' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.progress-spinner.api.label' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.progress-spinner.api.ariaLabelledBy' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.progress-spinner.examples.basic.title',
      descriptionKey: 'components.progress-spinner.examples.basic.description',
      usageHtml: `<cyr-progress-spinner />`,
      keyboard: [],
    },
    {
      id: 'size',
      titleKey: 'components.progress-spinner.examples.size.title',
      descriptionKey: 'components.progress-spinner.examples.size.description',
      usageHtml: `<cyr-progress-spinner size="sm" />
<cyr-progress-spinner />
<cyr-progress-spinner size="lg" />
<cyr-progress-spinner size="xl" />`,
      keyboard: [],
    },
    {
      id: 'custom',
      titleKey: 'components.progress-spinner.examples.custom.title',
      descriptionKey: 'components.progress-spinner.examples.custom.description',
      usageHtml: `<cyr-progress-spinner size="lg" strokeWidth="8" fill="transparent" animationDuration="0.8s" label="Saving changes" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.progress-spinner.accessibility.screenReader',
    snippet: `<cyr-progress-spinner label="Loading orders" />

<span id="upload">Uploading file</span>
<cyr-progress-spinner ariaLabelledBy="upload" />`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
