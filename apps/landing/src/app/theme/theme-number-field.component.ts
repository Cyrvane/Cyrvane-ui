import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideRotateCcw } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrInputNumberComponent,
  CyrSliderComponent,
  CyrTooltipDirective,
  type SliderValue,
} from '@cyrvane/ui';
import { THEME_NUMBERS, readNumber, type ThemeNumber } from './theme-model';
import { ThemeEditorStore } from './theme-store';

/** A number of the theme: its slider, the field to type it and the button that brings it back. */
@Component({
  selector: 'app-theme-number-field',
  imports: [
    TranslocoPipe,
    LucideRotateCcw,
    CyrButtonComponent,
    CyrInputNumberComponent,
    CyrSliderComponent,
    CyrTooltipDirective,
  ],
  template: `
    @let name = 'theme.numbers.' + id() + '.name' | transloco;
    <div class="flex items-center justify-between gap-2">
      <span class="text-[0.8125rem] font-medium">{{ name }}</span>
      <div class="flex items-center gap-1.5">
        <cyr-button
          size="icon"
          variant="ghost"
          buttonClass="size-8 text-muted-foreground"
          [class.invisible]="!modified()"
          [disabled]="!modified()"
          [ariaLabel]="'theme.color.reset' | transloco: { name }"
          [cyrTooltip]="'theme.resetValue' | transloco"
          (pressed)="store.setNumber(id(), base())"
        >
          <svg lucideRotateCcw size="14" aria-hidden="true"></svg>
        </cyr-button>
        <div class="w-20">
          <cyr-input-number
            size="sm"
            fluid
            [ariaLabel]="name"
            [min]="limits().min"
            [max]="limits().max"
            [step]="limits().step"
            [maxFractionDigits]="4"
            [allowEmpty]="false"
            [value]="value()"
            (valueChange)="set($event)"
          />
        </div>
        <span class="w-7 font-mono text-[0.6875rem] text-muted-foreground" aria-hidden="true">{{
          limits().unit
        }}</span>
      </div>
    </div>
    <cyr-slider
      class="mt-2"
      [ariaLabel]="name"
      [min]="limits().min"
      [max]="limits().max"
      [step]="limits().step"
      [value]="value()"
      (valueChange)="slide($event)"
    />
    @if (hint()) {
      <p class="mt-2 text-xs text-muted-foreground">
        {{ 'theme.numbers.' + id() + '.hint' | transloco }}
      </p>
    }
  `,
  host: { class: 'block' },
})
export class ThemeNumberFieldComponent {
  readonly id = input.required<ThemeNumber>();
  /** Shows the text that says what the number changes. */
  readonly hint = input(false);

  protected readonly store = inject(ThemeEditorStore);
  protected readonly limits = computed(() => THEME_NUMBERS[this.id()]);
  protected readonly value = computed(() => this.store.theme().numbers[this.id()]);
  protected readonly base = computed(() => this.store.base().numbers[this.id()]);
  protected readonly modified = computed(() => this.value() !== this.base());

  protected set(value: number | null): void {
    const read = readNumber(this.id(), value);
    if (read !== null) {
      this.store.setNumber(this.id(), read);
    }
  }

  protected slide(value: SliderValue): void {
    this.set(typeof value === 'number' ? value : value[0]);
  }
}
