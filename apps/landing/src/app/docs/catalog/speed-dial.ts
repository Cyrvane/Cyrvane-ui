import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'speed-dial',
  name: 'Speed Dial',
  category: 'button',
  descriptionKey: 'components.speed-dial.description',
  importStatement: `import { CyrSpeedDialComponent } from '@cyrvane/ui';`,
  selector: 'cyr-speed-dial',
  usageHtml: `<cyr-speed-dial ariaLabel="Actions" [items]="speedDialItems" />`,
  api: [
    { name: 'items', type: `readonly CyrMenuItem[]`, defaultValue: `[]`, descriptionKey: 'components.speed-dial.api.items' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.speed-dial.api.open' },
    { name: 'type', type: `'linear' | 'circle' | 'semi-circle' | 'quarter-circle'`, defaultValue: `'linear'`, descriptionKey: 'components.speed-dial.api.type' },
    { name: 'direction', type: `'up' | 'down' | 'left' | 'right' | 'up-left' | 'up-right' | 'down-left' | 'down-right'`, defaultValue: `'up'`, descriptionKey: 'components.speed-dial.api.direction' },
    { name: 'radius', type: `number`, defaultValue: `80`, descriptionKey: 'components.speed-dial.api.radius' },
    { name: 'transitionDelay', type: `number`, defaultValue: `30`, descriptionKey: 'components.speed-dial.api.transitionDelay' },
    { name: 'icon', type: `string`, defaultValue: `'plus'`, descriptionKey: 'components.speed-dial.api.icon' },
    { name: 'activeIcon', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.speed-dial.api.activeIcon' },
    { name: 'rotate', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.speed-dial.api.rotate' },
    { name: 'showTooltips', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.speed-dial.api.showTooltips' },
    { name: 'buttonClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.speed-dial.api.buttonClass' },
    { name: 'itemClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.speed-dial.api.itemClass' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.speed-dial.api.disabled' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.speed-dial.api.ariaLabel' },
  ],
  emitters: [
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.speed-dial.emitters.openChange' },
    { name: 'itemClick', parameters: 'CyrSpeedDialItemClickEvent', descriptionKey: 'components.speed-dial.emitters.itemClick' },
  ],
  methods: [
    { name: 'show', parameters: 'focusFirst?: boolean', descriptionKey: 'components.speed-dial.methods.show' },
    { name: 'hide', parameters: 'returnFocus?: boolean', descriptionKey: 'components.speed-dial.methods.hide' },
    { name: 'toggle', parameters: '', descriptionKey: 'components.speed-dial.methods.toggle' },
  ],
  templates: [
    { name: 'cyrSpeedDialButton', type: 'CyrSpeedDialButtonContext', descriptionKey: 'components.speed-dial.templates.cyrSpeedDialButton' },
    { name: 'cyrSpeedDialItem', type: 'CyrSpeedDialItemContext', descriptionKey: 'components.speed-dial.templates.cyrSpeedDialItem' },
  ],
  interfaces: [
    {
      name: 'CyrSpeedDialItemClickEvent',
      descriptionKey: 'components.speed-dial.interfaces.event.description',
      props: [
        { name: 'originalEvent', type: `Event`, descriptionKey: 'components.speed-dial.interfaces.event.originalEvent' },
        { name: 'item', type: `CyrMenuItem`, descriptionKey: 'components.speed-dial.interfaces.event.item' },
      ],
    },
    {
      name: 'CyrSpeedDialButtonContext',
      descriptionKey: 'components.speed-dial.interfaces.button.description',
      props: [
        { name: '$implicit', type: `boolean`, descriptionKey: 'components.speed-dial.interfaces.button.implicit' },
        { name: 'open', type: `boolean`, descriptionKey: 'components.speed-dial.interfaces.button.open' },
      ],
    },
    {
      name: 'CyrSpeedDialItemContext',
      descriptionKey: 'components.speed-dial.interfaces.item.description',
      props: [
        { name: '$implicit', type: `CyrMenuItem`, descriptionKey: 'components.speed-dial.interfaces.item.implicit' },
        { name: 'item', type: `CyrMenuItem`, descriptionKey: 'components.speed-dial.interfaces.item.item' },
        { name: 'index', type: `number`, descriptionKey: 'components.speed-dial.interfaces.item.index' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.speed-dial.examples.basic.title',
      descriptionKey: 'components.speed-dial.examples.basic.description',
      usageHtml: `<div class="flex h-72 items-end justify-center">
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" />
</div>`,
      keyboard: [],
    },
    {
      id: 'direction',
      titleKey: 'components.speed-dial.examples.direction.title',
      descriptionKey: 'components.speed-dial.examples.direction.description',
      usageHtml: `<div class="grid w-full max-w-2xl grid-cols-2 gap-4">
  <div class="flex h-64 items-end justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="up" />
  </div>
  <div class="flex h-64 items-start justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="down" />
  </div>
  <div class="flex h-64 items-center justify-end rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="left" />
  </div>
  <div class="flex h-64 items-center justify-start rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" direction="right" />
  </div>
</div>`,
      keyboard: [],
    },
    {
      id: 'circle',
      titleKey: 'components.speed-dial.examples.circle.title',
      descriptionKey: 'components.speed-dial.examples.circle.description',
      usageHtml: `<div class="flex h-72 items-center justify-center">
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="circle" />
</div>`,
      keyboard: [],
    },
    {
      id: 'semi-circle',
      titleKey: 'components.speed-dial.examples.semi-circle.title',
      descriptionKey: 'components.speed-dial.examples.semi-circle.description',
      usageHtml: `<div class="grid w-full max-w-2xl grid-cols-2 gap-4">
  <div class="flex h-60 items-end justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="up" />
  </div>
  <div class="flex h-60 items-start justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="down" />
  </div>
  <div class="flex h-60 items-center justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="left" />
  </div>
  <div class="flex h-60 items-center justify-center rounded-lg border border-dashed border-border p-4">
    <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" direction="right" />
  </div>
</div>`,
      keyboard: [],
    },
    {
      id: 'quarter-circle',
      titleKey: 'components.speed-dial.examples.quarter-circle.title',
      descriptionKey: 'components.speed-dial.examples.quarter-circle.description',
      usageHtml: `<div class="relative h-80 w-full max-w-2xl rounded-lg border border-dashed border-border">
  <cyr-speed-dial class="absolute bottom-4 left-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="up-right" />
  <cyr-speed-dial class="absolute bottom-4 right-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="up-left" />
  <cyr-speed-dial class="absolute left-4 top-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="down-right" />
  <cyr-speed-dial class="absolute right-4 top-4" ariaLabel="File actions" [items]="speedDialItems" type="quarter-circle" [radius]="110" direction="down-left" />
</div>`,
      keyboard: [],
    },
    {
      id: 'delay',
      titleKey: 'components.speed-dial.examples.delay.title',
      descriptionKey: 'components.speed-dial.examples.delay.description',
      usageHtml: `<div class="flex h-72 items-end justify-center gap-16">
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" [transitionDelay]="80" />
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" type="semi-circle" [transitionDelay]="120" />
</div>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.speed-dial.examples.template.title',
      descriptionKey: 'components.speed-dial.examples.template.description',
      usageHtml: `<div class="flex h-80 items-end justify-center">
  <cyr-speed-dial ariaLabel="Create" [items]="speedDialItems" itemClass="ps-4 pe-3 py-1">
    <ng-template cyrSpeedDialItem let-item>
      <span class="text-sm font-medium">{{ item.label }}</span>
      <span class="inline-flex size-8 items-center justify-center rounded-full bg-muted">
        <cyr-builtin-icon [icon]="item.icon ?? 'plus'" sizeClass="size-4" aria-hidden="true" />
      </span>
    </ng-template>
  </cyr-speed-dial>
</div>`,
      keyboard: [],
    },
    {
      id: 'button',
      titleKey: 'components.speed-dial.examples.button.title',
      descriptionKey: 'components.speed-dial.examples.button.description',
      usageHtml: `<div class="flex h-72 items-end justify-center">
  <cyr-speed-dial ariaLabel="Create" [items]="speedDialItems" buttonClass="h-12 w-auto gap-2 rounded-xl px-5" [rotate]="false">
    <ng-template cyrSpeedDialButton let-open>
      <cyr-builtin-icon [icon]="open ? 'times' : 'plus'" sizeClass="size-4" aria-hidden="true" />
      <span class="text-sm font-medium">{{ open ? 'Close' : 'Create' }}</span>
    </ng-template>
  </cyr-speed-dial>
</div>`,
      keyboard: [],
    },
    {
      id: 'colors',
      titleKey: 'components.speed-dial.examples.colors.title',
      descriptionKey: 'components.speed-dial.examples.colors.description',
      usageHtml: `<div class="flex h-72 items-end justify-center gap-16">
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" buttonClass="bg-emerald-700 text-white hover:bg-emerald-800" itemClass="border-emerald-700/40 text-emerald-800 dark:text-emerald-200" />
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" buttonClass="rounded-xl bg-foreground text-background hover:bg-foreground/90" itemClass="rounded-lg" />
</div>`,
      keyboard: [],
    },
    {
      id: 'tooltip',
      titleKey: 'components.speed-dial.examples.tooltip.title',
      descriptionKey: 'components.speed-dial.examples.tooltip.description',
      usageHtml: `<div class="flex h-72 items-end justify-center gap-16">
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" />
  <cyr-speed-dial ariaLabel="File actions" [items]="speedDialItems" [showTooltips]="false" />
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.speed-dial.accessibility.screenReader',
    snippet: `<cyr-speed-dial ariaLabel="File actions" [items]="items" (itemClick)="run($event.item)" />`,
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.speed-dial.accessibility.enter' },
      { key: 'Arrow keys', descriptionKey: 'components.speed-dial.accessibility.arrows' },
      { key: 'Home / End', descriptionKey: 'components.speed-dial.accessibility.homeEnd' },
      { key: 'Escape', descriptionKey: 'components.speed-dial.accessibility.escape' },
      { key: 'Tab', descriptionKey: 'components.speed-dial.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
