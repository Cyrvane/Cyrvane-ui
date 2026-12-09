import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/** Bars, lines and areas on the same axis, with an optional second value axis on the right. Series without a type are drawn as `bar`. */
@Component({
  selector: 'cyr-combo-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrComboChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'bar';
}
