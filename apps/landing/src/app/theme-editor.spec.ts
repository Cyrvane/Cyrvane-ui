/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { cyrStyles } from '@cyrvane/ui';
import {
  contrastRatio,
  convertColor,
  formatColor,
  parseColor,
  type Oklch,
} from './theme/theme-color';
import { CONTRAST_PAIRS, fixContrast, measureTheme } from './theme/theme-contrast';
import { PRIMARY_OPTIONS } from './core/theme/palettes';
import { readFontCatalog, setFontCatalog } from './theme/theme-fonts';
import { importThemeCss, shadowValue, themeCss, themeVariables } from './theme/theme-css';
import { THEME_PRESETS, withPrimary } from './theme/theme-presets';
import {
  generateColors,
  randomBrand,
  randomVariation,
  type ThemeVariation,
} from './theme/theme-generate';
import {
  COLOR_TOKENS,
  DEFAULT_THEME,
  compactTheme,
  followPrimary,
  STYLE_SHAPES,
  applyStyle,
  readTheme,
  sameTheme,
  type Theme,
} from './theme/theme-model';
import { inspect, tokensOf } from './theme/theme-inspect';
import { readFragment, themeFragment } from './theme/theme-share';
import { ThemeEditorStore } from './theme/theme-store';

const css = readFileSync(join(process.cwd(), '../../packages/ui/src/styles.css'), 'utf8').replace(
  /\r/g,
  '',
);
const block = (selector: string): Record<string, string> => {
  const body = css.split(`\n${selector} {\n`)[1].split('\n}')[0];
  return Object.fromEntries(
    [...body.matchAll(/^ {2}(--[\w-]+): ([^;]+);/gm)].map(([, name, value]) => [name, value]),
  );
};
const color = (text: string): Oklch => parseColor(text) as Oklch;

describe('theme colors', () => {
  it('reads and writes hex, rgb, hsl and oklch', () => {
    for (const text of [
      '#ff0000',
      '#f00',
      'rgb(255 0 0)',
      'rgb(255, 0, 0)',
      'hsl(0 100% 50%)',
      'hsl(0, 100%, 50%)',
      '0 100% 50%',
      'rgb(100% 0% 0%)',
    ]) {
      expect(convertColor(text, 'hex')).toBe('#ff0000');
    }
    expect(convertColor('#ff0000', 'oklch')).toBe('oklch(0.628 0.2577 29.2)');
    expect(convertColor('oklch(1 0 0 / 10%)', 'rgb')).toBe('rgb(255 255 255 / 10%)');
    expect(convertColor('oklch(1 0 0 / 0.1)', 'hex')).toBe('#ffffff1a');
    for (const hex of ['#3b82f6', '#16a34a', '#facc15', '#0f172a', '#fb7185', '#123456']) {
      for (const format of ['oklch', 'rgb', 'hsl'] as const) {
        const channels = (text: string) =>
          [1, 3, 5].map((index) => Number.parseInt(text.slice(index, index + 2), 16));
        const back = channels(convertColor(convertColor(hex, format), 'hex'));
        channels(hex).forEach((value, index) =>
          expect(Math.abs(value - back[index])).toBeLessThanOrEqual(1),
        );
      }
    }
  });

  it('refuses anything that is not a color', () => {
    for (const text of [
      '',
      'red;',
      'url(https://example.com/a.png)',
      'var(--x)',
      '#12',
      '#12345',
      'rgb(1 2)',
      'oklch(1 0)',
      'expression(1)',
      'rgb(0 0 0) url(x)',
    ]) {
      expect(parseColor(text)).toBeNull();
    }
  });

  it('measures the contrast as WCAG does', () => {
    expect(contrastRatio(color('#000'), color('#fff'))).toBeCloseTo(21, 5);
    expect(contrastRatio(color('#767676'), color('#fff'))).toBeCloseTo(4.54, 2);
    expect(contrastRatio(color('rgb(0 0 0 / 0%)'), color('#fff'))).toBeCloseTo(1, 5);
  });
});

