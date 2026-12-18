import type { OpenDoc, ShowEntry, Show } from "../model/types";
import { open, confirm } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import StagePreview from "./StagePreview";
import NewShowForm, { type NewShowValues } from "./NewShowForm";
import "./Home.css";
import { createShow, untitledName } from "../model/newShow";
import { exportShow } from "../model/exportShow";
import RenameField from "../components/RenameField";
import logo from "../assets/nakhraas-03.png"

const APP_NAME = "Nakhraas Forms";
const APP_VERSION = "0.2.0";

type HomeProps = {
  onOpen: (doc: OpenDoc) => void;
};

function Home({ onOpen }: HomeProps) {
  const [entries, setEntries] = useState<ShowEntry[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [menuPath, setMenuPath] = useState<string | null>(null); // which card's menu is open
  const [renamingPath, setRenamingPath] = useState<string | null>(null); // which card is being renamed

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
      const show = createShow({ ...values, name });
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

  async function renameShow(entry: ShowEntry, name: string) {
    try {
      await invoke("save_show", { show: { ...entry.show, name }, path: entry.path });
      setRenamingPath(null);
      refresh();
    } catch (e) {
      console.error("Failed to rename show:", e);
    }
  }

  async function deleteShow(entry: ShowEntry) {
    try {
      const ok = await confirm(
        `Delete "${entry.show.name}"? This can't be undone.`,
        { title: "Delete show", kind: "warning" }
      );
      if (!ok) return;
  
      await invoke("delete_show", { path: entry.path });
      refresh();
    } catch (e) {
      console.error("Failed to delete show:", e);
    }
  }

  useEffect(() => {
    if (menuPath === null) return;
    const close = () => setMenuPath(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuPath]);
  
  return (
    <div className="home">
      <header className="home-header">
        <div className="page-width home-header-inner">
          <div className="home-brand">
              <img src={logo} alt="Northeastern Nakhraas logo" className="home-logo" />
              <h1 className="app-title">{APP_NAME}</h1>
            </div>
          <button onClick={importShow}>Open other...</button>
        </div>
      </header>
      <main className="home-main">
        <div className="page-width">
          {entries === null ? (
            <p className="home-message">Loading...</p>
          ) : (
            <>
              {entries.length === 0 && <p className="home-message">No shows yet. Create one to get started.</p>}
    
              <div className="show-grid">
                <button className="show-card new-card" onClick={() => setShowForm(true)}>
                  <div className="card-preview">+</div>
                  <div className="card-info">
                    <div className="card-name">New show</div>
                    <div className="card-date">Blank show</div>
                  </div>
                </button>
    
                {entries.map(entry => (
                  <div className="card-wrapper" key={entry.path}>
                    <button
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
                    <button
                      className="card-edit"
                      aria-label={`Edit ${entry.show.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuPath((p) => (p === entry.path ? null : entry.path));
                      }}
                    >
                      ✎
                    </button>
                    {menuPath === entry.path && (
                      <div className="card-menu" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            setMenuPath(null);
                            setRenamingPath(entry.path);
                          }}
                        >
                          Rename
                        </button>
                        <button
                          onClick={() => {
                            setMenuPath(null);
                            exportShow(entry.show);
                          }}
                        >
                          Export…
                        </button>
                        <button
                          className="danger"
                          onClick={() => {
                            setMenuPath(null);
                            deleteShow(entry);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                    {renamingPath === entry.path && (
                      <RenameField
                        initial={entry.show.name}
                        onCommit={(name) => renameShow(entry, name)}
                        onCancel={() => setRenamingPath(null)}
                      />
                    )}
                  </div>
                ))}
              </div>
              {showForm && (
                <NewShowForm onCreate={createNewShow} onCancel={() => setShowForm(false)} />
              )}
            </>
          )}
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