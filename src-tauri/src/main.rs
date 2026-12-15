#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::Command;
use tauri::Manager;

#[tauri::command]
async fn diagnostics(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let dir = app.path().resource_dir().map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        let mut engine = Command::new(dir.join("bin/volly-engine.exe"));
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            engine.creation_flags(0x08000000);
        }
        let output = engine.output().map_err(|e| e.to_string())?;
        if !output.status.success() {
            return Err("Proces diagnostyczny zakończył się błędem.".to_owned());
        }
        serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![diagnostics])
        .run(tauri::generate_context!())
        .expect("Nie udało się uruchomić VollyGuide");
}
