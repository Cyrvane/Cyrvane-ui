import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'ai-chat',
  name: 'AI Chat',
  category: 'ai',
  descriptionKey: 'components.ai-chat.description',
  importStatement: `import { CyrChatComponent, CyrChatMessageDirective, CyrChatComposerDirective } from '@cyrvane/ui';`,
  selector: 'cyr-chat',
  usageHtml: `<div class="flex w-full max-w-2xl flex-col gap-2">
  <cyr-button class="self-end" label="New chat" size="small" outlined icon="plus" (onClick)="newChat()" />
  <cyr-chat
    class="h-[30rem]"
    layout="assistant"
    currentUserId="me"
    emptyMessage="What should we build today?"
    [messages]="chatMessages()"
    [users]="chatUsers"
    (messageAction)="onChatAction($event)"
  >
    <ng-template cyrChatMessage let-message>
      @if (chatExtras()[message.id]; as extra) {
        <cyr-reasoning class="mb-2" [text]="extra.reasoning" [streaming]="extra.thinking" />
      }
      <p class="m-0 whitespace-pre-wrap">{{ message.text }}</p>
      @if (chatExtras()[message.id]?.sources; as sources) {
        <cyr-sources class="mt-2" [sources]="sources" />
      }
    </ng-template>
    <cyr-suggestions cyrChatEmpty class="w-full max-w-md" [suggestions]="chatStarters" (select)="ask($event)" />
    <cyr-prompt-input
      cyrChatComposer
      class="p-3"
      [(value)]="chatDraft"
      [status]="chatStatus()"
      (submitted)="ask($event.text)"
      (stop)="stopAnswer()"
    />
  </cyr-chat>
</div>`,
  api: [
    { name: 'layout', type: `'messaging' | 'assistant'`, defaultValue: `'messaging'`, descriptionKey: 'components.ai-chat.api.layout' },
    { name: 'messages', type: `readonly CyrChatMessage[]`, defaultValue: `—`, descriptionKey: 'components.ai-chat.api.messages' },
    { name: 'users', type: `readonly CyrChatUser[]`, defaultValue: `[]`, descriptionKey: 'components.ai-chat.api.users' },
    { name: 'currentUserId', type: `string`, defaultValue: `—`, descriptionKey: 'components.ai-chat.api.currentUserId' },
    { name: 'emptyMessage', type: `string`, defaultValue: `''`, descriptionKey: 'components.ai-chat.api.emptyMessage' },
  ],
  emitters: [
    { name: 'messageAction', parameters: 'CyrChatMessageActionEvent', descriptionKey: 'components.ai-chat.emitters.messageAction' },
    { name: 'send', parameters: 'CyrChatSendEvent', descriptionKey: 'components.ai-chat.emitters.send' },
  ],
  methods: [
    { name: 'scrollToBottom', parameters: '', descriptionKey: 'components.ai-chat.methods.scrollToBottom' },
  ],
  templates: [
    { name: 'cyrChatComposer', type: 'attribute', descriptionKey: 'components.ai-chat.templates.cyrChatComposer' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.ai-chat.examples.basic.title',
      descriptionKey: 'components.ai-chat.examples.basic.description',
      usageHtml: `<div class="flex w-full max-w-2xl flex-col gap-2">
  <cyr-button class="self-end" label="New chat" size="small" outlined icon="plus" (onClick)="newChat()" />
  <cyr-chat
    class="h-[30rem]"
    layout="assistant"
    currentUserId="me"
    emptyMessage="What should we build today?"
    [messages]="chatMessages()"
    [users]="chatUsers"
    (messageAction)="onChatAction($event)"
  >
    <ng-template cyrChatMessage let-message>
      @if (chatExtras()[message.id]; as extra) {
        <cyr-reasoning class="mb-2" [text]="extra.reasoning" [streaming]="extra.thinking" />
      }
      <p class="m-0 whitespace-pre-wrap">{{ message.text }}</p>
      @if (chatExtras()[message.id]?.sources; as sources) {
        <cyr-sources class="mt-2" [sources]="sources" />
      }
    </ng-template>
    <cyr-suggestions cyrChatEmpty class="w-full max-w-md" [suggestions]="chatStarters" (select)="ask($event)" />
    <cyr-prompt-input
      cyrChatComposer
      class="p-3"
      [(value)]="chatDraft"
      [status]="chatStatus()"
      (submitted)="ask($event.text)"
      (stop)="stopAnswer()"
    />
  </cyr-chat>
</div>`,
      usageTs: `readonly chatUsers: CyrChatUser[] = [{ id: 'me', name: 'You' }, { id: 'bot', name: 'Assistant' }];
readonly chatStarters = ['Plan a landing page', 'Explain signals in one paragraph', 'Write a test for a button'];
readonly chatSources: CyrSource[] = [
  { url: 'https://docs.example.org/signals', title: 'Reactive state with signals' },
  { url: 'https://guide.example.com/zoneless', title: 'Change detection without zones' },
];
readonly chatMessages = signal<CyrChatMessage[]>([
  { id: 'u1', authorId: 'me', text: 'What are signals good for?' },
  { id: 'a1', authorId: 'bot', text: 'Signals hold a value and tell their readers when it changes, so only the parts of the page that read it update.', feedback: 'good' },
]);
readonly chatExtras = signal<Record<string, { reasoning: string; thinking: boolean; sources?: CyrSource[] } | undefined>>({
  a1: { reasoning: 'The user asks for the purpose, not the syntax. Lead with the benefit.', thinking: false, sources: this.chatSources },
});
readonly chatDraft = signal('');
readonly chatStatus = signal<CyrPromptInputStatus>('ready');
private chatTimer: ReturnType<typeof setInterval> | undefined;

ask(text: string): void {
  const id = \`\${Date.now()}\`;
  const answer = \`Here is a short take on "\${text}": start small, measure, and keep each piece easy to replace.\`;
  this.chatMessages.update((list) => [...list, { id: \`u\${id}\`, authorId: 'me', text }]);
  this.chatStatus.set('submitted');
  this.chatTimer = setTimeout(() => this.streamAnswer(\`a\${id}\`, answer), 700);
}

stopAnswer(): void {
  clearInterval(this.chatTimer);
  clearTimeout(this.chatTimer);
  this.chatMessages.update((list) => list.map((message) => ({ ...message, streaming: false })));
  this.chatExtras.update((extras) => Object.fromEntries(Object.entries(extras).map(([key, value]) => [key, value && { ...value, thinking: false }])));
  this.chatStatus.set('ready');
}

newChat(): void {
  this.stopAnswer();
  this.chatMessages.set([]);
}

onChatAction(event: CyrChatMessageActionEvent): void {
  const { action, message } = event;
  if (action === 'edit') {
    this.chatDraft.set(message.text);
  } else if (action === 'retry') {
    this.chatMessages.update((list) => list.filter((item) => item.id !== message.id));
    this.streamAnswer(message.id, message.text);
  } else {
    this.chatMessages.update((list) =>
      list.map((item) => (item.id === message.id ? { ...item, feedback: item.feedback === action ? undefined : action } : item)),
    );
  }
}

private streamAnswer(id: string, answer: string): void {
  this.chatStatus.set('streaming');
  this.chatExtras.update((extras) => ({ ...extras, [id]: { reasoning: 'Keep it short and practical.', thinking: true } }));
  this.chatMessages.update((list) => [...list, { id, authorId: 'bot', text: '', streaming: true }]);
  const words = answer.split(' ');
  let count = 0;
  this.chatTimer = setInterval(() => {
    count++;
    if (count === 3) {
      this.chatExtras.update((extras) => ({ ...extras, [id]: { reasoning: 'Keep it short and practical.', thinking: false } }));
    }
    const done = count >= words.length;
    this.chatMessages.update((list) =>
      list.map((message) => (message.id === id ? { ...message, text: words.slice(0, count).join(' '), streaming: !done } : message)),
    );
    if (done) {
      clearInterval(this.chatTimer);
      this.chatExtras.update((extras) => ({ ...extras, [id]: { reasoning: 'Keep it short and practical.', thinking: false, sources: this.chatSources } }));
      this.chatStatus.set('ready');
    }
  }, 90);
}`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.ai-chat.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.ai-chat.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.ai-chat.accessibility.enter' },
      { key: 'shift + enter', descriptionKey: 'components.ai-chat.accessibility.shiftEnter' },
    ],
    buttonKeyboard: [],
  },
};
