import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'focus-trap',
  name: 'Focus Trap',
  category: 'utility',
  descriptionKey: 'components.focus-trap.description',
  importStatement: `import { CyrFocusTrapDirective } from '@cyrvane/ui';`,
  selector: '[cyrFocusTrap]',
  usageHtml: `<div cyrFocusTrap>...</div>`,
  api: [
    { name: 'cyrFocusTrap', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.focus-trap.api.cyrFocusTrap' },
    { name: 'focusTrapAutoFocus', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.focus-trap.api.focusTrapAutoFocus' },
    { name: 'focusTrapRestoreFocus', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.focus-trap.api.focusTrapRestoreFocus' },
  ],
  methods: [
    { name: 'focusFirst', parameters: '', descriptionKey: 'components.focus-trap.methods.focusFirst' },
    { name: 'focusLast', parameters: '', descriptionKey: 'components.focus-trap.methods.focusLast' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.focus-trap.examples.basic.title',
      descriptionKey: 'components.focus-trap.examples.basic.description',
      usageHtml: `<cyr-button variant="outline" (pressed)="addressOpen.set(true)">Edit address</cyr-button>
@if (addressOpen()) {
  <form cyrFocusTrap class="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border p-4" aria-label="Address" (keydown.escape)="addressOpen.set(false)">
    <cyr-input-text label="Street" fluid />
    <cyr-input-text label="City" fluid />
    <div class="flex justify-end gap-2">
      <cyr-button variant="outline" (pressed)="addressOpen.set(false)">Cancel</cyr-button>
      <cyr-button (pressed)="addressOpen.set(false)">Save</cyr-button>
    </div>
  </form>
}`,
      keyboard: [],
    },
    {
      id: 'toggle',
      titleKey: 'components.focus-trap.examples.toggle.title',
      descriptionKey: 'components.focus-trap.examples.toggle.description',
      usageHtml: `<div [cyrFocusTrap]="trapActive()" [focusTrapAutoFocus]="false" class="flex w-full max-w-sm flex-col gap-3 rounded-lg border p-4" [class.border-primary]="trapActive()" [class.border-border]="!trapActive()">
  <cyr-input-text label="Search" fluid />
  <cyr-button variant="outline" (pressed)="trapActive.set(!trapActive())">
    {{ trapActive() ? 'Release focus' : 'Trap focus' }}
  </cyr-button>
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.focus-trap.accessibility.screenReader',
    snippet: `<div role="dialog" aria-modal="true" aria-labelledby="title" cyrFocusTrap>
  <h2 id="title">Edit address</h2>
  ...
</div>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.focus-trap.accessibility.tab' },
      { key: 'shift + tab', descriptionKey: 'components.focus-trap.accessibility.shiftTab' },
    ],
    buttonKeyboard: [],
  },
};
