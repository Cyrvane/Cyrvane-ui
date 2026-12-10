import { Component, ElementRef, inject, viewChild } from '@angular/core';

/** Height of one cell of the grid, in pixels. */
const H = 64;
/** Width of one cell: the cells are equilateral triangles pointing left or right. */
const W = (H * Math.sqrt(3)) / 2;
/** The drawing is larger than any hero and centred on it, so the mark always sits in the middle. */
const TILES_ACROSS = 40;
const ROWS = 40;
/** Top-left corner of the mark: the centre of the drawing, on an even column so it lands on the grid. */
const MARK = { col: TILES_ACROSS, row: ROWS / 2 - 1 } as const;
/** How many cells can be turning at once; older ones finish on their own. */
const MAX_FLIPS = 40;

const round = (value: number): number => Math.round(value * 100) / 100;
const triangle = (points: readonly (readonly [number, number])[]): string =>
  'M' + points.map(([x, y]) => `${round(x)} ${round(y)}`).join(' L') + ' Z';

/** A cell pointing right, in a column where every other column is shifted half a cell down. */
const rightCell = (col: number, row: number): string => {
  const x = col * W;
  const y = (row + (col % 2) / 2) * H;
  return triangle([[x, y], [x + W, y + H / 2], [x, y + H]]);
};

/** A cell pointing left, with its tip on the column's left edge. */
const leftCell = (col: number, row: number): string => {
  const x = col * W;
  const tip = (row + (col % 2) / 2 + 1) * H;
  return triangle([[x, tip], [x + W, tip - H / 2], [x + W, tip + H / 2]]);
};

/**
 * The brand pattern: a seamless grid of triangles in four tones, a band of light sweeping across it,
 * and the mark lit up in the middle: three cells of the same grid around an unlit one. With a mouse,
 * every cell the pointer crosses turns over, lights up and turns back. Decorative only.
 */
@Component({
  selector: 'app-brand-grid',
  host: {
    'aria-hidden': 'true',
    '(window:pointermove)': 'flipUnder($event)',
  },
  template: `
    <svg #svg class="grid" xmlns="http://www.w3.org/2000/svg" [attr.width]="width" [attr.height]="height">
      <defs>
        <!-- Two columns of one row: every other column is shifted half a cell. -->
        <pattern id="brand-grid-cells" patternUnits="userSpaceOnUse" [attr.width]="tileWidth" [attr.height]="cellHeight">
          @for (cell of tile; track cell.path) {
            <path [attr.d]="cell.path" [class]="cell.tone" />
          }
        </pattern>
        <pattern id="brand-grid-lit" patternUnits="userSpaceOnUse" [attr.width]="tileWidth" [attr.height]="cellHeight">
          @for (cell of litTile; track cell) {
            <path [attr.d]="cell" class="lit" />
          }
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#brand-grid-cells)" />
      <rect class="wave" width="100%" height="100%" fill="url(#brand-grid-lit)" />
      <g #flips></g>
      <g class="mark">
        @for (piece of mark; track piece.path) {
          <path [attr.d]="piece.path" [style.animation-delay.ms]="piece.delay" />
        }
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      pointer-events: none;
      /*
       * Fades in from the left, so the grid never sits behind the hero text, and fades out at the right
       * and at the bottom instead of being cut off.
       */
      -webkit-mask-image:
        linear-gradient(90deg, transparent 0%, rgb(0 0 0 / 0.55) 16%, #000 30%, #000 80%, transparent 100%),
        linear-gradient(180deg, #000 70%, transparent 100%);
      mask-image:
        linear-gradient(90deg, transparent 0%, rgb(0 0 0 / 0.55) 16%, #000 30%, #000 80%, transparent 100%),
        linear-gradient(180deg, #000 70%, transparent 100%);
      -webkit-mask-composite: source-in;
      mask-composite: intersect;
    }

    .grid {
      position: absolute;
      left: 50%;
      top: 50%;
      display: block;
      transform: translate(-50%, -50%);
    }

    path {
      stroke: color-mix(in oklab, var(--site-paper) 55%, transparent);
      stroke-width: 0.75;
    }

    .t1 { --tone: color-mix(in oklab, var(--site-accent) 3%, var(--site-paper)); }
    .t2 { --tone: color-mix(in oklab, var(--site-accent) 7%, var(--site-paper)); }
    .t3 { --tone: color-mix(in oklab, var(--site-accent) 11%, var(--site-paper)); }
    .t4 { --tone: color-mix(in oklab, var(--site-accent) 15%, var(--site-paper)); }
    .t1, .t2, .t3, .t4 { fill: var(--tone); }
    .lit { fill: color-mix(in oklab, var(--site-accent) 24%, var(--site-paper)); stroke: none; }

    /* A band of light that sweeps across the grid. */
    .wave {
      -webkit-mask-image: linear-gradient(115deg, transparent 40%, #000 50%, transparent 60%);
      mask-image: linear-gradient(115deg, transparent 40%, #000 50%, transparent 60%);
      -webkit-mask-size: 300% 100%;
      mask-size: 300% 100%;
      animation: sweep 9s linear infinite;
    }

    @keyframes sweep {
      from { -webkit-mask-position: 100% 0; mask-position: 100% 0; }
      to { -webkit-mask-position: 0% 0; mask-position: 0% 0; }
    }

    /*
     * A cell under the pointer turns over on its horizontal axis (the cells are symmetric across it, so
     * it lands on the same shape), shows its lit side for a moment and turns back.
     */
    .flip {
      transform-box: fill-box;
      transform-origin: center;
      animation: flip 1500ms cubic-bezier(0.45, 0, 0.25, 1) both;
    }

    @keyframes flip {
      0% { transform: scaleY(1); fill: var(--tone); }
      20% { transform: scaleY(0); fill: var(--tone); }
      20.01% { fill: color-mix(in oklab, var(--site-accent) 38%, var(--site-paper)); }
      40% { transform: scaleY(-1); fill: color-mix(in oklab, var(--site-accent) 38%, var(--site-paper)); }
      70% { transform: scaleY(-1); fill: color-mix(in oklab, var(--site-accent) 38%, var(--site-paper)); }
      85% { transform: scaleY(0); fill: color-mix(in oklab, var(--site-accent) 38%, var(--site-paper)); }
      85.01% { fill: var(--tone); }
      100% { transform: scaleY(1); fill: var(--tone); }
    }

    .mark path {
      fill: var(--site-accent);
      stroke: none;
      animation: light-up 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes light-up {
      from { opacity: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .wave { animation: none; opacity: 0; }
      .mark path { animation: none; }
    }
  `,
})
export class BrandGridComponent {
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly flips = viewChild.required<ElementRef<SVGGElement>>('flips');
  private lastCell = '';
  private readonly reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  protected readonly cellHeight = H;
  protected readonly tileWidth = round(2 * W);
  protected readonly width = round(TILES_ACROSS * 2 * W);
  protected readonly height = ROWS * H;

