import { Component, computed, inject, model, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucideCopy, LucidePencil, LucideTrash2 } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrConfirmDialogComponent,
  CyrConfirmationService,
  CyrDialogComponent,
  CyrEmptyStateComponent,
  CyrInputTextComponent,
  CyrTabComponent,
  CyrTabsComponent,
  CyrTooltipDirective,
} from '@cyrvane/ui';
import type { Theme } from './theme-model';
import { THEME_PRESETS } from './theme-presets';
import { NAME_LIMIT, ThemeEditorStore, type SavedTheme } from './theme-store';

const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** The ready-made themes and the ones kept in the browser, to open one as the starting point. */
@Component({
  selector: 'app-theme-library-dialog',
  imports: [
    TranslocoPipe,
    LucideCopy,
    LucidePencil,
    LucideTrash2,
    CyrButtonComponent,
    CyrConfirmDialogComponent,
    CyrDialogComponent,
    CyrEmptyStateComponent,
    CyrInputTextComponent,
    CyrTabComponent,
    CyrTabsComponent,
    CyrTooltipDirective,
  ],
  template: `
    <cyr-dialog
      width="min(46rem, 94vw)"
      [header]="'theme.library.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <cyr-tabs
          variant="pills"
          [ariaLabel]="'theme.library.title' | transloco"
          [(selected)]="tab"
        >
          <cyr-tab [header]="'theme.library.ready' | transloco">
            <cyr-input-text
              class="mb-4 block"
              type="search"
              fluid
              [debounce]="0"
              [ariaLabel]="'theme.library.search' | transloco"
              [placeholder]="'theme.library.search' | transloco"
              [(value)]="query"
            />
            <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
              @for (preset of presets(); track preset.id) {
                <li>
                  <cyr-button
                    fluid
                    variant="outline"
                    buttonClass="h-auto justify-start gap-3 whitespace-normal p-3 text-start"
                    (pressed)="open(preset.theme, 'preset:' + preset.id)"
                  >
                    <span
                      class="flex shrink-0 overflow-hidden rounded-md border border-border"
                      aria-hidden="true"
                    >
                      @for (color of swatches(preset.theme); track $index) {
                        <span class="h-9 w-3.5" [style.background]="color"></span>
                      }
                    </span>
                    <span class="grid min-w-0">
                      <span class="truncate font-medium">{{ preset.name }}</span>
                      <span class="truncate text-xs font-normal capitalize text-muted-foreground"
                        >{{ preset.theme.style }} · {{ preset.theme.font }}</span
                      >
                    </span>
                  </cyr-button>
                </li>
              }
            </ul>
            @if (presets().length === 0) {
              <p class="py-8 text-center text-sm text-muted-foreground" role="status">
                {{ 'theme.library.none' | transloco }}
              </p>
            }
          </cyr-tab>
          <cyr-tab
            [header]="
              ('theme.library.yours' | transloco) +
              (store.saved().length > 0 ? ' (' + store.saved().length + ')' : '')
            "
          >
            @if (store.saved().length === 0) {
              <cyr-empty-state
                size="sm"
                icon="star"
                [header]="'theme.library.emptyTitle' | transloco"
                [description]="'theme.library.emptyText' | transloco"
              />
            } @else {
              <ul class="m-0 grid list-none gap-2 p-0">
                @for (item of store.saved(); track item.id) {
                  <li class="flex items-center gap-1">
                    @if (renaming() === item.id) {
                      <form
                        class="flex min-w-0 flex-1 items-center gap-2"
                        (submit)="saveName($event, item)"
                      >
                        <cyr-input-text
                          class="min-w-0 flex-1"
                          fluid
                          autofocus
                          [maxlength]="limit"
                          [ariaLabel]="'theme.save.name' | transloco"
                          [(value)]="newName"
                          (keydown.escape)="cancelName($event)"
                        />
                        <cyr-button type="submit" [disabled]="newName().trim() === ''">{{
                          'theme.save.action' | transloco
                        }}</cyr-button>
                      </form>
                    } @else {
                      <cyr-button
                        class="min-w-0 flex-1"
                        fluid
                        variant="outline"
                        buttonClass="h-auto min-w-0 justify-start gap-3 p-2.5 text-start"
                        (pressed)="open(item.theme, item.name)"
                      >
                        <span
                          class="flex shrink-0 overflow-hidden rounded-md border border-border"
                          aria-hidden="true"
                        >
                          @for (color of swatches(item.theme); track $index) {
                            <span class="h-7 w-3" [style.background]="color"></span>
                          }
                        </span>
                        <span class="truncate">{{ item.name }}</span>
                      </cyr-button>
                      <cyr-button
                        size="icon"
                        variant="ghost"
                        [ariaLabel]="'theme.library.rename' | transloco: { name: item.name }"
                        [cyrTooltip]="'theme.library.renameShort' | transloco"
                        (pressed)="startName(item)"
                      >
                        <svg lucidePencil size="15" aria-hidden="true"></svg>
                      </cyr-button>
                      <cyr-button
                        size="icon"
                        variant="ghost"
                        [ariaLabel]="'theme.library.duplicate' | transloco: { name: item.name }"
                        [cyrTooltip]="'theme.library.duplicateShort' | transloco"
                        (pressed)="duplicate(item)"
                      >
                        <svg lucideCopy size="15" aria-hidden="true"></svg>
                      </cyr-button>
                      <cyr-button
                        size="icon"
                        variant="ghost"
                        [ariaLabel]="'theme.library.remove' | transloco: { name: item.name }"
                        [cyrTooltip]="'theme.library.removeShort' | transloco"
                        (pressed)="remove(item)"
                      >
                        <svg lucideTrash2 size="15" aria-hidden="true"></svg>
                      </cyr-button>
                    }
                  </li>
                }
              </ul>
            }
          </cyr-tab>
        </cyr-tabs>
      }
    </cyr-dialog>
    <cyr-confirm-dialog key="theme-library" />
  `,
})
export class ThemeLibraryDialogComponent {
  readonly visible = model(false);
  protected readonly store = inject(ThemeEditorStore);
  private readonly confirmation = inject(CyrConfirmationService);
  private readonly transloco = inject(TranslocoService);

