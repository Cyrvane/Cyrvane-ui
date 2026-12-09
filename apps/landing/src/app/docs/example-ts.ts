import { EXAMPLE_FIELDS } from './example-data';

/** Library directives/attributes → class to import. */
const DIRECTIVES: Readonly<Record<string, string>> = {
  cyrCountryFlag: 'CyrCountryFlagDirective',
  cyrInputMask: 'CyrInputMaskDirective',
  cyrKeyFilter: 'CyrKeyFilterDirective',
  cyrTooltip: 'CyrTooltipDirective',
  cyrTableExpansion: 'CyrTableExpansionDirective',
  cyrFocusTrap: 'CyrFocusTrapDirective',
  cyrAutoFocus: 'CyrAutoFocusDirective',
  cyrText: 'CyrTextDirective',
  cyrLink: 'CyrLinkDirective',
  cyrInplaceDisplay: 'CyrInplaceDisplayDirective',
  cyrInplaceContent: 'CyrInplaceContentDirective',
  cyrBlockUiMask: 'CyrBlockUiMaskDirective',
  cyrTimelineContent: 'CyrTimelineContentDirective',
  cyrTimelineOpposite: 'CyrTimelineOppositeDirective',
  cyrTimelineMarker: 'CyrTimelineMarkerDirective',
  cyrSpeedDialButton: 'CyrSpeedDialButtonDirective',
  cyrSpeedDialItem: 'CyrSpeedDialItemDirective',
  cyrDrawerHeader: 'CyrDrawerHeaderDirective',
  cyrDrawerFooter: 'CyrDrawerFooterDirective',
  cyrTieredMenuItem: 'CyrTieredMenuItemDirective',
  cyrMenubarItem: 'CyrMenubarItemDirective',
  cyrCommandMenuItem: 'CyrCommandMenuItemDirective',
  cyrOrderListItem: 'CyrOrderListItemDirective',
  cyrOrganizationChartNode: 'CyrOrganizationChartNodeDirective',
  cyrTreeTableCell: 'CyrTreeTableCellDirective',
  cyrTreeTableEmpty: 'CyrTreeTableEmptyDirective',
  cyrTreeTableLoading: 'CyrTreeTableLoadingDirective',
  cyrGalleryCaption: 'CyrGalleryCaptionDirective',
  cyrGalleryThumbnail: 'CyrGalleryThumbnailDirective',
  cyrChatMessage: 'CyrChatMessageDirective',
  cyrChatComposer: 'CyrChatComposerDirective',
  cyrTraceContent: 'CyrTraceContentDirective',
  cyrHoverCardTrigger: 'CyrHoverCardTriggerDirective',
  cyrHoverCardContent: 'CyrHoverCardContentDirective',
  cyrInputGroupAddon: 'CyrInputGroupAddonComponent',
};

/** Data renamed per page (the snippets use generic names). */
const FIELD_ALIASES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'cascade-select': { options: 'cascadeOptions', countries: 'cascadeCountries' },
  'tree-select': { nodes: 'treeSelectNodes' },
};

const LITERALS = new Set(['true', 'false', 'null', 'undefined', '$event', 'this']);

