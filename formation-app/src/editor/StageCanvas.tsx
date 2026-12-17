import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Group, Text, Line } from "react-konva";
import { computeView, stageToPixels, pixelsToStage, lerpPosition, easeInOut, padArea, allowedArea, gridLines, snapToGrid } from "../model/stage";
import ContextMenu from "../components/ContextMenu";
import type { Show, FormationId, DancerId, Position, Dancer } from "../model/types";
import ColorPicker from "../components/ColorPicker";
import RenameField from "../components/RenameField";
import { toggleInSelection } from "../model/selection";
import { SUBSECTIONS_PER_SECTION } from "../model/defaults";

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
}

type ContextMenuState = {
  dancerId: DancerId;
  x: number;
  y: number;
  mode: "actions" | "color";
}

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

const GRID_MAJOR_COLOR = "#5a5a5a";
const GRID_MINOR_COLOR = "#3a3a3a";
const STAGE_LABEL_FONT_PX = 15;
const STAGE_LABEL_COLOR = "#8a8a8a";

function StageCanvas({ show, formationId, width, height, selectedDancerIds, onSelectDancers, onMoveDancers, onRemoveDancer, onUpdateDancer, transitionMs }: StageCanvasProps) {
  
  const area = allowedArea(show.stageWidth, show.stageDepth);
  const view = computeView(padArea(area, VIEW_PADDING_FT), width, height);
  const corner = stageToPixels({ x: 0, y: 0 }, view);
  const wingCorner = stageToPixels({ x: area.minX, y: area.minY }, view);
  const currForm = show.formations.find(form => form.id === formationId);
  const radiusPx = DANCER_RADIUS_FT * view.scale;

  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [anim, setAnim] = useState<AnimState | null>(null);
  const [renamingId, setRenamingId] = useState<DancerId | null>(null);
  const [box, setBox] = useState<BoxState | null>(null);
  const [groupDrag, setGroupDrag] = useState<GroupDrag | null>(null);
  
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

  const grid = gridLines(
    show.stageWidth,
    show.stageDepth,
    show.widthSections,
    show.depthSections,
    SUBSECTIONS_PER_SECTION
  );
  const stageTop = corner.y;
  const stageBottom = corner.y + show.stageDepth * view.scale;
  const stageLeft = corner.x;
  const stageRight = corner.x + show.stageWidth * view.scale;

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

  const menuDancer = menu ? show.dancers.find((d) => d.id === menu.dancerId) : undefined;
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

  return (
    <div className="stage-canvas" style={{ width, height }}>
      <Stage
        width={width}
        height={height}
        onMouseDown={(e) => {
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
          if (box?.active) suppressClickRef.current = true;
          setBox(null);
        }}
        onMouseLeave={() => setBox(null)}
        onClick={(e) => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          if (e.evt.button !== 0) return;
          if (e.evt.metaKey || e.evt.shiftKey) return;
          onSelectDancers([]);
        }}
      >
        <Layer>
          <Rect
            x={wingCorner.x}
            y={wingCorner.y}
            width={(area.maxX - area.minX) * view.scale}
            height={(area.maxY - area.minY) * view.scale}
            stroke="#555"
            dash={[6, 4]}
          />
          <Rect
            x={corner.x}
            y={corner.y}
            width={show.stageWidth * view.scale}
            height={show.stageDepth * view.scale}
            stroke="#888"
          />
          <Group listening={false}>
            {grid.minorX.map((ft) => {
              const x = corner.x + ft * view.scale;
              return <Line key={`mx${ft}`} points={[x, stageTop, x, stageBottom]} stroke={GRID_MINOR_COLOR} strokeWidth={1} />;
            })}
            {grid.minorY.map((ft) => {
              const y = corner.y + ft * view.scale;
              return <Line key={`my${ft}`} points={[stageLeft, y, stageRight, y]} stroke={GRID_MINOR_COLOR} strokeWidth={1} />;
            })}
            {grid.majorX.map((ft) => {
              const x = corner.x + ft * view.scale;
              return <Line key={`MX${ft}`} points={[x, stageTop, x, stageBottom]} stroke={GRID_MAJOR_COLOR} strokeWidth={1} />;
            })}
            {grid.majorY.map((ft) => {
              const y = corner.y + ft * view.scale;
              return <Line key={`MY${ft}`} points={[stageLeft, y, stageRight, y]} stroke={GRID_MAJOR_COLOR} strokeWidth={1} />;
            })}
          
            <Text
              text="FRONTSTAGE"
              x={stageLeft}
              y={stageTop - STAGE_LABEL_FONT_PX - 4}
              width={stageRight - stageLeft}
              align="center"
              fontSize={STAGE_LABEL_FONT_PX}
              letterSpacing={2}
              fill={STAGE_LABEL_COLOR}
            />
            <Text
              text="BACKSTAGE"
              x={stageLeft}
              y={stageBottom + 4}
              width={stageRight - stageLeft}
              align="center"
              fontSize={STAGE_LABEL_FONT_PX}
              letterSpacing={2}
              fill={STAGE_LABEL_COLOR}
            />
          </Group>
          {currForm && show.dancers.map(dancer => {
            const base = displayed[dancer.id];
            if (base === undefined) return null;
            const dragging = groupDrag?.ids.includes(dancer.id) ? groupDrag : null;
            const pos = dragging
              ? { x: dragging.start[dancer.id].x + dragging.dx, y: dragging.start[dancer.id].y + dragging.dy }
              : base;
            const posPixels = stageToPixels(pos, view);
            return (
              <Group
                key={dancer.id}
                x={posPixels.x}
                y={posPixels.y}
                draggable={menu === null && anim === null}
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
                  if (!selectedDancerIds.includes(dancer.id)) onSelectDancers([dancer.id]);
                  setMenu({ dancerId: dancer.id, x: e.evt.clientX, y: e.evt.clientY, mode: "actions" });
                }}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                }}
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
      {menu && menuDancer && (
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
    </div>
  );
}

export default StageCanvas;