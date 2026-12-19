# Nakhraas Forms

A desktop app for designing and rehearsing dance formations, built for **Northeastern Nakhraas** (garba-raas). Choreographers lay out dancers on a scaled stage, build a show as a sequence of formations, and play it back with timed transitions.

Built with **Tauri 2** (Rust) and **React + TypeScript**, with the stage drawn using **Konva**. macOS first.

---

## Features

**Shows and the library**
- Home screen with preview cards for every show, newest first
- Create shows with a stage size, dancer count, and grid sections
- Rename, delete, export (`.fmn`), and import shows
- Autosave, plus saving on leaving a show, closing the window, or quitting

**The stage**
- Stage drawn to scale in feet, with wings on both sides
- Grid of sections and faint subsections, with Frontstage and Backstage labels
- Flip between the dancers' view and the audience's view (180° rotation), remembered across launches
- **Stage** tab to change the stage size and grid, with dimension markers (resizing scales every formation to fit)

**Dancers**
- Drag dancers freely, or hold **Shift** to snap to the grid
- Multi-select with Cmd/Shift-click, Shift-click ranges in the list, box select, and Cmd+A
- Group drag that keeps the formation's shape at the stage edges
- Rotate a selection around its center with an interactive handle, and mirror in place or across center stage
- Rename, recolor (six presets), and delete from the sidebar or the stage's right-click menu
- Travel paths from the previous formation for selected dancers, with a ghost of where they started

**Formations and playback**
- Formation strip with previews, hold times, and transition times between cards
- Add, insert, rename, remove, and drag to reorder formations
- Playback with eased transitions, and arrow-key stepping
- Undo and redo for every edit

**Cascades**
- Named, ordered groups per formation, with one group per dancer
- Assign dancers from the dancer list or the stage's right-click menu
- Click a group to highlight and select its members
- During playback, everyone dims after the transition, then each group lights up in order across the hold

---

## Installing (for team members)

Download the latest `.dmg` and follow these steps. The app isn't signed with an Apple developer certificate yet, so macOS asks you to approve it once.

1. Open the `.dmg` and drag **Nakhraas Forms** into **Applications**. Don't open it from inside the `.dmg` window.
2. Open the app from Applications. When macOS says it can't verify the developer, click **Done**.
3. Open **System Settings → Privacy & Security**, scroll to **Security**, and click **Open Anyway** next to the message about Nakhraas Forms.
4. Enter your password if asked, and confirm.

If macOS says the app **"is damaged and can't be opened,"** it isn't actually damaged. Run this once in Terminal, then open it again:

```bash
xattr -cr "/Applications/Nakhraas Forms.app"
```

Installing a newer version: drag it into Applications and choose **Replace**. Your shows are stored separately and are kept.