const answer = {
  items: [
    {
      family: 'Inter',
      category: 'sans-serif',
      variants: ['regular', 'italic'],
      subsets: ['latin', 5],
      lastModified: '2026-02-19',
      axes: [{ tag: 'wght', start: 100, end: 900 }],
    },
    { family: 'Lora', category: 'serif', variants: ['regular', '500', '600', '700'] },
    { family: 'Lobster', category: 'display', variants: ['regular'] },
    { family: 'Fira Code', category: 'monospace', variants: ['300', 'regular', '500', '700'] },
    { family: 'JetBrains Mono', category: 'monospace', variants: ['regular', '500', '600', '700'] },
    { family: 'Buda', category: 'display', variants: ['300'] },
    { family: 'Material Icons', category: 'monospace', variants: ['regular'] },
    { family: 'x"; }', category: 'serif', variants: ['regular'] },
    { family: 'Odd', category: 'constructor', variants: ['regular'] },
    null,
  ],
};
setFontCatalog(readFontCatalog(answer));

describe('font catalog', () => {
  it('keeps the families that can write the interface, with the weights they have', () => {
    expect(
      readFontCatalog(answer).map(({ name, kind, weights, styles, variable, italic }) =>
        [name, kind, weights.join(), styles, variable, italic].join(' '),
      ),
    ).toEqual([
      'Inter sans 400,500,600,700 18 true true',
      'Lora serif 400,500,600,700 4 false false',
      'Lobster display 400 1 false false',
      'Fira Code mono 400,500,700 4 false false',
      'JetBrains Mono mono 400,500,600,700 4 false false',
    ]);
    expect(readFontCatalog(answer)[0]).toMatchObject({ subsets: ['latin'], updated: '2026-02-19' });
    expect(readFontCatalog({ error: { code: 403 } })).toEqual([]);
    expect(readFontCatalog(null)).toEqual([]);
  });
});

describe('theme defaults', () => {
  it('are the ones of the library stylesheet', () => {
    const light = block(':root');
    const dark = { ...light, ...block('.dark') };
    for (const token of COLOR_TOKENS.filter(
      (name) => !name.startsWith('ui-chart') && name !== 'destructive-solid' && name !== 'chart-1',
    )) {
      expect([token, DEFAULT_THEME.colors.light[token]]).toEqual([token, light[`--${token}`]]);
      expect([token, DEFAULT_THEME.colors.dark[token]]).toEqual([token, dark[`--${token}`]]);
    }
    expect([light['--chart-1'], dark['--chart-1']]).toEqual(['var(--primary)', 'var(--primary)']);
    expect(DEFAULT_THEME.colors.light['chart-1']).toBe(light['--primary']);
    expect(DEFAULT_THEME.colors.dark['chart-1']).toBe(dark['--primary']);
    expect(DEFAULT_THEME.colors.light['destructive-solid']).toBe(light['--destructive']);
    expect(dark['--destructive-solid']).toBe('oklch(from var(--destructive) min(l, 0.577) c h)');
    expect(DEFAULT_THEME.colors.dark['destructive-solid']).toBe(
      dark['--destructive'].replace('0.704', '0.577'),
    );
    const names = Object.keys(light).filter((name) => /^--(ui-|radius)/.test(name));
    for (const name of names) {
      expect([name, themeVariables(DEFAULT_THEME, 'light')[name]]).toEqual([name, light[name]]);
    }
  });

  it.each(cyrStyles)('has the shape of the %s style', (style) => {
    const variables = themeVariables(applyStyle(DEFAULT_THEME, style), 'light');
    const standard: Record<string, string> = {
      '--ui-font': '--font-sans',
      '--ui-tracking': '--tracking-normal',
    };
    for (const [variable, value] of Object.entries(block(`.cyr-${style}`))) {
      const name = standard[variable] ?? variable;
      expect([name, variables[name]]).toEqual([name, value === '0px' ? '0rem' : value]);
    }
    expect(STYLE_SHAPES[style].spaces).toHaveLength(5);
  });

  it('has no shadow of its own until it changes', () => {
    const names = (theme: Theme) =>
      Object.keys(themeVariables(theme, 'light')).filter((name) => name.startsWith('--shadow'));
    expect(names(DEFAULT_THEME)).toEqual([]);
    expect(
      names({ ...DEFAULT_THEME, numbers: { ...DEFAULT_THEME.numbers, shadowOpacity: 1 } }),
    ).toContain('--shadow-xs');
  });

  it('gives the shadows of Tailwind', () => {
    expect(shadowValue(DEFAULT_THEME, 'sm')).toBe(
      '0 1px 3px 0 rgb(0 0 0 / 10%), 0 1px 2px -1px rgb(0 0 0 / 10%)',
    );
    expect(shadowValue(DEFAULT_THEME, 'lg')).toBe(
      '0 10px 15px -3px rgb(0 0 0 / 10%), 0 4px 6px -4px rgb(0 0 0 / 10%)',
    );
    expect(shadowValue(DEFAULT_THEME, '2xl')).toBe('0 25px 50px -12px rgb(0 0 0 / 25%)');
  });
});

