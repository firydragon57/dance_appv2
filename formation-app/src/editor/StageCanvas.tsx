import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Group, Text } from "react-konva";
import { computeView, stageToPixels, pixelsToStage, clampToArea, lerpPosition, easeInOut, padArea, allowedArea } from "../model/stage";
import ContextMenu from "../components/ContextMenu";
import type { Show, FormationId, DancerId, Position, Dancer } from "../model/types";
import ColorPicker from "../components/ColorPicker";
import RenameField from "../components/RenameField";

type StageCanvasProps = {
  show: Show;
  formationId: FormationId;
  width: number; // canvas size in pixels
  height: number;
  selectedDancerIds: DancerId[];
  onSelectDancers: (ids: DancerId[]) => void;
  onMoveDancer: (dancerId: DancerId, pos: Position) => void;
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

const DANCER_RADIUS_FT = 0.75;
const LABEL_GAP_PX = 5;
const LABEL_WIDTH_PX = 80;
const LABEL_FONT_SIZE_PX = 13;
const VIEW_PADDING_FT = 1;

function StageCanvas({ show, formationId, width, height, selectedDancerIds, onSelectDancers, onMoveDancer, onRemoveDancer, onUpdateDancer, transitionMs }: StageCanvasProps) {
  
  const area = allowedArea(show.stageWidth, show.stageDepth);
  const view = computeView(padArea(area, VIEW_PADDING_FT), width, height);
  const corner = stageToPixels({ x: 0, y: 0 }, view);
  const wingCorner = stageToPixels({ x: area.minX, y: area.minY }, view);
  const currForm = show.formations.find(form => form.id === formationId);
  const radiusPx = DANCER_RADIUS_FT * view.scale;

  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [anim, setAnim] = useState<AnimState | null>(null);
  const [renamingId, setRenamingId] = useState<DancerId | null>(null);
  const displayedRef = useRef<Record<DancerId, Position>>({});

  const displayed: Record<DancerId, Position> = {};
  if (currForm) {
    for (const dancer of show.dancers) {
      const target = currForm.positions[dancer.id];
      if (target === undefined) continue;
      const start = anim?.from[dancer.id];
      displayed[dancer.id] = anim && start ? lerpPosition(start, target, easeInOut(anim.t)) : target;
    }
  }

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

  const menuDancer = menu ? show.dancers.find((d) => d.id === menu.dancerId) : undefined;
  const renamingDancer = renamingId !== null ? show.dancers.find((d) => d.id === renamingId) : undefined;
  const renamingFt = renamingId !== null ? displayed[renamingId] : undefined;
  const renamingPos = renamingFt ? stageToPixels(renamingFt, view) : undefined;

  return (
    <div className="stage-canvas" style={{ width, height }}>
      <Stage
        width={width}
        height={height}
        onClick={(e) => {
          if (e.evt.button !== 0) return; // left button only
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
          {currForm && show.dancers.map(dancer => {
            const pos = displayed[dancer.id];
            if (pos === undefined) return null;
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
                  onSelectDancers([dancer.id]);
                }}
                onDragStart={() => onSelectDancers([dancer.id])}
                onDragEnd={(e) => {
                  const newPosPx = { x: e.target.x(), y: e.target.y() };
                  const newPosFt = pixelsToStage(newPosPx, view);
                  onMoveDancer(dancer.id, newPosFt);
                }}
                dragBoundFunc={(posPx) => {
                  const posFt = pixelsToStage(posPx, view);
                  const newPosFt = clampToArea(posFt, area);
                  return stageToPixels(newPosFt, view);
                }}
                onContextMenu={(e) => {
                  e.evt.preventDefault();
                  onSelectDancers([dancer.id]);
                  setMenu({ dancerId: dancer.id, x: e.evt.clientX, y: e.evt.clientY, mode: "actions" });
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