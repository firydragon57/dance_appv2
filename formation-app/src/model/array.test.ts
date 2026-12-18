import { describe, it, expect } from "vitest";
import { moveItem, slotToIndex } from "./array";

describe("moveItem", () => {
  const abcd = ["A", "B", "C", "D"];

  it("moves an item forward", () => {
    expect(moveItem(abcd, 0, 2)).toEqual(["B", "C", "A", "D"]);
  });

  it("moves an item backward", () => {
    expect(moveItem(abcd, 3, 0)).toEqual(["D", "A", "B", "C"]);
  });

  it("moves an item to the end", () => {
    expect(moveItem(abcd, 0, 3)).toEqual(["B", "C", "D", "A"]);
  });

  it("returns an equal array when from === to", () => {
    expect(moveItem(abcd, 1, 1)).toEqual(abcd);
  });

  it("does not modify the original array", () => {
    moveItem(abcd, 0, 3);
    expect(abcd).toEqual(["A", "B", "C", "D"]);
  });
});

describe("slotToIndex", () => {
  it("keeps slots before the dragged item", () => {
    expect(slotToIndex(2, 0)).toBe(0);
  });

  it("subtracts one for slots after the dragged item", () => {
    expect(slotToIndex(0, 3)).toBe(2);
  });

  it("treats both slots next to the item as no move", () => {
    expect(slotToIndex(1, 1)).toBe(1);
    expect(slotToIndex(1, 2)).toBe(1);
  });

  it("works with moveItem to drop after the last item", () => {
    // Drag A (index 0) to slot 4, after D
    expect(moveItem(["A", "B", "C", "D"], 0, slotToIndex(0, 4))).toEqual(["B", "C", "D", "A"]);
  });
});