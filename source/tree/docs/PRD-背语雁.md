# 《背语雁》增量 PRD —— 更名 / 官网 / 更新协议（v1.0.0 首发）

> 产品经理：许清楚　｜　文档版本：v1.0　｜　状态：待主理人拍板项见 §7　｜　全程简体中文
>
> **本文是增量规格**，不替代 `docs/PRD.md`。`docs/PRD.md` 与 `docs/QA报告.md` 作为**更名前历史归档，保留不改**；本文档在此声明：自 v1.0.0 起产品正式更名为 **「背语雁」**，历史文档中出现的「背群英·文言版」「文言群英」均为旧名，不再具有现行效力。
>
> 本文面向工程师，目标是「拿到即可实现」。本轮产品经理**只产出这一份文档**：不写应用代码、不写官网 HTML、不构建 APK、不执行发布；不修改 `docs/PRD.md`、`docs/QA报告.md`、`README.md`、`src/data/wordBank.js` 或任何源码。文中所有「须修改」项均为**实施阶段由工程师执行**。

---

## 0. 范围与基线

### 0.1 用户本轮原话与授权边界

| 用户原话 | 解释 |
|---|---|
| 「名字改为背语雁」 | 全量更名，覆盖成品、APK、PWA、官网、清单、文档，见 §1 |
| 「同样创建出官网」 | 对标原项目 `/site/index.html` 建一个站点根即官网的静态站，见 §3 |
| 「一样的更新逻辑」 | 复刻原项目 `version.json` / `app-update.json` 双清单协议与两条更新通道，见 §4 |
| 「把网址和 apk 安装包发我」 | 用户**本轮授权对外发布**。发布执行由主理人/工程师完成；本文档定义发布前必须满足的验收与 `UPDATE_BASE` 回填时序（§5.2） |

### 0.2 项目信息

| 项 | 内容 |
|---|---|
| Language | 简体中文（界面、词条、例句、官网文案、更新日志全部简体中文） |
| Product Name | **背语雁**（旧名「背群英·文言版」作废） |
| Project Name | `beiyuyan`（产品标识）；**工程目录 `/workspace/wenyan-recite/` 沿用不改**，避免破坏构建脚本、测试与 `UPDATE_BASE` 注入路径 |
| Programming Language | 沿用现有栈：React 19 + Vite 6 + `vite-plugin-singlefile` + 原生 CSS；安卓壳 Java 11 / minSdk 21 / targetSdk 34；**官网为纯静态单页 HTML + 内联 CSS/JS + 内联 SVG，无框架、无构建、无依赖** |
| 运行形态 | ① 单文件 HTML 双击版 ② PWA 网页版 `/app/` ③ 原生 WebView APK ④ 官网 `/` |
| 目标用户 | 高中生、高考语文一轮/二轮复习者、语文教师（与旧 PRD 一致，不重定义） |

### 0.3 三个正交产品目标

| # | 目标 | 可衡量标准 |
|---|---|---|
| G1 | **品牌一致性**：任何用户可见面只剩「背语雁」 | 对外发布产物中 `背群英` / `文言群英` 命中数为 0（扫描范围见 §6） |
| G2 | **官网可自证、可分发**：一个零外链静态站同时承担介绍、在线使用、更新清单、APK 分发 | 站点根 200；页面加载零非同源请求；下载区版本/体积/最低安卓版本全部来自 `version.json` |
| G3 | **更新不打断学习**：两条更新通道完全旁路于离线主流程 | 断网/清单不可达/校验失败时，背诵、听读、词库、错词本、朗读、进度持久化全部照常 |

### 0.4 用户故事（增量）

1. As a 备考学生，我更新到新包后 want 主屏幕、标题、图标、官网都叫「背语雁」，so that 不会误以为装了两个不同的 App。
2. As a 没装 APK 的学生，我 want 在官网直接点开网页版就能背，并看到当前版本与更新日志，so that 不装包也能用到最新内容。
3. As a 通勤中的学生，我 want 更新在后台静默完成、听读播放不被打断、进度不丢，so that 检查更新这件事我完全不必操心。

### 0.5 现有基线（本轮本地实测，直接采信）

| 项 | 实测值 |
|---|---|
| 成品 HTML | `/workspace/背群英文言版.html`，488463 字节，全内联；品牌字符串 4 处「背群英·文言版」+ 1 处「文言群英」 |
| 成品 APK | `/workspace/背群英文言版.apk`，213926 字节；包名 `com.gaokao.wenyan`；`versionCode=1` / `versionName=1.0`；label「背群英·文言版」；minSdk 21 / targetSdk 34；**当前零权限**；内置 `assets/tts-bridge.js`；v1+v2 自签名 |
| PWA | `deploy/index.html` 为跳转页；`deploy/site/app/` 含 `index.html` / `manifest.webmanifest` / `sw.js` / 3 图标；`manifest.name=背群英·文言版`、`short_name=文言群英`；SW `CACHE_PREFIX='wenyan-recite-pwa-'`、`CACHE_VERSION='v1'` |
| 版本清单 | 工程内**尚无** `version.json` / `app-update.json`，本轮需新建 |
| 图标语义 | 竹简 + 「文」字（`aria-label="背群英·文言版 文"`）；「我的」页头像字亦为「文」 |
| 品牌名命中 | 分布在 30+ 文件，绝大多数是文件头注释与 HTML meta；`src/data/wordBank.js` 仅文件头注释 1 处 |

---

## 1. 改名影响面清单（逐文件、逐字段）

### 1.1 品牌与包名决策

| 决策项 | 选定值 | 理由 |
|---|---|---|
| 产品名 | `背语雁` | 用户指定；不再带「·文言版」后缀，避免新旧名混用 |
| PWA `short_name` | `背语雁` | 仅 3 字，主屏名称无需另造简称，彻底清掉「文言群英」 |
| 安卓包名 | **`com.beiyuyan.wenyan`** | 与原 `com.gaokao.wenyan` **不同**：① 品牌拼音 `beiyuyan` 作为二级域，与旧 `com.gaokao.*` 家族彻底分离，用户同时装新旧包不会互相覆盖、签名冲突或数据串写；② 末段保留 `wenyan` 标明品类，便于后续排障；③ 清单 `packageName` 字段可做二次校验，防止客户端误读同域下其它站点的清单。注意包名变了 → 源码目录 `android/src/com/gaokao/wenyan/` 与 `MainActivity.java` 的 `package` 声明须同步迁移到 `com/beiyuyan/wenyan/` |
| 证书 CN | `CN=背语雁, O=Beiyuyan, C=CN`；alias `beiyuyan`；keystore 文件 `android/beiyuyan.keystore` | 需新建 keystore（旧 `wenyan.keystore` 的 CN 已固化，无法改写）。**后续所有「背语雁」版本必须复用这同一个 keystore**，否则同包名升级会因签名不一致被系统拒绝；旧 keystore 归档保留但不再使用 |
| 图标主字 | **「雁」**（备选「语」） | 「雁」是品牌名中唯一具象意象（鸿雁传书 ↔ 语言/记忆/传递），辨识度高于通用「文」字；竹简底图与主题蓝 `#3b82f6` 保留 |
| `/site/index.html` | **跳转到 `../` 的轻量跳转页**（不做官网副本） | 副本会使其相对路径 `./背语雁.apk` 错指到 `/site/背语雁.apk`；跳转页零维护、兼容原项目书签 |

