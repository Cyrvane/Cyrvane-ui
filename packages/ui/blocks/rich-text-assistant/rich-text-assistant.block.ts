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
import {
  LucideCheck,
  LucideCircle,
  LucideCircleCheck,
  LucideCircleStop,
  LucideLoaderCircle,
  LucideSearch,
  LucideSparkles,
  LucideUndo2,
  LucideX,
} from '@lucide/angular';
import { CyrButtonComponent, CyrInputTextComponent, CyrTextEditorComponent } from '@ui';

type TaskId = 'spelling' | 'tighten' | 'summary' | 'checklist' | 'questions' | 'owners';
type StepState = 'waiting' | 'running' | 'done' | 'stopped';

interface Task {
  id: TaskId;
  label: string;
  /** Words in a request that pick this task. */
  keywords: RegExp;
  steps: readonly string[];
}

interface Step {
  label: string;
  state: StepState;
}

interface Suggestion {
  id: string;
  was: string;
  now: string;
}

/** A passage changed by a decision: where it is in the content, how long it is and what it was before. */
interface Passage {
  at: number;
  length: number;
  was: string;
}

interface Finding {
  label: string;
  detail: string;
  /** Text to select in the document. */
  phrase: string;
}

const TASKS: readonly Task[] = [
  {
    id: 'spelling',
    label: 'Fix spelling',
    keywords: /spell|typo|mistake/i,
    steps: ['Reading the plan', 'Checking every word', 'Writing suggestions'],
  },
  {
    id: 'tighten',
    label: 'Tighten wording',
    keywords: /tight|short|concise|wordy/i,
    steps: ['Reading the plan', 'Finding long phrases', 'Writing suggestions'],
  },
  {
    id: 'summary',
    label: 'Write a summary',
    keywords: /summar|tl;?dr|overview/i,
    steps: ['Reading the plan', 'Picking the key points', 'Writing the summary'],
  },
  {
    id: 'checklist',
    label: 'Add a checklist',
    keywords: /check|todo|to-do|tasks/i,
    steps: ['Reading the plan', 'Listing the actions', 'Writing the checklist'],
  },
  {
    id: 'questions',
    label: 'List open questions',
    keywords: /question|unclear|open/i,
    steps: ['Reading the plan', 'Looking for open points'],
  },
  {
    id: 'owners',
    label: 'List owners',
    keywords: /owner|who|responsib/i,
    steps: ['Reading the plan', 'Matching people and work'],
  },
];

const PLAN = `<p>The new billing page replaces the old invoices screen. Customers will recieve an email two days before the switch, and support gets a seperate guide.</p>
<h3>Phases</h3>
<ol><li>Internal accounts in week 1, in order to catch errors before customers see them.</li><li>Ten percent of customers in week 2. Priya Shah owns the traffic switch.</li><li>Everyone in week 3, if the error rate stays under 0.5%.</li></ol>
<h3>Risks</h3>
<p>At this point in time we do not know how teh tax service behaves under load. Due to the fact that invoices are legal documents, a large number of checks run on each one.</p>
<p>Marco Rossi owns the rollback. Who approves the rollback if the error rate goes up at night?</p>
<h3>Support</h3>
<p>The support team will make a decision about extra staff after week 1. Is the guide translated for the EU accounts?</p>`;

const SPELLING: readonly [string, string][] = [
  ['recieve', 'receive'],
  ['seperate', 'separate'],
  ['teh', 'the'],
];
const TIGHTEN: readonly [string, string][] = [
  ['in order to catch', 'to catch'],
  ['At this point in time', 'Right now'],
  ['Due to the fact that', 'Because'],
  ['a large number of', 'many'],
  ['make a decision about', 'decide on'],
];
const SUMMARY =
  'Summary: the billing page ships in three weekly phases, from internal accounts to everyone, with a rollback owner and a support guide.';
const CHECKLIST = [
  'Send the email to customers',
  'Publish the support guide',
  'Load test the tax service',
  'Agree who approves a night rollback',
];
const OWNERS: readonly Finding[] = [
  {
    label: 'Priya Shah',
    detail: 'Traffic switch in week 2',
    phrase: 'Priya Shah owns the traffic switch',
  },
  { label: 'Marco Rossi', detail: 'Rollback', phrase: 'Marco Rossi owns the rollback' },
  { label: 'Support team', detail: 'Extra staff after week 1', phrase: 'The support team will' },
];

