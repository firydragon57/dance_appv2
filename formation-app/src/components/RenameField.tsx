import { useState, useRef } from "react";

function RenameField({ initial, onCommit, onCancel, className, style  }: {
  initial: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [draft, setDraft] = useState(initial);
  const cancelledRef = useRef(false);

  function finish() {
    if (cancelledRef.current) return onCancel();
    const name = draft.trim();
    if (name === "" || name === initial) return onCancel();
    onCommit(name);
  }

  return (
    <input
      className={className ?? "card-rename"}
      style={style}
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

export default RenameField;