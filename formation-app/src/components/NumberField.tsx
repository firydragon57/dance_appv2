import { useEffect, useRef, useState } from "react";

type NumberFieldProps = {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  autoFocus?: boolean;
};

function NumberField({ value, onCommit, min = 0, max = Infinity, integer = false, autoFocus }: NumberFieldProps) {
  const [draft, setDraft] = useState(String(value));
  const cancelledRef = useRef(false);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function finishEditing() {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setDraft(String(value));
      return;
    }
    const parsed = Number(draft);
    if (
      draft.trim() === "" ||
      !Number.isFinite(parsed) ||
      parsed < min ||
      parsed > max ||
      (integer && !Number.isInteger(parsed))
    ) {
      setDraft(String(value));
      return;
    }
    if (parsed !== value) {
      onCommit(parsed);
    }
    else {
      setDraft(String(value));
    }
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={finishEditing}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
        else if (e.key === "Escape") {
          cancelledRef.current = true;
          e.currentTarget.blur();
        }
      }}
      autoFocus={autoFocus}
    />
  );
}

export default NumberField;