import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'chat',
  name: 'Chat',
  category: 'ai',
  descriptionKey: 'components.chat.description',
  importStatement: `import { CyrChatComponent } from '@cyrvane/ui';`,
  selector: 'cyr-chat',
  usageHtml: `<cyr-chat [messages]="messages" [users]="users" currentUserId="me" (send)="add($event)" />`,
  api: [
    { name: 'messages', type: `readonly CyrChatMessage[]`, defaultValue: `—`, descriptionKey: 'components.chat.api.messages' },
    { name: 'users', type: `readonly CyrChatUser[]`, defaultValue: `[]`, descriptionKey: 'components.chat.api.users' },
    { name: 'currentUserId', type: `string`, defaultValue: `—`, descriptionKey: 'components.chat.api.currentUserId' },
    { name: 'typing', type: `readonly string[]`, defaultValue: `[]`, descriptionKey: 'components.chat.api.typing' },
    { name: 'draft', type: `string`, defaultValue: `''`, descriptionKey: 'components.chat.api.draft' },
    { name: 'placeholder', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chat.api.placeholder' },
    { name: 'emptyMessage', type: `string`, defaultValue: `''`, descriptionKey: 'components.chat.api.emptyMessage' },
    { name: 'showAvatars', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.chat.api.showAvatars' },
    { name: 'readonly', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.chat.api.readonly' },
    { name: 'disabled', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.chat.api.disabled' },
    { name: 'ownVariant', type: `CyrBubbleVariant`, defaultValue: `'default'`, descriptionKey: 'components.chat.api.ownVariant' },
    { name: 'otherVariant', type: `CyrBubbleVariant`, defaultValue: `'muted'`, descriptionKey: 'components.chat.api.otherVariant' },
    { name: 'timeFormat', type: `Intl.DateTimeFormatOptions`, defaultValue: `{ hour: '2-digit', minute: '2-digit' }`, descriptionKey: 'components.chat.api.timeFormat' },
    { name: 'locale', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chat.api.locale' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.chat.api.ariaLabel' },
  ],
  emitters: [
    { name: 'send', parameters: 'CyrChatSendEvent', descriptionKey: 'components.chat.emitters.send' },
    { name: 'draftChange', parameters: 'string', descriptionKey: 'components.chat.emitters.draftChange' },
  ],
  methods: [
    { name: 'sendDraft', parameters: '', descriptionKey: 'components.chat.methods.sendDraft' },
    { name: 'focus', parameters: '', descriptionKey: 'components.chat.methods.focus' },
  ],
  templates: [
    { name: 'cyrChatMessage', type: 'CyrChatMessageContext', descriptionKey: 'components.chat.templates.cyrChatMessage' },
  ],
  interfaces: [
    {
      name: 'CyrChatMessage',
      descriptionKey: 'components.chat.interfaces.message.description',
      props: [
        { name: 'id', type: `string`, descriptionKey: 'components.chat.interfaces.message.id' },
        { name: 'authorId', type: `string`, descriptionKey: 'components.chat.interfaces.message.authorId' },
        { name: 'text', type: `string`, descriptionKey: 'components.chat.interfaces.message.text' },
        { name: 'time?', type: `Date | string | number`, descriptionKey: 'components.chat.interfaces.message.time' },
      ],
    },
    {
      name: 'CyrChatUser',
      descriptionKey: 'components.chat.interfaces.user.description',
      props: [
        { name: 'id', type: `string`, descriptionKey: 'components.chat.interfaces.user.id' },
        { name: 'name', type: `string`, descriptionKey: 'components.chat.interfaces.user.name' },
        { name: 'avatar?', type: `string`, descriptionKey: 'components.chat.interfaces.user.avatar' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.chat.examples.basic.title',
      descriptionKey: 'components.chat.examples.basic.description',
      usageHtml: `<cyr-chat currentUserId="me" [users]="chatUsers" [messages]="chatMessages()" (send)="chatSend($event)" class="w-full max-w-lg" />`,
      keyboard: [],
    },
    {
      id: 'typing',
      titleKey: 'components.chat.examples.typing.title',
      descriptionKey: 'components.chat.examples.typing.description',
      usageHtml: `<cyr-chat currentUserId="me" [users]="chatUsers" [messages]="chatMessages()" [typing]="['ravi']" (send)="chatSend($event)" class="w-full max-w-lg" />`,
      keyboard: [],
    },
    {
      id: 'readonly',
      titleKey: 'components.chat.examples.readonly.title',
      descriptionKey: 'components.chat.examples.readonly.description',
      usageHtml: `<cyr-chat currentUserId="me" readonly [showAvatars]="false" otherVariant="outline" [users]="chatUsers" [messages]="chatMessages()" class="w-full max-w-lg" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.chat.accessibility.screenReader',
    snippet: `<cyr-chat ariaLabel="Weekend plans" currentUserId="me" [users]="users" [messages]="messages" (send)="add($event)" />`,
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.chat.accessibility.enter' },
      { key: 'Shift + Enter', descriptionKey: 'components.chat.accessibility.newline' },
      { key: 'Tab', descriptionKey: 'components.chat.accessibility.tab' },
    ],
    buttonKeyboard: [],
  },
};