  protected readonly limit = NAME_LIMIT;
  protected readonly tab = signal(0);
  protected readonly query = signal('');
  protected readonly renaming = signal<string | null>(null);
  protected readonly newName = signal('');
  protected readonly presets = computed(() => {
    // The names are read again each time the dialog opens, in the language of the site.
    const terms = this.visible() ? plain(this.query().trim()) : '';
    return THEME_PRESETS.map((preset) => ({
      ...preset,
      name: this.transloco.translate(`theme.presets.${preset.id}`) as string,
    })).filter((preset) =>
      [preset.name, preset.theme.style, preset.theme.font].some((text) =>
        plain(text).includes(terms),
      ),
    );
  });

  protected swatches({ colors }: Theme): readonly string[] {
    const shown = colors[this.store.scheme()];
    return [shown.background, shown.muted, shown.primary, shown['chart-2'], shown.foreground];
  }

  protected open(theme: Theme, name: string): void {
    this.store.open(theme, name);
    this.visible.set(false);
  }

  protected startName(item: SavedTheme): void {
    this.newName.set(item.name);
    this.renaming.set(item.id);
  }

  protected cancelName(event: Event): void {
    // The Escape of the field is not the one of the dialog.
    event.preventDefault();
    event.stopPropagation();
    this.renaming.set(null);
  }

  protected saveName(event: Event, item: SavedTheme): void {
    event.preventDefault();
    if (this.newName().trim() !== '') {
      this.store.rename(item.id, this.newName());
      this.renaming.set(null);
    }
  }

  protected duplicate(item: SavedTheme): void {
    this.store.duplicate(
      item.id,
      this.transloco.translate('theme.library.copyName', { name: item.name }),
    );
  }

  protected remove(item: SavedTheme): void {
    this.confirmation.confirm({
      key: 'theme-library',
      header: this.transloco.translate('theme.library.removeTitle'),
      message: this.transloco.translate('theme.library.removeText', { name: item.name }),
      acceptLabel: this.transloco.translate('theme.library.removeShort'),
      rejectLabel: this.transloco.translate('theme.cancel'),
      acceptButtonClass:
        'bg-destructive-solid text-destructive-foreground hover:bg-destructive-solid/90',
      accept: () => this.store.remove(item.id),
    });
  }
}
