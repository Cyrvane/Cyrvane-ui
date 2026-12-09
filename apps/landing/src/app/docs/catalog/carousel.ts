import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'carousel',
  name: 'Carousel',
  category: 'media',
  descriptionKey: 'components.carousel.description',
  importStatement: `import { CyrCarouselComponent } from '@cyrvane/ui';`,
  selector: 'cyr-carousel',
  usageHtml: `<cyr-carousel [items]="slides" ariaLabel="Gallery" />`,
  api: [
    { name: 'items', type: `readonly T[]`, defaultValue: `—`, descriptionKey: 'components.carousel.api.items' },
    { name: 'index', type: `ModelSignal<number>`, defaultValue: `0`, descriptionKey: 'components.carousel.api.index' },
    { name: 'type', type: `'slide' | 'loop' | 'fade'`, defaultValue: `'slide'`, descriptionKey: 'components.carousel.api.type' },
    { name: 'direction', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.carousel.api.direction' },
    { name: 'perView', type: `number | 'auto'`, defaultValue: `1`, descriptionKey: 'components.carousel.api.perView' },
    { name: 'perMove', type: `number`, defaultValue: `1`, descriptionKey: 'components.carousel.api.perMove' },
    { name: 'gap', type: `string`, defaultValue: `'0px'`, descriptionKey: 'components.carousel.api.gap' },
    { name: 'padding', type: `string | CyrCarouselPadding | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.padding' },
    { name: 'centered', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.carousel.api.centered' },
    { name: 'rewind', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.carousel.api.rewind' },
    { name: 'speed', type: `number`, defaultValue: `450`, descriptionKey: 'components.carousel.api.speed' },
    { name: 'easing', type: `string`, defaultValue: `'cubic-bezier(0.25, 1, 0.5, 1)'`, descriptionKey: 'components.carousel.api.easing' },
    { name: 'height', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.height' },
    { name: 'arrows', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.arrows' },
    { name: 'pagination', type: `'dots' | 'fraction' | 'progress' | 'none'`, defaultValue: `'dots'`, descriptionKey: 'components.carousel.api.pagination' },
    { name: 'drag', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.drag' },
    { name: 'wheel', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.carousel.api.wheel' },
    { name: 'keyboard', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.keyboard' },
    { name: 'autoplay', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.carousel.api.autoplay' },
    { name: 'interval', type: `number`, defaultValue: `5000`, descriptionKey: 'components.carousel.api.interval' },
    { name: 'pauseOnHover', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.pauseOnHover' },
    { name: 'pauseOnFocus', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.pauseOnFocus' },
    { name: 'autoplayProgress', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.carousel.api.autoplayProgress' },
    { name: 'breakpoints', type: `CyrCarouselBreakpoints | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.breakpoints' },
    { name: 'navFor', type: `CyrCarouselController | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.navFor' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.ariaLabel' },
    { name: 'ariaLabelledBy', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.carousel.api.ariaLabelledBy' },
  ],
  emitters: [
    { name: 'moved', parameters: 'event: CyrCarouselMoveEvent', descriptionKey: 'components.carousel.emitters.moved' },
    { name: 'indexChange', parameters: 'index: number', descriptionKey: 'components.carousel.emitters.indexChange' },
  ],
  templates: [
    { name: 'item', type: 'TemplateRef<CyrCarouselItemContext<T>>', descriptionKey: 'components.carousel.templates.item' },
    { name: 'previousicon', type: 'TemplateRef<void>', descriptionKey: 'components.carousel.templates.previousicon' },
    { name: 'nexticon', type: 'TemplateRef<void>', descriptionKey: 'components.carousel.templates.nexticon' },
  ],
  methods: [
    { name: 'next', parameters: '—', descriptionKey: 'components.carousel.methods.next' },
    { name: 'previous', parameters: '—', descriptionKey: 'components.carousel.methods.previous' },
    { name: 'goTo', parameters: 'index: number', descriptionKey: 'components.carousel.methods.goTo' },
    { name: 'play', parameters: '—', descriptionKey: 'components.carousel.methods.play' },
    { name: 'pause', parameters: '—', descriptionKey: 'components.carousel.methods.pause' },
    { name: 'toggleAutoplay', parameters: '—', descriptionKey: 'components.carousel.methods.toggleAutoplay' },
  ],
  interfaces: [
    {
      name: 'CyrCarouselItem',
      descriptionKey: 'components.carousel.interfaces.item.description',
      props: [
        { name: 'src', type: 'string', descriptionKey: 'components.carousel.interfaces.item.src' },
        { name: 'alt', type: 'string', descriptionKey: 'components.carousel.interfaces.item.alt' },
        { name: 'title', type: 'string | undefined', descriptionKey: 'components.carousel.interfaces.item.title' },
      ],
    },
    {
      name: 'CyrCarouselItemContext<T>',
      descriptionKey: 'components.carousel.interfaces.context.description',
      props: [
        { name: '$implicit', type: 'T', descriptionKey: 'components.carousel.interfaces.context.implicit' },
        { name: 'index', type: 'number', descriptionKey: 'components.carousel.interfaces.context.index' },
        { name: 'active', type: 'boolean', descriptionKey: 'components.carousel.interfaces.context.active' },
      ],
    },
    {
      name: 'CyrCarouselOptions',
      descriptionKey: 'components.carousel.interfaces.options.description',
      props: [
        { name: 'perView', type: `number | 'auto'`, descriptionKey: 'components.carousel.api.perView' },
        { name: 'perMove', type: `number`, descriptionKey: 'components.carousel.api.perMove' },
        { name: 'gap', type: `string`, descriptionKey: 'components.carousel.api.gap' },
        { name: 'padding', type: `string | CyrCarouselPadding | undefined`, descriptionKey: 'components.carousel.api.padding' },
        { name: 'centered', type: `boolean`, descriptionKey: 'components.carousel.api.centered' },
        { name: 'arrows', type: `boolean`, descriptionKey: 'components.carousel.api.arrows' },
        { name: 'pagination', type: `'dots' | 'fraction' | 'progress' | 'none'`, descriptionKey: 'components.carousel.api.pagination' },
        { name: 'height', type: `string | undefined`, descriptionKey: 'components.carousel.api.height' },
        { name: 'drag', type: `boolean`, descriptionKey: 'components.carousel.api.drag' },
      ],
    },
    {
      name: 'CyrCarouselPadding',
      descriptionKey: 'components.carousel.interfaces.padding.description',
      props: [
        { name: 'start', type: 'string | undefined', descriptionKey: 'components.carousel.interfaces.padding.start' },
        { name: 'end', type: 'string | undefined', descriptionKey: 'components.carousel.interfaces.padding.end' },
      ],
    },
    {
      name: 'CyrCarouselMoveEvent',
      descriptionKey: 'components.carousel.interfaces.move.description',
      props: [
        { name: 'index', type: 'number', descriptionKey: 'components.carousel.interfaces.move.index' },
        { name: 'previousIndex', type: 'number', descriptionKey: 'components.carousel.interfaces.move.previousIndex' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.carousel.examples.basic.title',
      descriptionKey: 'components.carousel.examples.basic.description',
      usageHtml: `<cyr-carousel [items]="slides" ariaLabel="Gallery" />`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
    {
      id: 'multiple',
      titleKey: 'components.carousel.examples.multiple.title',
      descriptionKey: 'components.carousel.examples.multiple.description',
      usageHtml: `<cyr-carousel [items]="cards" [perView]="3" [perMove]="1" gap="1rem" ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);`,
      keyboard: [],
    },
    {
      id: 'loop',
      titleKey: 'components.carousel.examples.loop.title',
      descriptionKey: 'components.carousel.examples.loop.description',
      usageHtml: `<cyr-carousel [items]="cards" type="loop" [perView]="2" gap="1rem" ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);`,
      keyboard: [],
    },
    {
      id: 'fade',
      titleKey: 'components.carousel.examples.fade.title',
      descriptionKey: 'components.carousel.examples.fade.description',
      usageHtml: `<cyr-carousel [items]="slides" type="fade" rewind ariaLabel="Gallery" />`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
    {
      id: 'autoplay',
      titleKey: 'components.carousel.examples.autoplay.title',
      descriptionKey: 'components.carousel.examples.autoplay.description',
      usageHtml: `<cyr-carousel [items]="slides" type="loop" autoplay [interval]="4000" ariaLabel="Gallery" />`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
    {
      id: 'centered',
      titleKey: 'components.carousel.examples.centered.title',
      descriptionKey: 'components.carousel.examples.centered.description',
      usageHtml: `<cyr-carousel [items]="cards" type="loop" [perView]="1.6" centered gap="1rem" ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);`,
      keyboard: [],
    },
    {
      id: 'padding',
      titleKey: 'components.carousel.examples.padding.title',
      descriptionKey: 'components.carousel.examples.padding.description',
      usageHtml: `<cyr-carousel [items]="cards" [perView]="2" gap="1rem" [padding]="{ start: '0px', end: '4rem' }" ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);`,
      keyboard: [],
    },
    {
      id: 'autoWidth',
      titleKey: 'components.carousel.examples.autoWidth.title',
      descriptionKey: 'components.carousel.examples.autoWidth.description',
      usageHtml: `<cyr-carousel [items]="widths" perView="auto" gap="0.75rem" pagination="none" ariaLabel="Sizes">
  <ng-template #item let-width>
    <div class="grid h-28 place-items-center rounded-md bg-muted text-sm font-semibold" [style.width.px]="width">
      {{ width }}px
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly widths = [160, 240, 120, 300, 200, 140, 260, 180];`,
      keyboard: [],
    },
    {
      id: 'responsive',
      titleKey: 'components.carousel.examples.responsive.title',
      descriptionKey: 'components.carousel.examples.responsive.description',
      usageHtml: `<cyr-carousel [items]="cards" [perView]="1" gap="1rem" [breakpoints]="breakpoints" ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-36 place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);

