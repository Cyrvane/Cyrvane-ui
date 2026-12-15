import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { LucideChevronRight, LucideEllipsis, LucideListTree, LucideLock } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrMenuComponent,
  CyrTextEditorComponent,
  type TextEditorBlock,
  type TextEditorTool,
} from '@ui';

interface Command {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  run: (editor: CyrTextEditorComponent) => void;
}

interface Person {
  id: string;
  name: string;
  initials: string;
  role: string;
}

interface Suggestion {
  id: string;
  label: string;
  hint: string;
  initials?: string;
}

type Trigger = { kind: 'command' | 'mention'; query: string };

const block =
  (tag: TextEditorBlock) =>
  (editor: CyrTextEditorComponent): void =>
    editor.setBlock(tag);
const tool =
  (name: TextEditorTool) =>
  (editor: CyrTextEditorComponent): void =>
    editor.run(name);

const COMMANDS: readonly Command[] = [
  {
    id: 'text',
    label: 'Text',
    hint: 'A plain paragraph',
    keywords: 'paragraph p',
    run: block('p'),
  },
  {
    id: 'h1',
    label: 'Heading 1',
    hint: 'Large section title',
    keywords: 'title h1',
    run: block('h1'),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    hint: 'Medium section title',
    keywords: 'subtitle h2',
    run: block('h2'),
  },
  { id: 'h3', label: 'Heading 3', hint: 'Small section title', keywords: 'h3', run: block('h3') },
  {
    id: 'bullets',
    label: 'Bulleted list',
    hint: 'A simple list',
    keywords: 'ul bullet',
    run: tool('bulletList'),
  },
  {
    id: 'numbers',
    label: 'Numbered list',
    hint: 'A list with numbers',
    keywords: 'ol ordered',
    run: tool('orderedList'),
  },
  {
    id: 'todo',
    label: 'To-do list',
    hint: 'Tasks with a checkbox',
    keywords: 'task check',
    run: tool('taskList'),
  },
  {
    id: 'quote',
    label: 'Quote',
    hint: 'Set a passage apart',
    keywords: 'blockquote',
    run: block('blockquote'),
  },
  {
    id: 'code',
    label: 'Code block',
    hint: 'Preformatted code',
    keywords: 'pre snippet',
    run: block('pre'),
  },
  {
    id: 'divider',
    label: 'Divider',
    hint: 'A line between sections',
    keywords: 'hr rule',
    run: tool('divider'),
  },
  {
    id: 'date',
    label: "Today's date",
    hint: 'Insert the date',
    keywords: 'day time',
    run: (editor) => editor.insertText(new Date().toLocaleDateString('en', { dateStyle: 'long' })),
  },
  {
    id: 'mention',
    label: 'Mention a person',
    hint: 'Notify a teammate',
    keywords: 'person at',
    run: (editor) => editor.insertText('@'),
  },
];

/** The menu shows this many options without scrolling; typing narrows the rest. */
const MAX_SHOWN = 7;

const PEOPLE: readonly Person[] = [
  { id: 'ana', name: 'Ana Ortiz', initials: 'AO', role: 'Engineering manager' },
  { id: 'tomas', name: 'Tomás Klein', initials: 'TK', role: 'Staff engineer' },
  { id: 'lucia', name: 'Lucía Méndez', initials: 'LM', role: 'Product designer' },
  { id: 'jonas', name: 'Jonas Berg', initials: 'JB', role: 'Developer advocate' },
  { id: 'mei', name: 'Mei Tanaka', initials: 'MT', role: 'Security lead' },
];

