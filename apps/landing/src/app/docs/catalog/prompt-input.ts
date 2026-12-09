import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'prompt-input',
  name: 'Prompt Input',
  category: 'ai',
  descriptionKey: 'components.prompt-input.description',
  importStatement: `import { CyrPromptInputComponent } from '@cyrvane/ui';`,
  selector: 'cyr-prompt-input',
  usageHtml: `<div class="flex w-full max-w-xl flex-col gap-2">
  <cyr-prompt-input [(value)]="prompt" (submitted)="addPrompt($event.text)" />
  @for (text of sentPrompts(); track $index) {
    <p class="m-0 text-sm text-muted-foreground">Sent: {{ text }}</p>
  }
</div>`,
  api: [
    { name: 'value', type: `string`, defaultValue: `''`, descriptionKey: 'components.prompt-input.api.value' },
    { name: 'files', type: `readonly File[]`, defaultValue: `[]`, descriptionKey: 'components.prompt-input.api.files' },
    { name: 'status', type: `'ready' | 'submitted' | 'streaming' | 'error'`, defaultValue: `'ready'`, descriptionKey: 'components.prompt-input.api.status' },
    { name: 'placeholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.prompt-input.api.placeholder' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.prompt-input.api.disabled' },
    { name: 'attachable', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.prompt-input.api.attachable' },
    { name: 'accept', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.prompt-input.api.accept' },
    { name: 'multiple', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.prompt-input.api.multiple' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.prompt-input.api.ariaLabel' },
  ],
  emitters: [
    { name: 'submitted', parameters: 'CyrPromptInputSubmitEvent', descriptionKey: 'components.prompt-input.emitters.submitted' },
    { name: 'stop', parameters: 'void', descriptionKey: 'components.prompt-input.emitters.stop' },
    { name: 'valueChange', parameters: 'string', descriptionKey: 'components.prompt-input.emitters.valueChange' },
    { name: 'filesChange', parameters: 'readonly File[]', descriptionKey: 'components.prompt-input.emitters.filesChange' },
  ],
  methods: [
    { name: 'focus', parameters: '', descriptionKey: 'components.prompt-input.methods.focus' },
  ],
  templates: [
    { name: 'cyrPromptInputTools', type: 'attribute', descriptionKey: 'components.prompt-input.templates.cyrPromptInputTools' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.prompt-input.examples.basic.title',
      descriptionKey: 'components.prompt-input.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-xl flex-col gap-2">
  <cyr-prompt-input [(value)]="prompt" (submitted)="addPrompt($event.text)" />
  @for (text of sentPrompts(); track $index) {
    <p class="m-0 text-sm text-muted-foreground">Sent: {{ text }}</p>
  }
</div>`,
      usageTs: `readonly prompt = signal('');
readonly sentPrompts = signal<string[]>([]);

addPrompt(text: string): void {
  this.sentPrompts.update((list) => [text, ...list]);
}`,
      keyboard: [],
    },
    {
      id: 'tools',
      titleKey: 'components.prompt-input.examples.tools.title',
      descriptionKey: 'components.prompt-input.examples.tools.description',
      usageHtml: `<cyr-prompt-input class="w-full max-w-xl" placeholder="Describe the change">
  <cyr-select cyrPromptInputTools size="small" ariaLabel="Model" optionLabel="label" optionValue="value" [options]="promptModels" [(value)]="promptModel" />
</cyr-prompt-input>`,
      usageTs: `readonly promptModels = [
  { label: 'Nimbus Mini', value: 'nimbus-mini' },
  { label: 'Nimbus Pro', value: 'nimbus-pro' },
];
readonly promptModel = signal('nimbus-mini');`,
      keyboard: [],
    },
    {
      id: 'status',
      titleKey: 'components.prompt-input.examples.status.title',
      descriptionKey: 'components.prompt-input.examples.status.description',
      usageHtml: `<div class="flex w-full max-w-xl flex-col gap-2">
  <cyr-prompt-input [status]="promptStatus()" (submitted)="simulateAnswer()" (stop)="stopSimulation()" />
  <p class="m-0 text-sm text-muted-foreground">Status: {{ promptStatus() }}</p>
</div>`,
      usageTs: `readonly promptStatus = signal<CyrPromptInputStatus>('ready');
private promptTimer: ReturnType<typeof setTimeout> | undefined;

simulateAnswer(): void {
  this.promptStatus.set('submitted');
  this.promptTimer = setTimeout(() => {
    this.promptStatus.set('streaming');
    this.promptTimer = setTimeout(() => this.promptStatus.set('ready'), 3000);
  }, 1000);
}

stopSimulation(): void {
  clearTimeout(this.promptTimer);
  this.promptStatus.set('ready');
}`,
      keyboard: [],
    },
    {
      id: 'attachments',
      titleKey: 'components.prompt-input.examples.attachments.title',
      descriptionKey: 'components.prompt-input.examples.attachments.description',
      usageHtml: `<cyr-prompt-input class="w-full max-w-xl" accept="image/*" placeholder="Ask about an image" [(files)]="promptFiles" />`,
      usageTs: `readonly promptFiles = signal<readonly File[]>([]);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.prompt-input.accessibility.screenReader',
    keyboard: [
      { key: 'enter', descriptionKey: 'components.prompt-input.accessibility.enter' },
      { key: 'shift + enter', descriptionKey: 'components.prompt-input.accessibility.shiftEnter' },
      { key: 'tab', descriptionKey: 'components.prompt-input.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
