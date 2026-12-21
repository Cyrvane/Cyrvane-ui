import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'country-flag',
  name: 'Country Flag',
  category: 'display',
  descriptionKey: 'components.country-flag.description',
  importStatement: `import { CyrCountryFlagDirective } from '@cyrvane/ui';`,
  selector: '[cyrCountryFlag]',
  usageHtml: `<span cyrCountryFlag="ar"></span>`,
  api: [
    { name: 'cyrCountryFlag', type: 'string | null | undefined', defaultValue: 'undefined', descriptionKey: 'components.country-flag.api.code' },
    { name: 'flagFormat', type: `'auto' | 'iso2' | 'iso3'`, defaultValue: `'auto'`, descriptionKey: 'components.country-flag.api.flagFormat' },
    { name: 'flagAlt', type: 'string | undefined', defaultValue: 'undefined', descriptionKey: 'components.country-flag.api.flagAlt' },
  ],
  examples: [
    {
      id: 'formats',
      titleKey: 'components.country-flag.examples.formats.title',
      descriptionKey: 'components.country-flag.examples.formats.description',
      usageHtml: `<span cyrCountryFlag="ar"></span>
<span cyrCountryFlag="ARG"></span>
<span cyrCountryFlag="BR" flagFormat="iso2"></span>
<span cyrCountryFlag="bra" flagFormat="iso3"></span>`,
      keyboard: [],
    },
    {
      id: 'elements',
      titleKey: 'components.country-flag.examples.elements.title',
      descriptionKey: 'components.country-flag.examples.elements.description',
      usageHtml: `<img cyrCountryFlag="es" flagAlt="Spain" class="h-6 w-8" />
<cyr-button severity="secondary">
  <span cyrCountryFlag="es"></span> Spanish
</cyr-button>`,
      keyboard: [],
    },
    {
      id: 'sizes',
      titleKey: 'components.country-flag.examples.sizes.title',
      descriptionKey: 'components.country-flag.examples.sizes.description',
      usageHtml: `<span cyrCountryFlag="jp" class="h-3 w-4"></span>
<span cyrCountryFlag="jp" class="h-6 w-8"></span>
<span cyrCountryFlag="jp" class="h-12 w-16 rounded-md"></span>`,
      keyboard: [],
    },
    {
      id: 'source',
      titleKey: 'components.country-flag.examples.source.title',
      descriptionKey: 'components.country-flag.examples.source.description',
      usageHtml: `<span cyrCountryFlag="mx"></span>`,
      usageTs: `import { CYR_COUNTRY_FLAG_SRC } from '@cyrvane/ui';

// app.config.ts: read the flags from another folder or server
providers: [
  { provide: CYR_COUNTRY_FLAG_SRC, useValue: (iso2: string) => \`/assets/flags/\${iso2}.svg\` },
]

// angular.json, when the package is installed without the CLI: serve its flags
"assets": [
  { "glob": "**/*", "input": "public" },
  { "glob": "*.svg", "input": "node_modules/@cyrvane/ui/flags", "output": "flags" }
]`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.country-flag.accessibility.screenReader',
    keyboard: [],
    buttonKeyboard: [],
  },
};
