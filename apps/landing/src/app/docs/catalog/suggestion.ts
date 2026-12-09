import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'suggestion',
  name: 'Suggestion',
  category: 'ai',
  descriptionKey: 'components.suggestion.description',
  importStatement: `import { CyrSuggestionsComponent } from '@cyrvane/ui';`,
  selector: 'cyr-suggestions',
  usageHtml: `<div class="flex w-full max-w-md flex-col gap-2">
  <cyr-suggestions [suggestions]="ideas" (select)="pickedIdea.set($event)" />
  <p class="m-0 text-sm text-muted-foreground">Picked: {{ pickedIdea() || 'none' }}</p>
</div>`,
  api: [
    { name: 'suggestions', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.suggestion.api.suggestions' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.suggestion.api.disabled' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.suggestion.api.ariaLabel' },
  ],
  emitters: [
    { name: 'select', parameters: 'string', descriptionKey: 'components.suggestion.emitters.select' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.suggestion.examples.basic.title',
      descriptionKey: 'components.suggestion.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-2">
  <cyr-suggestions [suggestions]="ideas" (select)="pickedIdea.set($event)" />
  <p class="m-0 text-sm text-muted-foreground">Picked: {{ pickedIdea() || 'none' }}</p>
</div>`,
      usageTs: `readonly ideas = [
  'Summarize this page',
  'Draft a release note',
  'Find accessibility issues',
  'Suggest a color palette',
  'Write unit tests',
];
readonly pickedIdea = signal('');`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.suggestion.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.suggestion.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.suggestion.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
