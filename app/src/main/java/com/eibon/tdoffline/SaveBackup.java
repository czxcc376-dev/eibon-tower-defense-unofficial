package com.eibon.tdoffline;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Environment;
import android.util.Log;
import android.webkit.JavascriptInterface;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;

/**
 * 存档备份桥。把游戏的三个 localStorage 键落到公共下载目录，
 * 卸载重装或清数据后仍能恢复。
 *
 * 只处理游戏自身的三个键，不触碰其它数据。
 */
final class SaveBackup {

    private static final String TAG = "EibonSave";
    private static final String FILE_NAME = "eibon-save-backup.json";
    private final SharedPreferences prefs;

    SaveBackup(Context context, SharedPreferences prefs) {
        this.prefs = prefs;
    }

    private File target() {
        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) return null;
        if (!dir.exists() && !dir.mkdirs()) return null;
        return new File(dir, FILE_NAME);
    }

    /** 写入备份。payload 是页面序列化好的 JSON 字符串。 */
    @JavascriptInterface
    public boolean write(String payload) {
        File out = target();
        if (out == null || payload == null || payload.isEmpty()) return false;
        try (Writer writer = new OutputStreamWriter(
                new FileOutputStream(out, false), StandardCharsets.UTF_8)) {
            writer.write(payload);
            prefs.edit().putLong("lastBackup", System.currentTimeMillis()).apply();
            return true;
        } catch (Exception e) {
            Log.w(TAG, "backup failed: " + e.getMessage());
            return false;
        }
    }

    /** 读取备份。没有备份返回空字符串。 */
    @JavascriptInterface
    public String read() {
        File in = target();
        if (in == null || !in.exists()) return "";
        try (FileInputStream stream = new FileInputStream(in)) {
            byte[] buffer = new byte[(int) in.length()];
            int read = stream.read(buffer);
            if (read <= 0) return "";
            return new String(buffer, 0, read, StandardCharsets.UTF_8);
        } catch (Exception e) {
            Log.w(TAG, "read failed: " + e.getMessage());
            return "";
        }
    }

    @JavascriptInterface
    public boolean exists() {
        File in = target();
        return in != null && in.exists() && in.length() > 0;
    }
}
