import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'reasoning',
  name: 'Reasoning',
  category: 'ai',
  descriptionKey: 'components.reasoning.description',
  importStatement: `import { CyrReasoningComponent } from '@cyrvane/ui';`,
  selector: 'cyr-reasoning',
  usageHtml: `<cyr-reasoning class="w-full max-w-md" [text]="reasoningText" [duration]="6" />`,
  api: [
    { name: 'text', type: `string`, defaultValue: `''`, descriptionKey: 'components.reasoning.api.text' },
    { name: 'streaming', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.reasoning.api.streaming' },
    { name: 'duration', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.reasoning.api.duration' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.reasoning.api.open' },
    { name: 'autoToggle', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.reasoning.api.autoToggle' },
  ],
  emitters: [
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.reasoning.emitters.openChange' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.reasoning.examples.basic.title',
      descriptionKey: 'components.reasoning.examples.basic.description',
      usageHtml: `<cyr-reasoning class="w-full max-w-md" [text]="reasoningText" [duration]="6" />`,
      usageTs: `readonly reasoningText = 'The question compares two layouts. The grid needs fewer wrappers, but the list reads better on phones. Recommend the list with a grid from medium screens up.';`,
      keyboard: [],
    },
    {
      id: 'streaming',
      titleKey: 'components.reasoning.examples.streaming.title',
      descriptionKey: 'components.reasoning.examples.streaming.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-3">
  <cyr-button class="self-start" label="Think again" size="small" outlined [disabled]="thinking()" (onClick)="think()" />
  <cyr-reasoning [text]="liveThoughts()" [streaming]="thinking()" />
</div>`,
      usageTs: `readonly thinking = signal(false);
readonly liveThoughts = signal('');

think(): void {
  const words = 'First check what the user already tried. Then pick the smallest change that fixes it, and explain why it works.'.split(' ');
  this.liveThoughts.set('');
  this.thinking.set(true);
  let count = 0;
  const timer = setInterval(() => {
    count++;
    this.liveThoughts.set(words.slice(0, count).join(' '));
    if (count >= words.length) {
      clearInterval(timer);
      this.thinking.set(false);
    }
  }, 150);
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.reasoning.accessibility.screenReader',
    keyboard: [
      { key: 'enter', descriptionKey: 'components.reasoning.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.reasoning.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
