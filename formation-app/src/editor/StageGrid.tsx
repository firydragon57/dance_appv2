import { Group, Line, Rect, Text } from "react-konva";
import { gridLines, stageToPixels, type View } from "../model/stage";
import { SUBSECTIONS_PER_SECTION } from "../model/defaults";
import type { Show } from "../model/types";

const GRID_MAJOR_COLOR = "#5a5a5a";
const GRID_MINOR_COLOR = "#3a3a3a";
const STAGE_OUTLINE_COLOR = "#888";
const STAGE_LABEL_FONT_PX = 15;
const STAGE_LABEL_COLOR = "#8a8a8a";

type StageGridProps = {
  show: Show;
  view: View;
};

function StageGrid({ show, view }: StageGridProps) {
  const corner = stageToPixels({ x: 0, y: 0 }, view);
  const stageTop = corner.y;
  const stageBottom = corner.y + show.stageDepth * view.scale;
  const stageLeft = corner.x;
  const stageRight = corner.x + show.stageWidth * view.scale;

  const grid = gridLines(
    show.stageWidth,
    show.stageDepth,
    show.widthSections,
    show.depthSections,
    SUBSECTIONS_PER_SECTION
  );

  return (
    <Group listening={false}>
      <Rect
        x={stageLeft}
        y={stageTop}
        width={stageRight - stageLeft}
        height={stageBottom - stageTop}
        stroke={STAGE_OUTLINE_COLOR}
      />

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
  );
}

export default StageGrid;