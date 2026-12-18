import { describe, it, expect } from "vitest";
import { createShow, untitledName } from "./newShow";

const opts = {
  name: "Spring Show",
  stageWidth: 40,
  stageDepth: 25,
  dancerCount: 6,
  widthSections: 10,
  depthSections: 4,
};

describe("createShow", () => {
  const show = createShow(opts);

  it("copies the settings", () => {
    expect(show.name).toBe("Spring Show");
    expect(show.stageWidth).toBe(40);
    expect(show.stageDepth).toBe(25);
    expect(show.widthSections).toBe(10);
    expect(show.depthSections).toBe(4);
  });

  it("creates the dancers with unique ids", () => {
    expect(show.dancers).toHaveLength(6);
    const ids = new Set(show.dancers.map((d) => d.id));
    expect(ids.size).toBe(6);
  });

  it("starts the id counters after the ids it used", () => {
    const maxId = Math.max(...show.dancers.map((d) => d.id));
    expect(show.nextDancerId).toBeGreaterThan(maxId);
    expect(show.nextFormationId).toBeGreaterThan(show.formations[0].id);
    expect(show.nextGroupId).toBe(1);
  });

  it("makes one formation with every dancer placed on stage", () => {
    expect(show.formations).toHaveLength(1);
    const f = show.formations[0];
    for (const d of show.dancers) {
      const p = f.positions[d.id];
      expect(p).toBeDefined();
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(40);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(25);
    }
  });

  it("lines the dancers up in one row", () => {
    const f = show.formations[0];
    const ys = new Set(show.dancers.map((d) => f.positions[d.id].y));
    const xs = new Set(show.dancers.map((d) => f.positions[d.id].x));
    expect(ys.size).toBe(1);
    expect(xs.size).toBe(6);
  });

  it("starts without a cascade", () => {
    expect(show.formations[0].groups).toEqual([]);
    expect(show.formations[0].groupOf).toEqual({});
  });
});

describe("untitledName", () => {
  it("starts at 1", () => {
    expect(untitledName([])).toBe("Untitled show 1");
  });

  it("skips names that are taken", () => {
    expect(untitledName(["Untitled show 1", "Untitled show 2"])).toBe("Untitled show 3");
  });

  it("reuses the first gap", () => {
    expect(untitledName(["Untitled show 2"])).toBe("Untitled show 1");
  });

  it("ignores other show names", () => {
    expect(untitledName(["Spring Show"])).toBe("Untitled show 1");
  });
});