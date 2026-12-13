import type { Position } from "./types";

// Precomputed values for converting between stage and canvas pixels
export type View = {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const WING_WIDTH_FT = 8;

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