const AUTHOR = 'data-author="Assistant"';
const SUGGESTION = /<(ins|del)\b([^>]*)>([\s\S]*?)<\/\1>/g;
const idOf = (attributes: string): string =>
  /data-suggestion="([^"]*)"/.exec(attributes)?.[1] ?? '';
const plain = (html: string): string => stripTags(html).replace(/&nbsp;/g, ' ');

/** Applies a replacement to the text between tags, never inside a tag or in a suggestion to review. */
function replaceText(html: string, find: string, make: (match: string) => string): string {
  let done = false;
  let suggested = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (/^<(ins|del)\b/.test(part)) {
        suggested++;
      } else if (/^<\/(ins|del)>/.test(part)) {
        suggested--;
      }
      if (done || suggested > 0 || part.startsWith('<') || !part.includes(find)) {
        return part;
      }
      done = true;
      return part.replace(find, make);
    })
    .join('');
}

/** Keeps one side of a suggestion and removes the blocks that end up empty. */
function settle(html: string, keep: 'ins' | 'del', id: string): string {
  return html
    .replace(SUGGESTION, (match, tag: string, attributes: string, inner: string) =>
      idOf(attributes) !== id ? match : tag === keep ? inner : '',
    )
    .replace(/<(li|p|h3)\b[^>]*><\/\1>/g, '')
    .replace(/<ul data-type="task"><\/ul>/g, '');
}

/** The part of a text that an edit changed: the characters before `start` and the last `end` ones are the same. */
function difference(before: string, after: string): { start: number; end: number } {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) {
    start++;
  }
  let end = 0;
  while (end < shorter - start && before.at(-1 - end) === after.at(-1 - end)) {
    end++;
  }
  return { start, end };
}

/**
 * A rollout plan with a writing assistant: tasks from buttons or a typed request, a trace of the steps
 * with a stop button, edits written as suggestions that are reviewed one by one (accept, reject, all of
 * them, undo the last decision) and findings that select their text. A local planner with sample data
 * stands where a model would answer.
 */
