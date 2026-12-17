import type { Show } from "../model/types";
import NumberField from "../components/NumberField";

type StageSettingsPanelProps = {
  show: Show;
  onChange: (
    changes: Partial<Pick<Show, "stageWidth" | "stageDepth" | "widthSections" | "depthSections">>
  ) => void;
};

function StageSettingsPanel({ show, onChange }: StageSettingsPanelProps) {
  return (
    <aside className="stage-settings">
      <h2 className="settings-title">Stage</h2>

      <label className="settings-field">
        Width (ft)
        <NumberField
          value={show.stageWidth}
          min={10}
          max={100}
          onCommit={(v) => onChange({ stageWidth: v })}
        />
      </label>
      <label className="settings-field">
        Depth (ft)
        <NumberField
          value={show.stageDepth}
          min={10}
          max={100}
          onCommit={(v) => onChange({ stageDepth: v })}
        />
      </label>

      <h2 className="settings-title">Grid</h2>

      <label className="settings-field">
        Width sections
        <NumberField
          value={show.widthSections}
          min={0}
          max={50}
          integer
          onCommit={(v) => onChange({ widthSections: v })}
        />
      </label>
      <label className="settings-field">
        Depth sections
        <NumberField
          value={show.depthSections}
          min={0}
          max={50}
          integer
          onCommit={(v) => onChange({ depthSections: v })}
        />
      </label>

      <p className="settings-hint">Set sections to 0 for no grid. Resizing the stage scales every formation to fit.</p>
    </aside>
  );
}

export default StageSettingsPanel;