import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** Bands between a low and a high value, such as a minimum and maximum or a forecast range, with lines on top. Series without a type are drawn as `range`. */
@Component({
  selector: 'cyr-range-area-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrRangeAreaChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'range';
}
