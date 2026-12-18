import { Fragment, useEffect, useState, useRef } from "react";
import type { Show, Formation, FormationId } from "../model/types";
import StagePreview from "../home/StagePreview";
import NumberField from "../components/NumberField";
import ContextMenu from "../components/ContextMenu";
import "./FormationStrip.css";
import RenameField from "../components/RenameField";
import { slotToIndex } from "../model/array";

type FormationStripProps = {
  show: Show;
  selectedFormId: FormationId | null;
  onSelect: (id: FormationId) => void;
  onAppend: () => void;
  onInsert: (index: number, source: Formation) => void;
  onRemove: (id: FormationId) => void;
  onUpdate: (id: FormationId, changes: Partial<Omit<Formation, "id">>) => void;
  onMove: (from: number, to: number) => void;
  flipped: boolean;
};

type StripMenu =
  | { kind: "card"; index: number; x: number; y: number }
  | { kind: "transition"; formationId: FormationId; x: number; y: number };

type DragState = {
  from: number;        // index of the card being dragged
  startX: number;      // pointer x when the press began
  active: boolean;     // false until the pointer moves past the threshold
  slot: number;        // drop position: 0 = before the first card, n = after the last
};

const DRAG_THRESHOLD_PX = 5;
const AUTOSCROLL_EDGE_PX = 60;    // how close to the edge before scrolling starts
const AUTOSCROLL_MAX_SPEED = 14;  // pixels per frame at the very edge

function FormationStrip({
  show, selectedFormId, onSelect, onAppend, onInsert, onRemove, onUpdate, onMove, flipped
}: FormationStripProps) {
  const [menu, setMenu] = useState<StripMenu | null>(null);
  const [renamingId, setRenamingId] = useState<FormationId | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const pointerXRef = useRef(0);

  function slotAt(clientX: number): number {
    let slot = 0;
    cardRefs.current.forEach((el, i) => {
      if (!el || i >= show.formations.length) return;
      const rect = el.getBoundingClientRect();
      if (clientX > rect.left + rect.width / 2) slot = i + 1;
    });
    return slot;
  }

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    if (!drag?.active) return;
  
    let frameId = 0;
    const step = () => {
      const el = scrollRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const x = pointerXRef.current;
        let speed = 0;
  
        if (x < rect.left + AUTOSCROLL_EDGE_PX) {
          const closeness = (rect.left + AUTOSCROLL_EDGE_PX - x) / AUTOSCROLL_EDGE_PX;
          speed = -AUTOSCROLL_MAX_SPEED * Math.min(1, closeness);
        } else if (x > rect.right - AUTOSCROLL_EDGE_PX) {
          const closeness = (x - (rect.right - AUTOSCROLL_EDGE_PX)) / AUTOSCROLL_EDGE_PX;
          speed = AUTOSCROLL_MAX_SPEED * Math.min(1, closeness);
        }
  
        if (speed !== 0) {
          el.scrollLeft += speed;
          setDrag((d) => (d ? { ...d, slot: slotAt(x) } : d));
        }
      }
      frameId = requestAnimationFrame(step);
    };
  
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [drag?.active]);

  // Derived from the menu state, so they can never be stale
  const cardFormation = menu?.kind === "card" ? show.formations[menu.index] : undefined;
  const transitionFormation =
    menu?.kind === "transition"
      ? show.formations.find((f) => f.id === menu.formationId)
      : undefined;

  return (
    <div className="strip-scroll" ref={scrollRef}>
      <div className="strip-row">
        {show.formations.map((f, i) => (
          <Fragment key={f.id}>
            {drag?.active && drag.slot === i && <div className="drop-indicator" />}
            {i > 0 && (
              <button
                className="strip-divider"
                title={`Transition into ${f.name}: ${f.transitionSecs}s`}
                aria-label={`Edit transition into ${f.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  setMenu({
                    kind: "transition",
                    formationId: f.id,
                    x: rect.left + rect.width / 2,
                    y: rect.top,
                  });
                }}
              >
                <span className="strip-divider-label">{f.transitionSecs}s</span>
              </button>
            )}
  
            <div
              ref={(el) => { cardRefs.current[i] = el; }}
              className={[
                "strip-card",
                f.id === selectedFormId ? "selected" : "",
                drag?.active && drag.from === i ? "dragging" : "",
              ].join(" ")}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ kind: "card", index: i, x: e.clientX, y: e.clientY });
              }}
            >
              <div className="strip-top">
                <label className="strip-hold">
                  Hold
                  <NumberField
                    key={`h-${f.id}`}
                    value={f.holdSecs}
                    onCommit={(v) => onUpdate(f.id, { holdSecs: v })}
                  />
                  s
                </label>
                {f.groups.length > 0 && (
                  <span
                    className="strip-cascade-icon"
                    title={`Cascade: ${f.groups.length} group${f.groups.length === 1 ? "" : "s"}`}
                    aria-label="Has cascade"
                  >
                    ⋯
                  </span>
                )}
              </div>
  
              <button
                className="strip-select" onClick={() => onSelect(f.id)}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ from: i, startX: e.clientX, active: false, slot: i });
                }}
                onPointerMove={(e) => {
                  pointerXRef.current = e.clientX;
                  if (!drag || drag.from !== i) return;
                  const moved = Math.abs(e.clientX - drag.startX) > DRAG_THRESHOLD_PX;
                  if (!drag.active && !moved) return;
                  setDrag({ ...drag, active: true, slot: slotAt(e.clientX) });
                }}
                onPointerUp={() => {
                  if (drag?.active) {
                    onMove(drag.from, slotToIndex(drag.from, drag.slot));
                  }
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
              >
                <div className="strip-preview">
                  <StagePreview show={show} formationId={f.id} flipped={flipped} />
                </div>
                <div className="strip-name">{f.name}</div>
              </button>
              {renamingId === f.id && (
                  <RenameField
                    className="strip-rename"
                    initial={f.name}
                    onCommit={(name) => {
                      onUpdate(f.id, { name });
                      setRenamingId(null);
                    }}
                    onCancel={() => setRenamingId(null)}
                  />
                )}
            </div>
          </Fragment>
        ))}
  
        {drag?.active && drag.slot === show.formations.length && <div className="drop-indicator" />}
  
        <button className="strip-card strip-add" onClick={onAppend} aria-label="Add formation">
          +
        </button>
  
        {menu?.kind === "card" && cardFormation && (
          <ContextMenu x={menu.x} y={menu.y}>
            <button onClick={() => setRenamingId(cardFormation.id)}>Rename</button>
            <button onClick={() => onInsert(menu.index, cardFormation)}>Add formation before</button>
            <button onClick={() => onInsert(menu.index + 1, cardFormation)}>Add formation after</button>
            <button
              className="danger"
              disabled={show.formations.length <= 1}
              onClick={() => onRemove(cardFormation.id)}
            >
              Remove
            </button>
          </ContextMenu>
        )}
  
        {menu?.kind === "transition" && transitionFormation && (
          <ContextMenu x={menu.x} y={menu.y}>
            <div
              className="transition-editor"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === "Enter") setMenu(null);
              }}
            >
              <label>
                Transition into {transitionFormation.name}
                <span className="transition-input">
                  <NumberField
                    key={`t-${transitionFormation.id}`}
                    value={transitionFormation.transitionSecs}
                    autoFocus
                    onCommit={(v) => {
                      onUpdate(transitionFormation.id, { transitionSecs: v });
                    }}
                  />
                  s
                </span>
              </label>
            </div>
          </ContextMenu>
        )}
      </div>
    </div>
  );
}

export default FormationStrip;