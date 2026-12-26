import {
  DestroyRef,
  InjectionToken,
  booleanAttribute,
  Injector,
  type Signal,
  afterEveryRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { AbstractControl, NgControl, Validators, type ValidationErrors } from '@angular/forms';
import { type CyrTexts, CyrI18n, cyrFormat } from './i18n';

let cyrFieldSequence = 0;

/**
 * Directive applied to a field that imposes a placeholder on it (for example `cyrInputMask` with
 * `showMask`). The field injects it on its own element and uses it instead of its `placeholder`.
 */
export interface CyrFieldPlaceholderSource {
  /** Placeholder text, or `null` to use the field's own. */
  readonly fieldPlaceholder: Signal<string | null>;
}

export const CYR_FIELD_PLACEHOLDER = new InjectionToken<CyrFieldPlaceholderSource>('CYR_FIELD_PLACEHOLDER');

/**
 * Like `booleanAttribute`, but keeps `undefined` so the value can be inherited from another source
 * (for example `fluid`, which takes the container's when not passed). Allows writing the bare attribute.
 */
export function optionalBooleanAttribute(value: unknown): boolean | undefined {
  return value === undefined || value === null ? undefined : booleanAttribute(value);
}

/** Keeps a number or a string for a native attribute; anything else (for example a Signal Forms value) gives `undefined`. */
export function cyrAttributeValue(value: unknown): number | string | null | undefined {
  if (typeof value === 'number' || typeof value === 'string' || value === null) {
    return value;
  }
  return undefined;
}

/** Generates a unique id for a field's internal elements (label, help text). */
export function nextCyrFieldId(prefix: string): string {
  cyrFieldSequence += 1;
  return `${prefix}-${cyrFieldSequence}`;
}

/** Joins ids for `aria-describedby` / `aria-labelledby`, ignoring empty ones. Returns `null` if none is left. */
export function joinCyrIds(...ids: readonly (string | null | undefined)[]): string | null {
  const parts: string[] = [];
  for (const id of ids) {
    if (id !== null && id !== undefined && id.length > 0) {
      parts.push(id);
    }
  }
  if (parts.length === 0) {
    return null;
  }
  return parts.join(' ');
}

/** Standard `required` error, compatible with `Validators.required`. */
export function cyrRequiredError(required: boolean, empty: boolean): ValidationErrors | null {
  if (required && empty) {
    return { required: true };
  }
  return null;
}

export interface CyrFormFieldState {
  /** `true` when the Angular Forms control is invalid and has been touched or modified. */
  readonly invalid: Signal<boolean>;
  /** `true` when the control has `Validators.required`. */
  readonly required: Signal<boolean>;
  /** Errors of the control, or `null` without errors or without a form. */
  readonly errors: Signal<ValidationErrors | null>;
  /**
   * Error message for the field: the message of the validation error, or else `fixed`
   * (the component's `invalidText`). An error without a message and without `fixed` gives
   * the generic text. Empty when there is nothing to show.
   */
  invalidMessage(fixed: string): string;
  /**
   * Invalid state of the field: the component's own `invalid` input or the form's.
   * With Signal Forms the form writes the `invalid` input itself, before the control is
   * touched; in that case only the form's state counts, which waits for touched or dirty.
   */
  isInvalid(own: boolean): boolean;
}

type CyrValidationTexts = CyrTexts['validation'];

function errorParam(context: unknown, locale: string | undefined, ...keys: readonly string[]): string | number | undefined {
  if (context === null || typeof context !== 'object') {
    return undefined;
  }
  const record = context as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' || typeof value === 'string') {
      return value;
    }
    if (value instanceof Date) {
      return value.toLocaleDateString(locale);
    }
  }
  return undefined;
}

function knownErrorMessage(
  kind: string,
  context: unknown,
  texts: CyrValidationTexts,
  locale: string | undefined,
): string | null {
  switch (kind) {
    case 'required':
      return texts.required;
    case 'minlength':
    case 'minLength': {
      const length = errorParam(context, locale, 'requiredLength', 'minLength');
      return length === undefined ? null : cyrFormat(texts.minLength, length);
    }
    case 'maxlength':
    case 'maxLength': {
      const length = errorParam(context, locale, 'requiredLength', 'maxLength');
      return length === undefined ? null : cyrFormat(texts.maxLength, length);
    }
    case 'min': {
      const min = errorParam(context, locale, 'min');
      return min === undefined ? null : cyrFormat(texts.min, min);
    }
    case 'max': {
      const max = errorParam(context, locale, 'max');
      return max === undefined ? null : cyrFormat(texts.max, max);
    }
    case 'email':
      return texts.email;
    case 'pattern':
      return texts.pattern;
    case 'inputMask':
      return texts.incomplete;
    case 'passwordRequirements':
      return texts.passwordRequirements;
    default:
      return null;
  }
}

