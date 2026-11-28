package com.eibon.tdoffline;

import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;

/**
 * 原生侧存储桥。MOD 开关状态存 SharedPreferences，
 * 与游戏自身 localStorage 完全分开，避免污染游戏存档。
 */
final class ModBridge {

    private final SharedPreferences prefs;

    ModBridge(Context context, SharedPreferences prefs) {
        this.prefs = prefs;
    }

    @JavascriptInterface
    public String load() {
        return prefs.getString("state", "{}");
    }

    @JavascriptInterface
    public void save(String json) {
        prefs.edit().putString("state", json).apply();
    }

    @JavascriptInterface
    public String appVersion() {
        return BuildConfig.VERSION_NAME;
    }

    @JavascriptInterface
    public void log(String message) {
        android.util.Log.i("EibonMod", message);
    }
}
