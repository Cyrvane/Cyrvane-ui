// Generated from the AI docs spec: the live examples of the AI group and the hover card.
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrChatComponent,
  CyrChatComposerDirective,
  CyrChatMessageDirective,
  CyrCheckpointComponent,
  CyrConfirmationComponent,
  CyrContextComponent,
  CyrHoverCardComponent,
  CyrHoverCardContentDirective,
  CyrHoverCardTriggerDirective,
  CyrInlineCitationComponent,
  CyrPlanComponent,
  CyrPromptInputComponent,
  CyrQueueComponent,
  CyrReasoningComponent,
  CyrSelectComponent,
  CyrSourcesComponent,
  CyrStackTraceComponent,
  CyrSubagentComponent,
  CyrSuggestionsComponent,
  CyrTaskComponent,
  CyrTestResultsComponent,
  CyrToolComponent,
  CyrTraceComponent,
  CyrTraceContentDirective,
  CyrTraceItemComponent,
  type CyrChatMessage,
  type CyrChatMessageActionEvent,
  type CyrChatUser,
  type CyrConfirmationState,
  type CyrContextUsage,
  type CyrPlanStep,
  type CyrPromptInputStatus,
  type CyrQueueItem,
  type CyrSource,
  type CyrTaskStep,
  type CyrTestSuite,
  type CyrToolCall,
  type CyrToolState,
} from '@cyrvane/ui';

