mod models;
use models::Show;

#[tauri::command]
fn save_show(show: Show, path: String) -> Result<(), String> {
    let json_str = serde_json::to_string_pretty(&show).map_err(|e| e.to_string())?;
    std::fs::write(path, json_str).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn load_show(path: String) -> Result<Show, String> {
    let show_content = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    let show = serde_json::from_str(&show_content).map_err(|e| e.to_string())?;
    Ok(show)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_show, load_show])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
