import { describe, it, expect } from "vitest";
import { toggleInSelection, rangeSelection } from "./selection";

describe("toggleInSelection", () => {
  it("adds an id that isn't selected", () => {
    expect(toggleInSelection([1, 2], 3)).toEqual([1, 2, 3]);
  });

  it("removes an id that is selected", () => {
    expect(toggleInSelection([1, 2, 3], 2)).toEqual([1, 3]);
  });

  it("toggling twice returns the original selection", () => {
    expect(toggleInSelection(toggleInSelection([1, 2], 5), 5)).toEqual([1, 2]);
  });

  it("does not modify the input", () => {
    const sel = [1, 2];
    toggleInSelection(sel, 3);
    expect(sel).toEqual([1, 2]);
  });
});

describe("rangeSelection", () => {
  const order = [10, 20, 30, 40, 50];

  it("selects a forward range, inclusive", () => {
    expect(rangeSelection(order, 20, 40)).toEqual([20, 30, 40]);
  });

  it("selects a backward range in list order", () => {
    expect(rangeSelection(order, 40, 20)).toEqual([20, 30, 40]);
  });

  it("selects just one item when anchor and target match", () => {
    expect(rangeSelection(order, 30, 30)).toEqual([30]);
  });

  it("falls back to the clicked item when the anchor isn't in the list", () => {
    expect(rangeSelection(order, 99, 30)).toEqual([30]);
  });
});