function pascal(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter((part) => part.length > 0)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

function indent(code: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return code
    .split('\n')
    .map((line) => (line.length > 0 ? pad + line : line))
    .join('\n');
}

/** Library classes used by the example's HTML. */
function libraryImports(html: string): string[] {
  const names = new Set<string>();
  for (const match of html.matchAll(/<(cyr-[a-z0-9-]+)/g)) {
    names.add(`Cyr${pascal(match[1].slice(4))}Component`);
  }
  for (const [attr, name] of Object.entries(DIRECTIVES)) {
    if (new RegExp(`[\\s\\[]${attr}[\\s\\]=>]`).test(html)) {
      names.add(name);
    }
  }
  return [...names].sort();
}

interface TemplateNames {
  twoWay: Set<string>;
  bound: Set<string>;
  handlers: Set<string>;
}

/** Component identifiers that the template reads, binds or calls. */
function templateNames(html: string): TemplateNames {
  const locals = new Set<string>();
  for (const match of html.matchAll(/(?:let-(\w+)(?:="\w*")?|#(\w+)|@for \((\w+) of|; as (\w+)|let (\w+) =)/g)) {
    const name = match.slice(1).find((value) => value !== undefined);
    if (name !== undefined) {
      locals.add(name);
    }
  }
  const head = (expression: string): string | null => {
    const match = /^\s*!?\s*([A-Za-z_$][\w$]*)/.exec(expression);
    if (match === null || LITERALS.has(match[1]) || locals.has(match[1])) {
      return null;
    }
    return match[1];
  };
  const names: TemplateNames = { twoWay: new Set(), bound: new Set(), handlers: new Set() };
  for (const match of html.matchAll(/\[\(([\w.-]+)\)\]="([^"]+)"/g)) {
    const name = head(match[2]);
    if (name !== null) {
      names.twoWay.add(name);
    }
  }
  for (const match of html.matchAll(/(?<!\[)\[([\w.-]+)\]="([^"]+)"/g)) {
    const name = head(match[2]);
    if (name !== null) {
      names.bound.add(name);
    }
  }
  for (const match of html.matchAll(/(?<!\[)\(([\w.-]+)\)="([^"]+)"/g)) {
    const name = head(match[2]);
    if (name !== null) {
      names.handlers.add(name);
    }
  }
  return names;
}

export interface ExampleTsSource {
  slug: string;
  exampleId: string;
  html: string;
  /** The example's own TS: a full file (starting with `import`) or just the class body. */
  usageTs?: string;
}

/** Builds the full TypeScript component of an example from its HTML. */
export function buildExampleTs(source: ExampleTsSource): string {
  const own = source.usageTs?.trim();
  if (own !== undefined && own.startsWith('import')) {
    return own;
  }
  const aliases = FIELD_ALIASES[source.slug] ?? {};
  const names = templateNames(source.html);
  const declared = (name: string): boolean =>
    own !== undefined && new RegExp(`(^|\\s)(readonly\\s+)?${name}\\s*[=(:]`, 'm').test(own);

  const members: string[] = [];
  let usesSignal = /\bsignal[<(]/.test(own ?? '');
  for (const name of names.twoWay) {
    if (!declared(name)) {
      const data = EXAMPLE_FIELDS[aliases[name] ?? name];
      members.push(
        data !== undefined && /signal[<(]/.test(data)
          ? data.replace(/^readonly \w+/, `readonly ${name}`)
          : `readonly ${name} = signal<string | null>(null);`,
      );
      usesSignal = true;
    }
  }
  for (const name of names.bound) {
    if (names.twoWay.has(name) || declared(name)) {
      continue;
    }
    const data = EXAMPLE_FIELDS[aliases[name] ?? name];
    if (data !== undefined) {
      members.push(data.replace(/^readonly \w+/, `readonly ${name}`));
      usesSignal ||= /\bsignal[<(]/.test(data);
    }
  }
  for (const name of names.handlers) {
    if (!declared(name) && !names.twoWay.has(name) && !names.bound.has(name)) {
      members.push(`${name}(event?: unknown): void {\n  // ...\n}`);
    }
  }
  if (own !== undefined && own.length > 0) {
    members.push(own);
  }

  const code = members.join('\n');
  const coreImports = [
    'Component',
    ...(/\bcomputed\(/.test(code) ? ['computed'] : []),
    ...(usesSignal ? ['signal'] : []),
  ];
  const lib = libraryImports(source.html);
  // Library types the class uses, such as CyrSource in a field declaration.
  const types = [...new Set(code.match(/\bUi[A-Z]\w*\b/g) ?? [])].filter((name) => !lib.includes(name)).sort();
  const imported = [...lib, ...types.map((name) => `type ${name}`)];
  const libImport =
    imported.length === 0
      ? ''
      : imported.length <= 2
        ? `import { ${imported.join(', ')} } from '@cyrvane/ui';\n`
        : `import {\n${imported.map((name) => `  ${name},`).join('\n')}\n} from '@cyrvane/ui';\n`;
  const className = `${pascal(source.slug)}${pascal(source.exampleId)}Demo`;
  const body = members.length > 0 ? `\n${indent(members.join('\n\n'), 2)}\n` : '';

  return `import { ${coreImports.join(', ')} } from '@angular/core';
${libImport}
@Component({
  selector: 'app-${source.slug}-${source.exampleId}-demo',
  imports: [${lib.join(', ')}],
  template: \`
${indent(source.html, 4)}
  \`,
})
export class ${className} {${body}}
`;
}
