import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'tool',
  name: 'Tool',
  category: 'ai',
  descriptionKey: 'components.tool.description',
  importStatement: `import { CyrToolComponent } from '@cyrvane/ui';`,
  selector: 'cyr-tool',
  usageHtml: `<cyr-trace class="w-full max-w-lg" ariaLabel="Tool calls">
  <cyr-tool name="npm run lint" state="input-available" />
  <cyr-tool name="the weather tool" icon="globe" state="output-available" detail="1.2 s" [input]="weatherInput" [output]="weatherOutput" />
  <cyr-tool name="npm test" state="output-error" errorText="2 tests failed in cart.spec.ts" />
  <cyr-tool name="rm -rf dist" state="output-denied" />
</cyr-trace>`,
  api: [
    { name: 'name', type: `string`, defaultValue: `''`, descriptionKey: 'components.tool.api.name' },
    { name: 'state', type: `CyrToolState`, defaultValue: `'input-available'`, descriptionKey: 'components.tool.api.state' },
    { name: 'input', type: `unknown`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.input' },
    { name: 'output', type: `unknown`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.output' },
    { name: 'errorText', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.errorText' },
    { name: 'approved', type: `boolean | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.approved' },
    { name: 'stopped', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tool.api.stopped' },
    { name: 'icon', type: `string`, defaultValue: `'terminal'`, descriptionKey: 'components.tool.api.icon' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.detail' },
    { name: 'approvalTitle', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.approvalTitle' },
    { name: 'approvalDescription', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.tool.api.approvalDescription' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.tool.api.open' },
  ],
  emitters: [
    { name: 'approve', parameters: 'void', descriptionKey: 'components.tool.emitters.approve' },
    { name: 'deny', parameters: 'void', descriptionKey: 'components.tool.emitters.deny' },
  ],
  examples: [
    {
      id: 'states',
      titleKey: 'components.tool.examples.states.title',
      descriptionKey: 'components.tool.examples.states.description',
      usageHtml: `<cyr-trace class="w-full max-w-lg" ariaLabel="Tool calls">
  <cyr-tool name="npm run lint" state="input-available" />
  <cyr-tool name="the weather tool" icon="globe" state="output-available" detail="1.2 s" [input]="weatherInput" [output]="weatherOutput" />
  <cyr-tool name="npm test" state="output-error" errorText="2 tests failed in cart.spec.ts" />
  <cyr-tool name="rm -rf dist" state="output-denied" />
</cyr-trace>`,
      usageTs: `readonly weatherInput = { city: 'Lisbon', unit: 'celsius' };
readonly weatherOutput = { temperature: 21, sky: 'clear', wind: '12 km/h' };`,
      keyboard: [],
    },
    {
      id: 'approval',
      titleKey: 'components.tool.examples.approval.title',
      descriptionKey: 'components.tool.examples.approval.description',
      usageHtml: `<div class="flex w-full max-w-lg flex-col gap-3">
  <cyr-tool
    name="git push origin main"
    approvalTitle="Push 2 commits to main?"
    approvalDescription="The remote branch will include the new checkout flow."
    [state]="pushState()"
    [approved]="pushApproved()"
    [output]="pushOutput()"
    (approve)="answerPush(true)"
    (deny)="answerPush(false)"
  />
  <cyr-button class="self-start" label="Reset" size="small" text (onClick)="pushState.set('approval-requested')" />
</div>`,
      usageTs: `readonly pushState = signal<CyrToolState>('approval-requested');
readonly pushApproved = signal<boolean | undefined>(undefined);
readonly pushOutput = signal<string | undefined>(undefined);

answerPush(approved: boolean): void {
  this.pushApproved.set(approved);
  this.pushState.set(approved ? 'approval-responded' : 'output-denied');
  if (approved) {
    setTimeout(() => {
      this.pushOutput.set('To origin\\n   4f2a1c3..9b7e0d2  main -> main');
      this.pushState.set('output-available');
    }, 1200);
  }
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.tool.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.tool.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.tool.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.tool.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
