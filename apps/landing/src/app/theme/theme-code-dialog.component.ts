import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, model, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideDownload } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrMessageComponent,
  CyrSelectButtonComponent,
  CyrSelectComponent,
} from '@cyrvane/ui';
import { CodeBlockComponent } from '../shared/code-block/code-block.component';
import { COLOR_FORMATS, type ColorFormat } from './theme-color';
import { themeCss, type ThemeCssOptions } from './theme-css';
import { ThemeEditorStore } from './theme-store';

/** The theme as CSS to paste in the app, in the format and with the variables chosen. */
@Component({
  selector: 'app-theme-code-dialog',
  imports: [
    TranslocoPipe,
    LucideDownload,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrMessageComponent,
    CyrSelectButtonComponent,
    CyrSelectComponent,
    CodeBlockComponent,
  ],
  template: `
    <cyr-dialog
      width="min(44rem, 94vw)"
      [header]="'theme.code.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <div class="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm">
          <p class="text-muted-foreground">
            {{ 'theme.code.intro' | transloco }}
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <cyr-select-button
              size="sm"
              [ariaLabel]="'theme.code.scope' | transloco"
              [allowEmpty]="false"
              [options]="[
                { label: 'theme.code.changes' | transloco, value: 'changes' },
                { label: 'theme.code.all' | transloco, value: 'all' },
              ]"
              [(value)]="scope"
            />
            <div class="w-24">
              <cyr-select
                size="sm"
                fluid
                [ariaLabel]="'theme.color.format' | transloco"
                [options]="formats"
                [(value)]="format"
              />
            </div>
            <cyr-button
              class="ms-auto"
              size="sm"
              variant="outline"
              [disabled]="css() === ''"
              (pressed)="download()"
            >
              <svg lucideDownload size="14" aria-hidden="true"></svg>
              {{ 'theme.code.download' | transloco }}
            </cyr-button>
          </div>
          @if (css() === '') {
            <cyr-message
              severity="info"
              [animate]="false"
              [text]="'theme.code.empty' | transloco"
            />
          } @else {
            <app-code-block language="css" [code]="css()" />
          }
        </div>
      }
    </cyr-dialog>
  `,
})
export class ThemeCodeDialogComponent {
  readonly visible = model(false);
  private readonly store = inject(ThemeEditorStore);
  private readonly document = inject(DOCUMENT);

  protected readonly formats = COLOR_FORMATS;
  protected readonly format = signal<ColorFormat>('oklch');
  protected readonly scope = signal<ThemeCssOptions['scope']>('changes');
  protected readonly css = computed(() =>
    themeCss(this.store.theme(), { format: this.format(), scope: this.scope() }),
  );

  protected download(): void {
    const url = URL.createObjectURL(new Blob([`${this.css()}\n`], { type: 'text/css' }));
    const link = this.document.createElement('a');
    link.href = url;
    link.download = 'theme.css';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