readonly breakpoints: CyrCarouselBreakpoints = {
  640: { perView: 2 },
  1024: { perView: 3, gap: '1.5rem' },
};`,
      keyboard: [],
    },
    {
      id: 'pagination',
      titleKey: 'components.carousel.examples.pagination.title',
      descriptionKey: 'components.carousel.examples.pagination.description',
      usageHtml: `<cyr-carousel [items]="slides" pagination="fraction" ariaLabel="Gallery" />
<cyr-carousel class="mt-6 block" [items]="slides" pagination="progress" ariaLabel="Gallery" />`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.carousel.examples.vertical.title',
      descriptionKey: 'components.carousel.examples.vertical.description',
      usageHtml: `<cyr-carousel [items]="cards" direction="vertical" height="12rem" gap="1rem" wheel ariaLabel="Colors">
  <ng-template #item let-card let-index="index">
    <div class="grid h-full place-items-center rounded-md text-2xl font-semibold text-white" [style.background]="card.color">
      {{ index + 1 }}
    </div>
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly cards = ['#4338ca', '#0f766e', '#b91c1c', '#7e22ce', '#1d4ed8', '#a16207', '#be185d', '#15803d'].map(
  (color) => ({ color }),
);`,
      keyboard: [],
    },
    {
      id: 'thumbnails',
      titleKey: 'components.carousel.examples.thumbnails.title',
      descriptionKey: 'components.carousel.examples.thumbnails.description',
      usageHtml: `<cyr-carousel #main [items]="slides" type="fade" pagination="none" ariaLabel="Gallery" />
