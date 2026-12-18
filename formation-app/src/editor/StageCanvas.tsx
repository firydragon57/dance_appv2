import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Group, Text, Line } from "react-konva";
import { computeView, stageToPixels, pixelsToStage, lerpPosition, easeInOut, padArea, allowedArea, snapToGrid, rectToPixels } from "../model/stage";
import ContextMenu from "../components/ContextMenu";
import type { Show, FormationId, DancerId, Position, Dancer, GroupId, CascadeGroup } from "../model/types";
import ColorPicker from "../components/ColorPicker";
import RenameField from "../components/RenameField";
import { toggleInSelection } from "../model/selection";
import { SUBSECTIONS_PER_SECTION } from "../model/defaults";
import StageGrid from "./StageGrid";
import PathsLayer, { type PathSpec } from "./PathsLayer";
import { previousFormation, samePosition } from "../model/paths";
import { centroid, insideArea, mirrorX, rotateAround } from "../model/transform";

type StageCanvasProps = {
  show: Show;
  formationId: FormationId;
  width: number; // canvas size in pixels
  height: number;
  selectedDancerIds: DancerId[];
  onSelectDancers: (ids: DancerId[]) => void;
  onMoveDancers: (moves: Record<DancerId, Position>) => void;
  onRemoveDancer: (dancerId: DancerId) => void;
  onUpdateDancer: (id: DancerId, changes: Partial<Omit<Dancer, "id">>) => void;
  transitionMs: number;
  flipped: boolean;
  isPlaying: boolean;
  groups: CascadeGroup[];
  onSetGroup: (dancerIds: DancerId[], groupId: GroupId | null) => void;
  litGroupIds: GroupId[] | null;
}

type ContextMenuState =
  | { kind: "dancer"; dancerId: DancerId; x: number; y: number; mode: "actions" | "color" }
  | { kind: "group"; x: number; y: number; mode: "actions" | "assign" };

type AnimState = {
  from: Record<DancerId, Position>;
  t: number;
};

type BoxState = {
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  base: DancerId[];   // selection when the box started (used when adding)
  additive: boolean;
};

type RotateState = {
  ids: DancerId[];
  start: Record<DancerId, Position>;   // positions when rotate mode began (feet)
  center: Position;                    // the centroid (feet)
  radius: number;                      // the handle ring's radius (feet)
  angle: number;                       // current rotation (radians)
  handleBase: number;                  // direction (radians) the handle starts in (center)
  dragging: boolean;
  grabAngle: number;                   // pointer angle when the drag began
  grabBase: number;                    // rotation angle when the drag began
};

const ROTATE_SNAP = Math.PI / 12;      // 15 degrees

type GroupDrag = {
  ids: DancerId[];                     // who's moving
  leaderId: DancerId;                  // the dancer actually being dragged
  start: Record<DancerId, Position>;   // positions when the drag began (feet)
  dx: number;                          // current offset (feet)
  dy: number;
  minDx: number; maxDx: number;        // how far the group may move
  minDy: number; maxDy: number;
};

const BOX_THRESHOLD_PX = 4;

const DANCER_RADIUS_FT = 0.75;
const LABEL_GAP_PX = 5;
const LABEL_WIDTH_PX = 80;
const LABEL_FONT_SIZE_PX = 13;
const VIEW_PADDING_FT = 1;

