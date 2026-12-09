import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'mention',
  name: 'Mention',
  category: 'form',
  descriptionKey: 'components.mention.description',
  importStatement: `import { CyrMentionDirective, type CyrMentionItem } from '@cyrvane/ui';`,
  selector: 'input[cyrMention], textarea[cyrMention]',
  usageHtml: `<textarea [cyrMention]="team"></textarea>`,
  api: [
    { name: 'cyrMention', type: `readonly CyrMentionItem[]`, defaultValue: `[]`, descriptionKey: 'components.mention.api.cyrMention' },
    { name: 'mentionTriggers', type: `readonly string[]`, defaultValue: `['@']`, descriptionKey: 'components.mention.api.mentionTriggers' },
    { name: 'mentionFilter', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.mention.api.mentionFilter' },
    { name: 'mentionLimit', type: `number`, defaultValue: `8`, descriptionKey: 'components.mention.api.mentionLimit' },
    { name: 'mentionDisabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.mention.api.mentionDisabled' },
  ],
  emitters: [
    { name: 'search', parameters: 'CyrMentionSearchEvent', descriptionKey: 'components.mention.emitters.search' },
    { name: 'mentioned', parameters: 'CyrMentionSelectEvent', descriptionKey: 'components.mention.emitters.mentioned' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.mention.examples.basic.title',
      descriptionKey: 'components.mention.examples.basic.description',
      usageHtml: `<label class="mb-1 block text-sm font-medium" for="mention-comment">Comment</label>
<textarea id="mention-comment" rows="3" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Use @ to mention" [cyrMention]="team" [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea>
<p class="m-0 mt-2 text-sm text-muted-foreground">{{ comment() }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrMentionDirective, type CyrMentionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-mention-basic-example',
  imports: [CyrMentionDirective],
  templateUrl: './mention-basic-example.html',
})
export class MentionBasicExample {
  readonly team: CyrMentionItem[] = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Design' },
    { value: 'bruno', label: 'Bruno Costa', description: 'Backend' },
    { value: 'carla', label: 'Carla Méndez', description: 'Product' },
    { value: 'diego', label: 'Diego Sosa', description: 'Support' },
  ];
  readonly comment = signal('');
}
`,
      keyboard: [],
    },
    {
      id: 'input',
      titleKey: 'components.mention.examples.input.title',
      descriptionKey: 'components.mention.examples.input.description',
      usageHtml: `<label class="mb-1 block text-sm font-medium" for="mention-chat">Message</label>
<input id="mention-chat" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Type @ to mention" [cyrMention]="team" (mentioned)="last.set($event.item.label ?? $event.item.value)" />
<p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ last() ? 'Mentioned ' + last() : '' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrMentionDirective, type CyrMentionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-mention-input-example',
  imports: [CyrMentionDirective],
  templateUrl: './mention-input-example.html',
})
export class MentionInputExample {
  readonly team: CyrMentionItem[] = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Design' },
    { value: 'bruno', label: 'Bruno Costa', description: 'Backend' },
    { value: 'carla', label: 'Carla Méndez', description: 'Product' },
    { value: 'diego', label: 'Diego Sosa', description: 'Support' },
  ];
  readonly last = signal('');
}
`,
      keyboard: [],
    },
    {
      id: 'triggers',
      titleKey: 'components.mention.examples.triggers.title',
      descriptionKey: 'components.mention.examples.triggers.description',
      usageHtml: `<label class="mb-1 block text-sm font-medium" for="mention-post">Post</label>
<textarea id="mention-post" rows="3" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" [cyrMention]="list()" [mentionTriggers]="['@', '#']" (search)="list.set($event.trigger === '#' ? topics : team)"></textarea>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrMentionDirective, type CyrMentionItem } from '@cyrvane/ui';

@Component({
  selector: 'app-mention-triggers-example',
  imports: [CyrMentionDirective],
  templateUrl: './mention-triggers-example.html',
})
export class MentionTriggersExample {
  readonly team: CyrMentionItem[] = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Design' },
    { value: 'bruno', label: 'Bruno Costa', description: 'Backend' },
    { value: 'carla', label: 'Carla Méndez', description: 'Product' },
    { value: 'diego', label: 'Diego Sosa', description: 'Support' },
  ];
  readonly topics: CyrMentionItem[] = [
    { value: 'release', description: 'Launch plans' },
    { value: 'design', description: 'UI and brand' },
    { value: 'hiring', description: 'Open roles' },
  ];
  readonly list = signal<CyrMentionItem[]>(this.team);
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.mention.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowDown', descriptionKey: 'components.mention.accessibility.arrowdown' },
      { key: 'ArrowUp', descriptionKey: 'components.mention.accessibility.arrowup' },
      { key: 'Enter', descriptionKey: 'components.mention.accessibility.enter' },
      { key: 'Escape', descriptionKey: 'components.mention.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
