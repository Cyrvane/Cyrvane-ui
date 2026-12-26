import { Component, computed, inject, model } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucideCheck, LucideTriangleAlert } from '@lucide/angular';
import { CyrButtonComponent, CyrDialogComponent, CyrToastService } from '@cyrvane/ui';
import { pairBackground, pairNames, type ContrastResult } from './theme-contrast';
import { ThemeEditorStore } from './theme-store';

/** The contrast of every pair of colors, in light and dark, with the way to each one and the button that corrects them. */
@Component({
  selector: 'app-theme-contrast-dialog',
  imports: [
    TranslocoPipe,
    LucideCheck,
    LucideTriangleAlert,
    CyrButtonComponent,
    CyrDialogComponent,
  ],
  template: `
    <cyr-dialog
      width="min(44rem, 94vw)"
      [header]="'theme.contrast.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <div class="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="min-w-0 flex-1 basis-64 text-muted-foreground" aria-live="polite">
              {{
                failing() === 0
                  ? ('theme.contrast.allPass' | transloco)
                  : ((failing() === 1 ? 'theme.contrast.failOne' : 'theme.contrast.failOther')
                    | transloco: { count: failing() })
              }}
            </p>
            @if (failing() > 0) {
              <cyr-button size="sm" (pressed)="fix()">{{
                'theme.contrast.fix' | transloco
              }}</cyr-button>
            }
          </div>
          <div class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            @for (scheme of schemes; track scheme) {
              <section [attr.aria-labelledby]="'contrast-' + scheme">
                <h3 class="mb-1 text-sm font-semibold" [id]="'contrast-' + scheme">
                  {{ (scheme === 'light' ? 'nav.light' : 'nav.dark') | transloco }}
                </h3>
                <ul class="m-0 grid list-none p-0">
                  @for (item of results()[scheme]; track $index) {
                    <li>
                      <cyr-button
                        fluid
                        variant="ghost"
                        buttonClass="h-auto justify-start gap-2 whitespace-normal px-1.5 py-1.5 text-start text-xs font-normal"
                        (pressed)="show(item)"
                      >
                        <span
                          class="grid h-7 w-8 shrink-0 place-items-center rounded-md border border-border text-sm font-semibold before:content-['Aa']"
                          aria-hidden="true"
                          [style.color]="store.theme().colors[scheme][item.text]"
                          [style.background]="item.swatch"
                        ></span>
                        <span class="min-w-0 flex-1">
                          {{
                            'theme.contrast.pair'
                              | transloco
                                : {
                                    text: ('theme.names.' + item.names.text | transloco),
                                    background:
                                      ('theme.names.' + item.names.background | transloco),
                                  }
                          }}
                        </span>
                        <span
                          class="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums"
                          [class.text-destructive]="!item.passes"
                        >
                          @if (item.passes) {
                            <svg lucideCheck size="13" aria-hidden="true"></svg>
                          } @else {
                            <svg lucideTriangleAlert size="13" aria-hidden="true"></svg>
                          }
                          {{ item.ratio }}:1
                          <span class="sr-only">{{
                            (item.passes ? 'theme.contrast.passes' : 'theme.contrast.fails')
                              | transloco: { minimum: item.minimum }
                          }}</span>
                        </span>
                      </cyr-button>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
          <p class="text-xs text-muted-foreground">{{ 'theme.contrast.rule' | transloco }}</p>
        </div>
      }
    </cyr-dialog>
  `,
})
export class ThemeContrastDialogComponent {
  readonly visible = model(false);
  protected readonly store = inject(ThemeEditorStore);
  private readonly toasts = inject(CyrToastService);
  private readonly transloco = inject(TranslocoService);
  protected readonly schemes = ['light', 'dark'] as const;
  protected readonly failing = computed(() => this.store.failing().length);
  /** The ones to correct first. */
  protected readonly results = computed(() => {
    const of = (scheme: 'light' | 'dark') =>
      this.store
        .contrast()
        .filter((item) => item.scheme === scheme)
        .map((item) => ({
          ...item,
          names: pairNames(item),
          swatch: pairBackground(this.store.theme().colors[scheme], item),
        }))
        .sort((a, b) => Number(a.passes) - Number(b.passes));
    return { light: of('light'), dark: of('dark') };
  });

  protected fix(): void {
    this.store.fixContrast();
    this.toasts.show({
      severity: 'success',
      title: this.transloco.translate('theme.contrast.fixed'),
      action: { label: this.transloco.translate('theme.undo'), run: () => this.store.undo() },
    });
  }

  protected show(item: ContrastResult): void {
    this.visible.set(false);
    this.store.scheme.set(item.scheme);
    this.store.target.set({ kind: 'color', token: item.text });
  }
}
