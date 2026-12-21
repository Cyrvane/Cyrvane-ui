import { type FieldIconPosition, type LabelType } from './models';

export type FieldLabelSize = 'sm' | 'md' | 'lg';

export interface FieldLabelShellOptions {
  labelType: LabelType;
  size: FieldLabelSize;
  invalid: boolean;
  disabled: boolean;
}

export interface FieldLabelClassOptions {
  labelType: LabelType;
  floated: boolean;
  invalid: boolean;
  disabled: boolean;
  hasIconLeft: boolean;
}

export interface FieldLabelControlOptions {
  labelType: LabelType;
  size: FieldLabelSize;
  hasIconLeft: boolean;
  hasIconRight: boolean;
  /** Controls on the right side (icons and buttons); if set, replaces hasIconRight. */
  endSlots?: number;
}

export function resolveFieldLabelSize(raw: string | undefined): FieldLabelSize {
  if (raw === 'small' || raw === 'sm') {
    return 'sm';
  }
  if (raw === 'large' || raw === 'lg') {
    return 'lg';
  }
  return 'md';
}

export function isLabelFloated(
  labelType: LabelType,
  focused: boolean,
  hasValue: boolean,
): boolean {
  if (labelType === 'static' || labelType === 'inset') {
    return true;
  }
  return focused || hasValue;
}

export function resolveVisiblePlaceholder(
  labelType: LabelType,
  floated: boolean,
  placeholder: string,
): string {
  if (labelType === 'static' || labelType === 'inset') {
    return placeholder;
  }
  if (!floated) {
    return '';
  }
  return placeholder;
}

export function resolveFieldLabelShellClass(options: FieldLabelShellOptions): string {
  const classNames: string[] = ['relative w-full'];
  const labelType = options.labelType;

  if (labelType === 'static') {
    classNames.push('flex flex-col gap-ui-2');
  }

  if (labelType === 'inset') {
    classNames.push(
      'flex flex-col rounded-md border bg-background shadow-xs focus-within:ring-[3px]',
    );
    if (options.invalid) {
      classNames.push('border-destructive focus-within:ring-destructive/25');
    } else {
      classNames.push('border-input focus-within:border-ring focus-within:ring-ring/25');
    }
  }

  if (labelType === 'over' || labelType === 'on' || labelType === 'in') {
    const size = options.size;
    if (labelType === 'in') {
      if (size === 'sm' || size === 'md') {
        classNames.push('[--control-h:3rem]');
      } else if (size === 'lg') {
        classNames.push('[--control-h:3.5rem]');
      } else {
        const unreachable: never = size;
        throw new Error(`Unsupported size: ${unreachable}`);
      }
    } else if (size === 'sm') {
      classNames.push('[--control-h:var(--ui-control-sm)]');
    } else if (size === 'md') {
      classNames.push('[--control-h:var(--ui-control-md)]');
    } else if (size === 'lg') {
      classNames.push('[--control-h:var(--ui-control-lg)]');
    } else {
      const unreachable: never = size;
      throw new Error(`Unsupported size: ${unreachable}`);
    }
  }

  return classNames.join(' ');
}

