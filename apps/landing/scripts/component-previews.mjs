// Takes a picture of every component, in the light and the dark scheme, for the component cards and
// the preview in the docs menu. Each picture is the preview alone, as /components/view/:slug opens it,
// with what the demo can open (a menu, a select, a speed dial) open. It is cut around what shows, at
// 16:10 with a margin, and taken at the resolution that makes it 960 by 600: a badge and a chart both
// fill the picture, and what opens stays where the page placed it.
// It needs the dev server running (pnpm dev); run it again after changing a demo:
//   pnpm --filter cyrvane-ui-landing components:previews             every component
//   pnpm --filter cyrvane-ui-landing components:previews button tag  only those
// E2E_BASE_URL points it to another server, as for the end-to-end tests.
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const landing = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(landing, 'public', 'images', 'components');
const baseUrl = process.env['E2E_BASE_URL'] ?? 'http://localhost:4201';

const { COMPONENT_INDEX } = await import(pathToFileURL(path.join(landing, 'src', 'app', 'docs', 'component-index.ts')).href);
const all = COMPONENT_INDEX.map((item) => item.slug);
const wanted = process.argv.slice(2);
const unknown = wanted.filter((slug) => !all.includes(slug));
if (unknown.length > 0) {
  console.error(`components: unknown ${unknown.join(', ')}`);
  process.exit(1);
}
const slugs = wanted.length > 0 ? wanted : all;
const SCHEMES = ['light', 'dark'];

/** A window with room around the demo for what opens, and the size of every picture. */
const VIEWPORT = { width: 1280, height: 900 };
const PICTURE = { width: 960, height: 600 };
const RATIO = PICTURE.width / PICTURE.height;
/** The margin around what shows, as a share of its size, and the smallest cut, so a tiny demo is not huge. */
const MARGIN = 0.12;
const MIN = { width: 150, height: 94 };

/**
 * Only for the picture: no room kept for a scrollbar, no button to scroll up nor toasts of the site,
 * and the demo on a layer of its own, as headless Chromium paints translucent backgrounds in tiles
 * of slightly different shades.
 */
const PICTURE_STYLES = `
  html { scrollbar-gutter: auto !important; overflow: hidden !important; }
  cyr-scroll-top { display: none !important; }
  main { will-change: transform; }
`;
/** The toasts of the site, hidden in every picture but the one of the toast itself. */
const TOASTS_HIDDEN = 'cyr-toast { display: none !important; }';

/**
 * What opens a demo whose trigger does not say it opens something: a click on its first button, the
 * pointer resting on it, a right click on its area, or a few characters typed in its field.
 */
const ACTIONS = {
  'confirm-dialog': 'click',
  'confirm-popup': 'click',
  dialog: 'click',
  drawer: 'click',
  popover: 'click',
  toast: 'click',
  tooltip: 'hover',
  'context-menu': 'contextmenu',
  autocomplete: { type: 'a' },
  mention: { type: '@' },
  // Shown as it is: the picker is the component, its format menu is not.
  'input-color': 'none',
  // The editor with its text: its block style and color pickers stay closed.
  'text-editor': 'none',
  // The week with its events: the menu of views stays closed.
  calendar: 'none',
  // The sheet with its numbers: the menus of the toolbar stay closed.
  spreadsheet: 'none',
  // A signature drawn on the pad, so it is not an empty box.
  'signature-pad': 'sign',
};

/** How some demos are laid out for their picture only, so they read at the size of a card. */
const LAYOUTS = {
  // Two of the fields, one under the other, instead of a wall of seven.
  'key-filter': `
    main .demo > div { flex-direction: column !important; flex-wrap: nowrap !important; }
    main .demo > div > :nth-child(n + 3) { display: none !important; }
  `,
  // The pad with its signature; the image the demo exports from it is not part of the component.
  'signature-pad': `
    main .demo img { display: none !important; }
  `,
  // Narrower columns, so the whole board fits instead of a column cut at the edge.
  kanban: `
    main cyr-kanban section:not(.w-11) { width: 12rem !important; }
  `,
  // The buttons in a grid instead of one long row.
  button: `
    main .demo .row { display: grid !important; grid-template-columns: repeat(2, max-content); gap: 0.75rem; justify-items: start; }
  `,
};

/**
 * A signature, as points on a pad from 0 to 1: a run of cursive loops (a stretched cycloid, whose
 * loops come out as handwriting) that rises a little and ends in a tail.
 */
