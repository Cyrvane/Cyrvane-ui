import { Component, afterNextRender, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrButtonComponent } from '@cyrvane/ui';
import { ThemeFontDialogComponent } from './theme-font-dialog.component';
import { fontCatalogStatus, fontStack, loadFont, loadFontCatalog } from './theme-fonts';
import { DOCUMENT } from '@angular/common';
import { ThemeNumberFieldComponent } from './theme-number-field.component';
import { ThemeSectionResetComponent } from './theme-section-reset.component';
import { ThemeEditorStore } from './theme-store';

type FontField = 'font' | 'mono';

/** The fonts of the theme and the size, weight and spacing of its texts. */
@Component({
  selector: 'app-theme-type-panel',
  imports: [
    TranslocoPipe,
    CyrButtonComponent,
    ThemeFontDialogComponent,
    ThemeNumberFieldComponent,
    ThemeSectionResetComponent,
  ],
  template: `
    <div class="grid gap-6">
      @for (id of fields; track id) {
        <div [attr.data-theme-target]="id">
          <p class="mb-2 text-sm font-medium">
            {{ 'theme.type.' + id | transloco }}
          </p>
          <cyr-button
            fluid
            variant="outline"
            buttonClass="justify-between px-3 font-normal"
            ariaHaspopup="dialog"
            [ariaLabel]="
              ('theme.type.' + id | transloco) +
              ': ' +
              (store.theme()[id] || ('theme.type.system' | transloco))
            "
            (pressed)="open(id)"
          >
            <span class="truncate text-base" [style.font-family]="stack(id)">{{
              store.theme()[id] || ('theme.type.system' | transloco)
            }}</span>
            <span class="text-xs text-muted-foreground">{{
              'theme.fonts.browse' | transloco
            }}</span>
          </cyr-button>
        </div>
      }
      @if (status() === 'failed') {
        <p class="text-xs text-muted-foreground" role="status">
          {{ 'theme.type.failed' | transloco }}
        </p>
      }
      @for (id of numbers; track id) {
        <app-theme-number-field [id]="id" [attr.data-theme-number]="id" />
      }
      <app-theme-section-reset [numbers]="numbers" [parts]="fields" />
    </div>
    <app-theme-font-dialog
      [mono]="field() === 'mono'"
      [current]="store.theme()[field()]"
      [(visible)]="choosing"
      (chosen)="choose($event)"
    />
  `,
  host: { class: 'block' },
})
export class ThemeTypePanelComponent {
  protected readonly store = inject(ThemeEditorStore);
  private readonly document = inject(DOCUMENT);
  protected readonly fields = ['font', 'mono'] as const;
  protected readonly numbers = ['text', 'textXs', 'weight', 'tracking'] as const;
  protected readonly status = fontCatalogStatus;
  protected readonly field = signal<FontField>('font');
  protected readonly choosing = signal(false);

  constructor() {
    afterNextRender(() => void loadFontCatalog());
  }

  protected stack(id: FontField): string {
    return fontStack(this.store.theme()[id], id === 'mono' ? 'mono' : 'sans');
  }

  protected open(id: FontField): void {
    this.field.set(id);
    this.choosing.set(true);
  }

  protected choose(name: string): void {
    const id = this.field();
    void loadFont(this.document, name);
    this.store.change((theme) => ({ ...theme, [id]: name }));
  }
}
