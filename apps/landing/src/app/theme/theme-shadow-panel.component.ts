import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ThemeColorFieldComponent } from './theme-color-field.component';
import { shadowValue } from './theme-css';
import { ThemeNumberFieldComponent } from './theme-number-field.component';
import { ThemeSectionResetComponent } from './theme-section-reset.component';
import { ThemeEditorStore } from './theme-store';

/** One shadow that gives every size: small in cards and buttons, large in menus and dialogs. */
@Component({
  selector: 'app-theme-shadow-panel',
  imports: [
    TranslocoPipe,
    ThemeColorFieldComponent,
    ThemeNumberFieldComponent,
    ThemeSectionResetComponent,
  ],
  template: `
    <div class="grid gap-6">
      <div>
        <p class="mb-3 text-xs text-muted-foreground">{{ 'theme.shadow.hint' | transloco }}</p>
        <div
          class="grid grid-cols-3 gap-5  p-5"
          aria-hidden="true"
          [style.background]="store.colors().background"
        >
          @for (sample of samples(); track sample.size) {
            <div
              class="grid h-14 place-items-center border font-mono text-[0.6875rem]"
              [style.color]="store.colors()['card-foreground']"
              [style.background]="store.colors().card"
              [style.border-color]="store.colors().border"
              [style.border-radius.rem]="store.theme().numbers.radius"
              [style.box-shadow]="sample.value"
            >
              {{ sample.size }}
            </div>
          }
        </div>
      </div>
      <app-theme-color-field
        data-theme-target="shadow"
        variable="--shadow-color"
        [label]="'theme.shadow.color' | transloco"
        [value]="store.theme().shadowColor"
        [base]="store.base().shadowColor"
        [alpha]="false"
        [change]="setColor"
      />
      @for (id of numbers; track id) {
        <app-theme-number-field [id]="id" [attr.data-theme-number]="id" />
      }
      <app-theme-section-reset [numbers]="numbers" [parts]="['shadowColor']" />
    </div>
  `,
  host: { class: 'block' },
})
export class ThemeShadowPanelComponent {
  protected readonly store = inject(ThemeEditorStore);
  protected readonly numbers = [
    'shadowOpacity',
    'shadowBlur',
    'shadowSpread',
    'shadowX',
    'shadowY',
  ] as const;
  protected readonly samples = computed(() =>
    ['sm', 'md', 'xl'].map((size) => ({ size, value: shadowValue(this.store.theme(), size) })),
  );
  protected readonly setColor = (value: string) =>
    this.store.change((theme) => ({ ...theme, shadowColor: value }), 'shadow-color');
}
