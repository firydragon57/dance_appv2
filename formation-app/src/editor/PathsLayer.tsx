import { useEffect, useState } from "react";
import { Layer, Line, Circle } from "react-konva";
import type { DancerId, Position } from "../model/types";

export type PathSpec = {
  id: DancerId;
  from: Position;   // pixels
  to: Position;     // pixels
  color: string;
};

const DASH = [8, 6];
const DASH_CYCLE = DASH[0] + DASH[1];
const SPEED_PX_PER_SEC = 30;

function PathsLayer({ paths, radiusPx }: { paths: PathSpec[]; radiusPx: number }) {
  const [offset, setOffset] = useState(0);
  const hasPaths = paths.length > 0;

  useEffect(() => {
    if (!hasPaths) return;
    let frameId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - last) / 1000;
      last = now;
      setOffset((o) => (o - elapsed * SPEED_PX_PER_SEC) % DASH_CYCLE);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [hasPaths]);

  return (
    <Layer listening={false}>
      {paths.map((p) => (
        <Circle
          key={`ghost-${p.id}`}
          x={p.from.x}
          y={p.from.y}
          radius={radiusPx}
          fill={p.color}
          opacity={0.25}
          stroke={p.color}
          strokeWidth={1}
          dash={[3, 3]}
        />
      ))}
      {paths.map((p) => (
        <Line
          key={`path-${p.id}`}
          points={[p.from.x, p.from.y, p.to.x, p.to.y]}
          stroke={p.color}
          strokeWidth={2}
          dash={DASH}
          dashOffset={offset}
        />
      ))}
    </Layer>
  );
}

export default PathsLayer;