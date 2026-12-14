import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Group, Text } from "react-konva";
import { computeView, stageToPixels, pixelsToStage, WING_WIDTH_FT, clampToArea, lerpPosition, easeInOut } from "./stage";
import type { Show, FormationId, DancerId, Position } from "./types";

type StageCanvasProps = {
  show: Show;
  formationId: FormationId;
  width: number; // canvas size in pixels
  height: number;
  onMoveDancer: (dancerId: DancerId, pos: Position) => void;
  onRemoveDancer: (dancerId: DancerId) => void;
  transitionMs: number;
}

type ContextMenuState = {
  dancerId: DancerId;
  x: number;
  y: number;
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

function StageCanvas({ show, formationId, width, height, onMoveDancer, onRemoveDancer, transitionMs }: StageCanvasProps) {
  const allowedMinX = -WING_WIDTH_FT;
  const allowedMaxX = show.stageWidth + WING_WIDTH_FT;
  const allowedMinY = 0;
  const allowedMaxY = show.stageDepth;
  
  const view = computeView(
    allowedMinX - VIEW_PADDING_FT,
    allowedMaxX + VIEW_PADDING_FT,
    allowedMinY - VIEW_PADDING_FT,
    allowedMaxY + VIEW_PADDING_FT,
    width,
    height
  );
  const corner = stageToPixels({ x: 0, y: 0 }, view);
  const wingCorner = stageToPixels({ x: allowedMinX, y: allowedMinY }, view);
  const currForm = show.formations.find(form => form.id === formationId);
  const radiusPx = DANCER_RADIUS_FT * view.scale;

  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [anim, setAnim] = useState<AnimState | null>(null);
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

  return (
    <>
      <Stage width={width} height={height}>
        <Layer>
          <Rect
            x={wingCorner.x}
            y={wingCorner.y}
            width={(allowedMaxX - allowedMinX) * view.scale}
            height={(allowedMaxY - allowedMinY) * view.scale}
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
                onDragEnd={(e) => {
                  const newPosPx = { x: e.target.x(), y: e.target.y() };
                  const newPosFt = pixelsToStage(newPosPx, view);
                  onMoveDancer(dancer.id, newPosFt);
                }}
                dragBoundFunc={(posPx) => {
                  const posFt = pixelsToStage(posPx, view);
                  const newPosFt = clampToArea(
                    posFt,
                    allowedMinX,
                    allowedMaxX,
                    allowedMinY,
                    allowedMaxY
                  );
                  return stageToPixels(newPosFt, view);
                }}
                onContextMenu={(e) => {
                  e.evt.preventDefault();
                  setMenu({ dancerId: dancer.id, x: e.evt.clientX, y: e.evt.clientY });
                }}
              >
                <Circle
                  x={0}
                  y={0}
                  radius={radiusPx}
                  fill={dancer.color}
                />
                <Text
                  text={dancer.name}
                  x={-LABEL_WIDTH_PX / 2}
                  y={radiusPx + LABEL_GAP_PX}
                  width={LABEL_WIDTH_PX}
                  align="center"
                  fontSize={LABEL_FONT_SIZE_PX}
                  fill="#f6f6f6"
                />
              </Group>
            );
          })}
        </Layer>
      </Stage>
      {menu && (
        <div style={{ position: "fixed", left: menu.x, top: menu.y }}>
          <button onClick={() => {
            onRemoveDancer(menu.dancerId);
            setMenu(null);
          }}>
            Delete
          </button>
        </div>
      )}
    </>
  );
}

export default StageCanvas;