import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'auto-focus',
  name: 'Auto Focus',
  category: 'utility',
  descriptionKey: 'components.auto-focus.description',
  importStatement: `import { CyrAutoFocusDirective } from '@cyrvane/ui';`,
  selector: '[cyrAutoFocus]',
  usageHtml: `<cyr-input-text label="Comment" cyrAutoFocus />`,
  api: [
    { name: 'cyrAutoFocus', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.auto-focus.api.cyrAutoFocus' },
    { name: 'autoFocusSelect', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.auto-focus.api.autoFocusSelect' },
    { name: 'autoFocusPreventScroll', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.auto-focus.api.autoFocusPreventScroll' },
  ],
  methods: [
    { name: 'focus', parameters: '', descriptionKey: 'components.auto-focus.methods.focus' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.auto-focus.examples.basic.title',
      descriptionKey: 'components.auto-focus.examples.basic.description',
      usageHtml: `<form class="flex w-full max-w-sm flex-col gap-3" aria-label="Sign in">
  <cyr-input-text label="Email" type="email" cyrAutoFocus autoFocusPreventScroll fluid />
  <cyr-input-password label="Password" fluid />
  <cyr-button>Sign in</cyr-button>
</form>`,
      keyboard: [],
    },
    {
      id: 'select',
      titleKey: 'components.auto-focus.examples.select.title',
      descriptionKey: 'components.auto-focus.examples.select.description',
      usageHtml: `@if (renaming()) {
  <cyr-input-text label="File name" [(value)]="fileName" cyrAutoFocus autoFocusSelect (keydown.enter)="renaming.set(false)" (keydown.escape)="renaming.set(false)" />
} @else {
  <div class="flex items-center gap-3">
    <span class="text-sm">{{ fileName() }}</span>
    <cyr-button size="sm" variant="outline" (pressed)="renaming.set(true)">Rename</cyr-button>
  </div>
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.auto-focus.accessibility.screenReader',
    snippet: `<cyr-button (pressed)="open.set(true)">Add comment</cyr-button>
@if (open()) {
  <cyr-textarea label="Comment" cyrAutoFocus />
}`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
