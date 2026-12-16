import type { Show, DancerId } from "../model/types";
import EditableText from "../components/EditableText";
import "./DancerPanel.css";

type DancerPanelProps = {
  show: Show;
  isOpen: boolean;
  selectedDancerIds: DancerId[];
  onSelectDancers: (ids: DancerId[]) => void;
  onToggle: () => void;
  onRename: (id: DancerId, name: string) => void;
  onRemove: (id: DancerId) => void;
  onAdd: () => void;
};

function DancerPanel({ show, isOpen, selectedDancerIds, onSelectDancers, onToggle, onRename, onRemove, onAdd }: DancerPanelProps) {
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
                onClick={() => onSelectDancers([d.id])}
              >
                <button
                  className="dancer-swatch"
                  style={{ background: d.color }}
                  aria-label={`Change color for ${d.name}`}
                />
                <EditableText
                  className="dancer-name"
                  value={d.name}
                  onCommit={(name) => onRename(d.id, name)}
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