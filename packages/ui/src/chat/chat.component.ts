import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CyrAutoResizeDirective } from '../auto-resize/auto-resize.directive';
import { NgTemplateOutlet } from '@angular/common';
import { CyrAvatarComponent } from '../avatar/avatar.component';
import { CyrBubbleComponent, CyrBubbleGroupComponent, type CyrBubbleVariant } from '../bubble/bubble.component';
import { CyrCopyComponent } from '../copy/copy.component';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export interface CyrChatUser {
  id: string;
  name: string;
  avatar?: string;
}

export interface CyrChatMessage {
  id: string;
  /** id of the author, from users. */
  authorId: string;
  text: string;
  /** Moment it was sent; shown under the last message of each group. */
  time?: Date | string | number;
  /** The answer is still arriving: its actions stay hidden. Assistant layout. */
  streaming?: boolean;
  /** Rating given with the good and bad response buttons. Assistant layout. */
  feedback?: 'good' | 'bad';
}

/**
 * `messaging`: a conversation between people, in bubbles. `assistant`: a conversation with an
 * agent, where its answers take the full width with copy, rating and regenerate actions.
 */
export type CyrChatLayout = 'messaging' | 'assistant';

export type CyrChatMessageActionKind = 'good' | 'bad' | 'retry' | 'edit';

export interface CyrChatMessageActionEvent {
  action: CyrChatMessageActionKind;
  message: CyrChatMessage;
}

export interface CyrChatSendEvent {
  text: string;
}

export interface CyrChatMessageContext {
  $implicit: CyrChatMessage;
  author: CyrChatUser | undefined;
  own: boolean;
}

/** Replaces the content of each bubble: `<ng-template cyrChatMessage let-message let-own="own">`. */
@Directive({ selector: 'ng-template[cyrChatMessage]' })
export class CyrChatMessageDirective {
  readonly template = inject<TemplateRef<CyrChatMessageContext>>(TemplateRef);
  static ngTemplateContextGuard(_d: CyrChatMessageDirective, context: unknown): context is CyrChatMessageContext {
    return true;
  }
}

/** Replaces the message box, for example with `<cyr-prompt-input cyrChatComposer>`. */
@Directive({ selector: '[cyrChatComposer]' })
export class CyrChatComposerDirective {}

interface Group {
  key: string;
  author: CyrChatUser | undefined;
  own: boolean;
  messages: CyrChatMessage[];
  time: string | null;
}

/**
 * Conversation with a message box: groups consecutive messages of each person, keeps the
 * newest one in view and shows who is typing.
 */
