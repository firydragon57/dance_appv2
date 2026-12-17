import type { Position } from "./types";

// Precomputed values for converting between stage and canvas pixels
export type View = {
  scale: number;
  offsetX: number;
  offsetY: number;
  flipped: boolean;
  sumX: number;
  sumY: number;
};

export type GridLines = {
  majorX: number[]; // x positions (feet) of vertical section lines
  majorY: number[]; // y positions (feet) of horizontal section lines
  minorX: number[]; // subsection lines
  minorY: number[];
};

function axisLines(length: number, sections: number, subdivisions: number) {
  const major: number[] = [];
  const minor: number[] = [];
  if (sections <= 0) return { major, minor };

  const steps = sections * subdivisions;
  const step = length / steps;
  // interior lines only: 0 and `length` are the stage's own edges
  for (let i = 1; i < steps; i++) {
    if (i % subdivisions === 0) major.push(i * step);
    else minor.push(i * step);
  }
  return { major, minor };
}

export function gridLines(
  stageWidth: number,
  stageDepth: number,
  widthSections: number,
  depthSections: number,
  subdivisions: number
): GridLines {
  const x = axisLines(stageWidth, widthSections, subdivisions);
  const y = axisLines(stageDepth, depthSections, subdivisions);
  return { majorX: x.major, minorX: x.minor, majorY: y.major, minorY: y.minor };
}

export function snapToGrid(
  p: Position,
  stageWidth: number,
  stageDepth: number,
  widthSections: number,
  depthSections: number,
  subdivisions: number
): Position {
  if (widthSections <= 0 || depthSections <= 0) return p;

  const stepX = stageWidth / (widthSections * subdivisions);
  const stepY = stageDepth / (depthSections * subdivisions);
  return {
    x: Math.round(p.x / stepX) * stepX,
    y: Math.round(p.y / stepY) * stepY,
  };
}

export const WING_WIDTH_FT = 8;
const WING_SLOT_SPACING_FT = 2;

export type Area = { minX: number; maxX: number; minY: number; maxY: number };

export type PixelRect = { x: number; y: number; width: number; height: number };

// An area in feet as an on-screen rectangle, correct whether or not the view is flipped
export function rectToPixels(area: Area, view: View): PixelRect {
  const a = stageToPixels({ x: area.minX, y: area.minY }, view);
  const b = stageToPixels({ x: area.maxX, y: area.maxY }, view);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

export function allowedArea(stageWidth: number, stageDepth: number): Area {
  return {
    minX: -WING_WIDTH_FT,
    maxX: stageWidth + WING_WIDTH_FT,
    minY: 0,
    maxY: stageDepth,
  };
}

export function formatFeet(ft: number): string {
  return `${Number(ft.toFixed(2))} ft`;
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
  fit: "contain" | "cover" = "contain",
  flipped = false
): View {
  const hScale = canvasWidth / (area.maxX - area.minX);
  const vScale = canvasHeight / (area.maxY - area.minY);
  const scale = fit === "cover" ? Math.max(hScale, vScale) : Math.min(hScale, vScale);
  return {
    scale: scale,
    offsetX: (canvasWidth - (scale * (area.maxX - area.minX))) / 2 - area.minX * scale,
    offsetY: (canvasHeight - (scale * (area.maxY - area.minY))) / 2 - area.minY * scale,
    flipped,
    sumX: area.minX + area.maxX,
    sumY: area.minY + area.maxY,
  };
}

export function clampToArea(p: Position, area: Area): Position {
  return {
    x: Math.min(Math.max(p.x, area.minX), area.maxX),
    y: Math.min(Math.max(p.y, area.minY), area.maxY)
  };
}

function rotate(p: Position, view: View): Position {
  return view.flipped ? { x: view.sumX - p.x, y: view.sumY - p.y } : p;
}

export function stageToPixels(p: Position, view: View): Position {
  const q = rotate(p, view);
  return {
    x: q.x * view.scale + view.offsetX,
    y: q.y * view.scale + view.offsetY,
  };
}

export function pixelsToStage(p: Position, view: View): Position {
  const q = {
    x: (p.x - view.offsetX) / view.scale,
    y: (p.y - view.offsetY) / view.scale,
  };
  return rotate(q, view);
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