const custom: Theme = {
  ...applyStyle(DEFAULT_THEME, 'clay'),
  colors: {
    light: { ...DEFAULT_THEME.colors.light, primary: '#7c3aed', destructive: '#b91c1c' },
    dark: { ...DEFAULT_THEME.colors.dark, border: 'oklch(1 0 0 / 20%)' },
  },
  numbers: {
    ...applyStyle(DEFAULT_THEME, 'clay').numbers,
    radius: 1,
    spacing: 0.19,
    shadowBlur: 10,
    shadowY: 4,
    shadowX: 2,
    shadowOpacity: 0.2,
  },
  font: 'Lora',
  mono: 'Fira Code',
  shadowColor: 'oklch(0.3 0.1 290)',
};

describe('theme CSS', () => {
  it('has nothing to write for the library as it comes', () => {
    expect(themeCss(DEFAULT_THEME, { format: 'oklch', scope: 'changes' })).toBe('');
  });

  it('writes a changed color in both schemes, or the light one would win in dark', () => {
    const text = themeCss(
      {
        ...DEFAULT_THEME,
        colors: {
          ...DEFAULT_THEME.colors,
          light: { ...DEFAULT_THEME.colors.light, primary: '#7c3aed', 'chart-1': '#7c3aed' },
        },
      },
      { format: 'hex', scope: 'changes' },
    );
    expect(text).toBe(':root {\n  --primary: #7c3aed;\n}\n\n.dark {\n  --primary: #e5e5e5;\n}');
  });

  it('gives the primary color to the first series until it has its own', () => {
    const paint = (theme: Theme, token: 'primary' | 'chart-1', value: string): Theme => ({
      ...theme,
      colors: {
        light: { ...theme.colors.light, [token]: value },
        dark: { ...theme.colors.dark, [token]: value },
      },
    });
    const css = (theme: Theme) => themeCss(theme, { format: 'hex', scope: 'changes' });
    const violet = followPrimary(DEFAULT_THEME, paint(DEFAULT_THEME, 'primary', '#7c3aed'));
    expect(violet.colors.dark['chart-1']).toBe('#7c3aed');
    expect(css(violet)).not.toContain('--chart-1');
    expect(importThemeCss(css(violet), DEFAULT_THEME).theme.colors.light['chart-1']).toBe(
      '#7c3aed',
    );
    const own = paint(violet, 'chart-1', '#ea580c');
    expect(css(own)).toContain('--chart-1: #ea580c');
    expect(readTheme(compactTheme(own))?.colors.light['chart-1']).toBe('#ea580c');
    expect(readTheme(compactTheme(violet))?.colors.light['chart-1']).toBe('#7c3aed');
    expect(followPrimary(own, paint(own, 'primary', '#15803d')).colors.light['chart-1']).toBe(
      '#ea580c',
    );
  });

  it('takes the first series to a primary color of the palette, also when it had its own', () => {
    const own: Theme = {
      ...DEFAULT_THEME,
      colors: {
        light: { ...DEFAULT_THEME.colors.light, 'chart-1': '#ea580c' },
        dark: { ...DEFAULT_THEME.colors.dark, 'chart-1': '#ea580c' },
      },
    };
    const { light, dark } = withPrimary(own, PRIMARY_OPTIONS[1]).colors;
    expect([light['chart-1'], dark['chart-1']]).toEqual([light.primary, dark.primary]);
  });

  it('writes the filled red with the red it follows', () => {
    expect(themeCss(custom, { format: 'hex', scope: 'changes' })).toMatch(/--destructive-solid/);
  });

  it.each(['oklch', 'hex', 'rgb', 'hsl'] as const)(
    'comes back the same when it is imported (%s)',
    (format) => {
      for (const scope of ['changes', 'all'] as const) {
        const { theme, skipped } = importThemeCss(
          themeCss(custom, { format, scope }),
          DEFAULT_THEME,
        );
        expect(skipped).toEqual([]);
        expect(theme.numbers).toEqual(custom.numbers);
        expect([theme.style, theme.font, theme.mono]).toEqual(['clay', 'Lora', 'Fira Code']);
        expect(convertColor(theme.colors.light.primary, 'hex')).toBe('#7c3aed');
        expect(convertColor(theme.colors.dark.border, 'hex')).toBe('#ffffff33');
      }
    },
  );

  it('writes the standard variables and lets the components follow them', () => {
    const theme: Theme = {
      ...DEFAULT_THEME,
      font: 'Lora',
      numbers: { ...DEFAULT_THEME.numbers, spacing: 0.19, tracking: 0.01 },
    };
    expect(themeCss(theme, { format: 'oklch', scope: 'changes' })).toContain(
      ':root {\n  --spacing: 0.19rem;\n  --font-sans: "Lora", ui-serif, Georgia, serif;\n  --tracking-normal: 0.01em;\n}',
    );
  });

  it('reads a whole theme in the standard format', () => {
    const { theme, skipped } = importThemeCss(
      `:root { --destructive: oklch(0.5770 0.2450 27.3250); --font-sans: ui-sans-serif, system-ui; --radius: 0.625rem;
        --shadow-x: 0; --shadow-y: 1px; --shadow-blur: 3px; --shadow-spread: 0px; --shadow-opacity: 0.1; --shadow-color: oklch(0 0 0);
        --shadow-2xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05); --shadow-sm: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 1px 2px -1px hsl(0 0% 0% / 0.10);
        --shadow: 0 1px 3px 0px hsl(0 0% 0% / 0.10); --tracking-normal: 0em; --spacing: 0.19rem; }
      .dark { --primary: oklch(0.6280 0.2577 29.2339); --destructive: oklch(0.7040 0.1910 22.2160); --shadow-y: 1px; --radius: 0.625rem; }`,
      DEFAULT_THEME,
    );
    expect(skipped).toEqual([]);
    expect(theme.numbers).toEqual({ ...DEFAULT_THEME.numbers, spacing: 0.19 });
    expect([theme.style, theme.font]).toEqual(['quartz', '']);
    expect(color(theme.colors.dark['destructive-solid']).l).toBeCloseTo(0.577, 3);
  });

  it('reads themes written another way and says what it leaves out', () => {
    const { theme, applied, skipped } = importThemeCss(
      `@import 'tailwindcss';
      /* --primary: red; */
      @theme inline { --color-primary: var(--primary); }
      @layer base {
        :root { --primary: 222.2 47.4% 11.2%; --radius: 0.5rem; --brand: #fff; --accent: url(https://example.com/x); --font-sans: "Outfit", sans-serif; --shadow-blur: 8px; }
        .dark { --destructive: 0 62.8% 30.6%; }
      }
      .card { --secondary: #000; }`,
      DEFAULT_THEME,
    );
    expect(convertColor(theme.colors.light.primary, 'hex')).toBe('#0f172a');
    // The bare numbers of hsl() are not a color on their own.
    expect(theme.colors.dark['destructive-solid']).toBe('hsl(0 62.8% 30.6%)');
    expect(theme.colors.light.secondary).toBe(DEFAULT_THEME.colors.light.secondary);
    expect([theme.numbers.radius, theme.numbers.shadowBlur, theme.font]).toEqual([
      0.5,
      8,
      'Outfit',
    ]);
    expect(applied).toBe(5);
    expect(skipped).toEqual([
      { name: '--brand', reason: 'unknown' },
      { name: '--accent', reason: 'invalid' },
    ]);
  });
});

