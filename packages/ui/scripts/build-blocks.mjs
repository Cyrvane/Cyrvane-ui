// Reads blocks/blocks.json and the folder of each block, and writes:
// - blocks/registry.json: what the CLI needs to copy a block (components, packages, files).
// - the block index of the landing and one module per block with the text of its files.
// The components a block needs come from its imports of '@ui'; the packages, from its other
// imports that are not Angular. Run it after adding or changing a block:
//   pnpm --filter @cyrvane/ui blocks:build
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(packageRoot, '..', '..');
const blocksRoot = path.join(packageRoot, 'blocks');
const sourceRoot = path.join(packageRoot, 'src');
const landing = path.join(repoRoot, 'apps', 'landing');
const output = path.join(landing, 'src', 'app', 'docs', 'blocks');

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const manifest = JSON.parse(await readFile(path.join(blocksRoot, 'blocks.json'), 'utf8'));
const registry = JSON.parse(await readFile(path.join(sourceRoot, 'registry.json'), 'utf8'));
const landingPackage = JSON.parse(await readFile(path.join(landing, 'package.json'), 'utf8'));
const versions = { ...landingPackage.devDependencies, ...landingPackage.dependencies };
const texts = {
  en: JSON.parse(await readFile(path.join(landing, 'src', 'i18n', 'en.json'), 'utf8')),
  es: JSON.parse(await readFile(path.join(landing, 'src', 'i18n', 'es.json'), 'utf8')),
};
const owners = await exportOwners();
const problems = [];

function lookup(lang, key) {
  let value = texts[lang];
  for (const part of key.split('.')) {
    value = value?.[part];
  }
  return typeof value === 'string' ? value : undefined;
}

/** Checks that a text exists in both languages and returns the English one, as the CLI speaks it. */
function requireText(key) {
  for (const lang of ['en', 'es']) {
    if (lookup(lang, key) === undefined) {
      problems.push(`missing text ${key} (${lang})`);
    }
  }
  return lookup('en', key) ?? '';
}

/** Folder of the library that exports each class, type, function and constant. */
async function exportOwners() {
  const map = new Map();
  const folders = (await readdir(sourceRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory());
  for (const folder of folders) {
    const files = await readdir(path.join(sourceRoot, folder.name), { recursive: true });
    for (const file of files) {
      if (!file.endsWith('.ts') || file.endsWith('.spec.ts')) {
        continue;
      }
      const code = await readFile(path.join(sourceRoot, folder.name, file), 'utf8');
      for (const match of code.matchAll(/^export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|interface|type|function|const|enum)\s+(\w+)/gm)) {
        if (!map.has(match[1])) {
          map.set(match[1], folder.name);
        }
      }
    }
  }
  return map;
}

/** Component folders, packages and relative files a file imports. */
function scanImports(code, file) {
  const components = new Set();
  const packages = new Set();
  for (const match of code.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*'@ui'/g)) {
    for (const raw of match[1].split(',')) {
      const name = raw.replace(/^\s*type\s+/, '').split(/\s+as\s+/)[0].trim();
      if (name === '') {
        continue;
      }
      const owner = owners.get(name);
      if (owner === undefined || registry.components[owner] === undefined) {
        problems.push(`${file}: '${name}' is not exported by a component of the library`);
        continue;
      }
      components.add(owner);
    }
  }
  for (const match of code.matchAll(/from\s*'([^'.][^']*)'/g)) {
    const specifier = match[1];
    if (specifier === '@ui' || specifier.startsWith('@angular/') || specifier === 'rxjs' || specifier.startsWith('rxjs/')) {
      continue;
    }
    const name = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
    const version = versions[name];
    if (version === undefined) {
      problems.push(`${file}: the package ${name} is not a dependency of the landing`);
      continue;
    }
    packages.add(`${name}@${version}`);
  }
  if (/from\s*'@cyrvane\/ui'/.test(code)) {
    problems.push(`${file}: import the library from '@ui', the alias the CLI sets up`);
  }
  return { components, packages };
}

