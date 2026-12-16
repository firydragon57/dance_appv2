import type { DancerId } from "./types";

// Click with Cmd/Shift held: add the dancer if absent, remove it if present.
export function toggleInSelection(selection: DancerId[], id: DancerId): DancerId[] {
  return selection.includes(id)
    ? selection.filter((x) => x !== id)
    : [...selection, id];
}

// Shift-click in an ordered list: select everything between the anchor and the clicked item.
export function rangeSelection(
  order: DancerId[],
  anchor: DancerId,
  id: DancerId
): DancerId[] {
  const a = order.indexOf(anchor);
  const b = order.indexOf(id);
  if (a === -1 || b === -1) return [id];
  const [start, end] = a < b ? [a, b] : [b, a];
  return order.slice(start, end + 1);
}
