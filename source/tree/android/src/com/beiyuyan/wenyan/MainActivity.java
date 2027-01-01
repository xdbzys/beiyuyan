package com.beiyuyan.wenyan;

import android.app.Activity;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Matcher;

/**
 * 《背文雁》安卓壳：应用中唯一的 Java 类 / 唯一的 Activity。
 *
 * <p>用一个全屏原生 {@link WebView} 加载打包进 APK 的 {@code assets/index.html}。
 * 该页面与桌面成品 {@code /workspace/背文雁.html} 逐字节一致，业务资源全部内联。
 * 清单有且仅有 {@code android.permission.INTERNET} 一条权限，仅用于读取本站版本
 * 清单（file:// 页面跨域 fetch 依赖 setAllowUniversalAccessFromFileURLs(true)）；
 * 核心背诵、词库与进度始终完全离线可用，检查更新失败静默跳过。
 * 不依赖 AppCompat / AndroidX / 任何第三方库。
 *
 * <p>更新检查采用「WebView 内 JS fetch」而非 {@code HttpURLConnection}：清单解析、
 * 相对路径 new URL 解析、查询串透传、版本闸门与双通道状态机全部在
 * {@code src/update.js} 里与网页版共用同一套代码，Java 层无需重复实现协议，
 * 也不会因为原生下载逻辑与页面状态分叉而产生不一致。
 *
 * <p>本类提供五组原生桥接：
 * <ol>
 *   <li>{@code WenyanExternal.open()} 以系统浏览器 Intent 打开官网下载页；</li>
 *   <li>{@code WenyanVolume.setEnabled()} 接收页面「音量键翻题」开关状态，
 *       开启后 {@link #onKeyDown} 拦截音量上 / 下键转发给页面翻到下一题
 *       （背群英同款），关闭时交回系统正常调音量；</li>
 *   <li>{@code WenyanUpdate} 应用内下载（支持 Range 断点续传）、SHA-256 校验、
 *       同版本已校验安装包缓存复用与系统安装器调起，退出安装后重进不再重复下载；</li>
 *   <li>{@code WenyanBackup} 把全量数据快照同步写进 App 私有文件，
 *       WebView 的 localStorage 被系统清理后仍能在启动时自动恢复，数据不丢失；</li>
 *   <li>{@code WenyanBack} 让页面上报「是否还能再退一级」，实现逐级返回。</li>
 * </ol>
 * 通过 {@link WebView#loadDataWithBaseURL} 在 {@code <head>} 之后、所有内联脚本之前
 * 注入 {@code assets/update-config.js}。听读 / 语音合成桥接已彻底移除。
 * 注入只发生在内存中，APK 内 {@code assets/index.html} 与成品 HTML 始终逐字节一致。
 * 注入块源码同时挂到 {@code window.__WENYAN_BOOTSTRAP__}，供网页热更新整页替换后
 * 重新插回，避免桥接与 {@code window.__UPDATE_BASE__} 丢失。
 */
public final class MainActivity extends Activity {

    /** 兜底路径：资产读取异常时仍按原始单文件页面加载。 */
    private static final String APP_URL = "file:///android_asset/index.html";

    /** 与原始页面保持同源的 baseUrl，确保 file:// 下的存储与脚本行为不变。 */
    private static final String ASSET_BASE_URL = "file:///android_asset/";

    /** 页面资产文件名。 */
    private static final String ASSET_INDEX = "index.html";

    /** 构建期生成的 UPDATE_BASE 常量资产文件名（内容仅挂载 window.__UPDATE_BASE__）。 */
    private static final String ASSET_UPDATE_CONFIG = "update-config.js";

    /** 注入到 JS 全局的外部浏览器接口名，须与 src/update.js 内保持一致。 */
    private static final String JS_EXTERNAL_NAME = "WenyanExternal";

    /** 注入到 JS 全局的音量键控制接口名，须与 src/pagesLearn.jsx 内保持一致。 */
    private static final String JS_VOLUME_NAME = "WenyanVolume";

    /** 注入到 JS 全局的数据备份接口名，须与 src/core.js 的 fileBackupBridge() 一致。 */
    private static final String JS_BACKUP_NAME = "WenyanBackup";

    /** 注入到 JS 全局的应用内更新接口名，须与 src/update.js 内保持一致。 */
    private static final String JS_UPDATE_NAME = "WenyanUpdate";

