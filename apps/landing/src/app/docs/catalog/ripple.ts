import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'ripple',
  name: 'Ripple',
  category: 'utility',
  descriptionKey: 'components.ripple.description',
  importStatement: `import { CyrRippleDirective, CyrToggleSwitchComponent } from '@cyrvane/ui';`,
  selector: '[cyrRipple]',
  usageHtml: `<button type="button" class="relative rounded-md px-4 py-2" cyrRipple>Open</button>`,
  api: [
    { name: 'cyrRipple', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.ripple.api.cyrRipple' },
    { name: 'rippleColor', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.ripple.api.rippleColor' },
    { name: 'rippleDuration', type: `number`, defaultValue: `600`, descriptionKey: 'components.ripple.api.rippleDuration' },
    { name: 'rippleCentered', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.ripple.api.rippleCentered' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.ripple.examples.basic.title',
      descriptionKey: 'components.ripple.examples.basic.description',
      usageHtml: `<nav class="flex w-full max-w-xs flex-col rounded-lg border border-border p-1" aria-label="Workspace">
  @for (page of pages; track page) {
    <a class="rounded-md px-3 py-2 text-sm hover:bg-muted" href="#" cyrRipple (click)="$event.preventDefault()">{{ page }}</a>
  }
</nav>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRippleDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-ripple-basic-example',
  imports: [CyrRippleDirective],
  templateUrl: './ripple-basic-example.html',
})
export class RippleBasicExample {
  readonly pages = ['Inbox', 'Drafts', 'Shipments', 'Archive'];
}
`,
      keyboard: [],
    },
    {
      id: 'look',
      titleKey: 'components.ripple.examples.look.title',
      descriptionKey: 'components.ripple.examples.look.description',
      usageHtml: `<div class="flex flex-wrap gap-3">
  <button type="button" class="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground" cyrRipple rippleColor="white">Light wave</button>
  <button type="button" class="rounded-md border border-border px-4 py-2 text-sm" cyrRipple rippleColor="var(--color-primary)" [rippleDuration]="1200">Slow wave</button>
  <button type="button" class="grid size-12 place-items-center rounded-full border border-border text-lg" cyrRipple rippleCentered aria-label="Add">+</button>
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrRippleDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-ripple-look-example',
  imports: [CyrRippleDirective],
  templateUrl: './ripple-look-example.html',
})
export class RippleLookExample {}
`,
      keyboard: [],
    },
    {
      id: 'trigger',
      titleKey: 'components.ripple.examples.trigger.title',
      descriptionKey: 'components.ripple.examples.trigger.description',
      usageHtml: `<div class="flex flex-col items-start gap-4">
  <cyr-toggle-switch label="Wave on press" [(value)]="enabled" />
  <button type="button" class="w-64 rounded-lg border border-border p-4 text-start" #wave="cyrRipple" [cyrRipple]="enabled()" (keydown.enter)="wave.trigger()" (click)="count.set(count() + 1)">
    <span class="block text-sm font-medium">Release notes</span>
    <span class="block text-xs text-muted-foreground">Opened {{ count() }} times</span>
  </button>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrRippleDirective, CyrToggleSwitchComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-ripple-trigger-example',
  imports: [CyrRippleDirective, CyrToggleSwitchComponent],
  templateUrl: './ripple-trigger-example.html',
})
export class RippleTriggerExample {
  readonly enabled = signal(true);
  readonly count = signal(0);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.ripple.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
