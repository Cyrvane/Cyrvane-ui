import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** How a starting value turns into an ending value through positive and negative changes. Series without a type are drawn as `waterfall`. */
@Component({
  selector: 'cyr-waterfall-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrWaterfallChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'waterfall';
}