describe('shared themes', () => {
  it('come back from the link', () => {
    const shared = readFragment(`#${themeFragment(custom)}`) as Theme;
    expect(sameTheme(shared, custom)).toBe(true);
    expect(themeFragment(DEFAULT_THEME).length).toBeLessThan(120);
  });

  it('say when a link is broken and ignore other fragments', () => {
    expect(readFragment('')).toBeNull();
    expect(readFragment('#install')).toBeNull();
    for (const text of [
      '#theme=',
      '#theme=%%%',
      '#theme=abc',
      `#theme=${btoa('5')}`,
      `#theme=${'a'.repeat(30_000)}`,
    ]) {
      expect(readFragment(text)).toBe('broken');
    }
  });

  it('never let through a value that is not a color, a number in range or a font name', () => {
    const theme = readTheme({
      style: 'none',
      colors: {
        light: {
          primary: 'url(https://example.com/x)',
          background: 'red;}body{display:none',
          unknown: '#fff',
          foreground: 5,
        },
        dark: null,
      },
      numbers: { radius: 900, spacing: '1rem', weight: Number.NaN },
      font: 'x"; background: url(https://example.com)',
      mono: { toString: () => 'x' },
      shadowColor: 'image(x)',
    }) as Theme;
    expect(
      sameTheme(theme, { ...DEFAULT_THEME, numbers: { ...DEFAULT_THEME.numbers, radius: 2 } }),
    ).toBe(true);
    expect(Object.values(themeVariables(theme, 'light')).join()).not.toContain('url(');
    expect(readTheme([])).toBeNull();
    expect(readTheme('x')).toBeNull();
  });
});

