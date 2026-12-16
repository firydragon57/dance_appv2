import { DANCER_COLOR_PRESETS } from "../model/defaults";

type ColorPickerProps = {
  current: string;
  onPick: (color: string) => void;
};

function ColorPicker({ current, onPick }: ColorPickerProps) {
  return (
    <div className="color-picker">
      {DANCER_COLOR_PRESETS.map((preset) => {
        const isCurrent = preset.value.toLowerCase() === current.toLowerCase();
        return (
          <button
            key={preset.value}
            className={isCurrent ? "color-swatch current" : "color-swatch"}
            style={{ background: preset.value }}
            title={preset.name}
            aria-label={preset.name}
            aria-pressed={isCurrent}
            onClick={() => onPick(preset.value)}
          />
        );
      })}
    </div>
  );
}

export default ColorPicker;