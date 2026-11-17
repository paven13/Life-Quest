package com.lifequest.app

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView

    companion object {
        private const val TAG = "LifeQuestWeb"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Dark theme status bar and navigation bar to match LifeQuest titanium #09090B
        window.statusBarColor = Color.parseColor("#09090B")
        window.navigationBarColor = Color.parseColor("#09090B")
        WindowCompat.setDecorFitsSystemWindows(window, false)

        // Initialize Android notification channels for task deadline alarms
        com.lifequest.app.receiver.TaskAlarmReceiver.createNotificationChannels(this)

        // Automatically start the background screen-time monitoring & distraction shield
        com.lifequest.app.service.AppMonitorService.start(this)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#09090B"))

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                cacheMode = WebSettings.LOAD_DEFAULT
                useWideViewPort = true
                loadWithOverviewMode = true
                displayZoomControls = false
                builtInZoomControls = false
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            }

            WebView.setWebContentsDebuggingEnabled(true)

            // Attach Native JavaScript Bridge
            try {
                val bridgeClass = Class.forName("com.lifequest.app.bridge.LifeQuestBridge")
                val bridge = bridgeClass.getConstructor(android.content.Context::class.java).newInstance(this@MainActivity)
                addJavascriptInterface(bridge, "LifeQuestBridge")
                Log.d(TAG, "LifeQuestBridge initialized successfully")
            } catch (e: Exception) {
                Log.e(TAG, "Failed to attach LifeQuestBridge", e)
            }

            // WebChromeClient for capturing all console logs from Next.js
            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                    if (consoleMessage != null) {
                        val level = consoleMessage.messageLevel()
                        val msg = "[JS-${level}] ${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                        when (level) {
                            ConsoleMessage.MessageLevel.ERROR -> Log.e(TAG, msg)
                            ConsoleMessage.MessageLevel.WARNING -> Log.w(TAG, msg)
                            else -> Log.d(TAG, msg)
                        }
                    }
                    return true
                }
            }

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    val url = request.url
                    if (url.host == "appassets.androidplatform.net") {
                        val rawPath = url.path ?: ""
                        var clean = rawPath.trimStart('/')

                        // Normalize paths
                        if (clean.startsWith("assets/web/")) {
                            clean = clean.removePrefix("assets/web/")
                        } else if (clean.startsWith("assets/")) {
                            clean = clean.removePrefix("assets/")
                        }

                        // Map empty or root directory to index.html
                        if (clean.isEmpty() || clean.endsWith("/")) {
                            clean += "index.html"
                        }

                        // Turbopack relative chunks resolution: static/ -> _next/static/
                        if (clean.startsWith("static/")) {
                            clean = "_next/$clean"
                        }

                        val assetPath = "web/$clean"

                        try {
                            val inputStream = assets.open(assetPath)
                            val mimeType = when {
                                clean.endsWith(".html") -> "text/html"
                                clean.endsWith(".css") -> "text/css"
                                clean.endsWith(".js") || clean.endsWith(".mjs") -> "application/javascript"
                                clean.endsWith(".json") || clean.endsWith(".txt") -> "application/json"
                                clean.endsWith(".svg") -> "image/svg+xml"
                                clean.endsWith(".png") -> "image/png"
                                clean.endsWith(".ico") -> "image/x-icon"
                                clean.endsWith(".woff2") -> "font/woff2"
                                clean.endsWith(".woff") -> "font/woff"
                                clean.endsWith(".ttf") -> "font/ttf"
                                else -> "application/octet-stream"
                            }
                            val encoding = if (mimeType.startsWith("text/") || mimeType == "application/javascript" || mimeType == "application/json") "UTF-8" else null
                            val response = WebResourceResponse(mimeType, encoding, inputStream)
                            response.responseHeaders = mapOf(
                                "Access-Control-Allow-Origin" to "*",
                                "Access-Control-Allow-Methods" to "GET, OPTIONS",
                                "Access-Control-Allow-Headers" to "*"
                            )
                            return response
                        } catch (e: Exception) {
                            Log.w(TAG, "Asset not found in assets/$assetPath: ${e.message}")
                        }
                    }
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    super.onReceivedError(view, request, error)
                    Log.e(TAG, "WebView Error: url=${request?.url}, code=${error?.errorCode}, desc=${error?.description}")
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    return uri.host != "appassets.androidplatform.net"
                }
            }
        }

        // Host WebView inside a FrameLayout that safely applies system bar & display cutout insets
        val rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#09090B"))
        }
        rootContainer.addView(webView)
        setContentView(rootContainer)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            windowInsets
        }
        ViewCompat.requestApplyInsets(rootContainer)

        // Handle hardware back press inside WebView
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // If Web UI handles back (e.g. closing Modals or returning to Dashboard), let it consume
                webView.evaluateJavascript("window.__handleLifeQuestBack ? window.__handleLifeQuestBack() : false") { result ->
                    if (result != "true") {
                        if (webView.canGoBack()) {
                            webView.goBack()
                        } else {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        }
                    }
                }
            }
        })

        // Load offline bundled LifeQuest Web RPG application at root
        Log.i(TAG, "Loading LifeQuest RPG at https://appassets.androidplatform.net/")
        webView.loadUrl("https://appassets.androidplatform.net/")
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }
}
