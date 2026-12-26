import { DOCUMENT, Location } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  LucideChevronDown,
  LucideChevronUp,
  LucideChevronsUpDown,
  LucideCodeXml,
  LucideEllipsis,
  LucideFileInput,
  LucideRedo2,
  LucideRotateCcw,
  LucideSave,
  LucideShare2,
  LucideShieldCheck,
  LucideTriangleAlert,
  LucideUndo2,
} from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrMenuComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrToastService,
  CyrTooltipDirective,
  type CyrMenuItem,
} from '@cyrvane/ui';
import { SiteHeaderComponent } from '../shared/site-header/site-header.component';
import { ThemeCodeDialogComponent } from './theme-code-dialog.component';
import { ThemeColorsPanelComponent } from './theme-colors-panel.component';
import { ThemeContrastDialogComponent } from './theme-contrast-dialog.component';
import { ThemeImportDialogComponent } from './theme-import-dialog.component';
import { ThemeLibraryDialogComponent } from './theme-library-dialog.component';
import { ThemePreviewComponent } from './theme-preview.component';
import { ThemeSaveDialogComponent } from './theme-save-dialog.component';
import { ThemeShadowPanelComponent } from './theme-shadow-panel.component';
import { ThemeShapePanelComponent } from './theme-shape-panel.component';
import { ThemeShareDialogComponent } from './theme-share-dialog.component';
import { readFragment } from './theme-share';
import { ThemeEditorStore, type ThemeTarget } from './theme-store';
import { ThemeTypePanelComponent } from './theme-type-panel.component';

type DialogId = 'library' | 'code' | 'import' | 'share' | 'save' | 'contrast';
type PanelSize = 'closed' | 'half' | 'full';

const NUMBER_TABS: Readonly<Record<string, number>> = {
  text: 1,
  textXs: 1,
  weight: 1,
  tracking: 1,
  radius: 2,
  spacing: 2,
};

