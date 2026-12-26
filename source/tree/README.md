# 背语雁

高中文言文实词虚词**语境背诵**软件。背词逻辑是「在真实文言例句里判断义项 → 说出现代义译」：最小练习单位为 `(wordId, senseId, exampleId)` 三元组，答案唯一绑定「例句 + 义项」，而不是孤立地看字猜义。

自 v1.0.0 起产品正式定名 **背语雁**（工程目录 `wenyan-recite/` 沿用不改，避免破坏构建脚本与 `UPDATE_BASE` 注入路径）。`docs/PRD.md` 与 `docs/QA报告.md` 是更名前历史归档，保留不改；`tests/` 同为历史测试资产，本轮不改。

## 交付形态

| 形态 | 路径 / 入口 | 说明 |
|---|---|---|
| 单文件 HTML | `/workspace/背语雁.html` | 全内联，`file://` 双击即开，零外部请求 |
| 官网 | 站点根 `/` → `deploy/index.html` | 10 栏目 + 独立隐私页，纯静态零外链 |
| 网页版 PWA | `/app/` → `deploy/app/` | 可安装、SW 离线缓存，业务内容与单文件版一致 |
| 安卓 APK | `/workspace/背语雁.apk` | 原生 WebView 壳，包名 `com.beiyuyan.wenyan` |

技术栈：React 19 + Vite 6 + `vite-plugin-singlefile` + 原生 CSS；安卓壳为 Java 11 / minSdk 21 / targetSdk 34；官网为纯静态 HTML + 内联 CSS/JS/SVG，无框架、无构建、无依赖。

## 命令

```bash
cd /workspace/wenyan-recite
npm install                       # 安装 React / Vite / vite-plugin-singlefile
npm run build                     # 产出 dist/index.html、/workspace/背语雁.html、deploy/app/、deploy/背语雁.html
python3.11 scripts/gen-icons.py   # 重生成「竹简 + 雁」PWA 图标（可选）
UPDATE_BASE='' bash android/build-apk.sh   # 产出 /workspace/背语雁.apk（更新检查关闭）
node scripts/gen-manifests.mjs    # 生成三份版本清单 + 复制站内 APK + 生成 gzip 加速源
npm run dev                       # 本地开发预览
```

**双击运行**：用浏览器打开 `/workspace/背语雁.html` 即可，无需服务器、无需联网。

## 目录

| 路径 | 说明 |
|---|---|
| `index.html` | 挂载点与标准 meta（含 `app-version` 版本闸门标记） |
| `vite.config.js` | Vite 6 + React + singlefile + 成品复制插件，`FINAL_HTML` 指向 `/workspace/背语雁.html` |
| `src/main.jsx` | 入口 + App 全局状态容器、主题、导航、更新控制器挂载 |
| `src/core.js` | 纯逻辑：数据索引、干扰项生成、Leitner 温习、统计、`appTip` |
| `src/listen.jsx` | 唯一朗读引擎 `SpeakEngine` + `ListenProvider` + `WheelPicker` |
| `src/update.js` | **更新协议客户端**：常量、统一 URL 工具、双通道状态机、`useUpdateCheck()` |
| `src/ui.jsx` | 共享组件：`TABS`/`TabBar`/`TopBar`/`ExampleCard`/`AnswerBox`/`ListenPlayer`/`TipLayer` |
| `src/pagesLearn.jsx` | 背诵页状态机（S0~S9） |
| `src/pagesLibrary.jsx` | 词库 / 词条详情 / 错词本 / 出处 |
| `src/pagesExtra.jsx` | 听读页 / 句式页 / 我的页（含版本更新卡片） |
| `src/styles.css` | 全量样式（深浅色变量 + 更新卡片） |
| `src/data/wordBank.js` | 词库语料唯一事实来源，数据体未改动（仅更名 1 行文件头注释） |
| `scripts/pwa.mjs` | PWA 产物注入（构建不覆盖官网首页与跳转页） |
| `scripts/gen-icons.py` | 生成竹简 + 「雁」图标（PNG 用系统 CJK 字体，SVG 用系统字体栈） |
| `scripts/gen-manifests.mjs` | 生成 18 / 20 键清单、校验白名单、复制 APK、输出摘要 |
| `deploy/` | 静态站点根，整目录上传即可 |
| `android/` | 安卓壳工程 |
| `docs/PRD-背语雁.md` | 本轮增量 PRD（更新协议事实来源） |
| `docs/PRD.md`、`docs/QA报告.md` | 更名前历史归档，保留不改 |

