import { Stage, Layer, Circle } from "react-konva";
import { useElementSize } from "../hooks/useElementSize";
import { computeView, stageToPixels } from "../model/stage";
import type { FormationId, Show } from "../model/types";

const PREVIEW_DANCER_RADIUS_FT = 0.75;

function StagePreview({ show, formationId, flipped }: { show: Show; formationId?: FormationId; flipped?: boolean; }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const formation = formationId === undefined
    ? show.formations[0]
    : show.formations.find((f) => f.id === formationId);

  const stageArea = { minX: 0, maxX: show.stageWidth, minY: 0, maxY: show.stageDepth };
  const view = computeView(
    stageArea,
    size.width,
    size.height,
    "cover",
    flipped
  );

  return (
    <div ref={ref} style={{ width: "100%", height: "100%" }}>
      {size.width > 0 && (
        <Stage width={size.width} height={size.height} listening={false}>
          <Layer>
            {formation && show.dancers.map(dancer => {
              const pos = formation.positions[dancer.id];
              if (pos === undefined) return null;
              const p = stageToPixels(pos, view);
              return (
                <Circle
                  key={dancer.id}
                  x={p.x}
                  y={p.y}
                  radius={PREVIEW_DANCER_RADIUS_FT * view.scale}
                  fill={dancer.color}
                />
              );
            })}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

export default StagePreview;