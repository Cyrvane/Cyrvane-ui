import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CyrConfirmPopupComponent,
  CyrFocusTrapDirective,
  CyrHoverCardComponent,
  CyrHoverCardContentDirective,
  CyrHoverCardTriggerDirective,
  CyrPopoverComponent,
  CyrSplitButtonComponent,
  cyrComputeOverlayPlacement,
  cyrFloatInModal,
  cyrLinkOverlay,
  cyrListenOverlay,
  cyrModalOf,
  cyrNextLayer,
  cyrOverlayContains,
  type CyrOverlayRect,
} from '@cyrvane/ui';

const viewport = { width: 1000, height: 800 };

function rect(left: number, top: number, width: number, height: number): CyrOverlayRect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

describe('cyrComputeOverlayPlacement', () => {
  it('opens below the anchor, aligned to its start', () => {
    const placement = cyrComputeOverlayPlacement(rect(100, 100, 200, 40), { width: 240, height: 300 }, viewport);
    expect(placement).toEqual(expect.objectContaining({ top: 144, left: 100, side: 'bottom' }));
  });

  it('flips above when there is no room below and there is above', () => {
    const placement = cyrComputeOverlayPlacement(rect(100, 600, 200, 40), { width: 240, height: 300 }, viewport);
    expect(placement.side).toBe('top');
    expect(placement.top).toBe(600 - 4 - 300);
  });

  it('fits on neither side: the side with more room, pushed inside the viewport', () => {
    // 460 px below, 300 above, the panel needs 700: below, moved up to stay on screen.
    const placement = cyrComputeOverlayPlacement(rect(100, 300, 200, 40), { width: 240, height: 700 }, viewport);
    expect(placement.side).toBe('bottom');
    expect(placement.top).toBe(800 - 700 - 8);
    expect(placement.shifted).toBe(true);
  });

  it('fits on neither side and there is more room above: above, pushed inside the viewport', () => {
    const placement = cyrComputeOverlayPlacement(rect(100, 500, 200, 40), { width: 240, height: 600 }, viewport);
    expect(placement.side).toBe('top');
    expect(placement.top).toBe(8);
    expect(placement.shifted).toBe(true);
  });

  it('is not shifted when it fits on a side', () => {
    expect(cyrComputeOverlayPlacement(rect(100, 100, 200, 40), { width: 240, height: 300 }, viewport).shifted).toBe(false);
    expect(cyrComputeOverlayPlacement(rect(100, 600, 200, 40), { width: 240, height: 300 }, viewport).shifted).toBe(false);
  });

  it('a tooltip near the corner flips and moves along the edge, with the arrow on its element', () => {
    // A 36 px button 4 px from the top right corner, a 140 x 32 tooltip asked above it.
    const button = rect(960, 4, 36, 36);
    const placement = cyrComputeOverlayPlacement(button, { width: 140, height: 32 }, viewport, {
      side: 'top',
      align: 'center',
      gap: 0,
      margin: 8,
    });
    expect(placement.side).toBe('bottom');
    expect(placement.left).toBe(1000 - 140 - 8);
    // The center of the button, measured from the tooltip's start edge.
    expect(placement.arrowOffset).toBe(960 + 18 - (1000 - 140 - 8));
  });

  it('aligns to the end edge when the start would overflow', () => {
    const placement = cyrComputeOverlayPlacement(rect(800, 100, 150, 40), { width: 300, height: 100 }, viewport);
    expect(placement.left).toBe(950 - 300);
  });

  it('keeps the panel inside the viewport when no edge fits', () => {
    const placement = cyrComputeOverlayPlacement(rect(950, 100, 40, 40), { width: 600, height: 100 }, viewport, {
      align: 'center',
    });
    expect(placement.left).toBe(1000 - 600 - 8);
  });

  it('matches the anchor width', () => {
    const min = cyrComputeOverlayPlacement(rect(100, 100, 300, 40), { width: 120, height: 100 }, viewport, {
      matchWidth: 'min',
    });
    expect(min.width).toBe(300);
    const equal = cyrComputeOverlayPlacement(rect(100, 100, 300, 40), { width: 420, height: 100 }, viewport, {
      matchWidth: 'equal',
    });
    expect(equal.width).toBe(300);
  });

  it('swaps start and end from right to left', () => {
    const placement = cyrComputeOverlayPlacement(rect(400, 100, 200, 40), { width: 300, height: 100 }, viewport, {
      rtl: true,
    });
    expect(placement.left).toBe(600 - 300);
  });

  it('places on the sides and reports the arrow offset', () => {
    const placement = cyrComputeOverlayPlacement(rect(100, 300, 40, 40), { width: 200, height: 100 }, viewport, {
      side: 'right',
      align: 'center',
      gap: 10,
    });
    expect(placement.left).toBe(150);
    expect(placement.top).toBe(270);
    expect(placement.arrowOffset).toBe(50);
  });
});