@Component({
  selector: 'app-rich-text-assistant-block',
  imports: [
    LucideCheck,
    LucideCircle,
    LucideCircleCheck,
    LucideCircleStop,
    LucideLoaderCircle,
    LucideSearch,
    LucideSparkles,
    LucideUndo2,
    LucideX,
    CyrButtonComponent,
    CyrInputTextComponent,
    CyrTextEditorComponent,
  ],
  host: { class: 'block bg-background p-4 text-foreground sm:p-6' },
  template: `
    <div class="mx-auto w-full max-w-4xl min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="min-w-0 flex-1 text-xl font-semibold">Billing page rollout</h2>
        <span
          class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium"
        >
          <svg lucideSparkles size="12" /> Assistant
        </span>
      </div>

      <cyr-text-editor
        class="mt-4 block"
        ariaLabel="Rollout plan"
        editorClass="min-h-[26rem] leading-relaxed [&_[data-active]]:outline-2 [&_[data-active]]:outline-offset-1 [&_[data-active]]:outline-ring"
        [toolbar]="toolbar"
        [readonly]="running()"
        [(value)]="content"
      />

      <section
        aria-labelledby="assistant-title"
        class="mt-4 rounded-xl border border-border bg-card p-4 shadow-sm max-sm:sticky max-sm:bottom-2 max-sm:z-10 max-sm:max-h-[45vh] max-sm:overflow-y-auto max-sm:p-3 max-sm:shadow-lg"
      >
        <h3 id="assistant-title" class="sr-only">Assistant</h3>
        <form class="flex items-end gap-2" novalidate (submit)="ask($event)">
          <cyr-input-text
            class="flex-1"
            fluid
            ariaLabel="Ask the assistant"
            placeholder="Ask for a change, for example “fix the spelling”"
            [debounce]="0"
            [disabled]="running()"
            [(value)]="request"
          />
          @if (running()) {
            <cyr-button outlined (click)="stop()"
              ><svg lucideCircleStop size="16" /> Stop</cyr-button
            >
          } @else {
            <cyr-button type="submit" [disabled]="request().trim().length === 0">Run</cyr-button>
          }
        </form>
        <div
          class="mt-3 flex flex-wrap gap-2 max-sm:-mx-1 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-1 max-sm:pb-1"
          role="group"
          aria-label="Tasks"
        >
          @for (task of tasks; track task.id) {
            <cyr-button
              size="sm"
              outlined
              class="shrink-0"
              [disabled]="running()"
              (click)="run(task)"
              >{{ task.label }}</cyr-button
            >
          }
        </div>
        @if (reply()) {
          <p class="mt-3 text-sm text-muted-foreground">{{ reply() }}</p>
        }

        @if (steps().length > 0) {
          <ol class="mt-3 grid gap-1 text-sm" aria-label="Steps" [class.max-sm:hidden]="!running()">
            @for (step of steps(); track $index) {
              <li
                class="flex items-center gap-2"
                [class.text-muted-foreground]="step.state === 'waiting' || step.state === 'stopped'"
              >
                @switch (step.state) {
                  @case ('running') {
                    <svg lucideLoaderCircle size="14" class="animate-spin" />
                  }
                  @case ('done') {
                    <svg
                      lucideCircleCheck
                      size="14"
                      class="text-emerald-600 dark:text-emerald-400"
                    />
                  }
                  @case ('stopped') {
                    <svg lucideX size="14" />
                  }
                  @default {
                    <svg lucideCircle size="14" />
                  }
                }
                {{ step.label }}{{ step.state === 'stopped' ? ' (stopped)' : '' }}
              </li>
            }
          </ol>
        }
        <p class="sr-only" aria-live="polite">{{ announcement() }}</p>

        @if (current(); as suggestion) {
          <div class="mt-4 border-t border-border pt-4">
            <div class="flex flex-wrap items-center gap-2">
              <p class="flex-1 text-sm font-medium">
                Suggestion {{ total() - suggestions().length + 1 }} of {{ total() }}
              </p>
              <cyr-button
                size="sm"
                variant="ghost"
                [disabled]="history().length === 0"
                (click)="undo()"
              >
                <svg lucideUndo2 size="14" /> Undo
              </cyr-button>
              <cyr-button size="sm" variant="ghost" (click)="settleAll('del')"
                >Reject all</cyr-button
              >
              <cyr-button size="sm" variant="ghost" (click)="settleAll('ins')"
                >Accept all</cyr-button
              >
            </div>
            <dl class="mt-2 grid gap-1 rounded-lg bg-muted/60 p-3 text-sm sm:grid-cols-[auto_1fr]">
              <dt class="text-muted-foreground">Was</dt>
              <dd>
                <del class="bg-red-500/10 text-red-700 dark:text-red-300">{{
                  suggestion.was || '(nothing)'
                }}</del>
              </dd>
              <dt class="text-muted-foreground">Now</dt>
              <dd>
                <ins class="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">{{
                  suggestion.now || '(removed)'
                }}</ins>
              </dd>
            </dl>
            <div class="mt-2 flex justify-end gap-2">
              <cyr-button size="sm" outlined (click)="decide('del')"
                ><svg lucideX size="14" /> Reject</cyr-button
              >
              <cyr-button size="sm" (click)="decide('ins')"
                ><svg lucideCheck size="14" /> Accept</cyr-button
              >
            </div>
          </div>
        } @else if (total() > 0 && !running()) {
          <div class="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <p class="flex-1">Every suggestion is reviewed.</p>
            <cyr-button
              size="sm"
              variant="ghost"
              [disabled]="history().length === 0"
              (click)="undo()"
              ><svg lucideUndo2 size="14" /> Undo the last decision</cyr-button
            >
          </div>
        }

        @if (findings().length > 0) {
          <div class="mt-4 border-t border-border pt-4">
            <p class="text-sm font-medium">{{ findingsTitle() }}</p>
            <ul class="mt-2 grid gap-1">
              @for (finding of findings(); track finding.phrase) {
                <li class="flex items-center gap-2 text-sm">
                  <span class="min-w-0 flex-1"
                    ><span class="font-medium">{{ finding.label }}</span
                    ><span class="ms-1.5 text-muted-foreground">· {{ finding.detail }}</span></span
                  >
                  <cyr-button
                    size="sm"
                    variant="ghost"
                    [ariaLabel]="'Show ' + finding.label + ' in the plan'"
                    (click)="show(finding.phrase)"
                  >
                    <svg lucideSearch size="14" /> Show
                  </cyr-button>
                </li>
              }
            </ul>
          </div>
        }
      </section>
    </div>
  `,
})
export class RichTextAssistantBlock {
  private readonly editor = viewChild.required(CyrTextEditorComponent);
  private readonly timers: ReturnType<typeof setTimeout>[] = [];

  readonly toolbar = [
    ['undo', 'redo'],
    ['heading'],
    ['bold', 'italic', 'underline'],
    ['bulletList', 'orderedList', 'taskList'],
    ['link'],
  ] as const;
  readonly tasks = TASKS;

