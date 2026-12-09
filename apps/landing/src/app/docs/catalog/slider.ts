import type { ComponentDoc } from './types';
import { sliderApi, sliderEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'slider',
  name: 'Slider',
  category: 'form',
  descriptionKey: 'components.slider.description',
  importStatement: `import { CyrSliderComponent } from '@cyrvane/ui';`,
  selector: 'cyr-slider',
  usageHtml: `<cyr-slider [(value)]="volume" [min]="0" [max]="100" />`,
  api: sliderApi,
  emitters: sliderEmitters,
  interfaces: [
    {
      name: 'SliderChangeEvent',
      descriptionKey: 'components.slider.interfaces.changeEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.slider.interfaces.changeEvent.originalEvent' },
        { name: 'value', type: 'number | readonly [number, number]', descriptionKey: 'components.slider.interfaces.changeEvent.value' },
      ],
    },
    {
      name: 'SliderSlideEndEvent',
      descriptionKey: 'components.slider.interfaces.slideEndEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.slider.interfaces.slideEndEvent.originalEvent' },
        { name: 'value', type: 'number | readonly [number, number]', descriptionKey: 'components.slider.interfaces.slideEndEvent.value' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-slider [(value)]="volume" label="Volume" />`,
      usageTs: `readonly volume = signal(40);`,
      keyboard: [],
    },
    {
      id: 'step',
      titleKey: 'components.slider.examples.step.title',
      descriptionKey: 'components.slider.examples.step.description',
      usageHtml: `<cyr-slider [(value)]="volume" label="Volume" [step]="10" />`,
      keyboard: [],
    },
    {
      id: 'range',
      titleKey: 'components.slider.examples.range.title',
      descriptionKey: 'components.slider.examples.range.description',
      usageHtml: `<cyr-slider [(value)]="priceRange" label="Price" range [minStepsBetweenHandles]="10" />`,
      usageTs: `readonly priceRange = signal<readonly [number, number]>([20, 80]);`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.slider.examples.vertical.title',
      descriptionKey: 'components.slider.examples.vertical.description',
      usageHtml: `<cyr-slider [(value)]="volume" ariaLabel="Volume" orientation="vertical" />`,
      keyboard: [],
    },
    {
      id: 'events',
      titleKey: 'components.slider.examples.events.title',
      descriptionKey: 'components.slider.examples.events.description',
      usageHtml: `<cyr-slider [(value)]="volume" label="Volume" (onSlideEnd)="savedVolume.set($event.value)" />
<p>Saved: {{ savedVolume() }}</p>`,
      usageTs: `readonly volume = signal(40);
readonly savedVolume = signal<number | readonly [number, number]>(40);`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-slider invalid invalidText="Set a volume." label="Volume" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-slider disabled [value]="30" label="Volume" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-slider label="Volume" helpText="Use the arrow keys for fine adjustments." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.slider.accessibility.screenReader',
    snippet: `<cyr-slider label="Volume" />

<cyr-slider ariaLabel="Volume" />

<cyr-slider label="Price" range />`,
    keyboardTitleKey: 'components.slider.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.slider.accessibility.tab' },
      { key: 'right arrow / up arrow', descriptionKey: 'components.slider.accessibility.increment' },
      { key: 'left arrow / down arrow', descriptionKey: 'components.slider.accessibility.decrement' },
      { key: 'page up', descriptionKey: 'components.slider.accessibility.pageUp' },
      { key: 'page down', descriptionKey: 'components.slider.accessibility.pageDown' },
      { key: 'home', descriptionKey: 'components.slider.accessibility.home' },
      { key: 'end', descriptionKey: 'components.slider.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