const SIGNATURE = (() => {
  const points = [];
  const turns = 5;
  for (let step = 0; step <= 160; step++) {
    const t = (step / 160) * turns * 2 * Math.PI;
    const x = 0.14 + (t - 1.5 * Math.sin(t)) / (turns * 2 * Math.PI) * 0.62;
    const y = 0.56 - 0.16 * (1 - Math.cos(t)) / 2 - 0.05 * (step / 160);
    points.push([x, y]);
  }
  // The tail, sweeping down and right.
  for (let step = 1; step <= 20; step++) {
    const k = step / 20;
    points.push([0.76 + 0.12 * k, 0.51 + 0.12 * Math.sin(k * Math.PI)]);
  }
  return [points];
})();

/** Draws the signature on the first canvas of the demo with the mouse, stroke by stroke. */
async function sign(page) {
  const box = await page.locator('main canvas').first().boundingBox();
  if (box === null) return;
  for (const stroke of SIGNATURE) {
    const [first, ...rest] = stroke;
    await page.mouse.move(box.x + first[0] * box.width, box.y + first[1] * box.height);
    await page.mouse.down();
    for (const [x, y] of rest) {
      await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 2 });
    }
    await page.mouse.up();
  }
}

await mkdir(output, { recursive: true });
// A full run drops the pictures of components that no longer exist; the folder itself stays, so a
// dev server that is running keeps serving it.
if (wanted.length === 0) {
  const expected = new Set(all.flatMap((slug) => SCHEMES.map((scheme) => `${slug}-${scheme}.jpg`)));
  for (const file of await readdir(output)) {
    if (!expected.has(file)) {
      await rm(path.join(output, file), { force: true });
    }
  }
}

/** Where to measure a demo whose result shows away from its trigger: a toast in its corner. */
const SCOPES = { toast: 'cyr-toast' };

/** The first control of the demo that opens something: a menu, a listbox, a dial, a panel. */
const OPENER = 'main [aria-haspopup]:not([aria-haspopup="false"]), main [aria-expanded="false"]';

/** Loads the preview of a component with what it can open open, ready for a picture. */
async function prepare(page, slug) {
  await page.goto(`${baseUrl}/components/view/${slug}`, { waitUntil: 'load' });
  await page.locator('main app-component-demo').waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: PICTURE_STYLES + (slug === 'toast' ? '' : TOASTS_HIDDEN) + (LAYOUTS[slug] ?? '') });
  await page.waitForTimeout(300);
  const action = ACTIONS[slug];
  const options = { timeout: 3_000 };
  if (action === 'click') {
    await page.locator('main button').first().click(options).catch(() => undefined);
  } else if (action === 'hover') {
    await page.locator('main button, main a, main [tabindex="0"]').first().hover(options).catch(() => undefined);
  } else if (action === 'none') {
    // Nothing to open.
  } else if (action === 'sign') {
    await sign(page);
  } else if (action === 'contextmenu') {
    await page.locator('main app-component-demo .demo > *').first().click({ ...options, button: 'right' }).catch(() => undefined);
  } else if (typeof action === 'object') {
    const field = page.locator('main input, main textarea, main [contenteditable="true"]').first();
    await field.click(options).catch(() => undefined);
    await page.keyboard.type(action.type, { delay: 60 });
  } else {
    const opener = page.locator(OPENER).first();
    if ((await opener.count()) > 0) {
      await opener.click(options).catch(() => undefined);
    }
  }
  await page.waitForTimeout(600);
}

/**
 * The box of what shows on the page, in window pixels: text, pictures, controls, drawn shapes, and
 * boxes with a background, a border or a shadow. Empty boxes, such as the frame of a chart or a layer
 * that catches the pointer, do not count, so a pie in a wide frame is measured by the pie.
 */