export function resolveFieldLabelClass(options: FieldLabelClassOptions): string {
  const classNames: string[] = [];
  const labelType = options.labelType;
  const floated = options.floated;

  switch (labelType) {
    case 'static':
      classNames.push('text-ui font-ui');
      if (options.invalid) {
        classNames.push('text-destructive');
      } else if (options.disabled) {
        classNames.push('text-muted-foreground');
      } else {
        classNames.push('text-foreground');
      }
      break;
    case 'inset':
      classNames.push('block cursor-text px-ui-3 pt-ui-2 text-ui-xs leading-none');
      if (options.invalid) {
        classNames.push('text-destructive');
      } else {
        classNames.push('text-muted-foreground');
      }
      break;
    case 'over':
    case 'in':
    case 'on':
      classNames.push(
        // Anchored to the center of the first line (control height), not of the field: so it does not
        // move in fields that grow, such as those showing chips or a textarea.
        'pointer-events-none absolute top-[calc(var(--control-h)/2)] z-10 origin-left text-ui leading-none whitespace-nowrap will-change-[translate,scale] transition-[translate,scale,color,background-color] duration-200 ease-out motion-reduce:transition-none',
      );
      if (labelType === 'on') {
        classNames.push('rounded-sm px-0.5');
        if (options.hasIconLeft) {
          classNames.push('left-[2.125rem]');
        } else {
          classNames.push('start-3');
        }
      } else if (options.hasIconLeft) {
        classNames.push('left-9');
      } else {
        classNames.push('start-3');
      }
      // Same color as `inset` in every floating variant; only `static` uses foreground.
      if (options.invalid) {
        classNames.push('text-destructive');
      } else {
        classNames.push('text-muted-foreground');
      }
      if (labelType === 'over') {
        if (floated) {
          classNames.push('-translate-y-[calc(100%+0.375rem+(var(--control-h)/2))] scale-[0.857]');
        } else {
          classNames.push('-translate-y-1/2 scale-100');
        }
      } else if (labelType === 'in') {
        if (floated) {
          classNames.push('translate-y-[calc(0.5rem-(var(--control-h)/2))] scale-[0.857]');
        } else {
          classNames.push('-translate-y-1/2 scale-100');
        }
      } else if (labelType === 'on') {
        if (floated) {
          classNames.push(
            '-translate-y-[calc(50%+(var(--control-h)/2))] scale-[0.857] bg-background',
          );
        } else {
          classNames.push('-translate-y-1/2 scale-100 bg-transparent');
        }
      } else {
        const unreachable: never = labelType;
        throw new Error(`Unsupported label type: ${unreachable}`);
      }
      break;
    default: {
      const unreachable: never = labelType;
      throw new Error(`Unsupported label type: ${unreachable}`);
    }
  }

  return classNames.join(' ');
}

export function resolveFieldLabelControlExtras(options: FieldLabelControlOptions): string {
  const classNames: string[] = [];
  const labelType = options.labelType;
  const size = options.size;

  if (labelType === 'over' || labelType === 'on' || labelType === 'in') {
    classNames.push(
      'cursor-text focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25',
    );
  }

  if (labelType === 'in') {
    classNames.push('pt-6');
    if (size === 'sm') {
      classNames.push('h-12 text-ui-xs');
    } else if (size === 'md') {
      classNames.push('h-12');
    } else if (size === 'lg') {
      classNames.push('h-14');
    } else {
      const unreachable: never = size;
      throw new Error(`Unsupported size: ${unreachable}`);
    }
  }

  if (options.hasIconLeft) {
    classNames.push('ps-9');
  }

  const endSlots = options.endSlots ?? (options.hasIconRight ? 1 : 0);
  if (endSlots === 1) {
    classNames.push('pe-9');
  } else if (endSlots === 2) {
    classNames.push('pe-16');
  } else if (endSlots > 2) {
    classNames.push('pe-24');
  }

  if (labelType === 'inset') {
    classNames.push(
      'h-ui-control-sm border-0 bg-transparent px-ui-3 shadow-none focus-visible:border-transparent focus-visible:ring-0',
    );
  }

  return classNames.join(' ');
}

export function resolveFieldLabelTriggerExtras(
  labelType: LabelType,
  size: FieldLabelSize = 'md',
): string {
  const classNames: string[] = [];

  if (labelType === 'inset') {
    classNames.push(
      'h-ui-control-sm border-0 bg-transparent shadow-none ring-0 focus-within:ring-0',
    );
  }

  if (labelType === 'in') {
    if (size === 'sm' || size === 'md') {
      classNames.push('h-12');
    } else if (size === 'lg') {
      classNames.push('h-14');
    } else {
      const unreachable: never = size;
      throw new Error(`Unsupported size: ${unreachable}`);
    }
  }

  return classNames.join(' ');
}

export function resolveFieldLabelControlHeight(size: FieldLabelSize): string {
  if (size === 'sm') {
    return 'h-ui-control-sm';
  }
  if (size === 'lg') {
    return 'h-ui-control-lg';
  }
  return 'h-ui-control-md';
}

/** Position of a field's decorative icon; multiline aligns it with the first line. */
export function resolveFieldIconClass(position: FieldIconPosition, multiline = false): string {
  const vertical = multiline ? 'top-2.5' : 'top-1/2 -translate-y-1/2';
  const side = position === 'right' ? 'end-3' : 'start-3';
  return `absolute z-10 ${vertical} ${side}`;
}
