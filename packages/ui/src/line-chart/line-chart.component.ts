import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** Lines and areas over categories or dates, with smooth, straight or stepped curves. Series without a type are drawn as `line`. */
@Component({
  selector: 'cyr-line-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrLineChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'line';
}