  readonly content = signal(PLAN);
  readonly request = signal('');
  readonly reply = signal('');
  readonly running = signal(false);
  readonly steps = signal<readonly Step[]>([]);
  /** Decisions that can be undone. They follow the edits made after them, so undoing one keeps those. */
  readonly history = signal<readonly (readonly Passage[])[]>([]);
  /** The content the places in the history belong to. */
  private tracked = '';
  readonly findings = signal<readonly Finding[]>([]);
  readonly findingsTitle = signal('');
  readonly announcement = signal('');
  private sequence = 1;

  readonly suggestions = computed<readonly Suggestion[]>(() => {
    const byId = new Map<string, Suggestion>();
    for (const [, tag, attributes, inner] of this.content().matchAll(SUGGESTION)) {
      const id = idOf(attributes);
      const entry = byId.get(id) ?? { id, was: '', now: '' };
      if (tag === 'del') {
        entry.was = [entry.was, plain(inner)].filter(Boolean).join(' ');
      } else {
        entry.now = [entry.now, plain(inner)].filter(Boolean).join(' · ');
      }
      byId.set(id, entry);
    }
    return [...byId.values()];
  });
  readonly current = computed(() => this.suggestions()[0] ?? null);
  readonly currentId = computed(() => this.current()?.id ?? null);
  /** Suggestions written by the last task, to show the progress of the review. */
  readonly total = signal(0);
  private scrolledTo: string | null = null;

