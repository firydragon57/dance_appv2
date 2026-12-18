import { invoke } from "@tauri-apps/api/core";
import { save, message } from "@tauri-apps/plugin-dialog";
import { downloadDir, join } from "@tauri-apps/api/path";
import type { Show } from "./types";

// Characters macOS and other systems don't allow (or handle badly) in file names
function safeFileName(name: string): string {
  const cleaned = name.replace(/[/\\:*?"<>|]/g, "-").trim();
  return cleaned === "" ? "Untitled show" : cleaned;
}

export async function exportShow(show: Show): Promise<void> {
  try {
    const defaultPath = await join(await downloadDir(), `${safeFileName(show.name)}.fmn`);
    const path = await save({
      defaultPath,
      filters: [{ name: "Formation show", extensions: ["fmn"] }],
    });
    if (!path) return;   // cancelled
    await invoke("save_show", { show, path });
  } catch (e) {
    console.error("Export failed:", e);
    await message(`Couldn't export the show.\n\n${e}`, { title: "Export failed", kind: "error" });
  }
}