> ⚠️ **改包名的必然后果（必须写进发布说明）**：新旧 APK 包名不同 → **无法覆盖安装**，且 Android WebView 的 `localStorage` 按应用数据目录隔离 → **旧版背词进度不会自动迁移**。处置见 §1.4。

### 1.2 逐文件逐字段清单

> 「本轮 PM」列一律为「否」：本轮只写本文档。全部改动由工程师在实施阶段执行。

| # | 文件（现状路径） | 字段 / 位置 | 改为 | 本轮 PM |
|---|---|---|---|---|
| 1 | `/workspace/背群英文言版.html` | 文件名 | `/workspace/背语雁.html` | 否 |
| 2 | 同上 | `<meta name="description">` | 「背语雁：在真实文言文例句里判断义项、说出现代意思」 | 否 |
| 3 | 同上 | `<title>` | `背语雁` | 否 |
| 4 | 同上 | `<meta name="apple-mobile-web-app-title">` | `文言群英` → `背语雁` | 否 |
| 5 | 同上 | `TopBar` 的 `<h1>` 可见品牌文字 | `背语雁` | 否 |
| 6 | 同上 | 「我的」页 `<h2 class="meInfo">` 可见品牌文字 | `背语雁` | 否 |
| 7 | `/workspace/背群英文言版.apk`、`.apk.idsig` | 产物文件名 | `/workspace/背语雁.apk`、`.apk.idsig`（重构建生成，不改名旧文件） | 否 |
| 8 | `wenyan-recite/index.html` | `description` / `title` / `apple-mobile-web-app-title` | 同 #2#3#4 | 否 |
| 9 | `wenyan-recite/vite.config.js` | `FINAL_HTML`（Unicode 转义路径） | 指向 `/workspace/背语雁.html` | 否 |
| 10 | `wenyan-recite/scripts/pwa.mjs` | 单文件 PWA 头注入的 `name` / `short_name` / `apple-mobile-web-app-title` / 跳转页 `<title>` / `<h1>` / `<a>` 文本 | 全部 `背语雁` | 否 |
| 11 | `wenyan-recite/package.json` | `description` | 「背语雁 —— 高中文言文实词虚词语境背诵软件（纯前端单文件）」 | 否 |
| 12 | `wenyan-recite/README.md` | **标题与全部正文**（实测 12 处「背群英」+ 1 处「文言群英」，含 APK 路径、包名、PWA 主屏名、图标说明、命令示例） | 全量替换；并补写官网、更新协议、`UPDATE_BASE` 章节 | 否 |
| 13 | `wenyan-recite/android/AndroidManifest.xml` | `package` | `com.beiyuyan.wenyan` | 否 |
| 14 | 同上 | `android:versionCode` / `android:versionName` | `100` / `1.0.0`（见 §2） | 否 |
| 15 | 同上 | `<uses-permission>` | 新增 `android.permission.INTERNET`（见 §4.7）；权限注释同步改写 | 否 |
| 16 | 同上 | `<activity android:name>` | `com.beiyuyan.wenyan.MainActivity` | 否 |
| 17 | `wenyan-recite/android/res/values/strings.xml` | `app_name` | `背语雁`（`application-label` 与 activity label 均引用此字段，一并生效） | 否 |
| 18 | `wenyan-recite/android/src/com/gaokao/wenyan/MainActivity.java` | `package` 声明 + 目录 | `com.beiyuyan.wenyan`，目录迁至 `src/com/beiyuyan/wenyan/` | 否 |
| 19 | 同上 | 类注释中产品名、成品 HTML 路径、零权限说明 | 更新为 `背语雁` / `/workspace/背语雁.html` / 权限说明改为「仅 INTERNET」 | 否 |
| 20 | `wenyan-recite/android/assets/index.html` | 与成品 HTML 逐字节一致的副本 | 由 `build-apk.sh` 从 `/workspace/背语雁.html` 复制；**构建期 `cmp -s` 校验须继续通过** | 否 |
| 21 | `wenyan-recite/android/assets/tts-bridge.js` | 文件头注释 | `背语雁` | 否 |
| 22 | `wenyan-recite/android/build-apk.sh` | `SOURCE_HTML` / `OUT_APK` | `/workspace/背语雁.html` / `/workspace/背语雁.apk` | 否 |
| 23 | 同上 | `KEYSTORE` / `KEY_ALIAS` / `KEY_DNAME` | `beiyuyan.keystore` / `beiyuyan` / `CN=背语雁, O=Beiyuyan, C=CN`（口令继续用环境变量注入，**不得写入文档或仓库**） | 否 |
| 24 | 同上 | 文件头注释、javac 源路径 | 新包名路径 + 新品牌名 | 否 |
| 25 | 同上 | **新增 `UPDATE_BASE` 读取与 `assets/update-config.js` 生成**（见 §4.3） | 构建期注入常量 | 否 |
| 26 | `wenyan-recite/android/gen-launcher-icons.py`、`scripts/gen-icons.py` | 图标主字与 `aria-label` | 「文」→「雁」，`aria-label="背语雁 雁"` | 否 |
| 27 | `wenyan-recite/pwa-assets/icon.svg`、`deploy/site/app/icon.svg` | `aria-label` | `背语雁 雁` | 否 |
| 28 | `wenyan-recite/pwa-assets/manifest.webmanifest`、`deploy/site/app/manifest.webmanifest` | `name` / `short_name` | 均为 `背语雁` | 否 |
| 29 | `wenyan-recite/pwa-assets/sw.js`、`deploy/site/app/sw.js` | `CACHE_PREFIX` / `CACHE_VERSION` | `beiyuyan-pwa-` / 与 `version` 同步（首发 `1.0.0`）；注释同步 | 否 |
| 30 | `wenyan-recite/deploy/index.html` | 整页职责 | 由「跳转页」改为**官网首页**（见 §3），`<title>`、`<h1>`、`<a>` 文本全部 `背语雁` | 否 |
| 31 | `wenyan-recite/deploy/site/index.html`（新建） | 整页 | 跳转至 `../` 的兼容页 | 否 |
| 32 | `wenyan-recite/deploy/site/app/` → `deploy/app/` | 目录迁移 | PWA 资源整体迁到站点 `/app/`（见 §3.2） | 否 |
| 33 | `wenyan-recite/deploy/version.json`、`app-update.json`、`app/app-update.json`（新建） | `product` / `packageName` / `changelog` / `devNotes` 中的产品标识 | `背语雁` / `com.beiyuyan.wenyan`（字段定义见 §4.2） | 否 |
| 34 | 官网 `/index.html`、`/site/index.html`、`/privacy.html`（新建） | 站点名、`<title>`、`meta description`、Hero、版权行 | 「背语雁」；版权行 `© <年份> 背语雁 · software-wenyan 团队`（署名口径见 §7） | 否 |
| 35 | `wenyan-recite/src/*.jsx` / `src/*.js` / `src/styles.css` | 文件头注释 + `ui.jsx` 的 `<h1>` + `pagesExtra.jsx` 的 `<h2>` 与 `meAvatar` 字符「文」→「雁」 | 全量 `背语雁`；**`src/data/wordBank.js` 见 §1.3** | 否 |
| 36 | `wenyan-recite/tests/*.mjs` | 断言与注释中的旧名、旧路径 | 同步更新，保证静态扫描测试不误报 | 否 |

