package com.beiyuyan.wenyan;

import android.app.Activity;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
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
 * 核心背诵、词库、听读、朗读与进度始终完全离线可用，检查更新失败静默跳过。
 * 不依赖 AppCompat / AndroidX / 任何第三方库。
 *
 * <p>更新检查采用「WebView 内 JS fetch」而非 {@code HttpURLConnection}：清单解析、
 * 相对路径 new URL 解析、查询串透传、版本闸门与双通道状态机全部在
 * {@code src/update.js} 里与网页版共用同一套代码，Java 层无需重复实现协议，
 * 也不会因为原生下载逻辑与页面状态分叉而产生不一致。
 *
 * <p>Android System WebView 通常不实现 Web Speech API 的 {@code speechSynthesis}，
 * 而页面朗读引擎在模块初始化时即写死能力判定。本类因此补齐三件事：
 * <ol>
 *   <li>用 {@link TextToSpeech} 提供 {@code WenyanTTS} 原生中文语音合成接口；</li>
 *   <li>用 {@code WenyanExternal.open()} 以系统浏览器 Intent 打开官网下载页
 *       （P0 不做应用内静默安装）；</li>
 *   <li>用 {@code WenyanVolume.setEnabled()} 接收页面「音量键翻题」开关状态，
 *       开启后 {@link #onKeyDown} 拦截音量上 / 下键转发给页面翻到下一题
 *       （背群英同款），关闭时交回系统正常调音量；</li>
 *   <li>用 {@link WebView#loadDataWithBaseURL} 在 {@code <head>} 之后、
 *       所有内联脚本之前注入 {@code assets/tts-bridge.js} 与
 *       {@code assets/update-config.js} 两个兼容层；</li>
 *   <li>用 {@code WenyanBackup} 把全量数据快照同步写进 App 私有文件，
 *       WebView 的 localStorage 被系统清理后仍能在启动时自动恢复，数据不丢失。</li>
 * </ol>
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

    /** 中文语音合成兼容层资产文件名。 */
    private static final String ASSET_TTS_BRIDGE = "tts-bridge.js";

    /** 构建期生成的 UPDATE_BASE 常量资产文件名（内容仅挂载 window.__UPDATE_BASE__）。 */
    private static final String ASSET_UPDATE_CONFIG = "update-config.js";

    /** 注入到 JS 全局的原生 TTS 接口名，须与 tts-bridge.js 内保持一致。 */
    private static final String JS_INTERFACE_NAME = "WenyanTTS";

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

    /** 原生中文语音合成引擎；未完成初始化时为 null。 */
    private volatile TextToSpeech tts = null;

    /** 引擎是否已完成 onInit 且中文（Locale.CHINA）可用。 */
    private volatile boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 发布包关闭 WebView 远程调试接口。
        WebView.setWebContentsDebuggingEnabled(false);

        webView = new WebView(this);
        setContentView(webView);

        // JS 接口必须在任何页面加载之前注册。
        configureWebView(webView);

        // 听读功能已下线：不再初始化或注入原生 TTS 接口，保留 TtsBridge 类仅为最小兼容层。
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

    /** 创建 TextToSpeech，onInit 成功后校验中文可用性并挂上播放进度回调。 */
    private void initTextToSpeech() {
        try {
            tts = new TextToSpeech(this, status -> {
                TextToSpeech engine = tts;
                if (status != TextToSpeech.SUCCESS || engine == null) {
                    ttsReady = false;
                    return;
                }

                boolean chineseAvailable = false;
                try {
                    // 缺数据 / 不支持中文时返回负值，graceful 降级为不出声，不抛异常。
                    int result = engine.setLanguage(Locale.CHINA);
                    chineseAvailable = result != TextToSpeech.LANG_MISSING_DATA
                            && result != TextToSpeech.LANG_NOT_SUPPORTED;
                } catch (Exception ignored) {
                    chineseAvailable = false;
                }

                if (chineseAvailable) {
                    try {
                        engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override
                            public void onStart(String utteranceId) {
                                // 无需额外处理：页面在 speak 时已切换可视段落。
                            }

                            @Override
                            public void onDone(String utteranceId) {
                                notifyEnd(utteranceId);
                            }

                            @Override
                            public void onError(String utteranceId) {
                                // 引擎把 onend / onerror 都绑定到同一个推进函数，出错也必须推进。
                                notifyEnd(utteranceId);
                            }

                            @Override
                            public void onError(String utteranceId, int errorCode) {
                                notifyEnd(utteranceId);
                            }
                        });
                    } catch (Exception ignored) {
                        chineseAvailable = false;
                    }
                }
                ttsReady = chineseAvailable;
            });
        } catch (Exception ignored) {
            // 系统完全没有 TTS 服务：保持未就绪，页面走静默推进 / 原生实现兜底。
            tts = null;
            ttsReady = false;
        }
    }

    /**
     * 读取资产，把兼容层脚本插到 {@code <head>} 之后，再用
     * {@link WebView#loadDataWithBaseURL} 以原始 file:// 源加载。
     *
     * <p>注入顺序（严格早于页面内联 React 脚本）：
     * ① 把注入块源码转义后挂到 {@code window.__WENYAN_BOOTSTRAP__}；
     * ② {@code update-config.js}，须早于 {@code src/update.js} 读取
     *    {@code window.__UPDATE_BASE__}。听读兼容层已停止注入。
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
     * 把播放结束（成功或失败）回传给页面，执行并清除 JS 侧回调，驱动下一段。
     *
     * @param utteranceId 由 tts-bridge.js 生成的朗读段 id
     */
    private void notifyEnd(String utteranceId) {
        if (utteranceId == null) {
            return;
        }
        final String id = sanitizeId(utteranceId);
        // evaluateJavascript 必须在 UI 线程调用；UtteranceProgressListener 回调在 binder 线程。
        runOnUiThread(() -> {
            WebView web = webView;
            if (web != null) {
                try {
                    web.evaluateJavascript(
                            "window.__wenyanEnd && window.__wenyanEnd('" + id + "')", null);
                } catch (Exception ignored) {
                    // 页面已销毁时忽略，避免 onDestroy 竞态抛异常。
                }
            }
        });
    }

    /**
     * 仅保留安全字符，避免拼接进 JS 字符串字面量时发生注入。
     *
     * @param raw 原始 id
     * @return 只含字母、数字、下划线、连字符的 id
     */
    private static String sanitizeId(String raw) {
        StringBuilder builder = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')
                    || (c >= '0' && c <= '9') || c == '_' || c == '-') {
                builder.append(c);
            }
        }
        return builder.length() == 0 ? "wy_unknown" : builder.toString();
    }

    /**
     * 暴露给页面的原生中文语音合成接口。
     *
     * <p>{@code @JavascriptInterface} 方法运行在 WebView 的 JavaBridge 线程，
     * 所有 TextToSpeech / WebView 操作都切回 UI 线程执行。
     */
    private final class TtsBridge {

        /** 朗读一段文本；结束（或失败）后 Java 侧回调 window.__wenyanEnd(id)。 */
        @JavascriptInterface
        public void speak(String text, double rate, String id) {
            final String content = text == null ? "" : text;
            final float speechRate = (float) (!Double.isNaN(rate) && rate > 0 && rate <= 4
                    ? rate : 1.0);
            final String utteranceId = sanitizeId(id == null ? "wy_unknown" : id);

            runOnUiThread(() -> {
                TextToSpeech engine = tts;
                if (!ttsReady || engine == null) {
                    // 未就绪直接回调，避免朗读序列永久等待。
                    notifyEnd(utteranceId);
                    return;
                }

                boolean dispatched = false;
                try {
                    engine.setSpeechRate(speechRate);
                    Bundle params = new Bundle();
                    params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM,
                            AudioManager.STREAM_MUSIC);
                    params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID,
                            utteranceId);
                    dispatched = engine.speak(content, TextToSpeech.QUEUE_FLUSH,
                            params, utteranceId) == TextToSpeech.SUCCESS;
                } catch (Exception ignored) {
                    dispatched = false;
                }

                if (!dispatched) {
                    notifyEnd(utteranceId);
                }
            });
        }

        /** 打断当前朗读；页面切换 / 停止按钮会调用 window.speechSynthesis.cancel()。 */
        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> {
                TextToSpeech engine = tts;
                if (engine != null) {
                    try {
                        engine.stop();
                    } catch (Exception ignored) {
                        // 引擎已 shutdown 时忽略。
                    }
                }
            });
        }

        /** @return TTS 是否已完成初始化且中文可用 */
        @JavascriptInterface
        public boolean ready() {
            return ttsReady && tts != null;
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
        private void report(final int percent, final String status) {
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

        /** 调起系统安装器；失败回传 error。 */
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
                    startActivity(intent);
                    report(100, "installing");
                } catch (Exception ignored) {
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
         * 带完整性校验的应用内下载。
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

        /** 下载到临时文件并流式计算 SHA-256；大小或哈希不匹配一律删除并返回 false。 */
        private boolean downloadAndVerify(String target, File part, String sha, long size) {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            try {
                cleanup(part);
                conn = (HttpURLConnection) new URL(target).openConnection();
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(20000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("Accept-Encoding", "identity");
                final int code = conn.getResponseCode();
                if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
                final long total = conn.getContentLength();
                MessageDigest digest = sha.isEmpty() ? null : MessageDigest.getInstance("SHA-256");
                in = conn.getInputStream();
                fos = new FileOutputStream(part);
                byte[] buf = new byte[16384];
                long got = 0;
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
    protected void onDestroy() {
        TextToSpeech engine = tts;
        tts = null;
        ttsReady = false;
        if (engine != null) {
            try {
                engine.stop();
            } catch (Exception ignored) {
                // 停止失败不阻塞销毁。
            }
            try {
                engine.shutdown();
            } catch (Exception ignored) {
                // 释放失败不阻塞销毁。
            }
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
