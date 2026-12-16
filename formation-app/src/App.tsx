import { useState } from "react";
import type { OpenDoc } from "./model/types";
import Home from "./home/Home";
import Editor from "./editor/Editor";
import "./styles/theme.css";

function App() {
  const [openDoc, setOpenDoc] = useState<OpenDoc | null>(null);
  const [openCount, setOpenCount] = useState(0);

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
    />
  ) : (
    <Home onOpen={open} />
  )
}

export default App;