package com.eibon.tdoffline;

import android.webkit.JavascriptInterface;

import androidx.appcompat.app.AppCompatActivity;

/**
 * 宿主控制桥：供页面请求退出应用。
 *
 * 退出必须由原生 finish() 完成，页面侧的 window.close() 在 WebView 里无效。
 */
final class HostBridge {

    private final AppCompatActivity activity;

    HostBridge(AppCompatActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void exit() {
        if (activity == null) return;
        activity.runOnUiThread(() -> activity.finish());
    }

    @JavascriptInterface
    public String platform() {
        return "android";
    }
}
