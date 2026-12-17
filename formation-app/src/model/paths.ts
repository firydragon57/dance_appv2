import type { Formation, FormationId, Position, Show } from "./types";

export function previousFormation(show: Show, formationId: FormationId): Formation | undefined {
  const i = show.formations.findIndex((f) => f.id === formationId);
  return i > 0 ? show.formations[i - 1] : undefined;
}

export function samePosition(a: Position, b: Position): boolean {
  return Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
}