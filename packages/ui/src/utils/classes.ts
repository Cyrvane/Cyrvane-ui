import { type InputVariant, type CyrSeverity } from './models';

export const cyrFieldDisabledClass =
  'disabled:cursor-not-allowed disabled:opacity-70 disabled:text-muted-foreground disabled:placeholder:text-muted-foreground';

export const cyrFieldDisabledStateClass =
  'cursor-not-allowed opacity-70 text-muted-foreground';

export const cyrFieldClass =
  `flex h-ui-control-md w-full cursor-text rounded-md border border-input bg-background px-ui-3 text-ui text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 ${cyrFieldDisabledClass}`;

export const cyrTextareaClass =
  `flex min-h-24 w-full cursor-text rounded-md border border-input bg-background px-ui-3 py-ui-2 text-ui text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 ${cyrFieldDisabledClass}`;

export const cyrInputVariantClass: Record<InputVariant, string> = {
  outlined: 'border-input bg-background',
  filled: 'border-transparent bg-muted focus-visible:bg-background focus-visible:border-input',
};

export const cyrInputSizeClass: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-ui-control-sm px-ui-2 text-ui-xs',
  md: 'h-ui-control-md px-ui-3 text-ui',
  lg: 'h-ui-control-lg px-ui-4 text-ui',
};

export const cyrTextareaSizeClass: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-ui-2 py-ui-1 text-ui-xs',
  md: 'px-ui-3 py-ui-2 text-ui',
  lg: 'px-ui-4 py-ui-3 text-ui',
};

export const cyrInputInvalidClass =
  'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25 focus-within:border-destructive focus-within:ring-destructive/25';

export const cyrLabelClass = 'text-ui font-ui text-foreground';

export const cyrHelpTextClass = 'mt-ui-1 block text-ui-xs text-muted-foreground';

export const cyrInvalidTextClass = 'mt-ui-1 block text-ui-xs text-destructive';

export const cyrPanelClass =
  'z-50 min-w-48 rounded-md border border-border bg-popover p-ui-1 text-popover-foreground shadow-md';

export const cyrSeverityClass: Record<CyrSeverity, string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-950',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  danger: 'border-red-200 bg-red-50 text-red-950',
};

/** Severities shared by tags and badges. */
export type CyrStatusSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast';

/** Soft background with readable text, for tags. */
export const cyrSoftSeverityClass: Record<CyrStatusSeverity, string> = {
  primary: 'bg-primary/15 text-primary',
  secondary: 'bg-secondary text-secondary-foreground',
  success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  info: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  warn: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  danger: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  contrast: 'bg-foreground text-background',
};

/** Solid background, for badges. */
export const cyrSolidSeverityClass: Record<CyrStatusSeverity, string> = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  success: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950',
  info: 'bg-sky-600 text-white dark:bg-sky-500 dark:text-sky-950',
  warn: 'bg-amber-400 text-amber-950',
  danger: 'bg-destructive text-white',
  contrast: 'bg-foreground text-background',
};