@Component({
  selector: 'cyr-chat',
  imports: [NgTemplateOutlet, CyrAutoResizeDirective, CyrAvatarComponent, CyrBubbleComponent, CyrBubbleGroupComponent, CyrBuiltinIconComponent, CyrCopyComponent],
  template: `
    <div class="relative flex min-h-0 flex-1 flex-col">
    <div
      #scroller
      role="log"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? texts().chat.messages"
      class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      (scroll)="onScroll()"
    >
      @for (group of groups(); track group.key) {
        <div [class]="groupClasses(group.own)">
          @if (!group.own && showAvatars() && !assistant()) {
            <cyr-avatar
              size="sm"
              class="mb-5 shrink-0"
              [src]="group.author?.avatar ?? ''"
              [initials]="initials(group.author?.name)"
              [alt]="group.author?.name ?? ''"
            />
          }
          <div class="flex min-w-0 flex-1 flex-col" [class.items-end]="group.own">
            @if (!group.own && group.author && !assistant()) {
              <span class="mb-1 px-1 text-xs font-medium text-muted-foreground">{{ group.author.name }}</span>
            }
            <cyr-bubble-group [align]="group.own ? 'end' : 'start'" class="w-full">
              @for (message of group.messages; track message.id) {
                <cyr-bubble [variant]="group.own ? ownVariant() : assistant() ? 'ghost' : otherVariant()">
                  @if (!group.author || group.own) {
                    <span class="sr-only">{{ group.own ? texts().chat.you : '' }}:</span>
                  } @else {
                    <span class="sr-only">{{ group.author.name }}:</span>
                  }
                  @if (messageTemplate(); as custom) {
                    <ng-container
                      [ngTemplateOutlet]="custom.template"
                      [ngTemplateOutletContext]="{ $implicit: message, author: group.author, own: group.own }"
                    />
                  } @else {
                    <span class="whitespace-pre-wrap">{{ message.text }}</span>
                  }
                </cyr-bubble>
                @if (assistant() && !message.streaming) {
                  <div
                    role="toolbar"
                    [attr.aria-label]="group.own ? texts().chat.you : (group.author?.name ?? texts().ai.assistant)"
                    class="-mt-0.5 mb-1 flex items-center gap-0.5 text-muted-foreground"
                    [class.self-end]="group.own"
                  >
                    <cyr-copy [value]="message.text" [ariaLabel]="texts().ai.copy" />
                    @if (group.own) {
                      <button type="button" [class]="actionClass" [attr.aria-label]="texts().ai.edit" (click)="messageAction.emit({ action: 'edit', message })">
                        <cyr-builtin-icon icon="pencil" sizeClass="size-3.5" />
                      </button>
                    } @else {
                      <button
                        type="button"
                        [class]="actionClass"
                        [attr.aria-label]="texts().ai.goodResponse"
                        [attr.aria-pressed]="message.feedback === 'good'"
                        (click)="messageAction.emit({ action: 'good', message })"
                      >
                        <cyr-builtin-icon icon="thumbs-up" sizeClass="size-3.5" [class.text-foreground]="message.feedback === 'good'" />
                      </button>
                      <button
                        type="button"
                        [class]="actionClass"
                        [attr.aria-label]="texts().ai.badResponse"
                        [attr.aria-pressed]="message.feedback === 'bad'"
                        (click)="messageAction.emit({ action: 'bad', message })"
                      >
                        <cyr-builtin-icon icon="thumbs-down" sizeClass="size-3.5" [class.text-foreground]="message.feedback === 'bad'" />
                      </button>
                      @if (message.id === lastAnswerId()) {
                        <button type="button" [class]="actionClass" [attr.aria-label]="texts().ai.retry" (click)="messageAction.emit({ action: 'retry', message })">
                          <cyr-builtin-icon icon="refresh" sizeClass="size-3.5" />
                        </button>
                      }
                    }
                  </div>
                }
              }
            </cyr-bubble-group>
            @if (group.time) {
              <span class="mt-1 px-1 text-[0.6875rem] text-muted-foreground">{{ group.time }}</span>
            }
          </div>
        </div>
      } @empty {
        <div class="m-auto flex w-full flex-col items-center gap-3 text-center">
          @if (emptyMessage()) {
            <p class="m-0 text-sm text-muted-foreground">{{ emptyMessage() }}</p>
          }
          <ng-content select="[cyrChatEmpty]" />
        </div>
      }
    </div>
    @if (!atBottom()) {
      <button
        type="button"
        class="absolute bottom-2 start-1/2 z-10 inline-flex size-8 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring rtl:translate-x-1/2"
        [attr.aria-label]="texts().ai.scrollToBottom"
        (click)="scrollToBottom()"
      >
        <cyr-builtin-icon icon="chevron-down" sizeClass="size-4" />
      </button>
    }
    </div>
    <p class="h-5 shrink-0 px-4 text-xs text-muted-foreground" aria-live="polite">{{ typingText() }}</p>
    <ng-content select="[cyrChatComposer]" />
    @if (!readonly() && !composer()) {
      <form class="flex shrink-0 items-end gap-2 border-t border-border p-3" (submit)="$event.preventDefault(); sendDraft()">
        <ng-content select="[cyrChatComposerStart]" />
        <textarea
          #field
          rows="1"
          class="max-h-32 min-h-9 flex-1 resize-none rounded-md border border-input bg-transparent shadow-field px-3 py-[max(0px,calc((var(--spacing)*9-1lh-2px)/2))] text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          [placeholder]="placeholder() ?? texts().chat.message"
          [attr.aria-label]="placeholder() ?? texts().chat.message"
          [disabled]="disabled()"
          [value]="draft()"
          [cyrAutoResize]="draft()"
          (input)="draft.set($any($event.target).value)"
          (keydown.enter)="onEnter($any($event))"
        ></textarea>
        <button
          type="submit"
          class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          [attr.aria-label]="texts().chat.send"
          [disabled]="disabled() || !draft().trim()"
        >
          <svg viewBox="0 0 24 24" class="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </form>
    }
  `,
  host: { class: 'cyr-chrome flex h-96 flex-col overflow-hidden rounded-lg border border-border bg-background' },
})
export class CyrChatComponent {
  /** Messages, oldest first. */
  readonly messages = input.required<readonly CyrChatMessage[]>();
  readonly users = input<readonly CyrChatUser[]>([]);
  /** id of the person using the chat; their messages go to the end side. */
  readonly currentUserId = input.required<string>();
  /** ids of the people typing right now. */
  readonly typing = input<readonly string[]>([]);
  /** Text in the message box. Supports two-way binding. */
  readonly draft = model('');
  readonly placeholder = input<string | undefined>(undefined);
  readonly emptyMessage = input<string>('');
  readonly showAvatars = input(true, { transform: booleanAttribute });
  /** Hides the message box. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ownVariant = input<CyrBubbleVariant>('default');
  readonly otherVariant = input<CyrBubbleVariant>('muted');
  /** Formats the time of each group. */
  readonly timeFormat = input<Intl.DateTimeFormatOptions>({ hour: '2-digit', minute: '2-digit' });
  readonly locale = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly layout = input<CyrChatLayout>('messaging');

