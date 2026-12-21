import { Directive, ElementRef, InjectionToken, computed, inject, input } from '@angular/core';
import { type CyrCountryCodeFormat, resolveCountryIso2 } from './country-codes';

/** Returns the flag URL for a lowercase ISO-2 code. */
export type CyrCountryFlagSrcResolver = (iso2: string) => string;

/**
 * Source of the flag images. By default they are the files of the package, served by the app from
 * its `flags` folder (`flags/ar.svg`, relative to the base address of the app). It can point
 * anywhere else with a provider:
 * `{ provide: CYR_COUNTRY_FLAG_SRC, useValue: (iso2) => \`/assets/flags/${iso2}.svg\` }`.
 */
export const CYR_COUNTRY_FLAG_SRC = new InjectionToken<CyrCountryFlagSrcResolver>('CYR_COUNTRY_FLAG_SRC', {
  providedIn: 'root',
  factory: () => (iso2: string) => `flags/${iso2}.svg`,
});

/**
 * Renders a country flag on any element.
 * On `<img>` it uses `src`; on other elements (span, i, div…) it uses `background-image`.
 * Accepts ISO-2 (`ar`) or ISO-3 (`arg`); `flagFormat` forces the interpretation.
 * It is decorative unless `flagAlt` is set.
 */
@Directive({
  selector: '[cyrCountryFlag]',
  exportAs: 'cyrCountryFlag',
  host: {
    class:
      'inline-block shrink-0 bg-cover bg-center bg-no-repeat object-cover align-[-0.05em] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]',
    '[class]': 'defaultClass',
    '[attr.data-country]': 'iso2()',
    '[attr.src]': 'isImage ? src() : null',
    '[attr.alt]': 'isImage ? (flagAlt() ?? "") : null',
    '[attr.role]': '!isImage && flagAlt() ? "img" : null',
    '[attr.aria-label]': '!isImage ? (flagAlt() ?? null) : null',
    '[attr.aria-hidden]': '!isImage && !flagAlt() ? "true" : null',
    '[style.background-image]': 'backgroundImage()',
    '[class.invisible]': 'src() === null',
  },
})
export class CyrCountryFlagDirective {
  /** Country code, ISO-2 or ISO-3. */
  readonly cyrCountryFlag = input<string | null | undefined>(undefined);
  readonly flagFormat = input<CyrCountryCodeFormat>('auto');
  /** Alternative text. Without it, the flag is hidden from screen readers. */
  readonly flagAlt = input<string | undefined>(undefined);

  private readonly resolveSrc = inject(CYR_COUNTRY_FLAG_SRC);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isImage = this.host.tagName === 'IMG';
  /**
   * Default size and radius, only if the element does not bring its own:
   * so `class="h-6 w-8"` or `rounded-md` do not compete with the defaults.
   */
  protected readonly defaultClass = [
    /(^|\s)(w|h|size)-/.test(this.host.className) ? '' : 'h-[0.75em] w-[1em]',
    /(^|\s)rounded/.test(this.host.className) ? '' : 'rounded-[2px]',
  ].join(' ').trim();

  readonly iso2 = computed(() => resolveCountryIso2(this.cyrCountryFlag(), this.flagFormat()));
  readonly src = computed(() => {
    const iso2 = this.iso2();
    return iso2 === null ? null : this.resolveSrc(iso2);
  });
  protected readonly backgroundImage = computed(() => {
    const src = this.src();
    if (this.isImage || src === null) {
      return null;
    }
    return `url("${src}")`;
  });
}
