import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'skeleton',
  name: 'Skeleton',
  category: 'feedback',
  descriptionKey: 'components.skeleton.description',
  importStatement: `import { CyrSkeletonComponent } from '@cyrvane/ui';`,
  selector: 'cyr-skeleton',
  usageHtml: `<cyr-skeleton width="10rem" />`,
  api: [
    { name: 'shape', type: `'rectangle' | 'circle'`, defaultValue: `'rectangle'`, descriptionKey: 'components.skeleton.api.shape' },
    { name: 'width', type: `string`, defaultValue: `'100%'`, descriptionKey: 'components.skeleton.api.width' },
    { name: 'height', type: `string`, defaultValue: `'1rem'`, descriptionKey: 'components.skeleton.api.height' },
    { name: 'size', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.skeleton.api.size' },
    { name: 'borderRadius', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.skeleton.api.borderRadius' },
    { name: 'animation', type: `'wave' | 'pulse' | 'none'`, defaultValue: `'wave'`, descriptionKey: 'components.skeleton.api.animation' },
  ],
  examples: [
    {
      id: 'shapes',
      titleKey: 'components.skeleton.examples.shapes.title',
      descriptionKey: 'components.skeleton.examples.shapes.description',
      usageHtml: `<cyr-skeleton width="10rem" />
<cyr-skeleton width="5rem" height="2rem" borderRadius="1rem" />
<cyr-skeleton size="3rem" />
<cyr-skeleton shape="circle" size="3rem" />`,
      keyboard: [],
    },
    {
      id: 'card',
      titleKey: 'components.skeleton.examples.card.title',
      descriptionKey: 'components.skeleton.examples.card.description',
      usageHtml: `<div class="flex w-72 flex-col gap-3 rounded-lg border p-4">
  <div class="flex items-center gap-3">
    <cyr-skeleton shape="circle" size="3rem" />
    <div class="flex flex-1 flex-col gap-2">
      <cyr-skeleton width="60%" />
      <cyr-skeleton width="40%" height="0.75rem" />
    </div>
  </div>
  <cyr-skeleton height="8rem" />
  <div class="flex justify-between">
    <cyr-skeleton width="4rem" height="2rem" />
    <cyr-skeleton width="4rem" height="2rem" />
  </div>
</div>`,
      keyboard: [],
    },
    {
      id: 'list',
      titleKey: 'components.skeleton.examples.list.title',
      descriptionKey: 'components.skeleton.examples.list.description',
      usageHtml: `<ul class="flex w-72 flex-col gap-4">
  @for (row of [1, 2, 3]; track row) {
    <li class="flex items-center gap-3">
      <cyr-skeleton shape="circle" size="2.5rem" />
      <div class="flex flex-1 flex-col gap-2">
        <cyr-skeleton width="70%" />
        <cyr-skeleton width="45%" height="0.75rem" />
      </div>
    </li>
  }
</ul>`,
      keyboard: [],
    },
    {
      id: 'animation',
      titleKey: 'components.skeleton.examples.animation.title',
      descriptionKey: 'components.skeleton.examples.animation.description',
      usageHtml: `<cyr-skeleton width="10rem" />
<cyr-skeleton width="10rem" animation="pulse" />
<cyr-skeleton width="10rem" animation="none" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.skeleton.accessibility.screenReader',
    snippet: `<div aria-busy="true" aria-live="polite">
  @if (loading()) {
    <span class="sr-only">Loading profile</span>
    <cyr-skeleton shape="circle" size="3rem" />
  } @else {
    <app-profile />
  }
</div>`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
