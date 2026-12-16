import { Fragment, useEffect, useState } from "react";
import type { Show, Formation, FormationId } from "../model/types";
import StagePreview from "../home/StagePreview";
import NumberField from "../components/NumberField";
import ContextMenu from "../components/ContextMenu";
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

type StripMenu =
  | { kind: "card"; index: number; x: number; y: number }
  | { kind: "transition"; formationId: FormationId; x: number; y: number };

function FormationStrip({
  show, selectedFormId, onSelect, onAppend, onInsert, onRemove, onUpdate,
}: FormationStripProps) {
  const [menu, setMenu] = useState<StripMenu | null>(null);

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

  // Derived from the menu state, so they can never be stale
  const cardFormation = menu?.kind === "card" ? show.formations[menu.index] : undefined;
  const transitionFormation =
    menu?.kind === "transition"
      ? show.formations.find((f) => f.id === menu.formationId)
      : undefined;

  return (
    <div className="strip-row">
      {show.formations.map((f, i) => (
        <Fragment key={f.id}>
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
            className={f.id === selectedFormId ? "strip-card selected" : "strip-card"}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ kind: "card", index: i, x: e.clientX, y: e.clientY });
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
        </Fragment>
      ))}

      <button className="strip-card strip-add" onClick={onAppend} aria-label="Add formation">
        +
      </button>

      {menu?.kind === "card" && cardFormation && (
        <ContextMenu x={menu.x} y={menu.y}>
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
  );
}

export default FormationStrip;