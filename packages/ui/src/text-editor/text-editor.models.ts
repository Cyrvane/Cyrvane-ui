/** Editor toolbar tool. `align` shows the four alignment buttons. */
export type TextEditorTool =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'textColor'
  | 'highlight'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'align'
  | 'link'
  | 'divider'
  | 'clear'
  | 'undo'
  | 'redo';

/** Tool groups: each group is visually separated from the next one. */
export type TextEditorToolbar = readonly (readonly TextEditorTool[])[];

export type TextEditorBlock = 'p' | 'h1' | 'h2' | 'h3' | 'blockquote';

export type TextEditorAlign = 'left' | 'center' | 'right' | 'justify';

/** Active format at the caret position. */
export interface TextEditorFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  link: boolean;
  bulletList: boolean;
  orderedList: boolean;
  block: TextEditorBlock;
  align: TextEditorAlign;
}

export interface TextEditorTextChangeEvent {
  /** Content as HTML; empty when the editor has no text. */
  htmlValue: string;
  /** Content as plain text. */
  textValue: string;
  originalEvent?: Event;
}

export interface TextEditorSelectionChangeEvent {
  formats: TextEditorFormats;
}
