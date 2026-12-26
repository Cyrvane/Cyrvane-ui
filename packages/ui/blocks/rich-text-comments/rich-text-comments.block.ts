import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import {
  LucideCheck,
  LucideCloudOff,
  LucideMessageSquarePlus,
  LucidePlay,
  LucideSend,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrInputTextComponent,
  CyrSelectButtonComponent,
  CyrTextEditorComponent,
  CyrTextareaComponent,
  CyrToastComponent,
  CyrToastService,
  CyrToggleSwitchComponent,
  CyrTooltipDirective,
} from '@ui';

type Status = 'Editing' | 'Viewing' | 'Idle';
type Filter = 'Open' | 'Resolved';

interface Person {
  name: string;
  initials: string;
  status: Status;
  /** Heading of the section the person is in. */
  section: number;
}

interface Reply {
  id: number;
  author: string;
  text: string;
  when: string;
}

interface Thread {
  id: string;
  quote: string;
  resolved: boolean;
  replies: readonly Reply[];
}

/** Where a resolved comment was, counted in characters of the text. */
interface Place {
  from: number;
  to: number;
}

const SPEC = `<p>Support teams answer the same customer from three tools. The shared inbox puts every conversation in one place, with an owner and a state.</p>
<h3>Scope</h3>
<p>The first release covers email and chat. <mark data-comment="t1">Phone calls stay out of scope</mark> until the telephony contract is renewed.</p>
<ul><li>Assign a conversation to a person or a team.</li><li>Snooze until a date or a reply.</li><li>Internal notes, never sent to the customer.</li></ul>
<h3>Timeline</h3>
<p>Design ends in two weeks. The beta opens to five accounts in August, and the general release is planned for <mark data-comment="t2">the first week of September</mark>.</p>
<h3>Open questions</h3>
<p>Do we keep the old inbox for a transition period, and for how long?</p>`;

const STATUS_DOT: Record<Status, string> = {
  Editing: 'bg-emerald-500',
  Viewing: 'bg-sky-500',
  Idle: 'bg-muted-foreground/50',
};

let replySequence = 100;

/** Where a place is after an edit of the text: it moves with what is after the edit. */
function moved({ from, to }: Place, before: string, after: string): Place {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) {
    start++;
  }
  let same = 0;
  while (same < shorter - start && before.at(-1 - same) === after.at(-1 - same)) {
    same++;
  }
  const end = before.length - same;
  const newEnd = after.length - same;
  return {
    from: from >= end ? from + newEnd - end : from <= start ? from : newEnd,
    to: to <= start ? to : to >= end ? to + newEnd - end : start,
  };
}

const now = (): string => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * A spec edited by a team: who is editing, viewing or idle (click a person to go to their section), comments
 * anchored to the selected text with replies, resolve with an undo in the toast, an offline switch that
 * queues the edits until the connection is back, and a replay of the teammates' activity.
 */