### 1.3 历史归档与豁免清单（**明确保留不改**）

| 文件 | 处置 | 说明 |
|---|---|---|
| `wenyan-recite/docs/PRD.md` | **永久保留不改** | 更名前需求基线，含 5 处旧名；由本文档 §0 声明「已更名」即可 |
| `wenyan-recite/docs/QA报告.md` | **永久保留不改** | 更名前质量记录，含 37 处旧名；属历史测试证据，改动会破坏可追溯性 |
| `wenyan-recite/src/data/wordBank.js` | **本轮不改**，仅 1 处文件头注释含旧名 | 该文件是考据语料唯一事实来源，用户明确要求不动；其注释不进入任何对外发布产物（构建为内联 JS 后注释可能被保留，但不含用户可见文案）。**若主理人要求「全仓库 0 命中」，需单独授权工程师仅替换该注释行、不改任何数据字段**，见 §7 |
| `wenyan-recite/tests/logs/*`、`android/build/*`、`dist/*` | 忽略 | 构建/测试中间产物，发布前由脚本刷新或删除 |
| `android/wenyan.keystore` | 归档保留，不再使用 | 仅供旧包名历史包复现 |

> 「改名零残留」的**验收扫描范围**据此定义为：全部**对外发布产物 + 用户可见字符串**（官网、PWA、成品 HTML、APK 内 assets、两份清单、README），不含上表归档项。见 §6。

### 1.4 改包名的数据迁移处置（P0）

1. 复用现有「我的 → 备份 / 恢复」能力（导出明文 JSON）作为唯一迁移通道。
2. 官网 FAQ 与下载区、更新公告卡片必须给出一句话指引：**「从旧版升级：先在旧版『我的』导出备份，安装本包后在同一页导入恢复。」**
3. 不实现任何自动迁移、不申请外部存储权限、不读取其它应用数据目录。
4. README 与 `changelog` 明确写出「包名变更，需卸载旧版或并存；进度不自动继承」。

---

## 2. 版本号规则

### 2.1 编码规则

| 项 | 规则 |
|---|---|
| `version` / `apkVersion` / `webVersion` | 三段 `MAJOR.MINOR.PATCH`（如 `1.0.0`），纯 ASCII 数字与点，禁止前缀 `v`、禁止预发布后缀 |
| `versionCode` / `apkVersionCode` | 独立单调递增整数，与三段号**解耦但一一对应**（一次发布两个值一起变），遵循 Android 惯例 |
| 三者关系 | 一次发布同时写 `version` + `versionCode`；`apkVersion`/`apkVersionCode` 只在**产出新 APK** 时推进；仅网页内容热更新时只推进 `version`/`versionCode` 与 `webVersion`/`webVersionCode`，**不动 `apkVersionCode`**（否则会误触发装包提示） |
| 比对方向 | 一律 `清单值 > 本地值` 才算有更新；相等或更小视为「已是最新版本」，天然防回退 |

### 2.2 首发值

| 字段 | 首发值 |
|---|---|
| `version` / `apkVersion` / `webVersion` | `1.0.0` |
| `versionCode` / `apkVersionCode` / `webVersionCode` | `100` |
| `minVersionCode` | `100` |
| `AndroidManifest.xml` | `android:versionCode="100"` / `android:versionName="1.0.0"` |
| SW `CACHE_VERSION` | `1.0.0`（与 `version` 同步） |

**为何从 100 起**：① 旧包 `versionCode=1`，从 100 起保证任何残留比较逻辑都判定为「有更新」，不会被旧值压制；② `1~99` 预留给内测、灰度与回滚包，不与正式序列冲突；③ 百位起步给后续 `MINOR`/`PATCH` 迭代留出清晰的递增观感，且与 `minVersionCode` 的强制升级阈值语义配合。

### 2.3 每次发版如何递增

| 发版类型 | 递增动作 |
|---|---|
| 仅改官网文案 / 网页版 HTML（热更新） | `version` 按语义升 `PATCH`；`versionCode` **+1**（如 `100→101`）；`apkVersionCode` **不变** |
| 新增功能（不改原生能力） | `MINOR` +1，`versionCode` +1，`apkVersionCode` 不变 |
| 产出新 APK（原生能力变更 / 改包名 / 权限变更） | `MAJOR` 或 `MINOR` +1，`versionCode` +1 且 `apkVersionCode` **+1**；同步 `apkVersion`、`apkSize`、`apkSha256` |
| 紧急修复 | `PATCH` +1，`versionCode` +1；是否需要新 APK 按上两行判定 |

约束：`versionCode` **只增不减、不跳号复用**；同一 `version` 字符串不得对应两个 `versionCode`；`changelog` 首行必须以 `v<version>` 开头。

### 2.4 真实性硬约束

- `apkSize` 由构建产物 `stat -c%s /workspace/背语雁.apk` 计算写入；`apkSha256` 由 `sha256sum` 计算并以 **64 位小写十六进制**写入。
- **禁止手写、估算、复制旧值或编造任何哈希/体积**。发布脚本须在生成清单后自动回读二者做一次校验。
- 预发布态允许 `apkSize=0` 且 `apkSha256=""`，但客户端必须把空哈希解释为「暂无可用更新」并静默跳过，**禁止以预发布态对外交付**（见 §5.2）。

---

## 3. 官网规格

### 3.1 站点文件结构表

> 「站点根」指对外 URL 的根路径。所有清单内的路径字段一律**相对**，见 §4.3。

| 路径 | 类型 | 说明 |
|---|---|---|
| `/index.html` | 官网首页 | 站点根 `/` 直接是官网；不再跳转到 App |
| `/site/index.html` | 兼容跳转页 | `meta refresh` 到 `../`，零维护，兼容原项目书签 |
| `/privacy.html` | 隐私说明页 | 站内独立页，零外链 |
| `/app/index.html` | 网页版 App | 与成品 HTML 业务内容一致，PWA 入口 |
| `/app/manifest.webmanifest`、`/app/sw.js`、`/app/icon-*.png`、`/app/icon.svg` | PWA 资源 | `start_url`/`scope` 仍为 `./`，SW 注册 `./sw.js`，相对路径在 `/app/` 下自洽 |
| `/app/app-update.json` | 网页版清单副本 | 由发布脚本从根清单生成，相对路径按 `/app/` 基准重写（见 §4.3） |
| `/version.json` | 根版本清单 | **APK 客户端**读取，唯一事实来源 |
| `/app-update.json` | 根更新清单 | **网页版**读取，等于 `version.json` 全字段 + `devNotes` + `webHtmlUrl` |
| `/背语雁.apk` | 站内 APK | 下载按钮与 `apkUrl` 的目标，中文文件名由 `new URL()` 处理编码 |
| `/assets/` | 可选 | 仅放站内 CSS/内联 SVG 片段；**不得放任何外链图片/字体** |

