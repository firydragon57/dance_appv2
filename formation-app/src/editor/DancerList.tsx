import type { Show, DancerId, Dancer, CascadeGroup, GroupId } from "../model/types";
import { useEffect, useState, useRef } from "react";
import { toggleInSelection, rangeSelection } from "../model/selection";
import EditableText from "../components/EditableText";
import ContextMenu from "../components/ContextMenu";
import ColorPicker from "../components/ColorPicker";
import "./DancerPanel.css";

type DancerListProps = {
  show: Show;
  groups: CascadeGroup[];
  groupOf: Record<DancerId, GroupId>;
  onSetGroup: (dancerId: DancerId, groupId: GroupId | null) => void;
  selectedDancerIds: DancerId[];
  onSelectDancers: (ids: DancerId[]) => void;
  onUpdate: (id: DancerId, changes: Partial<Omit<Dancer, "id">>) => void;
  onRemove: (id: DancerId) => void;
  onAdd: () => void;
};

type PickerState = { dancerId: DancerId; x: number; y: number };

function DancerList({ show, groups, groupOf, onSetGroup, selectedDancerIds, onSelectDancers, onUpdate, onRemove, onAdd }: DancerListProps) {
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
    <>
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
            {groups.length > 0 && (
              <select
                className="dancer-group"
                value={groupOf[d.id] ?? ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onSetGroup(d.id, e.target.value === "" ? null : Number(e.target.value))}
                aria-label={`Group for ${d.name}`}
              >
                <option value="">None</option>
                {groups.map((g, i) => (
                  <option key={g.id} value={g.id}>
                    {i + 1}. {g.name}
                  </option>
                ))}
              </select>
            )}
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
  );
}

export default DancerList;