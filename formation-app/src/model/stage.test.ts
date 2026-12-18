import { describe, it, expect } from "vitest";
import {
  allowedArea,
  padArea,
  computeView,
  stageToPixels,
  pixelsToStage,
  rectToPixels,
  clampToArea,
  gridLines,
  snapToGrid,
  formatFeet,
  wingSlotPosition,
  lerp,
  lerpPosition,
  easeInOut,
  WING_WIDTH_FT,
} from "./stage";

const square = { minX: 0, maxX: 10, minY: 0, maxY: 10 };

describe("allowedArea and padArea", () => {
  it("adds wings on both sides of the stage", () => {
    expect(allowedArea(40, 25)).toEqual({
      minX: -WING_WIDTH_FT,
      maxX: 40 + WING_WIDTH_FT,
      minY: 0,
      maxY: 25,
    });
  });

  it("pads every side", () => {
    expect(padArea(square, 1)).toEqual({ minX: -1, maxX: 11, minY: -1, maxY: 11 });
  });
});

describe("computeView", () => {
  it("fits a square area exactly into a square canvas", () => {
    const view = computeView(square, 100, 100);
    expect(view.scale).toBe(10);
    expect(stageToPixels({ x: 0, y: 0 }, view)).toEqual({ x: 0, y: 0 });
    expect(stageToPixels({ x: 10, y: 10 }, view)).toEqual({ x: 100, y: 100 });
  });

  it("contain: uses the smaller scale and centers the leftover space", () => {
    const wide = { minX: 0, maxX: 20, minY: 0, maxY: 10 };
    const view = computeView(wide, 100, 100, "contain");
    expect(view.scale).toBe(5);
    // 20 ft x 10 ft at 5 px/ft = 100 x 50 px, centered vertically
    expect(stageToPixels({ x: 0, y: 0 }, view)).toEqual({ x: 0, y: 25 });
  });

  it("cover: uses the larger scale", () => {
    const wide = { minX: 0, maxX: 20, minY: 0, maxY: 10 };
    expect(computeView(wide, 100, 100, "cover").scale).toBe(10);
  });

  it("handles areas that start below zero (the wings)", () => {
    const area = allowedArea(40, 25);
    const view = computeView(area, 560, 250);
    const left = stageToPixels({ x: area.minX, y: 0 }, view);
    expect(left.x).toBeCloseTo(0);
  });
});

describe("stageToPixels / pixelsToStage", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 3.5, y: 7.25 },
    { x: 10, y: 10 },
    { x: -2, y: 4 },
  ];

  for (const flipped of [false, true]) {
    it(`round-trips every point (flipped: ${flipped})`, () => {
      const view = computeView(padArea(square, 1), 300, 200, "contain", flipped);
      for (const p of points) {
        const back = pixelsToStage(stageToPixels(p, view), view);
        expect(back.x).toBeCloseTo(p.x);
        expect(back.y).toBeCloseTo(p.y);
      }
    });
  }

  it("flipped view puts frontstage-left at the bottom right", () => {
    const view = computeView(square, 100, 100, "contain", true);
    expect(stageToPixels({ x: 0, y: 0 }, view)).toEqual({ x: 100, y: 100 });
  });

  it("flipped view maps the area onto itself", () => {
    const view = computeView(square, 100, 100, "contain", true);
    expect(stageToPixels({ x: 10, y: 10 }, view)).toEqual({ x: 0, y: 0 });
    expect(stageToPixels({ x: 5, y: 5 }, view)).toEqual({ x: 50, y: 50 });
  });
});

describe("rectToPixels", () => {
  const box = { minX: 0, maxX: 2, minY: 0, maxY: 3 };

  it("converts an area to a pixel rectangle", () => {
    const view = computeView(square, 100, 100);
    expect(rectToPixels(box, view)).toEqual({ x: 0, y: 0, width: 20, height: 30 });
  });

  it("keeps a positive width and height when flipped", () => {
    const view = computeView(square, 100, 100, "contain", true);
    expect(rectToPixels(box, view)).toEqual({ x: 80, y: 70, width: 20, height: 30 });
  });
});