describe('theme contrast', () => {
  const failing = (theme: Theme) =>
    measureTheme(theme)
      .filter((result) => !result.passes)
      .map((result) => `${result.scheme} ${result.text} ${result.background} ${result.ratio}`);

  it('corrects every pair', () => {
    const light = {
      ...DEFAULT_THEME.colors.light,
      primary: '#facc15',
      'muted-foreground': '#bbbbbb',
      'destructive-foreground': '#ff8888',
      ring: '#eeeeee',
    };
    const broken: Theme = { ...DEFAULT_THEME, colors: { light, dark: DEFAULT_THEME.colors.dark } };
    expect(failing(broken).length).toBeGreaterThan(3);
    const fixed = {
      ...broken,
      colors: { light: fixContrast(light), dark: fixContrast(broken.colors.dark) },
    };
    expect(failing(fixed)).toEqual([]);
    // Still a yellow, only darker.
    expect(Math.abs(color(fixed.colors.light.primary).h - color('#facc15').h)).toBeLessThan(2);
  });

  it('generates readable themes from any color', () => {
    for (const brand of [
      '#ff0000',
      '#facc15',
      '#00ff88',
      '#2563eb',
      '#000000',
      '#ffffff',
      '#808080',
      '#7c3aed',
      '#fff7ed',
      '#0b1120',
    ]) {
      for (const tone of ['neutral', 'tinted'] as const) {
        const theme: Theme = { ...DEFAULT_THEME, colors: generateColors(color(brand), tone) };
        expect([brand, tone, failing(theme)]).toEqual([brand, tone, []]);
        // The same once it is written in hex.
        const written = importThemeCss(
          themeCss(theme, { format: 'hex', scope: 'all' }),
          DEFAULT_THEME,
        ).theme;
        expect([brand, tone, failing(written)]).toEqual([brand, tone, []]);
      }
    }
  });

  it('generates another readable theme each time', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let brand = color('#2563eb');
    const seen = new Set<string>();
    let last: ThemeVariation | undefined;
    let page = '';
    for (let index = 0; index < 40; index += 1) {
      const next = index % 2 === 0 ? randomBrand(brand, random) : brand;
      brand = next;
      const tone = index % 3 === 0 ? 'tinted' : 'neutral';
      const theme: Theme = {
        ...DEFAULT_THEME,
        colors: generateColors(brand, tone, (last = randomVariation(random, last))),
      };
      expect(theme.colors.light.background).not.toBe(page);
      page = theme.colors.light.background;
      expect([index, failing(theme)]).toEqual([index, []]);
      seen.add(JSON.stringify(theme.colors));
    }
    expect(seen.size).toBe(40);
  });

  it('has only readable ready-made themes, also in tags over cards', () => {
    for (const { id, theme } of THEME_PRESETS.filter((preset) => preset.id !== 'default')) {
      expect([id, failing(theme)]).toEqual([id, []]);
    }
  });

  it('keeps a brand color that is already readable', () => {
    expect(
      formatColor(color(generateColors(color('#1d4ed8'), 'neutral').light.primary), 'hex'),
    ).toBe('#1d4ed8');
    expect(
      CONTRAST_PAIRS.every(
        (pair) => COLOR_TOKENS.includes(pair.text) && COLOR_TOKENS.includes(pair.background),
      ),
    ).toBe(true);
  });

  it('knows the pairs the library ships below the minimum', () => {
    expect(failing(DEFAULT_THEME)).toEqual([
      'light muted-foreground muted 4.33',
      'light ring background 2.59',
    ]);
  });
});

