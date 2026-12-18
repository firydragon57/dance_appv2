import type { Position } from "./types";
import type { Area } from "./stage";

export function centroid(points: Position[]): Position {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

export function rotateAround(p: Position, center: Position, angle: number): Position {
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function mirrorX(p: Position, axisX: number): Position {
  return { x: 2 * axisX - p.x, y: p.y };
}

export function insideArea(p: Position, area: Area): boolean {
  return p.x >= area.minX && p.x <= area.maxX && p.y >= area.minY && p.y <= area.maxY;
}