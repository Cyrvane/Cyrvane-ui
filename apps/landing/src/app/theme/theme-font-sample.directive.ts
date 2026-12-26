import { DOCUMENT } from '@angular/common';
import { Directive, effect, inject, input } from '@angular/core';
import { fontStack, loadFontSample, type FontKind } from './theme-fonts';

/** Writes the name of a family with its own font, which is loaded when the name is shown. */
@Directive({
  selector: '[appThemeFontSample]',
  host: { '[style.font-family]': 'stack()' },
})
export class ThemeFontSampleDirective {
  private readonly document = inject(DOCUMENT);
  readonly appThemeFontSample = input.required<string>();
  /** What is written with it, when it is not its name. */
  readonly sampleText = input<string>();
  readonly kind = input<FontKind>('sans');

  constructor() {
    effect(() =>
      loadFontSample(
        this.document,
        this.appThemeFontSample(),
        this.sampleText() ?? this.appThemeFontSample(),
      ),
    );
  }

  protected stack(): string {
    return fontStack(this.appThemeFontSample(), this.kind());
  }
}