@Component({
  selector: 'app-ai-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrChatComponent,
    CyrChatComposerDirective,
    CyrChatMessageDirective,
    CyrCheckpointComponent,
    CyrConfirmationComponent,
    CyrContextComponent,
    CyrHoverCardComponent,
    CyrHoverCardContentDirective,
    CyrHoverCardTriggerDirective,
    CyrInlineCitationComponent,
    CyrPlanComponent,
    CyrPromptInputComponent,
    CyrQueueComponent,
    CyrReasoningComponent,
    CyrSelectComponent,
    CyrSourcesComponent,
    CyrStackTraceComponent,
    CyrSubagentComponent,
    CyrSuggestionsComponent,
    CyrTaskComponent,
    CyrTestResultsComponent,
    CyrToolComponent,
    CyrTraceComponent,
    CyrTraceContentDirective,
    CyrTraceItemComponent,
  ],
  host: { class: 'contents' },
  template: `
    @switch (slug()) {
      @case ('ai-chat') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-2xl flex-col gap-2">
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
            </div>
          }
        }
      }
      @case ('checkpoint') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-lg flex-col gap-3 text-sm">
              <p class="m-0">Agent: I added the pricing table.</p>
              <cyr-checkpoint detail="10:42" (restore)="laterTurns.set([])" />
              @for (turn of laterTurns(); track turn) {
                <p class="m-0">{{ turn }}</p>
              }
              @if (laterTurns().length === 0) {
                <cyr-button class="self-start" label="Add turns again" size="small" text (onClick)="laterTurns.set(defaultTurns)" />
              }
            </div>
          }
        }
      }
      @case ('confirmation') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-lg flex-col gap-3">
              <cyr-confirmation
                icon="trash"
                title="Delete 3 draft files?"
                description="They move to the trash of the project."
                [state]="deleteState()"
                (approve)="deleteState.set('approved')"
                (deny)="deleteState.set('denied')"
              />
              <cyr-button class="self-start" label="Ask again" size="small" text (onClick)="deleteState.set('requested')" />
            </div>
          }
        }
      }
      @case ('context') {
        @switch (example()) {
          @default {
            <cyr-context [maxTokens]="200000" [usage]="contextUsage" cost="$0.12" />
          }
        }
      }
      @case ('hover-card') {
        @switch (example()) {
          @case ('position') {
            <cyr-hover-card side="top" align="center" ariaLabel="Release notes">
              <cyr-button cyrHoverCardTrigger label="Version 4.2" size="small" outlined />
              <ng-template cyrHoverCardContent>
                <p class="m-0 text-sm">Faster tables, a new signature pad and right-to-left fixes.</p>
              </ng-template>
            </cyr-hover-card>
          }
          @default {
            <div class="text-sm">
              Reviewed by
              <cyr-hover-card ariaLabel="Profile of Lena Varga">
                <button cyrHoverCardTrigger type="button" class="cursor-pointer font-medium underline underline-offset-4">Lena Varga</button>
                <ng-template cyrHoverCardContent>
                  <div class="flex gap-3">
                    <cyr-avatar initials="LV" />
                    <div class="flex flex-col gap-1">
                      <span class="font-medium">Lena Varga</span>
                      <span class="text-xs text-muted-foreground">Design systems lead since March 2024.</span>
                    </div>
                  </div>
                </ng-template>
              </cyr-hover-card>
            </div>
          }
        }
      }
      @case ('inline-citation') {
        @switch (example()) {
          @default {
            <p class="m-0 max-w-md text-sm leading-relaxed">
              Signals update only the parts of the page that read them.
              <cyr-inline-citation [sources]="citations">Apps without zones skip the global change detection pass</cyr-inline-citation>,
              and
              <cyr-inline-citation [sources]="singleCitation">deferred blocks load their code on demand</cyr-inline-citation>.
            </p>
          }
        }
      }
      @case ('plan') {
        @switch (example()) {
          @default {
            <cyr-plan class="w-full max-w-lg" title="Add a newsletter form" description="A form in the footer that saves the email and confirms it." [steps]="planSteps">
              <cyr-button cyrTraceActions label="Build" size="small" (onClick)="planBuilt.set(true)" />
              <p cyrPlanFooter class="m-0 mt-2 text-xs">{{ planBuilt() ? 'Building the form…' : 'Review the plan before building.' }}</p>
            </cyr-plan>
          }
        }
      }
      @case ('prompt-input') {
        @switch (example()) {
          @case ('tools') {
            <cyr-prompt-input class="w-full max-w-xl" placeholder="Describe the change">
              <cyr-select cyrPromptInputTools size="small" ariaLabel="Model" optionLabel="label" optionValue="value" [options]="promptModels" [(value)]="promptModel" />
            </cyr-prompt-input>
          }
          @case ('status') {
            <div class="flex w-full max-w-xl flex-col gap-2">
              <cyr-prompt-input [status]="promptStatus()" (submitted)="simulateAnswer()" (stop)="stopSimulation()" />
              <p class="m-0 text-sm text-muted-foreground">Status: {{ promptStatus() }}</p>
            </div>
          }
          @case ('attachments') {
            <cyr-prompt-input class="w-full max-w-xl" accept="image/*" placeholder="Ask about an image" [(files)]="promptFiles" />
          }
          @default {
            <div class="flex w-full max-w-xl flex-col gap-2">
              <cyr-prompt-input [(value)]="prompt" (submitted)="addPrompt($event.text)" />
              @for (text of sentPrompts(); track $index) {
                <p class="m-0 text-sm text-muted-foreground">Sent: {{ text }}</p>
              }
            </div>
          }
        }
      }
      @case ('queue') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-md flex-col gap-3">
              <cyr-queue ariaLabel="Agent queue" streaming [items]="queueItems()" />
              <cyr-button class="self-start" label="Complete current" size="small" outlined (onClick)="advanceQueue()" />
            </div>
          }
        }
      }
      @case ('reasoning') {
        @switch (example()) {
          @case ('streaming') {
            <div class="flex w-full max-w-md flex-col gap-3">
              <cyr-button class="self-start" label="Think again" size="small" outlined [disabled]="thinking()" (onClick)="think()" />
              <cyr-reasoning [text]="liveThoughts()" [streaming]="thinking()" />
            </div>
          }
          @default {
            <cyr-reasoning class="w-full max-w-md" [text]="reasoningText" [duration]="6" />
          }
        }
      }
      @case ('sources') {
        @switch (example()) {
          @default {
            <cyr-sources class="w-full max-w-md" [sources]="answerSources" />
          }
        }
      }
      @case ('stack-trace') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-xl flex-col gap-2">
              <cyr-stack-trace detail="npm test" [error]="sampleError" [(open)]="errorOpen" (frameClick)="clickedFrame.set($event.file + ':' + $event.line)" />
              <p class="m-0 text-sm text-muted-foreground">Clicked: {{ clickedFrame() || 'none' }}</p>
            </div>
          }
        }
      }
      @case ('subagent') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-lg flex-col gap-1">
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
            </div>
          }
        }
      }
      @case ('suggestion') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-md flex-col gap-2">
              <cyr-suggestions [suggestions]="ideas" (select)="pickedIdea.set($event)" />
              <p class="m-0 text-sm text-muted-foreground">Picked: {{ pickedIdea() || 'none' }}</p>
            </div>
          }
        }
      }
      @case ('task') {
        @switch (example()) {
          @default {
            <div class="flex w-full max-w-lg flex-col gap-1">
              <cyr-task title="Updated the page metadata" detail="8 s" [steps]="metadataSteps" (fileClick)="openedFile.set($event.file ?? '')" />
              <cyr-task title="Adding dark mode tokens" status="running" [steps]="tokenSteps" (fileClick)="openedFile.set($event.file ?? '')" />
              <p class="m-0 mt-2 text-sm text-muted-foreground">Opened: {{ openedFile() || 'none' }}</p>
            </div>
          }
        }
      }
      @case ('test-results') {
        @switch (example()) {
          @default {
            <cyr-test-results class="w-full max-w-lg" [suites]="testSuites" />
          }
        }
      }
      @case ('tool') {
        @switch (example()) {
          @case ('approval') {
            <div class="flex w-full max-w-lg flex-col gap-3">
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
            </div>
          }
          @default {
            <cyr-trace class="w-full max-w-lg" ariaLabel="Tool calls">
              <cyr-tool name="npm run lint" state="input-available" />
              <cyr-tool name="the weather tool" icon="globe" state="output-available" detail="1.2 s" [input]="weatherInput" [output]="weatherOutput" />
              <cyr-tool name="npm test" state="output-error" errorText="2 tests failed in cart.spec.ts" />
              <cyr-tool name="rm -rf dist" state="output-denied" />
            </cyr-trace>
          }
        }
      }
      @case ('trace') {
        @switch (example()) {
          @case ('actions') {
            <cyr-trace-item class="w-full max-w-md" label="Build failed" status="error" [(open)]="buildOpen">
              <cyr-button cyrTraceActions label="Retry" size="small" text (onClick)="buildRetries.set(buildRetries() + 1)" />
              <ng-template cyrTraceContent>Module "./theme" was not found. Retries: {{ buildRetries() }}</ng-template>
            </cyr-trace-item>
          }
          @default {
            <cyr-trace class="w-full max-w-md" ariaLabel="Agent steps">
              <cyr-trace-item label="Read the project files" status="done" detail="2 s" />
              <cyr-trace-item label="Found 12 color tokens" status="done" icon="search">
                <ng-template cyrTraceContent>styles.css has 9 tokens and theme.ts has 3.</ng-template>
              </cyr-trace-item>
              <cyr-trace-item label="Updating the button styles" status="running" />
              <cyr-trace-item label="Run the visual tests" status="pending" />
            </cyr-trace>
          }
        }
      }
    }
  `,
})
export class AiDemoComponent {
  readonly slug = input.required<string>();
  readonly example = input('preview');

