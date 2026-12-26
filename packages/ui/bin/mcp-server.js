// MCP server of the library: lets an assistant read the documentation of every component
// (API, examples, accessibility), the blocks built with them, and how to install them.
// It speaks over stdin/stdout.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { McpServer, fromJsonSchema } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";

const LANGS = ["en", "es"];

export async function startMcpServer(packageRoot) {
  const docs = await readDocs(packageRoot);
  const registry = JSON.parse(
    await readFile(path.join(packageRoot, "src", "registry.json"), "utf8"),
  );
  const server = createServer(docs, registry, blockFiles(packageRoot));
  await server.connect(new StdioServerTransport());
}

/** Reads the registry and the files of the blocks from the blocks folder of the package. */
function blockFiles(packageRoot) {
  const root = path.join(packageRoot, "blocks");
  let registry;
  return {
    async entry(slug) {
      registry ??= JSON.parse(await readFile(path.join(root, "registry.json"), "utf8"));
      return registry.blocks[slug];
    },
    async files(slug, names) {
      const files = {};
      for (const name of names) {
        files[name] = (await readFile(path.join(root, slug, name), "utf8")).replace(/\r\n/g, "\n");
      }
      return files;
    },
  };
}

async function readDocs(packageRoot) {
  const file = path.join(packageRoot, "mcp", "docs.json");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new Error(
        `Missing ${file}. In the repository, run "pnpm docs:export" in packages/ui first.`,
      );
    }
    throw error;
  }
}

