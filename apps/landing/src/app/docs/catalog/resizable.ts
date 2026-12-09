import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'resizable',
  name: 'Resizable',
  category: 'layout',
  descriptionKey: 'components.resizable.description',
  importStatement: `import { CyrResizableComponent, CyrResizableHandleComponent, CyrResizablePanelComponent } from '@cyrvane/ui';`,
  selector: 'cyr-resizable',
  usageHtml: `<cyr-resizable>
  <cyr-resizable-panel [defaultSize]="30">Sidebar</cyr-resizable-panel>
  <cyr-resizable-handle />
  <cyr-resizable-panel>Content</cyr-resizable-panel>
</cyr-resizable>`,
  api: [
    { name: 'orientation', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.resizable.api.orientation' },
    { name: 'defaultSize', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.resizable.api.defaultSize' },
    { name: 'minSize', type: `number`, defaultValue: `0`, descriptionKey: 'components.resizable.api.minSize' },
    { name: 'maxSize', type: `number`, defaultValue: `100`, descriptionKey: 'components.resizable.api.maxSize' },
    { name: 'withHandle', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.resizable.api.withHandle' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.resizable.api.ariaLabel' },
    { name: 'keyboardStep', type: `number`, defaultValue: `5`, descriptionKey: 'components.resizable.api.keyboardStep' },
  ],
  emitters: [
    { name: 'layoutChange', parameters: 'number[]', descriptionKey: 'components.resizable.emitters.layoutChange' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.resizable.examples.basic.title',
      descriptionKey: 'components.resizable.examples.basic.description',
      usageHtml: `<cyr-resizable class="h-56 w-full max-w-xl rounded-lg border border-border">
  <cyr-resizable-panel [defaultSize]="35" [minSize]="20">
    <div class="flex h-full items-center justify-center text-sm font-medium">Sidebar</div>
  </cyr-resizable-panel>
  <cyr-resizable-handle />
  <cyr-resizable-panel [minSize]="30">
    <div class="flex h-full items-center justify-center text-sm font-medium">Content</div>
  </cyr-resizable-panel>
</cyr-resizable>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.resizable.examples.vertical.title',
      descriptionKey: 'components.resizable.examples.vertical.description',
      usageHtml: `<cyr-resizable orientation="vertical" class="h-72 w-full max-w-xl rounded-lg border border-border">
  <cyr-resizable-panel [defaultSize]="30">
    <div class="flex h-full items-center justify-center text-sm font-medium">Header</div>
  </cyr-resizable-panel>
  <cyr-resizable-handle />
  <cyr-resizable-panel>
    <div class="flex h-full items-center justify-center text-sm font-medium">Content</div>
  </cyr-resizable-panel>
</cyr-resizable>`,
      keyboard: [],
    },
    {
      id: 'handle',
      titleKey: 'components.resizable.examples.handle.title',
      descriptionKey: 'components.resizable.examples.handle.description',
      usageHtml: `<cyr-resizable class="h-56 w-full max-w-xl rounded-lg border border-border">
  <cyr-resizable-panel [defaultSize]="50">
    <div class="flex h-full items-center justify-center text-sm font-medium">One</div>
  </cyr-resizable-panel>
  <cyr-resizable-handle withHandle />
  <cyr-resizable-panel>
    <div class="flex h-full items-center justify-center text-sm font-medium">Two</div>
  </cyr-resizable-panel>
</cyr-resizable>`,
      keyboard: [],
    },
    {
      id: 'nested',
      titleKey: 'components.resizable.examples.nested.title',
      descriptionKey: 'components.resizable.examples.nested.description',
      usageHtml: `<cyr-resizable class="h-72 w-full max-w-xl rounded-lg border border-border">
  <cyr-resizable-panel [defaultSize]="40">
    <div class="flex h-full items-center justify-center text-sm font-medium">Files</div>
  </cyr-resizable-panel>
  <cyr-resizable-handle withHandle />
  <cyr-resizable-panel>
    <cyr-resizable orientation="vertical">
      <cyr-resizable-panel [defaultSize]="65">
        <div class="flex h-full items-center justify-center text-sm font-medium">Editor</div>
      </cyr-resizable-panel>
      <cyr-resizable-handle withHandle />
      <cyr-resizable-panel>
        <div class="flex h-full items-center justify-center text-sm font-medium">Terminal</div>
      </cyr-resizable-panel>
    </cyr-resizable>
  </cyr-resizable-panel>
</cyr-resizable>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.resizable.accessibility.screenReader',
    snippet: `<cyr-resizable>
  <cyr-resizable-panel [defaultSize]="30">…</cyr-resizable-panel>
  <cyr-resizable-handle ariaLabel="Resize sidebar" />
  <cyr-resizable-panel>…</cyr-resizable-panel>
</cyr-resizable>`,
    keyboard: [
      { key: 'Arrow keys', descriptionKey: 'components.resizable.accessibility.arrows' },
      { key: 'Home', descriptionKey: 'components.resizable.accessibility.home' },
      { key: 'End', descriptionKey: 'components.resizable.accessibility.end' },
    ],
    buttonKeyboard: [],
  },
};
