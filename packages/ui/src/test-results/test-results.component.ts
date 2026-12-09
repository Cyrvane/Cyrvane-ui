import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { CyrCodeBlockComponent } from '../code-block/code-block.component';
import { CyrTraceComponent, CyrTraceContentDirective, CyrTraceItemComponent } from '../trace/trace.component';
import { type CyrTraceStatus } from '../trace/trace.models';
import { CyrI18n, cyrFormat } from '../utils/i18n';

export type CyrTestStatus = 'passed' | 'failed' | 'skipped' | 'running';

export interface CyrTestCase {
  name: string;
  status: CyrTestStatus;
  /** Secondary text, such as "12 ms". */
  duration?: string;
  /** Failure message or stack, shown when the test opens. */
  error?: string;
}

export interface CyrTestSuite {
  /** Usually the file, such as `cart.spec.ts`. */
  name: string;
  tests: readonly CyrTestCase[];
}

/**
 * A test run: a summary ("Tests run: 5, failed: 1") that opens the suites, and suites that open
 * their tests. Suites with failures start open, and failed tests open to show their error.
 */
@Component({
  selector: 'cyr-test-results',
  imports: [CyrCodeBlockComponent, CyrTraceComponent, CyrTraceItemComponent, CyrTraceContentDirective],
  template: `
    <cyr-trace-item icon="flask" [label]="summary()" [status]="summaryStatus()" statusLabel="" [(open)]="open">
      <ng-container ngProjectAs="[cyrTraceActions]"><ng-content select="[cyrTraceActions]" /></ng-container>
      <ng-template cyrTraceContent>
        <cyr-trace>
          @for (suite of suites(); track suite.name; let i = $index) {
            <cyr-trace-item
              icon="file"
              [label]="suite.name"
              [detail]="suiteDetail(suite)"
              [status]="suiteStatus(suite)"
              [statusLabel]="suiteStatus(suite) === 'error' ? undefined : ''"
              [open]="suiteOpen()[i]"
              (openChange)="setSuiteOpen(i, $event)"
            >
              <ng-template cyrTraceContent>
                <ul class="m-0 flex list-none flex-col p-0">
                  @for (test of suite.tests; track test.name) {
                    <li>
                      <cyr-trace-item
                        [label]="test.name"
                        [status]="testStatus(test)"
                        [icon]="test.status === 'skipped' ? 'minus' : undefined"
                        [statusLabel]="test.status === 'skipped' ? texts().ai.skipped : test.status === 'passed' ? texts().ai.passed : undefined"
                        [detail]="test.duration"
                        [open]="test.status === 'failed'"
                      >
                        @if (test.error) {
                          <ng-template cyrTraceContent>
                            <cyr-code-block size="sm" variant="destructive" [code]="test.error" [copyable]="false" wrap />
                          </ng-template>
                        }
                      </cyr-trace-item>
                    </li>
                  }
                </ul>
              </ng-template>
            </cyr-trace-item>
          }
        </cyr-trace>
      </ng-template>
    </cyr-trace-item>
  `,
  host: { class: 'cyr-chrome block font-theme text-ui' },
})
export class CyrTestResultsComponent {
  readonly suites = input<readonly CyrTestSuite[]>([]);
  /** Shows the suites. Supports two-way binding. */
  readonly open = model(true);

  protected readonly texts = inject(CyrI18n).texts;
  private readonly all = computed(() => this.suites().flatMap((suite) => suite.tests));
  protected readonly suiteOpen = linkedSignal(() => this.suites().map((suite) => suite.tests.some((test) => test.status === 'failed')));

  protected readonly summaryStatus = computed<CyrTraceStatus>(() => {
    const tests = this.all();
    if (tests.some((test) => test.status === 'running')) {
      return 'running';
    }
    return tests.some((test) => test.status === 'failed') ? 'error' : 'done';
  });

  protected readonly summary = computed(() => this.counts(this.all(), this.texts().ai.ranTests));

  protected suiteDetail(suite: CyrTestSuite): string {
    return this.counts(suite.tests, this.texts().ai.testCount);
  }

  protected suiteStatus(suite: CyrTestSuite): CyrTraceStatus {
    if (suite.tests.some((test) => test.status === 'running')) {
      return 'running';
    }
    return suite.tests.some((test) => test.status === 'failed') ? 'error' : 'none';
  }

  protected testStatus(test: CyrTestCase): CyrTraceStatus {
    switch (test.status) {
      case 'passed':
        return 'done';
      case 'failed':
        return 'error';
      case 'running':
        return 'running';
      default:
        return 'none';
    }
  }

  protected setSuiteOpen(index: number, open: boolean): void {
    this.suiteOpen.update((list) => list.map((value, i) => (i === index ? open : value)));
  }

  private counts(tests: readonly CyrTestCase[], template: string): string {
    const ai = this.texts().ai;
    const failed = tests.filter((test) => test.status === 'failed').length;
    const skipped = tests.filter((test) => test.status === 'skipped').length;
    const parts = [cyrFormat(template, tests.length)];
    if (failed > 0) {
      parts.push(cyrFormat(ai.testsFailed, failed));
    }
    if (skipped > 0) {
      parts.push(cyrFormat(ai.testsSkipped, skipped));
    }
    return parts.join(', ');
  }
}
