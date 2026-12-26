import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import {
  LucideCheck,
  LucideChevronDown,
  LucideChevronUp,
  LucideDownload,
  LucideListChecks,
  LucideX,
} from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrBadgeComponent,
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  ConfirmationService,
  CyrDialogComponent,
  CyrDrawerComponent,
  CyrInputTextComponent,
  CyrMenuComponent,
  CyrSelectButtonComponent,
  CyrTextEditorComponent,
  CyrToastComponent,
  CyrToastService,
} from '@ui';

type View = 'All markup' | 'Final' | 'Original';
type Kind = 'insert' | 'delete' | 'replace';

interface Change {
  id: string;
  author: string;
  time: string;
  kind: Kind;
  removed: string;
  added: string;
}

const AUTHORS: Record<string, string> = {
  'Nadia Rossi': 'NR',
  'Owen Hart': 'OH',
  You: 'YO',
};

const AGREEMENT = `<p>This agreement is made between <strong>Northwind Labs</strong> (the "Client") and <strong>Acme Studio</strong> (the "Provider").</p>
<h3>1. Services</h3>
<p>The Provider will design and build the customer portal described in Schedule A. Changes to the scope need a written change order signed by both parties.</p>
<h3>2. Fees and payment</h3>
<p>The Client will pay the fees in Schedule B. Invoices are due within <del data-suggestion="c1" data-author="Nadia Rossi" data-time="Mon 09:12">30 days</del><ins data-suggestion="c1" data-author="Nadia Rossi" data-time="Mon 09:12">45 days</ins> of receipt. Late payments accrue interest of 1% per month.</p>
<h3>3. Term and termination</h3>
<p>This agreement starts on the signing date and lasts twelve months.<ins data-suggestion="c2" data-author="Owen Hart" data-time="Mon 11:40"> It renews for further twelve-month periods unless either party gives notice.</ins> Either party may end it with <del data-suggestion="c3" data-author="Nadia Rossi" data-time="Tue 08:05">15</del><ins data-suggestion="c3" data-author="Nadia Rossi" data-time="Tue 08:05">30</ins> days of written notice.</p>
<h3>4. Confidentiality</h3>
<p>Each party will keep the other's confidential information secret<del data-suggestion="c4" data-author="Owen Hart" data-time="Tue 10:21">, forever and without exception</del>, during the term and for three years after it ends.</p>
<h3>5. Liability</h3>
<p>Neither party is liable for indirect or consequential damages. The total liability of each party is limited to the fees paid in the <del data-suggestion="c5" data-author="Owen Hart" data-time="Tue 14:33">three</del><ins data-suggestion="c5" data-author="Owen Hart" data-time="Tue 14:33">twelve</ins> months before the claim.</p>`;

const CHANGE = 'ins[data-suggestion], del[data-suggestion]';
const PARAGRAPH = 'p, h1, h2, h3, li, blockquote, pre, div';

const plain = (node: Node): string => (node.textContent ?? '').replace(/\u00a0/g, ' ');

/** Text of a deletion as it reads now, without what the changes inside it already delete. */
function deletedText(node: Node): string {
  const copy = node.cloneNode(true) as Element | DocumentFragment;
  Array.from(copy.querySelectorAll('del')).forEach((inner) => inner.remove());
  return plain(copy) || plain(node);
}

/** Whether nothing is left of an element: no text, and no list items or line breaks. */
function isEmpty(element: Element): boolean {
  return element.matches('ul, ol')
    ? element.children.length === 0
    : !element.textContent && !element.matches('br, hr') && !element.querySelector('br, hr');
}

/** Removes an element, and the paragraph, the list or the change that is left empty around it. */
function drop(element: Element): void {
  const parent = element.parentElement;
  element.remove();
  if (parent !== null && isEmpty(parent)) {
    drop(parent);
  }
}

/** Cuts a selection where its paragraphs end, so that marking it never splits or joins them. */
function byParagraph(root: HTMLElement, selection: Range): Range[] {
  const parts: Range[] = [];
  let paragraph: Element | null = null;
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    const parent = text.parentElement!;
    const start = text === selection.startContainer ? selection.startOffset : 0;
    const end = text === selection.endContainer ? selection.endOffset : text.length;
    const betweenParagraphs = !text.data.trim() && (parent === root || parent.matches('ul, ol'));
    if (start >= end || betweenParagraphs || !selection.intersectsNode(text)) {
      continue;
    }
    if (parts.length === 0 || parent.closest(PARAGRAPH) !== paragraph) {
      paragraph = parent.closest(PARAGRAPH);
      const part = document.createRange();
      part.setStart(text, start);
      parts.push(part);
    }
    parts[parts.length - 1].setEnd(text, end);
  }
  return parts;
}

