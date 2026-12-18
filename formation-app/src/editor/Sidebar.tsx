import { useState, type ReactNode } from "react";
import "./DancerPanel.css";

const MIN_WIDTH = 200 ;        // narrowest the open sidebar can be
const MAX_WIDTH = 420;
const COLLAPSE_AT = 120;      // narrower than this is collapsed
const COLLAPSED_WIDTH = 56;

export type SidebarTab = "dancers" | "cascade";

type SidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onCollapse: () => void;
  width: number;
  onWidthChange: (width: number) => void;
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  children: ReactNode;
};

type ResizeState = {
  startX: number;
  startWidth: number;     // on-screen width when the drag began
  startedOpen: boolean;
  widthBefore: number;    // the stored width when the drag began
};

function Sidebar({
  isOpen, onToggle, onOpen, onCollapse, width, onWidthChange, tab, onTabChange, children,
}: SidebarProps) {
  const [resize, setResize] = useState<ResizeState | null>(null);

  const className = [
    "dancer-panel",
    isOpen ? "" : "collapsed",
    resize ? "resizing" : "",
  ].join(" ");

  return (
    <aside className={className} style={{ width: isOpen ? width : COLLAPSED_WIDTH }}>
      {isOpen ? (
        <>
          <div className="panel-header">
            <div className="tab-toggle" role="tablist">
              <button
                role="tab"
                aria-selected={tab === "dancers"}
                className={tab === "dancers" ? "active" : ""}
                onClick={() => onTabChange("dancers")}
              >
                Dancers
              </button>
              <button
                role="tab"
                aria-selected={tab === "cascade"}
                className={tab === "cascade" ? "active" : ""}
                onClick={() => onTabChange("cascade")}
              >
                Cascade
              </button>
            </div>
            <button className="icon-button" onClick={onToggle} aria-label="Collapse sidebar">
              ‹
            </button>
          </div>

          {children}
        </>
      ) : (
        <button className="panel-open-button" onClick={onToggle} aria-label="Show sidebar">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="8" r="4" fill="currentColor" />
            <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" fill="currentColor" />
          </svg>
        </button>
      )}

      {/* Rendered in both states, so a drag survives opening or collapsing */}
      <div
        className="sidebar-resizer"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setResize({
            startX: e.clientX,
            startWidth: isOpen ? width : COLLAPSED_WIDTH,
            startedOpen: isOpen,
            widthBefore: width,
          });
        }}
        onPointerMove={(e) => {
          if (!resize) return;
          const proposed = resize.startWidth + (e.clientX - resize.startX);

          if (proposed < COLLAPSE_AT) {
            if (isOpen) {
              onWidthChange(resize.widthBefore);   // reopen later at the pre-drag width
              onCollapse();
            }
            return;
          }

          if (!isOpen) onOpen();
          onWidthChange(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, proposed)));
        }}
        onPointerUp={() => setResize(null)}
        onPointerCancel={() => setResize(null)}
      />
    </aside>
  );
}

export default Sidebar;