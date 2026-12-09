// Splits the translations in src/i18n into the files the site loads, under public/i18n:
// - <lang>.json: every text except the details of each component (API, examples, accessibility),
//   which keeps only its name and description for lists, search and titles.
// - components/<slug>.<lang>.json: the details of one component, loaded with its page. It also
//   includes the components whose texts its page borrows (for example Multi Select uses Select's).
// Runs before `start` and `build`; run it by hand after editing the translations while serving.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = join(import.meta.dirname, '..');
const sourceDir = join(root, 'src', 'i18n');
const outDir = join(root, 'public', 'i18n');
const docsDir = join(root, 'src', 'app', 'docs');
const LANGS = ['en', 'es'];

/** Slugs whose texts each component page uses, read from its catalog file and the API lists it imports. */
function borrowedSlugs() {
  const referenced = (text) => new Set([...text.matchAll(/components\.([a-z0-9-]+)\./g)].map((match) => match[1]));
  const shared = readFileSync(join(docsDir, 'field-docs-api.ts'), 'utf8');
  const lists = new Map(
    shared.split('\nexport const ').slice(1).map((block) => [block.match(/^\w+/)[0], referenced(block)]),
  );
  const result = new Map();
  for (const file of readdirSync(join(docsDir, 'catalog')).filter((name) => name.endsWith('.ts'))) {
    const slug = basename(file, '.ts');
    const text = readFileSync(join(docsDir, 'catalog', file), 'utf8');
    const slugs = referenced(text);
    for (const [name, listSlugs] of lists) {
      if (new RegExp(`\\b${name}\\b`).test(text)) listSlugs.forEach((item) => slugs.add(item));
    }
    slugs.delete('shared');
    slugs.add(slug);
    result.set(slug, [...slugs]);
  }
  return result;
}

const borrowed = borrowedSlugs();
rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'components'), { recursive: true });

for (const lang of LANGS) {
  const all = JSON.parse(readFileSync(join(sourceDir, `${lang}.json`), 'utf8'));
  const { shared, ...components } = all.components;

  const summaries = Object.fromEntries(
    Object.entries(components).map(([slug, texts]) => [slug, { name: texts.name, description: texts.description }]),
  );
  writeFileSync(join(outDir, `${lang}.json`), JSON.stringify({ ...all, components: { shared, ...summaries } }));

  for (const slug of Object.keys(components)) {
    const slugs = borrowed.get(slug) ?? [slug];
    const details = Object.fromEntries(slugs.filter((item) => components[item]).map((item) => [item, components[item]]));
    writeFileSync(join(outDir, 'components', `${slug}.${lang}.json`), JSON.stringify({ components: details }));
  }
}
console.log(`i18n: ${LANGS.length} languages, ${borrowed.size} components`);