function contentBox(scope) {
  // A colour with no alpha left, in any notation the browser reports (rgba, oklab, oklch).
  const clear = (color) => /transparent|,\s*0(\.0+)?\)$|\/\s*0(\.0+)?\)$/.test(color);
  const painted = (style) =>
    !clear(style.backgroundColor) ||
    ['Top', 'Right', 'Bottom', 'Left'].some((side) => style[`border${side}Style`] !== 'none' && parseFloat(style[`border${side}Width`]) > 0) ||
    style.boxShadow !== 'none';
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  // Text only for screen readers (the data table of a chart, a live region) is clipped away.
  const hidden = new Map();
  const clipped = (node) => {
    if (node === null || node === document.body) return false;
    if (!hidden.has(node)) {
      const style = getComputedStyle(node);
      const own = node.classList.contains('sr-only') || style.clip !== 'auto' || (style.clipPath !== 'none' && style.clipPath !== '');
      hidden.set(node, own || clipped(node.parentElement));
    }
    return hidden.get(node);
  };
  // What a scrolling or clipping box hides is cut by it: only the part in view counts.
  const scrollers = new Map();
  const visibleRect = (element, rect) => {
    let { left, top, right, bottom } = rect;
    for (let node = element.parentElement; node !== null && node !== document.body; node = node.parentElement) {
      if (!scrollers.has(node)) {
        const style = getComputedStyle(node);
        const cuts = /(hidden|auto|scroll|clip)/.test(style.overflowX + style.overflowY);
        scrollers.set(node, cuts ? node.getBoundingClientRect() : null);
      }
      const box = scrollers.get(node);
      if (box !== null) {
        left = Math.max(left, box.left);
        top = Math.max(top, box.top);
        right = Math.min(right, box.right);
        bottom = Math.min(bottom, box.bottom);
      }
    }
    return right - left >= 1 && bottom - top >= 1 ? { left, top, right, bottom } : null;
  };
  const main = document.querySelector('main');
  for (const element of document.body.querySelectorAll('*')) {
    if (element.closest('h1, script, style, link')) continue;
    // The view and what holds it paint the background of the whole window, not the demo.
    if (main !== null && (element === main || element.contains(main))) continue;
    if (clipped(element)) continue;
    // Some demos show their result away from the trigger: only that part counts.
    if (scope !== null && element.closest(scope) === null) continue;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;
    const full = element.getBoundingClientRect();
    if (full.width < 1 || full.height < 1) continue;
    // A backdrop over the whole window is not part of what opened.
    if (full.width >= window.innerWidth * 0.95 && full.height >= window.innerHeight * 0.95) continue;
    const rect = visibleRect(element, full);
    if (rect === null) continue;
    const tag = element.tagName.toLowerCase();
    let shows = false;
    if (element instanceof SVGGraphicsElement && !(element instanceof SVGSVGElement) && tag !== 'g') {
      shows = (style.fill !== 'none' && !clear(style.fill)) || (style.stroke !== 'none' && !clear(style.stroke));
    } else if (['img', 'canvas', 'input', 'textarea', 'select', 'video', 'iframe'].includes(tag)) {
      shows = true;
    } else if (!(element instanceof SVGElement)) {
      const ownText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');
      shows = ownText || painted(style);
    }
    if (!shows) continue;
    left = Math.min(left, rect.left);
    top = Math.min(top, rect.top);
    right = Math.max(right, rect.right);
    bottom = Math.max(bottom, rect.bottom);
  }
  return Number.isFinite(left) ? { left, top, right, bottom } : null;
}

/** Grows a box by the margin and to 16:10 around its centre, and keeps it inside the window. */
function cut(box) {
  const width0 = box.right - box.left;
  const height0 = box.bottom - box.top;
  let width = Math.max(width0 * (1 + MARGIN * 2), MIN.width);
  let height = Math.max(height0 * (1 + MARGIN * 2), MIN.height);
  if (width / height > RATIO) height = width / RATIO;
  else width = height * RATIO;
  width = Math.min(width, VIEWPORT.width);
  height = Math.min(height, VIEWPORT.height, width / RATIO);
  width = height * RATIO;
  const x = Math.min(Math.max((box.left + box.right) / 2 - width / 2, 0), VIEWPORT.width - width);
  const y = Math.min(Math.max((box.top + box.bottom) / 2 - height / 2, 0), VIEWPORT.height - height);
  return { x, y, width, height };
}

const browser = await chromium.launch();
const failed = [];
try {
  // 1. Where each preview shows, measured once: the layout is the same in both schemes.
  const cuts = new Map();
  {
    const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'reduce' });
    const page = await context.newPage();
    for (const slug of slugs) {
      try {
        await prepare(page, slug);
        const box = await page.evaluate(contentBox, SCOPES[slug] ?? null);
        if (box === null) throw new Error('nothing shows');
        cuts.set(slug, cut(box));
      } catch (error) {
        failed.push(`${slug}: ${error.message.split('\n')[0]}`);
      }
    }
    await context.close();
  }

  // 2. Each picture at the resolution that turns its cut into 960 by 600.
  for (const scheme of SCHEMES) {
    for (const [slug, clip] of cuts) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: PICTURE.width / clip.width,
        reducedMotion: 'reduce',
      });
      await context.addInitScript((value) => localStorage.setItem('cyrvane-color-scheme', value), scheme);
      try {
        const page = await context.newPage();
        await prepare(page, slug);
        await page.screenshot({ path: path.join(output, `${slug}-${scheme}.jpg`), type: 'jpeg', quality: 80, clip });
        console.log(`components: ${slug} (${scheme})`);
      } catch (error) {
        failed.push(`${slug} (${scheme}): ${error.message.split('\n')[0]}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

if (failed.length > 0) {
  console.error(`components: ${failed.length} failed\n- ${failed.join('\n- ')}`);
  process.exit(1);
}
console.log(`components: ${slugs.length * SCHEMES.length} previews -> ${path.relative(landing, output)}`);