    /**
     * 注入到 JS 全局的「返回键逐级返回」接口名，须与 src/main.jsx 内的桥接一致。
     * 页面自身维护一套导航栈（Tab / 词条详情 / 课文详情 / 温习 / 各级覆盖层），
     * 安卓层不再用 webView.canGoBack()（单页应用永远为 false，会导致一次返回即退出）。
     * 改为：JS 通过 setState(bool) 上报「是否还能在应用内再退一级」，
     * 返回键按下时先问这个状态，能退就调 window.__wenyanBack() 逐级返回，不能退才退出应用。
     */
    private static final String JS_BACK_NAME = "WenyanBack";

    /** 下载 APK 落到 App 私有外部存储的子目录名（无需存储权限）。 */
    private static final String APK_DIR = "apk";

    /** 下载文件名固定，避免中文路径 / 特殊字符带来的编码问题。 */
    private static final String APK_FILE_NAME = "update.apk";

    /** 临时下载文件：校验通过后才改名为最终 APK，避免安装器读到残缺包。 */
    private static final String APK_PART_FILE_NAME = "update.apk.part";

    /** 系统安装器要求的 APK MIME。 */
    private static final String APK_MIME = "application/vnd.android.package-archive";

    /** ApkProvider 的 authority，须与 AndroidManifest.xml 中声明一致。 */
    private static final String APK_AUTHORITY = "com.beiyuyan.wenyan.fileprovider";

    /** App 私有文件备份：即使 WebView 存储被清，进度 / 错词本也能自愈恢复。 */
    private static final String BACKUP_FILE = "wenyan_backup.json";
    private static final String BACKUP_TMP = "wenyan_backup.json.tmp";

    /**
     * 页面「音量键翻题」开关状态。由 {@code WenyanVolume.setEnabled} 从 JS 同步，
     * {@link #onKeyDown} 读取它决定是否拦截音量键。volatile：JS 桥线程写、UI 线程读。
     */
    private volatile boolean volumeKeyEnabled = false;

    /**
     * 页面上报的「应用内是否还能再退一级」状态。由 {@code WenyanBack.setState} 从 JS 写，
     * {@link #onKeyDown} 读取它决定是否拦截返回键。volatile：JS 桥线程写、UI 线程读。
     */
    private volatile boolean appCanGoBack = false;

    /** 承载全部界面的 WebView，返回键与销毁时需要使用。 */
    private WebView webView = null;

    /**
     * 已调起系统安装器、尚未得到安装结果（用户可能确认安装，也可能取消退出返回）。
     * 仅在 install() 中置 true，在从安装界面返回时于 onResume 清零并通知页面
     * 「安装包仍在，可直接重新打开安装界面」，避免页面永久停在「正在打开安装界面…」。
     */
    private volatile boolean awaitingInstallResult = false;
    private volatile long installLaunchedAt = 0L;


    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 发布包关闭 WebView 远程调试接口。
        WebView.setWebContentsDebuggingEnabled(false);

        webView = new WebView(this);
        setContentView(webView);

        // JS 接口必须在任何页面加载之前注册。
        configureWebView(webView);

