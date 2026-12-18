import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Show, Formation, FormationId, DancerId, Position, Dancer, GroupId, CascadeGroup } from "../model/types";
import StageCanvas from "./StageCanvas";
import { wingSlotPosition } from "../model/stage";
import { DEFAULT_DANCER_COLOR, DEFAULT_DANCER_NAME, DEFAULT_HOLD_SECS, DEFAULT_TRANSITION_SECS } from "../model/defaults";
import { useElementSize } from "../hooks/useElementSize";
import "./Editor.css";
import FormationStrip from "./FormationStrip";
import Sidebar, { type SidebarTab } from "./Sidebar";
import DancerList from "./DancerList";
import CascadePanel from "./CascadePanel";
import { moveItem } from "../model/array";
import StageView from "./StageView";
import StageSettingsPanel from "./StageSettingsPanel";
import EditableText from "../components/EditableText";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { exportShow } from "../model/exportShow";

const ARROW_TRANSITION_MS = 300;
const AUTOSAVE_DELAY_MS = 1000;

const SIDEBAR_DEFAULT_WIDTH = 240;

type HistoryEntry = {
  show: Show;
  selectedFormId: FormationId | null;
};

type UndoHistory = {
  past: HistoryEntry[];
  future: HistoryEntry[];
};

type EditorProps = {
  initialShow: Show;
  path: string | null;
  onClose: () => void;
  flipped: boolean;
  onToggleFlip: () => void;
  flushRef: React.RefObject<() => Promise<boolean>>;
};

type StageSettings = Pick<Show, "stageWidth" | "stageDepth" | "widthSections" | "depthSections">;

