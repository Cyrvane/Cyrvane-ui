import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'copy',
  name: 'Copy',
  category: 'button',
  descriptionKey: 'components.copy.description',
  importStatement: `import { CyrCopyComponent } from '@cyrvane/ui';`,
  selector: 'cyr-copy',
  usageHtml: `<cyr-copy value="pnpm add @cyrvane/ui" />`,
  api: [
    { name: 'value', type: `string`, defaultValue: `—`, descriptionKey: 'components.copy.api.value' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.copy.api.label' },
    { name: 'copiedLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.copy.api.copiedLabel' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.copy.api.ariaLabel' },
    { name: 'variant', type: `'ghost' | 'outline' | 'secondary'`, defaultValue: `'ghost'`, descriptionKey: 'components.copy.api.variant' },
    { name: 'size', type: `'sm' | 'md'`, defaultValue: `'sm'`, descriptionKey: 'components.copy.api.size' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.copy.api.disabled' },
    { name: 'resetDelay', type: `number`, defaultValue: `2000`, descriptionKey: 'components.copy.api.resetDelay' },
  ],
  emitters: [
    { name: 'copied', parameters: 'string', descriptionKey: 'components.copy.emitters.copied' },
    { name: 'copyError', parameters: 'unknown', descriptionKey: 'components.copy.emitters.copyError' },
  ],
  methods: [
    { name: 'copy', parameters: '', descriptionKey: 'components.copy.methods.copy' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.copy.examples.basic.title',
      descriptionKey: 'components.copy.examples.basic.description',
      usageHtml: `<div class="flex items-center gap-2 rounded-md border border-border py-1 pe-1 ps-3 font-mono text-sm">
  <span>pnpm add @cyrvane/ui</span>
  <cyr-copy value="pnpm add @cyrvane/ui" ariaLabel="Copy command" />
</div>`,
      keyboard: [],
    },
    {
      id: 'label',
      titleKey: 'components.copy.examples.label.title',
      descriptionKey: 'components.copy.examples.label.description',
      usageHtml: `<cyr-copy value="https://example.com/invite/8F2K" label="Copy link" copiedLabel="Link copied" variant="outline" size="md" />`,
      keyboard: [],
    },
    {
      id: 'variants',
      titleKey: 'components.copy.examples.variants.title',
      descriptionKey: 'components.copy.examples.variants.description',
      usageHtml: `<cyr-copy value="ghost" />
<cyr-copy value="outline" variant="outline" />
<cyr-copy value="secondary" variant="secondary" />
<cyr-copy value="medium" variant="outline" size="md" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.copy.accessibility.screenReader',
    snippet: `<cyr-copy value="ABC-123" ariaLabel="Copy order number" />`,
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.copy.accessibility.enter' },
      { key: 'Space', descriptionKey: 'components.copy.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
