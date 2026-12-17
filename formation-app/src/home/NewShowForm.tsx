import { useEffect, useState, useRef } from "react";
import { DEFAULT_STAGE_WIDTH_FT, DEFAULT_STAGE_DEPTH_FT, DEFAULT_WIDTH_SECTIONS, DEFAULT_DEPTH_SECTIONS } from "../model/defaults";

export type NewShowValues = {
  name: string;
  stageWidth: number;
  stageDepth: number;
  dancerCount: number;
  widthSections: number;
  depthSections: number;
}

export type NewShowFormProps = {
  onCreate: (values: NewShowValues) => void;
  onCancel: () => void;
}

function isValidNumber(text: string, min: number, max: number, integer = false): boolean {
  if (text.trim() === "") return false;

  const n = Number(text);
  if (!Number.isFinite(n)) return false;
  if (integer && !Number.isInteger(n)) return false;

  return n >= min && n <= max;
}

function NewShowForm({ onCreate, onCancel }: NewShowFormProps) {
  const [name, setName] = useState("");
  const [width, setWidth] = useState(String(DEFAULT_STAGE_WIDTH_FT));
  const [depth, setDepth] = useState(String(DEFAULT_STAGE_DEPTH_FT));
  const [widthSections, setWidthSections] = useState(String(DEFAULT_WIDTH_SECTIONS));
  const [depthSections, setDepthSections] = useState(String(DEFAULT_DEPTH_SECTIONS));
  const [dancers, setDancers] = useState("8");

  const pressedOnBackdropRef = useRef(false);
  
  const valid =
    isValidNumber(width, 10, 100) &&
    isValidNumber(depth, 10, 100) &&
    isValidNumber(dancers, 0, 50, true) &&
    isValidNumber(widthSections, 0, 50, true) &&
    isValidNumber(depthSections, 0, 50, true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        pressedOnBackdropRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedOnBackdropRef.current && e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onCreate({
            name,
            stageWidth: Number(width),
            stageDepth: Number(depth),
            dancerCount: Number(dancers),
            widthSections: Number(widthSections),
            depthSections: Number(depthSections),
          });
        }}
      >
        <h2>New show</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Untitled show" autoFocus />
        </label>
        <label>
          Stage width (ft)
          <input value={width} onChange={(e) => setWidth(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          Stage depth (ft)
          <input value={depth} onChange={(e) => setDepth(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          Dancers
          <input value={dancers} onChange={(e) => setDancers(e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Width sections
          <input value={widthSections} onChange={(e) => setWidthSections(e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Depth sections
          <input value={depthSections} onChange={(e) => setDepthSections(e.target.value)} inputMode="numeric" />
        </label>
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="submit" disabled={!valid}>Create</button>
        </div>
      </form>
    </div>
  );
}

export default NewShowForm;