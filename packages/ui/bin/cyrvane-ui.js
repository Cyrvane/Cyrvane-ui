#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
  access,
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const sourceRoot = path.join(packageRoot, "src");
const blocksRoot = path.join(packageRoot, "blocks");
const DEFAULT_BLOCKS_PATH = "src/app/blocks";
// Where the app serves the flags of country-flag from: flags/ar.svg.
const FLAGS_PATH = "public/flags";

const command = process.argv[2];
const commandArgs = process.argv.slice(3);

/** Files that already existed and were left untouched, reported once at the end. */
let keptFiles = 0;

try {
  await run();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}

async function run() {
  if (command === "list") {
    await list();
  } else if (command === "init") {
    await init(commandArgs);
    reportKept();
  } else if (command === "add") {
    await add(commandArgs);
    reportKept();
  } else if (command === "mcp") {
    const { startMcpServer } = await import("./mcp-server.js");
    await startMcpServer(packageRoot);
  } else {
    printHelp();
    if (command !== undefined && command !== "help" && command !== "--help") {
      process.exitCode = 1;
    }
  }
}

function reportKept() {
  if (keptFiles > 0) {
    console.log(`${keptFiles} file(s) already existed and were kept. Use --overwrite to replace them.`);
  }
}

function printHelp() {
  console.log(`cyrvane-ui

  cyrvane-ui init [--path src/app/shared/ui]
  cyrvane-ui add <component|block...> [--all] [--overwrite] [--path src/app/shared/ui] [--blocks-path src/app/blocks]
  cyrvane-ui list
  cyrvane-ui mcp

init prepares Tailwind, the @ui alias and the dependencies.
add copies the source of the components into the project, with their dependencies.
A block is copied to its own folder under --blocks-path, with the components it uses.
--all copies the whole catalog of components.
list shows the components and the blocks that can be added.
mcp starts the MCP server with the documentation, for AI assistants.
`);
}

async function list() {
  const registry = await readRegistry();
  const names = Object.keys(registry.components).sort();
  console.log("Components\n");
  for (const name of names) {
    const component = registry.components[name];
    console.log(`${name.padEnd(22)} ${component.description}`);
  }
  const blocks = Object.entries((await readBlockRegistry()).blocks);
  if (blocks.length === 0) {
    return;
  }
  console.log("\nBlocks");
  let category = "";
  for (const [slug, block] of blocks) {
    if (block.category !== category) {
      category = block.category;
      console.log(`\n  ${block.group} / ${category}\n`);
    }
    console.log(`${slug.padEnd(22)} ${block.description}`);
  }
}

async function init(args) {
  const projectRoot = await findProjectRoot(process.cwd());
  const parsed = parseArgs(args);
  const config = await resolveConfig(projectRoot, parsed.path);
  await preflight(projectRoot, config);
  await ensureDependencies(projectRoot);
  await ensurePaths(projectRoot, config.path);
  await copySupport(projectRoot, config.path, false);
  await ensureStyleImport(projectRoot, config);
  await writeConfig(projectRoot, config);
  console.log(`Done. Alias @ui -> ${config.path}`);
}

async function add(args) {
  const projectRoot = await findProjectRoot(process.cwd());
  const parsed = parseArgs(args);
  const config = await resolveConfig(projectRoot, parsed.path, parsed.blocksPath);
  const registry = await readRegistry();
  const blockRegistry = await readBlockRegistry();
  const requested = parsed.all
    ? Object.keys(registry.components)
    : parsed.names;
  if (requested.length === 0) {
    throw new Error("Name at least one component or block, or use --all.");
  }
  // A name is a component or a block; a block brings the components it uses.
  const blocks = requested.filter(
    (name) => registry.components[name] === undefined && blockRegistry.blocks[name] !== undefined,
  );
  const components = [
    ...requested.filter((name) => !blocks.includes(name)),
    ...blocks.flatMap((name) => blockRegistry.blocks[name].dependencies),
  ];
  const ordered = [];
  const seen = new Set();
  for (const name of components) {
    resolveComponent(name, registry, ordered, seen);
  }
  const packages = [
    ...new Set([
      ...ordered.flatMap((name) => registry.components[name].packages ?? []),
      ...blocks.flatMap((name) => blockRegistry.blocks[name].packages ?? []),
    ]),
  ];
  if (blocks.length > 0 && config.blocksPath === undefined) {
    config.blocksPath = DEFAULT_BLOCKS_PATH;
  }
  await preflight(projectRoot, config);
  await ensureDependencies(projectRoot, packages);
  await ensurePaths(projectRoot, config.path);
  await copySupport(projectRoot, config.path, parsed.overwrite);
  const destinationRoot = path.join(projectRoot, config.path);
  for (const name of ordered) {
    await copyComponent(name, destinationRoot, parsed.overwrite);
  }
  await updateBarrel(destinationRoot, ordered);
  if (ordered.includes("country-flag")) {
    await copyFlags(projectRoot, parsed.overwrite);
  }
  for (const name of blocks) {
    await copyBlock(name, blockRegistry.blocks[name], path.join(projectRoot, config.blocksPath), parsed.overwrite);
  }
  await ensureStyleImport(projectRoot, config);
  await writeConfig(projectRoot, config);
  console.log(`Added: ${ordered.join(", ")}`);
  if (ordered.includes("country-flag")) {
    console.log(`Flags: ${FLAGS_PATH} (served as flags/<code>.svg)`);
  }
  for (const name of blocks) {
    const block = blockRegistry.blocks[name];
    const folder = `${config.blocksPath.replaceAll("\\", "/")}/${name}`;
    console.log(`Block ${name}: ${folder}/${block.files[0]}, selector <${block.selector}>`);
  }
}