/**
 * Message for the errors of a control. For each error, in order: its own `message`
 * (Signal Forms validators, or a custom validator that returns `{ kind: 'text' }` or
 * `{ kind: { message } }`), then the default text for the known validators. Returns `null`
 * without errors or when no error has a message. The dates are written with `locale` (the browser's by default).
 */
export function resolveCyrErrorMessage(
  errors: ValidationErrors | null,
  texts: CyrValidationTexts,
  locale?: string,
): string | null {
  if (errors === null) {
    return null;
  }
  const entries = Object.entries(errors);
  if (entries.length === 0) {
    return null;
  }
  for (const [kind, context] of entries) {
    if (typeof context === 'string' && context.length > 0) {
      return context;
    }
    if (context !== null && typeof context === 'object') {
      const message = (context as { message?: unknown }).message;
      if (typeof message === 'string' && message.length > 0) {
        return message;
      }
    }
    const known = knownErrorMessage(kind, context, texts, locale);
    if (known !== null) {
      return known;
    }
  }
  return null;
}

/** The error of a control is shown once it has been touched or modified. */
function isShownInvalid(control: Pick<AbstractControl, 'invalid' | 'touched' | 'dirty'>): boolean {
  return control.invalid === true && (control.touched === true || control.dirty === true);
}

/**
 * Connects a form component to its host's `NgControl` (`formControl`, `formControlName`,
 * `ngModel` or Signal Forms' `formField`) to reflect `invalid`, `required` and the errors
 * without passing them by hand.
 *
 * Must be called in the component's injection context (field or constructor).
 */
export function injectCyrFormField(): CyrFormFieldState {
  const injector = inject(Injector);
  const destroyRef = inject(DestroyRef);
  const i18n = inject(CyrI18n);
  const control = signal<NgControl['control'] | null>(null);
  /** With Signal Forms the control is not an `AbstractControl` and its state is made of signals. */
  const signalForms = signal(false);
  /** Reactive Forms and `ngModel` do not use signals: every control event bumps this version. */
  const version = signal(0);
  let ngControl: NgControl | null | undefined;
  let subscription: { unsubscribe(): void } | undefined;

  /** Follows the control of the directive, which changes when the form or the control is replaced. */
  const connect = (): void => {
    // NgControl cannot be injected in the constructor: it needs NG_VALUE_ACCESSOR, which is
    // the component itself.
    ngControl ??= injector.get(NgControl, null, { self: true, optional: true });
    const current = ngControl?.control ?? null;
    if (current === untracked(control)) {
      return;
    }
    subscription?.unsubscribe();
    subscription = undefined;
    if (current instanceof AbstractControl) {
      subscription = current.events.subscribe(() => version.update((n) => n + 1));
    }
    signalForms.set(current !== null && !(current instanceof AbstractControl));
    control.set(current);
  };

  // The first effect runs on the first change detection, when the host directives already exist
  // and have received their inputs; it also runs on the server.
  effect(() => untracked(connect));
  // Two things are not told, and are compared after each render: the directive with another control, and a
  // change made with `emitEvent: false`.
  const checking = afterEveryRender({
    read: () => {
      connect();
      const current = untracked(control);
      if (
        current instanceof AbstractControl &&
        (isShownInvalid(current) !== untracked(invalid) ||
          current.errors !== untracked(errors) ||
          current.hasValidator(Validators.required) !== untracked(required))
      ) {
        version.update((n) => n + 1);
      }
    },
  });
  destroyRef.onDestroy(() => {
    checking.destroy();
    subscription?.unsubscribe();
  });

  const invalid = computed(() => {
    version();
    const current = control();
    return current !== null && isShownInvalid(current);
  });
  const required = computed(() => {
    version();
    return control()?.hasValidator(Validators.required) ?? false;
  });
  const errors = computed<ValidationErrors | null>(() => {
    version();
    return control()?.errors ?? null;
  });
  const errorMessage = computed(() => resolveCyrErrorMessage(errors(), i18n.texts().validation, i18n.locale()));
  const invalidMessage = (fixed: string): string => {
    const message = errorMessage();
    if (message !== null) {
      return message;
    }
    if (fixed.length > 0) {
      return fixed;
    }
    return errors() === null ? '' : i18n.texts().validation.invalid;
  };

  return {
    invalid,
    required,
    errors,
    invalidMessage,
    isInvalid: (own) => (signalForms() ? invalid() : own || invalid()),
  };
}
