import { DOCUMENT, Location } from '@angular/common';
import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
} from '@angular/core';
import { cn } from '../utils/cn';
import { CyrI18n } from '../utils/i18n';

/** Entry of the table of contents. */
export interface CyrTocItem {
  id: string;
  label: string;
  /** Heading level: 2 for h2, 3 for h3, and so on. */
  level: number;
}

/** Turns a heading text into an id: lower case, without accents, with dashes. */
export function cyrSlugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    // The previous step leaves single dashes only.
    .replace(/^-|-$/g, '');
}

/**
 * Links to the headings of a page, with the one in view marked (scroll spy). It reads the
 * headings of `container`, or takes `items`; headings without an id get one.
 */
@Component({
  selector: 'cyr-table-of-contents',
  template: `
    <nav [attr.aria-label]="label() ?? texts().tableOfContents.title">
      @if (showTitle()) {
        <p class="m-0 mb-ui-2 text-ui-sm font-semibold text-foreground">{{ label() ?? texts().tableOfContents.title }}</p>
      }
      <ul class="m-0 flex list-none flex-col border-s border-border p-0">
        @for (item of entries(); track item.id) {
          <li>
            <a
              [href]="page() + '#' + item.id"
              [class]="linkClasses(item)"
              [style.padding-inline-start]="indent(item)"
              [attr.aria-current]="item.id === active() ? 'location' : null"
              (click)="go($event, item)"
            >
              {{ item.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  host: { '[class]': 'hostClasses()' },
})
export class CyrTableOfContentsComponent {
  protected readonly texts = inject(CyrI18n).texts;
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Element whose headings are listed. Ignored when `items` is given. */
  readonly container = input<HTMLElement | null>(null);
  /** Entries given by hand, instead of reading the headings. */
  readonly items = input<readonly CyrTocItem[] | undefined>(undefined);
  /** Heading levels to read, such as `[2, 3]`. */
  readonly levels = input<readonly number[]>([2, 3]);
  /** Distance from the top at which a heading counts as current, in pixels (for a fixed header). */
  readonly offset = input(80, { transform: numberAttribute });
  /** Name of the navigation. By default, "On this page". */
  readonly label = input<string | undefined>(undefined);
  readonly showTitle = input(true);
  readonly class = input('');

  /** Address of the page without the hash: with `<base href="/">`, "#id" alone is the home page. */
  protected readonly page = signal(this.readPage());

  private readonly found = signal<readonly CyrTocItem[]>([]);
  protected readonly active = signal<string | null>(null);
  protected readonly entries = computed(() => this.items() ?? this.found());

  private readonly minLevel = computed(() => Math.min(...this.entries().map((item) => item.level), 6));

  private ready = false;
  private stop: (() => void) | undefined;

  protected readonly hostClasses = computed(() => cn('block font-theme text-ui', this.class()));

  constructor() {
    afterNextRender(() => {
      this.ready = true;
      this.scan();
    });
    effect(() => {
      this.container();
      this.levels();
      this.items();
      this.offset();
      if (this.ready) {
        untracked(() => this.scan());
      }
    });
    this.destroyRef.onDestroy(() => this.stop?.());
    // The router can change the address while the contents stay, such as with a new query.
    this.destroyRef.onDestroy(inject(Location).onUrlChange(() => this.page.set(this.readPage())));
  }

  private readPage(): string {
    const location = this.document.location;
    // Two slashes at the start would be read as another site.
    return `${location?.pathname ?? ''}${location?.search ?? ''}`.replace(/^\/{2,}/, '/');
  }

  /** Reads the headings again, for content that changed after the first render. */
  refresh(): void {
    this.scan();
  }

  protected linkClasses(item: CyrTocItem): string {
    const current = item.id === this.active();
    return cn(
      '-ms-px block border-s-2 py-1 pe-ui-2 text-ui-sm no-underline outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
      current ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
    );
  }

  protected indent(item: CyrTocItem): string {
    return `${0.75 + (item.level - this.minLevel()) * 0.75}rem`;
  }

  protected go(event: MouseEvent, item: CyrTocItem): void {
    const target = this.document.getElementById(item.id);
    if (target === null || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    event.preventDefault();
    const reduce = this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Move the focus to the heading too, so keyboard and screen reader users land there.
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
    // The state of the entry belongs to the router: it stays.
    const history = this.document.defaultView?.history;
    history?.replaceState(history.state, '', `${this.readPage()}#${item.id}`);
    this.active.set(item.id);
  }

  private scan(): void {
    this.stop?.();
    const view = this.document.defaultView;
    const given = this.items();
    let headings: HTMLElement[];
    if (given !== undefined) {
      headings = given.map((item) => this.document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    } else {
      const root = this.container();
      if (root === null) {
        this.found.set([]);
        return;
      }
      const selector = this.levels()
        .map((level) => `h${level}`)
        .join(',');
      const used = new Set<string>();
      headings = Array.from(root.querySelectorAll<HTMLElement>(selector));
      this.found.set(
        headings.map((heading) => {
          if (!heading.id) {
            const base = cyrSlugify(heading.textContent ?? '') || 'section';
            let id = base;
            for (let n = 2; used.has(id) || this.document.getElementById(id) !== null; n++) {
              id = `${base}-${n}`;
            }
            heading.id = id;
          }
          used.add(heading.id);
          return { id: heading.id, label: (heading.textContent ?? '').trim(), level: Number(heading.tagName.slice(1)) };
        }),
      );
    }
    if (view === null || headings.length === 0) {
      return;
    }
    // The current heading is the last one above the offset line.
    const update = (): void => {
      const line = this.offset() + 1;
      let current = headings[0].id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) {
          current = heading.id;
        }
      }
      // At the end of the page, the last heading wins even if it cannot reach the line.
      const scroller = this.document.scrollingElement;
      if (scroller && Math.ceil(view.innerHeight + view.scrollY) >= scroller.scrollHeight - 2) {
        const last = headings[headings.length - 1];
        if (last.getBoundingClientRect().top < view.innerHeight) {
          current = last.id;
        }
      }
      this.active.set(current);
    };
    let frame = 0;
    const onScroll = (): void => {
      if (frame === 0) {
        frame = view.requestAnimationFrame(() => {
          frame = 0;
          update();
        });
      }
    };
    view.addEventListener('scroll', onScroll, { passive: true, capture: true });
    view.addEventListener('resize', onScroll);
    update();
    this.stop = () => {
      view.removeEventListener('scroll', onScroll, { capture: true });
      view.removeEventListener('resize', onScroll);
      if (frame !== 0) {
        view.cancelAnimationFrame(frame);
      }
    };
  }
}
