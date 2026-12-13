import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Show, FormationId, DancerId, Position } from "./types";
import StageCanvas from "./StageCanvas";
import "./App.css";

const testShow: Show = {
  version: 1,
  name: "Test Show",
  stageWidth: 30,   // feet
  stageDepth: 20,
  dancers: [
    { id: 1, name: "Priya", color: "#e63946" },
    { id: 2, name: "Arjun", color: "#457b9d" },
  ],
  formations: [
    {
      id: 1,
      name: "Opening",
      positions: {
        1: { x: 10, y: 10 },
        2: { x: 20, y: 10 },
      },
    },
    {
      id: 2,
      name: "Diagonal",
      positions: {
        1: { x: 5, y: 15 },
        2: { x: 25, y: 5 },
      },
    },
  ],
  nextDancerId: 3,
  nextFormationId: 3,
};
const path = "/tmp/test-show.json";

function App() {
  const [show, setShow] = useState<Show | null>(null);
  const [selectedFormId, setSelectedFormId] = useState<FormationId | null>(null);

  const currentIndex = show ? show.formations.findIndex(form => form.id === selectedFormId) : -1;

  async function load() {
    try {
      const loaded = await invoke<Show>("load_show", { path });
      setShow(loaded);
      setSelectedFormId(loaded.formations[0]?.id ?? null);
    } catch (e) {
      console.error("Failed to load show: ", e);
    }
  }

  async function save() {
    try {
      if (!show) return;
      await invoke("save_show", { show, path });
    } catch (e) {
      console.error("Failed to save show: ", e);
    }
  }

  function goPrev() {
    if (!show) return;
    const targetIndex = currentIndex - 1;
    if (targetIndex < 0) return;
    setSelectedFormId(show.formations[targetIndex].id);
  }

  function goNext() {
    if (!show) return;
    const targetIndex = currentIndex + 1;
    if (targetIndex >= show.formations.length) return;
    setSelectedFormId(show.formations[targetIndex].id);
  }

  function moveDancer(dancerId: DancerId, pos: Position) {
    setShow(prev => {
      if (!prev) return prev;

      return {
        ...prev,
        formations: prev.formations.map(f => f.id === selectedFormId ? {
          ...f,
          positions: { ...f.positions, [dancerId]: pos},
        } : f),
      }
    })
  }

  function addFormation() {
    if (!show || currentIndex === -1) return;
    const current = show.formations[currentIndex];
    
    const formationCopy = {
      id: show.nextFormationId,
      name: `Formation ${show.nextFormationId}`,
      positions: { ...current.positions }
    }

    const newFormations = [...show.formations.slice(0, currentIndex + 1), formationCopy, ...show.formations.slice(currentIndex + 1)];
    
    setShow({ ...show, formations: newFormations, nextFormationId: show.nextFormationId + 1 })
    setSelectedFormId(formationCopy.id);
  }

  function removeFormation() {
    if (!show || currentIndex === -1 || show.formations.length <= 1) return;
    const newFormations = show.formations.filter(f => f.id !== selectedFormId);
    const newIndex = Math.min(currentIndex, newFormations.length - 1);

    setShow({ ...show, formations: newFormations });
    setSelectedFormId(newFormations[newIndex].id);
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable)
      ) {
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
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, currentIndex]);
  
  return (
    <main className="container">
      <button className="save-button" onClick={save}>Save</button>
      <button className="load-button" onClick={load}>Load</button>
      <button onClick={() => { setShow(testShow); setSelectedFormId(testShow.formations[0].id); }}>
        New test show
      </button>
      <button onClick={goPrev} disabled={currentIndex <= 0}>Prev</button>
      {show && show.formations.map(f => (
        <button
          key={f.id}
          onClick={() => setSelectedFormId(f.id)}
          disabled={f.id === selectedFormId}
        >
          {f.name}
        </button>
      ))}
      <button onClick={goNext} disabled={!show || currentIndex >= show.formations.length - 1}>Next</button>
      <button onClick={addFormation} disabled={!show || currentIndex === -1}>Add Formation</button>
      <button onClick={removeFormation} disabled={!show || currentIndex === -1 || show.formations.length <= 1}>Remove Formation</button>
      {show && selectedFormId !== null && <StageCanvas show={show} formationId={selectedFormId} width={900} height={500} onMoveDancer={moveDancer} />}
    </main>
  );
}

export default App;
