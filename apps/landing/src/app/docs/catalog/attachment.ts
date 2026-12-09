import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'attachment',
  name: 'Attachment',
  category: 'ai',
  descriptionKey: 'components.attachment.description',
  importStatement: `import { CyrAttachmentComponent, CyrAttachmentGroupComponent } from '@cyrvane/ui';`,
  selector: 'cyr-attachment',
  usageHtml: `<cyr-attachment name="Q3 report.pdf" description="PDF · 2.4 MB" removable />`,
  api: [
    { name: 'name', type: `string`, defaultValue: `—`, descriptionKey: 'components.attachment.api.name' },
    { name: 'description', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.description' },
    { name: 'state', type: `'idle' | 'uploading' | 'processing' | 'error' | 'done'`, defaultValue: `'done'`, descriptionKey: 'components.attachment.api.state' },
    { name: 'progress', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.progress' },
    { name: 'errorText', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.errorText' },
    { name: 'image', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.image' },
    { name: 'imageAlt', type: `string`, defaultValue: `''`, descriptionKey: 'components.attachment.api.imageAlt' },
    { name: 'icon', type: `string`, defaultValue: `'file'`, descriptionKey: 'components.attachment.api.icon' },
    { name: 'size', type: `'md' | 'sm' | 'xs'`, defaultValue: `'md'`, descriptionKey: 'components.attachment.api.size' },
    { name: 'orientation', type: `'horizontal' | 'vertical'`, defaultValue: `'horizontal'`, descriptionKey: 'components.attachment.api.orientation' },
    { name: 'fluid', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.attachment.api.fluid' },
    { name: 'href', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.href' },
    { name: 'target', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.target' },
    { name: 'interactive', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.attachment.api.interactive' },
    { name: 'popup', type: `'dialog' | 'menu' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.attachment.api.popup' },
    { name: 'removable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.attachment.api.removable' },
    { name: 'retryable', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.attachment.api.retryable' },
  ],
  emitters: [
    { name: 'removed', parameters: 'void', descriptionKey: 'components.attachment.emitters.removed' },
    { name: 'retry', parameters: 'void', descriptionKey: 'components.attachment.emitters.retry' },
    { name: 'activate', parameters: 'void', descriptionKey: 'components.attachment.emitters.activate' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.attachment.examples.basic.title',
      descriptionKey: 'components.attachment.examples.basic.description',
      usageHtml: `<cyr-attachment name="Quarterly report.pdf" description="PDF · 2.4 MB" removable />`,
      keyboard: [],
    },
    {
      id: 'image',
      titleKey: 'components.attachment.examples.image.title',
      descriptionKey: 'components.attachment.examples.image.description',
      usageHtml: `<cyr-attachment name="aurora.png" description="PNG · 6 KB" image="/images/aurora.png" removable />`,
      keyboard: [],
    },
    {
      id: 'states',
      titleKey: 'components.attachment.examples.states.title',
      descriptionKey: 'components.attachment.examples.states.description',
      usageHtml: `<div class="flex w-full max-w-md flex-col gap-2">
  <cyr-attachment fluid name="Roadmap.pdf" description="PDF · 1.8 MB" state="idle" removable />
  <cyr-attachment fluid name="Budget.xlsx" state="uploading" [progress]="64" removable />
  <cyr-attachment fluid name="Contract.pdf" state="processing" />
  <cyr-attachment fluid name="Video.mov" state="error" errorText="File larger than 50 MB" retryable removable />
  <cyr-attachment fluid name="Notes.txt" description="TXT · 4 KB" removable />
</div>`,
      keyboard: [],
    },
    {
      id: 'fluid',
      titleKey: 'components.attachment.examples.fluid.title',
      descriptionKey: 'components.attachment.examples.fluid.description',
      usageHtml: `<div class="w-full max-w-lg">
  <cyr-attachment fluid name="Quarterly report.pdf" description="PDF · 2.4 MB" removable />
</div>`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.attachment.examples.sizes.title',
      descriptionKey: 'components.attachment.examples.sizes.description',
      usageHtml: `<div class="flex flex-col items-start gap-2">
  <cyr-attachment name="Quarterly report.pdf" description="PDF · 2.4 MB" />
  <cyr-attachment size="sm" name="Quarterly report.pdf" description="PDF · 2.4 MB" />
  <cyr-attachment size="xs" name="Quarterly report.pdf" />
</div>`,
      keyboard: [],
    },
    {
      id: 'vertical',
      titleKey: 'components.attachment.examples.vertical.title',
      descriptionKey: 'components.attachment.examples.vertical.description',
      usageHtml: `<cyr-attachment-group ariaLabel="Photos">
  <cyr-attachment orientation="vertical" name="aurora.png" description="6 KB" image="/images/aurora.png" removable />
  <cyr-attachment orientation="vertical" name="lagoon.png" description="6 KB" image="/images/lagoon.png" removable />
  <cyr-attachment orientation="vertical" name="ember.png" description="6 KB" image="/images/ember.png" removable />
</cyr-attachment-group>`,
      keyboard: [],
    },
    {
      id: 'group',
      titleKey: 'components.attachment.examples.group.title',
      descriptionKey: 'components.attachment.examples.group.description',
      usageHtml: `<cyr-attachment-group class="w-full max-w-xl" ariaLabel="Attachments">
  <cyr-attachment size="sm" name="Quarterly report.pdf" description="2.4 MB" removable />
  <cyr-attachment size="sm" name="Budget.xlsx" description="96 KB" removable />
  <cyr-attachment size="sm" name="meadow.png" description="7 KB" image="/images/meadow.png" removable />
  <cyr-attachment size="sm" name="Notes.txt" description="4 KB" removable />
</cyr-attachment-group>`,
      keyboard: [],
    },
    {
      id: 'link',
      titleKey: 'components.attachment.examples.link.title',
      descriptionKey: 'components.attachment.examples.link.description',
      usageHtml: `<cyr-attachment name="Quarterly report.pdf" description="Open in a new tab" href="/files/quarterly-report.pdf" target="_blank" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.attachment.accessibility.screenReader',
    snippet: `<cyr-attachment name="Video.mov" state="error" retryable removable (retry)="upload()" (removed)="cancel()" />`,
    keyboard: [
      { key: 'Tab', descriptionKey: 'components.attachment.accessibility.tab' },
      { key: 'Enter', descriptionKey: 'components.attachment.accessibility.enter' },
    ],
    buttonKeyboard: [],
  },
};
