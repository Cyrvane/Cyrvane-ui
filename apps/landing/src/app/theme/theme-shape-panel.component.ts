import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrButtonComponent, cyrStyles, type CyrStyle } from '@cyrvane/ui';
import { STYLE_SHAPES, applyStyle } from './theme-model';
import { ThemeNumberFieldComponent } from './theme-number-field.component';
import { ThemeSectionResetComponent } from './theme-section-reset.component';
import { ThemeEditorStore } from './theme-store';

/** The style preset the theme starts from, and its corners and spacing. */
@Component({
  selector: 'app-theme-shape-panel',
  imports: [
    TranslocoPipe,
    CyrButtonComponent,
    ThemeNumberFieldComponent,
    ThemeSectionResetComponent,
  ],
  template: `
    <div class="grid gap-6">
      <div>
        <p class="text-[0.8125rem] font-medium" id="theme-style">
          {{ 'theme.shape.style' | transloco }}
        </p>
        <p class="mb-3 mt-1 text-xs text-muted-foreground">
          {{ 'theme.shape.styleHint' | transloco }}
        </p>
        <div class="grid grid-cols-2 gap-2" role="group" aria-labelledby="theme-style">
          @for (style of styles; track style) {
            <cyr-button
              fluid
              variant="outline"
              [ariaPressed]="store.theme().style === style"
              [buttonClass]="
                'h-auto justify-start gap-3 px-3 py-2.5 ' +
                (store.theme().style === style ? 'border-primary ring-1 ring-primary' : '')
              "
              (pressed)="apply(style)"
            >
              <span
                class="size-6 shrink-0 border-s-2 border-t-2 border-current"
                aria-hidden="true"
                [style.border-start-start-radius.rem]="shapes[style].radius"
              ></span>
              <span class="grid min-w-0 text-start">
                <span class="truncate capitalize">{{ style }}</span>
                <span class="truncate text-[0.6875rem] font-normal text-muted-foreground">{{
                  shapes[style].font
                }}</span>
              </span>
            </cyr-button>
          }
        </div>
      </div>
      @for (id of numbers; track id) {
        <app-theme-number-field [id]="id" [hint]="true" [attr.data-theme-number]="id" />
      }
      <app-theme-section-reset [numbers]="numbers" [parts]="['style']" />
    </div>
  `,
  host: { class: 'block' },
})
export class ThemeShapePanelComponent {
  protected readonly store = inject(ThemeEditorStore);
  protected readonly styles = cyrStyles;
  protected readonly shapes = STYLE_SHAPES;
  protected readonly numbers = ['radius', 'spacing'] as const;

  protected apply(style: CyrStyle): void {
    this.store.change((theme) => applyStyle(theme, style));
  }
}
