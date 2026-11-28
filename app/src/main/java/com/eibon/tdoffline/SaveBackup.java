package com.eibon.tdoffline;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;

import androidx.appcompat.app.AppCompatActivity;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * 存档备份：导出为加密文件，导入时读取文件解密。
 *
 * 文件格式（二进制）：
 *   magic   : 4 字节  "EIBM"
 *   version : 1 字节  0x01
 *   iv      : 12 字节 随机
 *   payload : AES-256-GCM 密文（含 16 字节 tag）
 *
 * 密钥由固定盐 + 设备指纹派生。同一设备可解密，换设备导入会失败，
 * 这正是加密的意义：防止随意篡改与跨设备串用。
 */
final class SaveBackup {

    private static final String TAG = "EibonSave";
    private static final byte[] MAGIC = {'E', 'I', 'B', 'M'};
    private static final byte VERSION = 0x01;
    private static final int IV_LEN = 12;
    private static final int TAG_BITS = 128;
    private static final String FILE_NAME = "eibon-save.eibm";

    private final Context context;
    private final AppCompatActivity activity;

    SaveBackup(Context context, AppCompatActivity activity) {
        this.context = context;
        this.activity = activity;
    }

    /* ---------------- 密钥派生 ---------------- */

    private SecretKeySpec key() throws Exception {
        String seed = "eibon-port-v1|" + context.getPackageName() + "|"
                + android.os.Build.MODEL + "|" + android.os.Build.FINGERPRINT;
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] raw = digest.digest(seed.getBytes(StandardCharsets.UTF_8));
        return new SecretKeySpec(Arrays.copyOf(raw, 32), "AES");
    }

    /* ---------------- 加密 ---------------- */

    @JavascriptInterface
    public String exportEncrypted(String plain) {
        if (plain == null || plain.isEmpty()) return "";
        try {
            SecureRandom random = new SecureRandom();
            byte[] iv = new byte[IV_LEN];
            random.nextBytes(iv);

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key(), new GCMParameterSpec(TAG_BITS, iv));
            byte[] sealed = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));

            byte[] out = new byte[4 + 1 + IV_LEN + sealed.length];
            System.arraycopy(MAGIC, 0, out, 0, 4);
            out[4] = VERSION;
            System.arraycopy(iv, 0, out, 5, IV_LEN);
            System.arraycopy(sealed, 0, out, 5 + IV_LEN, sealed.length);

            return Base64.encodeToString(out, Base64.NO_WRAP);
        } catch (Exception e) {
            Log.w(TAG, "export failed: " + e.getMessage());
            return "";
        }
    }

    /* ---------------- 解密 ---------------- */

    @JavascriptInterface
    public String importEncrypted(String base64) {
        if (base64 == null || base64.isEmpty()) return "";
        try {
            byte[] all = Base64.decode(base64, Base64.DEFAULT);
            if (all.length < 4 + 1 + IV_LEN + 16) return "";
            if (all[0] != MAGIC[0] || all[1] != MAGIC[1] || all[2] != MAGIC[2] || all[3] != MAGIC[3]) {
                return "";
            }
            if (all[4] != VERSION) return "";

            byte[] iv = Arrays.copyOfRange(all, 5, 5 + IV_LEN);
            byte[] sealed = Arrays.copyOfRange(all, 5 + IV_LEN, all.length);

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(TAG_BITS, iv));
            byte[] plain = cipher.doFinal(sealed);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (Exception e) {
            Log.w(TAG, "import failed: " + e.getMessage());
            return "";
        }
    }

    /* ---------------- 写入文件 ---------------- */

    @JavascriptInterface
    public String saveToFile(String base64) {
        if (base64 == null || base64.isEmpty()) return "";
        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);

            // 1. 私有目录（可靠，供自动备份与快速恢复）
            File priv = new File(context.getFilesDir(), FILE_NAME);
            try (OutputStream out = new FileOutputStream(priv)) {
                out.write(data);
            }

            // 2. 公共下载目录（方便用户取出文件）
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (dir != null) {
                if (!dir.exists() && !dir.mkdirs()) {
                    return priv.getAbsolutePath();
                }
                File pub = new File(dir, FILE_NAME);
                try (OutputStream out = new FileOutputStream(pub)) {
                    out.write(data);
                }
                return pub.getAbsolutePath();
            }
            return priv.getAbsolutePath();
        } catch (Exception e) {
            Log.w(TAG, "save failed: " + e.getMessage());
            return "";
        }
    }

    /* ---------------- 文件选择 ---------------- */

    @JavascriptInterface
    public void pickFile() {
        if (activity == null) return;
        activity.runOnUiThread(() -> {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            try {
                activity.startActivityForResult(intent, MainActivity.REQUEST_PICK_SAVE);
            } catch (Exception e) {
                Log.w(TAG, "picker failed: " + e.getMessage());
            }
        });
    }

    /** 读取指定 Uri 的全部字节，返回 base64。用循环读，不依赖 available()。 */
    String readUriBase64(Uri uri) {
        try (InputStream in = context.getContentResolver().openInputStream(uri)) {
            if (in == null) return "";
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int read;
            while ((read = in.read(chunk)) != -1) {
                buffer.write(chunk, 0, read);
            }
            byte[] data = buffer.toByteArray();
            if (data.length == 0) return "";
            return Base64.encodeToString(data, Base64.NO_WRAP);
        } catch (Exception e) {
            Log.w(TAG, "read uri failed: " + e.getMessage());
            return "";
        }
    }

    /** 读取私有目录里的备份，返回 base64 */
    @JavascriptInterface
    public String readInternal() {
        try {
            File priv = new File(context.getFilesDir(), FILE_NAME);
            if (!priv.exists()) return "";
            try (InputStream in = new FileInputStream(priv)) {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                int read;
                while ((read = in.read(chunk)) != -1) {
                    buffer.write(chunk, 0, read);
                }
                byte[] data = buffer.toByteArray();
                if (data.length == 0) return "";
                return Base64.encodeToString(data, Base64.NO_WRAP);
            }
        } catch (Exception e) {
            Log.w(TAG, "read internal failed: " + e.getMessage());
            return "";
        }
    }

    @JavascriptInterface
    public boolean hasInternal() {
        File priv = new File(context.getFilesDir(), FILE_NAME);
        return priv.exists() && priv.length() > 0;
    }
}
