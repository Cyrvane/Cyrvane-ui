import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'click-outside',
  name: 'Click Outside',
  category: 'utility',
  descriptionKey: 'components.click-outside.description',
  importStatement: `import { CyrClickOutsideDirective } from '@cyrvane/ui';`,
  selector: '[cyrClickOutside]',
  usageHtml: `<div (cyrClickOutside)="close()">...</div>`,
  api: [
    { name: 'clickOutsideEnabled', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.click-outside.api.clickOutsideEnabled' },
    { name: 'clickOutsideIgnore', type: `readonly (Element | null | undefined)[]`, defaultValue: `[]`, descriptionKey: 'components.click-outside.api.clickOutsideIgnore' },
  ],
  emitters: [
    { name: 'cyrClickOutside', parameters: 'PointerEvent', descriptionKey: 'components.click-outside.emitters.cyrClickOutside' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.click-outside.examples.basic.title',
      descriptionKey: 'components.click-outside.examples.basic.description',
      usageHtml: `<div class="relative inline-block">
  <button #toggle type="button" class="rounded-md border border-border px-3 py-1.5 text-sm" [attr.aria-expanded]="open()" aria-controls="click-outside-panel" (click)="open.set(!open())">
    Notifications
  </button>
  @if (open()) {
    <div
      id="click-outside-panel"
      class="absolute start-0 top-full z-10 mt-2 w-56 rounded-md border border-border bg-popover p-3 text-sm shadow-md"
      [clickOutsideIgnore]="[toggle]"
      (cyrClickOutside)="open.set(false)"
      (keydown.escape)="open.set(false); toggle.focus()"
    >
      You have no new notifications.
    </div>
  }
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrClickOutsideDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-click-outside-basic-example',
  imports: [CyrClickOutsideDirective],
  templateUrl: './click-outside-basic-example.html',
})
export class ClickOutsideBasicExample {
  readonly open = signal(false);
}
`,
      keyboard: [],
    },
    {
      id: 'counter',
      titleKey: 'components.click-outside.examples.counter.title',
      descriptionKey: 'components.click-outside.examples.counter.description',
      usageHtml: `<div class="rounded-md border border-dashed border-border p-4 text-sm" (cyrClickOutside)="outside.set(outside() + 1)">
  Press outside this box. Presses outside: {{ outside() }}
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrClickOutsideDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-click-outside-counter-example',
  imports: [CyrClickOutsideDirective],
  templateUrl: './click-outside-counter-example.html',
})
export class ClickOutsideCounterExample {
  readonly outside = signal(0);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.click-outside.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