### 3.2 目录布局迁移映射（现状 → 目标）

| 现状 | 目标 | 动作 |
|---|---|---|
| `deploy/index.html`（跳 `./site/app/`） | `deploy/index.html`（官网） | 重写为官网 |
| `deploy/site/app/*` | `deploy/app/*` | 整目录迁移；PWA 相对路径无需改代码 |
| 无 | `deploy/site/index.html` | 新建跳转页 |
| 无 | `deploy/privacy.html` | 新建 |
| 无 | `deploy/version.json`、`deploy/app-update.json`、`deploy/app/app-update.json` | 新建，由发布脚本生成 |
| 无 | `deploy/背语雁.apk` | 由最终构建产物复制 |
| `deploy/` 整体 | 静态托管根 | 上传整个 `deploy/` 内容到站点根即可，任意域名/子路径无需改配置 |

### 3.3 栏目结构与一句文案要点

顶部固定 header（logo「背语雁」+ 导航锚点 + 深浅色切换）；共 **10 个栏目** + 1 个独立隐私页。

| # | 栏目 | 锚点 | 一句文案要点 | 关键元素 |
|---|---|---|---|---|
| 1 | Hero | `#top` | 「在真实文言例句里，判断一字在此刻的意思。」 | 品牌名、一句话定位、双 CTA「在线使用 / 下载 APK」、内联 SVG 竹简+雁 |
| 2 | 功能亮点 | `#features` | 「离线、无广告、免注册，进度只存在你自己的手机里。」 | 5 个卖点标签（离线使用 / 无广告 / 持续更新 / 数据可备份 / 无需注册） |
| 3 | 背词逻辑三步 | `#method` | 「看原句 → 判义项 → 说现代义，答案唯一绑定这一句。」 | 三步卡片，对应旧 PRD §5 的 Q1/Q2 两步推理 |
| 4 | 例句与出处示例 | `#examples` | 「每条例句都能追到篇目、作者与朝代，一个字都不编。」 | 1~2 张例句卡（目标字高亮、出处行）+ 数据规模（16 词 / 40 义项 / 124 例句 / 39 来源） |
| 5 | 特殊句式 | `#patterns` | 「判断句、被动句、宾语前置……8 类句式的标志词一次记牢。」 | 8 类 chip + 判别规则摘要 |
| 6 | 在线使用入口 | `#online` | 「不装包也能背：网页版与 App 同款，进度各存各的设备。」 | 两个入口：`App 同款网页版 /app/` 与 `单文件版 /背语雁.html`；明确二者 localStorage 不互通 |
| 7 | 更新日志 | `#changelog` | 「网页内容可热更新，原生能力随 APK 升级。」 | 动态渲染 `version.json.changelog`；首行 `v1.0.0` 必须与清单一致 |
| 8 | 常见问题 | `#faq` | 「为什么更新了页面还要装新包？为什么断网也能背？」 | 覆盖：两条更新通道区别、改包名与进度迁移、未知来源授权、TTS 中文引擎、深浅色 |
| 9 | 下载 | `#download` | 「当前版本加载中……」 | 动态版本行 + 「立即下载 APK」按钮（指向 `./背语雁.apk`）+ 5 卖点标签，见 §3.4 |
| 10 | 页脚 | `footer` | 「© <年份> 背语雁 · software-wenyan 团队」 | 制作者、版权、**站内**隐私说明页链接；**不放任何外部站点链接**（GitHub / Gitee / CDN 一律不外链，发布平台未定） |
| — | 隐私说明页 | `/privacy.html` | 见 §3.5 | 独立页，零外链 |

### 3.4 下载区动态逻辑（不写 HTML，只定行为）

- 页面加载后 `fetch('./version.json?v=' + Date.now())`，带时间戳防缓存。
- 成功：把 `v<version>`、`apkSize` 换算为 `约 X.X MB`（`Math.round(size/1048576*10)/10`）、`Android <minSdk 对应版本>+`（`minSdk=21` → `Android 5.0+`）、`releaseDate` 写入版本行，并把「立即下载 APK」的 `href` 设为用 `new URL(apkUrl, 清单URL)` 解析出的地址。
- 失败 / 字段缺失：版本行降级为静态文案「版本信息暂不可用 · Android 5.0+ · 约 0.2 MB」，下载按钮仍指向 `./背语雁.apk`，**不弹错误、不阻塞页面**。
- 更新日志栏目同样读 `changelog`，与版本行同源，禁止两处各写一份文案。
- 原项目那行 `当前版本加载中... | Android 5.0+ | 约 5 MB` 的**动态刷新机制照搬**，但**不使用** `APK_DOWNLOAD_URL` 常量硬编码绝对地址。

### 3.5 隐私说明页要点（必须逐条写清）

1. 应用**完全离线运行**：背诵、听读、词库、错词本、句式、出处、深浅色与进度全部在本机完成。
2. **不收集任何数据**：无账号、无注册、无埋点、无统计 SDK、无上传接口；进度存于本机 `localStorage`，可由用户自行导出备份。
3. **检查更新仅访问本站版本清单**：只向本站点根发起 GET，读取 `version.json` / `app-update.json`，以及用户主动点击更新后下载站内 HTML 或 APK；不访问第三方域名、不携带任何用户标识。
4. 权限说明：APK 仅声明 `android.permission.INTERNET`，用途只限上述更新检查与下载；核心功能在断网时完全可用。
5. 更新失败时自动跳过，不重试风暴、不弹阻塞。

### 3.6 视觉与零外链硬约束

| 约束 | 要求 |
|---|---|
| 主题 | 沿用文言版主题色 `#3b82f6` / `#1d4ed8` / `#1e3a8a`、浅底 `#f0f7ff`、竹简米白 `#fffaf0`；深浅色切换用 CSS 变量 + `data-theme`，与 App 一致 |
| 字体 | **系统字体栈**：`system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`；禁止 Google Fonts、禁止任何 `@font-face` 外链 |
| 图形 | **内联 SVG + CSS 绘图**（竹简、雁形、分隔线、图标）；禁止外链 jpg/png/webp；禁止 `example.com` 等任何占位图域名；PWA 图标为站内相对路径文件，属站内资源不算外链 |
| 请求 | 页面加载完成后 Network 面板中**只存在同源请求**；无 CDN、无外部 JS/CSS、无 `<img src="http...">`、无 `@import` |
| 链接 | footer 与正文不放外部站点链接；下载/在线入口一律站内相对路径 |
| 明文 | 官网须部署在 HTTPS；发布包不放行 `usesCleartextTraffic` |

