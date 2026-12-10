// Exports the documentation of the landing (catalog + English and Spanish texts) to
// mcp/docs.json, the data the MCP server of the CLI serves. Runs before every build.
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(packageRoot, '..', '..');
const landing = path.join(repoRoot, 'apps', 'landing');
const docsDir = path.join(landing, 'src', 'app', 'docs');
const sourceRoot = path.join(packageRoot, 'src');
const output = path.join(packageRoot, 'mcp', 'docs.json');

// The catalog imports its siblings without an extension, as the Angular build allows.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && path.extname(specifier) === '' && context.parentURL?.startsWith('file:')) {
      const candidate = fileURLToPath(new URL(`${specifier}.ts`, context.parentURL));
      if (existsSync(candidate)) {
        specifier = pathToFileURL(candidate).href;
      }
    }
    const resolved = nextResolve(specifier, context);
    // The landing package does not declare a module type; its sources are ES modules.
    return resolved.url.endsWith('.ts') ? { ...resolved, format: 'module-typescript' } : resolved;
  },
});

const catalog = await import(pathToFileURL(path.join(docsDir, 'component-catalog.ts')).href);
const { buildExampleTs } = await import(pathToFileURL(path.join(docsDir, 'example-ts.ts')).href);
const texts = {
  en: JSON.parse(await readFile(path.join(landing, 'src', 'i18n', 'en.json'), 'utf8')),
  es: JSON.parse(await readFile(path.join(landing, 'src', 'i18n', 'es.json'), 'utf8')),
};
const registry = JSON.parse(await readFile(path.join(sourceRoot, 'registry.json'), 'utf8'));
const { SHOW_BLOCKS } = await import(pathToFileURL(path.join(docsDir, 'sections.ts')).href);
const blockRegistry = JSON.parse(await readFile(path.join(packageRoot, 'blocks', 'registry.json'), 'utf8'));
const owners = await exportOwners();

const missing = new Set();

function lookup(lang, key) {
  let value = texts[lang];
  for (const part of key.split('.')) {
    value = value?.[part];
  }
  return typeof value === 'string' ? value : undefined;
}

/** Text of a key in both languages; a missing translation falls back to the other one. */
function text(key) {
  if (key === undefined) {
    return undefined;
  }
  const en = lookup('en', key);
  const es = lookup('es', key);
  if (en === undefined && es === undefined) {
    missing.add(key);
    return undefined;
  }
  return { en: en ?? es, es: es ?? en };
}

function keys(list = []) {
  return list.map((binding) => ({ key: binding.key, description: text(binding.descriptionKey) }));
}

/** Folder of the library that exports each class, type and function. */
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

/** Registry entries a page needs, from the names its import statement brings in. */
function registryNames(importStatement) {
  const names = [];
  for (const statement of importStatement.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@cyrvane\/ui'/g)) {
    for (const raw of statement[1].split(',')) {
      const name = raw.replace(/^\s*type\s+/, '').trim();
      const owner = owners.get(name);
      if (owner !== undefined && registry.components[owner] !== undefined && !names.includes(owner)) {
        names.push(owner);
      }
    }
  }
  return names;
}

const categories = Object.fromEntries(
  catalog.DOCS_NAV.filter((category) => category.id !== 'guides').map((category) => [category.id, text(category.labelKey)]),
);

const components = catalog.COMPONENT_DOCS.map((doc) => ({
  slug: doc.slug,
  name: doc.name,
  category: doc.category,
  description: text(doc.descriptionKey),
  selector: doc.selector,
  importStatement: doc.importStatement,
  usageHtml: doc.usageHtml,
  registry: registryNames(doc.importStatement),
  api: doc.api.map((prop) => ({
    name: prop.name,
    type: prop.type,
    defaultValue: prop.defaultValue,
    description: text(prop.descriptionKey),
  })),
  emitters: (doc.emitters ?? []).map((emitter) => ({
    name: emitter.name,
    parameters: emitter.parameters,
    description: text(emitter.descriptionKey),
  })),
  methods: (doc.methods ?? []).map((method) => ({
    name: method.name,
    parameters: method.parameters,
    description: text(method.descriptionKey),
  })),
  templates: (doc.templates ?? []).map((template) => ({
    name: template.name,
    type: template.type,
    description: text(template.descriptionKey),
  })),
  interfaces: (doc.interfaces ?? []).map((item) => ({
    name: item.name,
    description: text(item.descriptionKey),
    props: item.props.map((prop) => ({ name: prop.name, type: prop.type, description: text(prop.descriptionKey) })),
  })),
  services: (doc.services ?? []).map((service) => ({
    name: service.name,
    description: text(service.descriptionKey),
    methods: service.methods.map((method) => ({
      name: method.name,
      parameters: method.parameters,
      description: text(method.descriptionKey),
    })),
  })),
  examples: (doc.examples ?? []).map((example) => ({
    id: example.id,
    title: text(example.titleKey),
    description: text(example.descriptionKey),
    html: example.usageHtml,
    ts: buildExampleTs({ slug: doc.slug, exampleId: example.id, html: example.usageHtml, usageTs: example.usageTs }),
  })),
  accessibility:
    doc.accessibility === undefined
      ? undefined
      : {
          screenReader: text(doc.accessibility.screenReaderKey),
          snippet: doc.accessibility.snippet,
          keyboard: [
            ...keys(doc.accessibility.keyboard),
            ...keys(doc.accessibility.buttonKeyboard),
            ...(doc.accessibility.extraKeyboards ?? []).flatMap((table) => keys(table.keys)),
          ],
        },
}));

