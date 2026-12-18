import { describe, it, expect } from "vitest";
import { previousFormation, samePosition } from "./paths";
import type { Formation, Show } from "./types";

function formation(id: number): Formation {
  return {
    id,
    name: `Formation ${id}`,
    positions: {},
    transitionSecs: 2,
    holdSecs: 2,
    groups: [],
    groupOf: {},
  };
}

const show: Show = {
  version: 1,
  name: "Test",
  stageWidth: 40,
  stageDepth: 25,
  widthSections: 10,
  depthSections: 4,
  dancers: [],
  formations: [formation(7), formation(3), formation(9)],
  nextDancerId: 1,
  nextFormationId: 10,
  nextGroupId: 1,
};

describe("previousFormation", () => {
  it("has none for the first formation", () => {
    expect(previousFormation(show, 7)).toBeUndefined();
  });

  it("finds the formation before, by position not by id", () => {
    expect(previousFormation(show, 3)?.id).toBe(7);
    expect(previousFormation(show, 9)?.id).toBe(3);
  });

  it("has none for an id that isn't in the show", () => {
    expect(previousFormation(show, 42)).toBeUndefined();
  });
});

describe("samePosition", () => {
  it("treats identical points as the same", () => {
    expect(samePosition({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true);
  });

  it("ignores floating-point noise", () => {
    expect(samePosition({ x: 0.1 + 0.2, y: 0 }, { x: 0.3, y: 0 })).toBe(true);
  });

  it("detects real movement", () => {
    expect(samePosition({ x: 1, y: 2 }, { x: 1.01, y: 2 })).toBe(false);
  });
});