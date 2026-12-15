import type { Show, OpenDoc } from "./types";
import { DEFAULT_TRANSITION_SECS, DEFAULT_HOLD_SECS } from "./defaults";

type HomeProps = {
  onOpen: (doc: OpenDoc) => void;
};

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
  return (
    <main className="container">
      <button onClick={() => onOpen({ show: testShow, path: null })}>
        New test show
      </button>
    </main>
  )
}

export default Home;