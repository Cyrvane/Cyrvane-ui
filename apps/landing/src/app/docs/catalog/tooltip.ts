import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tooltip',
  name: 'Tooltip',
  category: 'overlay',
  descriptionKey: 'components.tooltip.description',
  importStatement: `import { CyrTooltipDirective } from '@cyrvane/ui';`,
  selector: '[cyrTooltip]',
  usageHtml: `<cyr-button cyrTooltip="Help">Hover</cyr-button>`,
  api: [
    { name: 'cyrTooltip', type: `string | TemplateRef<void> | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tooltip.api.cyrTooltip' },
    { name: 'tooltipPosition', type: `'top' | 'right' | 'bottom' | 'left'`, defaultValue: `'top'`, descriptionKey: 'components.tooltip.api.tooltipPosition' },
    { name: 'tooltipEvent', type: `'hover' | 'focus' | 'both'`, defaultValue: `'both'`, descriptionKey: 'components.tooltip.api.tooltipEvent' },
    { name: 'tooltipShowDelay', type: `number`, defaultValue: `0`, descriptionKey: 'components.tooltip.api.tooltipShowDelay' },
    { name: 'tooltipHideDelay', type: `number`, defaultValue: `0`, descriptionKey: 'components.tooltip.api.tooltipHideDelay' },
    { name: 'tooltipAutoHide', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.tooltip.api.tooltipAutoHide' },
    { name: 'tooltipHideOnEscape', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.tooltip.api.tooltipHideOnEscape' },
    { name: 'tooltipDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tooltip.api.tooltipDisabled' },
    { name: 'tooltipLife', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tooltip.api.tooltipLife' },
    { name: 'tooltipShowOnEllipsis', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tooltip.api.tooltipShowOnEllipsis' },
    { name: 'tooltipPositionTop', type: `number`, defaultValue: `0`, descriptionKey: 'components.tooltip.api.tooltipPositionTop' },
    { name: 'tooltipPositionLeft', type: `number`, defaultValue: `0`, descriptionKey: 'components.tooltip.api.tooltipPositionLeft' },
    { name: 'tooltipFitContent', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.tooltip.api.tooltipFitContent' },
    { name: 'tooltipEscape', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.tooltip.api.tooltipEscape' },
    { name: 'tooltipAppendTo', type: `CyrAppendToTarget`, defaultValue: `'body'`, descriptionKey: 'components.tooltip.api.tooltipAppendTo' },
    { name: 'tooltipZIndex', type: `string | number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tooltip.api.tooltipZIndex' },
    { name: 'tooltipClass', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tooltip.api.tooltipClass' },
    { name: 'tooltipUnstyled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tooltip.api.tooltipUnstyled' },
    { name: 'tooltipOptions', type: `CyrTooltipOptions | null`, defaultValue: `undefined`, descriptionKey: 'components.tooltip.api.tooltipOptions' },
  ],
  interfaces: [
    {
      name: 'CyrTooltipOptions',
      descriptionKey: 'components.tooltip.interfaces.options.description',
      props: [
        { name: 'tooltipLabel?', type: `CyrTooltipContent`, descriptionKey: 'components.tooltip.api.cyrTooltip' },
        { name: 'tooltipPosition?', type: `CyrTooltipPosition`, descriptionKey: 'components.tooltip.api.tooltipPosition' },
        { name: 'tooltipEvent?', type: `CyrTooltipEvent`, descriptionKey: 'components.tooltip.api.tooltipEvent' },
        { name: 'tooltipShowDelay?', type: `number`, descriptionKey: 'components.tooltip.api.tooltipShowDelay' },
        { name: 'tooltipHideDelay?', type: `number`, descriptionKey: 'components.tooltip.api.tooltipHideDelay' },
        { name: 'tooltipLife?', type: `number`, descriptionKey: 'components.tooltip.api.tooltipLife' },
        { name: 'tooltipPositionTop?', type: `number`, descriptionKey: 'components.tooltip.api.tooltipPositionTop' },
        { name: 'tooltipPositionLeft?', type: `number`, descriptionKey: 'components.tooltip.api.tooltipPositionLeft' },
        { name: 'tooltipAutoHide?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipAutoHide' },
        { name: 'tooltipFitContent?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipFitContent' },
        { name: 'tooltipHideOnEscape?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipHideOnEscape' },
        { name: 'tooltipShowOnEllipsis?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipShowOnEllipsis' },
        { name: 'tooltipEscape?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipEscape' },
        { name: 'tooltipZIndex?', type: `string | number`, descriptionKey: 'components.tooltip.api.tooltipZIndex' },
        { name: 'tooltipDisabled?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipDisabled' },
        { name: 'tooltipClass?', type: `string`, descriptionKey: 'components.tooltip.api.tooltipClass' },
        { name: 'tooltipAppendTo?', type: `CyrAppendToTarget`, descriptionKey: 'components.tooltip.api.tooltipAppendTo' },
        { name: 'tooltipUnstyled?', type: `boolean`, descriptionKey: 'components.tooltip.api.tooltipUnstyled' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.tooltip.examples.basic.title',
      descriptionKey: 'components.tooltip.examples.basic.description',
      usageHtml: `<cyr-button variant="outline" cyrTooltip="Help text">Hover</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'position',
      titleKey: 'components.tooltip.examples.position.title',
      descriptionKey: 'components.tooltip.examples.position.description',
      usageHtml: `<cyr-input-text placeholder="Right" cyrTooltip="Shown to your team" tooltipPosition="right" />
<cyr-input-text placeholder="Top" cyrTooltip="Shown to your team" tooltipPosition="top" />
<cyr-input-text placeholder="Bottom" cyrTooltip="Shown to your team" tooltipPosition="bottom" />
<cyr-input-text placeholder="Left" cyrTooltip="Shown to your team" tooltipPosition="left" />`,
      keyboard: [],
    },
    {
      id: 'delay',
      titleKey: 'components.tooltip.examples.delay.title',
      descriptionKey: 'components.tooltip.examples.delay.description',
      usageHtml: `<cyr-button cyrTooltip="Help" [tooltipShowDelay]="500" [tooltipHideDelay]="1000">
  500 ms / 1000 ms
</cyr-button>
<cyr-button cyrTooltip="Help" [tooltipShowDelay]="1000" [tooltipHideDelay]="500">
  1000 ms / 500 ms
</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'event',
      titleKey: 'components.tooltip.examples.event.title',
      descriptionKey: 'components.tooltip.examples.event.description',
      usageHtml: `<cyr-input-text
  placeholder="Focus to see the tooltip"
  cyrTooltip="Shown to your team"
  tooltipEvent="focus"
/>`,
      keyboard: [],
    },
    {
      id: 'auto-hide',
      titleKey: 'components.tooltip.examples.autoHide.title',
      descriptionKey: 'components.tooltip.examples.autoHide.description',
      usageHtml: `<cyr-button cyrTooltip="Stays visible over the tooltip" [tooltipAutoHide]="false">
  autoHide: false
</cyr-button>
<cyr-button cyrTooltip="Hides on leave" [tooltipAutoHide]="true">
  autoHide: true
</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'custom',
      titleKey: 'components.tooltip.examples.custom.title',
      descriptionKey: 'components.tooltip.examples.custom.description',
      usageHtml: `<ng-template #ayuda>
  <span class="flex flex-col gap-ui-1 text-left">
    <strong>Shortcut</strong>
    <span>Save with Ctrl + S</span>
  </span>
</ng-template>
<cyr-button [cyrTooltip]="ayuda" tooltipPosition="bottom">Custom</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'options',
      titleKey: 'components.tooltip.examples.options.title',
      descriptionKey: 'components.tooltip.examples.options.description',
      usageHtml: `<cyr-button cyrTooltip="Help" [tooltipOptions]="tooltipOptions">Options</cyr-button>`,
      usageTs: `import { Component } from '@angular/core';
import { CyrButtonComponent, CyrTooltipDirective, type CyrTooltipOptions } from '@cyrvane/ui';

@Component({
  selector: 'app-tooltip-options',
  imports: [CyrButtonComponent, CyrTooltipDirective],
  template: \`
    <cyr-button cyrTooltip="Help" [tooltipOptions]="tooltipOptions">Options</cyr-button>
  \`,
})
export class TooltipOptionsDemo {
  readonly tooltipOptions: CyrTooltipOptions = {
    tooltipPosition: 'left',
    tooltipEvent: 'hover',
    tooltipShowDelay: 150,
    tooltipHideDelay: 150,
    tooltipAutoHide: false,
    tooltipHideOnEscape: true,
    tooltipDisabled: false,
  };
}`,
      keyboard: [],
    },
    {
      id: 'ellipsis',
      titleKey: 'components.tooltip.examples.ellipsis.title',
      descriptionKey: 'components.tooltip.examples.ellipsis.description',
      usageHtml: `<span class="block w-40 truncate" tabindex="0" cyrTooltip="Quarterly report for the sales team" tooltipShowOnEllipsis>
  Quarterly report for the sales team
</span>
<span class="block w-40 truncate" tabindex="0" cyrTooltip="Short text" tooltipShowOnEllipsis>Short text</span>`,
      keyboard: [],
    },
    {
      id: 'life',
      titleKey: 'components.tooltip.examples.life.title',
      descriptionKey: 'components.tooltip.examples.life.description',
      usageHtml: `<cyr-button cyrTooltip="Copied" tooltipEvent="focus" [tooltipLife]="1500">Copy</cyr-button>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tooltip.accessibility.screenReader',
    snippet: `<cyr-button cyrTooltip="Save changes" ariaLabel="Save">
  <cyr-icon name="check" />
</cyr-button>`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.tooltip.accessibility.tab' },
      { key: 'escape', descriptionKey: 'components.tooltip.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
