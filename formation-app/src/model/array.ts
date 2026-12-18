// Returns a new array with the item at `from` moved so that it ends up at index `to`.
export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

// A drop slot (0 = before the first item, n = after the last) as moveItem's `to` index
export function slotToIndex(from: number, slot: number): number {
  return slot > from ? slot - 1 : slot;
}