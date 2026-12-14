import type { ComponentDoc } from './types';
import { textEditorApi, textEditorEmitters } from '../field-docs-api';

export const DOC: ComponentDoc = {
  slug: 'text-editor',
  name: 'Text Editor',
  category: 'form',
  descriptionKey: 'components.text-editor.description',
  importStatement: `import { CyrTextEditorComponent } from '@cyrvane/ui';`,
  selector: 'cyr-text-editor',
  usageHtml: `<cyr-text-editor [(value)]="content" label="Content" />`,
  api: textEditorApi,
  emitters: textEditorEmitters,
  methods: [
    { name: 'focus', parameters: '', descriptionKey: 'components.text-editor.methods.focus' },
    { name: 'setBlock', parameters: 'block: TextEditorBlock', descriptionKey: 'components.text-editor.methods.setBlock' },
    { name: 'insertHtml', parameters: 'html: string', descriptionKey: 'components.text-editor.methods.insertHtml' },
    { name: 'insertText', parameters: 'text: string', descriptionKey: 'components.text-editor.methods.insertText' },
    { name: 'textBeforeCaret', parameters: '', descriptionKey: 'components.text-editor.methods.textBeforeCaret' },
    { name: 'replaceTextBeforeCaret', parameters: 'length: number, html: string', descriptionKey: 'components.text-editor.methods.replaceTextBeforeCaret' },
    { name: 'selectedText', parameters: '', descriptionKey: 'components.text-editor.methods.selectedText' },
    { name: 'selectionRect', parameters: '', descriptionKey: 'components.text-editor.methods.selectionRect' },
    { name: 'wrapSelection', parameters: "tag: 'mark' | 'span' | 'ins' | 'del', attributes?: TextEditorWrapAttributes", descriptionKey: 'components.text-editor.methods.wrapSelection' },
    { name: 'toggleTask', parameters: 'item: HTMLElement', descriptionKey: 'components.text-editor.methods.toggleTask' },
    { name: 'contentElement', parameters: '', descriptionKey: 'components.text-editor.methods.contentElement' },
    { name: 'syncContent', parameters: '', descriptionKey: 'components.text-editor.methods.syncContent' },
  ],
  templates: [
    { name: 'toolbarEnd', type: 'TemplateRef<{ $implicit: TextEditorFormats }>', descriptionKey: 'components.text-editor.templates.toolbarEnd' },
  ],
  interfaces: [
    {
      name: 'TextEditorTextChangeEvent',
      descriptionKey: 'components.text-editor.interfaces.textChangeEvent.description',
      props: [
        { name: 'htmlValue', type: 'string', descriptionKey: 'components.text-editor.interfaces.textChangeEvent.htmlValue' },
        { name: 'textValue', type: 'string', descriptionKey: 'components.text-editor.interfaces.textChangeEvent.textValue' },
        { name: 'originalEvent', type: 'Event | undefined', descriptionKey: 'components.text-editor.interfaces.textChangeEvent.originalEvent' },
      ],
    },
    {
      name: 'TextEditorFormats',
      descriptionKey: 'components.text-editor.interfaces.formats.description',
      props: [
        { name: 'bold | italic | underline | strike', type: 'boolean', descriptionKey: 'components.text-editor.interfaces.formats.bold | italic | underline | strike' },
        { name: 'code | link', type: 'boolean', descriptionKey: 'components.text-editor.interfaces.formats.code | link' },
        { name: 'bulletList | orderedList | taskList', type: 'boolean', descriptionKey: 'components.text-editor.interfaces.formats.bulletList | orderedList | taskList' },
        { name: 'block', type: '\'p\' | \'h1\' | \'h2\' | \'h3\' | \'blockquote\' | \'pre\'', descriptionKey: 'components.text-editor.interfaces.formats.block' },
        { name: 'align', type: '\'left\' | \'center\' | \'right\' | \'justify\'', descriptionKey: 'components.text-editor.interfaces.formats.align' },
      ],
    },
    {
      name: 'TextEditorToolbar',
      descriptionKey: 'components.text-editor.interfaces.toolbar.description',
      props: [
        { name: 'TextEditorTool', type: 'string', descriptionKey: 'components.text-editor.interfaces.toolbar.TextEditorTool' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.shared.examples.basic.title',
      descriptionKey: 'components.shared.examples.basic.description',
      usageHtml: `<cyr-text-editor [(value)]="content" label="Content" />`,
      usageTs: `readonly content = signal('<h2>Release notes</h2><p>Write <strong>rich text</strong> with the toolbar or the keyboard shortcuts.</p>');`,
      keyboard: [],
    },
    {
      id: 'toolbar',
      titleKey: 'components.text-editor.examples.toolbar.title',
      descriptionKey: 'components.text-editor.examples.toolbar.description',
      usageHtml: `<cyr-text-editor [(value)]="comment" [toolbar]="compactToolbar" label="Comment" placeholder="Write a comment" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrTextEditorComponent, type TextEditorToolbar } from '@cyrvane/ui';

@Component({
  selector: 'app-text-editor-toolbar-demo',
  imports: [CyrTextEditorComponent],
  template: \`
    <cyr-text-editor [(value)]="comment" [toolbar]="compactToolbar" label="Comment" placeholder="Write a comment" />
  \`,
})
export class TextEditorToolbarDemo {
  readonly comment = signal('');
  readonly compactToolbar: TextEditorToolbar = [['bold', 'italic', 'underline'], ['bulletList', 'orderedList'], ['link']];
}`,
      keyboard: [],
    },
    {
      id: 'tasks',
      titleKey: 'components.text-editor.examples.tasks.title',
      descriptionKey: 'components.text-editor.examples.tasks.description',
      usageHtml: `<cyr-text-editor [(value)]="checklist" [toolbar]="checklistToolbar" label="Release checklist" />`,
      usageTs: `readonly checklist = signal(
  '<ul data-type="task"><li data-checked="true">Freeze the branch</li><li data-checked="false">Run the migration</li></ul>' +
    '<pre>pnpm run migrate --env=staging</pre>',
);
readonly checklistToolbar: TextEditorToolbar = [['heading'], ['bold', 'italic', 'code'], ['bulletList', 'taskList'], ['codeBlock']];`,
      keyboard: [],
    },
    {
      id: 'methods',
      titleKey: 'components.text-editor.examples.methods.title',
      descriptionKey: 'components.text-editor.examples.methods.description',
      usageHtml: `<cyr-text-editor #editor="cyrTextEditor" [(value)]="reply" label="Reply" />
<div class="mt-3 flex flex-wrap gap-2">
  <cyr-button outlined (click)="editor.insertHtml(replySignature)">Insert signature</cyr-button>
  <cyr-button outlined (click)="editor.wrapSelection('mark', { 'data-comment': 'review' })">Mark for review</cyr-button>
</div>`,
      usageTs: `readonly reply = signal('<p>Thanks for the report. Select a sentence and mark it for review.</p>');
readonly replySignature = '<p>Best regards,<br>The support team</p>';`,
      keyboard: [],
    },
    {
      id: 'toolbarEnd',
      titleKey: 'components.text-editor.examples.toolbarEnd.title',
      descriptionKey: 'components.text-editor.examples.toolbarEnd.description',
      usageHtml: `<cyr-text-editor [(value)]="note" label="Note" (onTextChange)="noteLength.set($event.textValue.length)">
  <ng-template #toolbarEnd>
    <span class="px-2 text-xs text-muted-foreground">{{ noteLength() }} characters</span>
  </ng-template>
</cyr-text-editor>`,
      usageTs: `readonly note = signal('');
readonly noteLength = signal(0);`,
      keyboard: [],
    },
    {
      id: 'height',
      titleKey: 'components.text-editor.examples.height.title',
      descriptionKey: 'components.text-editor.examples.height.description',
      usageHtml: `<cyr-text-editor [(value)]="longText" label="Description" editorClass="min-h-72" />`,
      usageTs: `readonly longText = signal('');`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.text-editor.examples.readonly.title',
      descriptionKey: 'components.text-editor.examples.readonly.description',
      usageHtml: `<cyr-text-editor [value]="article()" label="Article" readonly [showToolbar]="false" />`,
      usageTs: `readonly article = signal('<h3>Getting started</h3><p>This content can be read and selected, but not edited.</p><ul><li>Lists</li><li>Links</li></ul>');`,
      keyboard: [],
    },
    {
      id: 'invalid',
      titleKey: 'components.shared.examples.invalid.title',
      descriptionKey: 'components.shared.examples.invalid.description',
      usageHtml: `<cyr-text-editor invalid invalidText="Content is required." label="Content" />`,
      keyboard: [],
    },
    {
      id: 'disabled',
      titleKey: 'components.shared.examples.disabled.title',
      descriptionKey: 'components.shared.examples.disabled.description',
      usageHtml: `<cyr-text-editor disabled label="Content" />`,
      keyboard: [],
    },
    {
      id: 'helpText',
      titleKey: 'components.shared.examples.helpText.title',
      descriptionKey: 'components.shared.examples.helpText.description',
      usageHtml: `<cyr-text-editor label="Content" helpText="Describe the change in a few lines." />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.text-editor.accessibility.screenReader',
    snippet: `<cyr-text-editor label="Content" />

<span id="editor-label">Message</span>
<cyr-text-editor ariaLabelledBy="editor-label" />

<cyr-text-editor ariaLabel="Message" />`,
    keyboardTitleKey: 'components.text-editor.accessibility.keyboardTitle',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.text-editor.accessibility.tab' },
      { key: 'ctrl + b / i / u', descriptionKey: 'components.text-editor.accessibility.format' },
      { key: 'ctrl + k', descriptionKey: 'components.text-editor.accessibility.link' },
      { key: 'ctrl + enter', descriptionKey: 'components.text-editor.accessibility.task' },
      { key: 'ctrl + z / ctrl + y', descriptionKey: 'components.text-editor.accessibility.history' },
    ],
    buttonKeyboardTitleKey: 'components.text-editor.accessibility.toolbarTitle',
    buttonKeyboard: [
      { key: 'tab', descriptionKey: 'components.text-editor.accessibility.toolbarTab' },
      { key: 'right arrow / left arrow', descriptionKey: 'components.text-editor.accessibility.toolbarArrows' },
      { key: 'home / end', descriptionKey: 'components.text-editor.accessibility.toolbarEdges' },
      { key: 'enter / space', descriptionKey: 'components.text-editor.accessibility.toolbarActivate' },
    ],
    extraKeyboards: [
      {
        titleKey: 'components.text-editor.accessibility.linkTitle',
        keys: [
          { key: 'enter', descriptionKey: 'components.text-editor.accessibility.linkEnter' },
          { key: 'escape', descriptionKey: 'components.text-editor.accessibility.linkEscape' },
        ],
      },
    ],
  },
};