describe('cyrFloatInModal', () => {
  it('leaves a panel outside a modal dialog as it is', () => {
    const field = document.createElement('div');
    const panel = document.createElement('div');
    panel.style.position = 'absolute';
    field.appendChild(panel);
    document.body.appendChild(field);
    expect(cyrModalOf(field)).toBeNull();
    expect(cyrFloatInModal(panel, field)).toBeNull();
    expect(panel.style.position).toBe('absolute');
    field.remove();
  });
});

describe('panels opened from other panels', () => {
  function element(parent: Element = document.body): HTMLElement {
    return parent.appendChild(document.createElement('div'));
  }

  it('belong to the panel that holds their anchor, however deep', () => {
    const outer = element();
    const inner = element();
    const innermost = element();
    cyrLinkOverlay(inner, element(outer));
    cyrLinkOverlay(innermost, element(inner));
    expect(cyrOverlayContains([outer], element(innermost))).toBe(true);
    expect(cyrOverlayContains([inner], element(outer))).toBe(false);
    expect(cyrOverlayContains([outer, null, undefined], element())).toBe(false);
  });

  it('that hang from themselves are not followed forever', () => {
    const panel = element();
    cyrLinkOverlay(panel, element(panel));
    expect(cyrOverlayContains([element()], panel)).toBe(false);
  });

  it('do not count as outside when they are pressed', () => {
    const outer = element();
    const inner = element();
    cyrLinkOverlay(inner, element(outer));
    let outside = 0;
    const stop = cyrListenOverlay(document, { inside: () => [outer], outside: () => outside++ });
    inner.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(outside).toBe(0);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(outside).toBe(1);
    stop();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(outside).toBe(1);
  });

  it('go over the ones opened before', () => {
    const first = cyrNextLayer();
    expect(first).toBeGreaterThan(1050);
    expect(cyrNextLayer()).toBeGreaterThan(first);
  });
});

@Component({
  imports: [
    CyrConfirmPopupComponent,
    CyrFocusTrapDirective,
    CyrHoverCardComponent,
    CyrHoverCardContentDirective,
    CyrHoverCardTriggerDirective,
    CyrPopoverComponent,
    CyrSplitButtonComponent,
  ],
  template: `
    <cyr-popover>
      <button cyrPopoverTrigger id="opener">Open</button>
      <ng-template #content>
        <button id="apply" (click)="popover().hide()">Apply</button>
        <cyr-confirm-popup (confirmed)="log.push('confirmed')"><button id="delete">Delete</button></cyr-confirm-popup>
        <cyr-split-button label="Save" [items]="[{ label: 'Save as', command: saveAs }]" />
      </ng-template>
    </cyr-popover>
    <cyr-hover-card>
      <button cyrHoverCardTrigger id="card">Card</button>
      <ng-template cyrHoverCardContent><a id="card-link" href="#card">Link</a></ng-template>
    </cyr-hover-card>
    @if (first()) {
      <div id="first" cyrFocusTrap>
        <button id="first-button">First</button>
        <cyr-popover #inTrap><button cyrPopoverTrigger id="trap-opener">Open</button><input cyrPopoverContent id="trap-field" /></cyr-popover>
      </div>
    }
    @if (second()) {
      <div id="second" cyrFocusTrap><button id="second-button">Second</button></div>
    }
  `,
})
class PanelsComponent {
  readonly log: string[] = [];
  readonly saveAs = (): void => void this.log.push('save as');
  readonly popover = viewChild.required(CyrPopoverComponent);
  readonly first = signal(false);
  readonly second = signal(false);
}

