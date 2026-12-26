/** An entry of a legend: its name, and whether the app starts it hidden. */
interface LegendSource {
  readonly name: string;
  readonly hidden?: boolean;
}

/**
 * What the user showed and hid in the legend, by the name of each entry, so new data (a refresh, one
 * more series, a moment without any) does not bring back what was hidden.
 */
export class CyrLegendMemory {
  private readonly chosen = new Map<string, { visible: boolean; hidden: boolean }>();

  /** Entries with the same name are told apart by their order. */
  private keys(entries: readonly LegendSource[]): string[] {
    const seen = new Map<string, number>();
    return entries.map(({ name }) => {
      const nth = seen.get(name) ?? 0;
      seen.set(name, nth + 1);
      return `${nth}:${name}`;
    });
  }

  /** Visibility of each entry: what the user chose, unless the app has changed its own `hidden` since. */
  apply(entries: readonly LegendSource[]): boolean[] {
    return this.keys(entries).map((key, i) => {
      const hidden = !!entries[i].hidden;
      const choice = this.chosen.get(key);
      return choice?.hidden === hidden ? choice.visible : !hidden;
    });
  }

  keep(entries: readonly LegendSource[], index: number, visible: boolean): void {
    const key = this.keys(entries)[index];
    if (key !== undefined) {
      this.chosen.set(key, { visible, hidden: !!entries[index].hidden });
    }
  }
}
