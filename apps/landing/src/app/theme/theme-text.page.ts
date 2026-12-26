import { DOCUMENT } from '@angular/common';
import { Component, afterNextRender, inject } from '@angular/core';
import {
  CyrAvatarComponent,
  CyrCardComponent,
  CyrCodeBlockComponent,
  CyrTagComponent,
} from '@cyrvane/ui';
import { applyThemeFromAddress } from './theme-apply';

/** The texts of a theme: every weight and size of its fonts, and an article to read them in. */
@Component({
  selector: 'app-theme-text-page',
  imports: [CyrAvatarComponent, CyrCardComponent, CyrCodeBlockComponent, CyrTagComponent],
  template: `
    <main
      class="grid items-start gap-4 bg-background p-4 font-theme tracking-ui text-foreground sm:p-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"
    >
      <h1 class="sr-only">Texts of the theme</h1>
      <div class="grid gap-4">
        @for (font of fonts; track font.name) {
          <cyr-card [header]="font.name">
            <ul
              class="m-0 grid list-none gap-1.5 p-0 text-base text-foreground"
              [class]="font.class"
            >
              @for (weight of weights; track weight.value) {
                <li class="flex items-baseline justify-between gap-3">
                  <span [style.font-weight]="weight.value">{{ weight.name }}</span>
                  <span class="text-xs text-muted-foreground">{{ weight.value }}</span>
                </li>
              }
            </ul>
            <p class="mt-4 break-words text-sm text-muted-foreground" [class]="font.class">
              ABCDEFGHIJKLMNÑOPQRSTUVWXYZ abcdefghijklmnñopqrstuvwxyz 0123456789 &#64;&amp;%$?!()
            </p>
          </cyr-card>
        }
        <cyr-card header="Sizes">
          <ul class="m-0 grid list-none gap-2 p-0 text-foreground">
            @for (size of sizes; track size.name) {
              <li class="flex items-baseline justify-between gap-3">
                <span class="truncate leading-snug" [class]="size.class">Heading</span>
                <span class="shrink-0 text-xs text-muted-foreground">{{ size.name }}</span>
              </li>
            }
            <li class="text-ui font-ui">Labels and buttons of the components</li>
            <li class="text-ui-xs text-muted-foreground">Small text: hints, dates and counts</li>
          </ul>
        </cyr-card>
      </div>

      <cyr-card bodyClass="p-6 text-foreground sm:p-10">
        <article class="mx-auto max-w-[44rem]">
          <div class="flex flex-wrap gap-2">
            <cyr-tag>Design</cyr-tag>
            <cyr-tag severity="secondary">Reading</cyr-tag>
          </div>
          <h2 class="mt-5 text-4xl font-bold leading-tight sm:text-5xl sm:leading-tight">
            How a page asks to be read
          </h2>
          <p class="mt-5 text-lg leading-relaxed text-muted-foreground">
            A good text does not ask for attention. The size, the space between lines and the
            contrast do their work, and the reader only sees the words.
          </p>
          <div class="mt-6 flex items-center gap-3 border-b border-border pb-6">
            <cyr-avatar initials="AO" />
            <div>
              <p class="text-sm font-medium">Ana Ortiz</p>
              <p class="text-sm text-muted-foreground">June 12, 2026 · 6 min read</p>
            </div>
          </div>

          <p class="mt-8 text-base leading-7">
            Start with the paragraph, since most of the page is made of them. Lines of sixty to
            seventy-five characters are easy to follow, and a little more space between them helps
            the eye to find the next one. <strong>Bold marks what matters</strong>, and
            <a href="#details" class="font-medium text-primary underline underline-offset-4"
              >a link is seen without a hover</a
            >.
          </p>

          <h3 class="mt-10 text-2xl font-semibold leading-snug">Give each level its place</h3>
          <p class="mt-3 text-base leading-7">
            Three levels are enough for most articles. When two of them look alike, change the size
            or the weight, not both at once.
          </p>
          <blockquote class="my-8 border-s-4 border-border ps-6 text-lg leading-8">
            “If everything is emphasized, nothing is. Choose one voice for the page and let the rest
            be quiet.”
          </blockquote>

          <h4 id="details" class="mt-8 text-xl font-semibold">What to check</h4>
          <ul
            class="mt-3 grid list-disc gap-2 ps-6 text-base leading-7 marker:text-muted-foreground"
          >
            <li>The text reads well on a phone, without zoom.</li>
            <li>Headings are closer to what they introduce than to what comes before.</li>
            <li>Numbers such as 1,024.50 and 98% are easy to tell apart.</li>
            <li>Accents and signs are there: ¿cuándo?, naïve, façade, Zürich.</li>
          </ul>

          <h4 class="mt-8 text-xl font-semibold">With some code</h4>
          <p class="mt-3 text-base leading-7">
            Inline names such as
            <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">--font-mono</code> use
            the monospaced font, like the blocks:
          </p>
          <cyr-code-block class="mt-4 block" language="css" [code]="code" />
          <p class="mt-6 text-sm text-muted-foreground">
            Captions and notes are smaller and softer, but they still have to be readable.
          </p>
        </article>
      </cyr-card>
    </main>
  `,
})
export class ThemeTextPage {
  protected readonly fonts = [
    { name: 'Interface', class: 'font-theme' },
    { name: 'Monospaced', class: 'font-mono' },
  ];
  protected readonly weights = [
    { name: 'Regular text', value: 400 },
    { name: 'Medium text', value: 500 },
    { name: 'Semibold text', value: 600 },
    { name: 'Bold text', value: 700 },
  ];
  protected readonly sizes = [
    { name: '3rem', class: 'text-5xl/snug font-bold' },
    { name: '2.25rem', class: 'text-4xl/snug font-bold' },
    { name: '1.5rem', class: 'text-2xl font-semibold' },
    { name: '1.25rem', class: 'text-xl font-semibold' },
  ];
  protected readonly code = 'article {\n  max-width: 44rem;\n  line-height: 1.75;\n}';

  constructor() {
    const document = inject(DOCUMENT);
    afterNextRender(() => applyThemeFromAddress(document));
  }
}
