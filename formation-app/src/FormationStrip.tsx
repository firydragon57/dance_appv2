import type { Show, Formation, FormationId } from "./types";
import StagePreview from "./StagePreview";
import NumberField from "./NumberField";
import ContextMenu from "./ContextMenu";
import { useState, useEffect } from "react";
import "./FormationStrip.css";

type FormationStripProps = {
  show: Show;
  selectedFormId: FormationId | null;
  onSelect: (id: FormationId) => void;
  onAppend: () => void;
  onInsert: (index: number, source: Formation) => void;
  onRemove: (id: FormationId) => void;
  onUpdate: (id: FormationId, changes: Partial<Omit<Formation, "id">>) => void;
};

type CardMenu = { index: number; x: number; y: number };

function FormationStrip({ show, selectedFormId, onSelect, onAppend, onInsert, onRemove, onUpdate }: FormationStripProps) {
  const [menu, setMenu] = useState<CardMenu | null>(null);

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

  const menuFormation = menu ? show.formations[menu.index] : null;
  
  return (
    <div className="strip-row">
      {show.formations.map((f, i) => (
        <div
          key={f.id}
          className={f.id === selectedFormId ? "strip-card selected" : "strip-card"}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu({ index: i, x: e.clientX, y: e.clientY });
          }}
        >
          <label className="strip-hold">
            Hold
            <NumberField
              key={`h-${f.id}`}
              value={f.holdSecs}
              onCommit={(v) => onUpdate(f.id, { holdSecs: v })}
            />
            s
          </label>

          <button className="strip-select" onClick={() => onSelect(f.id)}>
            <div className="strip-preview">
              <StagePreview show={show} formationId={f.id} />
            </div>
            <div className="strip-name">{f.name}</div>
          </button>
        </div>
      ))}

      <button className="strip-card strip-add" onClick={onAppend} aria-label="Add formation">
        +
      </button>

      {menu && menuFormation && (
        <ContextMenu x={menu.x} y={menu.y}>
          <button onClick={() => onInsert(menu.index, menuFormation)}>Add formation before</button>
          <button onClick={() => onInsert(menu.index + 1, menuFormation)}>Add formation after</button>
          <button
            className="danger"
            disabled={show.formations.length <= 1}
            onClick={() => onRemove(menuFormation.id)}
          >
            Remove
          </button>
        </ContextMenu>
      )}
    </div>
  );
}

export default FormationStrip;