describe('the editor', () => {
  const create = (): ThemeEditorStore => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [ThemeEditorStore] });
    const store = TestBed.inject(ThemeEditorStore);
    store.load();
    TestBed.tick();
    return store;
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('undoes a drag at once and other changes one by one', () => {
    const store = create();
    for (const value of ['#111111', '#222222', '#333333']) {
      store.setColor('primary', value);
      vi.advanceTimersByTime(30);
    }
    store.setNumber('radius', 1);
    vi.advanceTimersByTime(2000);
    store.setNumber('radius', 1.5);
    store.undo();
    expect(store.theme().numbers.radius).toBe(1);
    store.undo();
    expect([store.theme().numbers.radius, store.theme().colors.light.primary]).toEqual([
      0.625,
      '#333333',
    ]);
    store.undo();
    expect(store.theme().colors.light.primary).toBe(DEFAULT_THEME.colors.light.primary);
    expect(store.canUndo()).toBe(false);
    store.redo();
    expect(store.theme().colors.light.primary).toBe('#333333');
    store.setNumber('radius', 0);
    expect(store.canRedo()).toBe(false);
  });

  it('brings back a section without touching the others', () => {
    const store = create();
    store.setColor('primary', '#111111');
    store.setColor('card', '#222222');
    store.setNumber('radius', 1);
    store.setNumber('shadowBlur', 9);
    store.resetColors(['primary', 'primary-foreground']);
    store.resetPart(['radius'], ['style']);
    const { colors, numbers } = store.theme();
    expect([colors.light.primary, colors.light.card, numbers.radius, numbers.shadowBlur]).toEqual([
      DEFAULT_THEME.colors.light.primary,
      '#222222',
      DEFAULT_THEME.numbers.radius,
      9,
    ]);
    store.undo();
    expect(store.theme().numbers.radius).toBe(1);
  });

  it('edits the mode on screen only', () => {
    const store = create();
    store.scheme.set('dark');
    store.setColor('primary', '#abcdef');
    expect(store.theme().colors.light.primary).toBe(DEFAULT_THEME.colors.light.primary);
    expect(store.theme().colors.dark.primary).toBe('#abcdef');
  });

  it('keeps the draft for the next visit', () => {
    const store = create();
    store.setColor('primary', '#123456');
    store.scheme.set('dark');
    TestBed.tick();
    const again = create();
    expect([again.theme().colors.light.primary, again.scheme(), again.changed()]).toEqual([
      '#123456',
      'dark',
      true,
    ]);
    again.reset();
    expect(again.changed()).toBe(false);
  });

  it('starts with the library when the draft cannot be read', () => {
    for (const draft of [
      '{broken',
      '[]',
      '{"theme":5}',
      '{"theme":{"colors":{"light":{"primary":"url(x)"}}}}',
    ]) {
      localStorage.setItem('cyrvane-theme-editor', draft);
      expect(sameTheme(create().theme(), DEFAULT_THEME)).toBe(true);
    }
  });

  it('saves, replaces, renames, duplicates and removes themes', () => {
    const store = create();
    store.setColor('primary', '#123456');
    store.save('  One ');
    expect(store.changed()).toBe(false);
    store.setColor('primary', '#654321');
    store.save('One');
    expect(store.saved().map((item) => [item.name, item.theme.colors.light.primary])).toEqual([
      ['One', '#654321'],
    ]);
    const [{ id }] = store.saved();
    store.duplicate(id, 'Two');
    store.rename(id, 'Three');
    expect([store.name(), ...store.saved().map((item) => item.name)]).toEqual([
      'Three',
      'Three',
      'Two',
    ]);
    store.remove(id);
    expect(
      create()
        .saved()
        .map((item) => item.name),
    ).toEqual(['Two']);
  });

  it('does not drop the themes another tab saved', () => {
    const first = create();
    const other = [{ id: 'x', name: 'From another tab', theme: {} }];
    localStorage.setItem('cyrvane-theme-saved', JSON.stringify(other));
    first.save('Mine');
    expect(first.saved().map((item) => item.name)).toEqual(['From another tab', 'Mine']);
  });

  it('works when the browser blocks the storage', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    const store = create();
    store.setColor('primary', '#123456');
    store.save('One');
    expect(store.saved()).toHaveLength(1);
    expect(store.remembers()).toBe(false);
    vi.restoreAllMocks();
  });
});

