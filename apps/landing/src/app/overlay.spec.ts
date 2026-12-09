import { cyrComputeOverlayPlacement, type CyrOverlayRect } from '@cyrvane/ui';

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

  it('stays below when it fits on neither side', () => {
    const placement = cyrComputeOverlayPlacement(rect(100, 300, 200, 40), { width: 240, height: 700 }, viewport);
    expect(placement.side).toBe('bottom');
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