function Editor({ initialShow, path, onClose, flipped, onToggleFlip, flushRef }: EditorProps) {
  const [show, setShow] = useState<Show>(initialShow);
  const [selectedFormId, setSelectedFormId] = useState<FormationId | null>(
    initialShow.formations[0]?.id ?? null
  );
  const [history, setHistory] = useState<UndoHistory>({ past: [], future: [] });
  const [transitionMs, setTransitionMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [savedShow, setSavedShow] = useState<Show>(initialShow);
  const [saveFailed, setSaveFailed] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [selectedDancerIds, setSelectedDancerIds] = useState<DancerId[]>([]);
  const [activeTab, setActiveTab] = useState<"formations" | "stage">("formations");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("dancers");
  const [highlightedGroupId, setHighlightedGroupId] = useState<GroupId | null>(null);
  const [revealed, setRevealed] = useState<number | null>(null);
  
  const { ref: stageRef, size: stageSize } = useElementSize<HTMLDivElement>();

  const isDirty = path !== null && show !== savedShow;
  const saveLabel = saveFailed ? "Couldn't save" : isDirty ? "Saving..." : "Saved";

  const latestRef = useRef({ show, path, isDirty });
  latestRef.current = { show, path, isDirty };

  const currentIndex = show ? show.formations.findIndex(form => form.id === selectedFormId) : -1;
  const currentFormation = currentIndex !== -1 ? show.formations[currentIndex] : undefined;
  const activeGroupId =
    currentFormation?.groups.some((g) => g.id === highlightedGroupId) ? highlightedGroupId : null;

  const manualGroupId =
    isPanelOpen && sidebarTab === "cascade" && !isPlaying ? activeGroupId : null;
  
  const litGroupIds: GroupId[] | null =
    isPlaying
      ? revealed === null || !currentFormation
        ? null
        : currentFormation.groups.slice(0, revealed).map((g) => g.id)
      : manualGroupId !== null
        ? [manualGroupId]
        : null;

  function selectFormation(id: FormationId | null, ms = 0) {
    setIsPlaying(false);
    setTransitionMs(ms);
    setSelectedFormId(id);
  }

  function goPrev() {
    const targetIndex = currentIndex - 1;
    if (targetIndex < 0) return;
    selectFormation(show.formations[targetIndex].id, ARROW_TRANSITION_MS);
  }

  function goNext() {
    const targetIndex = currentIndex + 1;
    if (targetIndex >= show.formations.length) return;
    selectFormation(show.formations[targetIndex].id, ARROW_TRANSITION_MS);
  }

  function commit(newShow: Show, newSelectedId: FormationId | null) {
    const entry = { show, selectedFormId };
    const newPastHistory = [...history.past, entry].slice(-100);
    setHistory({ past: newPastHistory, future: [] });

    setShow(newShow);
    selectFormation(newSelectedId);
  }

  function addDancer() {
    const newDancer = {
      id: show.nextDancerId,
      name: DEFAULT_DANCER_NAME,
      color: DEFAULT_DANCER_COLOR
    };
    const wingPos = wingSlotPosition(show.dancers.length, show.stageDepth);
    const newShow = {
      ...show,
      dancers: [...show.dancers, newDancer],
      formations: show.formations.map(f => ({
        ...f,
        positions: { ...f.positions, [newDancer.id]: wingPos }
      })),
      nextDancerId: show.nextDancerId + 1
    };
    commit(newShow, selectedFormId);
  }

  function updateDancer(id: DancerId, changes: Partial<Omit<Dancer, "id">>) {
    const newShow = {
      ...show,
      dancers: show.dancers.map((d) => (d.id === id ? { ...d, ...changes } : d)),
    };
    commit(newShow, selectedFormId);
  }

  function removeDancer(dancerId: DancerId) {
    const newShow = {
      ...show,
      dancers: show.dancers.filter(d => d.id !== dancerId),
      formations: show.formations.map(f => {
        const positions = { ...f.positions };
        delete positions[dancerId];
        const groupOf = { ...f.groupOf };
        delete groupOf[dancerId];
        return { ...f, positions, groupOf };
      })
    };
    commit(newShow, selectedFormId);
    setSelectedDancerIds((ids) => ids.filter((id) => id !== dancerId));
  }

  function moveDancers(moves: Record<DancerId, Position>) {
    const newShow = {
      ...show,
      formations: show.formations.map((f) =>
        f.id === selectedFormId ? { ...f, positions: { ...f.positions, ...moves } } : f
      ),
    };
    commit(newShow, selectedFormId);
  }

  function insertFormation(index: number, source: Formation) {
    const copy: Formation = {
      id: show.nextFormationId,
      name: `Formation ${show.nextFormationId}`,
      positions: { ...source.positions },
      transitionSecs: DEFAULT_TRANSITION_SECS,
      holdSecs: DEFAULT_HOLD_SECS,
      groups: source.groups,
      groupOf: { ...source.groupOf },
    };
  
    const newFormations = [
      ...show.formations.slice(0, index),
      copy,
      ...show.formations.slice(index),
    ];
    const newShow = { ...show, formations: newFormations, nextFormationId: show.nextFormationId + 1 };
  
    commit(newShow, copy.id);
  }

  function moveFormation(from: number, to: number) {
    if (from === to) return;
    const newShow = { ...show, formations: moveItem(show.formations, from, to) };
    commit(newShow, selectedFormId);
  }
  
  function appendFormation() {
    const last = show.formations[show.formations.length - 1];
    insertFormation(show.formations.length, last);
  }

  function removeFormation(id: FormationId) {
    if (show.formations.length <= 1) return;
  
    const removedIndex = show.formations.findIndex((f) => f.id === id);
    if (removedIndex === -1) return;
  
    const newFormations = show.formations.filter((f) => f.id !== id);
    const newShow = { ...show, formations: newFormations };
  
    // If the removed formation was selected, select its neighbor; otherwise keep the selection
    const newSelectedId =
      id === selectedFormId
        ? newFormations[Math.min(removedIndex, newFormations.length - 1)].id
        : selectedFormId;
  
    commit(newShow, newSelectedId);
  }

  function updateFormation(id: FormationId, changes: Partial<Omit<Formation, "id">>) {
    const newShow = {
      ...show,
      formations: show.formations.map(f => f.id === id ? {
        ...f,
        ...changes
      } : f)
    };
    commit(newShow, selectedFormId);
  }

  function changeCurrentFormation(change: (f: Formation) => Partial<Formation>, extra: Partial<Show> = {}) {
    if (!currentFormation) return;
    const newShow = {
      ...show,
      ...extra,
      formations: show.formations.map((f) => (f.id === currentFormation.id ? { ...f, ...change(f) } : f)),
    };
    commit(newShow, selectedFormId);
  }
  
  function addGroup() {
    const group: CascadeGroup = {
      id: show.nextGroupId,
      name: `Group ${(currentFormation?.groups.length ?? 0) + 1}`,
    };
    changeCurrentFormation((f) => ({ groups: [...f.groups, group] }), {
      nextGroupId: show.nextGroupId + 1,
    });
    setHighlightedGroupId(group.id);
  }
  
  function renameGroup(id: GroupId, name: string) {
    changeCurrentFormation((f) => ({
      groups: f.groups.map((g) => (g.id === id ? { ...g, name } : g)),
    }));
  }
  
  function deleteGroup(id: GroupId) {
    changeCurrentFormation((f) => ({
      groups: f.groups.filter((g) => g.id !== id),
      groupOf: Object.fromEntries(
        Object.entries(f.groupOf).filter(([, gid]) => gid !== id)
      ),
    }));
  }
  
  function moveGroup(from: number, to: number) {
    if (from === to) return;
    changeCurrentFormation((f) => ({ groups: moveItem(f.groups, from, to) }));
  }

  function setDancersGroup(dancerIds: DancerId[], groupId: GroupId | null) {
    changeCurrentFormation((f) => {
      const groupOf = { ...f.groupOf };
      for (const id of dancerIds) {
        if (groupId === null) delete groupOf[id];
        else groupOf[id] = groupId;
      }
      return { groupOf };
    });
  }

  function highlightGroup(id: GroupId | null) {
    setHighlightedGroupId(id);
    if (id === null || !currentFormation) return;
    const members = show.dancers
      .map((d) => d.id)
      .filter((dancerId) => currentFormation.groupOf[dancerId] === id);
    setSelectedDancerIds(members);
  }

  function renameShow(name: string) {
    commit({ ...show, name }, selectedFormId);
  }
  
  function updateShow(changes: Partial<StageSettings>) {
    const newWidth = changes.stageWidth ?? show.stageWidth;
    const newDepth = changes.stageDepth ?? show.stageDepth;
    const sx = newWidth / show.stageWidth;
    const sy = newDepth / show.stageDepth;
  
    // x can be in a wing: keep wing dancers the same distance from their stage edge
    const scaleX = (x: number) =>
      x < 0 ? x
      : x > show.stageWidth ? newWidth + (x - show.stageWidth)
      : x * sx;
  
    const formations =
      sx === 1 && sy === 1
        ? show.formations
        : show.formations.map((f) => ({
            ...f,
            positions: Object.fromEntries(
              Object.entries(f.positions).map(([id, p]) => [id, { x: scaleX(p.x), y: p.y * sy }])
            ),
          }));
  
    commit({ ...show, ...changes, formations }, selectedFormId);
  }

  function undo() {
    if (!show || history.past.length === 0) return;
    const previous = history.past[history.past.length - 1];
    const current: HistoryEntry = { show, selectedFormId };

    setHistory({
      past: history.past.slice(0, -1),
      future: [...history.future, current]
    });
    setShow(previous.show);
    selectFormation(previous.selectedFormId);
  }

  function redo() {
    if (!show || history.future.length === 0) return;
    const next = history.future[history.future.length - 1];
    const current: HistoryEntry = { show, selectedFormId };

    setHistory({
      past: [...history.past, current],
      future: history.future.slice(0, -1),
    });
    setShow(next.show);
    selectFormation(next.selectedFormId);
  }

  function togglePlay() {
    setIsPlaying(p => !p);
  }

  async function handleClose() {
    if (await saveIfDirty()) onClose();
  }

  async function saveIfDirty(): Promise<boolean> {
    const { show, path, isDirty } = latestRef.current;
    if (!isDirty || path === null) return true;
    try {
      await invoke("save_show", { show, path });
      return true;
    } catch (e) {
      console.error("Failed to save before closing:", e);
      setSaveFailed(true);
      return false;
    }
  }

  useEffect(() => {
    const unlistenPromise = getCurrentWindow().onCloseRequested(async (event) => {
      const ok = await saveIfDirty();
      if (!ok) event.preventDefault();
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;

    const timer = setTimeout(() => {
      invoke("save_show", { show, path })
        .then(() => {
          setSavedShow(show);
          setSaveFailed(false);
        })
        .catch((e) => {
          console.error("Autosave failed:", e);
          setSaveFailed(true);
        });
    }, AUTOSAVE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [show, savedShow, path]);

  useEffect(() => {
    if (!isPlaying || !show || currentIndex === -1) return;

    const current = show.formations[currentIndex];
    const delay = transitionMs + current.holdSecs * 1000;

    const timer = setTimeout(() => {
      const next = show.formations[currentIndex + 1];
      if (next) {
        setTransitionMs(next.transitionSecs * 1000);
        setSelectedFormId(next.id);
      }
      else {
        setIsPlaying(false);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [isPlaying, selectedFormId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable)
      ) {
        return;
      }

      // Keyboard shortcuts
      if (event.metaKey && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      // R flips the stage view (in both tabs)
      if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        onToggleFlip();
        return;
      }

      if (activeTab === "stage") return;

      if (event.key === "Tab" && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setIsPanelOpen((open) => !open);
        return;
      }

      if (event.metaKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        setSelectedDancerIds(show.dancers.map((d) => d.id));
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          goPrev();
          break;
        case 'ArrowRight':
          event.preventDefault();
          goNext();
          break;
        case ' ':
          event.preventDefault();
          togglePlay();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, currentIndex, selectedFormId, history, activeTab, onToggleFlip]);

  useEffect(() => {
    flushRef.current = saveIfDirty;
    return () => {
      flushRef.current = async () => true;
    };
  }, []);

  useEffect(() => {
    setRevealed(null);
    if (!isPlaying || !currentFormation || currentFormation.groups.length === 0) return;
  
    const n = currentFormation.groups.length;
    const interval = (currentFormation.holdSecs * 1000) / (n + 1);
    const timers: number[] = [];
  
    timers.push(window.setTimeout(() => setRevealed(0), transitionMs));
    for (let k = 1; k <= n; k++) {
      timers.push(window.setTimeout(() => setRevealed(k), transitionMs + k * interval));
    }
  
    return () => timers.forEach((t) => clearTimeout(t));
  }, [isPlaying, selectedFormId]);

  return (
    <div className="editor">
      <header className="editor-header">
        <div className="header-group header-left">
          <button className="icon-button" onClick={handleClose} aria-label="Back to home">←</button>
          <h1 className="show-title">
            <EditableText value={show.name} onCommit={renameShow} className="show-title-text" />
          </h1>
          <div className="tab-toggle" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === "formations"}
              className={activeTab === "formations" ? "active" : ""}
              onClick={() => setActiveTab("formations")}
            >
              Formations
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "stage"}
              className={activeTab === "stage" ? "active" : ""}
              onClick={() => setActiveTab("stage")}
            >
              Stage
            </button>
          </div>
        </div>
  
        <div className="header-group">
          <button
            className={flipped ? "icon-button active" : "icon-button"}
            onClick={onToggleFlip}
            title={flipped ? "Audience view (click for dancer view)" : "Dancer view (click for audience view)"}
            aria-label="Flip stage view"
            aria-pressed={flipped}
          >
            ⟲
          </button>
          <button
            className="icon-button"
            onClick={() => exportShow(show)}
            title="Export show…"
            aria-label="Export show"
          >
            ⤓
          </button>
          <span className={saveFailed ? "save-status save-status-error" : "save-status"}>
            {saveLabel}
          </span>
          <button
            className="icon-button"
            onClick={undo}
            disabled={history.past.length === 0}
            aria-label="Undo"
          >
            ↶
          </button>
          <button
            className="icon-button"
            onClick={redo}
            disabled={history.future.length === 0}
            aria-label="Redo"
          >
            ↷
          </button>
          <button className="button-primary" onClick={togglePlay}>
            {isPlaying ? "■ Stop" : "▶ Play"}
          </button>
        </div>
      </header>

      {activeTab === "formations" ? (
        <>
          <div className="editor-body">
            <Sidebar
              isOpen={isPanelOpen}
              onToggle={() => setIsPanelOpen((open) => !open)}
              onOpen={() => setIsPanelOpen(true)}
              width={sidebarWidth}
              onWidthChange={setSidebarWidth}
              onCollapse={() => setIsPanelOpen(false)}
              tab={sidebarTab}
              onTabChange={setSidebarTab}
            >
              {sidebarTab === "dancers" ? (
                <DancerList
                  show={show}
                  groups={currentFormation?.groups ?? []}
                  groupOf={currentFormation?.groupOf ?? {}}
                  onSetGroup={(id, groupId) => setDancersGroup([id], groupId)}
                  selectedDancerIds={selectedDancerIds}
                  onSelectDancers={setSelectedDancerIds}
                  onUpdate={updateDancer}
                  onRemove={removeDancer}
                  onAdd={addDancer}
                />
              ) : (
                <CascadePanel
                  formation={currentFormation}
                  highlightedId={activeGroupId}
                  onHighlight={highlightGroup}
                  onAdd={addGroup}
                  onRename={renameGroup}
                  onDelete={deleteGroup}
                  onMove={moveGroup}
                />
              )}
            </Sidebar>
          
            <div className="stage-area" ref={stageRef}>
              {selectedFormId !== null && stageSize.width > 0 && stageSize.height > 0 && (
                <StageCanvas
                  show={show}
                  formationId={selectedFormId}
                  width={stageSize.width}
                  height={stageSize.height}
                  transitionMs={transitionMs}
                  selectedDancerIds={selectedDancerIds}
                  onSelectDancers={setSelectedDancerIds}
                  onMoveDancers={moveDancers}
                  onRemoveDancer={removeDancer}
                  onUpdateDancer={updateDancer}
                  flipped={flipped}
                  isPlaying={isPlaying}
                  groups={currentFormation?.groups ?? []}
                  onSetGroup={setDancersGroup}
                  litGroupIds={litGroupIds}
                />
              )}
            </div>
          </div>
      
          <div className="formation-strip">
            <FormationStrip
              show={show}
              selectedFormId={selectedFormId}
              onSelect={(id) => selectFormation(id)}
              onAppend={appendFormation}
              onInsert={insertFormation}
              onRemove={removeFormation}
              onUpdate={updateFormation}
              onMove={moveFormation}
              flipped={flipped}
            />
          </div>
        </>
      ): (
        <div className="editor-body">
          <StageSettingsPanel show={show} onChange={updateShow} />
          <div className="stage-area">
            <StageView show={show} flipped={flipped} />
          </div>
        </div>
      )}
    </div>
  );
}

export default Editor;