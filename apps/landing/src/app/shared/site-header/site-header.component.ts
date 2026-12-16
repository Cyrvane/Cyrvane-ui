import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucidePalette, LucideSearch } from '@lucide/angular';
import { CyrToggleSwitchComponent, cyrStyles, type CyrStyle } from '@cyrvane/ui';
import { ColorSchemeService, type ColorScheme } from '../../core/theme/color-scheme.service';
import { ThemeConfigService } from '../../core/theme/theme-config.service';
import { SHOW_BLOCKS } from '../../docs/sections';
import { SiteSearchComponent } from '../site-search/site-search.component';

interface PrimaryTokens {
  color: string;
  foreground: string;
  text: string;
}

interface PrimaryOption {
  id: string;
  light: PrimaryTokens;
  dark: PrimaryTokens;
}

interface SurfaceTokens {
  swatch: string;
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  input: string;
  /** Page background behind the content; `background` when absent. */
  paper?: string;
  /** Background of code blocks; `muted` when absent. */
  code?: string;
  /** Background of demo frames; `secondary` when absent. */
  frame?: string;
}

interface SurfaceOption {
  id: string;
  light: SurfaceTokens;
  dark: SurfaceTokens;
}

@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TranslocoPipe, LucidePalette, LucideSearch, SiteSearchComponent, CyrToggleSwitchComponent],
  template: `
    <header class="site-header" [class.site-header--solid]="solid()">
      <a class="brand" routerLink="/">
        <!-- The mark: four cells of the site's triangle grid, three solid and the centre one empty. -->
        <svg class="brand__mark" viewBox="0 0 21 24" aria-hidden="true">
          <path fill-rule="evenodd" d="M0 0 20.78 12 0 24Z M0 12 10.39 18 10.39 6Z" />
        </svg>
        <span class="brand__name">cyrvane</span>
        <span class="brand__product">UI</span>
      </a>

      <nav class="nav" aria-label="Primary">
        <a routerLink="/installation" routerLinkActive="is-active">{{ 'nav.docs' | transloco }}</a>
        <a routerLink="/components" routerLinkActive="is-active">{{
          'nav.components' | transloco
        }}</a>
        @if (showBlocks) {
          <a routerLink="/blocks" routerLinkActive="is-active">{{ 'nav.blocks' | transloco }}</a>
        }
      </nav>

      <div class="actions">
        <div class="search">
          <button
            type="button"
            class="search__trigger"
            [attr.aria-expanded]="searchOpen()"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            (click)="toggleSearch()"
          >
            <svg lucideSearch size="18" class="trigger__icon" aria-hidden="true"></svg>
            <span class="trigger__label">{{ 'nav.searchLabel' | transloco }}</span>
          </button>
        </div>
        <div class="config" #picker>
          <button
            type="button"
            class="config__trigger"
            [attr.aria-expanded]="open()"
            aria-controls="theme-config"
            (click)="toggleTheme()"
          >
            <svg lucidePalette size="18" class="trigger__icon" aria-hidden="true"></svg>
            <span class="trigger__label">{{ 'nav.theme' | transloco }}</span>
            <svg class="trigger__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          @if (open()) {
            <div
              class="config__panel"
              id="theme-config"
              role="dialog"
              [attr.aria-label]="'nav.theme' | transloco"
            >
              <p class="config__label">{{ 'nav.colorScheme' | transloco }}</p>
              <div class="config__segment" role="group" [attr.aria-label]="'nav.colorScheme' | transloco">
                <button
                  type="button"
                  [class.is-selected]="colorScheme.scheme() !== 'dark'"
                  [attr.aria-pressed]="colorScheme.scheme() !== 'dark'"
                  (click)="setScheme('light')"
                >
                  {{ 'nav.light' | transloco }}
                </button>
                <button
                  type="button"
                  [class.is-selected]="colorScheme.scheme() === 'dark'"
                  [attr.aria-pressed]="colorScheme.scheme() === 'dark'"
                  (click)="setScheme('dark')"
                >
                  {{ 'nav.dark' | transloco }}
                </button>
              </div>
              <p class="config__label">{{ 'nav.language' | transloco }}</p>
              <div class="config__segment" role="group" [attr.aria-label]="'nav.language' | transloco">
                <button
                  type="button"
                  lang="en"
                  [class.is-selected]="lang() === 'en'"
                  [attr.aria-pressed]="lang() === 'en'"
                  (click)="setLang('en')"
                >
                  English
                </button>
                <button
                  type="button"
                  lang="es"
                  [class.is-selected]="lang() === 'es'"
                  [attr.aria-pressed]="lang() === 'es'"
                  (click)="setLang('es')"
                >
                  Español
                </button>
              </div>
              <p class="config__label">{{ 'nav.primary' | transloco }}</p>
              <div
                class="config__swatches"
                role="listbox"
                [attr.aria-label]="'nav.primary' | transloco"
              >
                @for (option of primaryOptions; track option.id) {
                  <button
                    type="button"
                    role="option"
                    class="config__swatch"
                    [class.is-selected]="theme.primary() === option.id"
                    [attr.aria-selected]="theme.primary() === option.id"
                    [attr.aria-label]="option.id"
                    [style.background]="
                      colorScheme.scheme() === 'dark' ? option.dark.color : option.light.color
                    "
                    (click)="applyPrimary(option)"
                  ></button>
                }
              </div>
              <p class="config__label">{{ 'nav.surface' | transloco }}</p>
              <div
                class="config__swatches"
                role="listbox"
                [attr.aria-label]="'nav.surface' | transloco"
              >
                @for (option of surfaceOptions; track option.id) {
                  <button
                    type="button"
                    role="option"
                    class="config__swatch"
                    [class.is-selected]="theme.surface() === option.id"
                    [attr.aria-selected]="theme.surface() === option.id"
                    [attr.aria-label]="option.id"
                    [style.background]="
                      colorScheme.scheme() === 'dark' ? option.dark.swatch : option.light.swatch
                    "
                    (click)="applySurface(option)"
                  ></button>
                }
              </div>
              <p class="config__label">{{ 'nav.style' | transloco }}</p>
              <div
                class="config__themes"
                role="listbox"
                [attr.aria-label]="'nav.style' | transloco"
                (pointerleave)="styleHover.set(null)"
                (focusout)="styleHover.set(null)"
              >
                @if (styleHover(); as box) {
                  <span
                    class="config__glide"
                    aria-hidden="true"
                    [style.transform]="'translate(' + box.x + 'px, ' + box.y + 'px)'"
                    [style.width.px]="box.w"
                    [style.height.px]="box.h"
                  ></span>
                }
                @for (name of styleOptions; track name) {
                  <button
                    type="button"
                    role="option"
                    class="config__theme"
                    (pointerenter)="trackStyle($event)"
                    (focusin)="trackStyle($event)"
                    [class.is-selected]="theme.style() === name"
                    [attr.aria-selected]="theme.style() === name"
                    (click)="applyStyle(name)"
                  >
                    {{ name }}
                  </button>
                }
              </div>
              <div class="config__option">
                <cyr-toggle-switch
                  size="sm"
                  [label]="'nav.ripple' | transloco"
                  [value]="theme.ripple()"
                  (valueChange)="theme.setRipple($event)"
                />
              </div>
            </div>
          }
        </div>
        <!-- Lucide has no brand marks, so these two are drawn here. -->
        <a class="external" [href]="githubUrl" aria-label="GitHub">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.15c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
            />
          </svg>
        </a>
        <a class="external" [href]="npmUrl" aria-label="npm">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 3h18v18H3V3Zm3 3v12h6V9h3v9h3V6H6Z" />
          </svg>
        </a>
        <!-- What a page adds at the end of the header, such as the button that opens the docs menu on phones. -->
        <ng-content select="[siteHeaderEnd]" />
        <!--
        <a routerLink="/installation">
          <cyr-button size="sm">{{ 'nav.getStarted' | transloco }}</cyr-button> //
        </a>
        -->
      </div>
    </header>
    @if (searchOpen()) {
      <app-site-search (dismissed)="searchOpen.set(false)" />
    }
  `,
  styles: `
    .site-header {
      position: sticky;
      top: 0;
      /* Above the overlays of the demos (z-50), below the dialogs, which use the top layer. */
      z-index: 60;
      display: flex;
      align-items: center;
      gap: 1.5rem;
      /* Content lines up with the edges of the window, the same on every page. */
      padding: 0.85rem 1.25rem;
      backdrop-filter: blur(14px);
      background: color-mix(in oklab, var(--site-paper) 82%, transparent);
      border-bottom: 1px solid transparent;
    }

    .site-header--solid {
      border-bottom-color: var(--site-line);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      text-decoration: none;
      color: var(--site-ink);
    }

    .brand__mark {
      width: 0.95rem;
      height: 1.1rem;
      fill: currentColor;
    }

    .brand__name {
      font-family: var(--font-display);
      font-size: 0.95rem;
      font-weight: 400;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .brand__product {
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 500;
      letter-spacing: 0.2em;
      color: var(--site-muted);
    }

    .nav {
      display: none;
      gap: 1.25rem;
      margin-left: 0.5rem;
    }

    .nav a {
      text-decoration: none;
      color: var(--site-muted);
      font-size: 0.92rem;
      font-weight: 500;
    }

    .nav a.is-active,
    .nav a:hover {
      color: var(--site-ink);
    }

    .actions {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      margin-left: auto;
    }

    .actions a {
      text-decoration: none;
    }

    .scheme {
      position: relative;
    }

    .scheme__trigger {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.1rem;
      height: 2.1rem;
      border: 0;
      border-radius: 0.55rem;
      background: transparent;
      color: var(--site-ink);
      cursor: pointer;
    }

    .scheme__trigger svg {
      width: 1.15rem;
      height: 1.15rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .scheme__trigger:hover {
      background: color-mix(in oklab, var(--site-ink) 8%, transparent);
    }

    .nav-tip {
      position: absolute;
      top: calc(100% + 0.55rem);
      left: 50%;
      z-index: 80;
      transform: translateX(-50%);
      display: none;
      padding: 0.35rem 0.6rem;
      border-radius: 0.45rem;
      background: var(--site-ink);
      color: var(--site-paper);
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      pointer-events: none;
    }

    .nav-tip::before {
      content: '';
      position: absolute;
      top: -0.28rem;
      left: 50%;
      width: 0.55rem;
      height: 0.55rem;
      transform: translateX(-50%) rotate(45deg);
      background: var(--site-ink);
    }

    .search__trigger:hover .nav-tip,
    .search__trigger:focus-visible .nav-tip,
    .scheme__trigger:hover .nav-tip,
    .scheme__trigger:focus-visible .nav-tip,
    .config__trigger:hover .nav-tip,
    .config__trigger:focus-visible .nav-tip,
    .lang__trigger:hover .nav-tip,
    .lang__trigger:focus-visible .nav-tip {
      display: block;
    }

    .search__trigger[aria-expanded='true']:hover .nav-tip,
    .search__trigger[aria-expanded='true']:focus-visible .nav-tip,
    .scheme__trigger[aria-expanded='true']:hover .nav-tip,
    .scheme__trigger[aria-expanded='true']:focus-visible .nav-tip,
    .config__trigger[aria-expanded='true']:hover .nav-tip,
    .config__trigger[aria-expanded='true']:focus-visible .nav-tip,
    .lang__trigger[aria-expanded='true']:hover .nav-tip,
    .lang__trigger[aria-expanded='true']:focus-visible .nav-tip {
      display: none;
    }

    .search {
      position: relative;
    }

    /* Search and Theme are text triggers, like the nav links; GitHub and npm share their look. */
    .search__trigger,
    .config__trigger,
    .external {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      height: 2.1rem;
      padding: 0 0.6rem;
      border: 0;
      background: transparent;
      font: inherit;
      font-size: 0.92rem;
      font-weight: 500;
      color: var(--site-muted);
      cursor: pointer;
    }

    .search__trigger:hover,
    .search__trigger[aria-expanded='true'],
    .config__trigger:hover,
    .config__trigger[aria-expanded='true'],
    .external:hover {
      color: var(--site-ink);
    }

    .search__trigger:focus-visible,
    .config__trigger:focus-visible,
    .external:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }

    /* The repository and package links: icons, from the small breakpoint up. */
    .external {
      display: none;
      padding: 0 0.475rem;
    }

    .external svg {
      width: 1.15rem;
      height: 1.15rem;
      fill: currentColor;
    }

    @media (min-width: 640px) {
      .external {
        display: inline-flex;
      }
    }

    .config {
      position: relative;
    }

    .config__trigger .trigger__chevron {
      width: 0.9rem;
      height: 0.9rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      transition: transform 0.2s;
    }

    .config__trigger[aria-expanded='true'] .trigger__chevron {
      transform: rotate(180deg);
    }

    .config__segment {
      display: grid;
      grid-template-columns: 1fr 1fr;
      border: 1px solid var(--site-line);
    }

    .config__segment button {
      height: 2rem;
      border: 0;
      background: transparent;
      font: inherit;
      font-size: 0.85rem;
      color: var(--site-muted);
      cursor: pointer;
    }

    .config__segment button + button {
      border-left: 1px solid var(--site-line);
    }

    .config__segment button:hover {
      color: var(--site-ink);
    }

    .config__segment button.is-selected {
      background: var(--site-ink);
      color: var(--site-card);
    }

    .config__segment button:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .config__panel {
      position: absolute;
      top: calc(100% + 0.55rem);
      right: 0;
      z-index: 70;
      width: 19.5rem;
      padding: 0.95rem 0.9rem 1rem;
      border: 1px solid var(--site-line);
      background: #ffffff;
      color: var(--site-ink);
      box-shadow: 0 18px 42px color-mix(in oklab, var(--site-ink) 14%, transparent);
    }

    :host-context(.dark) .config__panel {
      background: var(--site-card);
    }

    .config__label {
      margin: 1rem 0 0.5rem;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--site-muted);
    }

    .config__label:first-child {
      margin-top: 0;
    }

    .config__swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .config__swatch {
      width: 1.35rem;
      height: 1.35rem;
      border: 0;
      border-radius: 999px;
      padding: 0;
      cursor: pointer;
      box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--site-ink) 14%, transparent);
    }

    .config__swatch.is-selected {
      box-shadow:
        0 0 0 2px #ffffff,
        0 0 0 3.5px var(--site-ink);
    }

    :host-context(.dark) .config__swatch.is-selected {
      box-shadow:
        0 0 0 2px var(--site-card),
        0 0 0 3.5px var(--site-ink);
    }

    /* Grid of cells with shared hairlines, like the component catalog. */
    .config__themes {
      position: relative;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding: 0 1px 1px 0;
    }

    .config__theme {
      margin: 0 -1px -1px 0;
      border: 1px solid var(--site-line);
      border-radius: 0;
      background: transparent;
      color: var(--site-muted);
      font: inherit;
      font-size: 0.78rem;
      line-height: 1.2;
      padding: 0.6rem 0.2rem;
      text-transform: capitalize;
      cursor: pointer;
      transition: color 0.2s;
    }

    .config__theme:hover {
      color: var(--site-ink);
    }

    .config__theme:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }

    .config__theme.is-selected {
      background: var(--site-card);
      color: var(--site-ink);
      font-weight: 500;
    }

    /* Frame that glides from cell to cell after the pointer or focus, as in the catalog. */
    .config__glide {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1;
      border: 1px solid color-mix(in oklab, var(--site-ink) 55%, transparent);
      pointer-events: none;
      animation: config-glide-in 0.2s ease-out;
      transition:
        transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
        height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes config-glide-in {
      from {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .config__glide {
        transition: none;
      }
    }

    .config__option {
      margin-top: 0.95rem;
      padding-top: 0.85rem;
      border-top: 1px solid var(--site-line);
      font-size: 0.92rem;
    }

    .lang {
      position: relative;
    }

    .lang__trigger {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.1rem;
      height: 2.1rem;
      border: 0;
      border-radius: 0.55rem;
      background: transparent;
      color: var(--site-ink);
      cursor: pointer;
    }

    .lang__trigger svg {
      width: 1.35rem;
      height: 1.35rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .lang__trigger:hover,
    .lang__trigger[aria-expanded='true'] {
      background: color-mix(in oklab, var(--site-ink) 8%, transparent);
    }

    .lang__code {
      position: absolute;
      padding: 0.05rem 0.08rem;
      margin-left: 0.05rem;
      border-radius: 0.15rem;
      background: var(--site-paper);
      font-size: 0.52rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      line-height: 1;
    }

    .lang__menu {
      position: absolute;
      top: calc(100% + 0.55rem);
      right: 0;
      z-index: 70;
      display: grid;
      min-width: 9rem;
      padding: 0.35rem;
      border: 1px solid var(--site-line);
      border-radius: 0.75rem;
      background: var(--site-paper);
      box-shadow: 0 18px 42px color-mix(in oklab, var(--site-ink) 14%, transparent);
    }

    .lang__option {
      border: 0;
      border-radius: 0.45rem;
      background: transparent;
      color: var(--site-ink);
      font: inherit;
      font-size: 0.85rem;
      text-align: left;
      padding: 0.45rem 0.6rem;
      cursor: pointer;
    }

    .lang__option:hover,
    .lang__option.is-selected {
      background: var(--site-card);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    /* Icons stand for Search and Theme only on phones, where the header has room for little else. */
    .trigger__icon {
      display: none;
    }

    @media (max-width: 479px) {
      .site-header {
        gap: 0.75rem;
        padding-inline: 1rem;
      }

      .search__trigger,
      .config__trigger {
        padding: 0 0.55rem;
      }

      .trigger__icon {
        display: block;
      }

      .trigger__chevron {
        display: none;
      }

      /* Still the name of the button for screen readers. */
      .trigger__label {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
    }

    /* The narrowest phones: the mark and the name of the brand, without the product label. */
    @media (max-width: 359px) {
      .brand__product {
        display: none;
      }

      .actions {
        gap: 0;
      }
    }

    @media (min-width: 768px) {
      .site-header {
        padding-inline: 1.75rem;
      }

      .nav {
        display: flex;
      }
    }
  `,
})
export class SiteHeaderComponent {
  readonly solid = input(false);
  /** The Blocks link shows only while the blocks are public; see SHOW_BLOCKS. */
  protected readonly showBlocks = SHOW_BLOCKS;
  protected readonly githubUrl = 'https://github.com/Cyrvane/Cyrvane-ui';
  protected readonly npmUrl = 'https://www.npmjs.com/package/@cyrvane/ui';
  readonly styleOptions = cyrStyles;
  /** Box of the style cell under the pointer or focus; null hides the gliding frame. */
  readonly styleHover = signal<{ x: number; y: number; w: number; h: number } | null>(null);

