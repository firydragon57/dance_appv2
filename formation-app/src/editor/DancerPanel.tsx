import type { Show, DancerId, Dancer } from "../model/types";
import { useEffect, useState, useRef } from "react";
import { toggleInSelection, rangeSelection } from "../model/selection";
import EditableText from "../components/EditableText";
import ContextMenu from "../components/ContextMenu";
import ColorPicker from "../components/ColorPicker";
import "./DancerPanel.css";

type DancerPanelProps = {
  show: Show;
  isOpen: boolean;
  selectedDancerIds: DancerId[];
  onSelectDancers: (ids: DancerId[]) => void;
  onToggle: () => void;
  onUpdate: (id: DancerId, changes: Partial<Omit<Dancer, "id">>) => void;
  onRemove: (id: DancerId) => void;
  onAdd: () => void;
};

type PickerState = { dancerId: DancerId; x: number; y: number };

function DancerPanel({ show, isOpen, selectedDancerIds, onSelectDancers, onToggle, onUpdate, onRemove, onAdd }: DancerPanelProps) {
  const [picker, setPicker] = useState<PickerState | null>(null);
  
  const anchorRef = useRef<DancerId | null>(null);

  useEffect(() => {
    if (!picker) return;
    const close = () => setPicker(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [picker]);

  const pickerDancer = picker ? show.dancers.find((d) => d.id === picker.dancerId) : undefined;
  
  return (
    <aside className={isOpen ? "dancer-panel" : "dancer-panel collapsed"}>
      {isOpen ? (
        <>
          <div className="panel-header">
            <span className="panel-title">Dancers</span>
            <button className="icon-button" onClick={onToggle} aria-label="Collapse dancer panel">
              ‹
            </button>
          </div>

          <ul className="dancer-list">
            {show.dancers.map((d) => (
              <li
                key={d.id}
                className={selectedDancerIds.includes(d.id) ? "dancer-row selected" : "dancer-row"}
                onClick={(e) => {
                  if (e.shiftKey && anchorRef.current !== null) {
                    onSelectDancers(
                      rangeSelection(show.dancers.map((x) => x.id), anchorRef.current, d.id)
                    );
                    return;
                  }
                  anchorRef.current = d.id;
                  onSelectDancers(e.metaKey ? toggleInSelection(selectedDancerIds, d.id) : [d.id]);
                }}
              >
                <button
                  className="dancer-swatch"
                  style={{ background: d.color }}
                  aria-label={`Change color for ${d.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDancers([d.id]);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setPicker({ dancerId: d.id, x: rect.right + 6, y: rect.top });
                  }}
                />
                <EditableText
                  className="dancer-name"
                  value={d.name}
                  onCommit={(name) => onUpdate(d.id, { name })}
                />
                <button
                  className="dancer-remove"
                  aria-label={`Remove ${d.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(d.id);
                  }}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <button className="panel-add" onClick={onAdd}>+ Add dancer</button>
          {picker && pickerDancer && (
            <ContextMenu x={picker.x} y={picker.y}>
              <ColorPicker
                current={pickerDancer.color}
                onPick={(color) => onUpdate(pickerDancer.id, { color })}
              />
            </ContextMenu>
          )}
        </>
      ) : (
        <button className="panel-open-button" onClick={onToggle} aria-label="Show dancers">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="8" r="4" fill="currentColor" />
            <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" fill="currentColor" />
          </svg>
        </button>
      )}
    </aside>
  );
}

export default DancerPanel;