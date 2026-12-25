package com.ultron.phone

import android.app.Activity
import android.content.Intent
import android.net.Uri
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

/** One-time OAuth handoff receiver. The short code is consumed immediately by the WebView. */
@TauriPlugin
class InfinityAuthPlugin(private val activity: Activity) : Plugin(activity) {
    companion object {
        @Volatile private var pendingCode: String? = null

        fun capture(intent: Intent?) {
            val uri: Uri = intent?.data ?: return
            if (uri.scheme != "infinity" || uri.host != "auth") return
            val code = uri.getQueryParameter("code")?.takeIf { it.isNotBlank() } ?: return
            pendingCode = code
        }
    }

    @Command
    fun consumeGoogleAuthCode(invoke: Invoke) {
        val code = synchronized(this) {
            val current = pendingCode
            pendingCode = null
            current
        }
        invoke.resolve(JSObject().apply { put("code", code ?: "") })
    }
}
