mod models;

use models::Show;
use std::path::{Path, PathBuf};
use tauri::{Manager, Emitter, RunEvent};
use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
use serde::Serialize;
use std::time::UNIX_EPOCH;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ShowEntry {
    path: String,
    modified_ms: u64,
    show: Show,
}

#[tauri::command]
fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn save_show(show: Show, path: String) -> Result<(), String> {
    let json_str = serde_json::to_string_pretty(&show).map_err(|e| e.to_string())?;
    std::fs::write(path, json_str).map_err(|e| e.to_string())?;
    Ok(())
}

fn read_show(path: &Path) -> Result<Show, String> {
    let content = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str(&content).map_err(|e| e.to_string())
}

#[tauri::command]
fn load_show(path: String) -> Result<Show, String> {
    read_show(Path::new(&path))
}

// Returns the library folder, creating it if it doesn't exist yet
fn library_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("Shows");

    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

#[tauri::command]
fn library_dir(app: tauri::AppHandle) -> Result<String, String> {
    let dir = library_path(&app)?;
    Ok(dir.to_string_lossy().into_owned())
}

#[tauri::command]
fn list_shows(app: tauri::AppHandle) -> Result<Vec<ShowEntry>, String> {
    let dir = library_path(&app)?;
    let mut entries = Vec::new();

    for entry in std::fs::read_dir(&dir).map_err(|e| e.to_string())? {
        // Skip anything we can't read
        let Ok(entry) = entry else { continue };
        let path = entry.path();

        // Only .fmn files
        if path.extension().and_then(|ext| ext.to_str()) != Some("fmn") {
            continue;
        }

        // Skip currupted files
        let Ok(show) = read_show(&path) else { continue };

        let modified_ms = entry
            .metadata()
            .ok()
            .and_then(|m| m.modified().ok())
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        entries.push(ShowEntry {
            path: path.to_string_lossy().into_owned(),
            modified_ms,
            show
        });
    }

    // Newest first
    entries.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms));
    Ok(entries)
}

#[tauri::command]
fn delete_show(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let library = library_path(&app)?
        .canonicalize()
        .map_err(|e| e.to_string())?;
    let target = Path::new(&path)
        .canonicalize()
        .map_err(|e| e.to_string())?;

    // only delete .fmn files that sit int he library
    let in_library = target.parent() == Some(library.as_path());
    let is_show = target.extension().and_then(|e| e.to_str()) == Some("fmn");
    if !in_library || !is_show {
        return Err("Refusing to delete a file outside the show library".into());
    }
    std::fs::remove_file(&target).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .menu(|app| {
            let quit = MenuItemBuilder::with_id("quit", "Quit Nakhraas Forms")
                .accelerator("CmdOrCtrl+Q")
                .build(app)?;

            let app_menu = SubmenuBuilder::new(app, "Nakhraas Forms")
                .about(None)
                .separator()
                .hide()
                .hide_others()
                .show_all()
                .separator()
                .item(&quit)
                .build()?;

            let edit_menu = SubmenuBuilder::new(app, "Edit")
                .undo()
                .redo()
                .separator()
                .cut()
                .copy()
                .paste()
                .select_all()
                .build()?;

            let window_menu = SubmenuBuilder::new(app, "Window")
                .minimize()
                .close_window()
                .build()?;

            MenuBuilder::new(app)
                .items(&[&app_menu, &edit_menu, &window_menu])
                .build()
        })
        .on_menu_event(|app, event| {
            if event.id() == "quit" {
                if app.webview_windows().is_empty() {
                    app.exit(0);
                } else {
                    let _ = app.emit("quit-requested", ());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![save_show, load_show, library_dir, list_shows, delete_show, quit_app])
        .build(tauri::generate_context!())
        .expect("error while running tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::ExitRequested { code, api, .. } = event {
            // A user/system quit (Cmd+Q) while a window is open:
            // stop it, and let the page save first
            if code.is_none() && !app_handle.webview_windows().is_empty() {
                api.prevent_exit();
                let _ = app_handle.emit("quit-requested", ());
            }
        }
    });
}
