import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'subagent',
  name: 'Subagent',
  category: 'ai',
  descriptionKey: 'components.subagent.description',
  importStatement: `import { CyrSubagentComponent } from '@cyrvane/ui';`,
  selector: 'cyr-subagent',
  usageHtml: `<div class="flex w-full max-w-lg flex-col gap-1">
  <cyr-subagent
    name="the research agent"
    detail="24 s"
    model="Nimbus Pro"
    task="Compare three charting approaches for the dashboard."
    result="Canvas is the fastest for 10,000 points; SVG is easier to style for small series."
    [tools]="researchCalls"
    [(open)]="researchOpen"
  />
  <cyr-subagent name="the review agent" state="running" [tools]="reviewCalls" />
</div>`,
  api: [
    { name: 'name', type: `string`, defaultValue: `''`, descriptionKey: 'components.subagent.api.name' },
    { name: 'state', type: `'running' | 'done' | 'error'`, defaultValue: `'done'`, descriptionKey: 'components.subagent.api.state' },
    { name: 'task', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.subagent.api.task' },
    { name: 'tools', type: `readonly CyrToolCall[]`, defaultValue: `[]`, descriptionKey: 'components.subagent.api.tools' },
    { name: 'result', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.subagent.api.result' },
    { name: 'model', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.subagent.api.model' },
    { name: 'detail', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.subagent.api.detail' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.subagent.api.open' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.subagent.examples.basic.title',
      descriptionKey: 'components.subagent.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-lg flex-col gap-1">
  <cyr-subagent
    name="the research agent"
    detail="24 s"
    model="Nimbus Pro"
    task="Compare three charting approaches for the dashboard."
    result="Canvas is the fastest for 10,000 points; SVG is easier to style for small series."
    [tools]="researchCalls"
    [(open)]="researchOpen"
  />
  <cyr-subagent name="the review agent" state="running" [tools]="reviewCalls" />
</div>`,
      usageTs: `readonly researchCalls: CyrToolCall[] = [
  { id: 'r1', name: 'web search', state: 'output-available', input: { query: 'canvas vs svg charts' }, output: '8 results' },
  { id: 'r2', name: 'read page', state: 'output-available', output: 'Read 2 articles' },
];
readonly reviewCalls: CyrToolCall[] = [{ id: 'v1', name: 'npm run lint', state: 'input-available' }];
readonly researchOpen = signal(true);`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.subagent.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.subagent.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.subagent.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.subagent.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