> 说明：「零外链」约束的是**页面渲染与自动发起的请求**。用户主动点击「立即更新」时，客户端按清单可选的 `apkUrlCdn` 绝对地址下载，属用户触发的下载通道，不受此约束，且该字段默认留空。

---

## 4. 更新逻辑规格（核心）

### 4.1 协议总览

| 通道 | 对象 | 清单 | 结果 | 是否改变 APK |
|---|---|---|---|---|
| **A 网页内容热更新** | 网页版 `/app/index.html` 与 APK 内 WebView 页面 | `/app-update.json` | 静默替换 HTML，保留 `localStorage` | **否** |
| **B APK 版本更新** | 原生 APK | `/version.json` | 下载、校验、引导安装 | **是** |

两条通道**共用**：触发时机（启动延迟约 2 秒静默一次，仅首次；设置页手动检查）、清单时间戳防缓存、`product`/`packageName` 双重校验、多源重试、状态文案、应用内卡片、失败静默降级。**原生能力（TTS 桥接、安装、权限）只能随 APK 更新，不能靠通道 A 获得**。

### 4.2 完整字段定义表

统一字段表共 **20 个键位**：`version.json`（站点根）含 **18 键**（16 必填 + 2 选填）；`app-update.json`（根与 `/app/` 副本）为 `version.json` 全字段超集再加 `devNotes` / `webHtmlUrl`，共 **20 键**（17 必填 + 3 选填）。「出现于」列标明每个键属于哪份清单；原协议 11 个字段全部在表，另新增 9 个字段。

| # | 字段 | 类型 | 含义 | 示例值 | 必填 | 出现于 |
|---|---|---|---|---|---|---|
| 1 | `product` | string | 产品标识；客户端校验，防止误读同域其它站点的清单 | `"背语雁"` | 是 | 两者 |
| 2 | `packageName` | string | 安卓包名；与 `product` 双重校验，防止串站 / 串包 | `"com.beiyuyan.wenyan"` | 是 | 两者 |
| 3 | `version` | string | 站点快照三段版本号 | `"1.0.0"` | 是 | 两者 |
| 4 | `versionCode` | int | 站点快照版本码，单调递增；网页热更新闸门与强制升级判定 | `100` | 是 | 两者 |
| 5 | `apkVersion` | string | 当前 APK 三段版本号 | `"1.0.0"` | 是 | 两者 |
| 6 | `apkVersionCode` | int | 当前 APK 版本码；客户端比对 `> 本机` 才提示装包 | `100` | 是 | 两者 |
| 7 | `webVersion` | string | 网页版 App 内容版本号 | `"1.0.0"` | 是 | 两者 |
| 8 | `webVersionCode` | int | 网页内容版本码，通道 A 防回退闸门 | `100` | 是 | 两者 |
| 9 | `minVersionCode` | int | 最低兼容版本码；本机低于此值必须升级、不可跳过；亦作为「原生能力缺失」时建议装 APK 的阈值 | `100` | 是 | 两者 |
| 10 | `releaseDate` | string | 发布日期，`YYYY-MM-DD`，官网版本行与更新日志展示 | `<发布日，格式 YYYY-MM-DD>` | 是 | 两者 |
| 11 | `minSdk` | int | 最低 Android API 级别，官网下载区映射为 `Android 5.0+` | `21` | 是 | 两者 |
| 12 | `webUrl` | string 相对 | 网页版 App 目录入口 | `"./app/"` | 是 | 两者 |
| 13 | `webGzUrl` | string 相对 | gzip 网页资源，可选加速源 | `"./app/index.html.gz"` | 否 | 两者 |
| 14 | `apkUrl` | string 相对 | 站点内 APK | `"./背语雁.apk"` | 是 | 两者 |
| 15 | `apkUrlCdn` | string 绝对 | **可选** CDN 镜像绝对地址；空串表示禁用。协议中**唯一**允许出现绝对地址的字段 | `""` | 否 | 两者 |
| 16 | `apkSize` | int | APK 字节数，**构建产物真实计算** | `<build 写入，如 213926>` | 是 | 两者 |
| 17 | `apkSha256` | string 64 hex | APK SHA-256 小写十六进制，**构建产物真实计算** | `<build 写入 64 位小写十六进制>` | 是 | 两者 |
| 18 | `changelog` | string 多行 | 中文更新日志，首行以 `v<version>` 开头 | `"v1.0.0 首发：更名背语雁、官网上线、双通道更新"` | 是 | 两者 |
| 19 | `devNotes` | string | 开发备注，不展示给用户 | `"内部构建号 / 迁移提示"` | 否 | **仅 app-update.json** |
| 20 | `webHtmlUrl` | string 相对 | 网页版单文件 HTML 直链，通道 A **首选**下载源 | `"./app/index.html"` | 是（app-update） | **仅 app-update.json** |

**口径小结（工程师以此为准）**

| 清单 | 键位总数 | 必填 | 选填 |
|---|---|---|---|
| `version.json` | **18**（#1–#18） | 16 | 2：`webGzUrl`、`apkUrlCdn` |
| `app-update.json` | **20**（#1–#20） | 17 | 3：`webGzUrl`、`apkUrlCdn`、`devNotes` |

- **原协议 11 字段全覆盖**：`version`, `versionCode`, `webUrl`, `webGzUrl`, `apkUrl`, `apkUrlCdn`, `apkSize`, `apkSha256`, `changelog`, `devNotes`, `webHtmlUrl`；其中 `devNotes` / `webHtmlUrl` 按原协议只出现在 `app-update.json`。
- **相对原协议新增 9 字段**：`product`, `packageName`, `apkVersion`, `apkVersionCode`, `webVersion`, `webVersionCode`, `minVersionCode`, `releaseDate`, `minSdk`。
- `version.json` 与根 `app-update.json` 的 #1–#18 必须**由同一份数据源生成、逐字段相同**，禁止手工维护导致漂移。
- 发布脚本须内置两份字段白名单，生成清单时逐项校验「必填齐全 + 类型正确」，任一不符即构建失败。

### 4.3 相对路径优先 + `UPDATE_BASE` 构建期注入（**工程约束，必须遵守**）

**约束 1 — 相对路径优先**

- `apkUrl` / `webUrl` / `webHtmlUrl` / `webGzUrl` 一律写**相对路径**，如 `./背语雁.apk`、`./app/`、`./app/index.html`。
- 客户端一律用 `new URL(path, 清单URL)` 解析，**禁止字符串拼接**。中文 APK 文件名必须由此自动完成百分号编码，禁止手写编码串。
- `清单URL` = 实际发起请求并拿到响应的那个 URL（含 `?v=` 查询串也无妨）。网页版用 `new URL('../app-update.json', location.href)` 推导根清单；APK 内用 `UPDATE_BASE + 'app-update.json'` 推导。
- 清单中**不得硬编码任何域名**（`apkUrlCdn` 除外，且默认空串）。这样把 `deploy/` 传到任意域名、任意子路径都无需改清单。
- `/app/app-update.json` 是兼容原协议保留的**等价副本**，由发布脚本从根清单自动生成，其中的相对路径按 `/app/` 为基准**重写**（如 `./app/index.html` → `./index.html`、`./背语雁.apk` → `../背语雁.apk`），保证「以实际清单 URL 为基准解析」在两份清单下各自自洽。**禁止手工维护两份。**

