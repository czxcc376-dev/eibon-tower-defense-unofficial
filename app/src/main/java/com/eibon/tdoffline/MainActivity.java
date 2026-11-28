package com.eibon.tdoffline;

import android.annotation.SuppressLint;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;

import java.io.ByteArrayInputStream;

/**
 * 单 Activity 承载离线游戏。
 *
 * 关键设计：游戏是 ES module + 旋转 iframe 结构，file:// 下会被 CORS 拦死。
 * 因此用 WebViewAssetLoader 把 APK 内 assets/www 映射到 https 虚拟主机，
 * 游戏得到正常同源 https 环境，localStorage / fetch / module 全部照常工作，且完全不出网。
 *
 * MOD 运行时以普通 <script> 形式随 play.html 一起加载
 * （assets/www/eibon-tower-defense/_mod/mod.js），保证在游戏脚本之后执行，
 * 能拿到 window.EibonTD 与 window.EibonUI。
 */
public class MainActivity extends AppCompatActivity {

    private static final String TAG = "Eibon";
    static final String HOST = "https://appassets.androidplatform.net/";
    /** 与线上完全一致的路径前缀，避免任何相对路径失效 */
    static final String GAME_BASE = HOST + "eibon-tower-defense/";

    private WebView webView;
    private OfflineAssetLoader assetLoader;
    private SharedPreferences prefs;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("eibon_mod_prefs", MODE_PRIVATE);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        applyImmersive();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF182B24);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(24, 43, 36));
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setTextZoom(100);
        // 允许从 https 虚拟主机读取本地打包资源
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);

        assetLoader = new OfflineAssetLoader(this);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.i(TAG, "[js] " + message.message() + " @" + message.lineNumber());
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (!url.startsWith(HOST)) {
                    // 任何外部请求直接掐断：保证完美离线，也不会外发隐私
                    Log.w(TAG, "BLOCKED " + url);
                    return new WebResourceResponse("text/plain", "utf-8",
                            new ByteArrayInputStream(new byte[0]));
                }
                return assetLoader.load(url);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    Log.e(TAG, "main frame error " + request.getUrl() + " " + error.getDescription());
                }
            }
        });

        webView.addJavascriptInterface(new ModBridge(this, prefs), "EibonModHost");

        if (savedInstanceState == null) {
            webView.loadUrl(GAME_BASE + "index.html");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    private void applyImmersive() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyImmersive();
    }

    @Override
    public void onBackPressed() {
        // 交给游戏处理：MOD 菜单 / 游戏内弹窗优先，其次才是退出
        webView.evaluateJavascript(
                "(function(){try{if(window.EibonMod&&window.EibonMod.handleBack){return window.EibonMod.handleBack();}"
                        + "var g=window.EibonUI&&window.EibonUI.getGame&&window.EibonUI.getGame();"
                        + "if(g&&g.phase==='running'){window.EibonUI.home();return 'menu';}}catch(e){}"
                        + "return 'exit';})()",
                value -> {
                    if (value == null || value.contains("exit")) finish();
                });
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