function parseArgs(args) {
  const parsed = { all: false, overwrite: false, path: "", blocksPath: "", names: [] };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--all") {
      parsed.all = true;
      continue;
    }
    if (arg === "--overwrite") {
      parsed.overwrite = true;
      continue;
    }
    if (arg === "--path") {
      const value = args[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error("--path needs a value.");
      }
      parsed.path = value;
      index += 1;
      continue;
    }
    if (arg === "--blocks-path") {
      const value = args[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error("--blocks-path needs a value.");
      }
      parsed.blocksPath = value;
      index += 1;
      continue;
    }
    if (arg.startsWith("--")) {
      throw new Error(`Unknown option: ${arg}`);
    }
    parsed.names.push(arg);
  }
  return parsed;
}

async function readRegistry() {
  const text = await readFile(path.join(sourceRoot, "registry.json"), "utf8");
  const registry = JSON.parse(text);
  return { ...registry, components: ownNames(registry.components) };
}

/** The same entries without the names every object has, so "constructor" is an unknown component. */
function ownNames(entries) {
  return Object.assign(Object.create(null), entries);
}

/** The blocks, from blocks/registry.json; none when the package has no blocks. */
async function readBlockRegistry() {
  const file = path.join(blocksRoot, "registry.json");
  if (!(await exists(file))) {
    return { blocks: ownNames({}) };
  }
  const registry = JSON.parse(await readFile(file, "utf8"));
  return { ...registry, blocks: ownNames(registry.blocks) };
}

function resolveComponent(name, registry, ordered, seen) {
  if (seen.has(name)) {
    return;
  }
  const component = registry.components[name];
  if (component === undefined) {
    throw new Error(
      `There is no component or block "${name}". Run cyrvane-ui list to see them.`,
    );
  }
  seen.add(name);
  for (const dependency of component.dependencies) {
    resolveComponent(dependency, registry, ordered, seen);
  }
  ordered.push(name);
}

