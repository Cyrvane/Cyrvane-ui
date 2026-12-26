import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Each look has its colors and shapes in the styles, by name. */
const LOOKS = ['press', 'soft', 'code', 'bold'] as const;

/** Picture of the themes in the home: the same card, side by side, with four looks. It is decorative. */
@Component({
  selector: 'app-theme-looks',
  imports: [TranslocoPipe],
  host: { 'aria-hidden': 'true' },
  template: `
    @for (look of looks; track look) {
      <div class="cell" [class]="'cell--' + look">
        <div class="card">
          <span class="card__title">{{ 'home.themes.sample.team' | transloco }}</span>
          <span class="card__field">ana&#64;example.com</span>
          <span class="card__person">
            <span class="card__avatar">AO</span>
            <span>Ana Ortiz</span>
            <span class="card__tag">{{ 'home.themes.sample.owner' | transloco }}</span>
          </span>
          <span class="card__bar"><span></span></span>
          <span class="card__button">{{ 'home.themes.sample.invite' | transloco }}</span>
        </div>
      </div>
    }
  `,
  styles: `
    /* The cells and lines of the component areas. */
    :host {
      display: grid;
      gap: 1px;
      border: 1px solid var(--site-line);
      background: var(--site-line);
    }

    .cell {
      display: grid;
      align-items: center;
      padding: 2.5rem 1.5rem;
      background: var(--page);
    }

    .card {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      width: 100%;
      max-width: 20rem;
      margin-inline: auto;
      padding: 1.35rem;
      border: var(--edge, 1px) solid var(--line);
      border-radius: var(--round);
      box-shadow: var(--lift, none);
      background: var(--paper);
      color: var(--ink);
      font-family: var(--face);
      font-size: 0.875rem;
      line-height: 1.4;
    }

    .cell--press {
      --page: #f6f0e7;
      --paper: #fdfaf5;
      --ink: #2a1a17;
      --line: #ddd0c3;
      --soft: #f1e9df;
      --main: #7f1d1d;
      --main-ink: #fff;
      --round: 2px;
      --face: 'Playfair Display', Georgia, serif;
    }

    .cell--soft {
      --page: #f4f0fc;
      --paper: #fff;
      --ink: #1d1530;
      --line: #e6e0f3;
      --soft: #f3effb;
      --main: #6d28d9;
      --main-ink: #fff;
      --round: 1.25rem;
      --face: 'Figtree', sans-serif;
      --lift: 0 18px 36px -20px rgb(76 29 149 / 0.4);
    }

    .cell--code {
      --page: #080c0a;
      --paper: #0d1310;
      --ink: #dcefe3;
      --line: #2a3a31;
      --soft: #17211b;
      --main: #4ade80;
      --main-ink: #08210f;
      --round: 0;
      --face: 'JetBrains Mono', monospace;
    }

    .cell--code .card {
      font-size: 0.8rem;
    }

    .cell--bold {
      --page: #fde047;
      --paper: #fff;
      --ink: #111;
      --line: #111;
      --soft: #fee2e2;
      --main: #b91c1c;
      --main-ink: #fff;
      --round: 0;
      --edge: 2px;
      --face: 'Geist', sans-serif;
      --lift: 5px 5px 0 #111;
    }

    .card__title {
      font-size: 1.15em;
      font-weight: 600;
    }

    .card__field,
    .card__button {
      padding: 0.6rem 0.85rem;
      border-radius: calc(var(--round) * 0.65);
    }

    .card__field {
      border: var(--edge, 1px) solid var(--line);
      color: color-mix(in oklab, var(--ink) 75%, var(--paper));
    }

    .card__person {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .card__avatar {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      border-radius: var(--round);
      background: var(--soft);
      font-size: 0.7rem;
      font-weight: 600;
    }

    .card__tag {
      margin-inline-start: auto;
      padding: 0.1rem 0.5rem;
      border-radius: calc(var(--round) * 0.5);
      background: var(--soft);
      color: var(--main);
      font-size: 0.75rem;
      font-weight: 600;
    }

    .card__bar {
      height: 0.4rem;
      overflow: hidden;
      border-radius: var(--round);
      background: var(--soft);
    }

    .card__bar span {
      display: block;
      width: 64%;
      height: 100%;
      border-radius: inherit;
      background: var(--main);
    }

    .card__button {
      background: var(--main);
      color: var(--main-ink);
      font-weight: 600;
      text-align: center;
    }

    /* Two are enough to compare on a phone. */
    @media (max-width: 639px) {
      .cell:nth-child(n + 3) {
        display: none;
      }
    }

    @media (min-width: 640px) {
      :host {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (min-width: 1200px) {
      :host {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .cell {
        min-height: 24rem;
      }
    }
  `,
})
export class ThemeLooksComponent {
  protected readonly looks = LOOKS;
}
