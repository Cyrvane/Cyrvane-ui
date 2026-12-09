import { Component, computed, input, numberAttribute } from '@angular/core';
import { cn } from '../utils/cn';
import { cyrEncodeQr, type CyrQrErrorLevel, type CyrQrMatrix } from './qr-encoder';

/**
 * QR Code of a text or a link, drawn as SVG. It needs no script or service: the encoder is
 * part of the library. The image is named by `label`, or by the text itself.
 */
@Component({
  selector: 'cyr-qr-code',
  template: `
    @if (matrix(); as qr) {
      <svg
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        [attr.aria-label]="label() ?? value()"
        [attr.width]="size()"
        [attr.height]="size()"
        [attr.viewBox]="'0 0 ' + (qr.size + margin() * 2) + ' ' + (qr.size + margin() * 2)"
        shape-rendering="crispEdges"
        class="block max-w-full"
      >
        <rect width="100%" height="100%" [attr.fill]="background()" />
        <path [attr.d]="path()" [attr.fill]="color()" />
      </svg>
    } @else {
      <div
        class="flex items-center justify-center rounded-md border border-dashed border-border p-ui-2 text-center text-ui-xs text-muted-foreground"
        [style.width.px]="size()"
        [style.height.px]="size()"
      >
        {{ tooLongLabel() }}
      </div>
    }
  `,
  host: { '[class]': 'hostClasses()' },
})
export class CyrQrCodeComponent {
  /** Text or link to encode. */
  readonly value = input.required<string>();
  /** Width and height, in pixels. */
  readonly size = input(160, { transform: numberAttribute });
  /** Error correction: L 7%, M 15%, Q 25%, H 30% of the code can be damaged. */
  readonly level = input<CyrQrErrorLevel>('M');
  /** Light border around the code, in modules. Readers need at least 4. */
  readonly margin = input(4, { transform: numberAttribute });
  readonly color = input('#000000');
  readonly background = input('#ffffff');
  /** Accessible name of the image. By default, the encoded text. */
  readonly label = input<string | undefined>(undefined);
  readonly tooLongLabel = input('The text is too long for a QR Code.');
  readonly class = input('');

  protected readonly matrix = computed<CyrQrMatrix | null>(() => {
    try {
      return cyrEncodeQr(this.value(), this.level());
    } catch {
      return null;
    }
  });

  /** One path for every dark module, joined by rows. */
  protected readonly path = computed(() => {
    const qr = this.matrix();
    if (qr === null) {
      return '';
    }
    const offset = this.margin();
    const parts: string[] = [];
    qr.modules.forEach((row, y) => {
      let x = 0;
      while (x < qr.size) {
        if (!row[x]) {
          x++;
          continue;
        }
        const start = x;
        while (x < qr.size && row[x]) {
          x++;
        }
        parts.push(`M${start + offset} ${y + offset}h${x - start}v1h${start - x}z`);
      }
    });
    return parts.join('');
  });

  protected readonly hostClasses = computed(() => cn('inline-block overflow-hidden align-top leading-none', this.class()));
}