/** The theme editor: the controls at one side, a live preview at the other and the CSS to take away. */
@Component({
  selector: 'app-theme-editor-page',
  imports: [
    TranslocoPipe,
    LucideChevronDown,
    LucideChevronUp,
    LucideChevronsUpDown,
    LucideCodeXml,
    LucideEllipsis,
    LucideFileInput,
    LucideRedo2,
    LucideRotateCcw,
    LucideSave,
    LucideShare2,
    LucideShieldCheck,
    LucideTriangleAlert,
    LucideUndo2,
    CyrButtonComponent,
    CyrMenuComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrTooltipDirective,
    SiteHeaderComponent,
    ThemeCodeDialogComponent,
    ThemeColorsPanelComponent,
    ThemeContrastDialogComponent,
    ThemeImportDialogComponent,
    ThemeLibraryDialogComponent,
    ThemePreviewComponent,
    ThemeSaveDialogComponent,
    ThemeShadowPanelComponent,
    ThemeShapePanelComponent,
    ThemeShareDialogComponent,
    ThemeTypePanelComponent,
  ],
  providers: [ThemeEditorStore],
  host: { '(document:keydown)': 'onKeydown($event)' },
  template: `
    <app-site-header [solid]="true" />
    <main class="editor" [attr.data-panel]="panel()">
      <h1 class="sr-only">{{ 'theme.title' | transloco }}</h1>

      <div class="tools" role="group" [attr.aria-label]="'theme.tools' | transloco">
        <cyr-button
          class="tools__name"
          variant="outline"
          ariaHaspopup="dialog"
          buttonClass="w-full justify-between gap-2"
          (pressed)="dialog.set('library')"
        >
          <span class="flex min-w-0 items-center gap-2">
            <span class="flex shrink-0 -space-x-px" aria-hidden="true">
              @for (color of marks(); track $index) {
                <span class="size-3 border border-border" [style.background]="color"></span>
              }
            </span>
            <span class="truncate">{{ title() }}</span>
            @if (store.changed()) {
              <span class="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
              <span class="sr-only">{{ 'theme.changed' | transloco }}</span>
            }
          </span>
          <svg
            lucideChevronsUpDown
            size="14"
            class="shrink-0 text-muted-foreground"
            aria-hidden="true"
          ></svg>
        </cyr-button>
        <cyr-button
          size="icon"
          variant="ghost"
          [disabled]="!store.canUndo()"
          [ariaLabel]="'theme.undo' | transloco"
          [cyrTooltip]="'theme.undo' | transloco"
          (pressed)="store.undo()"
        >
          <svg lucideUndo2 size="16" aria-hidden="true"></svg>
        </cyr-button>
        <cyr-button
          size="icon"
          variant="ghost"
          [disabled]="!store.canRedo()"
          [ariaLabel]="'theme.redo' | transloco"
          [cyrTooltip]="'theme.redo' | transloco"
          (pressed)="store.redo()"
        >
          <svg lucideRedo2 size="16" aria-hidden="true"></svg>
        </cyr-button>
        <span class="tools__wide">
          <cyr-button variant="ghost" [disabled]="!store.changed()" (pressed)="store.reset()">
            <svg lucideRotateCcw size="15" aria-hidden="true"></svg>
            {{ 'theme.reset' | transloco }}
          </cyr-button>
        </span>
        <span class="tools__space"></span>
        <span class="tools__wide">
          <cyr-button
            variant="ghost"
            ariaHaspopup="dialog"
            [ariaLabel]="
              contrastMark() +
              ': ' +
              (failing() === 0
                ? ('theme.contrast.allPass' | transloco)
                : ((failing() === 1 ? 'theme.contrast.failOne' : 'theme.contrast.failOther')
                  | transloco: { count: failing() }))
            "
            buttonClass="px-3"
            (pressed)="dialog.set('contrast')"
          >
            @if (failing() === 0) {
              <svg lucideShieldCheck size="16" aria-hidden="true"></svg>
            } @else {
              <svg lucideTriangleAlert size="16" class="text-destructive" aria-hidden="true"></svg>
            }
            {{ contrastMark() }}
          </cyr-button>
          <cyr-button variant="ghost" ariaHaspopup="dialog" (pressed)="dialog.set('import')">
            <svg lucideFileInput size="15" aria-hidden="true"></svg>
            {{ 'theme.import.open' | transloco }}
          </cyr-button>
          <cyr-button variant="ghost" ariaHaspopup="dialog" (pressed)="dialog.set('share')">
            <svg lucideShare2 size="15" aria-hidden="true"></svg>
            {{ 'theme.share.open' | transloco }}
          </cyr-button>
          <cyr-button variant="ghost" ariaHaspopup="dialog" (pressed)="dialog.set('save')">
            <svg lucideSave size="15" aria-hidden="true"></svg>
            {{ 'theme.save.action' | transloco }}
          </cyr-button>
        </span>
        <span class="tools__narrow">
          <cyr-button
            size="icon"
            variant="ghost"
            ariaHaspopup="menu"
            [ariaLabel]="'theme.more' | transloco"
            (pressed)="more.toggle($event)"
          >
            <svg lucideEllipsis size="18" aria-hidden="true"></svg>
          </cyr-button>
          <cyr-menu #more popup [ariaLabel]="'theme.more' | transloco" [items]="moreItems()" />
        </span>
        <cyr-button
          ariaHaspopup="dialog"
          buttonClass="px-3"
          [ariaLabel]="'theme.code.open' | transloco"
          (pressed)="dialog.set('code')"
        >
          <svg lucideCodeXml size="15" aria-hidden="true"></svg>
          <span class="tools__label">{{ 'theme.code.open' | transloco }}</span>
        </cyr-button>
      </div>

      <section class="panel" [attr.aria-label]="'theme.panel' | transloco">
        <div class="panel__grip">
          <cyr-button
            size="sm"
            variant="ghost"
            [ariaExpanded]="panel() !== 'closed'"
            (pressed)="panel.set(panel() === 'closed' ? 'half' : 'closed')"
          >
            @if (panel() === 'closed') {
              <svg lucideChevronUp size="16" aria-hidden="true"></svg>
            } @else {
              <svg lucideChevronDown size="16" aria-hidden="true"></svg>
            }
            {{ 'theme.panel' | transloco }}
          </cyr-button>
          @if (panel() !== 'closed') {
            <cyr-button
              size="sm"
              variant="ghost"
              (pressed)="panel.set(panel() === 'full' ? 'half' : 'full')"
            >
              {{ (panel() === 'full' ? 'theme.smaller' : 'theme.larger') | transloco }}
            </cyr-button>
          }
        </div>
        <div #scroller class="panel__content">
          <cyr-tabs fluid [ariaLabel]="'theme.panel' | transloco" [(selected)]="tab">
            <cyr-tab [header]="'theme.tabs.colors' | transloco"><app-theme-colors-panel /></cyr-tab>
            <cyr-tab [header]="'theme.tabs.type' | transloco"><app-theme-type-panel /></cyr-tab>
            <cyr-tab [header]="'theme.tabs.shape' | transloco"><app-theme-shape-panel /></cyr-tab>
            <cyr-tab [header]="'theme.tabs.shadow' | transloco"><app-theme-shadow-panel /></cyr-tab>
          </cyr-tabs>
        </div>
      </section>

      <app-theme-preview class="preview" [view]="view()" />
    </main>

    <app-theme-library-dialog
      [visible]="dialog() === 'library'"
      (visibleChange)="setDialog('library', $event)"
    />
    <app-theme-code-dialog
      [visible]="dialog() === 'code'"
      (visibleChange)="setDialog('code', $event)"
    />
    <app-theme-import-dialog
      [visible]="dialog() === 'import'"
      (visibleChange)="setDialog('import', $event)"
    />
    <app-theme-share-dialog
      [visible]="dialog() === 'share'"
      (visibleChange)="setDialog('share', $event)"
    />
    <app-theme-save-dialog
      [visible]="dialog() === 'save'"
      (visibleChange)="setDialog('save', $event)"
    />
    <app-theme-contrast-dialog
      [visible]="dialog() === 'contrast'"
      (visibleChange)="setDialog('contrast', $event)"
    />
    <p class="sr-only" aria-live="polite">{{ status() }}</p>
  `,
  styles: `
    /* The page is as tall as the screen: the controls and the preview scroll on their own. */
    :host {
      /* Near-square controls, like the side menu of the docs. The preview is a page of its own, with the theme. */
      --radius: 0.125rem;
      display: flex;
      flex-direction: column;
      height: 100dvh;
      overflow: hidden;
      background: var(--site-paper);
    }

    .editor {
      flex: 1;
      display: grid;
      grid-template: auto minmax(0, 1fr) minmax(0, 24rem) / minmax(0, 1fr);
      grid-template-areas: 'tools' 'preview' 'panel';
      min-height: 0;
    }

    .editor[data-panel='closed'] {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }

    .editor[data-panel='half'] {
      grid-template-rows: auto minmax(0, 1fr) minmax(0, 46%);
    }

    .editor[data-panel='full'] {
      grid-template-rows: auto 0 minmax(0, 1fr);
    }

    .tools {
      grid-area: tools;
      display: flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.5rem 0.75rem;
      border-bottom: 1px solid var(--site-line);
    }

    .tools__name {
      flex: 1 1 0;
      min-width: 0;
      margin-inline-end: 0.25rem;
    }

    .tools__wide {
      display: none;
      gap: 0.25rem;
    }

    /* On a phone the icon is enough: the room is for the name of the theme. */
    .tools__label {
      display: none;
    }

    .panel {
      grid-area: panel;
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
      border-top: 1px solid var(--site-line);
    }

    .panel__grip {
      display: flex;
      justify-content: space-between;
      padding: 0.25rem 0.5rem;
    }

    .panel__content {
      flex: 1;
      min-height: 0;
      /* Texts only for screen readers are placed from here, not from the page, which must not grow. */
      position: relative;
      overflow: auto;
      overscroll-behavior: contain;
      padding: 0.25rem 1rem 1.5rem;
      scrollbar-gutter: stable;
    }

    .editor[data-panel='closed'] .panel__content {
      display: none;
    }

    .preview {
      grid-area: preview;
      overflow: hidden;
    }

    @media (min-width: 960px) {
      .editor,
      .editor[data-panel] {
        grid-template: auto minmax(0, 1fr) / 25rem minmax(0, 1fr);
        grid-template-areas: 'tools tools' 'panel preview';
      }

      .tools__name {
        flex: 0 0 auto;
        width: 23.5rem;
      }

      .tools__space {
        flex: 1;
      }

      .tools__label {
        display: inline;
      }

      .panel {
        border-top: 0;
        border-inline-end: 1px solid var(--site-line);
      }

      .panel__grip {
        display: none;
      }

      .editor[data-panel='closed'] .panel__content {
        display: block;
      }

      .panel__content {
        padding-top: 0;
      }
    }

    /* Between both, the actions wait in the menu: their names do not fit in every language. */
    @media (min-width: 1200px) {
      .tools__wide {
        display: flex;
      }

      .tools__narrow {
        display: none;
      }
    }
  `,
})
export class ThemeEditorPage {
  /** What the preview shows, from the address (`?view=dashboard`). */
  readonly view = input<string>();

