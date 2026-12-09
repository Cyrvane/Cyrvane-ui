import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrButtonComponent } from '@cyrvane/ui';
import { highlightCode } from './code-highlight';

export interface CodeTab {
  label: string;
  language: string;
  code: string;
}

let nextCodeBlockId = 0;

@Component({
  selector: 'app-code-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyrButtonComponent, TranslocoPipe],
  template: `
    <div class="code-block">
      <div class="code-block__bar">
        @if (tabs().length > 0) {
          <div class="code-block__tabs" role="tablist" [attr.aria-label]="'docs.codeTabs' | transloco" (keydown)="onTabsKey($event)">
            @for (tab of tabs(); track tab.label; let index = $index) {
              <button
                type="button"
                role="tab"
                class="code-block__tab"
                [id]="tabId(index)"
                [attr.aria-selected]="index === activeIndex()"
                [attr.aria-controls]="panelId"
                [attr.tabindex]="index === activeIndex() ? 0 : -1"
                (click)="selectTab(index)"
              >
                {{ tab.label }}
              </button>
            }
          </div>
        } @else {
          <span class="code-block__lang">{{ language() }}</span>
        }
        <cyr-button variant="ghost" size="sm" (pressed)="copy()">
          @if (copied()) {
            {{ 'docs.copied' | transloco }}
          } @else {
            {{ 'docs.copy' | transloco }}
          }
        </cyr-button>
      </div>
      <pre
        [id]="panelId"
        [attr.role]="tabs().length > 0 ? 'tabpanel' : null"
        [attr.aria-labelledby]="tabs().length > 0 ? tabId(activeIndex()) : null"
        tabindex="0"
      ><code [innerHTML]="highlighted()"></code></pre>
    </div>
  `,
  styles: `
    :host {
      display: block;
      border: 1px solid var(--site-line);
      border-radius: 1rem;
      padding: 0.25rem;
      background: var(--site-frame);
    }

    .code-block {
      overflow: hidden;
      border: 1px solid var(--site-line);
      border-radius: 0.75rem;
      background: var(--site-card);
      color: var(--site-ink);
    }

    .code-block__bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--site-line);
      padding: 0.5rem 0.75rem;
    }

    .code-block__tabs {
      display: flex;
      gap: 0.25rem;
    }

    .code-block__tab {
      cursor: pointer;
      border: 0;
      border-radius: 0.375rem;
      padding: 0.25rem 0.6rem;
      background: transparent;
      font: inherit;
      font-size: 0.75rem;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    .code-block__tab:hover {
      color: var(--site-ink);
    }

    .code-block__tab[aria-selected='true'] {
      background: var(--site-line);
      color: var(--site-ink);
    }

    .code-block__tab:focus-visible,
    pre:focus-visible {
      outline: 2px solid var(--site-accent);
      outline-offset: 2px;
    }

    .code-block__lang {
      font-size: 0.75rem;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    pre {
      margin: 0;
      max-height: 20rem;
      overflow: auto;
      overscroll-behavior-x: contain;
      padding: 1rem 1.1rem 1.15rem;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      line-height: 1.55;
    }

    code {
      font-family: inherit;
      white-space: pre;
    }

    :host ::ng-deep .tok-keyword {
      color: #b44a37;
    }

    :host ::ng-deep .tok-string {
      color: #0f7b6c;
    }

    :host ::ng-deep .tok-tag {
      color: #5b7a1f;
    }

    :host ::ng-deep .tok-attr {
      color: #6d4ae8;
    }

    :host ::ng-deep .tok-type {
      color: #1d4ed8;
    }

    :host ::ng-deep .tok-comment {
      color: #6b7079;
      font-style: italic;
    }

    :host ::ng-deep .tok-punct {
      color: #6b7280;
    }

    :host ::ng-deep .tok-plain {
      color: var(--site-ink);
    }

    /* Lighter tones of the same hues, with AA contrast on the dark card. */
    :host-context(.dark) ::ng-deep .tok-keyword {
      color: #f09a88;
    }

    :host-context(.dark) ::ng-deep .tok-string {
      color: #5fd0bd;
    }

    :host-context(.dark) ::ng-deep .tok-tag {
      color: #a9cf6a;
    }

    :host-context(.dark) ::ng-deep .tok-attr {
      color: #b7a3ff;
    }

    :host-context(.dark) ::ng-deep .tok-type {
      color: #8fb3ff;
    }

    :host-context(.dark) ::ng-deep .tok-comment {
      color: #9aa1ab;
    }

    :host-context(.dark) ::ng-deep .tok-punct {
      color: #a3a9b3;
    }
  `,
})
export class CodeBlockComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly code = input('');
  readonly language = input('ts');
  /** Several versions of the same example (e.g. HTML and TypeScript) in tabs. */
  readonly tabs = input<readonly CodeTab[]>([]);
  readonly copied = signal(false);
  readonly activeIndex = signal(0);
  readonly panelId = `code-block-${nextCodeBlockId++}`;

  private readonly activeTab = computed(() => this.tabs()[this.activeIndex()] ?? this.tabs()[0]);
  private readonly currentCode = computed(() => this.activeTab()?.code ?? this.code());
  private readonly currentLanguage = computed(() => this.activeTab()?.language ?? this.language());

  readonly highlighted = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(highlightCode(this.currentCode(), this.currentLanguage())),
  );

  tabId(index: number): string {
    return `${this.panelId}-tab-${index}`;
  }

  selectTab(index: number): void {
    this.activeIndex.set(index);
    this.copied.set(false);
  }

  onTabsKey(event: KeyboardEvent): void {
    const count = this.tabs().length;
    let next: number;
    if (event.key === 'ArrowRight') {
      next = (this.activeIndex() + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      next = (this.activeIndex() - 1 + count) % count;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = count - 1;
    } else {
      return;
    }
    event.preventDefault();
    this.selectTab(next);
    const target = event.currentTarget;
    if (target instanceof HTMLElement) {
      target.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
    }
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.currentCode());
    this.copied.set(true);
    window.setTimeout(() => {
      this.copied.set(false);
    }, 1600);
  }
}
