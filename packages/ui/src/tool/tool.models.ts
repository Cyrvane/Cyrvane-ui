/**
 * Moment of a tool call: its input arrives (`input-streaming`, `input-available`), it waits for
 * the user (`approval-requested`, `approval-responded`) and it ends with a result, an error or a
 * refusal.
 */
export type CyrToolState =
  | 'input-streaming'
  | 'input-available'
  | 'approval-requested'
  | 'approval-responded'
  | 'output-available'
  | 'output-error'
  | 'output-denied';

/** A tool call, as the subagent and chat examples pass it. */
export interface CyrToolCall {
  id: string;
  /** Name shown in the line, such as a command or "the weather tool". */
  name: string;
  state: CyrToolState;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  /** With `approval-responded`: whether the user approved it. */
  approved?: boolean;
}

/** Text of a value for a code block: strings as they are, anything else as indented JSON. */
export function cyrFormatToolValue(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}