  protected readonly store = inject(ThemeEditorStore);
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly injector = inject(Injector);
  private readonly toasts = inject(CyrToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly colorsPanel = viewChild(ThemeColorsPanelComponent);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  protected readonly tab = signal(0);
  /** Height of the controls on narrow screens, where they sit under the preview. */
  protected readonly panel = signal<PanelSize>('half');
  protected readonly dialog = signal<DialogId | null>(null);
  /** What a screen reader hears after an undo, a redo or a reset. */
  protected readonly status = signal('');
  protected readonly failing = computed(() => this.store.failing().length);
  /** What the contrast button shows, which its accessible name starts with. */
  protected readonly contrastMark = computed(() =>
    this.failing() === 0 ? 'AA' : `AA · ${this.failing()}`,
  );
  protected readonly marks = computed(() => {
    const colors = this.store.colors();
    return [colors.background, colors.primary, colors['chart-2']];
  });
  private readonly texts = signal(0);
  protected readonly title = computed(() => {
    this.texts();
    const name = this.store.name();
    return name.startsWith('preset:')
      ? (this.transloco.translate(`theme.presets.${name.slice(7)}`) as string)
      : name;
  });
  protected readonly moreItems = computed<readonly CyrMenuItem[]>(() => {
    this.texts();
    const item = (key: string, id: DialogId): CyrMenuItem => ({
      label: this.transloco.translate(key),
      command: () => this.dialog.set(id),
    });
    return [
      {
        label: this.transloco.translate('theme.reset'),
        disabled: !this.store.changed(),
        command: () => this.store.reset(),
      },
      { separator: true },
      {
        ...item('theme.contrast.title', 'contrast'),
        ...(this.failing() > 0 ? { badge: String(this.failing()) } : {}),
      },
      item('theme.import.open', 'import'),
      item('theme.share.open', 'share'),
      item('theme.save.action', 'save'),
    ];
  });

  constructor() {
    const subscription = this.transloco.events$.subscribe(() =>
      this.texts.update((value) => value + 1),
    );
    const language = this.transloco.langChanges$.subscribe(() =>
      this.texts.update((value) => value + 1),
    );
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      language.unsubscribe();
    });
    const root = this.document.documentElement;
    inject(DestroyRef).onDestroy(() => {
      root.style.removeProperty('scrollbar-gutter');
      root.style.removeProperty('--radius');
    });
    afterNextRender(() => {
      // The page never scrolls, so the room the site keeps for the scroll bar would be an empty strip.
      root.style.scrollbarGutter = 'auto';
      // The menus and dialogs open outside this element and have its corners too.
      root.style.setProperty('--radius', '0.125rem');
      this.store.load();
      this.openShared();
    });
    effect(() => {
      const target = this.store.target();
      if (target !== null) {
        untracked(() => {
          this.store.target.set(null);
          this.reveal(target);
        });
      }
    });
  }

  protected setDialog(id: DialogId, visible: boolean): void {
    if (visible) {
      this.dialog.set(id);
    } else if (this.dialog() === id) {
      this.dialog.set(null);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (
      event.defaultPrevented ||
      event.altKey ||
      !(event.ctrlKey || event.metaKey) ||
      this.dialog() !== null
    ) {
      return;
    }
    // While a text is being typed the shortcut is the one of the field.
    const target = event.target;
    if (target instanceof HTMLElement && target.matches('input, textarea, [contenteditable]')) {
      return;
    }
    const key = event.key.toLowerCase();
    const redo = (key === 'z' && event.shiftKey) || (key === 'y' && !event.shiftKey);
    if (redo && this.store.canRedo()) {
      event.preventDefault();
      this.store.redo();
      this.say('theme.redone');
    } else if (!redo && key === 'z' && this.store.canUndo()) {
      event.preventDefault();
      this.store.undo();
      this.say('theme.undone');
    }
  }

  /** A theme that came in the link. It opens over the draft, which one undo brings back. */
  private openShared(): void {
    const shared = readFragment(this.document.location.hash);
    if (shared === null) {
      return;
    }
    this.location.replaceState(this.document.location.pathname, this.document.location.search);
    if (shared === 'broken') {
      this.toasts.show({
        severity: 'danger',
        title: this.transloco.translate('theme.share.broken'),
        life: 8000,
      });
      return;
    }
    this.store.open(shared, this.transloco.translate('theme.share.name'));
    this.toasts.show({
      severity: 'info',
      title: this.transloco.translate('theme.share.opened'),
      action: { label: this.transloco.translate('theme.share.back'), run: () => this.store.undo() },
      life: 8000,
    });
  }

  /** Shows the control of a part of the theme and gives it the focus. */
  private reveal(target: ThemeTarget): void {
    const tab =
      target.kind === 'color' ? 0 : target.kind === 'number' ? (NUMBER_TABS[target.id] ?? 3) : 1;
    this.tab.set(tab);
    if (this.panel() === 'closed') {
      this.panel.set('half');
    }
    afterNextRender(
      () => {
        if (target.kind === 'color') {
          this.colorsPanel()?.reveal(target.token);
        }
        // After the group has opened.
        setTimeout(() => {
          const selector =
            target.kind === 'color'
              ? `[data-theme-token="${target.token}"]`
              : target.kind === 'number'
                ? `[data-theme-number="${target.id}"]`
                : `[data-theme-target="${target.kind}"]`;
          const field = this.scroller().nativeElement.querySelector<HTMLElement>(selector);
          field?.scrollIntoView({ block: 'center' });
          field
            ?.querySelector<HTMLElement>('button, input, [tabindex="0"]')
            ?.focus({ preventScroll: true });
        }, 220);
      },
      { injector: this.injector },
    );
  }

  private say(key: string): void {
    this.status.set('');
    setTimeout(() => this.status.set(this.transloco.translate(key)), 50);
  }
}