  constructor() {
    effect(() => {
      const id = this.currentId();
      this.content();
      untracked(() => {
        this.follow();
        queueMicrotask(() => this.markActive(id));
      });
    });
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  ask(event: Event): void {
    event.preventDefault();
    const text = this.request().trim();
    const task = TASKS.find((item) => item.keywords.test(text));
    if (task === undefined) {
      this.reply.set(
        'I can fix spelling, tighten the wording, write a summary, add a checklist, or list the open questions and the owners.',
      );
      return;
    }
    this.request.set('');
    this.run(task);
  }

  run(task: Task): void {
    this.clearTimers();
    this.running.set(true);
    this.reply.set('');
    this.findings.set([]);
    this.steps.set(
      task.steps.map((label, index) => ({ label, state: index === 0 ? 'running' : 'waiting' })),
    );
    this.announcement.set(`${task.label}: working`);
    task.steps.forEach((_, index) => {
      this.timers.push(
        setTimeout(
          () => {
            this.steps.update((steps) =>
              steps.map((step, i) => ({
                ...step,
                state: i <= index ? 'done' : i === index + 1 ? 'running' : step.state,
              })),
            );
            if (index === task.steps.length - 1) {
              this.finish(task);
            }
          },
          700 * (index + 1),
        ),
      );
    });
  }

  stop(): void {
    this.clearTimers();
    this.running.set(false);
    this.steps.update((steps) =>
      steps.map((step) => (step.state === 'done' ? step : { ...step, state: 'stopped' })),
    );
    this.reply.set('Stopped. The plan was not changed.');
    this.announcement.set('Stopped');
  }

  decide(keep: 'ins' | 'del'): void {
    const current = this.current();
    if (current === null) {
      return;
    }
    this.review(keep, [current.id]);
    this.announcement.set(keep === 'ins' ? 'Accepted' : 'Rejected');
  }

  settleAll(keep: 'ins' | 'del'): void {
    this.review(
      keep,
      this.suggestions().map((suggestion) => suggestion.id),
    );
    this.announcement.set(keep === 'ins' ? 'All suggestions accepted' : 'All suggestions rejected');
  }

  undo(): void {
    this.follow();
    let decision = this.history().at(-1);
    if (decision === undefined) {
      return;
    }
    while (decision.length > 0) {
      const { at, length, was } = decision[decision.length - 1];
      this.keepLast(decision.slice(0, -1));
      this.write(this.tracked.slice(0, at) + was + this.tracked.slice(at + length));
      decision = this.history().at(-1)!;
    }
    this.history.update((history) => history.slice(0, -1));
    this.announcement.set('Last decision undone');
  }

  private review(keep: 'ins' | 'del', ids: readonly string[]): void {
    this.follow();
    this.history.update((history) => [...history, []]);
    for (const id of ids) {
      const passage = this.write(settle(this.tracked, keep, id));
      this.keepLast([...this.history().at(-1)!, passage]);
    }
  }

  private keepLast(decision: readonly Passage[]): void {
    this.history.update((history) => [...history.slice(0, -1), decision]);
  }

  /** Moves the history with the edits made in the document, without the decisions whose own text they changed. */
  private follow(): void {
    // The outline of the current suggestion is not part of the document.
    const html = this.content().replaceAll(' data-active=""', '');
    if (html !== this.tracked) {
      this.track(html);
      this.history.update((history) => history.filter((decision) => decision.length > 0));
    }
  }

  private write(html: string): Passage {
    const passage = this.track(html);
    this.content.set(html);
    return passage;
  }

  /** Moves the history to a new version of the content and returns what changed in it. */
  private track(html: string): Passage {
    const before = this.tracked;
    const { start, end } = difference(before, html);
    this.history.update((history) =>
      history.map((decision) =>
        decision
          .filter(({ at, length }) => at + length <= start || at >= before.length - end)
          .map((passage) =>
            passage.at + passage.length <= start
              ? passage
              : { ...passage, at: passage.at + html.length - before.length },
          ),
      ),
    );
    this.tracked = html;
    return {
      at: start,
      length: html.length - end - start,
      was: before.slice(start, before.length - end),
    };
  }

  /** Selects the phrase in the document. */
  show(phrase: string): void {
    const root = this.editor().contentElement();
    if (root === null) {
      return;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const index = node.textContent?.indexOf(phrase) ?? -1;
      if (index !== -1) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + phrase.length);
        this.editor().focus();
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        node.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
  }

  // The planner -----------------------------------------------------------------
  // Local and with sample data: this is the part a real model's tool calls replace.

  private finish(task: Task): void {
    this.running.set(false);
    this.history.set([]);
    this.total.set(this.suggestions().length);
    let html = this.content();
    const suggest = (pairs: readonly [string, string][]): void => {
      for (const [find, better] of pairs) {
        html = replaceText(html, find, () => {
          const id = `a${this.sequence++}`;
          return `<del data-suggestion="${id}" ${AUTHOR}>${find}</del><ins data-suggestion="${id}" ${AUTHOR}>${better}</ins>`;
        });
      }
    };
    switch (task.id) {
      case 'spelling':
        suggest(SPELLING);
        break;
      case 'tighten':
        suggest(TIGHTEN);
        break;
      case 'summary': {
        if (plain(html).includes(SUMMARY)) {
          break;
        }
        const id = `a${this.sequence++}`;
        html = `<p><ins data-suggestion="${id}" ${AUTHOR}>${SUMMARY}</ins></p>` + html;
        break;
      }
      case 'checklist': {
        if (plain(html).includes(CHECKLIST[0])) {
          break;
        }
        const id = `a${this.sequence++}`;
        const items = CHECKLIST.map(
          (item) =>
            `<li data-checked="false"><ins data-suggestion="${id}" ${AUTHOR}>${item}</ins></li>`,
        ).join('');
        html += `<h3><ins data-suggestion="${id}" ${AUTHOR}>Checklist</ins></h3><ul data-type="task">${items}</ul>`;
        break;
      }
      case 'questions': {
        const questions = plain(html)
          .split(/(?<=[.?!])\s+/)
          .filter((sentence) => sentence.trim().endsWith('?'))
          .map((sentence) => sentence.trim());
        this.findingsTitle.set(`${questions.length} open questions`);
        this.findings.set(
          questions.map((question, index) => ({
            label: `Question ${index + 1}`,
            detail: question,
            phrase: question,
          })),
        );
        this.reply.set('No changes to the text. Each question links to its place in the plan.');
        this.announcement.set(`${questions.length} open questions found`);
        return;
      }
      case 'owners':
        this.findingsTitle.set(`${OWNERS.length} owners`);
        this.findings.set(OWNERS.filter((owner) => plain(html).includes(owner.phrase)));
        this.reply.set('No changes to the text. Each owner links to the line that names them.');
        this.announcement.set(`${OWNERS.length} owners found`);
        return;
    }
    this.content.set(html);
    const count = this.suggestions().length;
    this.total.set(count);
    const message =
      count === 0
        ? 'Nothing to change for this task.'
        : `${count} ${count === 1 ? 'suggestion' : 'suggestions'} to review below.`;
    this.reply.set(message);
    this.announcement.set(message);
  }

  private clearTimers(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.length = 0;
  }

  private markActive(id: string | null): void {
    const root = this.editor().contentElement();
    root
      ?.querySelectorAll('[data-active]')
      .forEach((element) => element.removeAttribute('data-active'));
    if (id !== null) {
      const marks = root?.querySelectorAll(`[data-suggestion="${id}"]`);
      marks?.forEach((element) => element.setAttribute('data-active', ''));
      if (id !== this.scrolledTo) {
        marks?.[0]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    this.scrolledTo = id;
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
