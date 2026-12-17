import { Group, Line, Rect, Text } from "react-konva";
import { gridLines, rectToPixels, stageToPixels, type View } from "../model/stage";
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
  const stage = rectToPixels(
    { minX: 0, maxX: show.stageWidth, minY: 0, maxY: show.stageDepth },
    view
  );

  const grid = gridLines(
    show.stageWidth,
    show.stageDepth,
    show.widthSections,
    show.depthSections,
    SUBSECTIONS_PER_SECTION
  );

  // A line between two stage positions (feet), as Konva points (pixels)
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const a = stageToPixels({ x: x1, y: y1 }, view);
    const b = stageToPixels({ x: x2, y: y2 }, view);
    return [a.x, a.y, b.x, b.y];
  };

  // Frontstage is the y = 0 edge: at the top normally, at the bottom when flipped
  const aboveY = stage.y - STAGE_LABEL_FONT_PX - 4;
  const belowY = stage.y + stage.height + 4;
  const frontY = view.flipped ? belowY : aboveY;
  const backY = view.flipped ? aboveY : belowY;

  return (
    <Group listening={false}>
      <Rect {...stage} stroke={STAGE_OUTLINE_COLOR} />

      {grid.minorX.map((ft) => (
        <Line key={`mx${ft}`} points={line(ft, 0, ft, show.stageDepth)} stroke={GRID_MINOR_COLOR} strokeWidth={1} />
      ))}
      {grid.minorY.map((ft) => (
        <Line key={`my${ft}`} points={line(0, ft, show.stageWidth, ft)} stroke={GRID_MINOR_COLOR} strokeWidth={1} />
      ))}
      {grid.majorX.map((ft) => (
        <Line key={`MX${ft}`} points={line(ft, 0, ft, show.stageDepth)} stroke={GRID_MAJOR_COLOR} strokeWidth={1} />
      ))}
      {grid.majorY.map((ft) => (
        <Line key={`MY${ft}`} points={line(0, ft, show.stageWidth, ft)} stroke={GRID_MAJOR_COLOR} strokeWidth={1} />
      ))}

      <Text
        text="FRONTSTAGE"
        x={stage.x}
        y={frontY}
        width={stage.width}
        align="center"
        fontSize={STAGE_LABEL_FONT_PX}
        letterSpacing={2}
        fill={STAGE_LABEL_COLOR}
      />
      <Text
        text="BACKSTAGE"
        x={stage.x}
        y={backY}
        width={stage.width}
        align="center"
        fontSize={STAGE_LABEL_FONT_PX}
        letterSpacing={2}
        fill={STAGE_LABEL_COLOR}
      />
    </Group>
  );
}

export default StageGrid;