export function createServer(docs, registry, blockSource) {
  const blocks = blockSource === undefined ? [] : (docs.blocks ?? []);
  const server = new McpServer(
    { name: "cyrvane-ui", title: "Cyrvane UI", version: docs.version },
    {
      instructions:
        "Documentation of @cyrvane/ui, an Angular component library. Use list_components to find a component, " +
        "get_component for its API and accessibility, get_example for complete code, and get_install for the setup " +
        "and the CLI command that copies its source into a project. " +
        (blocks.length > 0
          ? "Use list_blocks and get_block for ready-made screens built with the components, with their code. "
          : "") +
        "Prefer these tools over guessing inputs or selectors.",
    },
  );
  const categories = Object.keys(docs.categories);
  const lang = {
    type: "string",
    enum: LANGS,
    description: "Language of the descriptions. Defaults to en.",
  };
  const readOnly = { readOnlyHint: true, openWorldHint: false };

  server.registerTool(
    "list_components",
    {
      title: "List components",
      description:
        "Lists the components of the library with their slug, selector and a short description. " +
        "Filter by category or by a word in the name, selector or description.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          category: { type: "string", enum: categories, description: "Only this group of the docs." },
          query: { type: "string", description: "Word to look for, such as date or upload." },
          lang,
        },
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ category, query, lang: language }) => {
      const l = pickLang(language);
      const needle = query?.trim().toLowerCase();
      const found = docs.components.filter(
        (doc) =>
          (category === undefined || doc.category === category) &&
          (!needle ||
            [doc.slug, doc.name, doc.selector, t(doc.description, l)].some((value) =>
              value.toLowerCase().includes(needle),
            )),
      );
      if (found.length === 0) {
        return text(`No components match. Categories: ${categories.join(", ")}.`);
      }
      const groups = categories
        .map((id) => {
          const items = found.filter((doc) => doc.category === id);
          if (items.length === 0) {
            return "";
          }
          const lines = items.map(
            (doc) => `- ${doc.name} (\`${doc.slug}\`, \`${doc.selector}\`): ${t(doc.description, l)}`,
          );
          return `## ${t(docs.categories[id], l)} (${id})\n${lines.join("\n")}`;
        })
        .filter(Boolean);
      return text(`${found.length} components\n\n${groups.join("\n\n")}`);
    },
  );

  server.registerTool(
    "get_component",
    {
      title: "Get component",
      description:
        "Documentation of one component: import, selector, inputs with types and defaults, outputs, methods, " +
        "templates, related types, the list of examples and its keyboard and screen reader behavior.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          component: { type: "string", description: "Slug, name or selector, such as date-picker or cyr-dialog." },
          lang,
        },
        required: ["component"],
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ component, lang: language }) => {
      const doc = findDoc(docs, component);
      if (doc === undefined) {
        return notFound(docs, component);
      }
      return text(renderComponent(doc, pickLang(language)));
    },
  );

  server.registerTool(
    "get_example",
    {
      title: "Get example",
      description:
        "Complete code of an example of a component: the template and a standalone Angular component that uses it. " +
        "Without an example id it returns the first one and lists the others.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          component: { type: "string", description: "Slug, name or selector of the component." },
          example: { type: "string", description: "Id of the example, as get_component lists them." },
          lang,
        },
        required: ["component"],
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ component, example, lang: language }) => {
      const doc = findDoc(docs, component);
      if (doc === undefined) {
        return notFound(docs, component);
      }
      const l = pickLang(language);
      if (doc.examples.length === 0) {
        return text(
          `# ${doc.name}\n\nThis component has no examples beyond its basic usage:\n\n\`\`\`ts\n${doc.importStatement}\n\`\`\`\n\n\`\`\`html\n${doc.usageHtml}\n\`\`\``,
        );
      }
      const chosen =
        example === undefined ? doc.examples[0] : doc.examples.find((item) => item.id === example);
      if (chosen === undefined) {
        return error(
          `${doc.name} has no example "${example}". Examples: ${doc.examples.map((item) => item.id).join(", ")}.`,
        );
      }
      const others = doc.examples.filter((item) => item !== chosen).map((item) => item.id);
      const parts = [
        `# ${doc.name}: ${t(chosen.title, l)}`,
        t(chosen.description, l),
        `\`\`\`ts\n${chosen.ts.trim()}\n\`\`\``,
      ];
      if (others.length > 0) {
        parts.push(`Other examples: ${others.join(", ")}.`);
      }
      return text(parts.filter(Boolean).join("\n\n"));
    },
  );

  server.registerTool(
    "get_install",
    {
      title: "Get install steps",
      description:
        "How to add components to an Angular project: the package or the CLI command that copies their source, " +
        "the components they depend on, extra packages, the styles and the import statements.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          components: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
            description: "Slugs, names or selectors of the components.",
          },
        },
        required: ["components"],
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ components }) => {
      const pages = [];
      const unknown = [];
      for (const name of components) {
        const doc = findDoc(docs, name);
        if (doc === undefined) {
          unknown.push(name);
        } else if (!pages.includes(doc)) {
          pages.push(doc);
        }
      }
      if (unknown.length > 0) {
        return notFound(docs, unknown.join(", "));
      }
      const requested = [...new Set(pages.flatMap((doc) => doc.registry))];
      const ordered = resolveRegistry(requested, registry);
      const packages = [
        ...new Set(ordered.flatMap((name) => registry.components[name].packages ?? [])),
      ];
      const parts = [
        "# Install",
        "## Option 1: the package",
        "```bash\nnpm install @cyrvane/ui\n```",
        "In the global stylesheet, after Tailwind:",
        "```css\n@import 'tailwindcss';\n@import '@cyrvane/ui/styles.css';\n```",
        "## Option 2: copy the source with the CLI",
        "The code ends up in the project (by default in src/app/shared/ui, imported as @ui) and can be edited.",
        `\`\`\`bash\nnpx @cyrvane/ui init${requested.length > 0 ? `\nnpx @cyrvane/ui add ${requested.join(" ")}` : ""}\n\`\`\``,
        ordered.length > 0
          ? `Copied folders, dependencies included: ${ordered.join(", ")}.`
          : "init copies the shared utilities, which already include it.",
      ];
      if (packages.length > 0) {
        parts.push(`Extra packages, installed by the CLI: ${packages.join(", ")}.`);
      }
      parts.push(
        "## Imports",
        "With the package (with the CLI, import from '@ui' instead):",
        `\`\`\`ts\n${pages.map((doc) => doc.importStatement).join("\n")}\n\`\`\``,
      );
      return text(parts.join("\n\n"));
    },
  );

  if (blocks.length > 0) {
    registerBlockTools(server, blocks, blockSource, { lang, readOnly });
  }

  return server;
}

