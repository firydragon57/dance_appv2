import { Stage, Layer, Group, Line, Text } from "react-konva";
import { useElementSize } from "../hooks/useElementSize";
import { computeView, padArea, formatFeet, rectToPixels } from "../model/stage";
import type { Show } from "../model/types";
import StageGrid from "./StageGrid";

const VIEW_PADDING_FT = 4;        // room around the stage for labels and markers
const MARKER_COLOR = "#c8102e";
const MARKER_FONT_PX = 16;
const TICK_PX = 6;
const MARKER_OFFSET_PX = 16;

function StageView({ show, flipped }: { show: Show; flipped: boolean }) {
  const { ref, size } = useElementSize<HTMLDivElement>();

  const stageArea = { minX: 0, maxX: show.stageWidth, minY: 0, maxY: show.stageDepth };
  const view = computeView(padArea(stageArea, VIEW_PADDING_FT), size.width, size.height, "contain", flipped);
  const stageRect = rectToPixels(stageArea, view);

  const sectionWidthFt = show.widthSections > 0 ? show.stageWidth / show.widthSections : 0;
  const sectionDepthFt = show.depthSections > 0 ? show.stageDepth / show.depthSections : 0;
  const sectionWidthPx = sectionWidthFt * view.scale;
  const sectionDepthPx = sectionDepthFt * view.scale;

  // Width marker sits above the FRONTSTAGE label; depth marker sits left of the stage
  const widthMarkerY = stageRect.y - MARKER_OFFSET_PX;
  const depthMarkerX = stageRect.x - MARKER_OFFSET_PX;

  return (
    <div ref={ref} style={{ width: "100%", height: "100%" }}>
      {size.width > 0 && size.height > 0 && (
        <Stage width={size.width} height={size.height} listening={false}>
          <Layer>
            <StageGrid show={show} view={view} />

            {sectionWidthFt > 0 && (
              <Group>
                <Line
                  points={[stageRect.x, widthMarkerY, stageRect.x + sectionWidthPx, widthMarkerY]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Line
                  points={[stageRect.x, widthMarkerY - TICK_PX / 2, stageRect.x, widthMarkerY + TICK_PX / 2]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Line
                  points={[
                    stageRect.x + sectionWidthPx, widthMarkerY - TICK_PX / 2,
                    stageRect.x + sectionWidthPx, widthMarkerY + TICK_PX / 2,
                  ]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Text
                  text={formatFeet(sectionWidthFt)}
                  x={stageRect.x}
                  y={widthMarkerY - MARKER_FONT_PX - 4}
                  width={sectionWidthPx}
                  align="center"
                  fontSize={MARKER_FONT_PX}
                  fill={MARKER_COLOR}
                />
              </Group>
            )}

            {sectionDepthFt > 0 && (
              <Group>
                <Line
                  points={[depthMarkerX, stageRect.y, depthMarkerX, stageRect.y + sectionDepthPx]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Line
                  points={[depthMarkerX - TICK_PX / 2, stageRect.y, depthMarkerX + TICK_PX / 2, stageRect.y]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Line
                  points={[
                    depthMarkerX - TICK_PX / 2, stageRect.y + sectionDepthPx,
                    depthMarkerX + TICK_PX / 2, stageRect.y + sectionDepthPx,
                  ]}
                  stroke={MARKER_COLOR}
                  strokeWidth={2}
                />
                <Text
                  text={formatFeet(sectionDepthFt)}
                  x={depthMarkerX - 8 - 80}
                  y={stageRect.y + sectionDepthPx / 2 - MARKER_FONT_PX / 2}
                  width={80}
                  align="right"
                  fontSize={MARKER_FONT_PX}
                  fill={MARKER_COLOR}
                />
              </Group>
            )}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

export default StageView;