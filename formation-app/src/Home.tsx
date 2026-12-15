import type { OpenDoc, ShowEntry, Show } from "./types";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import StagePreview from "./StagePreview";
import NewShowForm, { type NewShowValues } from "./NewShowForm";
import "./Home.css";
import { createShow, untitledName } from "./newShow";

type HomeProps = {
  onOpen: (doc: OpenDoc) => void;
};

function Home({ onOpen }: HomeProps) {
  const [entries, setEntries] = useState<ShowEntry[] | null>(null);
  const [showForm, setShowForm] = useState(false);

  function refresh() {
    invoke<ShowEntry[]>("list_shows")
      .then(setEntries)
      .catch(e => console.error("Failed to list shows:", e));
  }
  
  useEffect(() => {
    refresh();
  }, []);
  
  async function createNewShow(values: NewShowValues) {
    try {
      const name = values.name.trim() || untitledName(
        (entries ?? []).map(e => e.show.name)
      );
      const show = createShow(name, values.stageWidth, values.stageDepth, values.dancerCount);
      const path = await saveToLibrary(show);

      setShowForm(false);
      onOpen({ show, path });
    } catch (e) {
      console.error("Failed to create show: ", e);
    }
  }

  async function saveToLibrary(show: Show): Promise<string> {
    const dir = await invoke<string>("library_dir");
    const path = `${dir}/${crypto.randomUUID()}.fmn`;
    await invoke("save_show", { show, path });
    return path;
  }

  async function importShow() {
    try {
      const picked = await open({
        multiple: false,
        filters: [{ name: "Formation show", extensions: ["fmn"] }],
      });

      if (picked === null) return;

      const show = await invoke<Show>("load_show", { path: picked });
      const path = await saveToLibrary(show);
      onOpen({ show, path });
    } catch (e) {
      console.error("Failed to import show: ", e);
    }
  }
  
  return (
    <main className="container">
      {entries === null ? (
        <p>Loading...</p>
      ) : (
        <>
          <button onClick={importShow}>Open other…</button>
          {entries.length === 0 && <p>No shows yet. Create one to get started.</p>}

          <div className="show-grid">
            <button className="show-card new-card" onClick={() => setShowForm(true)}>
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
          {showForm && (
            <NewShowForm onCreate={createNewShow} onCancel={() => setShowForm(false)} />
          )}
        </>
      )}
    </main>
  );
}

export default Home;