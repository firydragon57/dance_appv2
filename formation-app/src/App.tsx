import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Show } from "./types";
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
      name: "Opening",
      positions: {
        1: { x: 10, y: 10 },
        2: { x: 20, y: 10 },
      },
    },
    {
      name: "Diagonal",
      positions: {
        1: { x: 5, y: 15 },
        2: { x: 25, y: 5 },
      },
    },
  ],
  nextDancerId: 3,
};
const path = "/tmp/test-show.json";

function App() {
  const [show, setShow] = useState<Show | null>(null);

  async function load() {
    try {
      setShow(await invoke<Show>("load_show", { path }));
    } catch (e) {
      console.error("Failed to load show: ", e);
    }
  }

  async function save() {
    try {
      await invoke("save_show", { show: testShow, path });
    } catch (e) {
      console.error("Failed to save show: ", e);
    }
  }
  
  return (
    <main className="container">
      <button className="save-button" onClick={save}>Save</button>
      <button className="load-button" onClick={load}>Load</button>
      <pre>{JSON.stringify(show, null, 2)}</pre>
      {show && <StageCanvas show={show} formationIndex={0} width={900} height={500} />}
    </main>
  );
}

export default App;
