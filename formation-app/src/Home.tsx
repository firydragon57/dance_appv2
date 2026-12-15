import type { OpenDoc, ShowEntry, Show } from "./types";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import StagePreview from "./StagePreview";
import NewShowForm, { type NewShowValues } from "./NewShowForm";
import "./Home.css";
import { createShow, untitledName } from "./newShow";

const APP_NAME = "Nakhraas Forms";
const APP_VERSION = "0.1";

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
    <div className="home">
      <header className="home-header">
        <div className="page-width home-header-inner">
          <h1 className="app=title">{APP_NAME}</h1>
          <button onClick={importShow}>Open other...</button>
        </div>
      </header>
      <main className="home-main">
        <div className="page-width">
          <div className="home-content">
            {entries === null ? (
              <p>Loading...</p>
            ) : (
              <>
                {entries.length === 0 && <p>No shows yet. Create one to get started.</p>}
      
                <div className="show-grid">
                  <button className="show-card new-card" onClick={() => setShowForm(true)}>
                    <div className="card-preview">+</div>
                    <div className="card-info">
                      <div className="card-name">New show</div>
                      <div className="card-date">Blank show</div>
                    </div>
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
                      <div className="card-info">
                        <div className="card-name">{entry.show.name}</div>
                        <div className="card-date">
                          {new Date(entry.modifiedMs).toLocaleString()}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                {showForm && (
                  <NewShowForm onCreate={createNewShow} onCancel={() => setShowForm(false)} />
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <footer className="home-footer">
        <div className="page-width">
          Made for Northeastern Nakhraas · v{APP_VERSION}
        </div>
      </footer>
    </div>
  );
}

export default Home;