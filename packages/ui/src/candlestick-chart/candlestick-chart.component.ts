import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CYR_CHART_STYLES, CYR_CHART_TEMPLATE, CyrChartBase } from '../chart/chart-base';
import type { CyrChartSeriesType } from '../chart/chart.models';

/**
 * Open, high, low and close of each period as candles: the body goes from the open to the close and
 * the wick from the low to the high. Rises take --ui-chart-positive and falls --ui-chart-negative.
 * Series without a type are drawn as `candle`; lines and bars can be mixed in, such as a moving average.
 */
@Component({
  selector: 'cyr-candlestick-chart',
  imports: [NgTemplateOutlet],
  template: CYR_CHART_TEMPLATE,
  styles: CYR_CHART_STYLES,
})
export class CyrCandlestickChartComponent extends CyrChartBase {
  protected readonly defaultType: CyrChartSeriesType = 'candle';
}
