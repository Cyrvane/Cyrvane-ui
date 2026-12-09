import type { ComponentDoc } from './types';
import { fileUploadApi, fileUploadEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'file-upload',
  name: 'File Upload',
  category: 'form',
  descriptionKey: 'components.file-upload.description',
  importStatement: `import { CyrFileUploadComponent } from '@cyrvane/ui';`,
  selector: 'cyr-file-upload',
  usageHtml: `<cyr-file-upload [(files)]="files" [multiple]="true" />`,
  api: fileUploadApi,
  emitters: fileUploadEmitters,
  templates: [
    { name: 'file', type: 'TemplateRef<FileUploadFileTemplateContext>', descriptionKey: 'components.file-upload.templates.file' },
    { name: 'header', type: 'TemplateRef<FileUploadHeaderTemplateContext>', descriptionKey: 'components.file-upload.templates.header' },
    { name: 'toolbar', type: 'TemplateRef<void>', descriptionKey: 'components.file-upload.templates.toolbar' },
    { name: 'content', type: 'TemplateRef<FileUploadContentTemplateContext>', descriptionKey: 'components.file-upload.templates.content' },
    { name: 'empty', type: 'TemplateRef<void>', descriptionKey: 'components.file-upload.templates.empty' },
    { name: 'filelabel', type: 'TemplateRef<FileUploadFileLabelTemplateContext>', descriptionKey: 'components.file-upload.templates.filelabel' },
    { name: 'chooseicon', type: 'TemplateRef<void>', descriptionKey: 'components.file-upload.templates.chooseicon' },
    { name: 'uploadicon', type: 'TemplateRef<void>', descriptionKey: 'components.file-upload.templates.uploadicon' },
    { name: 'cancelicon', type: 'TemplateRef<void>', descriptionKey: 'components.file-upload.templates.cancelicon' },
  ],
  methods: [
    { name: 'choose', parameters: '—', descriptionKey: 'components.file-upload.methods.choose' },
    { name: 'upload', parameters: '—', descriptionKey: 'components.file-upload.methods.upload' },
    { name: 'clear', parameters: '—', descriptionKey: 'components.file-upload.methods.clear' },
    { name: 'remove', parameters: 'event: Event, index: number', descriptionKey: 'components.file-upload.methods.remove' },
    { name: 'removeUploadedFile', parameters: 'index: number', descriptionKey: 'components.file-upload.methods.removeUploadedFile' },
  ],
  interfaces: [
    {
      name: 'FileSelectEvent',
      descriptionKey: 'components.file-upload.interfaces.selectEvent.description',
      props: [
        { name: 'originalEvent', type: 'Event', descriptionKey: 'components.file-upload.interfaces.selectEvent.originalEvent' },
        { name: 'files', type: 'readonly File[]', descriptionKey: 'components.file-upload.interfaces.selectEvent.files' },
        { name: 'currentFiles', type: 'readonly File[]', descriptionKey: 'components.file-upload.interfaces.selectEvent.currentFiles' },
      ],
    },
    {
      name: 'FileUploadHandlerEvent',
      descriptionKey: 'components.file-upload.interfaces.handlerEvent.description',
      props: [
        { name: 'files', type: 'readonly File[]', descriptionKey: 'components.file-upload.interfaces.handlerEvent.files' },
        { name: 'complete', type: '() => void', descriptionKey: 'components.file-upload.interfaces.handlerEvent.complete' },
      ],
    },
    {
      name: 'FileUploadEvent',
      descriptionKey: 'components.file-upload.interfaces.uploadEvent.description',
      props: [
        { name: 'originalEvent', type: 'ProgressEvent', descriptionKey: 'components.file-upload.interfaces.uploadEvent.originalEvent' },
        { name: 'xhr', type: 'XMLHttpRequest', descriptionKey: 'components.file-upload.interfaces.uploadEvent.xhr' },
        { name: 'files', type: 'readonly File[]', descriptionKey: 'components.file-upload.interfaces.uploadEvent.files' },
      ],
    },
    {
      name: 'FileUploadErrorEvent',
      descriptionKey: 'components.file-upload.interfaces.errorEvent.description',
      props: [
        { name: 'xhr', type: 'XMLHttpRequest', descriptionKey: 'components.file-upload.interfaces.errorEvent.xhr' },
        { name: 'files', type: 'readonly File[]', descriptionKey: 'components.file-upload.interfaces.errorEvent.files' },
      ],
    },
    {
      name: 'FileProgressEvent',
      descriptionKey: 'components.file-upload.interfaces.progressEvent.description',
      props: [
        { name: 'originalEvent', type: 'ProgressEvent', descriptionKey: 'components.file-upload.interfaces.progressEvent.originalEvent' },
        { name: 'progress', type: 'number', descriptionKey: 'components.file-upload.interfaces.progressEvent.progress' },
      ],
    },
    {
      name: 'FileUploadFileTemplateContext',
      descriptionKey: 'components.file-upload.interfaces.fileContext.description',
      props: [
        { name: '$implicit', type: 'File', descriptionKey: 'components.file-upload.interfaces.fileContext.$implicit' },
        { name: 'index', type: 'number', descriptionKey: 'components.file-upload.interfaces.fileContext.index' },
        { name: 'remove', type: '(event: Event) => void', descriptionKey: 'components.file-upload.interfaces.fileContext.remove' },
      ],
    },
    {
      name: 'FileUploadMessage',
      descriptionKey: 'components.file-upload.interfaces.message.description',
      props: [
        { name: 'kind', type: '\'size\' | \'type\' | \'limit\'', descriptionKey: 'components.file-upload.interfaces.message.kind' },
        { name: 'summary', type: 'string', descriptionKey: 'components.file-upload.interfaces.message.summary' },
        { name: 'detail', type: 'string', descriptionKey: 'components.file-upload.interfaces.message.detail' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-file-upload
  [(files)]="photos"
  label="Photos"
  multiple
  accept="image/*"
  [maxFileSize]="1000000"
  customUpload
  (uploadHandler)="simulateUpload($event)"
/>`,
      usageTs: `readonly photos = signal<readonly File[]>([]);

simulateUpload(event: FileUploadHandlerEvent): void {
  // Replace with your own request.
  setTimeout(() => event.complete(), 800);
}`,
      keyboard: [],
    },
    {
      id: 'server',
      titleKey: 'components.file-upload.examples.server.title',
      descriptionKey: 'components.file-upload.examples.server.description',
      usageHtml: `<cyr-file-upload
  label="Documents"
  url="/api/upload"
  name="documents"
  multiple
  accept=".pdf,.docx"
  [headers]="{ Authorization: 'Bearer ' + token() }"
  (onUpload)="uploaded($event)"
  (onError)="failed($event)"
/>`,
      usageTs: `readonly token = signal('');

uploaded(event: FileUploadEvent): void {
  console.log(event.xhr.status, event.files);
}

failed(event: FileUploadErrorEvent): void {
  console.error(event.xhr.status);
}`,
      keyboard: [],
    },
    {
      id: 'basicMode',
      titleKey: 'components.file-upload.examples.basicMode.title',
      descriptionKey: 'components.file-upload.examples.basicMode.description',
      usageHtml: `<cyr-file-upload mode="basic" label="Avatar" accept="image/*" customUpload (uploadHandler)="simulateUpload($event)" />`,
      keyboard: [],
    },
    {
      id: 'auto',
      titleKey: 'components.file-upload.examples.auto.title',
      descriptionKey: 'components.file-upload.examples.auto.description',
      usageHtml: `<cyr-file-upload mode="basic" label="Avatar" accept="image/*" auto chooseLabel="Choose and upload" customUpload (uploadHandler)="simulateUpload($event)" />`,
      keyboard: [],
    },
    {
      id: 'validation',
      titleKey: 'components.file-upload.examples.validation.title',
      descriptionKey: 'components.file-upload.examples.validation.description',
      usageHtml: `<cyr-file-upload
  label="Images"
  multiple
  accept="image/png,image/jpeg"
  [maxFileSize]="500000"
  [fileLimit]="3"
  helpText="PNG or JPG, up to 500 KB, 3 files at most."
/>`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.file-upload.examples.template.title',
      descriptionKey: 'components.file-upload.examples.template.description',
      usageHtml: `<cyr-file-upload label="Attachments" multiple>
  <ng-template #file let-file let-remove="remove">
    <span class="flex-1 truncate">{{ file.name }}</span>
    <cyr-button variant="ghost" size="sm" [ariaLabel]="'Remove ' + file.name" (pressed)="remove($event)">Remove</cyr-button>
  </ng-template>
  <ng-template #empty>
    <p class="text-sm text-muted-foreground">No attachments yet. Drop files here or use Choose.</p>
  </ng-template>
</cyr-file-upload>`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-file-upload invalid invalidText="Attach your resume." label="Resume" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-file-upload disabled label="Resume" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-file-upload label="Resume" accept=".pdf" helpText="PDF only." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.file-upload.accessibility.screenReader',
    snippet: `<cyr-file-upload label="Resume" helpText="PDF only, up to 2 MB." accept=".pdf" />

<cyr-file-upload mode="basic" ariaLabel="Profile photo" accept="image/*" />`,
    keyboardTitleKey: 'components.file-upload.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.file-upload.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.file-upload.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.file-upload.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
