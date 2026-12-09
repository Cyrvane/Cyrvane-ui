import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'stack-trace',
  name: 'Stack Trace',
  category: 'ai',
  descriptionKey: 'components.stack-trace.description',
  importStatement: `import { CyrStackTraceComponent } from '@cyrvane/ui';`,
  selector: 'cyr-stack-trace',
  usageHtml: `<div class="flex w-full max-w-xl flex-col gap-2">
  <cyr-stack-trace detail="npm test" [error]="sampleError" [(open)]="errorOpen" (frameClick)="clickedFrame.set($event.file + ':' + $event.line)" />
  <p class="m-0 text-sm text-muted-foreground">Clicked: {{ clickedFrame() || 'none' }}</p>
</div>`,
  api: [
    { name: 'error', type: `CyrStackTraceError`, defaultValue: `—`, descriptionKey: 'components.stack-trace.api.error' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.stack-trace.api.detail' },
    { name: 'copyable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.stack-trace.api.copyable' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.stack-trace.api.open' },
  ],
  emitters: [
    { name: 'frameClick', parameters: 'CyrStackFrame', descriptionKey: 'components.stack-trace.emitters.frameClick' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.stack-trace.examples.basic.title',
      descriptionKey: 'components.stack-trace.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-xl flex-col gap-2">
  <cyr-stack-trace detail="npm test" [error]="sampleError" [(open)]="errorOpen" (frameClick)="clickedFrame.set($event.file + ':' + $event.line)" />
  <p class="m-0 text-sm text-muted-foreground">Clicked: {{ clickedFrame() || 'none' }}</p>
</div>`,
      usageTs: `readonly sampleError = \`TypeError: Cannot read properties of undefined (reading 'price')
    at totalOf (src/cart/cart.service.ts:42:18)
    at CartSummary.recalculate (src/cart/cart-summary.ts:17:9)
    at Object.next (node_modules/rxjs/dist/internal/Subscriber.js:91:18)
    at Subject.emit (node_modules/rxjs/dist/internal/Subject.js:66:24)
    at runTest (src/cart/cart.spec.ts:28:5)\`;
readonly errorOpen = signal(true);
readonly clickedFrame = signal('');`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.stack-trace.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.stack-trace.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.stack-trace.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.stack-trace.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
