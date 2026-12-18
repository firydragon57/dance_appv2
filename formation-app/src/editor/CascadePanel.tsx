import { useRef, useState, useEffect } from "react";
import type { Formation, GroupId } from "../model/types";
import EditableText from "../components/EditableText";
import { slotToIndex } from "../model/array";

type CascadePanelProps = {
  formation: Formation | undefined;
  highlightedId: GroupId | null;
  onHighlight: (id: GroupId | null) => void;
  onAdd: () => void;
  onRename: (id: GroupId, name: string) => void;
  onDelete: (id: GroupId) => void;
  onMove: (from: number, to: number) => void;
};

type DragState = { from: number; startY: number; active: boolean; slot: number };
const DRAG_THRESHOLD_PX = 4;

function CascadePanel({ formation, highlightedId, onHighlight, onAdd, onRename, onDelete, onMove }: CascadePanelProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (highlightedId === null) return;
    const clear = (e: MouseEvent) => {
      const fromStage = e.composedPath().some(
        (el) => el instanceof Element && el.classList.contains("stage-area")
      );
      if (fromStage) return;
      onHighlight(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onHighlight(null);
    };
    window.addEventListener("click", clear);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", clear);
      window.removeEventListener("keydown", onKey);
    };
  }, [highlightedId]);

  if (!formation) return null;
  const groups = formation.groups;

  function slotAt(clientY: number): number {
    let slot = 0;
    rowRefs.current.forEach((el, i) => {
      if (!el || i >= groups.length) return;
      const r = el.getBoundingClientRect();
      if (clientY > r.top + r.height / 2) slot = i + 1;
    });
    return slot;
  }

  return (
    <>
      <ul className="group-list">
        {groups.length === 0 && (
          <li className="cascade-empty">No groups in this formation yet.</li>
        )}
        {groups.map((g, i) => (
          <li
            key={g.id}
            ref={(el) => { rowRefs.current[i] = el; }}
            className={[
              "group-row",
              g.id === highlightedId ? "highlighted" : "",
              drag?.active && drag.from === i ? "dragging" : "",
              drag?.active && drag.slot === i ? "drop-before" : "",
              drag?.active && drag.slot === groups.length && i === groups.length - 1 ? "drop-after" : "",
            ].join(" ")}
            onClick={(e) => { 
              e.stopPropagation();
              onHighlight(g.id === highlightedId ? null : g.id);
            }}
          >
            <span
              className="group-handle"
              aria-label={`Reorder ${g.name}`}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setDrag({ from: i, startY: e.clientY, active: false, slot: i });
              }}
              onPointerMove={(e) => {
                if (!drag || drag.from !== i) return;
                const moved = Math.abs(e.clientY - drag.startY) > DRAG_THRESHOLD_PX;
                if (!drag.active && !moved) return;
                setDrag({ ...drag, active: true, slot: slotAt(e.clientY) });
              }}
              onPointerUp={() => {
                if (drag?.active) onMove(drag.from, slotToIndex(drag.from, drag.slot));
                setDrag(null);
              }}
              onPointerCancel={() => setDrag(null)}
            >
              ⋮⋮
            </span>
            <span className="group-number">{i + 1}.</span>
            <EditableText
              className="group-name"
              value={g.name}
              onCommit={(name) => onRename(g.id, name)}
            />
            <button
              className="group-remove"
              aria-label={`Delete ${g.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(g.id);
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
  
      <button
        className="panel-add"
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
      >
        + Add group
      </button>
    </>
  );
}

export default CascadePanel;