The default build runs on Apple Silicon Macs (M1 and later). Intel Macs need the universal build (see [Building](#building-a-release)).

---

## Keyboard and mouse

| Action | Shortcut |
|---|---|
| Previous / next formation | ← / → |
| Play / stop | Space |
| Undo / redo | Cmd+Z / Shift+Cmd+Z |
| Select all dancers | Cmd+A |
| Flip dancer / audience view | R |
| Show / hide the sidebar | Tab |
| Add or remove a dancer from the selection | Cmd-click or Shift-click |
| Select a range in the dancer list | Shift-click |
| Box select (add to selection) | Drag on empty stage (with Shift or Cmd) |
| Snap to the grid while dragging | Hold Shift |
| Snap rotation to 15° steps | Hold Shift while rotating |
| Rename a dancer, group, or show | Double-click its name |
| Rotate, mirror, or assign a group | Right-click with 2+ dancers selected |
| Cancel a menu, rename, or rotation | Escape |

---

## Development

### Prerequisites

- **macOS** with the Xcode Command Line Tools (`xcode-select --install`)
- **Node.js** (LTS) and npm
- **Rust** (stable), installed with [rustup](https://rustup.rs)

### Getting started

```bash
npm install
npm run tauri dev
```

This starts the Vite dev server and opens the app with hot reloading. Frontend changes appear immediately; changes to the Rust code or `src-tauri/capabilities/` need a restart.

Right-click anywhere and choose **Inspect Element** for the web inspector (development builds only).

### Tests

The model's pure functions are covered with [Vitest](https://vitest.dev):

```bash
npm test
```

Tests live next to the modules they test (`src/model/*.test.ts`) and rerun on save. Press `q` to quit.

### Building a release

```bash
npm run tauri build
```

The `.dmg` is written to `src-tauri/target/release/bundle/dmg/`.

For a universal build that also runs on Intel Macs:

```bash
rustup target add x86_64-apple-darwin aarch64-apple-darwin
npm run tauri build -- --target universal-apple-darwin
```

The output goes to `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`.

**Release checklist**
1. Bump `version` in `src-tauri/tauri.conf.json` and `APP_VERSION` in `src/home/Home.tsx`.
2. Run `npm test`.
3. Build, install from the `.dmg`, and check that shows load, edits autosave, and Cmd+Q saves.
4. Commit, and tag the release: `git tag v0.2.0`.
5. Copy the `.dmg` out of `target/` before sharing it, since the next build replaces it.

### App icon

The icon set in `src-tauri/icons/` is generated from `icon-1024.png` in the project root (a 1024 × 1024 PNG). To regenerate it:

```bash
npm run tauri icon icon-1024.png
```

---

## Project structure

```
formation-app/
├── src/                      React + TypeScript frontend
│   ├── model/                Pure logic (no React), with tests
│   │   ├── types.ts          Data model, mirrored from Rust
│   │   ├── stage.ts          Coordinates, views, flip, grid lines, snapping
│   │   ├── transform.ts      Centroid, rotation, mirroring
│   │   ├── paths.ts          Previous-formation lookups for travel paths
│   │   ├── selection.ts      Toggle and range selection
│   │   ├── array.ts          moveItem and drag-slot helpers
│   │   ├── newShow.ts        New shows and "Untitled show N" names
│   │   ├── exportShow.ts     Exporting a show to a .fmn file
│   │   └── defaults.ts       Default values and color presets
│   ├── home/                 Home screen, show cards, new-show form
│   ├── editor/               Editor, stage canvas, strip, sidebar, panels
│   ├── components/           Shared pieces (context menu, inline editing, fields)
│   ├── hooks/                useElementSize
│   ├── styles/               theme.css (colors and base styles)
│   └── assets/               Team logo
├── src-tauri/
│   ├── src/lib.rs            Tauri commands, app menu, and quit handling
│   ├── src/models.rs         Show data model (serde)
│   ├── capabilities/         Permissions granted to the frontend
│   ├── icons/                Generated app icons
│   └── tauri.conf.json       App name, version, identifier, bundling
└── icon-1024.png             Source image for the app icon
```

---

## How it works

### Data model

A **show** holds the stage size and grid, the list of **dancers** (id, name, color), and an ordered list of **formations**. Each formation stores:

- `positions`: each dancer's position in **feet**, keyed by dancer id (a missing entry means the dancer isn't placed)
- `transitionSecs`: how long it takes to move **into** this formation
- `holdSecs`: how long the formation holds
- `groups` and `groupOf`: the cascade groups, in order, and each dancer's group

Coordinates are in stage feet: `x = 0` is stage left, `y = 0` is frontstage. Negative `x`, and `x` beyond the stage width, are the wings. The data never depends on how the stage is drawn: flipping the view only changes the conversion between feet and pixels (`stageToPixels` / `pixelsToStage`).

The Rust model (`models.rs`) and the TypeScript types (`types.ts`) mirror each other. Fields added after the first version use `#[serde(default)]`, so older show files still open.

### Files and storage

Shows are saved as pretty-printed JSON with the `.fmn` extension, one file per show, named by UUID, in the app data folder:

```
~/Library/Application Support/<identifier>/Shows/
```

The folder is derived from the app's `identifier` in `tauri.conf.json`. **Changing the identifier points the app at a new, empty library,** so keep it fixed once people are using the app.

Exported `.fmn` files are the same format, so **Open other…** on the home screen imports them by copying them into the library.

The flip setting is stored in `localStorage`.

### Editing, undo, and saving

Every edit builds a new show object (nothing is modified in place) and goes through one `commit` function, which records the previous state for undo. Undo and redo swap whole snapshots, capped at 100 steps.

Autosave writes the show one second after the last edit. Going home, closing the window, and quitting (through a custom Quit menu item and Rust's `ExitRequested` event) all save any pending change first, and stay open with "Couldn't save" if the save fails.

---

## Roadmap

- Curved travel paths, with draggable control points and constant-speed playback along the curve
- Signing and notarization with an Apple Developer ID, removing the install warnings
- A custom app font
- Fading the cascade reveal instead of switching instantly
- A mobile companion, such as a read-only viewer for dancers at rehearsal

---

Made for Northeastern Nakhraas.
