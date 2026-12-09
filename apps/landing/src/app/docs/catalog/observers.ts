import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'observers',
  name: 'Observers',
  category: 'utility',
  descriptionKey: 'components.observers.description',
  importStatement: `import { CyrIntersectionDirective, CyrResizeDirective } from '@cyrvane/ui';`,
  selector: '[cyrIntersection], [cyrResize]',
  usageHtml: `<div (visibleChange)="seen.set($event)" cyrIntersection></div>
<div (cyrResize)="size.set($event.width)"></div>`,
  api: [
    { name: 'intersectionThreshold', type: `number | readonly number[]`, defaultValue: `0`, descriptionKey: 'components.observers.api.intersectionThreshold' },
    { name: 'intersectionRootMargin', type: `string`, defaultValue: `'0px'`, descriptionKey: 'components.observers.api.intersectionRootMargin' },
    { name: 'intersectionRoot', type: `Element | null`, defaultValue: `null`, descriptionKey: 'components.observers.api.intersectionRoot' },
    { name: 'intersectionOnce', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.observers.api.intersectionOnce' },
    { name: 'resizeBox', type: `'content-box' | 'border-box'`, defaultValue: `'content-box'`, descriptionKey: 'components.observers.api.resizeBox' },
  ],
  emitters: [
    { name: 'cyrIntersection', parameters: 'IntersectionObserverEntry', descriptionKey: 'components.observers.emitters.cyrIntersection' },
    { name: 'visibleChange', parameters: 'boolean', descriptionKey: 'components.observers.emitters.visibleChange' },
    { name: 'cyrResize', parameters: 'CyrResizeEvent', descriptionKey: 'components.observers.emitters.cyrResize' },
  ],
  examples: [
    {
      id: 'intersection',
      titleKey: 'components.observers.examples.intersection.title',
      descriptionKey: 'components.observers.examples.intersection.description',
      usageHtml: `<p class="m-0 mb-2 text-sm" role="status">The box is {{ visible() ? 'visible' : 'hidden' }}.</p>
<div class="h-40 max-w-sm overflow-y-auto rounded-md border border-border p-3" tabindex="0" aria-label="Scrollable area">
  <div class="h-56 text-sm text-muted-foreground">Scroll down.</div>
  <div class="rounded-md bg-primary p-3 text-sm text-primary-foreground" cyrIntersection [intersectionThreshold]="0.5" (visibleChange)="visible.set($event)">Watched box</div>
  <div class="h-56"></div>
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrIntersectionDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-observers-intersection-example',
  imports: [CyrIntersectionDirective],
  templateUrl: './observers-intersection-example.html',
})
export class ObserversIntersectionExample {
  readonly visible = signal(false);
}
`,
      keyboard: [],
    },
    {
      id: 'resize',
      titleKey: 'components.observers.examples.resize.title',
      descriptionKey: 'components.observers.examples.resize.description',
      usageHtml: `<div class="w-64 min-w-40 max-w-full resize-x overflow-auto rounded-md border border-border p-3 text-sm" (cyrResize)="width.set($event.width)">
  Width: {{ width() }} px — {{ width() < 240 ? 'compact' : 'wide' }} layout
</div>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrResizeDirective } from '@cyrvane/ui';

@Component({
  selector: 'app-observers-resize-example',
  imports: [CyrResizeDirective],
  templateUrl: './observers-resize-example.html',
})
export class ObserversResizeExample {
  readonly width = signal(0);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.observers.accessibility.screenReader',
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
