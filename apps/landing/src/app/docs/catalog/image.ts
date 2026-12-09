import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'image',
  name: 'Image',
  category: 'media',
  descriptionKey: 'components.image.description',
  importStatement: `import { CyrImageComponent } from '@cyrvane/ui';`,
  selector: 'cyr-image',
  usageHtml: `<cyr-image src="/photos/lake.jpg" alt="Lake at dawn" preview />`,
  api: [
    { name: 'src', type: `string`, defaultValue: `—`, descriptionKey: 'components.image.api.src' },
    { name: 'alt', type: `string`, defaultValue: `—`, descriptionKey: 'components.image.api.alt' },
    { name: 'srcset', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.srcset' },
    { name: 'sizes', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.sizes' },
    { name: 'previewSrc', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.previewSrc' },
    { name: 'width', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.width' },
    { name: 'height', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.height' },
    { name: 'naturalWidth', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.naturalWidth' },
    { name: 'naturalHeight', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.naturalHeight' },
    { name: 'fit', type: `'cover' | 'contain'`, defaultValue: `'cover'`, descriptionKey: 'components.image.api.fit' },
    { name: 'lazy', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.image.api.lazy' },
    { name: 'preview', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.image.api.preview' },
    { name: 'projection', type: `'flat' | 'equirectangular'`, defaultValue: `'flat'`, descriptionKey: 'components.image.api.projection' },
    { name: 'crossorigin', type: `'anonymous' | 'use-credentials' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.image.api.crossorigin' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.image.api.class' },
    { name: 'imageClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.image.api.imageClass' },
  ],
  emitters: [
    { name: 'opened', parameters: 'void', descriptionKey: 'components.image.emitters.opened' },
    { name: 'closed', parameters: 'void', descriptionKey: 'components.image.emitters.closed' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.image.examples.basic.title',
      descriptionKey: 'components.image.examples.basic.description',
      usageHtml: `<cyr-image src="/images/lagoon.png" alt="Lagoon between green hills" width="320px" height="200px" preview />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrImageComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-image-basic-example',
  imports: [CyrImageComponent],
  templateUrl: './image-basic-example.html',
})
export class ImageBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'gallery',
      titleKey: 'components.image.examples.gallery.title',
      descriptionKey: 'components.image.examples.gallery.description',
      usageHtml: `<div class="grid max-w-lg grid-cols-3 gap-3">
  <cyr-image src="/images/meadow.png" alt="Meadow with flowers" height="120px" preview />
  <cyr-image src="/images/ember.png" alt="Orange sky at dusk" height="120px" preview />
  <cyr-image src="/images/not-found.png" alt="Missing photo" height="120px" />
</div>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrImageComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-image-gallery-example',
  imports: [CyrImageComponent],
  templateUrl: './image-gallery-example.html',
})
export class ImageGalleryExample {}
`,
      keyboard: [],
    },
    {
      id: '360',
      titleKey: 'components.image.examples.360.title',
      descriptionKey: 'components.image.examples.360.description',
      usageHtml: `<div class="w-full max-w-xl">
  <cyr-image projection="equirectangular" src="/images/horizon-360.jpg" alt="360° view of a horizon at dusk" class="w-full" preview />
</div>`,
      keyboard: [
        { key: 'ArrowLeft / ArrowRight / ArrowUp / ArrowDown', descriptionKey: 'components.image.accessibility.look' },
        { key: '+ / -', descriptionKey: 'components.image.accessibility.zoom360' },
        { key: '0', descriptionKey: 'components.image.accessibility.center' },
      ],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.image.accessibility.screenReader',
    keyboard: [
      { key: '+', descriptionKey: 'components.image.accessibility.+' },
      { key: '-', descriptionKey: 'components.image.accessibility.-' },
      { key: '0', descriptionKey: 'components.image.accessibility.0' },
      { key: 'Escape', descriptionKey: 'components.image.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
