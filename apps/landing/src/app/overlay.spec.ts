import { cyrComputeOverlayPlacement, cyrFloatInModal, cyrModalOf, type CyrOverlayRect } from '@cyrvane/ui';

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
