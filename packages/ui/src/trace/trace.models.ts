/**
 * State of a trace line: `none` shows its icon, `pending` waits, `running` turns a spinner
 * and makes the label shine, `done` shows a check and `error` a red cross.
 */
export type CyrTraceStatus = 'none' | 'pending' | 'running' | 'done' | 'error';