`src/` 源文件共 10 个（含样式与数据文件），控制在 10 个以内。

## 功能要点

- **7 个底部 Tab（单一 `TABS` 常量）**：背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的。
- **听读三处复用同一引擎**：背诵页、听读页播放器、词条详情（句式页 / 错词本 / 出处页同样复用），统一走 `ListenProvider.playUnits()` → `SpeakEngine.playSequence()` → 四段序列「原句 → 语境 → 义项释义 → 现代义译」。
- **背词逻辑**：Q1 四选一判义项（干扰项经 `glossesTooClose()` 去重，简单 / 困难两档），Q2 答现代义译（4 选 1 或填空，确定性等价判定）；判定后 `AnswerBox` 给出 ≥3 条同义项例句、运用场景、词类活用、古今异义、关联句式。
- **其余页面**：词库章节 → 词条 → 详情；错词本按义项分组；句式页 8 类知识；出处页 39 条来源；我的页进度、连续天数、日志、设置、备份恢复、版本更新卡片与数据重置。
- **数据规模**（全部由 `wordBank.js` 动态派生，不硬编码）：16 词 / 40 义项 / 124 条例句 / 39 条来源 / 8 类句式。
- 提示一律走 `appTip()` 应用内卡片，**禁止 `alert` / `confirm` / 原生 Toast**。

## 官网（站点根即官网）

`deploy/` 整体即静态托管根，上传整个目录内容到任意域名 / 任意子路径都无需改配置。所有清单与页面内的路径均为相对路径，用 `new URL()` 解析。

### 栏目（10 个 + 1 个独立页）

| # | 栏目 | 锚点 | 要点 |
|---|---|---|---|
| 1 | Hero | `#top` | 定位语 + 双 CTA「在线使用 / 下载 APK」+ 内联 SVG 竹简与「雁」 |
| 2 | 功能亮点 | `#features` | 离线使用 / 无广告 / 持续更新 / 数据可备份 / 无需注册 |
| 3 | 背词逻辑三步 | `#method` | 看原句 → 判义项 → 说现代义 |
| 4 | 例句与出处 | `#examples` | 两张真实例句卡（目标字高亮 + 出处行）+ 数据规模 |
| 5 | 特殊句式 | `#patterns` | 8 类 chip + 判别规则摘要 |
| 6 | 在线使用入口 | `#online` | `/app/` 与 `/背语雁.html`，明确 localStorage 不互通 |
| 7 | 更新日志 | `#changelog` | 动态渲染 `version.json.changelog`，与 App 内同源 |
| 8 | 常见问题 | `#faq` | 双通道区别、改包名与进度迁移、未知来源、TTS、深浅色 |
| 9 | 下载 | `#download` | 动态版本行 + SHA-256 + 5 卖点 + 迁移指引 |
| 10 | 页脚 | `footer` | 「背语雁 © 2026 · 为高考文言备考而作」+ 站内隐私页链接 |
| — | 隐私说明页 | `/privacy.html` | 独立页，见下文 |

### 站点结构

| 路径 | 说明 |
|---|---|
| `/index.html` | 官网首页（站点根直接是官网，不再跳转 App） |
| `/site/index.html` | `meta refresh` 跳回 `../` 的兼容页，服务原项目书签 |
| `/privacy.html` | 隐私说明页 |
| `/app/` | 网页版 App：`index.html`、`manifest.webmanifest`、`sw.js`、三图标 |
| `/app/app-update.json` | 网页版清单副本，相对路径按 `/app/` 基准重写 |
| `/app/index.html.gz` | `webGzUrl` 选填 gzip 加速源 |
| `/背语雁.html` | 站点内单文件版入口 |
| `/version.json` | 根版本清单（APK 客户端读取） |
| `/app-update.json` | 根更新清单（网页版读取） |
| `/背语雁.apk` | 站内 APK，下载按钮目标 |

### 零外链硬约束

