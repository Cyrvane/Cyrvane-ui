import { Component, computed, inject, model, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrMessageComponent,
  CyrTextareaComponent,
  CyrToastService,
} from '@cyrvane/ui';
import { IMPORT_LIMIT, importThemeCss } from './theme-css';
import { DEFAULT_THEME } from './theme-model';
import { ThemeEditorStore } from './theme-store';

/** Reads the variables of a pasted stylesheet, and says what it took and what it left out before using it. */
@Component({
  selector: 'app-theme-import-dialog',
  imports: [
    TranslocoPipe,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrMessageComponent,
    CyrTextareaComponent,
  ],
  template: `
    <cyr-dialog
      width="min(38rem, 94vw)"
      [header]="'theme.import.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <form class="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm" (submit)="apply($event)">
          <p class="text-muted-foreground">{{ 'theme.import.intro' | transloco }}</p>
          <cyr-textarea
            fluid
            [rows]="10"
            [label]="'theme.import.css' | transloco"
            textareaClass="font-mono text-xs"
            placeholder=":root {&#10;  --primary: oklch(0.55 0.2 260);&#10;}"
            [(value)]="text"
          />
          <div aria-live="polite" class="grid gap-2">
            @if (result(); as read) {
              @if (read.applied === 0) {
                <cyr-message
                  severity="warn"
                  [animate]="false"
                  [text]="
                    (text().length > limit ? 'theme.import.long' : 'theme.import.none') | transloco
                  "
                />
              } @else {
                <p>
                  {{
                    (read.applied === 1 ? 'theme.import.foundOne' : 'theme.import.foundOther')
                      | transloco: { count: read.applied }
                  }}
                </p>
              }
              @for (
                list of [
                  { key: 'unknown', names: names('unknown') },
                  { key: 'invalid', names: names('invalid') },
                ];
                track list.key
              ) {
                @if (list.names.length > 0) {
                  <p class="text-xs text-muted-foreground">
                    {{ 'theme.import.' + list.key | transloco }}
                    <code class="break-words font-mono"
                      >{{ list.names.slice(0, 12).join(', ')
                      }}{{ list.names.length > 12 ? '…' : '' }}</code
                    >
                  </p>
                }
              }
            }
          </div>
          <div class="flex justify-end gap-2">
            <cyr-button variant="outline" (pressed)="visible.set(false)">{{
              'theme.cancel' | transloco
            }}</cyr-button>
            <cyr-button type="submit" [disabled]="(result()?.applied ?? 0) === 0">{{
              'theme.import.action' | transloco
            }}</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>
  `,
})
export class ThemeImportDialogComponent {
  readonly visible = model(false);
  private readonly store = inject(ThemeEditorStore);
  private readonly toasts = inject(CyrToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly limit = IMPORT_LIMIT;
  protected readonly text = signal('');
  /** Read over the library as it comes, since the text describes a whole theme. */
  protected readonly result = computed(() =>
    this.text().trim() === '' ? null : importThemeCss(this.text(), DEFAULT_THEME),
  );

  protected names(reason: 'unknown' | 'invalid'): readonly string[] {
    return (this.result()?.skipped ?? [])
      .filter((item) => item.reason === reason)
      .map((item) => item.name);
  }

  protected apply(event: Event): void {
    event.preventDefault();
    const result = this.result();
    if (result === null || result.applied === 0) {
      return;
    }
    this.store.open(result.theme, this.transloco.translate('theme.import.name'));
    this.toasts.show({ severity: 'success', title: this.transloco.translate('theme.import.done') });
    this.text.set('');
    this.visible.set(false);
  }
}
