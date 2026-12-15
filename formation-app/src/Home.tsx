import type { Show, OpenDoc, ShowEntry } from "./types";
import { DEFAULT_TRANSITION_SECS, DEFAULT_HOLD_SECS } from "./defaults";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import StagePreview from "./StagePreview";
import "./Home.css";

type HomeProps = {
  onOpen: (doc: OpenDoc) => void;
};

const testShow: Show = {
  version: 1,
  name: "Test Show",
  stageWidth: 40,   // feet
  stageDepth: 25,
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
      transitionSecs: DEFAULT_TRANSITION_SECS,
      holdSecs: DEFAULT_HOLD_SECS,
    },
    {
      id: 2,
      name: "Diagonal",
      positions: {
        1: { x: 5, y: 15 },
        2: { x: 25, y: 5 },
      },
      transitionSecs: DEFAULT_TRANSITION_SECS,
      holdSecs: DEFAULT_HOLD_SECS,
    },
  ],
  nextDancerId: 3,
  nextFormationId: 3,
};

function Home({ onOpen }: HomeProps) {
  const [entries, setEntries] = useState<ShowEntry[] | null>(null);

  function refresh() {
    invoke<ShowEntry[]>("list_shows")
      .then(setEntries)
      .catch(e => console.error("Failed to list shows:", e));
  }
  
  useEffect(() => {
    refresh();
  }, []);

  async function addTestShow() {
    try {
      const dir = await invoke<string>("library_dir");
      await invoke("save_show", { show: testShow, path: `${dir}/Test Show.fmn` });
      refresh();
    } catch (e) {
      console.error("Failed to add test show:", e);
    }
  }
  
  return (
    <main className="container">
      {entries === null ? (
        <p>Loading...</p>
      ) : (
        <>
          {entries.length === 0 && <p>No shows yet. Create one to get started.</p>}

          <div className="show-grid">
            <button className="show-card new-card" onClick={addTestShow}>
              <div className="card-preview">+</div>
              <div className="card-name">New show</div>
            </button>

            {entries.map(entry => (
              <button
                key={entry.path}
                className="show-card"
                onClick={() => onOpen({ show: entry.show, path: entry.path })}
              >
                <div className="card-preview">
                  <StagePreview show={entry.show} />
                </div>
                <div className="card-name">{entry.show.name}</div>
                <div className="card-date">
                  {new Date(entry.modifiedMs).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default Home;