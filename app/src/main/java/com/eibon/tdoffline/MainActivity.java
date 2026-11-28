package com.eibon.tdoffline;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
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
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import java.io.ByteArrayInputStream;

/**
 * 单 Activity 承载离线游戏。
 *
 * 关键设计：游戏是 ES module + 旋转 iframe 结构，file:// 下会被 CORS 拦死。
 * 因此用 WebViewAssetLoader 把 APK 内 assets/www 映射到 https 虚拟主机，
 * 游戏得到正常同源 https 环境，localStorage / fetch / module 全部照常工作，且完全不出网。
 *
 * 注入顺序：index.html 里 perf.js 必须在游戏脚本之前，才能改写 devicePixelRatio。
 */
public class MainActivity extends AppCompatActivity {

    private static final String TAG = "Eibon";
    static final String HOST = "https://appassets.androidplatform.net/";
    static final String GAME_BASE = HOST + "eibon-tower-defense/";
    /** 存档文件选择请求码 */
    static final int REQUEST_PICK_SAVE = 1001;
    /** 存储权限请求码 */
    private static final int REQUEST_STORAGE = 1002;

    private WebView webView;
    private OfflineAssetLoader assetLoader;
    private SaveBackup saveBackup;
    private SharedPreferences prefs;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("eibon_mod_prefs", MODE_PRIVATE);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        applyImmersive();

        requestStoragePermissionIfNeeded();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF182B24);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(24, 43, 36));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setTextZoom(100);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            settings.setOffscreenPreRaster(true);
        }

        assetLoader = new OfflineAssetLoader(this);
        saveBackup = new SaveBackup(this, this);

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

        // 三个桥：MOD 状态、设备档位、存档备份
        webView.addJavascriptInterface(new ModBridge(this, prefs), "EibonModHost");
        webView.addJavascriptInterface(new DeviceProfile(this), "EibonDevice");
        webView.addJavascriptInterface(saveBackup, "EibonSave");

        if (savedInstanceState == null) {
            webView.loadUrl(GAME_BASE + "index.html");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    /** Android 9 及以下写公共目录需要运行时授权 */
    private void requestStoragePermissionIfNeeded() {
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.P) return;
        String perm = Manifest.permission.WRITE_EXTERNAL_STORAGE;
        if (ContextCompat.checkSelfPermission(this, perm) == PackageManager.PERMISSION_GRANTED) return;
        ActivityCompat.requestPermissions(this, new String[]{perm}, REQUEST_STORAGE);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions,
                                           @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_STORAGE) {
            boolean granted = grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            Log.i(TAG, "storage permission granted=" + granted);
        }
    }

    /** 文件选择结果回传给页面 */
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQUEST_PICK_SAVE) return;

        String base64 = "";
        if (resultCode == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            base64 = saveBackup.readUriBase64(uri);
        }
        String js = "(function(){try{if(window.EibonMod&&window.EibonMod.onSaveFilePicked)"
                + "window.EibonMod.onSaveFilePicked(" + jsString(base64) + ");}catch(e){}})()";
        webView.evaluateJavascript(js, null);
    }

    private static String jsString(String value) {
        if (value == null) return "''";
        StringBuilder sb = new StringBuilder("'");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '\'' || c == '\\') sb.append('\\').append(c);
            else if (c == '\n') sb.append("\\n");
            else if (c == '\r') sb.append("\\r");
            else sb.append(c);
        }
        return sb.append("'").toString();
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
