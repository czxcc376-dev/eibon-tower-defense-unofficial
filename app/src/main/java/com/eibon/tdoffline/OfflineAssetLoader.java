package com.eibon.tdoffline;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceResponse;

import androidx.annotation.NonNull;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/**
 * 把 APK 内的 assets/www 目录映射成 https 虚拟主机根目录。
 *
 * 注意：WebViewAssetLoader 自带的 AssetsPathHandler 只能映射 assets 根，
 * 而本工程把游戏放在 assets/www 下，因此这里实现自己的 PathHandler。
 */
final class OfflineAssetLoader {

    private static final String TAG = "EibonAssets";
    /** 资源在 assets 内的真实前缀 */
    private static final String ASSET_PREFIX = "www/";

    private final AssetManager assets;
    private final WebViewAssetLoader delegate;
    private final Set<String> missing = new LinkedHashSet<>();

    private static final Map<String, String> MIME = new HashMap<>();

    static {
        MIME.put("html", "text/html");
        MIME.put("htm", "text/html");
        MIME.put("js", "application/javascript");
        MIME.put("mjs", "application/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("gif", "image/gif");
        MIME.put("ico", "image/x-icon");
        MIME.put("mp3", "audio/mpeg");
        MIME.put("ogg", "audio/ogg");
        MIME.put("wav", "audio/wav");
        MIME.put("m4a", "audio/mp4");
        MIME.put("mp4", "video/mp4");
        MIME.put("webm", "video/webm");
        MIME.put("woff", "font/woff");
        MIME.put("woff2", "font/woff2");
        MIME.put("ttf", "font/ttf");
        MIME.put("otf", "font/otf");
        MIME.put("txt", "text/plain");
    }

    OfflineAssetLoader(Context context) {
        assets = context.getAssets();
        delegate = new WebViewAssetLoader.Builder()
                .setDomain("appassets.androidplatform.net")
                .addPathHandler("/", this::open)
                .build();
    }

    private WebResourceResponse open(@NonNull android.net.Uri uri) {
        String path = uri.getPath();
        if (path == null || path.isEmpty() || path.endsWith("/")) {
            path = (path == null ? "" : path) + "index.html";
        }
        // 去掉前导斜杠，拼上 assets 内前缀
        String assetPath = ASSET_PREFIX + (path.startsWith("/") ? path.substring(1) : path);

        try {
            InputStream stream = assets.open(assetPath, AssetManager.ACCESS_STREAMING);
            String ext = extensionOf(assetPath);
            String mime = MIME.getOrDefault(ext, "application/octet-stream");
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-cache");
            return new WebResourceResponse(mime, null, 200, "OK", headers, stream);
        } catch (IOException e) {
            if (missing.add(assetPath)) {
                Log.w(TAG, "MISSING " + assetPath + " (from " + path + ")");
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase();
    }

    WebResourceResponse load(String url) {
        WebResourceResponse response = delegate.shouldInterceptRequest(Uri.parse(url));
        if (response == null) {
            if (missing.add(url)) {
                Log.w(TAG, "UNHANDLED " + url);
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
        return response;
    }

    @NonNull
    Set<String> missingUrls() {
        return missing;
    }
}
