export interface CyrTreeSelectNode<TData = unknown> {
  key: string;
  label: string;
  children?: readonly CyrTreeSelectNode<TData>[];
  selectable?: boolean;
  /** Disables the node: it cannot be selected or focused with the mouse. */
  disabled?: boolean;
  /** Indicates that the node has children even if they are not loaded yet. */
  leaf?: boolean;
  icon?: string;
  data?: TData;
}

export type TreeSelectSelectionMode = 'single' | 'multiple' | 'checkbox';
export type TreeSelectDisplay = 'comma' | 'chip';
export type TreeSelectFilterMode = 'lenient' | 'strict';

export type TreeSelectValue<TData = unknown> = CyrTreeSelectNode<TData> | readonly CyrTreeSelectNode<TData>[] | null;

export interface TreeSelectChangeEvent<TData = unknown> {
  originalEvent: Event;
  value: TreeSelectValue<TData>;
}

export interface TreeSelectNodeEvent<TData = unknown> {
  originalEvent: Event;
  node: CyrTreeSelectNode<TData>;
}

export interface TreeSelectFilterEvent {
  originalEvent: Event;
  filter: string;
}

export interface TreeSelectValueTemplateContext<TData = unknown> {
  $implicit: readonly CyrTreeSelectNode<TData>[];
  placeholder: string;
}

export interface TreeSelectNodeTemplateContext<TData = unknown> {
  $implicit: CyrTreeSelectNode<TData>;
  selected: boolean;
  expanded: boolean;
  level: number;
}

export interface TreeSelectTogglerIconTemplateContext {
  expanded: boolean;
}

export interface TreeSelectCheckboxIconTemplateContext {
  checked: boolean;
  partialSelected: boolean;
}

export interface TreeSelectHeaderTemplateContext<TData = unknown> {
  $implicit: TreeSelectValue<TData>;
  options: readonly CyrTreeSelectNode<TData>[];
}