系统字体栈 `system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`；图形全部为内联 SVG / CSS 绘图；无 Google Fonts、无 `@font-face` 外链、无 `@import`、无外链图片、无 `example.com` 占位图、无 CDN、无外部站点链接。深浅色用 CSS 变量 + `data-theme`，首次跟随系统偏好，之后记忆在本机 `localStorage`。页面加载完成后只存在同源请求。

下载区与更新日志读同一份 `./version.json?v=<时间戳>`：成功时写入版本、APK 体积（MB）、最低安卓版本、发布日期与 SHA-256，并用 `new URL(apkUrl, 清单URL)` 设置下载按钮；失败 / 字段缺失时降级为静态文案「版本信息暂不可用 · Android 5.0+ · 约 0.2 MB」，按钮仍指向站内 `./背语雁.apk`，不弹错误、不阻塞页面。

## 更新协议

### 清单字段（`scripts/gen-manifests.mjs` 生成，禁止手工维护）

- **`deploy/version.json`：18 键**（16 必填 + 2 选填）：`product`、`packageName`、`version`、`versionCode`、`apkVersion`、`apkVersionCode`、`webVersion`、`webVersionCode`、`minVersionCode`、`releaseDate`、`minSdk`、`webUrl`、`apkUrl`、`apkSize`、`apkSha256`、`changelog`（必填）；`webGzUrl`、`apkUrlCdn`（选填，后者默认空串）。
- **`deploy/app-update.json`：20 键**（17 必填 + 3 选填）：上表 18 键全字段超集，再加 `webHtmlUrl`（必填）、`devNotes`（选填）；选填共 `webGzUrl`、`apkUrlCdn`、`devNotes`。
- **`deploy/app/app-update.json`**：同上 20 键等价副本，由脚本自动生成并按 `/app/` 基准重写相对路径（`./app/index.html` → `./index.html`、`./背语雁.apk` → `../背语雁.apk`、`webUrl` → `./`）。
- `version.json` 与根 `app-update.json` 的 #1–#18 由同一份数据源生成、逐字段相同。
- 脚本内置两份字段白名单，逐项校验「键集合 + 必填齐全 + 类型正确 + 五处版本号一致 + 相对路径无域名 + 生成后回读一致」，任一不符即构建失败。五处版本号 = `version` / `apkVersion` / `webVersion` / `changelog` 首行 / `AndroidManifest.xml` 的 `versionName`，首发均为 `1.0.0`，`versionCode` 均为 `100`。
- `apkSize` 由 `stat` 真实计算、`apkSha256` 由 SHA-256 真实计算（64 位小写 hex）；**禁止手写、估算或编造**。未回填 `UPDATE_BASE` 时为**预发布态**：`apkSize=0`、`apkSha256=""`，客户端解释为「暂无可用更新」并静默跳过。

### 版本号规则

`version` / `apkVersion` / `webVersion` 为三段 `MAJOR.MINOR.PATCH`；`versionCode` / `apkVersionCode` / `webVersionCode` 独立单调递增，首发均从 `100` 起。比对方向一律「清单值 > 本地值」才算有更新，天然防回退。仅网页内容热更新时推进 `version` / `versionCode` / `webVersion` / `webVersionCode`，**不动 `apkVersionCode`**；产出新 APK 时两者一起推进。

### 双通道状态机

| 通道 | 对象 | 清单 | 结果 | 是否改变 APK |
|---|---|---|---|---|
| **A 网页内容热更新** | `/app/index.html` 与 APK 内 WebView 页面 | `app-update.json` | 静默替换 HTML，保留 `localStorage` | 否 |
| **B APK 版本更新** | 原生 APK | `version.json` | 展示 changelog 与「前往下载」 | 是 |

