import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'bubble',
  name: 'Bubble',
  category: 'ai',
  descriptionKey: 'components.bubble.description',
  importStatement: `import { CyrBubbleComponent, CyrBubbleGroupComponent, CyrBubbleReactionsComponent } from '@cyrvane/ui';`,
  selector: 'cyr-bubble',
  usageHtml: `<cyr-bubble align="end">Sure, sending it now.</cyr-bubble>`,
  api: [
    { name: 'variant', type: `'default' | 'secondary' | 'muted' | 'tinted' | 'outline' | 'ghost' | 'destructive'`, defaultValue: `'default'`, descriptionKey: 'components.bubble.api.variant' },
    { name: 'align', type: `'start' | 'end' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.bubble.api.align' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.bubble.examples.basic.title',
      descriptionKey: 'components.bubble.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-bubble variant="muted">Hi! Can you share the quarterly report?</cyr-bubble>
  <cyr-bubble align="end">Sure, sending it now.</cyr-bubble>
</div>`,
      keyboard: [],
    },
    {
      id: 'variants',
      titleKey: 'components.bubble.examples.variants.title',
      descriptionKey: 'components.bubble.examples.variants.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-bubble>Default</cyr-bubble>
  <cyr-bubble variant="secondary">Secondary</cyr-bubble>
  <cyr-bubble variant="muted">Muted</cyr-bubble>
  <cyr-bubble variant="tinted">Tinted</cyr-bubble>
  <cyr-bubble variant="outline">Outline</cyr-bubble>
  <cyr-bubble variant="ghost">Ghost takes the full width without a frame, for long answers.</cyr-bubble>
  <cyr-bubble variant="destructive">The message could not be sent.</cyr-bubble>
</div>`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.bubble.examples.group.title',
      descriptionKey: 'components.bubble.examples.group.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-bubble-group>
    <cyr-bubble variant="muted">Are we still on for tomorrow?</cyr-bubble>
    <cyr-bubble variant="muted">I can move it to the afternoon.</cyr-bubble>
  </cyr-bubble-group>
  <cyr-bubble-group align="end">
    <cyr-bubble>Yes!</cyr-bubble>
    <cyr-bubble>3 pm works for me.</cyr-bubble>
  </cyr-bubble-group>
</div>`,
      keyboard: [],
    },
    {
      id: 'reactions',
      titleKey: 'components.bubble.examples.reactions.title',
      descriptionKey: 'components.bubble.examples.reactions.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-bubble variant="muted">
    The new release is live.
    <cyr-bubble-reactions ariaLabel="2 reactions: party">
      <span aria-hidden="true">🎉 2</span>
    </cyr-bubble-reactions>
  </cyr-bubble>
  <cyr-bubble align="end">
    Great work, team!
    <cyr-bubble-reactions side="top" align="start" ariaLabel="1 reaction: heart">
      <span aria-hidden="true">❤️</span>
    </cyr-bubble-reactions>
  </cyr-bubble>
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.bubble.accessibility.screenReader',
    snippet: `<cyr-bubble variant="muted">
  The new release is live.
  <cyr-bubble-reactions ariaLabel="2 reactions: party">
    <span aria-hidden="true">🎉 2</span>
  </cyr-bubble-reactions>
</cyr-bubble>`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
