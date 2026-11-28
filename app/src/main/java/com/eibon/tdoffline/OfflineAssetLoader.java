package com.eibon.tdoffline;

import android.content.Context;
import android.util.Log;
import android.webkit.WebResourceResponse;

import androidx.annotation.NonNull;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * 把 APK 内 assets/www 映射成 https 虚拟主机。
 * 顺带记录缺失资源，便于构建后核对「全部资源都要有」。
 */
final class OfflineAssetLoader {

    private static final String TAG = "EibonAssets";
    private final WebViewAssetLoader delegate;
    private final Set<String> missing = new LinkedHashSet<>();

    OfflineAssetLoader(Context context) {
        delegate = new WebViewAssetLoader.Builder()
                .setDomain("appassets.androidplatform.net")
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(context))
                .build();
    }

    WebResourceResponse load(String url) {
        WebResourceResponse response = delegate.shouldInterceptRequest(android.net.Uri.parse(url));
        if (response == null) {
            if (missing.add(url)) {
                Log.w(TAG, "MISSING " + url);
            }
            // 返回 404 语义的空响应，避免游戏侧无限等待
            return new WebResourceResponse("text/plain", "utf-8",
                    new ByteArrayInputStream(new byte[0]));
        }
        return response;
    }

    @NonNull
    Set<String> missingUrls() {
        return missing;
    }
}
