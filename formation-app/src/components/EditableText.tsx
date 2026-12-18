import { useRef, useState } from "react"

type EditableTextProps = {
  value: string;
  onCommit: (value: string) => void;
  className?: string;
}

function EditableText({ value, onCommit, className }: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelledRef = useRef(false);

  function startEditing() {
    setDraft(value);
    cancelledRef.current = false;
    setEditing(true);
  }

  function finish() {
    setEditing(false);
    if (cancelledRef.current) return;
    const text = draft.trim();
    if (text !== "" && text !== value) onCommit(text);
  }

  if (!editing) {
    return (
      <span
        className={`editable-text ${className ?? ""}`}
        onDoubleClick={startEditing}
      >
        {value}
      </span>
    );
  }

  return (
    <input
      className={`editable-text editable-text-input ${className ?? ""}`}
      value={draft}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          cancelledRef.current = true;
          e.currentTarget.blur();
        }
      }}
    />
  );
}

export default EditableText;