describe('floating panels', () => {
  const clientRects = Element.prototype.getClientRects;
  // Without layout nothing would count as visible.
  beforeAll(() => {
    Element.prototype.getClientRects = () => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList;
  });
  afterAll(() => {
    Element.prototype.getClientRects = clientRects;
  });

  async function setup() {
    const fixture = TestBed.createComponent(PanelsComponent);
    document.body.appendChild(fixture.nativeElement);
    const stable = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    await stable();
    const find = (selector: string) => document.querySelector(selector) as HTMLElement;
    /** A press takes time: what the pointer down closes is gone before the click. */
    const press = async (element: HTMLElement) => {
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      await stable();
      element.focus();
      if (element.isConnected) {
        element.click();
      }
      await stable();
    };
    return { host: fixture.componentInstance, stable, find, press };
  }

  it('a confirmation opened from a popover can be answered, and the popover stays', async () => {
    const { host, find, press } = await setup();
    await press(find('#opener'));
    await press(find('#delete'));
    const layers = ['.cyr-popover-panel', '.cyr-confirm-popup-panel'].map((panel) => Number(find(panel).style.zIndex));
    expect(layers[1]).toBeGreaterThan(layers[0]);
    await press(Array.from(document.querySelectorAll<HTMLElement>('.cyr-confirm-popup-panel button')).at(-1) as HTMLElement);
    expect(host.log).toEqual(['confirmed']);
    expect(find('.cyr-popover-panel')).not.toBeNull();
    expect(document.activeElement).toBe(find('#delete'));
  });

  it('the menu of a split button in a popover runs its items', async () => {
    const { host, find, press } = await setup();
    await press(find('#opener'));
    await press(find('.cyr-popover-panel [aria-haspopup="menu"]'));
    await press(find('.cyr-split-menu [role="menuitem"]'));
    expect(host.log).toEqual(['save as']);
    expect(find('.cyr-popover-panel')).not.toBeNull();
    await press(document.body);
    expect(find('.cyr-popover-panel')).toBeNull();
  });

  it('a popover closed from its own content returns the focus to its trigger', async () => {
    const { find, press } = await setup();
    await press(find('#opener'));
    await press(find('#apply'));
    expect(find('.cyr-popover-panel')).toBeNull();
    expect(document.activeElement).toBe(find('#opener'));
  });

  it('Escape in a hover card closes it for good and returns the focus to its trigger', async () => {
    const { find, stable } = await setup();
    find('#card').focus();
    await stable();
    find('#card-link').focus();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    find('#card-link').dispatchEvent(event);
    await stable();
    await stable();
    expect(event.defaultPrevented).toBe(true);
    expect(find('#card-link')).toBeNull();
    expect(document.activeElement).toBe(find('#card'));
  });

  it('with two focus traps the last one holds the focus, and returns it when it goes away', async () => {
    const { host, find, stable } = await setup();
    host.first.set(true);
    await stable();
    expect(document.activeElement).toBe(find('#first-button'));
    host.second.set(true);
    await stable();
    expect(document.activeElement).toBe(find('#second-button'));
    find('#first-button').focus();
    expect(document.activeElement).toBe(find('#second-button'));
    host.second.set(false);
    await stable();
    expect(document.activeElement).toBe(find('#first-button'));
    find('#opener').focus();
    expect(document.activeElement).toBe(find('#first-button'));
  });

  it('a popover opened from a focus trap takes the focus', async () => {
    const { host, find, stable, press } = await setup();
    host.first.set(true);
    await stable();
    await press(find('#trap-opener'));
    expect(document.activeElement).toBe(find('#trap-field'));
  });
});
