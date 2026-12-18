export type DancerId = number;
export type FormationId = number;
export type GroupId = number;

// Position
export type Position = {
  x: number; // x = 0 -> Stage Left
  y: number; // y = 0 -> Front Stage
};

// Dancer
export type Dancer = {
  id: DancerId;
  name: string;
  color: string;
};

// Formation
export type Formation = {
  id: FormationId;
  name: string;
  positions: Record<DancerId, Position>;
  transitionSecs: number;
  holdSecs: number;
  groups: CascadeGroup[];               // in cascade order; empty = no cascade
  groupOf: Record<DancerId, GroupId>;   // a dancer's group in this formation 
};

// Show
export type Show = {
  version: number;
  name: string;
  stageWidth: number;
  stageDepth: number;
  widthSections: number;
  depthSections: number;
  dancers: Dancer[];
  formations: Formation[];
  nextDancerId: DancerId;
  nextFormationId: FormationId;
  nextGroupId: GroupId;
}

// Open Shows
export type OpenDoc = {
  show: Show;
  path: string | null;
};

// Show Entry
export type ShowEntry = {
  path: string;
  modifiedMs: number;
  show: Show;
};

// Cascade Group
export type CascadeGroup = {
  id: GroupId;
  name: string;
};