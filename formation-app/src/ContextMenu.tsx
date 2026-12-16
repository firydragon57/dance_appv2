import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const MARGIN = 8; // keep the menu at least this far from the window edges

type ContextMenuProps = {
  x: number;
  y: number;
  children: ReactNode;
};

function ContextMenu({ x, y, children }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const { width, height } = el.getBoundingClientRect();
    const maxLeft = window.innerWidth - width - MARGIN;
    const maxTop = window.innerHeight - height - MARGIN;

    // Flip to the other side of the cursor if it would overflow, then clamp.
    let left = x + width > window.innerWidth - MARGIN ? x - width : x;
    let top = y + height > window.innerHeight - MARGIN ? y - height : y;
    left = Math.max(MARGIN, Math.min(left, maxLeft));
    top = Math.max(MARGIN, Math.min(top, maxTop));

    setPos({ left, top });
  }, [x, y]);

  return (
    <div ref={ref} className="context-menu" style={pos}>
      {children}
    </div>
  );
}

export default ContextMenu;