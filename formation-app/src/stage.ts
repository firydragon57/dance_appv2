import type { Position } from "./types";

// Precomputed values for converting between stage and canvas pixels
export type View = {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const WING_WIDTH_FT = 8;
const WING_SLOT_SPACING_FT = 2;

export function computeView(
  minX: number, maxX: number,
  minY: number, maxY: number,
  canvasWidth: number, canvasHeight: number
): View {
  const hScale = canvasWidth / (maxX - minX);
  const vScale = canvasHeight / (maxY - minY);
  const scale = Math.min(hScale, vScale);
  return {
    scale: scale,
    offsetX: (canvasWidth - (scale * (maxX - minX))) / 2 - minX * scale,
    offsetY: (canvasHeight - (scale * (maxY - minY))) / 2 - minY * scale,
  };
}

export function clampToArea(
  p: Position,
  minX: number, maxX: number,
  minY: number, maxY: number
): Position {
  return {
    x: Math.min(Math.max(p.x, minX), maxX),
    y: Math.min(Math.max(p.y, minY), maxY)
  };
}

export function stageToPixels(p: Position, view: View): Position {
  return {
    x: p.x * view.scale + view.offsetX,
    y: p.y * view.scale + view.offsetY
  };
}

export function pixelsToStage(p: Position, view: View): Position {
  return {
    x: (p.x - view.offsetX) / view.scale,
    y: (p.y - view.offsetY) / view.scale
  };
}

export function wingSlotPosition(slot: number, stageDepth: number): Position {
  const slotsPerColumn = Math.max(1, Math.floor(stageDepth / WING_SLOT_SPACING_FT));
  const index = slot % slotsPerColumn;
  return {
    x: -(WING_WIDTH_FT / 2),
    y: WING_SLOT_SPACING_FT / 2 + index * WING_SLOT_SPACING_FT
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPosition(a: Position, b: Position, t: number): Position {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t)
  };
}

export function easeInOut(t: number): number {
  return t * t * (3 - 2 * t)
}