- **触发**：启动延迟 2 秒静默检查一次（仅首次，模块级标记），网页版与原生 App 都会检查；「我的 → 版本更新 → 检查更新」可手动触发。两通道并行、互不阻塞。
- **共用**：`?v=<时间戳>` 防缓存、`product` + `packageName` 双重校验、多源重试（HTML 最多 3 源）、应用内卡片四态文案 `检查中…` / `发现新版本 vX` / `已是最新版本` / `检查更新失败，请检查网络`、失败静默降级。
- **通道 A**：比对 `webVersionCode > APP_VERSION_CODE` 且 `webVersion !== APP_VERSION` → 按 `webHtmlUrl` → `webUrl` → `webGzUrl` 多源下载（gzip 源在支持 `DecompressionStream` 时解压）；**版本闸门**要求正文含目标版本号，否则丢弃换源，防止更新到旧页；`document.write` 替换或 `location.reload()` 都**不清理 localStorage**；若 `window.__wenyanListenBusy()` 为真（正在听读播放），只写「新版本已就绪」标记，空闲后再 reload，**绝不中途替换 DOM**。APK 内 `file://` 页面替换时会把 `MainActivity` 注入的 TTS 桥接与 `update-config.js` 重新插回 `<head>`。
- **通道 B**：`apkVersionCode > APP_VERSION_CODE` 或本机低于 `minVersionCode` 判定有更新；预发布态（空哈希 / 体积 0）视为「暂无可用更新」。**P0 不做应用内安装**：不申请 `REQUEST_INSTALL_PACKAGES`，卡片只展示 changelog 与「前往下载」/「暂不更新」，点击后用 `WenyanExternal.open()` 以系统浏览器 Intent 打开官网下载页，由系统安装器完成；官网下载区展示 APK 的 SHA-256 供核对。
- **UI 挂载点**：「我的」页新增版本信息（`v<version>` / `versionCode` / `packageName` / `releaseDate` / 最低安卓版本）、「检查更新」按钮与应用内更新卡片，沿用 `appTip` / `tipCard` 风格，深浅色均由 CSS 变量驱动。

### 失败降级（任何一行都不得影响离线主流程）

无网络 / 飞行模式、清单不可达 / 404 / 超时（5 秒）、字段缺失或 `product` 不匹配、HTML / APK 下载失败、SHA-256 / 体积 / 版本闸门不通过、`UPDATE_BASE` 为空——一律静默结束：不请求、不重试风暴、不弹阻塞、不写本地状态、不清理进度。背诵、听读、词库、错词本、朗读、深浅色与进度持久化全部照常。清单不可达时单次检查最多一组请求，手动检查时才显示「检查更新失败，请检查网络」。

### 相对路径与查询串透传

- 清单中 `apkUrl` / `webUrl` / `webHtmlUrl` / `webGzUrl` 一律相对路径；**不得硬编码任何域名**（唯一例外 `apkUrlCdn` 默认空串）。中文 APK 文件名由 `new URL()` 自动百分号编码，禁止手写编码串。
- `src/update.js` 的 `resolveFrom(rel, baseHref)` 是**唯一**的 URL 派生工具：`new URL(rel, baseHref)` 解析，并把当前页 `location.search` 与清单 URL 的 `search` 合并继承到派生 URL。官网内联脚本使用同一套逻辑。这样发布环境的分享链接带 `?sharecode=...` 访问凭据时，清单、HTML、APK 等所有派生 URL 都会携带凭据，静态资源不会被访问控制拦截。
- 网页版清单基准：优先 `window.__UPDATE_BASE__`，否则尝试当前目录与其上级目录（`/app/` 下会命中 `/app/app-update.json` 等价副本，站点根会命中根清单），取通过双重校验者。
- APK 内为 `file://` 源：`window.__UPDATE_BASE__` 为空或缺失 → **完全跳过更新检查**（不报错、不联网，等价上一版离线行为）；非空 → 拼接 `version.json` / `app-update.json` 并发起静默检查。

### `UPDATE_BASE` 构建期注入

- `android/build-apk.sh` 从环境变量 `UPDATE_BASE`（未设置时读 `android/update-base.conf`）读值；显式传非空值时回写 conf，显式传空串时清空 conf。
- 脚本生成 `android/assets/update-config.js`，内容**仅**把常量挂到 `window.__UPDATE_BASE__`（Node `JSON.stringify` 安全转义）。`MainActivity.loadPage()` 在注入 `tts-bridge.js` 之后、**所有内联脚本之前**，用与 TTS 桥接相同的内存注入机制挂载该常量。
- **绝不改写 `assets/index.html`**：它必须与 `/workspace/背语雁.html` 逐字节一致，构建期 `cmp -s` 校验不得破坏。只允许新增独立 asset 并在运行时内存注入。
- 更新检查选用 **WebView 内 JS fetch** 而非 `HttpURLConnection`：清单解析、相对路径 `new URL` 解析、查询串透传、版本闸门与双通道状态机全部在 `src/update.js` 里与网页版共用同一套代码，Java 层无需重复实现协议；`file://` 跨域所需的 `setAllowUniversalAccessFromFileURLs(true)` 已开启。

