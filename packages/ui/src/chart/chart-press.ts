/**
 * Tells the focus that a press gives to a chart from the one of the keyboard: only the second starts at the
 * first value. The browser moves the focus right after `mousedown`, also for a finger or a pen.
 */
export class CyrChartPress {
  active = false;

  start(): void {
    this.active = true;
    setTimeout(() => (this.active = false));
  }
}
