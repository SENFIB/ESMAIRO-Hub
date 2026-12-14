package com.esmairo.hub;

import android.Manifest;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

@CapacitorPlugin(name = "HubNative", permissions = {
        @Permission(alias = "galleryLegacy", strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
        @Permission(alias = "galleryModern", strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO }),
        @Permission(alias = "galleryModern14", strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO, Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED })
})
public class HubNativePlugin extends Plugin {
    @PluginMethod
    public void listApps(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            Intent query = new Intent(Intent.ACTION_MAIN, null);
            query.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> found;
            if (Build.VERSION.SDK_INT >= 33) {
                found = pm.queryIntentActivities(query, PackageManager.ResolveInfoFlags.of(0));
            } else {
                //noinspection deprecation
                found = pm.queryIntentActivities(query, 0);
            }
            JSArray apps = new JSArray();
            for (ResolveInfo info : found) {
                if (info.activityInfo == null) continue;
                String pkg = info.activityInfo.packageName;
                if (pkg.equals(getContext().getPackageName())) continue;
                String label = String.valueOf(info.loadLabel(pm));
                JSObject app = new JSObject();
                app.put("name", label);
                app.put("id", pkg);
                app.put("icon", iconData(info.loadIcon(pm)));
                apps.put(app);
            }
            call.resolve(new JSObject().put("apps", apps));
        } catch (Exception error) {
            call.reject("Could not list installed apps", error);
        }
    }

    @PluginMethod
    public void listGallery(PluginCall call) {
        if (!hasAnyGalleryPermission()) {
            String alias = Build.VERSION.SDK_INT >= 34 ? "galleryModern14" : Build.VERSION.SDK_INT >= 33 ? "galleryModern" : "galleryLegacy";
            requestPermissionForAlias(alias, call, "galleryPermissionsCallback");
            return;
        }
        returnGallery(call);
    }

    @PermissionCallback
    private void galleryPermissionsCallback(PluginCall call) {
        if (!hasAnyGalleryPermission()) {
            call.reject("Gallery access was not granted");
            return;
        }
        returnGallery(call);
    }

    private boolean granted(String permission) {
        if (Build.VERSION.SDK_INT < 23) return true;
        return getContext().checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean hasAnyGalleryPermission() {
        if (Build.VERSION.SDK_INT >= 34) return granted(Manifest.permission.READ_MEDIA_IMAGES) || granted(Manifest.permission.READ_MEDIA_VIDEO) || granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED);
        if (Build.VERSION.SDK_INT >= 33) return granted(Manifest.permission.READ_MEDIA_IMAGES) || granted(Manifest.permission.READ_MEDIA_VIDEO);
        return granted(Manifest.permission.READ_EXTERNAL_STORAGE);
    }

    private void returnGallery(PluginCall call) {
        try {
            JSArray items = new JSArray();
            boolean imagesAllowed = Build.VERSION.SDK_INT < 33 || granted(Manifest.permission.READ_MEDIA_IMAGES) || (Build.VERSION.SDK_INT >= 34 && granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED));
            if (imagesAllowed) appendMedia(items, MediaStore.Images.Media.EXTERNAL_CONTENT_URI, "image", 120);
            if (Build.VERSION.SDK_INT < 33 || granted(Manifest.permission.READ_MEDIA_VIDEO)) appendMedia(items, MediaStore.Video.Media.EXTERNAL_CONTENT_URI, "video", 120);
            call.resolve(new JSObject().put("items", items));
        } catch (Exception error) {
            call.reject("Could not read phone gallery", error);
        }
    }

    private void appendMedia(JSArray output, Uri collection, String type, int cap) throws Exception {
        String[] columns = { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.MIME_TYPE, MediaStore.MediaColumns.DATE_ADDED };
        String order = MediaStore.MediaColumns.DATE_ADDED + " DESC";
        try (Cursor cursor = getContext().getContentResolver().query(collection, columns, null, null, order)) {
            if (cursor == null) return;
            int idColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID);
            int nameColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME);
            int mimeColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE);
            int dateColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_ADDED);
            int added = 0;
            while (cursor.moveToNext() && added < cap) {
                long id = cursor.getLong(idColumn);
                Uri uri = ContentUris.withAppendedId(collection, id);
                String thumb = thumbnail(uri, type, id);
                if (thumb.isEmpty()) continue;
                JSObject item = new JSObject();
                item.put("uri", uri.toString());
                item.put("name", cursor.getString(nameColumn));
                item.put("mimeType", cursor.getString(mimeColumn));
                item.put("dateAdded", cursor.getLong(dateColumn));
                item.put("type", type);
                item.put("thumbnail", thumb);
                output.put(item);
                added++;
            }
        }
    }

    private String thumbnail(Uri uri, String type, long id) {
        try {
            Bitmap bitmap;
            if (Build.VERSION.SDK_INT >= 29) {
                bitmap = getContext().getContentResolver().loadThumbnail(uri, new Size(180, 180), null);
            } else if ("image".equals(type)) {
                //noinspection deprecation
                bitmap = MediaStore.Images.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Images.Thumbnails.MINI_KIND, null);
            } else {
                //noinspection deprecation
                bitmap = MediaStore.Video.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Video.Thumbnails.MINI_KIND, null);
            }
            if (bitmap == null) return "";
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.JPEG, 62, output);
            return "data:image/jpeg;base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ignored) {
            return "";
        }
    }

    @PluginMethod
    public void openMedia(PluginCall call) {
        String raw = call.getString("uri", "");
        String mime = call.getString("mimeType", "*/*");
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(Uri.parse(raw), mime);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(Intent.createChooser(intent, "Open media"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not open media", error);
        }
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String packageName = call.getString("packageName", "");
        if (packageName.isEmpty()) {
            call.reject("Missing packageName");
            return;
        }
        try {
            Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
            if (intent == null) {
                call.reject("No launch activity for package");
                return;
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not launch app", error);
        }
    }

    @PluginMethod
    public void pickFolder(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            startActivityForResult(call, intent, "folderPickerResult");
        } catch (Exception error) {
            call.reject("Could not open folder picker", error);
        }
    }

    @ActivityCallback
    private void folderPickerResult(PluginCall call, ActivityResult result) {
        if (result == null || result.getResultCode() != android.app.Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        Uri uri = result.getData().getData();
        try {
            getContext().getContentResolver().takePersistableUriPermission(uri, result.getData().getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION));
        } catch (Exception ignored) {}
        String name = uri.getLastPathSegment();
        if (name != null && name.contains(":")) name = name.substring(name.lastIndexOf(':') + 1);
        call.resolve(new JSObject().put("path", uri.toString()).put("name", name == null || name.isEmpty() ? "Folder" : name));
    }

    @PluginMethod
    public void openFolder(PluginCall call) {
        String raw = call.getString("uri", "");
        if (raw.isEmpty()) {
            call.reject("Missing folder URI");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(Uri.parse(raw), "vnd.android.document/directory");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(Intent.createChooser(intent, "Open folder"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not open folder", error);
        }
    }

    @PluginMethod
    public void getLicense(PluginCall call) {
        try {
            String encrypted = getContext().getSharedPreferences("hub_secure", 0).getString("license", "");
            call.resolve(new JSObject().put("license", decrypt(encrypted)));
        } catch (Exception error) {
            call.reject("Could not read saved license", error);
        }
    }

    @PluginMethod
    public void saveLicense(PluginCall call) {
        String license = call.getString("license", "").trim();
        try {
            getContext().getSharedPreferences("hub_secure", 0).edit().putString("license", encrypt(license)).apply();
            call.resolve(new JSObject().put("saved", true));
        } catch (Exception error) {
            call.reject("Could not securely save license", error);
        }
    }

    private String iconData(Drawable drawable) {
        try {
            int size = 96;
            Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            drawable.setBounds(0, 0, size, size);
            drawable.draw(canvas);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 90, output);
            return "data:image/png;base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ignored) {
            return "";
        }
    }

    private javax.crypto.SecretKey encryptionKey() throws Exception {
        java.security.KeyStore store = java.security.KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        String alias = "esmairo.hub.license.aes.v1";
        if (!store.containsAlias(alias)) {
            javax.crypto.KeyGenerator generator = javax.crypto.KeyGenerator.getInstance(android.security.keystore.KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            android.security.keystore.KeyGenParameterSpec spec = new android.security.keystore.KeyGenParameterSpec.Builder(alias,
                    android.security.keystore.KeyProperties.PURPOSE_ENCRYPT | android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(android.security.keystore.KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(android.security.keystore.KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build();
            generator.init(spec);
            generator.generateKey();
        }
        return (javax.crypto.SecretKey) store.getKey(alias, null);
    }

    private void ensureLegacyRsaKey() throws Exception {
        java.security.KeyStore store = java.security.KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        String alias = "esmairo.hub.license.rsa.v1";
        if (store.containsAlias(alias)) return;
        java.util.Calendar start = java.util.Calendar.getInstance();
        java.util.Calendar end = java.util.Calendar.getInstance();
        end.add(java.util.Calendar.YEAR, 25);
        android.security.KeyPairGeneratorSpec spec = new android.security.KeyPairGeneratorSpec.Builder(getContext())
                .setAlias(alias)
                .setSubject(new javax.security.auth.x500.X500Principal("CN=ESMAIRO Hub License"))
                .setSerialNumber(java.math.BigInteger.ONE)
                .setStartDate(start.getTime())
                .setEndDate(end.getTime())
                .build();
        java.security.KeyPairGenerator generator = java.security.KeyPairGenerator.getInstance("RSA", "AndroidKeyStore");
        generator.initialize(spec);
        generator.generateKeyPair();
    }

    private String encrypt(String plain) throws Exception {
        if (plain.isEmpty()) return "";
        if (Build.VERSION.SDK_INT < 23) {
            ensureLegacyRsaKey();
            java.security.KeyStore store = java.security.KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            javax.crypto.Cipher cipher = javax.crypto.Cipher.getInstance("RSA/ECB/PKCS1Padding");
            cipher.init(javax.crypto.Cipher.ENCRYPT_MODE, store.getCertificate("esmairo.hub.license.rsa.v1").getPublicKey());
            return "rsa:" + Base64.encodeToString(cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
        }
        javax.crypto.Cipher cipher = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.ENCRYPT_MODE, encryptionKey());
        byte[] iv = cipher.getIV();
        byte[] encrypted = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
        byte[] combined = new byte[iv.length + encrypted.length];
        System.arraycopy(iv, 0, combined, 0, iv.length);
        System.arraycopy(encrypted, 0, combined, iv.length, encrypted.length);
        return Base64.encodeToString(combined, Base64.NO_WRAP);
    }

    private String decrypt(String encoded) throws Exception {
        if (encoded == null || encoded.isEmpty()) return "";
        if (encoded.startsWith("rsa:")) {
            ensureLegacyRsaKey();
            java.security.KeyStore store = java.security.KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            javax.crypto.Cipher cipher = javax.crypto.Cipher.getInstance("RSA/ECB/PKCS1Padding");
            cipher.init(javax.crypto.Cipher.DECRYPT_MODE, (java.security.PrivateKey) store.getKey("esmairo.hub.license.rsa.v1", null));
            return new String(cipher.doFinal(Base64.decode(encoded.substring(4), Base64.NO_WRAP)), StandardCharsets.UTF_8);
        }
        byte[] combined = Base64.decode(encoded, Base64.NO_WRAP);
        byte[] iv = java.util.Arrays.copyOfRange(combined, 0, 12);
        byte[] encrypted = java.util.Arrays.copyOfRange(combined, 12, combined.length);
        javax.crypto.Cipher cipher = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.DECRYPT_MODE, encryptionKey(), new javax.crypto.spec.GCMParameterSpec(128, iv));
        return new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
    }
}