  readonly chatUsers: CyrChatUser[] = [{ id: 'me', name: 'You' }, { id: 'bot', name: 'Assistant' }];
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
    const id = `${Date.now()}`;
    const answer = `Here is a short take on "${text}": start small, measure, and keep each piece easy to replace.`;
    this.chatMessages.update((list) => [...list, { id: `u${id}`, authorId: 'me', text }]);
    this.chatStatus.set('submitted');
    this.chatTimer = setTimeout(() => this.streamAnswer(`a${id}`, answer), 700);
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
  }

  readonly defaultTurns = ['You: Make the cards smaller.', 'Agent: Done, the cards now use the compact size.'];
  readonly laterTurns = signal(this.defaultTurns);

  readonly deleteState = signal<CyrConfirmationState>('requested');

  readonly contextUsage: CyrContextUsage = { input: 41200, output: 9800, reasoning: 6400, cached: 22000 };

  readonly citations: CyrSource[] = [
    { url: 'https://guide.example.com/zoneless', title: 'Change detection without zones', description: 'Without zones, only the components marked by a signal are checked.' },
    { url: 'https://blog.example.org/performance', title: 'Measuring update cost', description: 'Skipping the global pass cut the update time in half in our tests.' },
  ];
  readonly singleCitation: CyrSource[] = [{ url: 'https://docs.example.org/defer', title: 'Deferred loading' }];

  readonly planSteps: CyrPlanStep[] = [
    { label: 'Create the form component', status: 'done' },
    { label: 'Validate the email', status: 'done', description: 'Use the required and email validators, with messages below the field.' },
    { label: 'Save the address', status: 'running' },
    { label: 'Show a confirmation', status: 'pending' },
  ];
  readonly planBuilt = signal(false);

  readonly prompt = signal('');
  readonly sentPrompts = signal<string[]>([]);

  addPrompt(text: string): void {
    this.sentPrompts.update((list) => [text, ...list]);
  }

  readonly promptModels = [
    { label: 'Nimbus Mini', value: 'nimbus-mini' },
    { label: 'Nimbus Pro', value: 'nimbus-pro' },
  ];
  readonly promptModel = signal('nimbus-mini');

  readonly promptStatus = signal<CyrPromptInputStatus>('ready');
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
  }

  readonly promptFiles = signal<readonly File[]>([]);

  readonly queueItems = signal<CyrQueueItem[]>([
    { id: '1', title: 'Rename the settings route', status: 'completed' },
    { id: '2', title: 'Move the profile form', status: 'in_progress', description: 'Split it into account and privacy sections.' },
    { id: '3', title: 'Update the navigation links', status: 'pending' },
    { id: '4', title: 'Remove the old page', status: 'pending' },
  ]);

  advanceQueue(): void {
    this.queueItems.update((items) => {
      const current = items.findIndex((item) => item.status === 'in_progress');
      return items.map((item, index) =>
        index === current ? { ...item, status: 'completed' } : index === current + 1 ? { ...item, status: 'in_progress' } : item,
      );
    });
  }

  readonly reasoningText = 'The question compares two layouts. The grid needs fewer wrappers, but the list reads better on phones. Recommend the list with a grid from medium screens up.';

  readonly thinking = signal(false);
  readonly liveThoughts = signal('');

  think(): void {
    const words = 'First check what the user already tried. Then pick the smallest change that fixes it, and explain why it works.'.split(' ');
    this.liveThoughts.set('');
    this.thinking.set(true);
    let count = 0;
    const timer = setInterval(() => {
      count++;
      this.liveThoughts.set(words.slice(0, count).join(' '));
      if (count >= words.length) {
        clearInterval(timer);
        this.thinking.set(false);
      }
    }, 150);
  }

  readonly answerSources: CyrSource[] = [
    { url: 'https://docs.example.org/forms/validation', title: 'Validating forms' },
    { url: 'https://guide.example.com/a11y/errors', title: 'Accessible error messages' },
    { url: 'https://www.example.net/patterns' },
  ];

  readonly sampleError = `TypeError: Cannot read properties of undefined (reading 'price')
      at totalOf (src/cart/cart.service.ts:42:18)
      at CartSummary.recalculate (src/cart/cart-summary.ts:17:9)
      at Object.next (node_modules/rxjs/dist/internal/Subscriber.js:91:18)
      at Subject.emit (node_modules/rxjs/dist/internal/Subject.js:66:24)
      at runTest (src/cart/cart.spec.ts:28:5)`;
  readonly errorOpen = signal(true);
  readonly clickedFrame = signal('');

  readonly researchCalls: CyrToolCall[] = [
    { id: 'r1', name: 'web search', state: 'output-available', input: { query: 'canvas vs svg charts' }, output: '8 results' },
    { id: 'r2', name: 'read page', state: 'output-available', output: 'Read 2 articles' },
  ];
  readonly reviewCalls: CyrToolCall[] = [{ id: 'v1', name: 'npm run lint', state: 'input-available' }];
  readonly researchOpen = signal(true);

  readonly ideas = [
    'Summarize this page',
    'Draft a release note',
    'Find accessibility issues',
    'Suggest a color palette',
    'Write unit tests',
  ];
  readonly pickedIdea = signal('');

  readonly metadataSteps: CyrTaskStep[] = [
    { label: 'Searched for the page titles', icon: 'search' },
    { label: 'Read', icon: 'book-open', file: 'app.routes.ts' },
    { label: 'Edited', icon: 'pencil', file: 'seo.service.ts' },
  ];
  readonly tokenSteps: CyrTaskStep[] = [
    { label: 'Read', icon: 'book-open', file: 'tokens.css' },
    { label: 'Writing the dark palette', status: 'running' },
    { label: 'Check the contrast', status: 'pending' },
  ];
  readonly openedFile = signal('');

  readonly testSuites: CyrTestSuite[] = [
    {
      name: 'cart.spec.ts',
      tests: [
        { name: 'adds an item', status: 'passed', duration: '4 ms' },
        { name: 'applies the coupon', status: 'failed', duration: '9 ms', error: 'Expected 90 but received 100.\n  at cart.spec.ts:28:5' },
        { name: 'ships abroad', status: 'skipped' },
      ],
    },
    {
      name: 'price.spec.ts',
      tests: [
        { name: 'rounds to cents', status: 'passed', duration: '2 ms' },
        { name: 'formats the currency', status: 'passed', duration: '3 ms' },
      ],
    },
  ];

  readonly weatherInput = { city: 'Lisbon', unit: 'celsius' };
  readonly weatherOutput = { temperature: 21, sky: 'clear', wind: '12 km/h' };

  readonly pushState = signal<CyrToolState>('approval-requested');
  readonly pushApproved = signal<boolean | undefined>(undefined);
  readonly pushOutput = signal<string | undefined>(undefined);

  answerPush(approved: boolean): void {
    this.pushApproved.set(approved);
    this.pushState.set(approved ? 'approval-responded' : 'output-denied');
    if (approved) {
      setTimeout(() => {
        this.pushOutput.set('To origin\n   4f2a1c3..9b7e0d2  main -> main');
        this.pushState.set('output-available');
      }, 1200);
    }
  }

  readonly buildOpen = signal(true);
  readonly buildRetries = signal(0);
}