const PAGE = `<h2>Engineering onboarding</h2>
<p>Welcome to the team. This page lists what to set up in your first week. Type <code>/</code> on an empty line for blocks, or <code>@</code> to mention someone.</p>
<h3>First day</h3>
<ul data-type="task"><li data-checked="true">Get your laptop and accounts</li><li data-checked="false">Join the team channels</li><li data-checked="false">Meet your onboarding buddy, <span data-mention="tomas">@Tomás Klein</span></li></ul>
<h3>Development setup</h3>
<p>Clone the main repository and install the dependencies:</p>
<pre>git clone git@example.com:acme/platform.git
pnpm install
pnpm dev</pre>
<h3>Environment</h3>
<p>Ask <span data-mention="mei">@Mei Tanaka</span> for access to the staging secrets. Never copy them to your notes.</p>
<h3>How we work</h3>
<blockquote>Small changes, reviewed the same day, shipped behind a flag.</blockquote>
<ol><li>Pick an issue from the current cycle.</li><li>Open a draft pull request early.</li><li>Ask for a review when the checks pass.</li></ol>`;

/** Mentions look like a chip; the color keeps AA contrast in both themes. */
const MENTION_CLASS =
  '[&_[data-mention]]:rounded-sm [&_[data-mention]]:bg-primary/10 [&_[data-mention]]:px-0.5 [&_[data-mention]]:font-medium [&_[data-mention]]:text-foreground';

/**
 * A wiki page that flows without a toolbar: a menu of blocks after "/", mentions after "@", a format bubble
 * over the selected text, an outline built from the headings and a page menu for the width, the text size
 * and a lock.
 */