**约束 2 — `UPDATE_BASE` 构建期注入**

- 问题：APK 内页面是 `file://` 源，无法用相对路径找到站点清单，原生检查**必须**有一个官网绝对地址。
- 方案：定义构建期常量 `UPDATE_BASE` = **站点根绝对 URL**（含协议、以 `/` 结尾，不含任何 token / 密钥 / 查询参数）。
- 注入路径：`build-apk.sh` 从环境变量 `UPDATE_BASE`（未设置时读 `android/update-base.conf`）读入 → 在 step 1 生成 `android/assets/update-config.js`，内容仅为把该常量挂到 `window.__UPDATE_BASE__` → 随 `aapt2 link -A assets` 打进 APK → 由 `MainActivity.loadPage()` 与 `tts-bridge.js` 一样**在内存中注入到 `<head>` 之后、所有内联脚本之前**。
- **关键约束**：`assets/index.html` 必须与 `/workspace/背语雁.html` **逐字节一致**（现有 `cmp -s` 校验不得破坏），因此**禁止**把常量写进 HTML 或改写 HTML；只允许新增独立 asset 并在运行时内存注入。`build-apk.sh` 的 `[0/9]` 必需文件校验须加入 `assets/update-config.js`。
- 客户端行为：`window.__UPDATE_BASE__` 为空或缺失 → **完全跳过更新检查**（等价上一版离线行为），不报错、不联网；非空 → 拼接 `version.json` / `app-update.json` 并发起静默检查。
- 发布拿到网址后：**只需 `UPDATE_BASE=https://<域名>/ bash build-apk.sh` 重跑构建并重签名，不改任何源码**。回填时序见 §5.2。

### 4.4 通道 A：网页内容热更新

**触发**：启动延迟约 2 秒静默检查一次（仅首次，本次会话不再自动重复）；「我的 / 设置」页手动「检查更新」。

```mermaid
flowchart TD
    A0["S0 触发: 启动延迟约 2 秒静默一次, 或设置页手动检查"] --> A1["S1 拉取 app-update.json?v=时间戳"]
    A1 -->|"无网络 / 清单不可达"| AE["S9 静默结束, 离线背诵主流程不受影响"]
    A1 -->|"成功"| A2["S2 校验 product 与 packageName"]
    A2 -->|"不匹配"| AE
    A2 -->|"匹配"| A3{"S3 本地 APP_VERSION 与 webVersion 不同, 且 webVersionCode 更高?"}
    A3 -->|"否"| A4["S4 已是最新版本"]
    A3 -->|"是"| A5["S5 多源下载 HTML: webHtmlUrl → webUrl → webGzUrl → 可选 CDN"]
    A5 -->|"全部失败"| A6["S6 appTip 卡片: 检查更新失败, 请检查网络"]
    A5 -->|"成功"| A7{"S7 版本闸门: 响应正文含目标版本号?"}
    A7 -->|"不含, 疑似 CDN 回退旧页"| A7a["S7a 丢弃该源, 换源重试, 上限 3 次"]
    A7a -->|"未超上限"| A5
    A7a -->|"超上限"| A6
    A7 -->|"含"| A8{"S8 当前是否正在听读播放?"}
    A8 -->|"是"| A9["S8a 写入 新版本已就绪 标记, 空闲时 location.reload"]
    A8 -->|"否"| A10["S8b document.write 替换页面内容, 保留 localStorage"]
    A9 --> AE
    A10 --> AE
    A6 --> AE
    A4 --> AE
```

细则：

- **版本闸门（必做）**：下载到的 HTML 正文必须含目标 `webVersion` 字符串，否则视为 CDN 缓存了旧页，丢弃换源；这是防止「更新把页面回退到旧版」的唯一保险。
- **保留进度**：`document.write` 替换或 `location.reload` 都不得清理 `localStorage`；所有 `wenyan_*` / 更名后的本地键原样保留。
- **不打断朗读**：检测 `ListenProvider.playing` 或 TTS 桥接 `WenyanTTS` 正在发声时，只写「新版本已就绪」标记，待空闲再 reload；**禁止播放中途替换 DOM**。
- **同源约束**：所有下载源由清单相对路径解析；`webGzUrl` 存在时按 gzip 解压后同样过版本闸门。
- **明确边界**：通道 A 只更新网页内容；原生能力（TTS 桥接、安装、权限）**只能随 APK 更新**，网页热更新不承诺补能力。

### 4.5 通道 B：APK 版本更新

**触发**：同通道 A（启动延迟约 2 秒静默一次 + 设置页手动），与 A 并行但互不阻塞。

```mermaid
flowchart TD
    B0["S0 触发: 启动延迟约 2 秒静默一次, 或设置页手动检查"] --> B1["S1 拉取 version.json?v=时间戳"]
    B1 -->|"无网络 / 清单不可达"| BE["S12 静默结束, 离线背诵主流程不受影响"]
    B1 -->|"成功"| B2["S2 校验 product 与 packageName"]
    B2 -->|"不匹配"| BE
    B2 -->|"匹配"| B3{"S3 apkVersionCode 大于本机版本码, 或能力自检缺失且 versionCode 达到 minVersionCode?"}
    B3 -->|"否"| B4["S4 已是最新版本"]
    B3 -->|"是"| B5["S5 应用内卡片展示 changelog 与 立即更新"]
    B5 -->|"暂不更新"| BE
    B5 -->|"立即更新"| B6["S6 apkCandidates 多源: apkUrl → apkUrlCdn → 备选镜像, 自动重试"]
    B6 -->|"全部失败"| B7["S7 appTip 卡片: 检查更新失败, 请检查网络"]
    B6 -->|"成功"| B8{"S8 校验 apkSize 与 apkSha256"}
    B8 -->|"不符"| B9["S8a 删除临时文件, 回执 校验失败, 已取消安装"]
    B8 -->|"通过"| B10{"S9 解析包内版本号, 与 apkVersion 一致?"}
    B10 -->|"不一致"| B9
    B10 -->|"一致"| B11["S10 引导 未知来源 授权, 交系统安装器安装"]
    B11 -->|"安装未生效"| B12["S11 回执: 本机仍是版本号 X, 请重试或先卸载旧版"]
    B11 -->|"安装成功"| BE
    B7 --> BE
    B9 --> BE
    B12 --> BE
    B4 --> BE
```

细则：

- `apkCandidates()` 多源顺序：清单 `apkUrl`（相对，首选）→ `apkUrlCdn`（绝对，仅非空时）→ 其它可选镜像；逐源自动重试，任一源成功即止。
- 校验顺序不可调换：先 `apkSize` 再 `apkSha256`，再解析包内版本号与 `apkVersion` 比对；任一不过即删除临时文件，绝不触发安装。
- 「未知来源」授权：用系统安装器 `ACTION_VIEW` + FileProvider 的 `content://` 交系统处理；**不在应用内静默安装**。
- 安装未生效必须给**明确回执**（复用原项目文案模式）：「本机仍是版本号 X，请重试或先卸载旧版」。

