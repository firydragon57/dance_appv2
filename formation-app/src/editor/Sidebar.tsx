import type { ReactNode } from "react";
import "./DancerPanel.css";

export type SidebarTab = "dancers" | "cascade";

type SidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  children: ReactNode;
};

function Sidebar({ isOpen, onToggle, tab, onTabChange, children }: SidebarProps) {
  if (!isOpen) {
    return (
      <aside className="dancer-panel collapsed">
        <button className="panel-open-button" onClick={onToggle} aria-label="Show sidebar">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="8" r="4" fill="currentColor" />
            <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" fill="currentColor" />
          </svg>
        </button>
      </aside>
    );
  }

  return (
    <aside className="dancer-panel">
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
    </aside>
  );
}

export default Sidebar;