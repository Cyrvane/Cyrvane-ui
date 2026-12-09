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
  cyrvane-ui add <component...> [--all] [--overwrite] [--path src/app/shared/ui]
  cyrvane-ui list
  cyrvane-ui mcp

init prepares Tailwind, the @ui alias and the dependencies.
add copies the source of the components into the project, with their dependencies.
--all copies the whole catalog.
list shows the components that can be added.
mcp starts the MCP server with the documentation, for AI assistants.
`);
}

async function list() {
  const registry = await readRegistry();
  const names = Object.keys(registry.components).sort();
  for (const name of names) {
    const component = registry.components[name];
    console.log(`${name.padEnd(18)} ${component.description}`);
  }
}

async function init(args) {
  const projectRoot = await findProjectRoot(process.cwd());
  const parsed = parseArgs(args);
  const config = await resolveConfig(projectRoot, parsed.path);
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
  const config = await resolveConfig(projectRoot, parsed.path);
  const registry = await readRegistry();
  const requested = parsed.all
    ? Object.keys(registry.components)
    : parsed.names;
  if (requested.length === 0) {
    throw new Error("Name at least one component, or use --all.");
  }
  const ordered = [];
  const seen = new Set();
  for (const name of requested) {
    resolveComponent(name, registry, ordered, seen);
  }
  const packages = [
    ...new Set(ordered.flatMap((name) => registry.components[name].packages ?? [])),
  ];
  await ensureDependencies(projectRoot, packages);
  await ensurePaths(projectRoot, config.path);
  await copySupport(projectRoot, config.path, parsed.overwrite);
  const destinationRoot = path.join(projectRoot, config.path);
  for (const name of ordered) {
    await copyComponent(name, destinationRoot, parsed.overwrite);
  }
  await updateBarrel(destinationRoot, ordered);
  await ensureStyleImport(projectRoot, config);
  await writeConfig(projectRoot, config);
  console.log(`Added: ${ordered.join(", ")}`);
}

function parseArgs(args) {
  const parsed = { all: false, overwrite: false, path: "", names: [] };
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
    if (arg.startsWith("--")) {
      throw new Error(`Unknown option: ${arg}`);
    }
    parsed.names.push(arg);
  }
  return parsed;
}

async function readRegistry() {
  const text = await readFile(path.join(sourceRoot, "registry.json"), "utf8");
  return JSON.parse(text);
}

function resolveComponent(name, registry, ordered, seen) {
  if (seen.has(name)) {
    return;
  }
  const component = registry.components[name];
  if (component === undefined) {
    throw new Error(
      `There is no component "${name}". Run cyrvane-ui list to see them.`,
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

async function resolveConfig(projectRoot, pathOverride) {
  const configPath = path.join(projectRoot, "cyrvane-ui.json");
  let stored = { path: "src/app/shared/ui", style: "src/styles.css" };
  if (await exists(configPath)) {
    stored = JSON.parse(await readFile(configPath, "utf8"));
  }
  if (pathOverride.length > 0) {
    stored.path = pathOverride;
  }
  if (typeof stored.path !== "string" || stored.path.length === 0) {
    throw new Error("cyrvane-ui.json has no path.");
  }
  if (typeof stored.style !== "string" || stored.style.length === 0) {
    throw new Error("cyrvane-ui.json has no style.");
  }
  return stored;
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
  const result = spawnSync(manager, installArgs, {
    cwd: projectRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    throw new Error(`Could not install: ${missing.join(", ")}.`);
  }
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
  const tsconfigPath = path.join(projectRoot, "tsconfig.json");
  const text = await readFile(tsconfigPath, "utf8");
  if (text.includes('"@ui"')) {
    return;
  }
  const normalized = cyrPath.replaceAll("\\", "/").replace(/^\.\//, "");
  const cyrImport = `./${normalized}/index.ts`;
  const cyrStar = `./${normalized}/*`;
  if (text.includes('"paths"')) {
    const next = text.replace(
      '"paths": {',
      `"paths": {\n      "@ui": ["${cyrImport}"],\n      "@ui/*": ["${cyrStar}"],`,
    );
    await writeFile(tsconfigPath, next);
    return;
  }
  if (!text.includes('"compilerOptions"')) {
    throw new Error("tsconfig.json has no compilerOptions.");
  }
  const next = text.replace(
    '"compilerOptions": {',
    `"compilerOptions": {\n    "paths": {\n      "@ui": ["${cyrImport}"],\n      "@ui/*": ["${cyrStar}"]\n    },`,
  );
  await writeFile(tsconfigPath, next);
}

async function ensureStyleImport(projectRoot, config) {
  const stylePath = path.join(projectRoot, config.style);
  const cyrStylePath = path.join(projectRoot, config.path, "styles.css");
  const relative = path
    .relative(path.dirname(stylePath), cyrStylePath)
    .replaceAll("\\", "/");
  const importPath = relative.startsWith(".") ? relative : `./${relative}`;
  const importLine = `@import '${importPath}';`;
  const text = await readFile(stylePath, "utf8");
  if (text.includes(importLine)) {
    return;
  }
  const tailwindSingle = "@import 'tailwindcss';";
  const tailwindDouble = '@import "tailwindcss";';
  let anchor = "";
  if (text.includes(tailwindSingle)) {
    anchor = tailwindSingle;
  } else if (text.includes(tailwindDouble)) {
    anchor = tailwindDouble;
  } else {
    throw new Error(
      `${config.style} must import tailwindcss before the cyrvane-ui styles.`,
    );
  }
  await writeFile(stylePath, text.replace(anchor, `${anchor}\n${importLine}`));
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