function registerBlockTools(server, blocks, blockSource, { lang, readOnly }) {
  const categories = [...new Set(blocks.map((block) => block.category))];

  server.registerTool(
    "list_blocks",
    {
      title: "List blocks",
      description:
        "Lists the blocks: ready-made screens and sections built with the components, by group and category, " +
        "with their slug and a short description.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          category: { type: "string", enum: categories, description: "Only this category." },
          lang,
        },
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ category, lang: language }) => {
      const l = pickLang(language);
      const found = blocks.filter((block) => category === undefined || block.category === category);
      const groups = categories
        .filter((id) => category === undefined || id === category)
        .map((id) => {
          const items = found.filter((block) => block.category === id);
          const first = items[0];
          const lines = items.map((block) => `- ${t(block.name, l)} (\`${block.slug}\`): ${t(block.description, l)}`);
          return `## ${t(first.groupName, l)} / ${t(first.categoryName, l)} (${id})\n${t(first.categoryDescription, l)}\n\n${lines.join("\n")}`;
        });
      return text(`${found.length} ${found.length === 1 ? "block" : "blocks"}. Full code with get_block.\n\n${groups.join("\n\n")}`);
    },
  );

  server.registerTool(
    "get_block",
    {
      title: "Get block",
      description:
        "One block: what it does, the CLI command that copies it into a project, the components and packages it uses, " +
        "its selector and the full code of its files.",
      inputSchema: fromJsonSchema({
        type: "object",
        properties: {
          block: { type: "string", description: "Slug or name of the block, such as data-modeler." },
          lang,
        },
        required: ["block"],
        additionalProperties: false,
      }),
      annotations: readOnly,
    },
    async ({ block: query, lang: language }) => {
      const wanted = normalize(query);
      const block = blocks.find((item) => item.slug === wanted || normalize(t(item.name, "en")) === wanted);
      if (block === undefined) {
        return error(`No block "${query}". Blocks: ${blocks.map((item) => item.slug).join(", ")}.`);
      }
      const entry = await blockSource.entry(block.slug);
      const files = await blockSource.files(block.slug, entry.files);
      return text(renderBlock(block, entry, files, pickLang(language)));
    },
  );
}

/** A block as Markdown: description, install and the code of its files. */
export function renderBlock(block, entry, files, lang) {
  const parts = [
    `# ${t(block.name, lang)}`,
    t(block.description, lang),
    `Block of ${t(block.groupName, lang)} / ${t(block.categoryName, lang)}. Selector: \`<${entry.selector}>\`. Page: ${block.path ?? `/blocks/${block.slug}`}.`,
    "## Install",
    `\`\`\`bash\nnpx @cyrvane/ui add ${block.slug}\n\`\`\``,
    `The CLI copies the block to src/app/blocks/${block.slug} (or --blocks-path) and the components it uses to the components folder, imported as @ui: ${entry.dependencies.join(", ")}.`,
  ];
  if ((entry.packages ?? []).length > 0) {
    parts.push(`Extra packages, installed by the CLI: ${entry.packages.join(", ")}.`);
  }
  parts.push("## Code");
  for (const [name, code] of Object.entries(files)) {
    const language = name.endsWith(".css") ? "css" : "ts";
    parts.push(`### ${name}\n\n\`\`\`${language}\n${code.trim()}\n\`\`\``);
  }
  return parts.filter(Boolean).join("\n\n");
}

function cliCommand(names) {
  return names.length > 0
    ? `\`npx @cyrvane/ui add ${names.join(" ")}\``
    : "`npx @cyrvane/ui init` (part of the shared utilities)";
}

function pickLang(value) {
  return LANGS.includes(value) ? value : "en";
}

function t(value, lang) {
  return value?.[lang] ?? "";
}

function text(value) {
  return { content: [{ type: "text", text: value }] };
}

function error(value) {
  return { content: [{ type: "text", text: value }], isError: true };
}

function normalize(value) {
  return value.trim().toLowerCase().replace(/^cyr-/, "").replace(/[\s_]+/g, "-");
}

