mod obd;
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![obd::list_obd_ports, obd::identify_vehicle])
        .run(tauri::generate_context!())
        .expect("failed to run ECU Studio");
}