  /** Emits the text when the user sends a message; add it to messages to show it. */
  readonly send = output<CyrChatSendEvent>();
  /** Assistant layout: emits the rating, regenerate and edit buttons of a message. */
  readonly messageAction = output<CyrChatMessageActionEvent>();

  protected readonly texts = inject(CyrI18n).texts;
  protected readonly messageTemplate = contentChild(CyrChatMessageDirective);
  protected readonly composer = contentChild(CyrChatComposerDirective);
  protected readonly assistant = computed(() => this.layout() === 'assistant');
  protected readonly atBottom = signal(true);
  protected readonly actionClass =
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-md outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring';
  /** id of the last message that is not the user's: only it can be regenerated. */
  protected readonly lastAnswerId = computed(() => {
    const messages = this.messages();
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].authorId !== this.currentUserId()) {
        return messages[i].id;
      }
    }
    return undefined;
  });
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');
  private readonly injector = inject(Injector);
  private stuck = true;

  private readonly byId = computed(() => new Map(this.users().map((user) => [user.id, user])));

  protected readonly groups = computed<Group[]>(() => {
    const groups: Group[] = [];
    for (const message of this.messages()) {
      const last = groups[groups.length - 1];
      if (last && last.messages[0].authorId === message.authorId) {
        last.messages.push(message);
      } else {
        groups.push({
          key: message.id,
          author: this.byId().get(message.authorId),
          own: message.authorId === this.currentUserId(),
          messages: [message],
          time: null,
        });
      }
    }
    for (const group of groups) {
      group.time = this.formatTime(group.messages[group.messages.length - 1].time);
    }
    return groups;
  });

  protected readonly typingText = computed(() =>
    this.typing()
      .filter((id) => id !== this.currentUserId())
      .map((id) => cyrFormat(this.texts().chat.typing, this.byId().get(id)?.name ?? id))
      .join(' '),
  );

  constructor() {
    // Keep the newest message in view, unless the user scrolled up to read.
    effect(() => {
      this.messages();
      this.typingText();
      const scroller = this.scroller().nativeElement;
      const atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
      if (atBottom || this.stuck) {
        afterNextRender(
          () => {
            scroller.scrollTop = scroller.scrollHeight;
            this.onScroll();
          },
          { injector: this.injector },
        );
      }
      this.stuck = false;
    });
  }

  protected groupClasses(own: boolean): string {
    return cn('flex items-end gap-2', own && 'justify-end ps-10');
  }

  protected initials(name: string | undefined): string {
    return (name ?? '?')
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  private formatTime(time: CyrChatMessage['time']): string | null {
    if (time === undefined) {
      return null;
    }
    const date = time instanceof Date ? time : new Date(time);
    return Number.isNaN(date.getTime()) ? String(time) : new Intl.DateTimeFormat(this.locale(), this.timeFormat()).format(date);
  }

  /** Scrolls to the newest message. */
  scrollToBottom(): void {
    const scroller = this.scroller().nativeElement;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  protected onScroll(): void {
    const scroller = this.scroller().nativeElement;
    this.atBottom.set(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48);
  }

  /** Sends the text of the message box. */
  sendDraft(): void {
    const text = this.draft().trim();
    if (!text || this.disabled()) {
      return;
    }
    this.send.emit({ text });
    this.draft.set('');
    this.stuck = true;
    this.field()?.nativeElement.focus();
  }

  focus(): void {
    this.field()?.nativeElement.focus();
  }

  protected onEnter(event: KeyboardEvent): void {
    // Safari reports the Enter that confirms a composition only with keyCode 229.
    if (event.shiftKey || event.isComposing || event.keyCode === 229) {
      return;
    }
    event.preventDefault();
    this.sendDraft();
  }
}
