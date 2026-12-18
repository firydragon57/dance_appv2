import type { Dancer, DancerId, Formation, Position, Show } from "./types";
import {
  DEFAULT_DANCER_NAME, DEFAULT_DANCER_COLOR, DEFAULT_TRANSITION_SECS, DEFAULT_HOLD_SECS
} from "./defaults";

export type NewShowOptions = {
  name: string;
  stageWidth: number;
  stageDepth: number;
  dancerCount: number;
  widthSections: number;
  depthSections: number;
};

export function createShow(opts: NewShowOptions): Show {
  const { name, stageWidth, stageDepth, dancerCount, widthSections, depthSections } = opts;
  const dancers: Dancer[] = Array.from({ length: dancerCount }, (_, i) => ({
    id: i + 1,
    name: DEFAULT_DANCER_NAME,
    color: DEFAULT_DANCER_COLOR,
  }));

  const spacing = stageWidth / (dancerCount + 1);
  const positions: Record<DancerId, Position> = Object.fromEntries(
    dancers.map((d, i) => [d.id, { x: (i + 1) * spacing, y: stageDepth / 2 }])
  );

  const firstFormation: Formation = {
    id: 1,
    name: "Formation 1",
    positions,
    transitionSecs: DEFAULT_TRANSITION_SECS,
    holdSecs: DEFAULT_HOLD_SECS,
    groups: [],
    groupOf: {},
  };

  return {
    version: 1,
    name,
    stageWidth,
    stageDepth,
    widthSections,
    depthSections,
    dancers,
    formations: [firstFormation],
    nextDancerId: dancerCount + 1,
    nextFormationId: 2,
    nextGroupId: 1,
  };
}

export function untitledName(existingNames: string[]): string {
  const taken = new Set(existingNames);
  for (let n = 1; ; n++) {
    const candidate = `Untitled show ${n}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }
}