### 4.6 失败降级总表（**任何一行都不得影响离线背诵主流程**）

| 失败场景 | 通道 A | 通道 B | 共同约束 |
|---|---|---|---|
| 无网络 / 飞行模式 | 静默结束，不请求、不重试 | 静默结束 | 背诵、听读、词库、错词本、朗读、深浅色、进度持久化全部照常；不弹阻塞、不显示「离线不可用」 |
| 清单不可达 / 404 / 超时（建议 5s） | 静默结束 | 静默结束 | 单次检查最多一次请求，禁止重试风暴；手动检查时可显示「检查更新失败，请检查网络」 |
| 清单字段缺失 / `product` 不匹配 | 视为无更新 | 视为无更新 | 不解析、不下载、不写本地状态 |
| HTML / APK 下载失败 | 按多源顺序换源，上限 3 次；仍失败则 appTip 卡片提示 | 同左 | 临时文件即时删除；不占用主线程 |
| SHA-256 / 体积 / 版本闸门不通过 | 丢弃换源；仍不过则放弃 | 删除临时文件 + 明确回执 | 绝不把未校验内容写入页面或触发安装 |
| 安装未生效 | — | 回执「本机仍是版本号 X…」 | 不反复拉起安装器 |
| `UPDATE_BASE` 为空 | 完全跳过检查 | 完全跳过检查 | 等价上一版零权限离线行为 |

### 4.7 权限取舍（相对「零权限」的**唯一**放宽）

| 权限 | 上一版 | 本版 | 说明 |
|---|---|---|---|
| `android.permission.INTERNET` | ❌ 刻意不声明 | ✅ **新增** | 用于读取版本清单、下载 HTML / APK。**这是相对上一版「零权限」的唯一放宽** |
| `android.permission.REQUEST_INSTALL_PACKAGES` | ❌ | ❌ **不申请**（默认） | P0 采用「下载到应用私有目录 → FileProvider `content://` → 系统安装器」路径，无需该权限。仅当后续改为应用内静默安装才追加（P2，需重新评审） |
| 其它（存储、定位、电话、相机等） | ❌ | ❌ | 一律不新增 |

必须同时满足的四条保证（写入 README、隐私页与 `changelog`）：

1. 核心背诵 / 词库 / 错词本 / 句式 / 出处 / 听读 / 朗读 / 深浅色 / `localStorage` 进度**完全离线可用**，不依赖网络。
2. 检查更新失败**自动跳过**，不阻塞启动、不重试风暴、不弹错误对话框。
3. **不上传任何用户数据**：只向 `UPDATE_BASE` 发起 GET（清单、HTML、APK），无 POST、无埋点、无统计、无第三方域名、无 token / 密钥。
4. 发布站点必须 HTTPS；APK **不放行** `usesCleartextTraffic`，避免明文流量。

`MainActivity.java` 与 `AndroidManifest.xml` 中「清单刻意不声明 INTERNET，从系统层面杜绝联网」的注释须同步改写为上述口径。

### 4.8 UI 挂载点

| 位置 | 内容 |
|---|---|
| 「我的 / 设置」页 | 新增「检查更新」按钮 + 版本信息展示（`v<version>` / `versionCode` / `packageName` / `releaseDate` / 最低安卓版本）；开屏更新公告开关（P1） |
| 状态文案 | `检查中…` / `发现新版本 vX` / `已是最新版本` / `检查更新失败，请检查网络`（沿用原项目四态） |
| 更新信息面板 | 应用内卡片展示 `changelog` + 「立即更新」按钮 + 「暂不更新」 |
| 提示组件 | 一律走 `appTip` 风格应用内卡片（`TipLayer`）；**禁止 `alert` / `confirm` / 原生 Toast**，老 WebView 会用系统标题包住 `alert` |
| 深浅色 | 更新卡片沿用现有 CSS 变量，深色下对比度须实测 |

---

## 5. 需求池与实施顺序

### 5.1 需求池

| 优先级 | 编号 | 需求 | 验收要点 |
|---|---|---|---|
| **P0** | P0-1 | §1 全量更名（含包名、CN、SW 缓存名、图标语义） | §6 第 1 项 |
| **P0** | P0-2 | §3 官网 10 栏目 + 隐私页，站点根即官网，零外链 | §6 第 2、8 项 |
| **P0** | P0-3 | §3.2 目录布局迁移，`/app/` PWA 相对路径自洽 | 任意子路径可部署 |
| **P0** | P0-4 | §4.2 两份清单 18 / 20 键位，原协议 11 字段全覆盖 | §6 第 3 项 |
| **P0** | P0-5 | §4.3 相对路径优先 + `UPDATE_BASE` 构建期注入 | §6 第 4 项 |
| **P0** | P0-6 | §4.4 / §4.5 两条更新通道状态机（含版本闸门、保留进度、不打断朗读） | §6 第 5、6 项 |
| **P0** | P0-7 | §4.7 仅新增 `INTERNET`；§4.8 我的页检查更新入口 | 权限清单仅 1 项 |
| **P0** | P0-8 | §1.4 改包名的进度迁移指引（官网 FAQ + 更新公告 + changelog） | 文案三处齐备 |
| **P1** | P1-1 | `apkUrlCdn` 多源镜像、开屏更新公告开关 | 可选字段留空时行为不变 |
| **P1** | P1-2 | SW `activate` 额外清理旧前缀 `wenyan-recite-pwa-*` 缓存（改前缀后旧缓存不会被自动清） | 一次性兼容 |
| **P1** | P1-3 | `webGzUrl` gzip 加速源 | 缺失时自动跳过 |
| **P2** | P2-1 | 应用内静默安装（届时追加 `REQUEST_INSTALL_PACKAGES`） | 需重新评审权限 |

### 5.2 发布时序（解开「先有网址还是先有 APK」的循环依赖）

> `UPDATE_BASE` 要发布后的网址，但 APK 又要 `UPDATE_BASE`；且清单的 `apkSize` / `apkSha256` 要最终 APK。按以下顺序执行，不要试图一次做完：

1. 完成 P0 全部改动，本地构建出**一版可用但更新关闭**的 APK（`UPDATE_BASE` 留空）；此时清单为**预发布态**（`apkSize=0`、`apkSha256=""`，客户端解释为「暂无可用更新」）。
2. 上传整个 `deploy/`（官网 + `/app/` + 两份清单 + 预发布 APK 或占位）到静态托管，取得**固定公网根 URL**。
3. 用该 URL 回填：`UPDATE_BASE=<根 URL>/ bash build-apk.sh` 重跑构建并重签名，产出**最终 `/workspace/背语雁.apk`**。
4. 对最终 APK 计算 `apkSize` / `apkSha256`，由发布脚本回填 `version.json` 与两份 `app-update.json`，按 §4.3 生成 `/app/app-update.json` 副本并重写相对路径，重新上传清单与最终 APK。
5. 跑完 §6 全部验收（含公网打开、真机读清单、离线主流程）。
6. 向用户交付：**官网网址 + 最终 APK 安装包**（本轮已授权对外发布）。

