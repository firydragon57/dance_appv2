import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Show, Formation, FormationId, DancerId, Position } from "./types";
import StageCanvas from "./StageCanvas";
import { wingSlotPosition } from "./stage";
import NumberField from "./NumberField";
import { DEFAULT_DANCER_COLOR, DEFAULT_DANCER_NAME, DEFAULT_HOLD_SECS, DEFAULT_TRANSITION_SECS } from "./defaults";

const ARROW_TRANSITION_MS = 300;
const AUTOSAVE_DELAY_MS = 1000;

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
};

function Editor({ initialShow, path, onClose}: EditorProps) {
  const [show, setShow] = useState<Show>(initialShow);
  const [selectedFormId, setSelectedFormId] = useState<FormationId | null>(
    initialShow.formations[0]?.id ?? null
  );
  const [history, setHistory] = useState<UndoHistory>({ past: [], future: [] });
  const [transitionMs, setTransitionMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [savedShow, setSavedShow] = useState<Show>(initialShow);
  const [saveFailed, setSaveFailed] = useState(false);

  const isDirty = path !== null && show !== savedShow;
  const saveLabel = saveFailed ? "Couldn't save" : isDirty ? "Saving..." : "Saved";

  const currentIndex = show ? show.formations.findIndex(form => form.id === selectedFormId) : -1;
  const selectedFormation = show && currentIndex !== -1 ? show.formations[currentIndex] : null;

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

  function removeDancer(dancerId: DancerId) {
    const newShow = {
      ...show,
      dancers: show.dancers.filter(d => d.id !== dancerId),
      formations: show.formations.map(f => {
        const positions = { ...f.positions };
        delete positions[dancerId];
        return { ...f, positions };
      })
    };

    commit(newShow, selectedFormId);
  }

  function moveDancer(dancerId: DancerId, pos: Position) {
    const newShow = {
      ...show,
      formations: show.formations.map(f => f.id === selectedFormId ? {
        ...f,
        positions: { ...f.positions, [dancerId]: pos },
      } : f),
    };
    commit(newShow, selectedFormId);
  }

  function addFormation() {
    if (!show || currentIndex === -1) return;
    const current = show.formations[currentIndex];

    const formationCopy: Formation = {
      id: show.nextFormationId,
      name: `Formation ${show.nextFormationId}`,
      positions: { ...current.positions },
      transitionSecs: DEFAULT_TRANSITION_SECS,
      holdSecs: DEFAULT_HOLD_SECS,
    };

    const newFormations = [...show.formations.slice(0, currentIndex + 1), formationCopy, ...show.formations.slice(currentIndex + 1)];
    const newShow = { ...show, formations: newFormations, nextFormationId: show.nextFormationId + 1 };

    commit(newShow, formationCopy.id);
  }

  function removeFormation() {
    if (!show || currentIndex === -1 || show.formations.length <= 1) return;
    const newFormations = show.formations.filter(f => f.id !== selectedFormId);
    const newIndex = Math.min(currentIndex, newFormations.length - 1);
    const newShow = { ...show, formations: newFormations };

    commit(newShow, newFormations[newIndex].id);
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
    try {
      if (isDirty) {
        await invoke("save_show", { show, path });
      }
      onClose();
    } catch (e) {
      console.error("Failed to save before closing:", e);
      setSaveFailed(true);
    }
  }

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
  }, [show, currentIndex, selectedFormId, history]);

  return (
    <main className="container">
      <button onClick={handleClose}>← Home</button>
      <span className="save-status">{saveLabel}</span>
      {show && show.formations.map(f => (
        <button
          key={f.id}
          onClick={() => selectFormation(f.id)}
          disabled={f.id === selectedFormId}
        >
          {f.name}
        </button>
      ))}
      <button onClick={addFormation} disabled={!show || currentIndex === -1}>Add Formation</button>
      <button onClick={removeFormation} disabled={!show || currentIndex === -1 || show.formations.length <= 1}>Remove Formation</button>
      <button onClick={undo} disabled={history.past.length === 0}>Undo</button>
      <button onClick={redo} disabled={history.future.length === 0}>Redo</button>
      <button onClick={addDancer} disabled={!show}>Add dancer</button>
      <button onClick={togglePlay} disabled={!show}>
        {isPlaying ? "Stop" : "Play"}
      </button>
      {selectedFormation && (
        <>
          <label>
            Transition (s)
            <NumberField
              key={`t-${selectedFormation.id}`}
              value={selectedFormation.transitionSecs}
              onCommit={(v) => updateFormation(selectedFormation.id, { transitionSecs: v })}
            />
          </label>
          <label>
            Hold (s)
            <NumberField
              key={`h-${selectedFormation.id}`}
              value={selectedFormation.holdSecs}
              onCommit={(v) => updateFormation(selectedFormation.id, { holdSecs: v })}
            />
          </label>
        </>
      )}
      {show && selectedFormId !== null && <StageCanvas show={show} formationId={selectedFormId} width={900} height={500} onMoveDancer={moveDancer} onRemoveDancer={removeDancer} transitionMs={transitionMs}/>}
    </main>
  );
}

export default Editor;