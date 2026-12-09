import { Component, DestroyRef, PLATFORM_ID, afterNextRender, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';

type Feature = 'keyboard' | 'reader' | 'aria' | 'focus';

/** One frame of the scripted demo: the key pressed, the state of the select, and what it exposes. */
interface Frame {
  readonly key?: string;
  readonly focused: boolean;
  readonly open: boolean;
  /** Index of the option under the keyboard, or -1. */
  readonly active: number;
  readonly selected: number;
  /** Notes under the demo: what a screen reader says, the ARIA state, or the focus state. */
  readonly notes: readonly string[];
}

const OPTIONS = ['Frost', 'Graphite', 'Slate'];

const f = (frame: Partial<Frame>): Frame => ({ focused: true, open: false, active: -1, selected: 0, notes: [], ...frame });

const SCRIPTS: Record<Feature, readonly Frame[]> = {
  keyboard: [
    f({ focused: false }),
    f({ key: 'Tab' }),
    f({ key: 'ArrowDown', open: true, active: 0 }),
    f({ key: 'ArrowDown', open: true, active: 1 }),
    f({ key: 'ArrowDown', open: true, active: 2 }),
    f({ key: 'Enter', selected: 2 }),
    f({ key: 'ArrowDown', open: true, active: 2, selected: 2 }),
    f({ key: 'Escape', selected: 2 }),
  ],
  reader: [
    f({ focused: false }),
    f({ key: 'Tab', notes: ['“Theme, combobox, Frost”'] }),
    f({ key: 'ArrowDown', open: true, active: 0, notes: ['“expanded”', '“3 options”'] }),
    f({ key: 'ArrowDown', open: true, active: 1, notes: ['“Graphite, 2 of 3”'] }),
    f({ key: 'Enter', selected: 1, notes: ['“Graphite, selected”'] }),
  ],
  aria: [
    f({ notes: ['role="combobox"', 'aria-expanded="false"'] }),
    f({ key: 'ArrowDown', open: true, active: 0, notes: ['aria-expanded="true"', 'aria-activedescendant="opt-1"'] }),
    f({ key: 'ArrowDown', open: true, active: 1, notes: ['aria-activedescendant="opt-2"'] }),
    f({ key: 'Enter', selected: 1, notes: ['aria-selected="true"', 'aria-expanded="false"'] }),
  ],
  focus: [
    f({ key: 'ArrowDown', open: true, active: 0, notes: ['focus · listbox'] }),
    f({ key: 'Tab', open: true, active: 0, notes: ['focus · trapped'] }),
    f({ key: 'Tab', open: true, active: 0, notes: ['focus · trapped'] }),
    f({ key: 'Escape', notes: ['focus · restored to trigger'] }),
  ],
};

const FEATURES: readonly Feature[] = ['keyboard', 'reader', 'aria', 'focus'];

const KEYS: readonly (readonly { id: string; label: string; wide?: number }[])[] = [
  [{ id: 'Tab', label: 'Tab', wide: 1.6 }, ...'QWERTYUIOP'.split('').map((c) => ({ id: c, label: c }))],
  [{ id: 'Caps', label: 'Caps', wide: 1.9 }, ...'ASDFGHJKL'.split('').map((c) => ({ id: c, label: c })), { id: 'Enter', label: 'Enter', wide: 1.7 }],
  [{ id: 'Shift', label: 'Shift', wide: 2.3 }, ...'ZXCVBNM'.split('').map((c) => ({ id: c, label: c })), { id: 'Escape', label: 'Esc', wide: 1.3 }, { id: 'ArrowUp', label: '↑' }],
  [{ id: 'Ctrl', label: 'Ctrl', wide: 1.4 }, { id: 'Alt', label: 'Alt', wide: 1.2 }, { id: 'Space', label: '', wide: 6.4 }, { id: 'ArrowLeft', label: '←' }, { id: 'ArrowDown', label: '↓' }, { id: 'ArrowRight', label: '→' }],
];

const STEP_MS = 1100;
const FEATURE_MS = 9000;

/**
 * Home section on accessibility: four points on the left and, on the right, a scripted select that shows
 * the point in action — the keys pressed, what a screen reader announces, the ARIA state and the focus.
 * The demo is decorative: the text on the left carries the meaning.
 */
@Component({
  selector: 'app-a11y-showcase',
  imports: [TranslocoPipe],
  template: `
    <div class="a11y">
      <div class="a11y__copy">
        <p class="signage">{{ 'home.a11y.label' | transloco }}</p>
        <h2 id="home-a11y">{{ 'home.a11y.title' | transloco }}</h2>
        <p class="a11y__lede">{{ 'home.a11y.lede' | transloco }}</p>

        <ul class="points">
          @for (item of features; track item; let i = $index) {
            <li>
              <button
                type="button"
                class="point"
                [class.is-active]="feature() === item"
                [attr.aria-pressed]="feature() === item"
                (click)="choose(item)"
              >
                <span class="point__index signage">0{{ i + 1 }}</span>
                <span class="point__title">{{ 'home.a11y.' + item + '.title' | transloco }}</span>
                <span class="point__text">{{ 'home.a11y.' + item + '.text' | transloco }}</span>
                @if (feature() === item && playing()) {
                  <span class="point__bar" aria-hidden="true"></span>
                }
              </button>
            </li>
          }
        </ul>
      </div>

      <div class="stage" aria-hidden="true">
        <div class="demo">
          <span class="demo__label">{{ 'home.a11y.demoLabel' | transloco }}</span>
          <span class="anchor">
          <span class="field" [class.is-focused]="frame().focused">
            <span>{{ options[frame().selected] }}</span>
            <svg viewBox="0 0 24 24" [class.is-open]="frame().open"><path d="m6 9 6 6 6-6" /></svg>
          </span>
          @if (frame().open) {
            <span class="list">
              @for (option of options; track option; let i = $index) {
                <span class="option" [class.is-active]="frame().active === i" [class.is-selected]="frame().selected === i">
                  {{ option }}
                  @if (frame().selected === i) {
                    <svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" /></svg>
                  }
                </span>
              }
            </span>
          }
          </span>
        </div>

        <div class="notes">
          @for (note of frame().notes; track note) {
            <span class="note">{{ note }}</span>
          }
        </div>

        <div class="keyboard">
          @for (row of keys; track $index) {
            <div class="row">
              @for (key of row; track key.id) {
                <span class="key" [class.is-down]="frame().key === key.id" [style.flex-grow]="key.wide ?? 1">{{ key.label }}</span>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .a11y {
      display: grid;
      gap: 3rem;
      align-items: start;
    }
    @media (min-width: 960px) {
      .a11y {
        grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
        gap: 4rem;
      }
    }

    .signage {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    h2 {
      margin: 0.7rem 0 0;
      font-family: var(--font-display);
      font-size: clamp(1.6rem, 3vw, 2.15rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      color: var(--site-ink);
    }

    .a11y__lede {
      max-width: 34rem;
      margin: 0.9rem 0 2rem;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--site-muted);
    }

    .points {
      margin: 0;
      padding: 0;
      list-style: none;
      border-top: 1px solid var(--site-line);
    }

    .point {
      position: relative;
      display: grid;
      grid-template-columns: 2.5rem 1fr;
      gap: 0.35rem 0;
      width: 100%;
      padding: 1.1rem 0.25rem 1.2rem;
      border: 0;
      border-bottom: 1px solid var(--site-line);
      background: none;
      text-align: left;
      font: inherit;
      cursor: pointer;
    }
    .point:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }
    .point__index {
      grid-row: span 2;
      padding-top: 0.2rem;
    }
    .point__title {
      font-family: var(--font-title);
      font-size: 1.08rem;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--site-muted);
      transition: color 0.2s;
    }
    .point__text {
      display: grid;
      font-size: 0.92rem;
      line-height: 1.55;
      color: var(--site-muted);
      overflow: hidden;
      max-height: 0;
      opacity: 0;
      transition: max-height 0.4s ease, opacity 0.3s ease;
    }
    .point.is-active .point__title,
    .point:hover .point__title {
      color: var(--site-ink);
    }
    .point.is-active .point__text {
      max-height: 6rem;
      opacity: 1;
    }
    .point__bar {
      position: absolute;
      left: 0;
      bottom: -1px;
      height: 1px;
      width: 100%;
      background: var(--site-ink);
      transform-origin: left;
      animation: progress 9000ms linear both;
    }
    @keyframes progress {
      from {
        transform: scaleX(0);
      }
    }

    .stage {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      min-height: 30rem;
      padding: clamp(1.25rem, 3vw, 2.25rem);
      border: 1px solid var(--site-line);
      background:
        linear-gradient(color-mix(in oklab, var(--site-line) 55%, transparent) 1px, transparent 1px) 0 0 / 28px 28px,
        linear-gradient(90deg, color-mix(in oklab, var(--site-line) 55%, transparent) 1px, transparent 1px) 0 0 / 28px 28px,
        linear-gradient(165deg, var(--site-card), var(--site-frame, var(--site-card)));
    }
    .stage::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at 50% 30%, transparent 20%, var(--site-card) 75%);
      pointer-events: none;
    }
    .stage > * {
      position: relative;
    }

    .demo {
      display: grid;
      gap: 0.45rem;
      width: min(17rem, 100%);
      margin: 1rem auto 0;
      min-height: 15.5rem;
      align-content: start;
    }
    .demo__label {
      font-size: 0.78rem;
      color: var(--site-muted);
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 2.6rem;
      padding: 0 0.85rem;
      border: 1px solid var(--site-line);
      background: var(--site-card);
      color: var(--site-ink);
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .field.is-focused {
      border-color: var(--site-ink);
      box-shadow: 0 0 0 3px color-mix(in oklab, var(--site-ink) 12%, transparent);
    }
    .field svg,
    .option svg {
      width: 1rem;
      height: 1rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .field svg {
      transition: transform 0.2s;
    }
    .field svg.is-open {
      transform: rotate(180deg);
    }
    /* The list floats over the stage, so opening it never moves the layout. */
    .anchor {
      position: relative;
      display: grid;
    }
    .list {
      position: absolute;
      top: calc(100% + 0.4rem);
      left: 0;
      right: 0;
      z-index: 1;
      display: grid;
      padding: 0.3rem;
      border: 1px solid var(--site-line);
      background: var(--site-card);
      box-shadow: 0 18px 30px -22px color-mix(in oklab, var(--site-ink) 50%, transparent);
      animation: drop 0.18s ease-out;
    }
    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
    }
    .option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.45rem 0.6rem;
      font-size: 0.92rem;
      color: var(--site-ink);
      transition: background-color 0.15s;
    }
    .option.is-active {
      background: color-mix(in oklab, var(--site-ink) 8%, transparent);
    }
    .option.is-selected {
      font-weight: 600;
    }

    .notes {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.4rem;
      min-height: 1.75rem;
      margin-top: auto;
    }
    .note {
      padding: 0.3rem 0.6rem;
      border: 1px solid var(--site-line);
      background: var(--site-card);
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--site-ink);
      animation: drop 0.2s ease-out;
    }

    .keyboard {
      display: grid;
      gap: 0.3rem;
    }
    .row {
      display: flex;
      gap: 0.3rem;
    }
    .key {
      flex: 1 1 0;
      display: grid;
      place-items: center;
      min-width: 0;
      height: 2.1rem;
      border: 1px solid var(--site-line);
      border-bottom-width: 2px;
      background: var(--site-card);
      font-family: var(--font-mono);
      font-size: 0.68rem;
      color: var(--site-muted);
      transition: background-color 0.12s, color 0.12s, transform 0.12s;
    }
    .key.is-down {
      background: var(--site-ink);
      border-color: var(--site-ink);
      color: var(--site-card);
      transform: translateY(1px);
    }

    @media (max-width: 560px) {
      .keyboard {
        display: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .point__bar,
      .list,
      .note {
        animation: none;
      }
    }
  `,
})
export class A11yShowcaseComponent {
  protected readonly features = FEATURES;
  protected readonly options = OPTIONS;
  protected readonly keys = KEYS;

  protected readonly feature = signal<Feature>('keyboard');
  private readonly step = signal(0);
  /** False once the visitor picks a point, or when motion is reduced: the demo then stays on that point. */
  protected readonly playing = signal(false);

  protected readonly frame = computed(() => {
    const script = SCRIPTS[this.feature()];
    return script[this.step() % script.length];
  });

  private stepTimer?: ReturnType<typeof setInterval>;
  private featureTimer?: ReturnType<typeof setInterval>;

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    inject(DestroyRef).onDestroy(() => this.stop());
    afterNextRender(() => {
      if (!browser) {
        return;
      }
      this.startSteps();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.playing.set(true);
        this.featureTimer = setInterval(() => this.next(), FEATURE_MS);
      }
    });
  }

  protected choose(feature: Feature): void {
    clearInterval(this.featureTimer);
    this.playing.set(false);
    this.feature.set(feature);
    this.step.set(0);
    this.startSteps();
  }

  private next(): void {
    const index = FEATURES.indexOf(this.feature());
    this.feature.set(FEATURES[(index + 1) % FEATURES.length]);
    this.step.set(0);
  }

  private startSteps(): void {
    clearInterval(this.stepTimer);
    this.stepTimer = setInterval(() => this.step.update((value) => value + 1), STEP_MS);
  }

  private stop(): void {
    clearInterval(this.stepTimer);
    clearInterval(this.featureTimer);
  }
}