/**
 * A contract in review: suggested insertions and deletions with their author and time, a margin to accept
 * or reject each one (a drawer on narrow screens), accept or reject all behind a confirmation, previous and
 * next, the markup, final and original views, new suggestions on the selected text and an export menu.
 */
@Component({
  selector: 'app-rich-text-contract-block',
  imports: [
    FormField,
    NgTemplateOutlet,
    LucideCheck,
    LucideChevronDown,
    LucideChevronUp,
    LucideDownload,
    LucideListChecks,
    LucideX,
    CyrAvatarComponent,
    CyrBadgeComponent,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDialogComponent,
    CyrDrawerComponent,
    CyrInputTextComponent,
    CyrMenuComponent,
    CyrSelectButtonComponent,
    CyrTextEditorComponent,
    CyrToastComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <div class="min-w-0 basis-full sm:basis-0 sm:flex-1">
        <h2 class="text-xl font-semibold">Northwind Labs: services agreement</h2>
        <p class="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {{ changes().length }} {{ changes().length === 1 ? 'change' : 'changes' }} to review
        </p>
      </div>
      <cyr-select-button
        ariaLabel="View"
        size="sm"
        [options]="views"
        [allowEmpty]="false"
        [(value)]="view"
      />
      <cyr-button outlined size="sm" ariaHaspopup="menu" (pressed)="exportMenu.toggle($event)">
        <svg lucideDownload size="16" /> Export
      </cyr-button>
      <cyr-button
        outlined
        size="sm"
        class="lg:hidden"
        ariaHaspopup="dialog"
        (click)="drawerOpen.set(true)"
      >
        <svg lucideListChecks size="16" /> Changes ({{ changes().length }})
      </cyr-button>
    </div>

    <div class="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <cyr-text-editor
        ariaLabel="Agreement"
        editorClass="min-h-[32rem] leading-relaxed [&_[data-active]]:outline-2 [&_[data-active]]:outline-offset-1 [&_[data-active]]:outline-ring"
        [toolbar]="toolbar"
        [readonly]="view() !== 'All markup'"
        [value]="shown()"
        (valueChange)="edited($event)"
        (click)="pick($event)"
        (keyup)="selectionChanged()"
        (mouseup)="selectionChanged()"
      >
        <ng-template #toolbarEnd>
          <cyr-button
            variant="ghost"
            size="sm"
            [disabled]="!hasSelection() || view() !== 'All markup'"
            (mousedown)="$event.preventDefault()"
            (click)="suggestDeletion()"
          >
            Suggest deletion
          </cyr-button>
          <cyr-button
            variant="ghost"
            size="sm"
            ariaHaspopup="dialog"
            [disabled]="!hasSelection() || view() !== 'All markup'"
            (mousedown)="$event.preventDefault()"
            (click)="startReplacement()"
          >
            Suggest replacement
          </cyr-button>
        </ng-template>
      </cyr-text-editor>

      <aside class="hidden lg:block" aria-label="Changes">
        <div class="sticky top-4">
          <ng-container *ngTemplateOutlet="review" />
        </div>
      </aside>
    </div>

    <ng-template #review>
      <div class="flex items-center gap-2">
        <h3 class="flex-1 text-sm font-semibold">Changes</h3>
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Previous change"
          [disabled]="changes().length === 0"
          (click)="step(-1)"
        >
          <svg lucideChevronUp size="16" />
        </cyr-button>
        <cyr-button
          variant="ghost"
          size="icon"
          ariaLabel="Next change"
          [disabled]="changes().length === 0"
          (click)="step(1)"
        >
          <svg lucideChevronDown size="16" />
        </cyr-button>
      </div>
      <div class="mt-2 flex gap-2">
        <cyr-button
          size="sm"
          outlined
          class="flex-1"
          fluid
          [disabled]="changes().length === 0 || view() !== 'All markup'"
          (click)="confirmAll('accept')"
        >
          Accept all
        </cyr-button>
        <cyr-button
          size="sm"
          outlined
          class="flex-1"
          fluid
          [disabled]="changes().length === 0 || view() !== 'All markup'"
          (click)="confirmAll('reject')"
        >
          Reject all
        </cyr-button>
      </div>
      @if (changes().length === 0) {
        <p
          class="mt-6 rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground"
        >
          Every change is resolved. The agreement is ready to sign.
        </p>
      } @else {
        <ol class="mt-3 grid max-h-[30rem] gap-2 overflow-y-auto pe-1">
          @for (change of changes(); track change.id) {
            <li
              class="rounded-lg border p-3 text-sm transition-colors"
              [class]="
                change.id === activeId() ? 'border-ring bg-accent/50' : 'border-border bg-card'
              "
            >
              <button
                type="button"
                class="block w-full cursor-pointer text-start outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                [attr.aria-current]="change.id === activeId() ? 'true' : null"
                (click)="focusChange(change.id)"
              >
                <span class="flex items-center gap-2">
                  <cyr-avatar [initials]="initials(change.author)" size="sm" />
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-medium">{{ change.author }}</span>
                    <span class="block text-xs text-muted-foreground">{{ change.time }}</span>
                  </span>
                  <cyr-badge
                    size="sm"
                    [severity]="
                      change.kind === 'delete'
                        ? 'danger'
                        : change.kind === 'insert'
                          ? 'success'
                          : 'info'
                    "
                    [value]="kindLabel(change.kind)"
                  />
                </span>
                <span class="mt-2 block">
                  @if (change.removed) {
                    <del class="bg-red-500/10 text-red-700 dark:text-red-300">{{
                      change.removed
                    }}</del>
                  }
                  @if (change.removed && change.added) {
                    <span class="text-muted-foreground"> → </span>
                  }
                  @if (change.added) {
                    <ins class="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">{{
                      change.added
                    }}</ins>
                  }
                </span>
              </button>
              <div class="mt-2 flex justify-end gap-1">
                <cyr-button
                  size="sm"
                  variant="ghost"
                  [ariaLabel]="'Reject the change by ' + change.author"
                  [disabled]="view() !== 'All markup'"
                  (click)="decide(change.id, 'reject')"
                >
                  <svg lucideX size="14" /> Reject
                </cyr-button>
                <cyr-button
                  size="sm"
                  [ariaLabel]="'Accept the change by ' + change.author"
                  [disabled]="view() !== 'All markup'"
                  (click)="decide(change.id, 'accept')"
                >
                  <svg lucideCheck size="14" /> Accept
                </cyr-button>
              </div>
            </li>
          }
        </ol>
      }
    </ng-template>

    <cyr-drawer position="end" size="22rem" header="Changes" [(visible)]="drawerOpen">
      <ng-container *ngTemplateOutlet="review" />
    </cyr-drawer>

    <cyr-dialog width="28rem" header="Suggest a replacement" [(visible)]="replacing">
      <form class="grid gap-4" novalidate (submit)="addReplacement($event)">
        <p class="text-sm text-muted-foreground">
          Replaces <span class="font-medium text-foreground">“{{ pendingText() }}”</span>
        </p>
        <cyr-input-text label="New text" fluid [formField]="draft.text" />
        <div class="flex justify-end gap-2">
          <cyr-button text (click)="replacing.set(false)">Cancel</cyr-button>
          <cyr-button type="submit">Suggest</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-menu #exportMenu popup ariaLabel="Export" [items]="exportItems" />
    <cyr-confirm-dialog key="rich-text-contract" />
    <cyr-toast key="rich-text-contract" />
  `,
})
export class RichTextContractBlock {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toasts = inject(CyrToastService);
  private readonly editor = viewChild.required(CyrTextEditorComponent);
  private readonly document = inject(DOCUMENT);

  readonly toolbar = [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline'],
    ['bulletList', 'orderedList'],
  ] as const;
  readonly views: View[] = ['All markup', 'Final', 'Original'];

  readonly html = signal(AGREEMENT);
  readonly view = signal<View>('All markup');
  readonly activeId = signal<string | null>(null);
  readonly hasSelection = signal(false);
  readonly drawerOpen = signal(false);
  readonly replacing = signal(false);
  readonly pendingText = signal('');
  /** The last selection in the agreement: the browser clears it when the focus goes to the toolbar or the dialog. */
  private selection: Range | null = null;
  private sequence = 1;

  readonly model = signal({ text: '' });
  readonly draft = form(this.model, (path) => {
    required(path.text, { message: 'Write the new text.' });
  });

  readonly shown = computed(() => {
    const view = this.view();
    return view === 'Final'
      ? this.resolve('ins')
      : view === 'Original'
        ? this.resolve('del')
        : this.html();
  });

  readonly changes = computed<readonly Change[]>(() => {
    const byId = new Map<string, Change & { paragraph: Element | null }>();
    for (const mark of Array.from(this.parse(this.html()).content.querySelectorAll(CHANGE))) {
      if (!mark.textContent) {
        continue;
      }
      const id = mark.getAttribute('data-suggestion')!;
      const paragraph = mark.closest(PARAGRAPH);
      const change = byId.get(id) ?? {
        id,
        author: mark.getAttribute('data-author') || 'You',
        time: mark.getAttribute('data-time') ?? '',
        kind: 'insert' as Kind,
        removed: '',
        added: '',
        paragraph,
      };
      // A change can be in several pieces: other changes cut it, or it goes over several paragraphs.
      const space = paragraph === change.paragraph ? '' : ' ';
      if (mark.localName === 'del') {
        change.removed += space + deletedText(mark);
      } else {
        change.added += space + plain(mark);
      }
      change.kind =
        change.removed && change.added ? 'replace' : change.removed ? 'delete' : 'insert';
      change.paragraph = paragraph;
      byId.set(id, change);
    }
    return [...byId.values()].map(({ paragraph, ...change }) => ({
      ...change,
      removed: change.removed.trim(),
      added: change.added.trim(),
    }));
  });

  readonly exportItems = [
    {
      label: 'Copy the final text',
      command: () => this.copy(plain(this.parse(this.resolve('ins')).content), 'Final text copied'),
    },
    {
      label: 'Copy the original text',
      command: () =>
        this.copy(plain(this.parse(this.resolve('del')).content), 'Original text copied'),
    },
    {
      label: 'Copy as redline HTML',
      command: () =>
        this.copy(this.html().replace(/ data-active(="")?/g, ''), 'Redline HTML copied'),
    },
  ];

  constructor() {
    // The outline of the active change is drawn in the editor after each render.
    effect(() => {
      const id = this.activeId();
      this.shown();
      untracked(() => queueMicrotask(() => this.markActive(id)));
    });
  }

  edited(value: string): void {
    if (this.view() === 'All markup') {
      this.html.set(value);
    }
  }

  initials(author: string): string {
    return AUTHORS[author] ?? author.slice(0, 2).toUpperCase();
  }

  kindLabel(kind: Kind): string {
    return kind === 'insert' ? 'Insert' : kind === 'delete' ? 'Delete' : 'Replace';
  }

  pick(event: MouseEvent): void {
    const mark = (event.target as HTMLElement).closest?.('[data-suggestion]');
    if (mark !== null && mark !== undefined) {
      this.activeId.set(mark.getAttribute('data-suggestion'));
    }
  }

  selectionChanged(): void {
    this.keepSelection();
    this.hasSelection.set(this.editor().selectedText().trim().length > 0);
  }

  focusChange(id: string): void {
    this.activeId.set(id);
    this.editor()
      .contentElement()
      ?.querySelector(`[data-suggestion="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  step(direction: 1 | -1): void {
    const list = this.changes();
    if (list.length === 0) {
      return;
    }
    const index = list.findIndex((change) => change.id === this.activeId());
    const next =
      index === -1
        ? direction === 1
          ? 0
          : list.length - 1
        : (index + direction + list.length) % list.length;
    this.focusChange(list[next].id);
  }

  decide(id: string, decision: 'accept' | 'reject'): void {
    const list = this.changes();
    const index = list.findIndex((change) => change.id === id);
    this.html.set(this.resolve(decision === 'accept' ? 'ins' : 'del', id));
    const remaining = this.changes();
    this.activeId.set(remaining[Math.min(index, remaining.length - 1)]?.id ?? null);
    this.toasts.show({
      key: 'rich-text-contract',
      title: decision === 'accept' ? 'Change accepted' : 'Change rejected',
      severity: 'success',
      life: 2500,
    });
  }

  confirmAll(decision: 'accept' | 'reject'): void {
    const count = this.changes().length;
    this.confirmation.confirm({
      key: 'rich-text-contract',
      header: decision === 'accept' ? 'Accept every change?' : 'Reject every change?',
      message: `${count} ${count === 1 ? 'change' : 'changes'} ${decision === 'accept' ? 'will be applied to the agreement' : 'will be dropped and the text kept as it was'}.`,
      acceptLabel: decision === 'accept' ? 'Accept all' : 'Reject all',
      rejectLabel: 'Cancel',
      accept: () => {
        this.html.set(this.resolve(decision === 'accept' ? 'ins' : 'del'));
        this.activeId.set(null);
        this.drawerOpen.set(false);
        this.toasts.show({
          key: 'rich-text-contract',
          title: `${count} changes ${decision === 'accept' ? 'accepted' : 'rejected'}`,
          severity: 'success',
        });
      },
    });
  }

  suggestDeletion(): void {
    this.keepSelection();
    const id = this.nextId();
    if (this.markDeleted(id).length > 0) {
      this.editor().syncContent();
      this.activeId.set(id);
      this.hasSelection.set(false);
    }
  }

  startReplacement(): void {
    this.keepSelection();
    this.pendingText.set(
      this.selectedParts()
        .map((part) => deletedText(part.cloneContents()))
        .join(' ')
        .trim(),
    );
    this.model.set({ text: '' });
    this.draft().reset();
    this.replacing.set(true);
  }

  addReplacement(event: Event): void {
    event.preventDefault();
    void submit(this.draft, async () => {
      const id = this.nextId();
      const [deleted] = this.markDeleted(id);
      this.replacing.set(false);
      if (deleted === undefined) {
        return;
      }
      const inserted = this.mark('ins', id);
      inserted.textContent = this.model().text;
      deleted.after(inserted);
      this.takeOut(inserted);
      this.editor().syncContent();
      this.hasSelection.set(false);
      this.activeId.set(id);
    });
  }

  // The changes are elements of the text, and one can hold others or cross them. They are read and
  // resolved as a tree, and written in the content directly: the dialog has the focus of the editor.

  /** Used while rendering too, so it works on the server. */
  private parse(html: string): HTMLTemplateElement {
    const template = this.document.createElement('template');
    template.innerHTML = html;
    return template;
  }

  /** Keeps one side of the changes: accepting drops the deletions and keeps the insertions, rejecting the opposite. */
  private resolve(keep: 'ins' | 'del', id?: string): string {
    const template = this.parse(this.html());
    for (const mark of template.content.querySelectorAll(CHANGE)) {
      if (id !== undefined && mark.getAttribute('data-suggestion') !== id) {
        continue;
      }
      if (mark.localName === keep) {
        mark.replaceWith(...mark.childNodes);
      } else {
        drop(mark);
      }
    }
    return template.innerHTML;
  }

  private keepSelection(): void {
    const selection = document.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (range !== null && this.editor().contentElement()?.contains(range.startContainer)) {
      this.selection = range.cloneRange();
    }
  }

  private selectedParts(): Range[] {
    const root = this.editor().contentElement();
    return root === null || this.selection === null ? [] : byParagraph(root, this.selection);
  }

  private mark(tag: 'ins' | 'del', id: string): HTMLElement {
    const mark = document.createElement(tag);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    mark.setAttribute('data-suggestion', id);
    mark.setAttribute('data-author', 'You');
    mark.setAttribute('data-time', `Today ${time}`);
    return mark;
  }

  /** Marks the selected text as deleted, with one mark for each paragraph. */
  private markDeleted(id: string): HTMLElement[] {
    return this.selectedParts().map((part) => {
      const mark = this.mark('del', id);
      mark.append(part.extractContents());
      part.insertNode(mark);
      // Cutting another change at its edge leaves an empty half.
      for (const half of [mark.previousElementSibling, mark.nextElementSibling]) {
        if (half !== null && isEmpty(half)) {
          half.remove();
        }
      }
      return mark;
    });
  }

  /** Takes new text out of the changes it was written in, so each one is accepted or rejected apart. */
  private takeOut(inserted: HTMLElement): void {
    const outer = inserted.parentElement?.closest(CHANGE);
    if (!outer) {
      return;
    }
    const rest = document.createRange();
    rest.setStartAfter(inserted);
    rest.setEndAfter(outer);
    const half = rest.extractContents().firstElementChild!;
    outer.after(inserted);
    if (!isEmpty(half)) {
      inserted.after(half);
    }
    this.takeOut(inserted);
  }

  private nextId(): string {
    return `you-${this.sequence++}`;
  }

  private copy(value: string, title: string): void {
    void navigator.clipboard?.writeText(value).catch(() => undefined);
    this.toasts.show({ key: 'rich-text-contract', title, life: 2500 });
  }

  private markActive(id: string | null): void {
    const root = this.editor().contentElement();
    root
      ?.querySelectorAll('[data-active]')
      .forEach((element) => element.removeAttribute('data-active'));
    if (id !== null) {
      root
        ?.querySelectorAll(`[data-suggestion="${id}"]`)
        .forEach((element) => element.setAttribute('data-active', ''));
    }
  }
}