const groups = [];
const blocks = [];
const seen = new Set();
for (const group of manifest.groups) {
  requireText(`blocks.groups.${group.id}`);
  const categories = [];
  for (const category of group.categories) {
    requireText(`blocks.categories.${category.id}.name`);
    requireText(`blocks.categories.${category.id}.description`);
    const slugs = [];
    for (const item of category.blocks) {
      const entry = typeof item === 'string' ? { slug: item } : item;
      const { slug } = entry;
      if (!SLUG.test(slug) || seen.has(slug)) {
        problems.push(`block "${slug}" has an invalid or repeated slug`);
        continue;
      }
      // `cyrvane-ui add <name>` takes components and blocks alike.
      if (registry.components[slug] !== undefined) {
        problems.push(`block "${slug}" has the name of a component`);
        continue;
      }
      seen.add(slug);
      const folder = path.join(blocksRoot, slug);
      const main = `${slug}.block.ts`;
      if (!existsSync(path.join(folder, main))) {
        problems.push(`block "${slug}" has no ${main}`);
        continue;
      }
      const files = (await readdir(folder, { recursive: true }))
        .map((file) => file.replaceAll('\\', '/'))
        .filter((file) => (file.endsWith('.ts') || file.endsWith('.css')) && !file.endsWith('.spec.ts'))
        .sort((a, b) => (a === main ? -1 : b === main ? 1 : a.localeCompare(b)));
      const sources = {};
      const components = new Set();
      const packages = new Set();
      for (const file of files) {
        const code = (await readFile(path.join(folder, file), 'utf8')).replace(/\r\n/g, '\n');
        sources[file] = code;
        const found = scanImports(code, `${slug}/${file}`);
        found.components.forEach((name) => components.add(name));
        found.packages.forEach((name) => packages.add(name));
      }
      const component = /@Component\(\{[\s\S]*?selector:\s*'([^']+)'[\s\S]*?\}\)\s*export\s+class\s+(\w+)/.exec(sources[main]);
      if (component === null) {
        problems.push(`${slug}/${main} does not export a component with a selector`);
        continue;
      }
      blocks.push({
        slug,
        group: group.id,
        category: category.id,
        selector: component[1],
        className: component[2],
        height: entry.height,
        description: requireText(`blocks.items.${slug}.description`),
        dependencies: [...components].sort(),
        packages: [...packages].sort(),
        files,
        sources,
      });
      requireText(`blocks.items.${slug}.name`);
      slugs.push(slug);
    }
    if (slugs.length > 0) {
      categories.push({ id: category.id, blocks: slugs });
    }
  }
  groups.push({ id: group.id, categories });
}

if (problems.length > 0) {
  console.error(`blocks: ${problems.length} problems\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

// The registry of the CLI, next to the blocks it describes.
const registryBlocks = Object.fromEntries(
  blocks.map((block) => [
    block.slug,
    {
      description: block.description,
      group: block.group,
      category: block.category,
      selector: block.selector,
      dependencies: block.dependencies,
      ...(block.packages.length > 0 ? { packages: block.packages } : {}),
      files: block.files,
    },
  ]),
);
await writeFile(path.join(blocksRoot, 'registry.json'), `${JSON.stringify({ blocks: registryBlocks }, null, 2)}\n`);

// The index of the landing: groups, categories and how to load each block and its code.
const header = '// Generated by packages/ui/scripts/build-blocks.mjs from packages/ui/blocks. Do not edit.\n';
const quote = (value) => `'${value}'`;
const index = [
  header,
  "import type { BlockEntry, BlockGroup, BlockLoader, BlockSourceLoader } from './block-types';\n",
  `export const BLOCK_GROUPS: readonly BlockGroup[] = ${JSON.stringify(groups.filter((group) => group.categories.length > 0), null, 2)};\n`,
  `export const BLOCKS: Readonly<Record<string, BlockEntry>> = {`,
  ...blocks.map((block) => {
    const entry = {
      slug: block.slug,
      group: block.group,
      category: block.category,
      selector: block.selector,
      ...(block.height ? { height: block.height } : {}),
      dependencies: block.dependencies,
      packages: block.packages,
      files: block.files,
    };
    return `  ${quote(block.slug)}: ${JSON.stringify(entry)},`;
  }),
  '};\n',
  '/** The component of each block, in a chunk of its own. */',
  'export const BLOCK_LOADERS: Readonly<Record<string, BlockLoader>> = {',
  ...blocks.map(
    (block) =>
      `  ${quote(block.slug)}: () => import('@cyrvane/blocks/${block.slug}/${block.slug}.block').then((m) => m.${block.className}),`,
  ),
  '};\n',
  '/** The text of the files of each block, loaded when its code is shown. */',
  'export const BLOCK_SOURCES: Readonly<Record<string, BlockSourceLoader>> = {',
  ...blocks.map((block) => `  ${quote(block.slug)}: () => import('./sources/${block.slug}').then((m) => m.SOURCES),`),
  '};\n',
].join('\n');

await rm(path.join(output, 'sources'), { recursive: true, force: true });
await mkdir(path.join(output, 'sources'), { recursive: true });
await writeFile(path.join(output, 'block-index.ts'), index);
for (const block of blocks) {
  const entries = block.files.map((file) => `  ${quote(file)}: ${JSON.stringify(block.sources[file])},`);
  await writeFile(
    path.join(output, 'sources', `${block.slug}.ts`),
    `${header}export const SOURCES: Readonly<Record<string, string>> = {\n${entries.join('\n')}\n};\n`,
  );
}

console.log(`blocks: ${blocks.length} blocks in ${groups.reduce((total, group) => total + group.categories.length, 0)} categories`);