describe('the inspector', () => {
  const element = (html: string): Element => {
    const box = document.createElement('div');
    box.innerHTML = html;
    return box.firstElementChild as Element;
  };
  const names = (html: string) => tokensOf(element(html)).map((token) => token.label);

  it('reads the tokens of the classes, colors first and without the ones of other states', () => {
    expect(
      names(
        '<b class="rounded-md px-ui-4 bg-primary text-primary-foreground hover:bg-accent dark:bg-card shadow-md"></b>',
      ),
    ).toEqual([
      '--primary',
      '--primary-foreground',
      '--card',
      '--radius',
      '--spacing',
      '--shadow-*',
    ]);
    expect(
      names(
        '<b class="border bg-destructive-solid/90 h-ui-control-md font-theme text-ui-xs p-4"></b>',
      ),
    ).toEqual(['--border', '--destructive-solid', '--spacing', '--font-sans', '--ui-text-xs']);
    expect(names('<b class="border border-primary/40 flex"></b>')).toEqual(['--primary']);
    expect(names('<b class="flex items-center"></b>')).toEqual([]);
  });

  it('reads the series of a chart and goes up to what has a token', () => {
    expect(
      names('<svg><path fill="var(--ui-chart-2, var(--chart-2, #1d8296))"></path></svg>'),
    ).toEqual([]);
    expect(
      tokensOf(element('<svg fill="var(--ui-chart-2, var(--chart-2, #1d8296))"></svg>')).map(
        (token) => token.label,
      ),
    ).toEqual(['--chart-2']);
    const card = element('<div class="bg-card"><p><i>x</i></p></div>');
    expect(inspect(card.querySelector('i') as Element)?.element).toBe(card);
  });
});
