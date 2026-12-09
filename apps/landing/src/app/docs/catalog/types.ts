// Types of the component docs: one file per component in this folder, listed by component-index.ts.

export type DocsCategoryId =
  'guides'
  | 'form'
  | 'button'
  | 'navigation'
  | 'layout'
  | 'overlay'
  | 'data'
  | 'charts'
  | 'display'
  | 'media'
  | 'feedback'
  | 'ai'
  | 'utility';

export interface DocsNavLink {
  slug: string;
  labelKey: string;
  route: string;
}

export interface DocsCategory {
  id: DocsCategoryId;
  labelKey: string;
  links: readonly DocsNavLink[];
}

export interface ComponentKeyBinding {
  key: string;
  descriptionKey: string;
}

export interface ComponentExample {
  id: string;
  titleKey: string;
  descriptionKey: string;
  usageHtml: string;
  usageTs?: string;
  keyboard: readonly ComponentKeyBinding[];
}

export interface ComponentAccessibility {
  screenReaderKey: string;
  keyboard: readonly ComponentKeyBinding[];
  buttonKeyboard: readonly ComponentKeyBinding[];
  /** Code example shown below the screen reader text. */
  snippet?: string;
  /** Title of the first keyboard table (defaults to `docs.keyboard`). */
  keyboardTitleKey?: string;
  /** Title of the second keyboard table (defaults to `docs.buttonKeyboard`). */
  buttonKeyboardTitleKey?: string;
  /** Additional keyboard tables (e.g. chips), each with its own title. */
  extraKeyboards?: readonly { titleKey: string; keys: readonly ComponentKeyBinding[] }[];
}

export interface ComponentApiProp {
  name: string;
  type: string;
  defaultValue?: string;
  descriptionKey: string;
}

export interface ComponentApiEmitter {
  name: string;
  parameters: string;
  descriptionKey: string;
}

export interface ComponentApiTemplate {
  name: string;
  type: string;
  descriptionKey: string;
}

export interface ComponentApiInterface {
  name: string;
  descriptionKey: string;
  props: readonly { name: string; type: string; descriptionKey: string }[];
}

export interface ComponentApiService {
  name: string;
  descriptionKey: string;
  methods: readonly { name: string; parameters: string; descriptionKey: string }[];
}

export interface ComponentDoc {
  slug: string;
  name: string;
  category: Exclude<DocsCategoryId, 'guides'>;
  descriptionKey: string;
  importStatement: string;
  selector: string;
  usageHtml: string;
  api: readonly ComponentApiProp[];
  emitters?: readonly ComponentApiEmitter[];
  templates?: readonly ComponentApiTemplate[];
  interfaces?: readonly ComponentApiInterface[];
  services?: readonly ComponentApiService[];
  methods?: readonly { name: string; parameters: string; descriptionKey: string }[];
  examples?: readonly ComponentExample[];
  accessibility?: ComponentAccessibility;
}

/** What the nav and the search need of a component, without its examples and API. */
export type ComponentSummary = Pick<ComponentDoc, 'slug' | 'name' | 'category' | 'descriptionKey' | 'selector'>;
