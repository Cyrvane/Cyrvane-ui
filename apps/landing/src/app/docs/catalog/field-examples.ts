import type { ComponentExample } from './types';

interface FieldExampleSnippets {
  basic: string;
  size: string;
  filled: string;
  invalid: string;
  disabled: string;
  labels: string;
  helpText: string;
  /** Only for components with a `loading` input. */
  loading?: string;
  /** Customization example with ng-template. */
  template?: string;
  /** Country flags with `countryFlags` / `cyrCountryFlag`. */
  countryFlags?: string;
}

function fieldExample(id: keyof FieldExampleSnippets, usageHtml: string): ComponentExample {
  return {
    id,
    titleKey: `components.shared.examples.${id}.title`,
    descriptionKey: `components.shared.examples.${id}.description`,
    usageHtml,
    keyboard: [],
  };
}

export function fieldExamples(snippets: FieldExampleSnippets): readonly ComponentExample[] {
  return [
    fieldExample('basic', snippets.basic),
    fieldExample('size', snippets.size),
    fieldExample('filled', snippets.filled),
    fieldExample('invalid', snippets.invalid),
    fieldExample('disabled', snippets.disabled),
    fieldExample('labels', snippets.labels),
    fieldExample('helpText', snippets.helpText),
    ...(snippets.loading === undefined ? [] : [fieldExample('loading', snippets.loading)]),
    ...(snippets.template === undefined ? [] : [fieldExample('template', snippets.template)]),
    ...(snippets.countryFlags === undefined ? [] : [fieldExample('countryFlags', snippets.countryFlags)]),
  ];
}