## 发布与回填时序（发布拿到网址后只跑两条命令）

先有网址还是先有 APK 的循环依赖按以下顺序解开：本地先构建一版**更新关闭**的 APK 与预发布态清单 → 上传 `deploy/` 取得固定公网根 URL → 回填并重签名 → 重算清单与最终 APK。

发布拿到公网根 URL 后，执行（**不改任何源码**）：

```bash
cd /workspace/wenyan-recite
UPDATE_BASE='<公网根URL>/' bash android/build-apk.sh   # 重新构建并签名最终 APK，注入 UPDATE_BASE
node scripts/gen-manifests.mjs                          # 重算 apkSize/apkSha256，生成三份清单，复制最终 APK 到 deploy/背语雁.apk
```

第二条命令会输出核对摘要（APK 字节数、SHA-256、三份清单路径、字段校验结果）。回填后重新上传 `deploy/` 内的清单与最终 APK 即可。`UPDATE_BASE` 可以带 `?sharecode=...`，客户端按上节查询串透传规则处理；常量里不含任何 token / 密钥（口令与凭据不写入仓库）。验证完如需回到关闭状态，执行 `UPDATE_BASE='' bash android/build-apk.sh` 再 `node scripts/gen-manifests.mjs` 即可，脚本幂等可复现。

## 安卓 App（APK）

- **APK 路径**：`/workspace/背语雁.apk`；**包名** `com.beiyuyan.wenyan`；`versionCode=100` / `versionName=1.0.0`；label **背语雁**；minSdk 21（Android 5.0+）/ targetSdk 34。
- **安装**：把 APK 传到手机后点击安装，系统提示时允许「未知来源 / 安装未知应用」。换包名后**无法覆盖安装旧包**，且 WebView 的 `localStorage` 按应用数据目录隔离，**旧版进度不自动迁移**；可在旧版「我的」导出明文 JSON，装好本包后在同一页导入恢复。两包可并存。
- **权限（相对上一版「零权限」的唯一放宽）**：清单中**有且仅有 `android.permission.INTERNET`** 一条，用途只限读取本站版本清单、下载网页热更新 HTML 与用户主动前往下载页。原因：`file://` 页面无法用相对路径找到站点清单，需要一个官网绝对地址才能做静默检查。不申请 `REQUEST_INSTALL_PACKAGES`（P0 不做应用内静默安装），不申请存储 / 定位 / 电话 / 相机等任何其它权限，不放行 `usesCleartextTraffic`。
- **四条保证**：① 核心背诵 / 词库 / 错词本 / 句式 / 出处 / 听读 / 朗读 / 深浅色 / 进度**完全离线可用**；② 检查更新失败自动跳过，不阻塞启动、不重试风暴、不弹错误对话框；③ **不上传任何用户数据**，只向 `UPDATE_BASE` 发起 GET，无 POST / 埋点 / 统计 / 第三方域名；④ 发布站点必须 HTTPS。
- **原生中文语音合成桥接**：`assets/tts-bridge.js` 在页面所有脚本执行前由 `MainActivity` 内存注入，由原生 `android.speech.tts.TextToSpeech` 提供 `WenyanTTS` 接口与 `window.__wenyanEnd` 回调链；系统 WebView 即便不实现网页 `speechSynthesis`，朗读仍能发声。朗读效果依赖手机已安装的中文 TTS 引擎与语音数据，缺失时静默跳过。
- **其余保留能力**：10 项 WebSettings、`file://` 下 `localStorage` 内存兜底、返回键 `goBack()`、`onDestroy` 释放 TTS、清单 `configChanges`、系统主题、v1 + v2 自签名。

### 重新构建

```bash
cd /workspace/wenyan-recite && UPDATE_BASE='' bash android/build-apk.sh
```