> 步骤 1–2 期间官网下载按钮可能 404 或指向预发布包，属预期中间态；**禁止把预发布态当作最终交付**。

---

## 6. 验收标准（可勾选）

> 扫描范围：对外发布产物 = `deploy/**`（官网、PWA、清单、APK）、`/workspace/背语雁.html`、`/workspace/背语雁.apk`、APK 内 `assets/index.html`、`README.md`。§1.3 归档项豁免。

- [ ] **改名零残留**：扫描范围内 `背群英` **0 命中**、`文言群英` **0 命中**、`背语雁` 命中数 > 0；`docs/PRD.md` / `docs/QA报告.md` / `src/data/wordBank.js` 注释按 §1.3 明确豁免并有书面记录。
- [ ] **官网零外链**：浏览器 Network 面板页面加载仅同源请求；静态扫描无 `fonts.googleapis`、无外部 `<img>/<script>/<link>`、无 `@import`、无 `example.com`、无外链字体；系统字体栈生效；深浅色两态均截图核对。
- [ ] **清单字段与真实产物一致**：`apkSize == stat -c%s /workspace/背语雁.apk`；`apkSha256 == sha256sum` 的小写值；`version` / `apkVersion` / `webVersion` / `changelog` 首行 / APK `versionName` 五处版本号一致；两份清单必填键齐全、类型正确。
- [ ] **相对路径任意域名可解析**：在**根路径**与**一个子路径**（如 `/sub/`）各部署一次，对 `apkUrl` / `webUrl` / `webHtmlUrl` 逐个执行 `new URL(path, 清单URL)`，均指向站点内正确文件且可 200；清单中除 `apkUrlCdn` 外无硬编码域名；`/app/app-update.json` 副本按自身基准重写后同样通过。
- [ ] **APK 可安装且能读到官网清单**：真机/模拟器安装后打开「我的 → 检查更新」，状态从 `检查中…` 变为 `已是最新版本` 或 `发现新版本 vX`；用 `aapt2 dump badging` 确认包名为 `com.beiyuyan.wenyan`、`versionCode=100`、label `背语雁`；`apksigner verify --print-certs` 确认 CN 为 `背语雁` 且 v1+v2 均通过。
- [ ] **离线时主流程不受影响**：飞行模式下完成一轮背诵（Q1/Q2 → 解析 → 错词本）、一次听读朗读、深浅色切换、重启后进度仍在；全程无阻塞弹窗、无错误对话框、无重复网络重试。
- [ ] **更新日志与版本号一致**：官网「更新日志」栏目、`version.json.changelog`、`app-update.json.changelog`、App 内版本信息四处一致，首行均为 `v1.0.0`。
- [ ] **网址可公网打开**：外部网络访问根路径返回 200，Hero / 下载区 / 隐私页 / `/app/` 均可打开；下载按钮下载到的 APK 与 `apkSha256` 一致；`/site/index.html` 正确跳回根。
- [ ] **权限与 `UPDATE_BASE`**：`AndroidManifest.xml` 中有且仅有 `android.permission.INTERNET` 一条权限；未注入 `UPDATE_BASE` 时构建产物完全跳过更新检查（离线可用）；注入后重跑构建无需改任何源码。
- [ ] **不打断朗读 / 保留进度**：模拟听读播放中触发网页热更新，页面不替换、播放不中断，空闲后 reload 且错词本/进度条数据仍在；版本闸门用「返回旧版本 HTML」的假源验证会被丢弃换源。

---

## 7. 待主理人拍板项

| # | 事项 | 产品建议 |
|---|---|---|
| 1 | 改包名导致**新旧包无法覆盖安装、进度不自动迁移** | 采纳 §1.4：用现有「备份/恢复」导出 JSON 迁移，并在官网 FAQ、下载区、`changelog` 三处提示；不实现自动迁移 |
| 2 | 「改名零残留」是否要求**全仓库 0 命中** | 建议按 §1.3 豁免历史文档与 `wordBank.js` 注释；若要求全仓库 0，需单独授权工程师仅替换 `src/data/wordBank.js` 的 1 行注释并改写两份历史文档（与本轮「不改源码/不改历史文档」约束冲突） |
| 3 | 图标主字 | 建议「雁」；备选「语」。「雁」笔画多，SVG 折线难还原时允许改为「语」字 + 雁形轮廓（仍为内联 SVG / 构建期生成的本地 PNG） |
| 4 | 是否 P0 就做应用内静默安装 | 建议**不做**，只走系统安装器，把权限放宽锁定为 `INTERNET` 唯一一项；应用内安装降为 P2 并需重新评审 |
| 5 | 最终托管域名 / 路径与版权行署名口径 | 需主理人在发布后给出**固定根 URL** 用于回填 `UPDATE_BASE`（§5.2 步骤 3）；版权行暂用 `© <年份> 背语雁 · software-wenyan 团队`，如需具名请指定 |

---

## 8. 参考来源

> 以下为**主理人本轮实际取证**的真实 URL，本 PRD 直接采信其结论，**未重复联网请求**。本轮产品经理仅另行核实了本地工程文件（§0.5、§1.2）。

| # | 来源 | URL | 本 PRD 采信内容 |
|---|---|---|---|
| 1 | 原项目官网 | `https://xdbzys.github.io/gaokao-vocab/site/` | 78KB 单页、导航锚点（`#method`/`#books`/`#roots`/`#path`/`#features`/`#online`/`#changelog`/`#faq`/`#download`）、固定 header、Hero、在线使用双入口、下载区 5 卖点标签与动态版本行、footer 结构、Google Fonts 与两张 jpg 外链（本版须规避） |
| 2 | 原项目站点根版本清单 | `https://xdbzys.github.io/gaokao-vocab/version.json` | `version`/`versionCode`/`webUrl`/`webGzUrl`/`apkUrl`/`apkUrlCdn`/`apkSize`/`apkSha256`/`changelog` 字段语义与动态版本号刷新机制 |
| 3 | 原项目更新清单 | `https://xdbzys.github.io/gaokao-vocab/app-update.json` | 在 `version.json` 基础上多 `devNotes` / `webHtmlUrl`；根与 `/app/` 双清单布局 |
| 4 | 原项目 GitHub 仓库 | `https://github.com/xdbzys/gaokao-vocab` | `src/main.jsx` 12100–12160 / 14380–14470 / 14500–14520 / 16571–16720 行：启动延迟 2 秒静默检查、网页版多源下载 HTML + 版本闸门 + `document.write` 保留 `localStorage`、空闲 reload、`apkCandidates()` 多源、SHA-256 校验与安装回执、设置页四态文案、网页热更新与 APK 更新的区分 |

---

> 文档结束。实施阶段如需字段样例或状态文案补充，请通过主理人转达产品经理，不要直接改动本文件中已定义的协议字段。
