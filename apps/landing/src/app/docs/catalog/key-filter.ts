import type { ComponentDoc } from './types';
import { keyFilterApi, keyFilterEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'key-filter',
  name: 'Key Filter',
  category: 'form',
  descriptionKey: 'components.key-filter.description',
  importStatement: `import { CyrKeyFilterDirective } from '@cyrvane/ui';`,
  selector: '[cyrKeyFilter]',
  usageHtml: `<cyr-input-text label="Integer" [cyrKeyFilter]="'int'" />`,
  api: keyFilterApi,
  emitters: keyFilterEmitters,
  examples: [
    {
      id: 'presets',
      titleKey: 'components.key-filter.examples.presets.title',
      descriptionKey: 'components.key-filter.examples.presets.description',
      usageHtml: `<div class="flex flex-wrap gap-4">
  <cyr-input-text label="Integer" [cyrKeyFilter]="'int'" />
  <cyr-input-text label="Positive integer" [cyrKeyFilter]="'pint'" />
  <cyr-input-text label="Number" [cyrKeyFilter]="'num'" />
  <cyr-input-text label="Money" [cyrKeyFilter]="'money'" />
  <cyr-input-text label="Hex" [cyrKeyFilter]="'hex'" />
  <cyr-input-text label="Alphabetic" [cyrKeyFilter]="'alpha'" />
  <cyr-input-text label="Alphanumeric" [cyrKeyFilter]="'alphanum'" />
</div>`,
      keyboard: [],
    },
    {
      id: 'regex',
      titleKey: 'components.key-filter.examples.regex.title',
      descriptionKey: 'components.key-filter.examples.regex.description',
      usageHtml: `<cyr-input-text label="Block spaces" [cyrKeyFilter]="noSpace" />
<cyr-input-text label="Block < >" [cyrKeyFilter]="noTags" />`,
      usageTs: `readonly noSpace = /[^\\s]/;
readonly noTags = /^[^<>]+$/;`,
      keyboard: [],
    },
    {
      id: 'validateOnly',
      titleKey: 'components.key-filter.examples.validateOnly.title',
      descriptionKey: 'components.key-filter.examples.validateOnly.description',
      usageHtml: `<cyr-input-text label="Hex color" [cyrKeyFilter]="hexColor" validateOnly />`,
      usageTs: `readonly hexColor = /^#[0-9a-f]{0,6}$/i;`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.key-filter.accessibility.screenReader',
    snippet: `<cyr-input-text label="Quantity" helpText="Digits only." [cyrKeyFilter]="'pint'" />`,
    keyboardTitleKey: 'components.key-filter.accessibility.keyboardTitle',
    keyboard: [
      { key: 'any key', descriptionKey: 'components.key-filter.accessibility.anyKey' },
    ],
    buttonKeyboard: [],
  },
};
