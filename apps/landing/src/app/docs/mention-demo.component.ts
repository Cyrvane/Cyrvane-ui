// Live examples of the layout pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrMentionDirective,
  type CyrMentionItem,
} from '@cyrvane/ui';

@Component({
  selector: 'app-mention-basic-demo',
  imports: [CyrMentionDirective],
  template: `
    <label class="mb-1 block text-sm font-medium" for="mention-comment">Comment</label>
    <textarea id="mention-comment" rows="3" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Use @ to mention" [cyrMention]="team" [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea>
    <p class="m-0 mt-2 text-sm text-muted-foreground">{{ comment() }}</p>
  `,
})
export class MentionBasicDemo {
  readonly team: CyrMentionItem[] = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Design' },
    { value: 'bruno', label: 'Bruno Costa', description: 'Backend' },
    { value: 'carla', label: 'Carla Méndez', description: 'Product' },
    { value: 'diego', label: 'Diego Sosa', description: 'Support' },
  ];
  readonly comment = signal('');
}

@Component({
  selector: 'app-mention-input-demo',
  imports: [CyrMentionDirective],
  template: `
    <label class="mb-1 block text-sm font-medium" for="mention-chat">Message</label>
    <input id="mention-chat" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Type @ to mention" [cyrMention]="team" (mentioned)="last.set($event.item.label ?? $event.item.value)" />
    <p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ last() ? 'Mentioned ' + last() : '' }}</p>
  `,
})
export class MentionInputDemo {
  readonly team: CyrMentionItem[] = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Design' },
    { value: 'bruno', label: 'Bruno Costa', description: 'Backend' },
    { value: 'carla', label: 'Carla Méndez', description: 'Product' },
    { value: 'diego', label: 'Diego Sosa', description: 'Support' },
  ];
  readonly last = signal('');
}

@Component({
  selector: 'app-mention-triggers-demo',
  imports: [CyrMentionDirective],
  template: `
    <label class="mb-1 block text-sm font-medium" for="mention-post">Post</label>
    <textarea id="mention-post" rows="3" class="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 text-sm" [cyrMention]="list()" [mentionTriggers]="['@', '#']" (search)="list.set($event.trigger === '#' ? topics : team)"></textarea>
  `,
})
export class MentionTriggersDemo {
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

@Component({
  selector: 'app-mention-demo',
  imports: [MentionBasicDemo, MentionInputDemo, MentionTriggersDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('input') {
        <app-mention-input-demo />
      }
      @case ('triggers') {
        <app-mention-triggers-demo />
      }
      @default {
        <app-mention-basic-demo />
      }
    }
  `,
})
export class MentionDemoComponent {
  readonly example = input('preview');
}
