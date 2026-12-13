import { Stage, Layer, Rect, Circle, Group, Text } from "react-konva";
import { computeView, stageToPixels } from "./stage";
import type { Show, FormationId } from "./types";

type StageCanvasProps = {
  show: Show;
  formationId: FormationId;
  width: number; // canvas size in pixels
  height: number;
}

const DANCER_RADIUS_FT = 0.75;
const LABEL_GAP_PX = 5;
const LABEL_WIDTH_PX = 80;
const LABEL_FONT_SIZE_PX = 13;

function StageCanvas({ show, formationId, width, height }: StageCanvasProps) {
  const view = computeView(show.stageWidth, show.stageDepth, width, height);
  const corner = stageToPixels({x: 0, y: 0}, view)
  const currForm = show.formations.find(form => form.id === formationId );
  const radiusPx = DANCER_RADIUS_FT * view.scale;

  return (
    <Stage width={width} height={height}>
      <Layer>
        <Rect
          x={corner.x}
          y={corner.y}
          width={show.stageWidth * view.scale}
          height={show.stageDepth * view.scale}
          stroke="#888"
        />
        {currForm && show.dancers.map(dancer => {
          const pos = currForm.positions[dancer.id]
          if (pos === undefined) return null;
          const posPixels = stageToPixels(pos, view);
          return (
            <Group key={dancer.id} x={posPixels.x} y={posPixels.y}>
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
  )
}

export default StageCanvas;