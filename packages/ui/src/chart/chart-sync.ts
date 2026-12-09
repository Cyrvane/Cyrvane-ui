import { InjectionToken, type WritableSignal } from '@angular/core';

/** Shared position of a group of synced charts. */
export interface CyrChartSyncState {
  /** Id of the chart that moved last. */
  readonly source: string | null;
  /** Active slot, or null when no chart has one. */
  readonly index: number | null;
}

export interface CyrChartSyncGroup {
  readonly state: WritableSignal<CyrChartSyncState>;
  publish(source: string, index: number | null): void;
}

export const CYR_CHART_SYNC = new InjectionToken<CyrChartSyncGroup>('CYR_CHART_SYNC');
