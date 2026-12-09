import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'divider',
  name: 'Divider',
  category: 'layout',
  descriptionKey: 'components.divider.description',
  importStatement: `import { CyrDividerComponent } from '@cyrvane/ui';`,
  selector: 'cyr-divider',
  usageHtml: `<cyr-divider />`,
  api: [
    { name: 'layout', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.divider.api.layout' },
    { name: 'type', type: `'solid' | 'dashed' | 'dotted'`, defaultValue: `'solid'`, descriptionKey: 'components.divider.api.type' },
    { name: 'align', type: `'left' | 'center' | 'right' | 'top' | 'bottom' | undefined`, defaultValue: 'undefined', descriptionKey: 'components.divider.api.align' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.divider.examples.basic.title',
      descriptionKey: 'components.divider.examples.basic.description',
      usageHtml: `<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider />
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`,
      keyboard: [],
    },
    {
      id: 'type',
      titleKey: 'components.divider.examples.type.title',
      descriptionKey: 'components.divider.examples.type.description',
      usageHtml: `<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider type="solid" />
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider type="dashed" />
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider type="dotted" />
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.divider.examples.vertical.title',
      descriptionKey: 'components.divider.examples.vertical.description',
      usageHtml: `<div class="flex">
  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
  <cyr-divider layout="vertical" />
  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
  <cyr-divider layout="vertical" type="dashed" />
  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
</div>`,
      keyboard: [],
    },
    {
      id: 'content',
      titleKey: 'components.divider.examples.content.title',
      descriptionKey: 'components.divider.examples.content.description',
      usageHtml: `<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider align="left">
  <span class="font-semibold">Left</span>
</cyr-divider>
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider align="center" type="dotted">
  <cyr-builtin-icon icon="star" />
</cyr-divider>
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
<cyr-divider align="right">
  <cyr-button label="Search" icon="search" size="small" outlined />
</cyr-divider>
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.divider.accessibility.screenReader',
    snippet: `<cyr-divider />
<cyr-divider layout="vertical" />`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