固定顺序：`[0/9]` 校验必需文件（含 `assets/update-config.js`）→ `aapt2 compile` → `aapt2 link`（`-A` 直接打入 assets）→ `javac -source 11 -target 11` → `d8 --min-api 21` → 追加 `classes.dex` → `zipalign -f -p 4` → `apksigner` 开启 v1 + v2。**`zipalign` 严格位于签名之前**，v2 签名后不再改动 APK 任何字节。工具链已预置在环境内，脚本全程不联网、不执行 `npm run build`、不改写成品 HTML / 词库 / 文档。

> **签名一致性（必须遵守）**：`android/beiyuyan.keystore`（alias `beiyuyan`，`CN=背语雁, O=Beiyuyan, C=CN`）是本应用唯一有效的自签名密钥。脚本检测到它已存在时会**复用而不重建**。**后续所有背语雁版本必须复用同一个 keystore**，否则同包名升级会因签名不一致被系统拒绝覆盖安装。keystore 口令只通过构建环境变量注入，**不写入 README、脚本注释或任何文档**；请勿把该密钥用于其它应用。旧包名时代的 keystore 已移出发布目录归档，不再使用。

## 以 App 方式使用（PWA）

`deploy/app/` 自包含 `index.html`、`manifest.webmanifest`、`sw.js`、`icon-192.png`、`icon-512.png`、`icon.svg`，另有一份 `app-update.json` 等价副本。`manifest` 的 `id` / `start_url` / `scope` 均为 `./`，SW 注册 `./sw.js`，名称与简称都是**背语雁**，缓存名前缀 `beiyuyan-pwa-` + 版本号 `1.0.0`（与清单 `version` 同步），`activate` 阶段额外清理更名前 `wenyan-recite-pwa-*` 旧缓存。用浏览器打开 `/app/` 后选择「安装应用 / 添加到主屏幕」即可；断网后由 SW 预缓存继续提供全部 7 个 Tab。

单文件版为保证 `file://` 下零外部请求，把 manifest 与图标内联为 `data:` URI 并跳过 SW 注册，因此不会触发安装流程。

| 对比项 | 双击版 `/workspace/背语雁.html` | 在线 PWA 版 `/app/` |
|---|---|---|
| 形态 | 单个 HTML，零外部请求 | 静态目录（HTML + manifest + SW + 图标） |
| 安装到主屏幕 | 不支持 | 支持 |
| Service Worker | 不注册（条件式跳过） | 注册并预缓存 |
| 业务功能 | 7 Tab、听读、背词、深浅色、进度全量 | 同左，业务内容逐字节一致 |
| 进度 | 与网页版、APK 各自独立（localStorage 按来源隔离） | 同左 |

## 隐私说明（逐条）

1. **完全离线运行**：背诵、听读、词库、错词本、句式、出处、深浅色与进度全部在本机完成。
2. **不收集任何数据**：无账号、无注册、无埋点、无统计 SDK、无上传接口；进度存于本机 `localStorage`，可由用户自行导出备份。
3. **检查更新仅访问本站版本清单**：只向站点根发起 GET 读取 `version.json` / `app-update.json`，以及用户主动点击更新后下载站内 HTML 或 APK；不访问第三方域名、不携带用户标识。
4. **权限**：APK 仅声明 `android.permission.INTERNET`，用途只限上述更新检查与下载；核心功能断网完全可用。
5. **失败自动跳过**：不重试风暴、不弹阻塞、不显示「离线不可用」。

完整说明见站内 `/privacy.html`。

## 已知限制

- 中文 TTS 音色取决于本机系统的中文语音引擎；不支持时自动降级为可视文本逐段提示（不报错、不联网）。
- `sources[].url` 仅作溯源文本展示，在 App 内不渲染为可点击外链，官网也不放外部站点链接。
- 当前词库为 16 词 / 40 义项样本库，考纲全量补齐留待后续版本；代码不硬编码规模数字。
- 换包名不迁移旧进度；P0 不做应用内静默安装，APK 更新需用户经系统浏览器与系统安装器完成。
- 预发布态清单（`apkSize=0` / 空 SHA-256）只用于本地与服务探测，**禁止当作最终交付**；正式交付前必须完成 `UPDATE_BASE` 回填并重跑清单生成。
