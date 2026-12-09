import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'gallery',
  name: 'Gallery',
  category: 'media',
  descriptionKey: 'components.gallery.description',
  importStatement: `import { CyrGalleryComponent } from '@cyrvane/ui';`,
  selector: 'cyr-gallery',
  usageHtml: `<cyr-gallery [images]="images" />`,
  api: [
    { name: 'images', type: `readonly CyrGalleryImage[]`, defaultValue: `—`, descriptionKey: 'components.gallery.api.images' },
    { name: 'active', type: `number`, defaultValue: `0`, descriptionKey: 'components.gallery.api.active' },
    { name: 'thumbnailsPosition', type: `'bottom' | 'top' | 'start' | 'end' | 'none'`, defaultValue: `'bottom'`, descriptionKey: 'components.gallery.api.thumbnailsPosition' },
    { name: 'showArrows', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.gallery.api.showArrows' },
    { name: 'showCaption', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.gallery.api.showCaption' },
    { name: 'circular', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.gallery.api.circular' },
    { name: 'autoPlay', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gallery.api.autoPlay' },
    { name: 'fullScreen', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.gallery.api.fullScreen' },
    { name: 'aspectRatio', type: `string`, defaultValue: `'16 / 9'`, descriptionKey: 'components.gallery.api.aspectRatio' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.gallery.api.ariaLabel' },
  ],
  emitters: [
    { name: 'activeChange', parameters: 'number', descriptionKey: 'components.gallery.emitters.activeChange' },
  ],
  methods: [
    { name: 'go', parameters: 'step: number', descriptionKey: 'components.gallery.methods.go' },
    { name: 'select', parameters: 'index: number', descriptionKey: 'components.gallery.methods.select' },
    { name: 'togglePlay', parameters: '', descriptionKey: 'components.gallery.methods.togglePlay' },
    { name: 'openFullScreen', parameters: '', descriptionKey: 'components.gallery.methods.openFullScreen' },
    { name: 'closeFullScreen', parameters: '', descriptionKey: 'components.gallery.methods.closeFullScreen' },
  ],
  templates: [
    { name: 'cyrGalleryCaption', type: 'CyrGalleryImageContext', descriptionKey: 'components.gallery.templates.cyrGalleryCaption' },
    { name: 'cyrGalleryThumbnail', type: 'CyrGalleryImageContext', descriptionKey: 'components.gallery.templates.cyrGalleryThumbnail' },
  ],
  interfaces: [
    {
      name: 'CyrGalleryImage',
      descriptionKey: 'components.gallery.interfaces.image.description',
      props: [
        { name: 'src', type: `string`, descriptionKey: 'components.gallery.interfaces.image.src' },
        { name: 'alt', type: `string`, descriptionKey: 'components.gallery.interfaces.image.alt' },
        { name: 'thumbnail?', type: `string`, descriptionKey: 'components.gallery.interfaces.image.thumbnail' },
        { name: 'caption?', type: `string`, descriptionKey: 'components.gallery.interfaces.image.caption' },
        { name: 'description?', type: `string`, descriptionKey: 'components.gallery.interfaces.image.description' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.gallery.examples.basic.title',
      descriptionKey: 'components.gallery.examples.basic.description',
      usageHtml: `<cyr-gallery ariaLabel="Landscapes" [images]="galleryImages" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'fullscreen',
      titleKey: 'components.gallery.examples.fullscreen.title',
      descriptionKey: 'components.gallery.examples.fullscreen.description',
      usageHtml: `<cyr-gallery ariaLabel="Landscapes" fullScreen circular [images]="galleryImages" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'autoplay',
      titleKey: 'components.gallery.examples.autoplay.title',
      descriptionKey: 'components.gallery.examples.autoplay.description',
      usageHtml: `<cyr-gallery ariaLabel="Landscapes" [autoPlay]="3000" circular [images]="galleryImages" class="w-full max-w-xl" />`,
      keyboard: [],
    },
    {
      id: 'side',
      titleKey: 'components.gallery.examples.side.title',
      descriptionKey: 'components.gallery.examples.side.description',
      usageHtml: `<cyr-gallery ariaLabel="Landscapes" thumbnailsPosition="end" [images]="galleryImages" class="w-full max-w-xl" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.gallery.accessibility.screenReader',
    snippet: `<cyr-gallery ariaLabel="Landscapes" [images]="images" />`,
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', descriptionKey: 'components.gallery.accessibility.side' },
      { key: 'Home / End', descriptionKey: 'components.gallery.accessibility.homeEnd' },
      { key: 'Tab', descriptionKey: 'components.gallery.accessibility.tab' },
      { key: 'Escape', descriptionKey: 'components.gallery.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
