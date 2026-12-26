import { Component, computed, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideRotateCcw } from '@lucide/angular';
import {
  CyrButtonComponent,
  CyrInputColorComponent,
  CyrInputTextComponent,
  CyrTooltipDirective,
} from '@cyrvane/ui';
import { convertColor, formatColor, parseColor, readColor, type ColorFormat } from './theme-color';

/**
 * A color of the theme: the swatch that opens the picker, its name and variable, and the value as text,
 * in any CSS format. A text that is not a color is marked and leaves the theme as it was.
 */
@Component({
  selector: 'app-theme-color-field',
  imports: [
    TranslocoPipe,
    LucideRotateCcw,
    CyrButtonComponent,
    CyrInputColorComponent,
    CyrInputTextComponent,
    CyrTooltipDirective,
  ],
  template: `
    <cyr-input-color
      class="swatch"
      mode="popover"
      appendTo="body"
      format="hexa"
      [showAlpha]="alpha()"
      showEyeDropper
      [ariaLabel]="'theme.color.pick' | transloco: { name: label() }"
      [value]="picker()"
      (valueChange)="pick($event)"
    />
    <div class="w-[6.75rem] min-w-0 shrink-0">
      <span class="block truncate text-[0.8125rem] font-medium leading-tight" [title]="label()">{{
        label()
      }}</span>
      <code
        class="block truncate font-mono text-[0.6875rem] leading-tight text-muted-foreground"
        [title]="variable()"
        >{{ variable() }}</code
      >
    </div>
    <div class="relative min-w-0 flex-1">
      <cyr-input-text
        size="sm"
        fluid
        [inputClass]="modified() ? 'font-mono text-xs pe-8' : 'font-mono text-xs'"
        autocomplete="off"
        [ariaLabel]="'theme.color.value' | transloco: { name: label() }"
        [invalid]="invalid()"
        [value]="text()"
        (valueChange)="type($event)"
        (onBlur)="draft.set(null)"
      />
      @if (modified()) {
        <cyr-button
          class="absolute inset-y-0 end-0.5 my-auto h-7"
          size="icon"
          variant="ghost"
          buttonClass="size-7 text-muted-foreground"
          [ariaLabel]="'theme.color.reset' | transloco: { name: label() }"
          [cyrTooltip]="'theme.resetValue' | transloco"
          (pressed)="reset()"
        >
          <svg lucideRotateCcw size="13" aria-hidden="true"></svg>
        </cyr-button>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    /* Smaller than the field of the library, so that a group fits on the screen. */
    .swatch ::ng-deep button[aria-haspopup='dialog'] {
      width: 2rem;
      height: 2rem;
    }
  `,
})
export class ThemeColorFieldComponent {
  readonly label = input.required<string>();
  /** Name of the CSS variable, with its dashes. */
  readonly variable = input.required<string>();
  readonly value = input.required<string>();
  /** The value that the reset button brings back. */
  readonly base = input.required<string>();
  /** How the value is written. */
  readonly format = input<ColorFormat>('oklch');
  /** Whether the color can be transparent. */
  readonly alpha = input(true);
  readonly change = input.required<(value: string) => void>();

  /** The text while it is being typed; `null` when the field shows the color of the theme. */
  protected readonly draft = signal<string | null>(null);
  protected readonly text = computed(
    () => this.draft() ?? convertColor(this.value(), this.format()),
  );
  protected readonly invalid = computed(() => {
    const draft = this.draft();
    return draft !== null && parseColor(draft) === null;
  });
  /** The picker reads hex with its transparency. */
  protected readonly picker = computed(() => {
    const hex = convertColor(this.value(), 'hex');
    return hex.length === 7 ? `${hex}ff` : hex;
  });
  protected readonly modified = computed(
    () => convertColor(this.value(), 'oklch') !== convertColor(this.base(), 'oklch'),
  );

  protected pick(value: string): void {
    const color = parseColor(value);
    if (color !== null && value.toLowerCase() !== this.picker()) {
      // Written again so that an opaque color does not carry the `ff` of its transparency.
      this.change()(formatColor(color, 'hex'));
    }
  }

  protected type(value: string): void {
    if (value === this.text()) {
      return;
    }
    this.draft.set(value);
    if (parseColor(value) !== null) {
      this.change()(this.accept(value));
    }
  }

  protected reset(): void {
    this.draft.set(null);
    this.change()(this.base());
  }

  private accept(value: string): string {
    const color = parseColor(value);
    return color !== null && !this.alpha() && color.a < 1
      ? formatColor({ ...color, a: 1 })
      : (readColor(value) ?? this.value());
  }
}