  /** The repeating tile, with the cells that cross its edges drawn whole: the pattern clips them. */
  protected readonly tile = [
    { tone: 't1', path: triangle([[0, 0], [W, H / 2], [0, H]]) },
    { tone: 't2', path: triangle([[0, 0], [W, -H / 2], [W, H / 2]]) },
    { tone: 't2', path: triangle([[0, H], [W, H / 2], [W, (3 * H) / 2]]) },
    { tone: 't3', path: triangle([[W, -H / 2], [2 * W, 0], [W, H / 2]]) },
    { tone: 't3', path: triangle([[W, H / 2], [2 * W, H], [W, (3 * H) / 2]]) },
    { tone: 't4', path: triangle([[W, H / 2], [2 * W, 0], [2 * W, H]]) },
  ];

  /** Only the right-pointing cells catch the light, so the sweep keeps the triangles visible. */
  protected readonly litTile = [this.tile[0].path, this.tile[3].path, this.tile[4].path];

  /** The mark: three cells lit one after the other around the unlit one in the centre. */
  protected readonly mark = (() => {
    const x = MARK.col * W;
    const y = MARK.row * H;
    return [
      { delay: 300, path: triangle([[x, y], [x + W, y + H / 2], [x, y + H]]) },
      { delay: 420, path: triangle([[x, y + H], [x + W, y + (3 * H) / 2], [x, y + 2 * H]]) },
      { delay: 540, path: triangle([[x + W, y + H / 2], [x + 2 * W, y + H], [x + W, y + (3 * H) / 2]]) },
    ];
  })();

  /** Turns over the cell under a mouse pointer, once each time the pointer enters a new cell. */
  protected flipUnder(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || this.reducedMotion) return;
    const area = this.host.nativeElement.getBoundingClientRect();
    if (event.clientX < area.left || event.clientX > area.right || event.clientY < area.top || event.clientY > area.bottom) {
      this.lastCell = '';
      return;
    }
    const svg = this.svg().nativeElement;
    const origin = svg.getBoundingClientRect();
    const x = event.clientX - origin.left;
    const y = event.clientY - origin.top;

    // Which cell holds the point: inside its column, a right cell narrows towards its tip, and the
    // left cells fill the corners above and below it.
    const col = Math.floor(x / W);
    const across = (x - col * W) / W;
    const along = y / H - (col % 2) / 2;
    const row = Math.floor(along);
    const within = along - row;
    let kind: 'right' | 'left' = 'right';
    let cellRow = row;
    if (within < across / 2) {
      kind = 'left';
      cellRow = row - 1;
    } else if (within > 1 - across / 2) {
      kind = 'left';
    }

    const key = `${kind}${col},${cellRow}`;
    if (key === this.lastCell) return;
    this.lastCell = key;

    const tone = kind === 'right' ? (col % 2 ? 't3' : 't1') : col % 2 ? 't4' : 't2';
    const layer = this.flips().nativeElement;
    if (layer.childElementCount >= MAX_FLIPS) layer.firstElementChild?.remove();
    const cell = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    // Carry the component's style scope, so the flip styles reach this element made outside the template.
    const scope = Array.from(svg.attributes).find((attribute) => attribute.name.startsWith('_ngcontent'));
    if (scope) cell.setAttribute(scope.name, '');
    cell.setAttribute('d', kind === 'right' ? rightCell(col, cellRow) : leftCell(col, cellRow));
    cell.setAttribute('class', `flip ${tone}`);
    cell.addEventListener('animationend', () => cell.remove(), { once: true });
    layer.append(cell);
  }
}
