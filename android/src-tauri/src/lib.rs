//! Open Ultron for Android. The HUD (frontend/) does the work; this shell adds
//! the phone's own speech recognizer and voice (VoicePlugin.kt), since Android's
//! WebView has no Web Speech API.

use tauri::plugin::{Builder, TauriPlugin};
use tauri::Runtime;

fn voice<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("ultronvoice")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin("com.ultron.phone", "VoicePlugin")?;
            Ok(())
        })
        .build()
}

/// The phone's own brain: Gemma on the phone, and AI services a web page can't call.
fn brain<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("ultronbrain")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin("com.ultron.phone", "BrainPlugin")?;
            Ok(())
        })
        .build()
}

/// Handles the short-lived Google OAuth handoff for the Android app.
fn infinity_auth<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("infinityauth")
        .setup(|_app, api| {
            #[cfg(target_os = "android")]
            api.register_android_plugin("com.ultron.phone", "InfinityAuthPlugin")?;
            Ok(())
        })
        .build()
}

/// Pilot: does things in other apps for you, once Android's Accessibility switch is on.
fn pilot<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("ultronpilot")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin("com.ultron.phone", "PilotPlugin")?;
            Ok(())
        })
        .build()
}

/// Instant commands that need no AI: open an app, alarms, timers, music, volume, flashlight.
fn updates<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("infinityupdates")
        .setup(|_app, api| {
            #[cfg(target_os = "android")]
            api.register_android_plugin("com.ultron.phone", "InfinityUpdatesPlugin")?;
            Ok(())
        })
        .build()
}

fn command<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("ultroncommand")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin("com.ultron.phone", "CommandPlugin")?;
            Ok(())
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(voice())
        .plugin(brain())
        .plugin(pilot())
        .plugin(command())
        .plugin(infinity_auth())
        .plugin(updates())
        .run(tauri::generate_context!())
        .expect("error while running Ultron");
}
