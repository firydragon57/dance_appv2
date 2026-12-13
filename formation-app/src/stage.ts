import type { Position } from "./types";

// Precomputed values for converting between stage and canvas pixels
export type View = {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeView(
  stageWidth: number,
  stageDepth: number,
  canvasWidth: number,
  canvasHeight: number
): View {
  const hScale = canvasWidth / stageWidth;
  const vScale = canvasHeight / stageDepth;
  const scale = Math.min(hScale, vScale);
  return {
    scale: scale,
    offsetX: (canvasWidth - (scale * stageWidth)) / 2,
    offsetY: (canvasHeight - (scale * stageDepth)) / 2,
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