function StageCanvas({ show, formationId, width, height, selectedDancerIds, onSelectDancers, onMoveDancers, onRemoveDancer, onUpdateDancer, transitionMs, flipped, isPlaying, groups, onSetGroup, litGroupIds }: StageCanvasProps) {
  
  const area = allowedArea(show.stageWidth, show.stageDepth);
  const view = computeView(padArea(area, VIEW_PADDING_FT), width, height, "contain", flipped);
  const wingRect = rectToPixels(area, view);
  const currForm = show.formations.find(form => form.id === formationId);
  const radiusPx = DANCER_RADIUS_FT * view.scale;

  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [anim, setAnim] = useState<AnimState | null>(null);
  const [renamingId, setRenamingId] = useState<DancerId | null>(null);
  const [box, setBox] = useState<BoxState | null>(null);
  const [groupDrag, setGroupDrag] = useState<GroupDrag | null>(null);
  const [rotate, setRotate] = useState<RotateState | null>(null);
  
  const suppressClickRef = useRef(false);
  const displayedRef = useRef<Record<DancerId, Position>>({});
  const shiftRef = useRef(false);

  const displayed: Record<DancerId, Position> = {};
  if (currForm) {
    for (const dancer of show.dancers) {
      const target = currForm.positions[dancer.id];
      if (target === undefined) continue;
      const start = anim?.from[dancer.id];
      displayed[dancer.id] = anim && start ? lerpPosition(start, target, easeInOut(anim.t)) : target;
    }
  }

  function drawPosition(id: DancerId): Position | undefined {
    const base = displayed[id];
    if (base === undefined) return undefined;
    if (rotate?.ids.includes(id)) {
        return rotateAround(rotate.start[id], rotate.center, rotate.angle);
      }
    if (groupDrag?.ids.includes(id)) {
      const s = groupDrag.start[id];
      return { x: s.x + groupDrag.dx, y: s.y + groupDrag.dy };
    }
    return base;
  }

  const prevForm = previousFormation(show, formationId);
  const paths: PathSpec[] =
    isPlaying || !prevForm
      ? []
      : selectedDancerIds.flatMap((id) => {
          const from = prevForm.positions[id];
          const to = drawPosition(id);
          const dancer = show.dancers.find((d) => d.id === id);
          if (!from || !to || !dancer || samePosition(from, to)) return [];
          return [{
            id,
            from: stageToPixels(from, view),
            to: stageToPixels(to, view),
            color: dancer.color,
          }];
        });

  useEffect(() => {
    if (!menu) return;

    const close = () => setMenu(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    window.addEventListener("click", close);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  useLayoutEffect(() => {
    if (transitionMs <= 0) {
      setAnim(null);
      return;
    }
    const from = displayedRef.current;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / transitionMs);
      if (t < 1) {
        setAnim({ from, t });
        frameId = requestAnimationFrame(tick);
      }
      else {
        setAnim(null);
      }
    };

    setAnim({ from, t: 0 });
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [formationId, transitionMs]);

  useEffect(() => {
    displayedRef.current = displayed;
  });

  useEffect(() => {
    const update = (e: KeyboardEvent) => {
      shiftRef.current = e.shiftKey;
    };
    window.addEventListener("keydown", update);
    window.addEventListener("keyup", update);
    return () => {
      window.removeEventListener("keydown", update);
      window.removeEventListener("keyup", update);
    };
  }, []);

  useEffect(() => {
    if (!rotate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRotate(null);
    };
    const onUp = () => {
      setRotate((r) => (r?.dragging ? { ...r, dragging: false } : r));
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mouseup", onUp);
    };
  }, [rotate !== null]);

  const menuDancer = menu?.kind === "dancer"
    ? show.dancers.find((d) => d.id === menu.dancerId)
    : undefined;
  const renamingDancer = renamingId !== null ? show.dancers.find((d) => d.id === renamingId) : undefined;
  const renamingFt = renamingId !== null ? displayed[renamingId] : undefined;
  const renamingPos = renamingFt ? stageToPixels(renamingFt, view) : undefined;

  function dancersInBox(b: BoxState): DancerId[] {
    const left = Math.min(b.startX, b.x);
    const right = Math.max(b.startX, b.x);
    const top = Math.min(b.startY, b.y);
    const bottom = Math.max(b.startY, b.y);
  
    return show.dancers
      .filter((d) => {
        const ft = displayed[d.id];
        if (!ft) return false;
        const p = stageToPixels(ft, view);
        return p.x >= left && p.x <= right && p.y >= top && p.y <= bottom;
      })
      .map((d) => d.id);
  }

  function beginDrag(leaderId: DancerId) {
    const ids = selectedDancerIds.includes(leaderId) ? selectedDancerIds : [leaderId];
    if (!selectedDancerIds.includes(leaderId)) onSelectDancers([leaderId]);
  
    const start: Record<DancerId, Position> = {};
    for (const id of ids) {
      const p = displayed[id];
      if (p) start[id] = p;
    }
    const xs = Object.values(start).map((p) => p.x);
    const ys = Object.values(start).map((p) => p.y);
  
    setGroupDrag({
      ids: Object.keys(start).map(Number),
      leaderId,
      start,
      dx: 0,
      dy: 0,
      minDx: area.minX - Math.min(...xs),
      maxDx: area.maxX - Math.max(...xs),
      minDy: area.minY - Math.min(...ys),
      maxDy: area.maxY - Math.max(...ys),
    });
  }

  function mirrorSelection(axis: "selection" | "center") {
    const ids = selectedDancerIds.filter((id) => displayed[id] !== undefined);
    if (ids.length < 2) return;
  
    const axisX = axis === "center"
      ? show.stageWidth / 2
      : centroid(ids.map((id) => displayed[id])).x;
  
    const moves: Record<DancerId, Position> = {};
    for (const id of ids) moves[id] = mirrorX(displayed[id], axisX);
  
    // Block the mirror if anyone would leave the allowed area
    if (!Object.values(moves).every((p) => insideArea(p, area))) return;
    onMoveDancers(moves);
  }

  function enterRotate() {
    const ids = selectedDancerIds.filter((id) => displayed[id] !== undefined);
    if (ids.length < 2) return;
  
    const start: Record<DancerId, Position> = {};
    for (const id of ids) start[id] = displayed[id];
    const center = centroid(Object.values(start));
    const farthest = Math.max(
      ...Object.values(start).map((p) => Math.hypot(p.x - center.x, p.y - center.y))
    );
  
    const stageCenter = { x: show.stageWidth / 2, y: show.stageDepth / 2 };
    const towardCenter =
      Math.hypot(stageCenter.x - center.x, stageCenter.y - center.y) < 0.01
        ? -Math.PI / 2                       // already at center stage: point toward frontstage
        : Math.atan2(stageCenter.y - center.y, stageCenter.x - center.x);
    
    setRotate({
      ids, start, center,
      radius: farthest + 1.5,
      handleBase: towardCenter,
      angle: 0, dragging: false, grabAngle: 0, grabBase: 0,
    });
  }
  
  function pointerAngle(stagePos: { x: number; y: number }, center: Position): number {
    const p = pixelsToStage(stagePos, view);
    return Math.atan2(p.y - center.y, p.x - center.x);
  }
  
  function rotationFits(r: RotateState, angle: number): boolean {
    return r.ids.every((id) => insideArea(rotateAround(r.start[id], r.center, angle), area));
  }
  
  function finishRotate() {
    if (!rotate) return;
    if (rotate.angle !== 0) {
      const moves: Record<DancerId, Position> = {};
      for (const id of rotate.ids) {
        moves[id] = rotateAround(rotate.start[id], rotate.center, rotate.angle);
      }
      onMoveDancers(moves);
    }
    setRotate(null);
  }

  function isDimmed(id: DancerId): boolean {
    if (litGroupIds === null || !currForm) return false;
    const group = currForm.groupOf[id];
    return group === undefined || !litGroupIds.includes(group);
  }

  return (
    <div className="stage-canvas" style={{ width, height }}>
      <Stage
        width={width}
        height={height}
        onMouseDown={(e) => {
          if (rotate) return;
          if (e.evt.button !== 0) return;
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          setBox({
            startX: pos.x, startY: pos.y, x: pos.x, y: pos.y,
            active: false,
            base: selectedDancerIds,
            additive: e.evt.metaKey || e.evt.shiftKey,
          });
        }}
        onMouseMove={(e) => {
          if (rotate?.dragging) {
            const pos = e.target.getStage()?.getPointerPosition();
            if (!pos) return;
            let angle = rotate.grabBase + (pointerAngle(pos, rotate.center) - rotate.grabAngle);
            if (shiftRef.current) angle = Math.round(angle / ROTATE_SNAP) * ROTATE_SNAP;
            if (rotationFits(rotate, angle)) setRotate({ ...rotate, angle });
            return;
          }
          if (!box) return;
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          const far =
            Math.abs(pos.x - box.startX) > BOX_THRESHOLD_PX ||
            Math.abs(pos.y - box.startY) > BOX_THRESHOLD_PX;
          if (!box.active && !far) return;
      
          const next = { ...box, x: pos.x, y: pos.y, active: true };
          setBox(next);
          const inside = dancersInBox(next);
          onSelectDancers(next.additive ? [...new Set([...next.base, ...inside])] : inside);
        }}
        onMouseUp={() => {
          if (rotate?.dragging) {
            finishRotate();
            return;
          }
          if (box?.active) suppressClickRef.current = true;
          setBox(null);
        }}
        onMouseLeave={() => setBox(null)}
        onClick={(e) => {
          if (rotate) {
            if (!rotate.dragging) setRotate(null);
            return;
          }
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          if (e.evt.button !== 0) return;
          if (e.evt.metaKey || e.evt.shiftKey) return;
          onSelectDancers([]);
        }}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          if (selectedDancerIds.length >= 2) {
            setMenu({ kind: "group", x: e.evt.clientX, y: e.evt.clientY, mode: "actions" });
          }
        }}
      >
        <Layer listening={false}>
          <Rect
            {...wingRect}
            stroke="#555"
            dash={[6, 4]}
          />
          <StageGrid show={show} view={view} />
        </Layer>

        <PathsLayer paths={paths} radiusPx={radiusPx} />
        
        <Layer>
          {currForm && show.dancers.map(dancer => {
            const pos = drawPosition(dancer.id);
            if (pos === undefined) return null;
            const posPixels = stageToPixels(pos, view);
            return (
              <Group
                key={dancer.id}
                x={posPixels.x}
                y={posPixels.y}
                draggable={menu === null && anim === null && rotate === null}
                onClick={(e) => {
                  if (e.evt.button !== 0) return;
                  e.cancelBubble = true;
                  const additive = e.evt.metaKey || e.evt.shiftKey;
                  onSelectDancers(additive ? toggleInSelection(selectedDancerIds, dancer.id) : [dancer.id]);
                }}
                onDragStart={() => beginDrag(dancer.id)}
                onDragEnd={() => {
                  if (!groupDrag) return;
                  const moves: Record<DancerId, Position> = {};
                  for (const id of groupDrag.ids) {
                    const s = groupDrag.start[id];
                    moves[id] = { x: s.x + groupDrag.dx, y: s.y + groupDrag.dy };
                  }
                  onMoveDancers(moves);
                  setGroupDrag(null);
                }}
                dragBoundFunc={(posPx) => {
                  if (!groupDrag || groupDrag.leaderId !== dancer.id) return posPx;
                  const s = groupDrag.start[dancer.id];
                
                  let ft = pixelsToStage(posPx, view);
                  if (shiftRef.current) {
                    ft = snapToGrid(
                      ft,
                      show.stageWidth,
                      show.stageDepth,
                      show.widthSections,
                      show.depthSections,
                      SUBSECTIONS_PER_SECTION
                    );
                  }
                
                  const dx = Math.min(Math.max(ft.x - s.x, groupDrag.minDx), groupDrag.maxDx);
                  const dy = Math.min(Math.max(ft.y - s.y, groupDrag.minDy), groupDrag.maxDy);
                  return stageToPixels({ x: s.x + dx, y: s.y + dy }, view);
                }}
                onDragMove={(e) => {
                  if (!groupDrag) return;
                  const ft = pixelsToStage({ x: e.target.x(), y: e.target.y() }, view);
                  const s = groupDrag.start[groupDrag.leaderId];
                  setGroupDrag({ ...groupDrag, dx: ft.x - s.x, dy: ft.y - s.y });
                }}
                onContextMenu={(e) => {
                  e.evt.preventDefault();
                  e.cancelBubble = true;
                  if (selectedDancerIds.length >= 2 && selectedDancerIds.includes(dancer.id)) {
                    setMenu({ kind: "group", x: e.evt.clientX, y: e.evt.clientY, mode: "actions" });
                    return;
                  }
                  if (!selectedDancerIds.includes(dancer.id)) onSelectDancers([dancer.id]);
                  setMenu({ kind: "dancer", dancerId: dancer.id, x: e.evt.clientX, y: e.evt.clientY, mode: "actions" });
                }}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                }}
                opacity={isDimmed(dancer.id) ? 0.2 : 1}
              >
                <Circle
                  x={0}
                  y={0}
                  radius={radiusPx}
                  fill={dancer.color}
                  stroke={selectedDancerIds.includes(dancer.id) ? "#ffffff" : undefined}
                  strokeWidth={3}
                />
                <Text
                  text={dancer.name}
                  x={-LABEL_WIDTH_PX / 2}
                  y={radiusPx + LABEL_GAP_PX}
                  width={LABEL_WIDTH_PX}
                  align="center"
                  fontSize={LABEL_FONT_SIZE_PX}
                  fill="#f6f6f6"
                  visible={renamingId !== dancer.id}
                />
              </Group>
            );
          })}
        </Layer>
        {rotate && (() => {
          const c = stageToPixels(rotate.center, view);
          const h = stageToPixels(
            {
              x: rotate.center.x + rotate.radius * Math.cos(rotate.handleBase + rotate.angle),
              y: rotate.center.y + rotate.radius * Math.sin(rotate.handleBase + rotate.angle),
            },
            view
          );
          const ringPx = rotate.radius * view.scale;
          return (
            <Layer>
              <Circle x={c.x} y={c.y} radius={ringPx} stroke="#888" strokeWidth={1} dash={[4, 4]} listening={false} />
              <Line points={[c.x, c.y, h.x, h.y]} stroke="#c8102e" strokeWidth={1} listening={false} />
              <Circle x={c.x} y={c.y} radius={4} fill="#c8102e" listening={false} />
              <Circle
                x={h.x}
                y={h.y}
                radius={9}
                fill="#c8102e"
                stroke="#ffffff"
                strokeWidth={2}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                  const pos = e.target.getStage()?.getPointerPosition();
                  if (!pos) return;
                  setRotate({
                    ...rotate,
                    dragging: true,
                    grabAngle: pointerAngle(pos, rotate.center),
                    grabBase: rotate.angle,
                  });
                }}
              />
            </Layer>
          );
        })()}
        {box?.active && (
          <Layer listening={false}>
            <Rect
              x={Math.min(box.startX, box.x)}
              y={Math.min(box.startY, box.y)}
              width={Math.abs(box.x - box.startX)}
              height={Math.abs(box.y - box.startY)}
              fill="rgba(200, 16, 46, 0.12)"
              stroke="#c8102e"
              strokeWidth={1}
              dash={[4, 3]}
            />
          </Layer>
        )}
      </Stage>
      {renamingDancer && renamingPos && (
        <RenameField
          className="stage-rename"
          initial={renamingDancer.name}
          style={{
            left: renamingPos.x - LABEL_WIDTH_PX / 2,
            top: renamingPos.y + radiusPx + LABEL_GAP_PX,
            width: LABEL_WIDTH_PX,
            fontSize: LABEL_FONT_SIZE_PX,
          }}
          onCommit={(name) => {
            onUpdateDancer(renamingDancer.id, { name });
            setRenamingId(null);
          }}
          onCancel={() => setRenamingId(null)}
        />
      )}
      {menu?.kind === "dancer" && menuDancer && (
        <ContextMenu x={menu.x} y={menu.y}>
          {menu.mode === "actions" ? (
            <>
              <button
                onClick={() => {
                  setRenamingId(menu.dancerId);
                  setMenu(null);
                }}
              >
                Rename
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenu({ ...menu, mode: "color" });
                }}
              >
                Change color
              </button>
              <button
                className="danger"
                onClick={() => {
                  onRemoveDancer(menu.dancerId);
                  setMenu(null);
                }}
              >
                Delete
              </button>
            </>
          ) : (
            <ColorPicker
              current={menuDancer.color}
              onPick={(color) => {
                onUpdateDancer(menu.dancerId, { color });
                setMenu(null);
              }}
            />
          )}
        </ContextMenu>
      )}
      {menu?.kind === "group" && (
        <ContextMenu key={menu.mode} x={menu.x} y={menu.y}>
          {menu.mode === "actions" ? (
            <>
              <button onClick={() => { enterRotate(); setMenu(null); }}>Rotate</button>
              <button onClick={() => { mirrorSelection("selection"); setMenu(null); }}>Mirror in place</button>
              <button onClick={() => { mirrorSelection("center"); setMenu(null); }}>Mirror across center stage</button>
              <button
                disabled={groups.length === 0}
                title={groups.length === 0 ? "Add groups in the Cascade tab first" : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenu({ ...menu, mode: "assign" });
                }}
              >
                Assign to group…
              </button>
            </>
          ) : (
            <>
              {groups.map((g, i) => (
                <button key={g.id} onClick={() => { onSetGroup(selectedDancerIds, g.id); setMenu(null); }}>
                  {i + 1}. {g.name}
                </button>
              ))}
              <button onClick={() => { onSetGroup(selectedDancerIds, null); setMenu(null); }}>
                None
              </button>
            </>
          )}
        </ContextMenu>
      )}
    </div>
  );
}

export default StageCanvas;