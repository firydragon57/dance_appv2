import { useState, useEffect } from "react";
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
    />
  ) : (
    <Home onOpen={open} />
  )
}

export default App;