@Component({
  selector: 'app-rich-text-wiki-block',
  imports: [
    LucideChevronRight,
    LucideEllipsis,
    LucideListTree,
    LucideLock,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrMenuComponent,
    CyrTextEditorComponent,
  ],
  host: { class: 'relative block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto flex gap-8" [class]="fullWidth() ? 'max-w-none' : 'max-w-5xl'">
      <article class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <nav aria-label="Breadcrumb" class="min-w-0 basis-full sm:basis-0 sm:flex-1">
            <ol class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              <li>Engineering</li>
              <li aria-hidden="true"><svg lucideChevronRight size="14" /></li>
              <li>Handbook</li>
              <li aria-hidden="true"><svg lucideChevronRight size="14" /></li>
              <li class="font-medium text-foreground" aria-current="page">Onboarding</li>
            </ol>
          </nav>
          @if (locked()) {
            <span
              class="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              <svg lucideLock size="12" /> Locked
            </span>
          }
          <span class="me-auto text-xs text-muted-foreground sm:me-0">Edited by Ana Ortiz</span>
          <cyr-button
            variant="ghost"
            size="icon"
            class="lg:hidden"
            ariaLabel="On this page"
            ariaHaspopup="menu"
            (pressed)="outlineMenu.toggle($event)"
          >
            <svg lucideListTree size="16" />
          </cyr-button>
          <cyr-button
            variant="ghost"
            size="icon"
            ariaLabel="Page options"
            ariaHaspopup="menu"
            (pressed)="pageMenu.toggle($event)"
          >
            <svg lucideEllipsis size="16" />
          </cyr-button>
        </div>

        <cyr-text-editor
          class="mt-4"
          ariaLabel="Onboarding page"
          [showToolbar]="false"
          [readonly]="locked()"
          [editorClass]="editorClass()"
          [(value)]="content"
          (input)="detect()"
          (keydown)="onKeydown($event)"
          (keyup)="updateBubble()"
          (mouseup)="updateBubble()"
          (focusout)="onFocusOut($event)"
        />
        <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
      </article>

      @if (outline().length > 0) {
        <nav
          aria-labelledby="wiki-outline-title"
          class="sticky top-4 hidden w-52 shrink-0 self-start lg:block"
        >
          <h2
            id="wiki-outline-title"
            class="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            On this page
          </h2>
          <ul class="mt-2 grid gap-0.5 border-s border-border">
            @for (heading of outline(); track $index) {
              <li>
                <button
                  type="button"
                  class="-ms-px block w-full cursor-pointer border-s-2 border-transparent py-1 text-start text-sm text-muted-foreground outline-none hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  [class]="heading.level === 1 ? 'ps-3' : heading.level === 2 ? 'ps-5' : 'ps-7'"
                  [class.!border-foreground]="$index === activeHeading()"
                  [class.!text-foreground]="$index === activeHeading()"
                  [class.font-medium]="$index === activeHeading()"
                  [attr.aria-current]="$index === activeHeading() ? 'location' : null"
                  (click)="goTo($index)"
                >
                  {{ heading.text }}
                </button>
              </li>
            }
          </ul>
        </nav>
      }
    </div>

    @if (bubble(); as at) {
      <div
        role="toolbar"
        aria-label="Format the selection"
        class="absolute z-20 flex items-center gap-0.5 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        [style.top.px]="at.top"
        [style.left.px]="at.left"
        (mousedown)="$event.preventDefault()"
      >
        @for (item of bubbleTools; track item.label) {
          <cyr-button
            variant="ghost"
            size="sm"
            buttonClass="h-7 min-w-7 px-1.5"
            [ariaPressed]="item.active(editor())"
            (click)="item.run(editor()); updateBubble()"
          >
            <span aria-hidden="true" [class]="item.class">{{ item.text }}</span>
            <span class="sr-only">{{ item.label }}</span>
          </cyr-button>
        }
      </div>
    }

    @if (trigger() && suggestions().length > 0 && menuAt(); as at) {
      <div
        class="absolute z-30 w-72 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg"
        [style.top.px]="at.top"
        [style.left.px]="at.left"
        (mousedown)="$event.preventDefault()"
      >
        <p class="border-b border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">
          {{ trigger()!.kind === 'command' ? 'Blocks' : 'People' }}
        </p>
        <ul
          [id]="listId"
          role="listbox"
          [attr.aria-label]="trigger()!.kind === 'command' ? 'Blocks' : 'People'"
          class="p-1"
        >
          @for (option of suggestions(); track option.id; let i = $index) {
            <li
              role="option"
              [id]="listId + '-' + i"
              [attr.aria-selected]="i === active()"
              class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm"
              [class.bg-accent]="i === active()"
              (mouseenter)="active.set(i)"
              (click)="choose(i)"
            >
              @if (option.initials) {
                <cyr-avatar [initials]="option.initials" size="sm" />
              }
              <span class="min-w-0 flex-1">
                <span class="block truncate font-medium">{{ option.label }}</span>
                <span class="block truncate text-xs text-muted-foreground">{{ option.hint }}</span>
              </span>
            </li>
          }
        </ul>
        @if (trigger()!.kind === 'command' && trigger()!.query.length === 0) {
          <p class="border-t border-border px-3 py-1.5 text-xs text-muted-foreground">
            Type to filter the blocks
          </p>
        }
      </div>
    }

    <cyr-menu #outlineMenu popup ariaLabel="On this page" [items]="outlineItems()" />
    <cyr-menu #pageMenu popup ariaLabel="Page options" [items]="pageItems()" />
  `,
})
export class RichTextWikiBlock {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly editor = viewChild.required(CyrTextEditorComponent);

  readonly listId = 'rich-text-wiki-suggestions';
  readonly content = signal(PAGE);
  readonly fullWidth = signal(false);
  readonly smallText = signal(false);
  readonly locked = signal(false);
  readonly trigger = signal<Trigger | null>(null);
  readonly active = signal(0);
  readonly menuAt = signal<{ top: number; left: number } | null>(null);
  readonly bubble = signal<{ top: number; left: number } | null>(null);
  readonly announcement = signal('');
  readonly activeHeading = signal(0);

  readonly editorClass = computed(() =>
    [
      'min-h-[28rem] px-ui-4 py-ui-3 leading-relaxed [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h2]:font-bold',
      this.smallText() ? 'text-sm' : 'text-base',
      MENTION_CLASS,
    ].join(' '),
  );

  readonly outline = computed(() =>
    Array.from(this.content().matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/g), (match) => ({
      level: Number(match[1]),
      text: stripTags(match[2])
        .replace(/&nbsp;/g, ' ')
        .trim(),
    })).filter((heading) => heading.text.length > 0),
  );

  /** The outline as a menu, for screens without room for the rail. */
  readonly outlineItems = computed(() =>
    this.outline().map((heading, index) => ({
      label: heading.text,
      command: () => this.goTo(index),
    })),
  );

  readonly suggestions = computed<readonly Suggestion[]>(() => {
    const trigger = this.trigger();
    if (trigger === null) {
      return [];
    }
    const query = trigger.query.toLowerCase();
    if (trigger.kind === 'command') {
      return COMMANDS.filter((command) =>
        `${command.label} ${command.keywords}`.toLowerCase().includes(query),
      ).slice(0, MAX_SHOWN);
    }
    return PEOPLE.filter((person) => person.name.toLowerCase().includes(query)).map((person) => ({
      id: person.id,
      label: person.name,
      hint: person.role,
      initials: person.initials,
    }));
  });

  readonly pageItems = computed(() => [
    {
      label: this.fullWidth() ? 'Use fixed width' : 'Use full width',
      command: () => this.fullWidth.update((on) => !on),
    },
    {
      label: this.smallText() ? 'Use default text' : 'Use small text',
      command: () => this.smallText.update((on) => !on),
    },
    { separator: true },
    { label: this.locked() ? 'Unlock page' : 'Lock page', command: () => this.toggleLock() },
  ]);

  readonly bubbleTools = [
    {
      label: 'Bold',
      text: 'B',
      class: 'font-bold',
      run: tool('bold'),
      active: (e: CyrTextEditorComponent) => e.formats().bold,
    },
    {
      label: 'Italic',
      text: 'I',
      class: 'italic',
      run: tool('italic'),
      active: (e: CyrTextEditorComponent) => e.formats().italic,
    },
    {
      label: 'Underline',
      text: 'U',
      class: 'underline',
      run: tool('underline'),
      active: (e: CyrTextEditorComponent) => e.formats().underline,
    },
    {
      label: 'Strikethrough',
      text: 'S',
      class: 'line-through',
      run: tool('strike'),
      active: (e: CyrTextEditorComponent) => e.formats().strike,
    },
    {
      label: 'Code',
      text: '</>',
      class: 'font-mono text-xs',
      run: tool('code'),
      active: (e: CyrTextEditorComponent) => e.formats().code,
    },
    {
      label: 'Heading 2',
      text: 'H2',
      class: 'text-xs font-semibold',
      run: (e: CyrTextEditorComponent) => e.setBlock(e.formats().block === 'h2' ? 'p' : 'h2'),
      active: (e: CyrTextEditorComponent) => e.formats().block === 'h2',
    },
    {
      label: 'Quote',
      text: '“',
      class: 'text-base leading-none',
      run: tool('blockquote'),
      active: (e: CyrTextEditorComponent) => e.formats().block === 'blockquote',
    },
  ];

  /** Looks for a "/" or "@" just before the caret and opens the matching menu. */
  detect(): void {
    const before = this.editor().textBeforeCaret();
    const command = /(?:^|\s)\/([\w-]{0,20})$/.exec(before);
    const mention = /(?:^|\s)@([\p{L}]{0,20})$/u.exec(before);
    const next: Trigger | null = command
      ? { kind: 'command', query: command[1] }
      : mention
        ? { kind: 'mention', query: mention[1] }
        : null;
    if (next === null) {
      this.close();
      return;
    }
    this.trigger.set(next);
    this.active.set(0);
    this.menuAt.set(this.position(4));
    this.bubble.set(null);
    this.syncActiveDescendant();
    const count = this.suggestions().length;
    this.announcement.set(
      count === 0
        ? 'No matches'
        : `${count} ${next.kind === 'command' ? 'blocks' : 'people'} available`,
    );
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.trigger() === null || this.suggestions().length === 0) {
      return;
    }
    const count = this.suggestions().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.active.update((index) => (index + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
      this.syncActiveDescendant();
      document
        .getElementById(`${this.listId}-${this.active()}`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      this.choose(this.active());
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  choose(index: number): void {
    const trigger = this.trigger();
    const option = this.suggestions()[index];
    if (trigger === null || option === undefined) {
      return;
    }
    const editor = this.editor();
    this.close();
    if (trigger.kind === 'command') {
      editor.replaceTextBeforeCaret(trigger.query.length + 1, '');
      const command = COMMANDS.find((item) => item.id === option.id);
      command?.run(editor);
      if (command?.id === 'mention') {
        this.detect();
      }
      this.announcement.set(`${option.label} inserted`);
    } else {
      editor.replaceTextBeforeCaret(
        trigger.query.length + 1,
        `<span data-mention="${option.id}">@${option.label}</span>&nbsp;`,
      );
      this.announcement.set(`${option.label} mentioned`);
    }
  }

  updateBubble(): void {
    this.trackHeading();
    if (this.trigger() !== null) {
      return;
    }
    const editor = this.editor();
    const selected = editor.selectedText().trim().length > 0 && !this.locked();
    this.bubble.set(selected ? this.position(-44) : null);
  }

  onFocusOut(event: FocusEvent): void {
    // Focus moving to the menu or the bubble keeps them open.
    if (
      event.relatedTarget instanceof Node &&
      this.host.nativeElement.contains(event.relatedTarget)
    ) {
      return;
    }
    this.close();
    this.bubble.set(null);
  }

  goTo(index: number): void {
    const heading = this.editor().contentElement()?.querySelectorAll('h1, h2, h3')[index];
    if (!(heading instanceof HTMLElement)) {
      return;
    }
    this.activeHeading.set(index);
    // Only scrolls when the heading is out of view, and the focus does not scroll the page again.
    heading.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const range = document.createRange();
    range.selectNodeContents(heading);
    range.collapse(false);
    this.editor().contentElement()?.focus({ preventScroll: true });
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }

  /** The heading of the section that holds the caret, marked in the outline. */
  private trackHeading(): void {
    const node = document.getSelection()?.anchorNode;
    const headings = this.editor().contentElement()?.querySelectorAll('h1, h2, h3');
    if (!node || !headings) {
      return;
    }
    let active = 0;
    headings.forEach((heading, index) => {
      if (
        heading === node ||
        heading.contains(node) ||
        heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING
      ) {
        active = index;
      }
    });
    this.activeHeading.set(active);
  }

  private toggleLock(): void {
    this.locked.update((on) => !on);
    this.close();
    this.bubble.set(null);
    this.announcement.set(this.locked() ? 'Page locked' : 'Page unlocked');
  }

  private close(): void {
    if (this.trigger() === null) {
      return;
    }
    this.trigger.set(null);
    this.menuAt.set(null);
    this.syncActiveDescendant();
  }

  /** Position next to the caret, relative to the block. A negative offset goes above the line. */
  private position(offset: number): { top: number; left: number } | null {
    const rect = this.editor().selectionRect();
    if (rect === null) {
      return null;
    }
    const host = this.host.nativeElement.getBoundingClientRect();
    const top = offset < 0 ? rect.top - host.top + offset : rect.bottom - host.top + offset;
    const left = Math.min(Math.max(8, rect.left - host.left), host.width - 296);
    return { top: Math.max(4, top), left: Math.max(8, left) };
  }

  /** The editing area keeps the focus; the active option is announced through aria-activedescendant. */
  private syncActiveDescendant(): void {
    const element = this.editor().contentElement();
    if (element === null) {
      return;
    }
    if (this.trigger() !== null && this.suggestions().length > 0) {
      element.setAttribute('aria-controls', this.listId);
      element.setAttribute('aria-activedescendant', `${this.listId}-${this.active()}`);
    } else {
      element.removeAttribute('aria-controls');
      element.removeAttribute('aria-activedescendant');
    }
  }
}

/** Text of an HTML string: everything between < and > is dropped, character by character. */
function stripTags(html: string): string {
  let text = '';
  let inTag = false;
  for (const char of html) {
    if (char === '<') {
      inTag = true;
    } else if (char === '>' && inTag) {
      inTag = false;
    } else if (!inTag) {
      text += char;
    }
  }
  return text;
}
