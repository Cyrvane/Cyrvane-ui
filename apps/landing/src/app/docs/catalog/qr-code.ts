import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'qr-code',
  name: 'QR Code',
  category: 'display',
  descriptionKey: 'components.qr-code.description',
  importStatement: `import { CyrQrCodeComponent } from '@cyrvane/ui';`,
  selector: 'cyr-qr-code',
  usageHtml: `<cyr-qr-code value="https://example.com" />`,
  api: [
    { name: 'value', type: `string`, defaultValue: `—`, descriptionKey: 'components.qr-code.api.value' },
    { name: 'size', type: `number`, defaultValue: `160`, descriptionKey: 'components.qr-code.api.size' },
    { name: 'level', type: `'L' | 'M' | 'Q' | 'H'`, defaultValue: `'M'`, descriptionKey: 'components.qr-code.api.level' },
    { name: 'margin', type: `number`, defaultValue: `4`, descriptionKey: 'components.qr-code.api.margin' },
    { name: 'color', type: `string`, defaultValue: `'#000000'`, descriptionKey: 'components.qr-code.api.color' },
    { name: 'background', type: `string`, defaultValue: `'#ffffff'`, descriptionKey: 'components.qr-code.api.background' },
    { name: 'label', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.qr-code.api.label' },
    { name: 'tooLongLabel', type: `string`, defaultValue: `'The text is too long for a QR Code.'`, descriptionKey: 'components.qr-code.api.tooLongLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.qr-code.api.class' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.qr-code.examples.basic.title',
      descriptionKey: 'components.qr-code.examples.basic.description',
      usageHtml: `<cyr-qr-code value="https://example.com/menu" label="Menu of the restaurant" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrQrCodeComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-qr-code-basic-example',
  imports: [CyrQrCodeComponent],
  templateUrl: './qr-code-basic-example.html',
})
export class QrCodeBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'live',
      titleKey: 'components.qr-code.examples.live.title',
      descriptionKey: 'components.qr-code.examples.live.description',
      usageHtml: `<label class="mb-3 flex max-w-sm flex-col gap-1 text-sm">
  Text
  <input class="h-9 rounded-md border border-border bg-background px-3" [value]="text()" (input)="text.set($any($event.target).value)" />
</label>
<div class="flex flex-wrap gap-4">
  <cyr-qr-code [value]="text()" level="L" />
  <cyr-qr-code [value]="text()" level="H" />
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrQrCodeComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-qr-code-live-example',
  imports: [CyrQrCodeComponent],
  templateUrl: './qr-code-live-example.html',
})
export class QrCodeLiveExample {
  readonly text = signal('WIFI:T:WPA;S:Guest network;P:sunny-garden-42;;');
}
`,
      keyboard: [],
    },
    {
      id: 'colors',
      titleKey: 'components.qr-code.examples.colors.title',
      descriptionKey: 'components.qr-code.examples.colors.description',
      usageHtml: `<cyr-qr-code value="https://example.com/tickets/8841" [size]="200" color="#1e3a8a" background="#eff6ff" class="rounded-lg" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrQrCodeComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-qr-code-colors-example',
  imports: [CyrQrCodeComponent],
  templateUrl: './qr-code-colors-example.html',
})
export class QrCodeColorsExample {}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.qr-code.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
