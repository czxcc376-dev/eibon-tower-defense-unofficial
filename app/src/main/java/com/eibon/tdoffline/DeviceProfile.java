package com.eibon.tdoffline;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;

import org.json.JSONObject;

/**
 * 设备能力采集，供页面侧的自动性能分档使用。
 *
 * 判据：CPU 核心数、总内存、屏幕分辨率与密度、SoC 标识。
 * 只读，不涉及任何隐私数据。
 */
final class DeviceProfile {

    private final Context context;

    DeviceProfile(Context context) {
        this.context = context;
    }

    /** 返回 JSON：{tier, reason, cores, memGB, width, height, dpi, soc} */
    @JavascriptInterface
    public String profile() {
        JSONObject out = new JSONObject();
        try {
            int cores = Runtime.getRuntime().availableProcessors();
            long memBytes = totalMemory();
            double memGB = memBytes > 0 ? memBytes / 1024.0 / 1024.0 / 1024.0 : 0;

            int width = 0;
            int height = 0;
            int dpi = 0;
            try {
                WindowManager wm = (WindowManager) context.getSystemService(Context.WINDOW_SERVICE);
                if (wm != null) {
                    DisplayMetrics metrics = new DisplayMetrics();
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        wm.getCurrentWindowMetrics().getBounds();
                        metrics = context.getResources().getDisplayMetrics();
                    } else {
                        wm.getDefaultDisplay().getRealMetrics(metrics);
                    }
                    width = Math.max(metrics.widthPixels, metrics.heightPixels);
                    height = Math.min(metrics.widthPixels, metrics.heightPixels);
                    dpi = metrics.densityDpi;
                }
            } catch (Exception ignored) {
            }

            String soc = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    ? (safe(Build.SOC_MANUFACTURER) + " " + safe(Build.SOC_MODEL)).trim()
                    : safe(Build.HARDWARE);

            String tier;
            String reason;

            if (cores >= 8 && memGB >= 6 && width >= 1080) {
                tier = "high";
                reason = String.format("自动判定 · %d 核 / %.0fGB / %dpx", cores, memGB, width);
            } else if (cores >= 6 && memGB >= 4) {
                tier = "mid";
                reason = String.format("自动判定 · %d 核 / %.0fGB", cores, memGB);
            } else {
                tier = "low";
                reason = String.format("自动判定 · %d 核 / %.0fGB", cores, memGB);
            }

            out.put("tier", tier);
            out.put("reason", reason);
            out.put("cores", cores);
            out.put("memGB", Math.round(memGB * 10) / 10.0);
            out.put("width", width);
            out.put("height", height);
            out.put("dpi", dpi);
            out.put("soc", soc);
        } catch (Exception e) {
            try {
                out.put("tier", "mid");
                out.put("reason", "采集失败，取中档");
            } catch (Exception ignored) {
            }
        }
        return out.toString();
    }

    private long totalMemory() {
        try {
            ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return 0;
            ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(info);
            return info.totalMem;
        } catch (Exception e) {
            return 0;
        }
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }
}
