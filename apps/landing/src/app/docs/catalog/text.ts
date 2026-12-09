import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'text',
  name: 'Text',
  category: 'display',
  descriptionKey: 'components.text.description',
  importStatement: `import { CyrLinkDirective, CyrTextDirective } from '@cyrvane/ui';`,
  selector: '[cyrText]',
  usageHtml: `<p cyrText>Read the <a href="/installation">installation guide</a> first.</p>`,
  api: [
    { name: 'linkVariant', type: `'default' | 'underline' | 'primary' | 'secondary'`, defaultValue: `'default'`, descriptionKey: 'components.text.api.linkVariant' },
    { name: 'variant (cyrLink)', type: `'default' | 'underline' | 'primary' | 'secondary'`, defaultValue: `'default'`, descriptionKey: 'components.text.api.variant' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.text.examples.basic.title',
      descriptionKey: 'components.text.examples.basic.description',
      usageHtml: `<p cyrText class="text-sm text-muted-foreground">
  Read the <a href="/installation">installation guide</a> first, then add the
  <a href="/components/button">button</a> to a page.
</p>`,
      keyboard: [],
    },
    {
      id: 'variants',
      titleKey: 'components.text.examples.variants.title',
      descriptionKey: 'components.text.examples.variants.description',
      usageHtml: `<div class="grid gap-2 text-sm text-muted-foreground">
  <p cyrText linkVariant="default">Default: <a href="/installation">installation guide</a></p>
  <p cyrText linkVariant="underline">Underline: <a href="/installation">installation guide</a></p>
  <p cyrText linkVariant="primary">Primary: <a href="/installation">installation guide</a></p>
  <p cyrText linkVariant="secondary">Secondary: <a href="/installation">installation guide</a></p>
</div>`,
      keyboard: [],
    },
    {
      id: 'link',
      titleKey: 'components.text.examples.link.title',
      descriptionKey: 'components.text.examples.link.description',
      usageHtml: `<div class="grid justify-items-start gap-3 text-sm">
  <a cyrLink variant="primary" href="/installation">Get started</a>
  <p cyrText linkVariant="primary" class="text-muted-foreground">
    New here? <a href="/installation">Install the library</a> or
    <a cyrLink variant="secondary" href="/components">browse the components</a>.
  </p>
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.text.accessibility.screenReader',
    snippet: `<p cyrText>Read the <a href="/installation">installation guide</a> first.</p>
<a cyrLink href="/components">Browse the components</a>`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.text.accessibility.keyboard.tab' },
      { key: 'Enter', descriptionKey: 'components.text.accessibility.keyboard.enter' },
    ],
    buttonKeyboard: [],
  },
};
