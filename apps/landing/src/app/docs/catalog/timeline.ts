import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'timeline',
  name: 'Timeline',
  category: 'data',
  descriptionKey: 'components.timeline.description',
  importStatement: `import { CyrTimelineComponent, CyrTimelineContentDirective, CyrTimelineMarkerDirective, CyrTimelineOppositeDirective } from '@cyrvane/ui';`,
  selector: 'cyr-timeline',
  usageHtml: `<cyr-timeline [events]="orderEvents">
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
  api: [
    { name: 'events', type: `readonly T[]`, defaultValue: `[]`, descriptionKey: 'components.timeline.api.events' },
    { name: 'align', type: `'start' | 'end' | 'alternate'`, defaultValue: `'end'`, descriptionKey: 'components.timeline.api.align' },
    { name: 'layout', type: `'vertical' | 'horizontal'`, defaultValue: `'vertical'`, descriptionKey: 'components.timeline.api.layout' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.timeline.api.ariaLabel' },
    { name: 'activeIndex', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.timeline.api.activeIndex' },
    { name: 'connectorStyle', type: `'solid' | 'dashed'`, defaultValue: `'solid'`, descriptionKey: 'components.timeline.api.connectorStyle' },
  ],
  templates: [
    { name: 'cyrTimelineContent', type: 'CyrTimelineContext<T>', descriptionKey: 'components.timeline.templates.cyrTimelineContent' },
    { name: 'cyrTimelineOpposite', type: 'CyrTimelineContext<T>', descriptionKey: 'components.timeline.templates.cyrTimelineOpposite' },
    { name: 'cyrTimelineMarker', type: 'CyrTimelineContext<T>', descriptionKey: 'components.timeline.templates.cyrTimelineMarker' },
  ],
  interfaces: [
    {
      name: 'CyrTimelineContext<T>',
      descriptionKey: 'components.timeline.interfaces.context.description',
      props: [
        { name: '$implicit', type: `T`, descriptionKey: 'components.timeline.interfaces.context.implicit' },
        { name: 'event', type: `T`, descriptionKey: 'components.timeline.interfaces.context.event' },
        { name: 'index', type: `number`, descriptionKey: 'components.timeline.interfaces.context.index' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.timeline.examples.basic.title',
      descriptionKey: 'components.timeline.examples.basic.description',
      usageHtml: `<cyr-timeline ariaLabel="Order status" [events]="orderEvents">
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'opposite',
      titleKey: 'components.timeline.examples.opposite.title',
      descriptionKey: 'components.timeline.examples.opposite.description',
      usageHtml: `<cyr-timeline ariaLabel="Order status" [events]="orderEvents">
  <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'progress',
      titleKey: 'components.timeline.examples.progress.title',
      descriptionKey: 'components.timeline.examples.progress.description',
      usageHtml: `<cyr-timeline class="w-full max-w-md" ariaLabel="Order status" [activeIndex]="2" [events]="orderEvents">
  <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'start',
      titleKey: 'components.timeline.examples.start.title',
      descriptionKey: 'components.timeline.examples.start.description',
      usageHtml: `<cyr-timeline class="w-full max-w-md" ariaLabel="Order status" align="start" [events]="orderEvents">
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'alternate',
      titleKey: 'components.timeline.examples.alternate.title',
      descriptionKey: 'components.timeline.examples.alternate.description',
      usageHtml: `<cyr-timeline ariaLabel="Order status" align="alternate" [events]="orderEvents">
  <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'marker',
      titleKey: 'components.timeline.examples.marker.title',
      descriptionKey: 'components.timeline.examples.marker.description',
      usageHtml: `<cyr-timeline ariaLabel="Order status" [events]="orderEvents">
  <ng-template cyrTimelineMarker let-event>
    <span class="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <cyr-builtin-icon [icon]="event.icon" sizeClass="size-3.5" />
    </span>
  </ng-template>
  <ng-template cyrTimelineContent let-event>
    <div class="font-medium">{{ event.status }}</div>
    <div class="text-xs text-muted-foreground">{{ event.date }}</div>
  </ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'cards',
      titleKey: 'components.timeline.examples.cards.title',
      descriptionKey: 'components.timeline.examples.cards.description',
      usageHtml: `<cyr-timeline class="w-full max-w-lg" ariaLabel="Release history" connectorStyle="dashed" [events]="releaseEvents">
  <ng-template cyrTimelineContent let-release>
    <div class="mb-2 rounded-lg border border-border p-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-semibold">{{ release.version }}</span>
        <span class="text-xs text-muted-foreground">{{ release.date }}</span>
      </div>
      <p class="mb-0 mt-1 text-sm text-muted-foreground">{{ release.summary }}</p>
    </div>
  </ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'horizontal',
      titleKey: 'components.timeline.examples.horizontal.title',
      descriptionKey: 'components.timeline.examples.horizontal.description',
      usageHtml: `<cyr-timeline class="w-full" ariaLabel="Order status" layout="horizontal" [events]="orderEvents">
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
    {
      id: 'horizontal-alternate',
      titleKey: 'components.timeline.examples.horizontal-alternate.title',
      descriptionKey: 'components.timeline.examples.horizontal-alternate.description',
      usageHtml: `<cyr-timeline class="w-full" ariaLabel="Order status" layout="horizontal" align="alternate" [activeIndex]="1" [events]="orderEvents">
  <ng-template cyrTimelineOpposite let-event>{{ event.date }}</ng-template>
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.timeline.accessibility.screenReader',
    snippet: `<cyr-timeline ariaLabel="Order status" [events]="orderEvents">
  <ng-template cyrTimelineContent let-event>{{ event.status }}</ng-template>
</cyr-timeline>`,
    keyboard: [
    ],
    buttonKeyboard: [],
  },
};
