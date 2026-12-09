import { Directive, output, signal } from '@angular/core';
import { CYR_CHART_SYNC, type CyrChartSyncGroup, type CyrChartSyncState } from '../chart/chart-sync';

/**
 * Syncs the cartesian charts inside it: hovering or moving with the keyboard in one of them shows
 * the crosshair and the tooltip of the same slot in all of them. The charts should share their labels.
 */
@Directive({
  selector: '[cyrChartSync]',
  exportAs: 'cyrChartSync',
  providers: [{ provide: CYR_CHART_SYNC, useExisting: CyrChartSyncDirective }],
})
export class CyrChartSyncDirective implements CyrChartSyncGroup {
  /** Active slot of the group, or null when it is left. */
  readonly activeChange = output<number | null>();

  readonly state = signal<CyrChartSyncState>({ source: null, index: null });

  publish(source: string, index: number | null): void {
    const current = this.state();
    if (current.index === index && (current.source === source || index === null)) {
      return;
    }
    this.state.set({ source, index });
    if (current.index !== index) {
      this.activeChange.emit(index);
    }
  }
}