describe("clampToArea", () => {
  it("leaves points inside unchanged", () => {
    expect(clampToArea({ x: 5, y: 5 }, square)).toEqual({ x: 5, y: 5 });
  });

  it("pulls points back to the nearest edge", () => {
    expect(clampToArea({ x: -3, y: 12 }, square)).toEqual({ x: 0, y: 10 });
  });
});

describe("gridLines", () => {
  const grid = gridLines(40, 25, 10, 4, 4);

  it("counts the section and subsection lines", () => {
    expect(grid.majorX).toHaveLength(9);
    expect(grid.minorX).toHaveLength(30);
    expect(grid.majorY).toHaveLength(3);
    expect(grid.minorY).toHaveLength(12);
  });

  it("places section lines evenly", () => {
    expect(grid.majorX[0]).toBeCloseTo(4);
    expect(grid.majorX[8]).toBeCloseTo(36);
    expect(grid.majorY).toEqual([6.25, 12.5, 18.75]);
  });

  it("never draws on the stage edges", () => {
    for (const x of [...grid.majorX, ...grid.minorX]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(40);
    }
  });

  it("draws nothing for an axis with 0 sections", () => {
    const none = gridLines(40, 25, 0, 4, 4);
    expect(none.majorX).toEqual([]);
    expect(none.minorX).toEqual([]);
    expect(none.majorY).toHaveLength(3);
  });
});

describe("snapToGrid", () => {
  it("snaps to the nearest subsection intersection", () => {
    const p = snapToGrid({ x: 13.7, y: 5.0 }, 40, 25, 10, 4, 4);
    expect(p.x).toBeCloseTo(14);
    expect(p.y).toBeCloseTo(4.6875);
  });

  it("leaves a point already on the grid unchanged", () => {
    const p = snapToGrid({ x: 8, y: 6.25 }, 40, 25, 10, 4, 4);
    expect(p.x).toBeCloseTo(8);
    expect(p.y).toBeCloseTo(6.25);
  });

  it("is disabled when either axis has 0 sections", () => {
    const p = { x: 13.7, y: 5.0 };
    expect(snapToGrid(p, 40, 25, 0, 4, 4)).toEqual(p);
    expect(snapToGrid(p, 40, 25, 10, 0, 4)).toEqual(p);
  });
});

describe("formatFeet", () => {
  it("drops trailing zeros", () => {
    expect(formatFeet(4)).toBe("4 ft");
  });

  it("keeps meaningful decimals", () => {
    expect(formatFeet(6.25)).toBe("6.25 ft");
  });

  it("rounds to two decimals", () => {
    expect(formatFeet(10 / 3)).toBe("3.33 ft");
  });
});

describe("wingSlotPosition", () => {
  it("places dancers in the left wing", () => {
    const p = wingSlotPosition(0, 25);
    expect(p.x).toBeLessThan(0);
    expect(p.x).toBeGreaterThan(-WING_WIDTH_FT);
  });

  it("stacks later slots further back", () => {
    expect(wingSlotPosition(1, 25).y).toBeGreaterThan(wingSlotPosition(0, 25).y);
  });

  it("stays within the stage depth", () => {
    for (let slot = 0; slot < 40; slot++) {
      const p = wingSlotPosition(slot, 25);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(25);
    }
  });
});

describe("lerp, lerpPosition, easeInOut", () => {
  it("lerp hits both ends and the middle", () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
    expect(lerp(10, 20, 0.5)).toBe(15);
  });

  it("lerpPosition interpolates both coordinates", () => {
    expect(lerpPosition({ x: 0, y: 0 }, { x: 4, y: 8 }, 0.25)).toEqual({ x: 1, y: 2 });
  });

  it("easeInOut starts at 0, ends at 1, and passes through the middle", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBe(0.5);
  });

  it("easeInOut starts slower than linear", () => {
    expect(easeInOut(0.1)).toBeLessThan(0.1);
  });
});