function findDoc(docs, query) {
  const wanted = normalize(query);
  return docs.components.find(
    (doc) =>
      doc.slug === wanted ||
      normalize(doc.name) === wanted ||
      normalize(doc.selector) === wanted ||
      doc.registry.includes(wanted),
  );
}

function notFound(docs, query) {
  const needle = normalize(query).split("-")[0];
  const close = docs.components
    .filter((doc) => doc.slug.includes(needle) || doc.name.toLowerCase().includes(needle))
    .slice(0, 8)
    .map((doc) => doc.slug);
  return error(
    `No component "${query}".${close.length > 0 ? ` Did you mean: ${close.join(", ")}?` : ""} Use list_components to see them all.`,
  );
}

function resolveRegistry(names, registry) {
  const ordered = [];
  const visit = (name) => {
    if (ordered.includes(name) || registry.components[name] === undefined) {
      return;
    }
    for (const dependency of registry.components[name].dependencies) {
      visit(dependency);
    }
    ordered.push(name);
  };
  names.forEach(visit);
  return ordered;
}

function cell(value) {
  // Backslashes first, so the one added before a pipe is not escaped again.
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function table(headers, rows) {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  ].join("\n");
}

export function renderComponent(doc, lang) {
  const parts = [
    `# ${doc.name}`,
    t(doc.description, lang),
    `Selector: \`${doc.selector}\`. Category: ${doc.category}. CLI: ${cliCommand(doc.registry)}.`,
    `\`\`\`ts\n${doc.importStatement}\n\`\`\``,
    `\`\`\`html\n${doc.usageHtml}\n\`\`\``,
  ];
  if (doc.api.length > 0) {
    parts.push(
      "## Inputs",
      table(
        ["Name", "Type", "Default", "Description"],
        doc.api.map((prop) => [`\`${prop.name}\``, `\`${prop.type}\``, prop.defaultValue ?? "", t(prop.description, lang)]),
      ),
    );
  }
  if (doc.emitters.length > 0) {
    parts.push(
      "## Outputs",
      table(
        ["Name", "Parameters", "Description"],
        doc.emitters.map((item) => [`\`${item.name}\``, `\`${item.parameters}\``, t(item.description, lang)]),
      ),
    );
  }
  if (doc.methods.length > 0) {
    parts.push(
      "## Methods",
      table(
        ["Name", "Parameters", "Description"],
        doc.methods.map((item) => [`\`${item.name}\``, `\`${item.parameters}\``, t(item.description, lang)]),
      ),
    );
  }
  if (doc.templates.length > 0) {
    parts.push(
      "## Templates",
      table(
        ["Name", "Type", "Description"],
        doc.templates.map((item) => [`\`${item.name}\``, `\`${item.type}\``, t(item.description, lang)]),
      ),
    );
  }
  for (const item of doc.interfaces) {
    parts.push(
      `## ${item.name}`,
      t(item.description, lang),
      table(
        ["Property", "Type", "Description"],
        item.props.map((prop) => [`\`${prop.name}\``, `\`${prop.type}\``, t(prop.description, lang)]),
      ),
    );
  }
  for (const service of doc.services) {
    parts.push(
      `## ${service.name}`,
      t(service.description, lang),
      table(
        ["Method", "Parameters", "Description"],
        service.methods.map((item) => [`\`${item.name}\``, `\`${item.parameters}\``, t(item.description, lang)]),
      ),
    );
  }
  if (doc.examples.length > 0) {
    parts.push(
      "## Examples",
      "Full code with get_example.",
      doc.examples.map((item) => `- \`${item.id}\`: ${t(item.title, lang)}. ${t(item.description, lang)}`).join("\n"),
    );
  }
  if (doc.accessibility !== undefined) {
    parts.push("## Accessibility", t(doc.accessibility.screenReader, lang));
    if (doc.accessibility.snippet) {
      parts.push(`\`\`\`html\n${doc.accessibility.snippet}\n\`\`\``);
    }
    if (doc.accessibility.keyboard.length > 0) {
      parts.push(
        table(
          ["Key", "Action"],
          doc.accessibility.keyboard.map((item) => [item.key, t(item.description, lang)]),
        ),
      );
    }
  }
  return parts.filter(Boolean).join("\n\n");
}