async function findProjectRoot(start) {
  let current = path.resolve(start);
  for (;;) {
    if (await exists(path.join(current, "angular.json"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error(
        "angular.json not found. Run the command inside an Angular project.",
      );
    }
    current = parent;
  }
}

async function resolveConfig(projectRoot, pathOverride, blocksPathOverride = "") {
  const configPath = path.join(projectRoot, "cyrvane-ui.json");
  let stored = { path: "src/app/shared/ui", style: "src/styles.css" };
  if (await exists(configPath)) {
    stored = JSON.parse(await readFile(configPath, "utf8"));
  }
  if (pathOverride.length > 0) {
    stored.path = pathOverride;
  }
  if (blocksPathOverride.length > 0) {
    stored.blocksPath = blocksPathOverride;
  }
  if (typeof stored.path !== "string" || stored.path.length === 0) {
    throw new Error("cyrvane-ui.json has no path.");
  }
  if (typeof stored.style !== "string" || stored.style.length === 0) {
    throw new Error("cyrvane-ui.json has no style.");
  }
  if (stored.blocksPath !== undefined && (typeof stored.blocksPath !== "string" || stored.blocksPath.length === 0)) {
    throw new Error("cyrvane-ui.json has an empty blocksPath.");
  }
  // The command writes files in these folders: all of them stay inside the project.
  for (const key of ["path", "style", "blocksPath"]) {
    if (stored[key] !== undefined && !isInside(projectRoot, stored[key])) {
      throw new Error(`${key} must be inside the project: ${stored[key]}`);
    }
  }
  return stored;
}

function isInside(projectRoot, target) {
  const relative = path.relative(projectRoot, path.resolve(projectRoot, target));
  return relative.length > 0 && !relative.startsWith("..") && !path.isAbsolute(relative);
}

/** Checks, before anything is installed or written, that the files to change can be changed. */
async function preflight(projectRoot, config) {
  await planPaths(projectRoot, config.path);
  await planStyleImport(projectRoot, config);
}

async function writeConfig(projectRoot, config) {
  await writeFile(
    path.join(projectRoot, "cyrvane-ui.json"),
    `${JSON.stringify(config, null, 2)}\n`,
  );
}

async function ensureDependencies(projectRoot, extra = []) {
  const packageJson = JSON.parse(
    await readFile(path.join(projectRoot, "package.json"), "utf8"),
  );
  const declared = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };
  const required = [...extra];
  const missing = required.filter(
    (spec) => declared[spec.replace(/(?<=.)@.*$/, "")] === undefined,
  );
  if (missing.length === 0) {
    return;
  }
  const manager = await detectPackageManager(projectRoot);
  const installArgs =
    manager === "npm" ? ["install", ...missing] : ["add", ...missing];
  const result = runManager(manager, installArgs, projectRoot);
  if (result.status !== 0) {
    throw new Error(`Could not install: ${missing.join(", ")}.`);
  }
}

function runManager(command, args, cwd) {
  const options = { cwd, stdio: "inherit" };
  if (process.platform !== "win32") {
    return spawnSync(command, args, options);
  }
  // On Windows the package managers are scripts and need the shell, which drops the ^ of a
  // version range outside quotes.
  return spawnSync([command, ...args.map((arg) => `"${arg}"`)].join(" "), { ...options, shell: true });
}

async function detectPackageManager(projectRoot) {
  if (await exists(path.join(projectRoot, "pnpm-lock.yaml"))) {
    return "pnpm";
  }
  if (await exists(path.join(projectRoot, "yarn.lock"))) {
    return "yarn";
  }
  if (await exists(path.join(projectRoot, "package-lock.json"))) {
    return "npm";
  }
  return "npm";
}

async function ensurePaths(projectRoot, cyrPath) {
  const plan = await planPaths(projectRoot, cyrPath);
  if (plan !== null) {
    await writeFile(plan.file, plan.text);
  }
}

/** The tsconfig.json with the @ui alias, or null when it already has it. Throws when it cannot be added. */
async function planPaths(projectRoot, cyrPath) {
  const tsconfigPath = path.join(projectRoot, "tsconfig.json");
  if (!(await exists(tsconfigPath))) {
    throw new Error("tsconfig.json not found next to angular.json.");
  }
  const text = await readFile(tsconfigPath, "utf8");
  if (/"@ui"\s*:/.test(text)) {
    return null;
  }
  const normalized = cyrPath.replaceAll("\\", "/").replace(/^\.\//, "");
  const cyrImport = JSON.stringify(`./${normalized}/index.ts`);
  const cyrStar = JSON.stringify(`./${normalized}/*`);
  // The file may have comments, so it is changed as text; any spacing around the colon is fine.
  const paths = /"paths"\s*:\s*\{/;
  const compilerOptions = /"compilerOptions"\s*:\s*\{/;
  let next = text;
  if (paths.test(text)) {
    // An empty "paths": {} takes no comma after the new entries.
    const empty = /"paths"\s*:\s*\{\s*\}/.test(text);
    next = text.replace(
      paths,
      (found) => `${found}\n      "@ui": [${cyrImport}],\n      "@ui/*": [${cyrStar}]${empty ? "\n    " : ","}`,
    );
  } else if (compilerOptions.test(text)) {
    const empty = /"compilerOptions"\s*:\s*\{\s*\}/.test(text);
    next = text.replace(
      compilerOptions,
      (found) =>
        `${found}\n    "paths": {\n      "@ui": [${cyrImport}],\n      "@ui/*": [${cyrStar}]\n    }${empty ? "\n  " : ","}`,
    );
  }
  if (next === text) {
    throw new Error(
      'Could not add the @ui alias to tsconfig.json: it has no "compilerOptions". Add "paths" there by hand.',
    );
  }
  return { file: tsconfigPath, text: next };
}

async function ensureStyleImport(projectRoot, config) {
  const plan = await planStyleImport(projectRoot, config);
  if (plan !== null) {
    await writeFile(plan.file, plan.text);
  }
}

/** The style sheet with the import of the components' styles, or null when it already has it. */
async function planStyleImport(projectRoot, config) {
  const stylePath = path.join(projectRoot, config.style);
  if (!(await exists(stylePath))) {
    throw new Error(`${config.style} not found. Set "style" in cyrvane-ui.json to the global style sheet.`);
  }
  const cyrStylePath = path.join(projectRoot, config.path, "styles.css");
  const relative = path
    .relative(path.dirname(stylePath), cyrStylePath)
    .replaceAll("\\", "/");
  const importPath = relative.startsWith(".") ? relative : `./${relative}`;
  const importLine = `@import '${importPath}';`;
  const text = await readFile(stylePath, "utf8");
  if (text.includes(importLine) || text.includes(importLine.replaceAll("'", '"'))) {
    return null;
  }
  // Either quote, and the options the import may carry: @import "tailwindcss" source(...);
  const tailwind = /@import\s+(?:url\(\s*)?(['"])tailwindcss\1[^;]*;/;
  if (!tailwind.test(text)) {
    throw new Error(
      `${config.style} must import tailwindcss before the cyrvane-ui styles.`,
    );
  }
  return { file: stylePath, text: text.replace(tailwind, (found) => `${found}\n${importLine}`) };
}

async function copySupport(projectRoot, cyrPath, overwrite) {
  const destinationRoot = path.join(projectRoot, cyrPath);
  await mkdir(destinationRoot, { recursive: true });
  await copyTree(
    path.join(sourceRoot, "utils"),
    path.join(destinationRoot, "utils"),
    overwrite,
  );
  await copyFileIfNeeded(
    path.join(sourceRoot, "styles.css"),
    path.join(destinationRoot, "styles.css"),
    overwrite,
  );
  const barrel = path.join(destinationRoot, "index.ts");
  if (!(await exists(barrel))) {
    await writeFile(barrel, "");
  }
}

/** Copies the files of a block to <blocks path>/<name>; they import the components from @ui. */
async function copyBlock(name, block, destinationRoot, overwrite) {
  const destination = path.join(destinationRoot, name);
  for (const file of block.files) {
    const target = path.join(destination, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFileIfNeeded(path.join(blocksRoot, name, file), target, overwrite);
  }
}

/** Copies the flag images to the public folder of the app, where country-flag reads them. */
async function copyFlags(projectRoot, overwrite) {
  const destination = path.join(projectRoot, FLAGS_PATH);
  await mkdir(destination, { recursive: true });
  for (const entry of await readdir(path.join(packageRoot, "flags"))) {
    if (entry.endsWith(".svg")) {
      await copyFileIfNeeded(path.join(packageRoot, "flags", entry), path.join(destination, entry), overwrite);
    }
  }
}

async function copyComponent(name, destinationRoot, overwrite) {
  await copyTree(
    path.join(sourceRoot, name),
    path.join(destinationRoot, name),
    overwrite,
  );
}

async function copyTree(from, to, overwrite) {
  await mkdir(to, { recursive: true });
  const entries = await readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await copyTree(source, target, overwrite);
      continue;
    }
    if (!entry.name.endsWith(".ts") && !entry.name.endsWith(".css")) {
      continue;
    }
    await copyFileIfNeeded(source, target, overwrite);
  }
}

async function copyFileIfNeeded(source, target, overwrite) {
  if ((await exists(target)) && !overwrite) {
    keptFiles += 1;
    return;
  }
  await copyFile(source, target);
}

async function updateBarrel(destinationRoot, names) {
  const barrelPath = path.join(destinationRoot, "index.ts");
  let current = "";
  if (await exists(barrelPath)) {
    current = await readFile(barrelPath, "utf8");
  }
  let next = current;
  if (next.length > 0 && !next.endsWith("\n")) {
    next += "\n";
  }
  for (const name of names) {
    if (next.includes(`./${name}/`)) {
      continue;
    }
    next += `export * from './${name}/public-api';\n`;
  }
  await writeFile(barrelPath, next);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}
