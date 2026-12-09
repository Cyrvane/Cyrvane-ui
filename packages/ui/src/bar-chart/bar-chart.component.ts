import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** Grouped or stacked bars over categories or dates. Series without a type are drawn as `bar`. */
@Component({
  selector: 'cyr-bar-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrBarChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'bar';
}