<cyr-carousel
  class="mt-3 block"
  [items]="slides"
  [navFor]="main"
  [perView]="4"
  gap="0.5rem"
  padding="3px"
  pagination="none"
  [arrows]="false"
  ariaLabel="Thumbnails"
>
  <ng-template #item let-slide>
    <img class="block aspect-video w-full rounded-md object-cover" [src]="slide.src" alt="" draggable="false" />
  </ng-template>
</cyr-carousel>`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.carousel.examples.template.title',
      descriptionKey: 'components.carousel.examples.template.description',
      usageHtml: `<cyr-carousel [items]="slides" [perView]="2" gap="1rem" ariaLabel="Destinations">
  <ng-template #item let-slide let-active="active">
    <article class="overflow-hidden rounded-md border border-border bg-card">
      <img class="block aspect-video w-full object-cover" [src]="slide.src" [alt]="slide.alt" draggable="false" />
      <div class="p-3">
        <h3 class="text-sm font-semibold">{{ slide.title }}</h3>
        <p class="text-xs text-muted-foreground">{{ active ? 'Current slide' : 'Gradient study' }}</p>
      </div>
    </article>
  </ng-template>
  <ng-template #previousicon><cyr-builtin-icon icon="chevron-left" /></ng-template>
  <ng-template #nexticon><cyr-builtin-icon icon="chevron-right" /></ng-template>
</cyr-carousel>`,
      usageTs: `readonly slides: CyrCarouselItem[] = [
  { src: 'images/aurora.jpg', alt: 'Purple and blue gradient', title: 'Aurora' },
  { src: 'images/lagoon.jpg', alt: 'Teal and green gradient', title: 'Lagoon' },
  { src: 'images/ember.jpg', alt: 'Red and orange gradient', title: 'Ember' },
  { src: 'images/meadow.jpg', alt: 'Green and yellow gradient', title: 'Meadow' },
  { src: 'images/dusk.jpg', alt: 'Pink and violet gradient', title: 'Dusk' },
  { src: 'images/glacier.jpg', alt: 'Blue and cyan gradient', title: 'Glacier' },
];`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.carousel.accessibility.screenReader',
    snippet: `<cyr-carousel [items]="slides" ariaLabel="Featured destinations" />

<h2 id="news">Latest news</h2>
<cyr-carousel [items]="news" ariaLabelledBy="news" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.carousel.accessibility.tab' },
      { key: 'right arrow', descriptionKey: 'components.carousel.accessibility.next' },
      { key: 'left arrow', descriptionKey: 'components.carousel.accessibility.previous' },
      { key: 'home', descriptionKey: 'components.carousel.accessibility.home' },
      { key: 'end', descriptionKey: 'components.carousel.accessibility.end' },
    ],
    buttonKeyboardTitleKey: 'components.carousel.accessibility.buttonsTitle',
    buttonKeyboard: [
      { key: 'enter', descriptionKey: 'components.carousel.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.carousel.accessibility.space' },
    ],
  },
};
