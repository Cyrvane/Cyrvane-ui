export type CyrPickListSide = 'source' | 'target';

export interface CyrPickListItemContext<T> {
  $implicit: T;
  index: number;
  selected: boolean;
  side: CyrPickListSide;
}

/** Items moved from one list to the other, by a button, a double click, a drop or the keyboard. */
export interface CyrPickListMoveEvent<T> {
  items: readonly T[];
  from: CyrPickListSide;
  to: CyrPickListSide;
}

export interface CyrPickListReorderEvent<T> {
  items: readonly T[];
  side: CyrPickListSide;
}

export interface CyrPickListSelectionEvent<T> {
  items: readonly T[];
  side: CyrPickListSide;
}
