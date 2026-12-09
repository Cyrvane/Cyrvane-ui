import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'kbd',
  name: 'Kbd',
  category: 'display',
  descriptionKey: 'components.kbd.description',
  importStatement: `import { CyrKbdComponent } from '@cyrvane/ui';`,
  selector: 'cyr-kbd',
  usageHtml: `<cyr-kbd [keys]="['Ctrl', 'K']" />`,
  api: [
    { name: 'keys', type: `readonly string[] | undefined`, defaultValue: `undefined`, descriptionKey: 'components.kbd.api.keys' },
    { name: 'separator', type: `string`, defaultValue: `'+'`, descriptionKey: 'components.kbd.api.separator' },
    { name: 'size', type: `'sm' | 'md'`, defaultValue: `'md'`, descriptionKey: 'components.kbd.api.size' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.kbd.examples.basic.title',
      descriptionKey: 'components.kbd.examples.basic.description',
      usageHtml: `<cyr-kbd>Esc</cyr-kbd>
<cyr-kbd>Enter</cyr-kbd>
<cyr-kbd>Tab</cyr-kbd>`,
      keyboard: [],
    },
    {
      id: 'combination',
      titleKey: 'components.kbd.examples.combination.title',
      descriptionKey: 'components.kbd.examples.combination.description',
      usageHtml: `<cyr-kbd [keys]="['Ctrl', 'K']" />
<cyr-kbd [keys]="['Ctrl', 'Shift', 'P']" />
<cyr-kbd [keys]="['⌘', 'S']" separator="" />`,
      keyboard: [],
    },
    {
      id: 'inline',
      titleKey: 'components.kbd.examples.inline.title',
      descriptionKey: 'components.kbd.examples.inline.description',
      usageHtml: `<p class="m-0 text-sm">Press <cyr-kbd size="sm" [keys]="['Ctrl', 'S']" /> to save or <cyr-kbd size="sm">Esc</cyr-kbd> to cancel.</p>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.kbd.accessibility.screenReader',
    snippet: `<p>Press <cyr-kbd [keys]="['Ctrl', 'S']" /> to save.</p>`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
