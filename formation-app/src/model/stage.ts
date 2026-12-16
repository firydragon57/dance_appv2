import type { Position } from "./types";

// Precomputed values for converting between stage and canvas pixels
export type View = {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const WING_WIDTH_FT = 8;
const WING_SLOT_SPACING_FT = 2;

export type Area = { minX: number; maxX: number; minY: number; maxY: number };

export function allowedArea(stageWidth: number, stageDepth: number): Area {
  return {
    minX: -WING_WIDTH_FT,
    maxX: stageWidth + WING_WIDTH_FT,
    minY: 0,
    maxY: stageDepth,
  };
}

// Grow an area outward by 'ft' on every side
export function padArea(area: Area, ft: number): Area {
  return {
    minX: area.minX - ft,
    maxX: area.maxX + ft,
    minY: area.minY - ft,
    maxY: area.maxY + ft,
  };
}

export function computeView(
  area: Area,
  canvasWidth: number,
  canvasHeight: number,
  fit: "contain" | "cover" = "contain"
): View {
  const hScale = canvasWidth / (area.maxX - area.minX);
  const vScale = canvasHeight / (area.maxY - area.minY);
  const scale = fit === "cover" ? Math.max(hScale, vScale) : Math.min(hScale, vScale);
  return {
    scale: scale,
    offsetX: (canvasWidth - (scale * (area.maxX - area.minX))) / 2 - area.minX * scale,
    offsetY: (canvasHeight - (scale * (area.maxY - area.minY))) / 2 - area.minY * scale,
  };
}

export function clampToArea(p: Position, area: Area): Position {
  return {
    x: Math.min(Math.max(p.x, area.minX), area.maxX),
    y: Math.min(Math.max(p.y, area.minY), area.maxY)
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
  return t * t * (3 - 2 * t);
}