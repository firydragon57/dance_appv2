// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

mod models;
use models::Show;

// pub version: u32,
// pub name: String,
// pub stage_width: f32,
// pub stage_depth: f32,
// pub dancers: Vec<Dancer>,
// pub formations: Vec<Formation>,
// pub next_dancer_id: DancerId

#[tauri::command]
fn save_show(show: Show, path: String) -> Result<(), String> {
    let json_str = serde_json::to_string_pretty(&show).map_err(|e| e.to_string())?;
    std::fs::write(path, json_str).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![greet, save_show])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
