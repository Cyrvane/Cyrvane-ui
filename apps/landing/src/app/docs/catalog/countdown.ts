import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'countdown',
  name: 'Countdown',
  category: 'display',
  descriptionKey: 'components.countdown.description',
  importStatement: `import { CyrCountdownComponent } from '@cyrvane/ui';`,
  selector: 'cyr-countdown',
  usageHtml: `<cyr-countdown [to]="launch" />`,
  api: [
    { name: 'to', type: `Date | string | number`, defaultValue: `—`, descriptionKey: 'components.countdown.api.to' },
    { name: 'variant', type: `'segments' | 'inline'`, defaultValue: `'segments'`, descriptionKey: 'components.countdown.api.variant' },
    { name: 'showDays', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.countdown.api.showDays' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.countdown.api.class' },
  ],
  emitters: [
    { name: 'finished', parameters: 'void', descriptionKey: 'components.countdown.emitters.finished' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.countdown.examples.basic.title',
      descriptionKey: 'components.countdown.examples.basic.description',
      usageHtml: `<cyr-countdown [to]="launch" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrCountdownComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-countdown-basic-example',
  imports: [CyrCountdownComponent],
  templateUrl: './countdown-basic-example.html',
})
export class CountdownBasicExample {
  readonly launch = Date.now() + (26 * 3600 + 15 * 60) * 1000;
}
`,
      keyboard: [],
    },
    {
      id: 'inline',
      titleKey: 'components.countdown.examples.inline.title',
      descriptionKey: 'components.countdown.examples.inline.description',
      usageHtml: `<p class="m-0 text-sm">
  Offer ends in
  <cyr-countdown variant="inline" [to]="end" (finished)="done.set(true)">— time is up</cyr-countdown>
</p>
<p class="m-0 mt-2 text-sm text-muted-foreground">Finished: {{ done() }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrCountdownComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-countdown-inline-example',
  imports: [CyrCountdownComponent],
  templateUrl: './countdown-inline-example.html',
})
export class CountdownInlineExample {
  readonly end = Date.now() + 10_000;
  readonly done = signal(false);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.countdown.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
