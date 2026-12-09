import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** Points on two numeric axes; with a size, bubbles. Series without a type are drawn as `scatter`. */
@Component({
  selector: 'cyr-scatter-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrScatterChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'scatter';
}
