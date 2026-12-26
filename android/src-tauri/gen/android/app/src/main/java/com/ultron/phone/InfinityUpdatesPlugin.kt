package com.ultron.phone

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

@InvokeArg
class ApkDownloadArgs {
    var url: String = ""
    var sha256: String = ""
    lateinit var onProgress: Channel
}

/** Downloads and verifies signed Infinity APK releases, then hands installation to Android. */
@TauriPlugin
class InfinityUpdatesPlugin(private val activity: Activity) : Plugin(activity) {
    private val work = Executors.newSingleThreadExecutor()
    private val apkFile get() = File(activity.cacheDir, "infinity-update.apk")

    @Suppress("DEPRECATION")
    @Command
    fun version(invoke: Invoke) {
        val info = activity.packageManager.getPackageInfo(activity.packageName, 0)
        val result = JSObject()
        result.put("versionName", info.versionName ?: "0.0.0")
        result.put("lastUpdateTime", info.lastUpdateTime)
        result.put("versionCode", if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong())
        invoke.resolve(result)
    }

    @Command
    fun download(invoke: Invoke) {
        val args = invoke.parseArgs(ApkDownloadArgs::class.java)
        val expectedHash = args.sha256.lowercase()
        val parsed: URL = runCatching { URL(args.url) }.getOrNull()
            ?: return invoke.reject("Недопустимый адрес обновления")
        if (parsed.protocol != "https" ||
            parsed.host !in setOf("github.com", "release-assets.githubusercontent.com")) {
            return invoke.reject("Недопустимый адрес обновления")
        }
        if (!expectedHash.matches(Regex("^[a-f0-9]{64}$"))) {
            return invoke.reject("Некорректная контрольная сумма обновления")
        }

        work.execute {
            var connection: HttpURLConnection? = null
            val temporary = File(activity.cacheDir, "infinity-update.apk.part")
            try {
                var current = parsed
                var response: Int
                var redirects = 0
                while (true) {
                    connection = (current.openConnection() as HttpURLConnection).apply {
                        instanceFollowRedirects = false
                        connectTimeout = 15_000
                        readTimeout = 60_000
                        requestMethod = "GET"
                    }
                    response = connection!!.responseCode
                    if (response in 300..399) {
                        val location = connection!!.getHeaderField("Location")
                            ?: throw IllegalStateException("Сервер не указал адрес файла")
                        connection!!.disconnect()
                        if (++redirects > 5) throw IllegalStateException("Слишком много перенаправлений")
                        current = URL(current, location)
                        if (current.protocol != "https" ||
                            current.host !in setOf("github.com", "release-assets.githubusercontent.com")) {
                            throw SecurityException("Недоверенный сервер обновлений")
                        }
                        continue
                    }
                    break
                }
                if (response != HttpURLConnection.HTTP_OK) {
                    throw IllegalStateException("GitHub вернул HTTP $response")
                }
                val total = connection!!.contentLengthLong
                val digest = MessageDigest.getInstance("SHA-256")
                var received = 0L
                temporary.outputStream().buffered().use { output ->
                    connection!!.inputStream.buffered().use { input ->
                        val buffer = ByteArray(64 * 1024)
                        while (true) {
                            val count = input.read(buffer)
                            if (count < 0) break
                            output.write(buffer, 0, count)
                            digest.update(buffer, 0, count)
                            received += count
                            val event = JSObject()
                            event.put("progress", if (total > 0) (received * 100 / total).toInt() else 0)
                            args.onProgress.send(event)
                        }
                    }
                }
                val actualHash = digest.digest().joinToString("") { "%02x".format(it) }
                if (!actualHash.equals(expectedHash, ignoreCase = true)) {
                    throw SecurityException("Проверка целостности APK не прошла")
                }
                if (!temporary.renameTo(apkFile)) {
                    temporary.copyTo(apkFile, overwrite = true)
                    temporary.delete()
                }
                val done = JSObject()
                done.put("progress", 100)
                args.onProgress.send(done)
                invoke.resolve()
            } catch (error: Exception) {
                temporary.delete()
                invoke.reject(error.message ?: "Не удалось загрузить APK")
            } finally {
                connection?.disconnect()
            }
        }
    }

    @Command
    fun install(invoke: Invoke) {
        if (!apkFile.isFile || apkFile.length() == 0L) {
            return invoke.reject("Сначала скачай обновление")
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !activity.packageManager.canRequestPackageInstalls()) {
            activity.runOnUiThread {
                val settingsIntent = Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${activity.packageName}")
                )
                activity.startActivity(settingsIntent)
            }
            return invoke.reject("Разреши Infinity устанавливать обновления в настройках Android, затем нажми «Установить» ещё раз")
        }

        try {
            val uri = FileProvider.getUriForFile(
                activity,
                "${activity.packageName}.fileprovider",
                apkFile
            )
            activity.runOnUiThread {
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                activity.startActivity(intent)
            }
            invoke.resolve()
        } catch (error: Exception) {
            invoke.reject(error.message ?: "Android не смог открыть установщик")
        }
    }
}