// Blocks, only once they are public (SHOW_BLOCKS in the landing). Their code is not
// copied here: the MCP server reads it from the blocks folder of the package.
const blocks = SHOW_BLOCKS
  ? Object.entries(blockRegistry.blocks).map(([slug, block]) => ({
      slug,
      name: text(`blocks.items.${slug}.name`),
      description: text(`blocks.items.${slug}.description`),
      // The page of the docs that shows it: its own, or the section of a variant in a shared page.
      path: block.page === undefined ? `/blocks/${slug}` : `/blocks/${block.page}#${block.variant}`,
      group: block.group,
      groupName: text(`blocks.groups.${block.group}`),
      category: block.category,
      categoryName: text(`blocks.categories.${block.category}.name`),
      categoryDescription: text(`blocks.categories.${block.category}.description`),
    }))
  : [];

const packageJson = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
await mkdir(path.dirname(output), { recursive: true });
await writeFile(
  output,
  `${JSON.stringify({ version: packageJson.version, categories, components, blocks }, null, 1)}\n`,
);

console.log(`docs: ${components.length} components, ${blocks.length} blocks -> ${path.relative(packageRoot, output)}`);

// llms.txt and llms-full.txt of the landing: an index of the docs and the whole reference in one
// file, written for language models. English only; links are relative to the site.
const { renderBlock, renderComponent } = await import(pathToFileURL(path.join(packageRoot, 'bin', 'mcp-server.js')).href);
const en = (key) => lookup('en', key);
const guides = catalog.DOCS_NAV.find((category) => category.id === 'guides')?.links ?? [];
const intro = en('llms.summary') ?? '';
const index = [
  '# Cyrvane UI',
  `> ${intro}`,
  en('llms.details') ?? '',
  '## Guides',
  guides
    .map((link) => {
      const lede = en(`guides.${link.slug}.lede`) ?? (link.slug === 'mcp-server' ? en('mcpServer.lede') : undefined);
      // Guides without content yet are left out.
      return lede ? `- [${en(link.labelKey) ?? link.slug}](${link.route}): ${lede}` : '';
    })
    .filter(Boolean)
    .join('\n'),
  ...catalog.DOCS_NAV.filter((category) => category.id !== 'guides').flatMap((category) => [
    `## ${categories[category.id]?.en ?? category.id}`,
    components
      .filter((doc) => doc.category === category.id)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((doc) => `- [${doc.name}](/components/${doc.slug}): ${doc.description?.en ?? ''}`)
      .join('\n'),
  ]),
  ...(blocks.length > 0
    ? [
        '## Blocks',
        `Screens built with the components, copied into a project with \`npx @cyrvane/ui add <block>\`. Index: [Blocks](/blocks).`,
        blocks.map((block) => `- [${block.name.en}](${block.path}): ${block.description.en}`).join('\n'),
      ]
    : []),
  '## Optional',
  `- [Full reference](/llms-full.txt): every component with its API, examples and accessibility notes${blocks.length > 0 ? ', and every block with its code' : ''}, in one file.`,
].join('\n\n');
const blockSources = await Promise.all(
  blocks.map(async (block) => {
    const files = {};
    for (const file of blockRegistry.blocks[block.slug].files) {
      files[file] = (await readFile(path.join(packageRoot, 'blocks', block.slug, file), 'utf8')).replace(/\r\n/g, '\n');
    }
    return renderBlock(block, blockRegistry.blocks[block.slug], files, 'en');
  }),
);
const full = [`# Cyrvane UI\n\n> ${intro}`, ...components.map((doc) => renderComponent(doc, 'en')), ...blockSources].join('\n\n---\n\n');
await writeFile(path.join(landing, 'public', 'llms.txt'), `${index}\n`);
await writeFile(path.join(landing, 'public', 'llms-full.txt'), `${full}\n`);
console.log('docs: llms.txt and llms-full.txt -> apps/landing/public');
if (missing.size > 0) {
  console.warn(`docs: ${missing.size} texts without translation, e.g. ${[...missing].slice(0, 5).join(', ')}`);
}