  trackStyle(event: Event): void {
    const cell = event.currentTarget as HTMLElement;
    this.styleHover.set({ x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight });
  }
  readonly primaryOptions: PrimaryOption[] = [
    {
      id: 'noir',
      light: {
        color: 'oklch(0.22 0.008 230)',
        foreground: 'oklch(0.985 0.002 220)',
        text: 'oklch(0.42 0.05 235)',
      },
      dark: {
        color: 'oklch(0.93 0.004 220)',
        foreground: 'oklch(0.2 0.006 230)',
        text: 'oklch(0.8 0.05 220)',
      },
    },
    {
      id: 'emerald',
      light: {
        color: '#059669',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.12 163)',
      },
      dark: {
        color: '#34d399',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.78 0.12 163)',
      },
    },
    {
      id: 'green',
      light: {
        color: '#16a34a',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.14 149)',
      },
      dark: {
        color: '#4ade80',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.8 0.16 149)',
      },
    },
    {
      id: 'lime',
      light: {
        color: '#65a30d',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.42 0.12 119)',
      },
      dark: {
        color: '#a3e635',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.84 0.18 119)',
      },
    },
    {
      id: 'orange',
      light: {
        color: '#EA580E',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.48 0.16 41)',
      },
      dark: {
        color: '#FF8904',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.8 0.14 55)',
      },
    },
    {
      id: 'amber',
      light: {
        color: '#d97706',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.48 0.13 58)',
      },
      dark: {
        color: '#fbbf24',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.84 0.14 75)',
      },
    },
    {
      id: 'yellow',
      light: {
        color: '#ca8a04',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.45 0.11 76)',
      },
      dark: {
        color: '#facc15',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.88 0.14 90)',
      },
    },
    {
      id: 'teal',
      light: {
        color: '#0d9488',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.09 184)',
      },
      dark: {
        color: '#2dd4bf',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.8 0.12 184)',
      },
    },
    {
      id: 'cyan',
      light: {
        color: '#0891b2',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.1 205)',
      },
      dark: {
        color: '#22d3ee',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.8 0.12 210)',
      },
    },
    {
      id: 'sky',
      light: {
        color: '#0284c7',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.12 237)',
      },
      dark: {
        color: '#38bdf8',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.78 0.12 232)',
      },
    },
    {
      id: 'blue',
      light: {
        color: '#2563eb',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.18 262)',
      },
      dark: {
        color: '#60a5fa',
        foreground: 'oklch(0.205 0 0)',
        text: 'oklch(0.78 0.12 254)',
      },
    },
    {
      id: 'indigo',
      light: {
        color: '#4f46e5',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.18 277)',
      },
      dark: {
        color: '#818cf8',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.78 0.14 277)',
      },
    },
    {
      id: 'violet',
      light: {
        color: '#7c3aed',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.2 293)',
      },
      dark: {
        color: '#a78bfa',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.8 0.14 293)',
      },
    },
    {
      id: 'purple',
      light: {
        color: '#9333ea',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.2 304)',
      },
      dark: {
        color: '#c084fc',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.8 0.14 305)',
      },
    },
    {
      id: 'fuchsia',
      light: {
        color: '#c026d3',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.2 322)',
      },
      dark: {
        color: '#e879f9',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.82 0.16 322)',
      },
    },
    {
      id: 'pink',
      light: {
        color: '#db2777',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.18 0)',
      },
      dark: {
        color: '#f472b6',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.82 0.14 350)',
      },
    },
    {
      id: 'rose',
      light: {
        color: '#e11d48',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.18 17)',
      },
      dark: {
        color: '#fb7185',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.82 0.14 13)',
      },
    },
    {
      id: 'red',
      light: {
        color: '#dc2626',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.45 0.18 27)',
      },
      dark: {
        color: '#f87171',
        foreground: 'oklch(0.985 0 0)',
        text: 'oklch(0.8 0.14 22)',
      },
    },
  ];
  readonly surfaceOptions: SurfaceOption[] = [
    {
      // Brand surface ("future white" / graphite): cool grays with a faint blue tint.
      id: 'frost',
      light: {
        swatch: '#dfe5e8',
        background: 'oklch(0.985 0.002 220)',
        foreground: 'oklch(0.2 0.008 230)',
        card: 'oklch(0.985 0.002 220)',
        cardForeground: 'oklch(0.2 0.008 230)',
        popover: 'oklch(0.99 0.002 220)',
        popoverForeground: 'oklch(0.2 0.008 230)',
        secondary: 'oklch(0.94 0.005 220)',
        secondaryForeground: 'oklch(0.3 0.008 230)',
        muted: 'oklch(0.94 0.005 220)',
        mutedForeground: 'oklch(0.47 0.012 225)',
        accent: 'oklch(0.94 0.005 220)',
        accentForeground: 'oklch(0.22 0.008 230)',
        border: 'oklch(0.87 0.006 220)',
        input: 'oklch(0.86 0.006 220)',
        paper: 'oklch(0.955 0.004 220)',
        code: 'oklch(0.935 0.005 220)',
        frame: 'oklch(0.94 0.005 220)',
      },
      dark: {
        swatch: '#2a3034',
        background: 'oklch(0.2 0.006 230)',
        foreground: 'oklch(0.95 0.004 220)',
        card: 'oklch(0.215 0.007 230)',
        cardForeground: 'oklch(0.95 0.004 220)',
        popover: 'oklch(0.235 0.007 230)',
        popoverForeground: 'oklch(0.95 0.004 220)',
        secondary: 'oklch(0.28 0.008 230)',
        secondaryForeground: 'oklch(0.9 0.005 220)',
        muted: 'oklch(0.28 0.008 230)',
        mutedForeground: 'oklch(0.76 0.01 220)',
        accent: 'oklch(0.28 0.008 230)',
        accentForeground: 'oklch(0.95 0.004 220)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
        paper: 'oklch(0.185 0.006 230)',
        code: 'oklch(0.235 0.007 230)',
        frame: 'oklch(0.24 0.007 230)',
      },
    },
    {
      id: 'zinc',
      light: {
        swatch: '#71717a',
        background: 'oklch(1 0 0)',
        foreground: 'oklch(0.145 0 0)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.145 0 0)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.145 0 0)',
        secondary: 'oklch(0.97 0 0)',
        secondaryForeground: 'oklch(0.205 0 0)',
        muted: 'oklch(0.97 0 0)',
        mutedForeground: 'oklch(0.45 0 0)',
        accent: 'oklch(0.97 0 0)',
        accentForeground: 'oklch(0.205 0 0)',
        border: 'oklch(0.922 0 0)',
        input: 'oklch(0.922 0 0)',
      },
      dark: {
        swatch: '#a1a1aa',
        background: 'oklch(0.145 0 0)',
        foreground: 'oklch(0.985 0 0)',
        card: 'oklch(0.205 0 0)',
        cardForeground: 'oklch(0.985 0 0)',
        popover: 'oklch(0.205 0 0)',
        popoverForeground: 'oklch(0.985 0 0)',
        secondary: 'oklch(0.269 0 0)',
        secondaryForeground: 'oklch(0.985 0 0)',
        muted: 'oklch(0.269 0 0)',
        mutedForeground: 'oklch(0.78 0 0)',
        accent: 'oklch(0.269 0 0)',
        accentForeground: 'oklch(0.985 0 0)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'slate',
      light: {
        swatch: '#64748b',
        background: 'oklch(0.985 0.002 247.839)',
        foreground: 'oklch(0.208 0.042 265.755)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.208 0.042 265.755)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.208 0.042 265.755)',
        secondary: 'oklch(0.968 0.007 247.896)',
        secondaryForeground: 'oklch(0.208 0.042 265.755)',
        muted: 'oklch(0.968 0.007 247.896)',
        mutedForeground: 'oklch(0.45 0.03 257)',
        accent: 'oklch(0.968 0.007 247.896)',
        accentForeground: 'oklch(0.208 0.042 265.755)',
        border: 'oklch(0.929 0.013 255.508)',
        input: 'oklch(0.929 0.013 255.508)',
      },
      dark: {
        swatch: '#94a3b8',
        background: 'oklch(0.129 0.042 264.695)',
        foreground: 'oklch(0.984 0.003 247.858)',
        card: 'oklch(0.208 0.042 265.755)',
        cardForeground: 'oklch(0.984 0.003 247.858)',
        popover: 'oklch(0.208 0.042 265.755)',
        popoverForeground: 'oklch(0.984 0.003 247.858)',
        secondary: 'oklch(0.279 0.041 260.031)',
        secondaryForeground: 'oklch(0.984 0.003 247.858)',
        muted: 'oklch(0.279 0.041 260.031)',
        mutedForeground: 'oklch(0.78 0.03 257)',
        accent: 'oklch(0.279 0.041 260.031)',
        accentForeground: 'oklch(0.984 0.003 247.858)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'gray',
      light: {
        swatch: '#6b7280',
        background: 'oklch(0.985 0.002 247.839)',
        foreground: 'oklch(0.21 0.034 264.665)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.21 0.034 264.665)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.21 0.034 264.665)',
        secondary: 'oklch(0.967 0.003 264.542)',
        secondaryForeground: 'oklch(0.21 0.034 264.665)',
        muted: 'oklch(0.967 0.003 264.542)',
        mutedForeground: 'oklch(0.45 0.02 264)',
        accent: 'oklch(0.967 0.003 264.542)',
        accentForeground: 'oklch(0.21 0.034 264.665)',
        border: 'oklch(0.928 0.006 264.531)',
        input: 'oklch(0.928 0.006 264.531)',
      },
      dark: {
        swatch: '#9ca3af',
        background: 'oklch(0.145 0.022 261.692)',
        foreground: 'oklch(0.985 0.002 247.839)',
        card: 'oklch(0.21 0.034 264.665)',
        cardForeground: 'oklch(0.985 0.002 247.839)',
        popover: 'oklch(0.21 0.034 264.665)',
        popoverForeground: 'oklch(0.985 0.002 247.839)',
        secondary: 'oklch(0.278 0.033 256.848)',
        secondaryForeground: 'oklch(0.985 0.002 247.839)',
        muted: 'oklch(0.278 0.033 256.848)',
        mutedForeground: 'oklch(0.78 0.02 261)',
        accent: 'oklch(0.278 0.033 256.848)',
        accentForeground: 'oklch(0.985 0.002 247.839)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'neutral',
      light: {
        swatch: '#737373',
        background: 'oklch(0.985 0 0)',
        foreground: 'oklch(0.205 0 0)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.205 0 0)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.205 0 0)',
        secondary: 'oklch(0.97 0 0)',
        secondaryForeground: 'oklch(0.205 0 0)',
        muted: 'oklch(0.97 0 0)',
        mutedForeground: 'oklch(0.45 0 0)',
        accent: 'oklch(0.97 0 0)',
        accentForeground: 'oklch(0.205 0 0)',
        border: 'oklch(0.922 0 0)',
        input: 'oklch(0.922 0 0)',
      },
      dark: {
        swatch: '#a3a3a3',
        background: 'oklch(0.145 0 0)',
        foreground: 'oklch(0.985 0 0)',
        card: 'oklch(0.205 0 0)',
        cardForeground: 'oklch(0.985 0 0)',
        popover: 'oklch(0.205 0 0)',
        popoverForeground: 'oklch(0.985 0 0)',
        secondary: 'oklch(0.269 0 0)',
        secondaryForeground: 'oklch(0.985 0 0)',
        muted: 'oklch(0.269 0 0)',
        mutedForeground: 'oklch(0.78 0 0)',
        accent: 'oklch(0.269 0 0)',
        accentForeground: 'oklch(0.985 0 0)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'stone',
      light: {
        swatch: '#78716c',
        background: 'oklch(0.985 0.001 106.423)',
        foreground: 'oklch(0.216 0.006 56.043)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.216 0.006 56.043)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.216 0.006 56.043)',
        secondary: 'oklch(0.97 0.001 106.424)',
        secondaryForeground: 'oklch(0.216 0.006 56.043)',
        muted: 'oklch(0.97 0.001 106.424)',
        mutedForeground: 'oklch(0.45 0.01 58)',
        accent: 'oklch(0.97 0.001 106.424)',
        accentForeground: 'oklch(0.216 0.006 56.043)',
        border: 'oklch(0.923 0.003 48.717)',
        input: 'oklch(0.923 0.003 48.717)',
      },
      dark: {
        swatch: '#a8a29e',
        background: 'oklch(0.147 0.004 49.25)',
        foreground: 'oklch(0.985 0.001 106.423)',
        card: 'oklch(0.216 0.006 56.043)',
        cardForeground: 'oklch(0.985 0.001 106.423)',
        popover: 'oklch(0.216 0.006 56.043)',
        popoverForeground: 'oklch(0.985 0.001 106.423)',
        secondary: 'oklch(0.268 0.007 34.298)',
        secondaryForeground: 'oklch(0.985 0.001 106.423)',
        muted: 'oklch(0.268 0.007 34.298)',
        mutedForeground: 'oklch(0.78 0.01 56)',
        accent: 'oklch(0.268 0.007 34.298)',
        accentForeground: 'oklch(0.985 0.001 106.423)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'soho',
      light: {
        swatch: '#5a5a6e',
        background: 'oklch(0.985 0.004 286)',
        foreground: 'oklch(0.22 0.03 286)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.22 0.03 286)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.22 0.03 286)',
        secondary: 'oklch(0.96 0.01 286)',
        secondaryForeground: 'oklch(0.22 0.03 286)',
        muted: 'oklch(0.96 0.01 286)',
        mutedForeground: 'oklch(0.45 0.03 286)',
        accent: 'oklch(0.96 0.01 286)',
        accentForeground: 'oklch(0.22 0.03 286)',
        border: 'oklch(0.91 0.015 286)',
        input: 'oklch(0.91 0.015 286)',
      },
      dark: {
        swatch: '#8b8ba3',
        background: 'oklch(0.16 0.02 286)',
        foreground: 'oklch(0.98 0.004 286)',
        card: 'oklch(0.22 0.03 286)',
        cardForeground: 'oklch(0.98 0.004 286)',
        popover: 'oklch(0.22 0.03 286)',
        popoverForeground: 'oklch(0.98 0.004 286)',
        secondary: 'oklch(0.28 0.03 286)',
        secondaryForeground: 'oklch(0.98 0.004 286)',
        muted: 'oklch(0.28 0.03 286)',
        mutedForeground: 'oklch(0.78 0.03 286)',
        accent: 'oklch(0.28 0.03 286)',
        accentForeground: 'oklch(0.98 0.004 286)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'viva',
      light: {
        swatch: '#6b7c6e',
        background: 'oklch(0.985 0.004 145)',
        foreground: 'oklch(0.22 0.025 145)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.22 0.025 145)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.22 0.025 145)',
        secondary: 'oklch(0.96 0.01 145)',
        secondaryForeground: 'oklch(0.22 0.025 145)',
        muted: 'oklch(0.96 0.01 145)',
        mutedForeground: 'oklch(0.45 0.025 145)',
        accent: 'oklch(0.96 0.01 145)',
        accentForeground: 'oklch(0.22 0.025 145)',
        border: 'oklch(0.91 0.015 145)',
        input: 'oklch(0.91 0.015 145)',
      },
      dark: {
        swatch: '#8fa193',
        background: 'oklch(0.16 0.02 145)',
        foreground: 'oklch(0.98 0.004 145)',
        card: 'oklch(0.22 0.025 145)',
        cardForeground: 'oklch(0.98 0.004 145)',
        popover: 'oklch(0.22 0.025 145)',
        popoverForeground: 'oklch(0.98 0.004 145)',
        secondary: 'oklch(0.28 0.025 145)',
        secondaryForeground: 'oklch(0.98 0.004 145)',
        muted: 'oklch(0.28 0.025 145)',
        mutedForeground: 'oklch(0.78 0.02 145)',
        accent: 'oklch(0.28 0.025 145)',
        accentForeground: 'oklch(0.98 0.004 145)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
    {
      id: 'ocean',
      light: {
        swatch: '#5b7c99',
        background: 'oklch(0.985 0.006 230)',
        foreground: 'oklch(0.22 0.03 230)',
        card: 'oklch(1 0 0)',
        cardForeground: 'oklch(0.22 0.03 230)',
        popover: 'oklch(1 0 0)',
        popoverForeground: 'oklch(0.22 0.03 230)',
        secondary: 'oklch(0.96 0.012 230)',
        secondaryForeground: 'oklch(0.22 0.03 230)',
        muted: 'oklch(0.96 0.012 230)',
        mutedForeground: 'oklch(0.45 0.03 230)',
        accent: 'oklch(0.96 0.012 230)',
        accentForeground: 'oklch(0.22 0.03 230)',
        border: 'oklch(0.91 0.018 230)',
        input: 'oklch(0.91 0.018 230)',
      },
      dark: {
        swatch: '#7f9db8',
        background: 'oklch(0.16 0.025 230)',
        foreground: 'oklch(0.98 0.006 230)',
        card: 'oklch(0.22 0.03 230)',
        cardForeground: 'oklch(0.98 0.006 230)',
        popover: 'oklch(0.22 0.03 230)',
        popoverForeground: 'oklch(0.98 0.006 230)',
        secondary: 'oklch(0.28 0.03 230)',
        secondaryForeground: 'oklch(0.98 0.006 230)',
        muted: 'oklch(0.28 0.03 230)',
        mutedForeground: 'oklch(0.78 0.025 230)',
        accent: 'oklch(0.28 0.03 230)',
        accentForeground: 'oklch(0.98 0.006 230)',
        border: 'oklch(1 0 0 / 10%)',
        input: 'oklch(1 0 0 / 15%)',
      },
    },
  ];
  readonly open = signal(false);
  readonly langOpen = signal(false);
  readonly searchOpen = signal(false);
  private readonly picker = viewChild<ElementRef<HTMLElement>>('picker');
  private readonly langPicker = viewChild<ElementRef<HTMLElement>>('langPicker');
  private readonly transloco = inject(TranslocoService);
  readonly lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  readonly colorScheme = inject(ColorSchemeService);
  readonly theme = inject(ThemeConfigService);

  constructor() {
    afterNextRender(() => {
      this.applyStoredTheme();
    });
  }

  toggleSearch(): void {
    this.open.set(false);
    this.langOpen.set(false);
    this.searchOpen.set(!this.searchOpen());
  }

  toggleTheme(): void {
    this.langOpen.set(false);
    this.searchOpen.set(false);
    this.open.set(!this.open());
  }

  toggleLang(): void {
    this.open.set(false);
    this.searchOpen.set(false);
    this.langOpen.set(!this.langOpen());
  }

  setLang(lang: 'es' | 'en'): void {
    this.transloco.setActiveLang(lang);
    this.langOpen.set(false);
  }

  setScheme(scheme: ColorScheme): void {
    this.colorScheme.use(scheme);
    this.applyStoredTheme();
  }

  @HostListener('document:click', ['$event'])
  closeOnOutside(event: Event): void {
    if (!this.open() && !this.langOpen()) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    const picker = this.picker();
    if (this.open() && (picker === undefined || !picker.nativeElement.contains(target))) {
      this.open.set(false);
    }
    const langPicker = this.langPicker();
    if (
      this.langOpen() &&
      (langPicker === undefined || !langPicker.nativeElement.contains(target))
    ) {
      this.langOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    this.open.set(false);
    this.langOpen.set(false);
    this.searchOpen.set(false);
  }

  @HostListener('document:keydown', ['$event'])
  onSearchShortcut(event: KeyboardEvent): void {
    // A component that already used the shortcut (for example the text editor) takes priority.
    if (event.repeat || event.defaultPrevented) {
      return;
    }
    if (event.key !== 'k' && event.key !== 'K') {
      return;
    }
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }
    event.preventDefault();
    this.open.set(false);
    this.langOpen.set(false);
    this.searchOpen.set(true);
  }

  applyStyle(style: CyrStyle): void {
    this.theme.setStyle(style);
    this.writeStyle(style);
  }

  applyPrimary(option: PrimaryOption): void {
    this.theme.setPrimary(option.id);
    this.writePrimary(option);
  }

  applySurface(option: SurfaceOption): void {
    this.theme.setSurface(option.id);
    this.writeSurface(option);
  }

  private applyStoredTheme(): void {
    const primary = this.primaryOptions.find((entry) => entry.id === this.theme.primary());
    if (primary === undefined) {
      throw new Error(`Unknown primary palette: ${this.theme.primary()}`);
    }
    const surface = this.surfaceOptions.find((entry) => entry.id === this.theme.surface());
    if (surface === undefined) {
      throw new Error(`Unknown surface palette: ${this.theme.surface()}`);
    }
    this.writeStyle(this.theme.style());
    this.writePrimary(primary);
    this.writeSurface(surface);
    this.theme.persistCssVars(document.documentElement);
  }

  private writeStyle(style: CyrStyle): void {
    const root = document.documentElement;
    for (const name of cyrStyles) {
      root.classList.remove(`cyr-${name}`);
    }
    if (style === 'quartz') {
      return;
    }
    root.classList.add(`cyr-${style}`);
  }

  private writePrimary(option: PrimaryOption): void {
    const tokens = this.colorScheme.scheme() === 'dark' ? option.dark : option.light;
    const root = document.documentElement;
    root.style.setProperty('--primary', tokens.color);
    root.style.setProperty('--primary-foreground', tokens.foreground);
    root.style.setProperty('--ring', tokens.color);
    root.style.setProperty('--sidebar-primary', tokens.color);
    root.style.setProperty('--sidebar-primary-foreground', tokens.foreground);
    root.style.setProperty('--site-accent', tokens.text);
    root.style.setProperty('--site-accent-2', tokens.text);
    this.theme.persistCssVars(root);
  }

  private writeSurface(option: SurfaceOption): void {
    const tokens = this.colorScheme.scheme() === 'dark' ? option.dark : option.light;
    const root = document.documentElement;
    root.style.setProperty('--background', tokens.background);
    root.style.setProperty('--foreground', tokens.foreground);
    root.style.setProperty('--card', tokens.card);
    root.style.setProperty('--card-foreground', tokens.cardForeground);
    root.style.setProperty('--popover', tokens.popover);
    root.style.setProperty('--popover-foreground', tokens.popoverForeground);
    root.style.setProperty('--secondary', tokens.secondary);
    root.style.setProperty('--secondary-foreground', tokens.secondaryForeground);
    root.style.setProperty('--muted', tokens.muted);
    root.style.setProperty('--muted-foreground', tokens.mutedForeground);
    root.style.setProperty('--accent', tokens.accent);
    root.style.setProperty('--accent-foreground', tokens.accentForeground);
    root.style.setProperty('--border', tokens.border);
    root.style.setProperty('--input', tokens.input);
    root.style.setProperty('--site-paper', tokens.paper ?? tokens.background);
    root.style.setProperty('--site-card', tokens.card);
    root.style.setProperty('--site-ink', tokens.foreground);
    root.style.setProperty('--site-ink-soft', tokens.secondaryForeground);
    root.style.setProperty('--site-muted', tokens.mutedForeground);
    root.style.setProperty('--site-line', tokens.border);
    root.style.setProperty('--site-code', tokens.code ?? tokens.muted);
    root.style.setProperty('--site-frame', tokens.frame ?? tokens.secondary);
    this.theme.persistCssVars(root);
  }
}