        loadPage();
    }

    /**
     * 逐项配置 WebSettings（10 项，与上一版一致，未删减）。
     *
     * <p>其中 {@code setAllowFileAccessFromFileURLs} 与
     * {@code setAllowUniversalAccessFromFileURLs} 是 {@code file://} 页面内联 JS
     * 读写 localStorage、以及跨域 fetch 版本清单的关键开关。
     *
     * @param web 待配置的 WebView 实例，非 null
     */
    private void configureWebView(WebView web) {
        WebSettings settings = web.getSettings();

        // 脚本与本地存储：React 构建产物 + 状态持久化。
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);

        // file:// 资源访问与跨 file 源访问（localStorage 持久化 + 清单 fetch 关键）。
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);

        // 固定文字缩放，避免系统字体设置破坏排版。
        settings.setTextZoom(100);

        // 所有导航留在壳内，不跳出外部浏览器。
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());

        // 暴露外部浏览器、音量键控制、数据备份、应用内更新与返回键桥接；必须早于 loadDataWithBaseURL。
        web.addJavascriptInterface(new ExternalBridge(), JS_EXTERNAL_NAME);
        web.addJavascriptInterface(new VolumeBridge(), JS_VOLUME_NAME);
        web.addJavascriptInterface(new BackupBridge(), JS_BACKUP_NAME);
        web.addJavascriptInterface(new UpdateBridge(), JS_UPDATE_NAME);
        web.addJavascriptInterface(new BackBridge(), JS_BACK_NAME);
    }

    /**
     * 读取资产，把兼容层脚本插到 {@code <head>} 之后，再用
     * {@link WebView#loadDataWithBaseURL} 以原始 file:// 源加载。
     *
     * <p>注入顺序（严格早于页面内联 React 脚本）：
     * ① 把注入块源码转义后挂到 {@code window.__WENYAN_BOOTSTRAP__}；
     * ② {@code update-config.js}，须早于 {@code src/update.js} 读取
     *    {@code window.__UPDATE_BASE__}。
     *
     * <p>绝不使用 shouldInterceptRequest：部分 WebView 版本对 file:// 主文档不触发拦截。
     */
    private void loadPage() {
        String patched = null;
        try {
            String html = readAsset(ASSET_INDEX);
            String config = readAsset(ASSET_UPDATE_CONFIG);
            String bootstrap = "<script>\n" + config + "\n</script>";
            String bootstrapStore = "<script>window.__WENYAN_BOOTSTRAP__ = "
                    + toJsStringLiteral(bootstrap) + ";</script>";
            String injection = bootstrapStore + "\n" + bootstrap;
            // quoteReplacement 保护脚本中的 $ 与反斜杠，避免被当作正则替换元字符。
            patched = html.replaceFirst("(?i)<head>",
                    Matcher.quoteReplacement("<head>\n" + injection));
        } catch (IOException ignored) {
            patched = null;
        }

        if (patched != null) {
            webView.loadDataWithBaseURL(ASSET_BASE_URL, patched, "text/html", "utf-8", null);
        } else {
            webView.loadUrl(APP_URL);
        }
    }

    /**
     * 把任意文本转成安全的 JS 字符串字面量。
     *
     * <p>特别把 {@code <} / {@code >} / {@code &} 转成 {@code \\uXXXX}，避免注入块里
     * 出现的 {@code </script>} 提前闭合外层 {@code <script>}。
     *
     * @param raw 原始文本，非 null
     * @return 带双引号的 JS 字符串字面量
     */
    private static String toJsStringLiteral(String raw) {
        StringBuilder out = new StringBuilder(raw.length() + 2);
        out.append('"');
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            switch (c) {
                case '\\': out.append("\\\\"); break;
                case '"': out.append("\\\""); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                case '<': out.append("\\u003C"); break;
                case '>': out.append("\\u003E"); break;
                case '&': out.append("\\u0026"); break;
                default:
                    if (c < 0x20) {
                        out.append(String.format("\\u%04X", (int) c));
                    } else {
                        out.append(c);
                    }
            }
        }
        out.append('"');
        return out.toString();
    }

    /**
     * 以 UTF-8 读取 assets 下的文本文件。
     *
     * @param name 资产文件名，非 null
     * @return 文件全文
     * @throws IOException 资产不存在或读取失败
     */
    private String readAsset(String name) throws IOException {
        InputStream in = getAssets().open(name);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int count;
            while ((count = in.read(buffer)) != -1) {
                out.write(buffer, 0, count);
            }
            return out.toString("UTF-8");
        } finally {
            in.close();
        }
    }

    /**
     * 用系统浏览器 / Intent 打开官网下载页。
     *
     * <p>非静默安装：下载并校验通过后调起系统安装器；用户仍需在系统界面确认。
     * 全部交给系统浏览器与系统安装器完成。仅接受 http/https，拒绝其它 scheme。
     */
    private final class ExternalBridge {

        /** @param url 官网下载页绝对地址（含查询串凭据） */
        @JavascriptInterface
        public void open(String url) {
            if (url == null) {
                return;
            }
            final String target = url.trim();
            Uri uri = Uri.parse(target);
            if (!"http".equalsIgnoreCase(uri.getScheme())
                    && !"https".equalsIgnoreCase(uri.getScheme())) {
                return;
            }
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {
                    // 无可用浏览器时静默跳过，不影响离线主流程。
                }
            });
        }
    }

    /**
     * 接收页面「音量键翻题」开关状态（背群英同款）。
     *
     * <p>只有用户在背诵页把开关打开、且还停在背诵页、非闪卡模式时，页面才会
     * 传 true；此时音量上 / 下键被本 Activity 消费并转发到页面翻到下一题，
     * 系统音量条与音量变化都不发生。关掉开关或离开背诵页后，音量键完全交回系统，
     * 用户可照常调音量。与 {@link #onKeyDown} 用 volatile 字段沟通，
     * 无跨线程回调，按键判定保持同步。
     */
    private final class VolumeBridge {

        /** @param on 是否接管音量键用于翻题 */
        @JavascriptInterface
        public void setEnabled(boolean on) {
            volumeKeyEnabled = on;
        }
    }

    /**
     * 全量数据快照的 App 私有文件备份。
     *
     * <p>页面每次业务数据变化后（防抖 1.2 秒）把快照文本同步写进
     * {@code getFilesDir()/wenyan_backup.json}。WebView 的 localStorage 可能因
     * 系统清理存储、WebView 数据重置等原因整体丢失，而 App 私有文件只在卸载
     * App 时才会删除；页面启动检测到业务数据全空时，会先读这份文件写回
     * localStorage，实现「升级 / 清理后数据不丢」。
     *
     * <p>写入采用「先写临时文件、再原子改名」，避免写一半崩溃留下损坏快照；
     * 三个方法都 synchronized，防止 JS 连续调用交错。所有异常静默降级，
     * 绝不影响背诵主流程。
     */
    private final class BackupBridge {

        /** @param json 全量快照文本（含 app / kind / v / at / data） */
        @JavascriptInterface
        public synchronized void saveBackup(String json) {
            if (json == null) return;
            try {
                FileOutputStream out = openFileOutput(BACKUP_TMP, MODE_PRIVATE);
                try {
                    out.write(json.getBytes("UTF-8"));
                    out.flush();
                } finally {
                    out.close();
                }
                File tmp = getFileStreamPath(BACKUP_TMP);
                File dst = getFileStreamPath(BACKUP_FILE);
                if (dst.exists() && !dst.delete()) { /* 忽略，下面走直接写兜底 */ }
                if (!tmp.renameTo(dst)) {
                    FileOutputStream direct = openFileOutput(BACKUP_FILE, MODE_PRIVATE);
                    try {
                        direct.write(json.getBytes("UTF-8"));
                        direct.flush();
                    } finally {
                        direct.close();
                    }
                }
            } catch (Exception ignored) {
                // 存储不可用 / 空间不足：页面仍保留 localStorage 与影子备份
            }
        }

        /** @return 备份文件全文；不存在或异常时返回空串 */
        @JavascriptInterface
        public synchronized String loadBackup() {
            try {
                File file = getFileStreamPath(BACKUP_FILE);
                if (!file.exists()) return "";
                FileInputStream in = openFileInput(BACKUP_FILE);
                try {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buffer = new byte[8192];
                    int count;
                    while ((count = in.read(buffer)) != -1) {
                        out.write(buffer, 0, count);
                    }
                    return out.toString("UTF-8");
                } finally {
                    in.close();
                }
            } catch (Exception ignored) {
                return "";
            }
        }

        /** 用户主动「重置全部数据」时调用，避免重置后备份把旧数据带回来。 */
        @JavascriptInterface
        public synchronized void clearBackup() {
            try { deleteFile(BACKUP_FILE); } catch (Exception ignored) { }
            try { deleteFile(BACKUP_TMP); } catch (Exception ignored) { }
        }
    }

    /**
     * 自写轻量内容提供器：仅把已下载到 App 私有目录的 APK 以
     * {@code content://com.beiyuyan.wenyan.fileprovider/<name>} 暴露给系统安装器。
     *
     * <p>目标 SDK 34 下 {@code file://} 分享会被 {@code FileUriExposedException}
     * 拒绝，而 androidx 的 {@code FileProvider} 又引入第三方库；这里用 ~40 行的
     * {@link ContentProvider} 替代，只实现安装器真正需要的
     * {@link #openFile}、{@link #query}（含 DISPLAY_NAME / SIZE）与
     * {@link #getType}，零额外依赖。provider 声明 {@code exported=false} +
     * {@code grantUriPermissions=true}，安装 Intent 带
     * {@code FLAG_GRANT_READ_URI_PERMISSION} 即可被跨进程读取。
     */
    public static final class ApkProvider extends ContentProvider {

        /** 由下载文件名生成可被本 Provider 解析的 content URI。 */
        static Uri getUriFor(File apk) {
            return Uri.parse("content://" + APK_AUTHORITY + "/" + apk.getName());
        }

        /**
         * APK 落盘目录：优先 App 私有外部存储，暂不可用时退回内部私有目录。
         * 下载端（UpdateBridge）与读取端（本 Provider）必须共用同一套解析逻辑，
         * 否则回退时会出现「下载到 A 目录、Provider 去 B 目录找」，安装器读不到 APK。
         * getExternalFilesDir(null) 在外部存储卸载 / 部分模拟器上会返回 null，
         * 直接 new File(null, ...) 会抛 NPE，这里逐层兜底。
         */
        static File apkDir(Context ctx) {
            File base = null;
            if (ctx != null) {
                base = ctx.getExternalFilesDir(null);
                if (base == null) base = ctx.getFilesDir();
            }
            if (base == null) return null;
            File dir = new File(base, APK_DIR);
            if (!dir.isDirectory() && !dir.mkdirs() && !dir.isDirectory()) return null;
            return dir;
        }

        /** 把 URI 末段映射回落盘目录下的 APK 文件（做文件名净化）。 */
        private File resolve(Uri uri) {
            if (uri == null) return null;
            String name = uri.getLastPathSegment();
            if (name == null) return null;
            // 仅保留安全字符，杜绝路径穿越。
            name = name.replaceAll("[^a-zA-Z0-9._-]", "_");
            File dir = apkDir(getContext());
            if (dir == null) return null;
            return new File(dir, name);
        }

        @Override
        public boolean onCreate() {
            return true;
        }

        @Override
        public String getType(Uri uri) {
            return APK_MIME;
        }

        @Override
        public Cursor query(Uri uri, String[] projection, String selection,
                            String[] selectionArgs, String sortOrder) {
            MatrixCursor cursor = new MatrixCursor(
                    new String[]{ OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
            File file = resolve(uri);
            if (file != null && file.exists()) {
                cursor.addRow(new Object[]{ file.getName(), file.length() });
            } else {
                cursor.addRow(new Object[]{ APK_FILE_NAME, 0L });
            }
            return cursor;
        }

        @Override
        public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
            File file = resolve(uri);
            if (file == null || !file.exists()) {
                throw new FileNotFoundException("APK 未找到: " + uri);
            }
            return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
        }

        @Override
        public Uri insert(Uri uri, ContentValues values) {
            return null;
        }

        @Override
        public int update(Uri uri, ContentValues values, String selection, String[] args) {
            return 0;
        }

        @Override
        public int delete(Uri uri, String selection, String[] args) {
            return 0;
        }
    }

    /**
     * 应用内更新桥：网页调用 {@code WenyanUpdate.downloadVerified(...)} 后，在后台线程用
     * {@link HttpURLConnection} 把 APK 下到 App 私有目录的临时文件，流式计算 SHA-256 并
     * 核对清单 apkSha256 / apkSize；校验通过才改名为最终 APK 并用 {@code content://}
     * 调起系统安装器。校验失败删除临时文件、自动切换备用源；两源均失败则回调
     * {@code verify_failed}，绝不调起安装器。进度与状态经
     * {@code window.__wenyanApkProgress(percent, status)} 实时回传页面。
     */
    private final class UpdateBridge {

        /** 下载目录：与 ApkProvider 共用解析逻辑，确保下载与安装器读取同一路径。 */
        private File apkDir() {
            return ApkProvider.apkDir(MainActivity.this);
        }

        /** 把进度 / 状态回传给页面（必须在 UI 线程调用 evaluateJavascript）。 */
        private void reportJs(final int percent, final String status) {
            runOnUiThread(() -> {
                WebView web = webView;
                if (web == null) return;
                try {
                    web.evaluateJavascript(
                            "window.__wenyanApkProgress && window.__wenyanApkProgress("
                                    + percent + ",'" + status + "')", null);
                } catch (Exception ignored) {
                    // 页面已销毁时忽略。
                }
            });
        }

        private void report(final int percent, final String status) {
            reportJs(percent, status);
        }

        /** 调起系统安装器；失败回传 error。安装包保留在私有目录，取消安装后可直接复装。 */
        private void install(File apk) {
            if (apk == null || !apk.exists()) {
                report(-1, "error");
                return;
            }
            runOnUiThread(() -> {
                try {
                    Uri uri = ApkProvider.getUriFor(apk);
                    Intent intent = new Intent(Intent.ACTION_VIEW);
                    intent.setDataAndType(uri, APK_MIME);
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    installLaunchedAt = System.currentTimeMillis();
                    awaitingInstallResult = true;
                    startActivity(intent);
                    report(100, "installing");
                } catch (Exception ignored) {
                    awaitingInstallResult = false;
                    report(-1, "error");
                }
            });
        }

        /** 旧接口兼容层：无期望哈希时仍走临时文件与安装流程，新客户端请调用 downloadVerified。 */
        @JavascriptInterface
        public void download(String url) {
            downloadVerified(url, "", "", -1L);
        }

        /**
         * 查询私有目录里是否已有与目标版本一致、通过 SHA-256 校验的完整安装包。
         * 供页面判断「已下载完成，可直接安装」，不产生任何网络请求或文件改动。
         */
        @JavascriptInterface
        public boolean hasCachedApk(String expectedSha, long expectedSize) {
            String sha = expectedSha == null ? "" : expectedSha.trim().toLowerCase(Locale.ROOT);
            long size = expectedSize > 0 ? expectedSize : -1L;
            File dir = apkDir();
            if (dir == null) return false;
            return cacheMatches(new File(dir, APK_FILE_NAME), sha, size);
        }

        /**
         * 带完整性校验的应用内下载。
         *
         * <p>修复「退出安装后又要重新下载」：进入下载流程前先校验已缓存的
         * {@code update.apk} 是否与清单期望 SHA-256 / 大小一致；一致则直接调起安装器，
         * 不联网、不删缓存。版本变化或缓存损坏时才清理旧包并下载新包。
         * 下载中断后的 {@code update.apk.part} 支持 HTTP Range 断点续传，
         * 最终仍以整包 SHA-256 为准，绝不把残缺包交给安装器。
         *
         * @param primaryUrl   主源直链（清单 apkUrlCdn 或 apkUrl）
         * @param fallbackUrl  备用源直链（可空）
         * @param expectedSha  清单 apkSha256（64 位十六进制，可空时仅校验大小）
         * @param expectedSize 清单 apkSize（>0 时校验）
         */
        @JavascriptInterface
        public void downloadVerified(String primaryUrl, String fallbackUrl,
                                     String expectedSha, long expectedSize) {
            final String sha = expectedSha == null ? "" : expectedSha.trim().toLowerCase(Locale.ROOT);
            final long size = expectedSize > 0 ? expectedSize : -1L;
            final String[] sources = { primaryUrl, fallbackUrl };
            new Thread(() -> {
                File dir = apkDir();
                if (dir == null) {
                    // 内外存储都不可用：直接回报失败，不再 new File(null,...) 崩溃。
                    report(-1, "error");
                    return;
                }
                File part = new File(dir, APK_PART_FILE_NAME);
                File finalApk = new File(dir, APK_FILE_NAME);
                // 命中同版本已校验缓存：直接复装，不再重复下载。
                if (cacheMatches(finalApk, sha, size)) {
                    install(finalApk);
                    return;
                }
                // 缓存是旧版本或已损坏，清理后再下新包。
                cleanup(finalApk);
                boolean sawVerifyFail = false;
                for (String raw : sources) {
                    if (raw == null || raw.trim().isEmpty()) continue;
                    String target = raw.trim();
                    try {
                        URL u = new URL(target);
                        String proto = u.getProtocol();
                        if (!"http".equals(proto) && !"https".equals(proto)) continue;
                    } catch (Exception ignored) {
                        continue;
                    }
                    if (!downloadAndVerify(target, part, sha, size)) {
                        sawVerifyFail = true;
                        continue;
                    }
                    if (finalApk.exists() && !finalApk.delete()) { /* 尝试重命名覆盖 */ }
                    if (part.renameTo(finalApk)) {
                        install(finalApk);
                        return;
                    }
                    sawVerifyFail = true;
                    cleanup(part);
                }
                report(-1, sawVerifyFail ? "verify_failed" : "error");
            }).start();
        }

        /**
         * 校验已落盘 APK 是否与清单期望值一致。
         * 要求 SHA-256 非空且严格相等；期望大小 >0 时同时比对长度，杜绝旧版本或半包误命中。
         */
        private boolean cacheMatches(File apk, String sha, long size) {
            if (apk == null || !apk.isFile() || sha.isEmpty()) return false;
            if (apk.length() < 1024) return false;
            if (size > 0 && apk.length() != size) return false;
            MessageDigest digest;
            try {
                digest = MessageDigest.getInstance("SHA-256");
            } catch (Exception ignored) {
                return false;
            }
            FileInputStream fis = null;
            try {
                fis = new FileInputStream(apk);
                byte[] buf = new byte[16384];
                int n;
                while ((n = fis.read(buf)) > 0) digest.update(buf, 0, n);
                return sha.equals(hexOf(digest.digest()));
            } catch (Exception ignored) {
                return false;
            } finally {
                try { if (fis != null) fis.close(); } catch (Exception ignored) { /* 忽略 */ }
            }
        }

        /** 下载到临时文件并流式计算 SHA-256；支持 Range 续传，整包校验失败时退化为全量重下一次。 */
        private boolean downloadAndVerify(String target, File part, String sha, long size) {
            long resumeFrom = (size > 0 && part.isFile()
                    && part.length() > 0 && part.length() < size) ? part.length() : 0L;
            if (downloadOnce(target, part, sha, size, resumeFrom)) return true;
            cleanup(part);
            // 续传若因服务端 Range 实现异常 / 缓存代理返回错片段而失败，全量重下一次。
            if (resumeFrom > 0 && downloadOnce(target, part, sha, size, 0L)) return true;
            cleanup(part);
            return false;
        }

        /** 单次下载尝试：resumeFrom>0 时请求 Range，仅收到 206 且起点一致才追加。 */
        private boolean downloadOnce(String target, File part, String sha, long size, long resumeFrom) {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            try {
                conn = (HttpURLConnection) new URL(target).openConnection();
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(20000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("Accept-Encoding", "identity");
                if (resumeFrom > 0) {
                    conn.setRequestProperty("Range", "bytes=" + resumeFrom + "-");
                }
                final int code = conn.getResponseCode();
                if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
                final String rangeHeader = conn.getHeaderField("Content-Range");
                final boolean append = (code == 206 && resumeFrom > 0);
                if (append && rangeStart(rangeHeader) != resumeFrom) return false;
                long total = append ? rangeTotal(rangeHeader) : conn.getContentLength();
                if (total <= 0 && size > 0) total = size;
                MessageDigest digest = sha.isEmpty() ? null : MessageDigest.getInstance("SHA-256");
                long got = 0;
                if (append) {
                    // 流式喂入已有片段以计算整包哈希，避免整文件读入内存。
                    FileInputStream existing = null;
                    try {
                        existing = new FileInputStream(part);
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = existing.read(buf)) > 0) {
                            if (digest != null) digest.update(buf, 0, n);
                            got += n;
                        }
                    } finally {
                        try { if (existing != null) existing.close(); } catch (Exception ignored) { /* 忽略 */ }
                    }
                    if (got != resumeFrom) return false;
                    fos = new FileOutputStream(part, true);
                } else {
                    fos = new FileOutputStream(part);
                }
                in = conn.getInputStream();
                byte[] buf = new byte[16384];
                long lastPct = -1;
                int n;
                while ((n = in.read(buf)) > 0) {
                    fos.write(buf, 0, n);
                    if (digest != null) digest.update(buf, 0, n);
                    got += n;
                    if (total > 0) {
                        long pct = (got * 100) / total;
                        if (pct != lastPct) {
                            lastPct = pct;
                            report((int) pct, "downloading");
                        }
                    }
                }
                fos.flush();
                report(100, digest == null ? "downloading" : "verifying");
                if (size > 0 && got != size) {
                    cleanup(part);
                    return false;
                }
                if (digest != null && !sha.equals(hexOf(digest.digest()))) {
                    cleanup(part);
                    return false;
                }
                return true;
            } catch (Exception ignored) {
                cleanup(part);
                return false;
            } finally {
                try { if (fos != null) fos.close(); } catch (Exception ignored) { /* 忽略 */ }
                try { if (in != null) in.close(); } catch (Exception ignored) { /* 忽略 */ }
                try { if (conn != null) conn.disconnect(); } catch (Exception ignored) { /* 忽略 */ }
            }
        }

        /** 解析 Content-Range: bytes <start>-<end>/<total> 的起始字节；无法解析返回 -1。 */
        private long rangeStart(String header) {
            if (header == null) return -1L;
            String s = header.trim();
            if (s.regionMatches(true, 0, "bytes", 0, 5)) s = s.substring(5).trim();
            int slash = s.indexOf('/');
            if (slash >= 0) s = s.substring(0, slash);
            int dash = s.indexOf('-');
            if (dash <= 0) return -1L;
            try { return Long.parseLong(s.substring(0, dash).trim()); }
            catch (Exception ignored) { return -1L; }
        }

        /** 解析 Content-Range: bytes <start>-<end>/<total> 的总字节数；未知返回 -1。 */
        private long rangeTotal(String header) {
            if (header == null) return -1L;
            int slash = header.lastIndexOf('/');
            if (slash < 0) return -1L;
            try { return Long.parseLong(header.substring(slash + 1).trim()); }
            catch (Exception ignored) { return -1L; }
        }

        /** 删除临时文件，失败不留半包。 */
        private void cleanup(File file) {
            try { if (file.exists()) file.delete(); } catch (Exception ignored) { /* 忽略 */ }
        }

        /** 字节数组转小写十六进制 SHA-256。 */
        private String hexOf(byte[] bytes) {
            StringBuilder sb = new StringBuilder(bytes.length * 2);
            for (byte b : bytes) sb.append(String.format(Locale.ROOT, "%02x", b & 0xff));
            return sb.toString();
        }

        /** 当前环境是否支持应用内安装（页面据此决定走软件内下载还是跳官网）。 */
        @JavascriptInterface
        public boolean supported() {
            return true;
        }
    }

    /**
     * 返回键逐级返回桥：页面上报「应用内是否还能再退一级」。
     * 主线程在 {@link #onKeyDown} 读 appCanGoBack 决定是否拦截返回键。
     */
    private final class BackBridge {
        @JavascriptInterface
        public void setState(boolean canGoBack) {
            appCanGoBack = canGoBack;
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // 返回键：应用内逐级返回，而不是直接退出。
        // 单页应用里 webView.canGoBack() 恒为 false（无多页历史），旧逻辑会让一次返回即退出。
        // 改由 JS 维护的 appCanGoBack 决定：能在应用内再退一级就调 window.__wenyanBack()
        // 逐级返回（词条详情 -> 词库列表、课文详情 -> 篇目列表、温习 -> 背诵、非背诵 Tab -> 背诵），
        // 只有在应用内已无上一级时才退出应用。
        if (keyCode == KeyEvent.KEYCODE_BACK && webView != null && appCanGoBack) {
            try {
                webView.evaluateJavascript("window.__wenyanBack && window.__wenyanBack()", null);
            } catch (Exception ignored) {
                // 页面尚未挂载或已销毁时忽略，回调里已做存在性判定。
            }
            return true;
        }

        // 音量键翻到下一题：开关开启时拦截音量上 / 下键，转发给页面的
        // window.__wenyanVolumeKey('up'|'down')；消费按键，不再改系统音量。
        // 页面侧只在答题完成（DONE）后翻题，未答完给轻提示，避免跳过作答。
        if (volumeKeyEnabled
                && (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN)) {
            final String dir = keyCode == KeyEvent.KEYCODE_VOLUME_UP ? "up" : "down";
            runOnUiThread(() -> {
                WebView web = webView;
                if (web != null) {
                    try {
                        web.evaluateJavascript(
                                "window.__wenyanVolumeKey && window.__wenyanVolumeKey('" + dir + "')",
                                null);
                    } catch (Exception ignored) {
                        // 页面已销毁 / 尚未挂载时忽略，回调里已做存在性判定。
                    }
                }
            });
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // 从系统安装界面返回：区分「刚调起安装器的瞬时回调」与「用户看完安装界面后退出」。
        // 部分机型在 startActivity 后极短时间内会先回调一次 onResume，故用 500ms 去抖。
        if (awaitingInstallResult && System.currentTimeMillis() - installLaunchedAt > 500L) {
            awaitingInstallResult = false;
            runOnUiThread(() -> {
                WebView web = webView;
                if (web == null) return;
                try {
                    web.evaluateJavascript(
                            "window.__wenyanApkProgress && window.__wenyanApkProgress(100,'installing_back')",
                            null);
                } catch (Exception ignored) {
                    // 页面已销毁时忽略。
                }
            });
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
