import { describe, it, expect } from "vitest";
import { centroid, rotateAround, mirrorX, insideArea } from "./transform";

const area = { minX: 0, maxX: 10, minY: 0, maxY: 10 };

describe("centroid", () => {
  it("averages the points", () => {
    expect(centroid([{ x: 0, y: 0 }, { x: 4, y: 2 }])).toEqual({ x: 2, y: 1 });
  });

  it("returns the point itself for a single point", () => {
    expect(centroid([{ x: 3, y: 7 }])).toEqual({ x: 3, y: 7 });
  });
});

describe("rotateAround", () => {
  const origin = { x: 0, y: 0 };

  it("rotates a quarter turn", () => {
    const p = rotateAround({ x: 3, y: 0 }, origin, Math.PI / 2);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(3);
  });

  it("rotates a half turn", () => {
    const p = rotateAround({ x: 3, y: 1 }, origin, Math.PI);
    expect(p.x).toBeCloseTo(-3);
    expect(p.y).toBeCloseTo(-1);
  });

  it("returns to the start after a full turn", () => {
    const p = rotateAround({ x: 5, y: 2 }, { x: 1, y: 1 }, 2 * Math.PI);
    expect(p.x).toBeCloseTo(5);
    expect(p.y).toBeCloseTo(2);
  });

  it("keeps the distance from the center", () => {
    const center = { x: 2, y: 3 };
    const p = { x: 6, y: 6 };
    const r = rotateAround(p, center, 1.234);
    expect(Math.hypot(r.x - center.x, r.y - center.y)).toBeCloseTo(
      Math.hypot(p.x - center.x, p.y - center.y)
    );
  });

  it("leaves the center itself unmoved", () => {
    const c = { x: 4, y: 4 };
    const p = rotateAround(c, c, 1);
    expect(p.x).toBeCloseTo(4);
    expect(p.y).toBeCloseTo(4);
  });
});

describe("mirrorX", () => {
  it("reflects across a vertical line", () => {
    expect(mirrorX({ x: 5, y: 7 }, 20)).toEqual({ x: 35, y: 7 });
  });

  it("mirroring twice returns the original point", () => {
    const p = { x: 3.5, y: 2 };
    expect(mirrorX(mirrorX(p, 12), 12)).toEqual(p);
  });

  it("leaves points on the axis unchanged", () => {
    expect(mirrorX({ x: 20, y: 1 }, 20)).toEqual({ x: 20, y: 1 });
  });
});

describe("insideArea", () => {
  it("accepts a point inside", () => {
    expect(insideArea({ x: 5, y: 5 }, area)).toBe(true);
  });

  it("accepts points exactly on the edge", () => {
    expect(insideArea({ x: 0, y: 10 }, area)).toBe(true);
  });

  it("rejects points outside", () => {
    expect(insideArea({ x: -0.1, y: 5 }, area)).toBe(false);
    expect(insideArea({ x: 5, y: 10.1 }, area)).toBe(false);
  });
});