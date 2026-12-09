import { cyrClassList } from './cn';

type VariantMap = Record<string, Record<string, string>>;

/** Options of a variants function: one choice per variant, plus extra classes. */
export type CyrVariantOptions<V extends VariantMap> = { [K in keyof V]?: keyof V[K] | null } & {
  class?: string;
  className?: string;
};

/** Variant values accepted by a function made with `cyrVariants`. */
export type CyrVariantProps<F> = F extends (options?: infer O) => string ? Omit<NonNullable<O>, 'class' | 'className'> : never;

interface CyrVariantsConfig<V extends VariantMap> {
  variants: V;
  defaultVariants?: { [K in keyof V]?: keyof V[K] };
  compoundVariants?: ({ [K in keyof V]?: keyof V[K] } & { class: string })[];
}

/**
 * Builds a function that returns the base classes plus the classes of the chosen variants.
 * `cyrVariants('base', { variants: { size: { sm: '...', lg: '...' } } })({ size: 'sm' })`.
 */
export function cyrVariants<V extends VariantMap>(base: string, config: CyrVariantsConfig<V>) {
  return (options: CyrVariantOptions<V> = {}): string => {
    const chosen: Partial<Record<keyof V, PropertyKey>> = {};
    const parts = [base];
    for (const name of Object.keys(config.variants) as (keyof V)[]) {
      const value = options[name] ?? config.defaultVariants?.[name];
      if (value === undefined || value === null) {
        continue;
      }
      chosen[name] = value;
      parts.push(config.variants[name][value as string] ?? '');
    }
    for (const compound of config.compoundVariants ?? []) {
      const { class: classes, ...conditions } = compound;
      if (Object.entries(conditions).every(([name, value]) => chosen[name as keyof V] === value)) {
        parts.push(classes);
      }
    }
    return cyrClassList(...parts, options.class, options.className);
  };
}