@Component({
  selector: 'app-rich-text-comments-block',
  imports: [
    FormField,
    LucideCheck,
    LucideCloudOff,
    LucideMessageSquarePlus,
    LucidePlay,
    LucideSend,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrSelectButtonComponent,
    CyrTextEditorComponent,
    CyrTextareaComponent,
    CyrToastComponent,
    CyrToggleSwitchComponent,
    CyrTooltipDirective,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Shared inbox spec</h2>
        <p class="mt-1 flex items-center gap-1 text-sm text-muted-foreground" aria-live="polite">
          @if (online()) {
            <svg lucideCheck size="14" /> All changes synced
          } @else {
            <svg lucideCloudOff size="14" /> Offline · {{ pending() }}
            {{ pending() === 1 ? 'edit' : 'edits' }} waiting to sync
          }
        </p>
      </div>
      <ul class="flex items-center gap-1" aria-label="People in the document">
        @for (person of people(); track person.name) {
          <li>
            <button
              type="button"
              class="relative block cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              [cyrTooltip]="person.name + ' · ' + person.status"
              (click)="follow(person)"
            >
              <cyr-avatar aria-hidden="true" [initials]="person.initials" size="sm" />
              <span class="sr-only">Go to {{ person.name }} ({{ person.status }})</span>
              <span
                class="absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-background"
                [class]="dot(person.status)"
              ></span>
            </button>
          </li>
        }
      </ul>
      <cyr-toggle-switch
        label="Online"
        size="sm"
        [(value)]="online"
        (onChange)="connectionChanged()"
      />
      <cyr-button outlined size="sm" [disabled]="replaying()" (click)="replay()">
        <svg lucidePlay size="14" /> Replay activity
      </cyr-button>
    </div>

    <div class="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <cyr-text-editor
        ariaLabel="Shared inbox spec"
        editorClass="min-h-[30rem] leading-relaxed [&_[data-active]]:outline-2 [&_[data-active]]:outline-offset-1 [&_[data-active]]:outline-ring"
        [toolbar]="toolbar"
        [(value)]="content"
        (onTextChange)="edited()"
        (click)="pick($event)"
        (keyup)="selectionChanged()"
        (mouseup)="selectionChanged()"
      >
        <ng-template #toolbarEnd>
          <cyr-button
            variant="ghost"
            size="sm"
            [disabled]="!hasSelection()"
            (mousedown)="$event.preventDefault()"
            (click)="startComment()"
          >
            <svg lucideMessageSquarePlus size="16" /> Comment
          </cyr-button>
        </ng-template>
      </cyr-text-editor>

      <aside aria-labelledby="comments-title">
        <div class="flex items-center gap-2">
          <h3 id="comments-title" class="flex-1 text-sm font-semibold">Comments</h3>
          <cyr-select-button
            ariaLabel="Show comments"
            size="sm"
            [options]="filters"
            [allowEmpty]="false"
            [(value)]="filter"
          />
        </div>

        @if (composing()) {
          <form
            class="mt-3 grid gap-2 rounded-lg border border-ring bg-card p-3"
            novalidate
            (submit)="addComment($event)"
          >
            <p class="text-xs text-muted-foreground">On “{{ quote() }}”</p>
            <cyr-textarea label="Comment" fluid autofocus [rows]="3" [formField]="draft.text" />
            <div class="flex justify-end gap-2">
              <cyr-button text size="sm" (click)="composing.set(false)">Cancel</cyr-button>
              <cyr-button type="submit" size="sm">Comment</cyr-button>
            </div>
          </form>
        }

        @if (shownThreads().length === 0) {
          <p
            class="mt-6 rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground"
          >
            {{
              filter() === 'Open'
                ? 'No open comments. Select text and choose Comment.'
                : 'No resolved comments yet.'
            }}
          </p>
        }
        <ol class="mt-3 grid max-h-[32rem] gap-2 overflow-y-auto pe-1">
          @for (thread of shownThreads(); track thread.id) {
            <li
              class="rounded-lg border p-3 text-sm"
              [class]="
                thread.id === activeId() ? 'border-ring bg-accent/50' : 'border-border bg-card'
              "
            >
              <button
                type="button"
                class="block w-full cursor-pointer rounded-sm border-s-2 border-amber-400 ps-2 text-start text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                [attr.aria-label]="'Show “' + thread.quote + '” in the document'"
                [disabled]="thread.resolved"
                (click)="activate(thread.id)"
              >
                {{ thread.quote }}
              </button>
              <ol class="mt-2 grid gap-2">
                @for (reply of thread.replies; track reply.id) {
                  <li class="flex gap-2">
                    <cyr-avatar [initials]="initials(reply.author)" size="sm" class="shrink-0" />
                    <div class="min-w-0">
                      <p class="text-xs">
                        <span class="font-medium">{{ reply.author }}</span><span
                          class="ms-1.5 text-muted-foreground"
                          >{{ reply.when }}</span
                        >
                      </p>
                      <p class="mt-0.5 break-words">{{ reply.text }}</p>
                    </div>
                  </li>
                }
              </ol>
              @if (!thread.resolved) {
                <form
                  class="mt-2 flex items-end gap-1"
                  novalidate
                  (submit)="reply($event, thread.id)"
                >
                  <cyr-input-text
                    class="flex-1"
                    size="sm"
                    fluid
                    ariaLabel="Reply"
                    placeholder="Reply"
                    [debounce]="0"
                    [value]="replyText()[thread.id] ?? ''"
                    (valueChange)="setReply(thread.id, $event)"
                  />
                  <cyr-button type="submit" variant="ghost" size="icon" ariaLabel="Send the reply">
                    <svg lucideSend size="16" />
                  </cyr-button>
                  <cyr-button size="sm" outlined (click)="resolve(thread.id)">Resolve</cyr-button>
                </form>
              }
            </li>
          }
        </ol>
      </aside>
    </div>

    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    <cyr-toast key="rich-text-comments">
      <ng-template #message let-toast let-close="close">
        <div class="flex flex-1 items-center justify-between gap-3">
          <p class="text-sm">{{ toast.title }}</p>
          @if (toast.data) {
            <cyr-button size="sm" outlined (click)="undoResolve(toast.data); close()"
              >Undo</cyr-button
            >
          }
        </div>
      </ng-template>
    </cyr-toast>
  `,
})
export class RichTextCommentsBlock {
  private readonly toasts = inject(CyrToastService);
  private readonly editor = viewChild.required(CyrTextEditorComponent);
  private readonly document = inject(DOCUMENT);
  private readonly timers: ReturnType<typeof setTimeout>[] = [];

  readonly toolbar = [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline', 'strike'],
    ['bulletList', 'orderedList', 'taskList'],
    ['link'],
  ] as const;
  readonly filters: Filter[] = ['Open', 'Resolved'];

  readonly content = signal(SPEC);
  readonly online = signal(true);
  readonly pending = signal(0);
  readonly filter = signal<Filter>('Open');
  readonly activeId = signal<string | null>(null);
  readonly hasSelection = signal(false);
  readonly composing = signal(false);
  readonly quote = signal('');
  readonly replaying = signal(false);
  readonly announcement = signal('');
  readonly replyText = signal<Record<string, string>>({});
  private sequence = 3;
  /** Places of the resolved comments in `text`. They follow the edits, so an undo keeps what was written since. */
  private readonly places = new Map<string, Place>();
  private text = '';

  readonly people = signal<readonly Person[]>([
    { name: 'Ana Ortiz', initials: 'AO', status: 'Editing', section: 1 },
    { name: 'Lucía Méndez', initials: 'LM', status: 'Viewing', section: 2 },
    { name: 'Tomás Klein', initials: 'TK', status: 'Idle', section: 3 },
  ]);

  readonly threads = signal<readonly Thread[]>([
    {
      id: 't1',
      quote: 'Phone calls stay out of scope',
      resolved: false,
      replies: [
        {
          id: 1,
          author: 'Lucía Méndez',
          text: 'Should we at least log missed calls in the conversation?',
          when: '09:20',
        },
        {
          id: 2,
          author: 'Ana Ortiz',
          text: 'Good idea for the beta. Adding it to the open questions.',
          when: '09:41',
        },
      ],
    },
    {
      id: 't2',
      quote: 'the first week of September',
      resolved: false,
      replies: [
        {
          id: 3,
          author: 'Tomás Klein',
          text: 'Marketing asked for a date after the 10th.',
          when: 'Yesterday',
        },
      ],
    },
  ]);

  readonly shownThreads = computed(() =>
    this.threads().filter((thread) => thread.resolved === (this.filter() === 'Resolved')),
  );

  readonly model = signal({ text: '' });
  readonly draft = form(this.model, (path) => {
    required(path.text, { message: 'Write the comment.' });
  });

  constructor() {
    effect(() => {
      const id = this.activeId();
      this.content();
      untracked(() => {
        this.followPlaces();
        queueMicrotask(() => this.markActive(id));
      });
    });
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
  }

  dot(status: Status): string {
    return STATUS_DOT[status];
  }

  initials(name: string): string {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  edited(): void {
    if (!this.online()) {
      this.pending.update((count) => count + 1);
    }
  }

  connectionChanged(): void {
    if (this.online() && this.pending() > 0) {
      const count = this.pending();
      this.pending.set(0);
      this.toasts.show({
        key: 'rich-text-comments',
        title: `${count} ${count === 1 ? 'edit' : 'edits'} synced`,
        severity: 'success',
        life: 3000,
      });
    }
  }

  follow(person: Person): void {
    const heading = this.editor().contentElement()?.querySelectorAll('h3')[person.section - 1];
    heading?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    this.announcement.set(`Showing the section ${person.name} is in`);
  }

  selectionChanged(): void {
    this.hasSelection.set(this.editor().selectedText().trim().length > 0);
  }

  pick(event: MouseEvent): void {
    const mark = (event.target as HTMLElement).closest?.('mark[data-comment]');
    if (mark) {
      this.filter.set('Open');
      this.activeId.set(mark.getAttribute('data-comment'));
    }
  }

  activate(id: string): void {
    this.activeId.set(id);
    this.editor()
      .contentElement()
      ?.querySelector(`mark[data-comment="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  startComment(): void {
    this.quote.set(this.editor().selectedText().trim());
    this.model.set({ text: '' });
    this.draft().reset();
    this.filter.set('Open');
    this.composing.set(true);
  }

  addComment(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const id = `t${this.sequence++}`;
      if (!this.editor().wrapSelection('mark', { 'data-comment': id })) {
        this.composing.set(false);
        return;
      }
      this.threads.update((threads) => [
        ...threads,
        {
          id,
          quote: this.quote(),
          resolved: false,
          replies: [{ id: replySequence++, author: 'You', text: this.model().text, when: now() }],
        },
      ]);
      this.composing.set(false);
      this.hasSelection.set(false);
      this.activeId.set(id);
      this.announcement.set('Comment added');
    });
  }

  setReply(id: string, text: string): void {
    this.replyText.update((all) => ({ ...all, [id]: text }));
  }

  reply(event: Event, id: string): void {
    event.preventDefault();
    const text = (this.replyText()[id] ?? '').trim();
    if (text.length === 0) {
      return;
    }
    this.addReply(id, 'You', text);
    this.setReply(id, '');
  }

  resolve(id: string): void {
    this.unmark(id);
    this.setResolved(id, true);
    this.activeId.set(null);
    this.toasts.show({
      key: 'rich-text-comments',
      title: 'Comment resolved',
      data: id,
      life: 6000,
    });
  }

  undoResolve(id: string): void {
    this.markAgain(id);
    this.setResolved(id, false);
    this.filter.set('Open');
  }

  private setResolved(id: string, resolved: boolean): void {
    this.threads.update((threads) =>
      threads.map((thread) => (thread.id === id ? { ...thread, resolved } : thread)),
    );
  }

  /** Takes the mark of a comment out of the text, which can hold or cross other marks, and keeps its place. */
  private unmark(id: string): void {
    this.followPlaces();
    const template = this.parse(this.content());
    const marks = template.content.querySelectorAll(`mark[data-comment="${id}"]`);
    if (marks.length === 0) {
      return;
    }
    const range = document.createRange();
    range.setStart(template.content, 0);
    range.setEndBefore(marks[0]);
    const from = range.toString().length;
    range.setEndAfter(marks[marks.length - 1]);
    this.places.set(id, { from, to: range.toString().length });
    this.text = template.content.textContent ?? '';
    marks.forEach((mark) => mark.replaceWith(...mark.childNodes));
    this.content.set(template.innerHTML);
  }

  /** Marks the text of a comment again, one piece of text at a time so that no other element is cut. */
  private markAgain(id: string): void {
    this.followPlaces();
    const place = this.places.get(id);
    if (place === undefined) {
      return;
    }
    this.places.delete(id);
    const template = this.parse(this.content());
    const texts = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    const pieces: Text[] = [];
    let at = 0;
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const start = Math.max(0, place.from - at);
      const end = Math.min(text.length, place.to - at);
      at += text.length;
      const betweenParagraphs =
        !text.data.trim() && !text.parentElement?.closest('p, h1, h2, h3, li');
      if (start < end && !betweenParagraphs) {
        text.splitText(end);
        pieces.push(text.splitText(start));
        texts.currentNode = pieces[pieces.length - 1].nextSibling!;
      }
    }
    for (const piece of pieces) {
      const mark = document.createElement('mark');
      mark.setAttribute('data-comment', id);
      piece.replaceWith(mark);
      mark.append(piece);
    }
    this.content.set(template.innerHTML);
  }

  private followPlaces(): void {
    if (this.places.size === 0) {
      return;
    }
    const text = this.parse(this.content()).content.textContent ?? '';
    for (const [id, place] of this.places) {
      this.places.set(id, moved(place, this.text, text));
    }
    this.text = text;
  }

  private parse(html: string): HTMLTemplateElement {
    const template = this.document.createElement('template');
    template.innerHTML = html;
    return template;
  }

  /** Scripted activity of the teammates; a real app receives these events from its sync service. */
  replay(): void {
    this.replaying.set(true);
    const steps: [number, () => void][] = [
      [600, () => this.setStatus('Lucía Méndez', 'Editing', 1)],
      [
        1600,
        () =>
          this.addReply(
            't1',
            'Lucía Méndez',
            'Logged calls work for me. I will add them to the design.',
          ),
      ],
      [2600, () => this.setStatus('Tomás Klein', 'Editing', 2)],
      [
        3600,
        () =>
          this.teammateComment(
            'Tomás Klein',
            'five accounts',
            'Can we name the five accounts before August?',
          ),
      ],
      [4800, () => this.setStatus('Lucía Méndez', 'Viewing', 1)],
      [
        5600,
        () => {
          this.setStatus('Tomás Klein', 'Idle', 2);
          this.replaying.set(false);
        },
      ],
    ];
    for (const [delay, step] of steps) {
      this.timers.push(setTimeout(step, delay));
    }
  }

  private setStatus(name: string, status: Status, section: number): void {
    this.people.update((people) =>
      people.map((person) => (person.name === name ? { ...person, status, section } : person)),
    );
    this.announcement.set(`${name} is ${status.toLowerCase()}`);
  }

  private addReply(id: string, author: string, text: string): void {
    this.threads.update((threads) =>
      threads.map((thread) =>
        thread.id === id
          ? {
              ...thread,
              replies: [...thread.replies, { id: replySequence++, author, text, when: now() }],
            }
          : thread,
      ),
    );
    if (author !== 'You') {
      this.announcement.set(`${author} replied`);
    }
  }

  private teammateComment(author: string, phrase: string, text: string): void {
    const id = `t${this.sequence++}`;
    const html = this.content();
    if (!html.includes(phrase)) {
      return;
    }
    this.content.set(html.replace(phrase, `<mark data-comment="${id}">${phrase}</mark>`));
    this.threads.update((threads) => [
      ...threads,
      {
        id,
        quote: phrase,
        resolved: false,
        replies: [{ id: replySequence++, author, text, when: now() }],
      },
    ]);
    this.announcement.set(`${author} commented`);
  }

  private markActive(id: string | null): void {
    const root = this.editor().contentElement();
    root
      ?.querySelectorAll('[data-active]')
      .forEach((element) => element.removeAttribute('data-active'));
    if (id !== null) {
      root
        ?.querySelectorAll(`mark[data-comment="${id}"]`)
        .forEach((mark) => mark.setAttribute('data-active', ''));
    }
  }
}
