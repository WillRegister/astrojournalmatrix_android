package com.astrojournal.matrix

import android.annotation.SuppressLint
import android.Manifest
import android.app.Activity
import android.graphics.Color
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private var pendingLaunchPayload: String? = null
    private var pendingExportText: String? = null
    private var pageReady = false
    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { }
    private val exportLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            if (result.resultCode != Activity.RESULT_OK) {
                pendingExportText = null
                return@registerForActivityResult
            }
            val uri: Uri = result.data?.data ?: run {
                pendingExportText = null
                return@registerForActivityResult
            }
            val text = pendingExportText ?: return@registerForActivityResult
            contentResolver.openOutputStream(uri)?.bufferedWriter().use { writer ->
                writer?.write(text)
            }
            pendingExportText = null
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)
        webView.setBackgroundColor(Color.BLACK)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            allowFileAccessFromFileURLs = true
            allowUniversalAccessFromFileURLs = true
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.FORCE_DARK)) {
            WebSettingsCompat.setForceDark(webView.settings, WebSettingsCompat.FORCE_DARK_ON)
        }

        NotificationHelper.ensureChannels(this)
        captureLaunchPayload(intent)
        webView.addJavascriptInterface(AndroidNotificationsBridge(), "AndroidNotifications")
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pageReady = true
                deliverLaunchPayload()
            }
        }
        webView.webChromeClient = WebChromeClient()
        webView.loadUrl("file:///android_asset/app/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        captureLaunchPayload(intent)
        deliverLaunchPayload()
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    private fun captureLaunchPayload(source: Intent?) {
        pendingLaunchPayload = source?.getStringExtra(AlarmRuntime.EXTRA_LAUNCH_PAYLOAD) ?: pendingLaunchPayload
    }

    private fun deliverLaunchPayload() {
        val payload = pendingLaunchPayload ?: return
        if (!pageReady) return
        webView.evaluateJavascript("window.handleAndroidLaunchPayload && window.handleAndroidLaunchPayload(${JSONObject.quote(payload)})", null)
        pendingLaunchPayload = null
    }

    inner class AndroidNotificationsBridge {
        @JavascriptInterface
        fun requestPermission() {
            runOnUiThread { requestNotificationPermissionIfNeeded() }
        }

        @JavascriptInterface
        fun showNotification(title: String, body: String, sound: String) {
            runOnUiThread {
                requestNotificationPermissionIfNeeded()
                NotificationHelper.notify(
                    this@MainActivity,
                    title,
                    body,
                    sound,
                    NotificationHelper.buildJournalPayload(title, body),
                )
            }
        }

        @JavascriptInterface
        fun syncAlarms(json: String) {
            getSharedPreferences(AlarmRuntime.PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(AlarmRuntime.KEY_ALARMS, json)
                .apply()
            AlarmRuntime.schedule(this@MainActivity)
        }

        @JavascriptInterface
        fun syncSnapshot(json: String) {
            getSharedPreferences(AlarmRuntime.PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(AlarmRuntime.KEY_SNAPSHOT, json)
                .apply()
            AlarmRuntime.schedule(this@MainActivity)
        }

        @JavascriptInterface
        fun consumeLaunchPayload(): String? {
            val payload = pendingLaunchPayload
            pendingLaunchPayload = null
            return payload
        }

        @JavascriptInterface
        fun exportFile(filename: String, mimeType: String, text: String) {
            runOnUiThread {
                pendingExportText = text
                exportLauncher.launch(
                    Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = mimeType
                        putExtra(Intent.EXTRA_TITLE, filename)
                    },
                )
            }
        }
    }
}
