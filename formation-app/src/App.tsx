import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { OpenDoc } from "./model/types";
import Home from "./home/Home";
import Editor from "./editor/Editor";
import "./styles/theme.css";

const FLIP_STORAGE_KEY = "stageFlipped";

function App() {
  const [openDoc, setOpenDoc] = useState<OpenDoc | null>(null);
  const [openCount, setOpenCount] = useState(0);
  const [flipped, setFlipped] = useState(() => {
    try {
      return localStorage.getItem(FLIP_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const flushRef = useRef<() => Promise<boolean>>(async () => true);
  
  useEffect(() => {
    const unlistenPromise = listen("quit-requested", async () => {
      if (await flushRef.current()) {
        await invoke("quit_app");
      }
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);
  
  useEffect(() => {
    try {
      localStorage.setItem(FLIP_STORAGE_KEY, String(flipped));
    } catch {
      // storage unavailable: the setting just won't persist
    }
  }, [flipped]);

  function open(doc: OpenDoc) {
    setOpenDoc(doc);
    setOpenCount(c => c + 1);
  }

  return openDoc ? (
    <Editor
      key={openCount}
      initialShow={openDoc.show}
      path={openDoc.path}
      onClose={() => setOpenDoc(null)}
      flipped={flipped}
      onToggleFlip={() => setFlipped((f) => !f)}
      flushRef={flushRef}
    />
  ) : (
    <Home onOpen={open} />
  )
}

export default App;