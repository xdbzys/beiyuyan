# 背语雁

高中文言文实词虚词**语境背诵**软件。最小练习单位为 `(wordId, senseId, exampleId)` 三元组，答案唯一绑定「例句 + 义项」；作答后按简化 SM-2 间隔重复排期，并以本地错词本沉淀薄弱点。

当前版本 **v1.24.0 / versionCode 142**，包名 `com.beiyuyan.wenyan`，签名沿用 `android/beiyuyan.keystore`。

## 1. 交付形态与技术栈

| 形态 | 路径 / 入口 | 说明 |
|---|---|---|
| 单文件 HTML | `/workspace/背语雁.html` | React 19 + Vite 6 + `vite-plugin-singlefile` 全内联，`file://` 双击即开，核心功能零外链 |
| 官网 | 站点根 `/` → `deploy/index.html` | 纯静态 HTML/CSS/JS/SVG，含版本、下载、更新日志、隐私页 |
| 网页版 PWA | `/app/` → `deploy/app/` | 可安装、SW 离线缓存，业务内容与单文件版一致 |
| 安卓 APK | `/workspace/背语雁.apk` | Java 11 / minSdk 21 / targetSdk 34，单 `MainActivity` + WebView + 自写 `ApkProvider`，零 AndroidX |

权限仅 `INTERNET`（读取版本清单、应用内下载 APK）与 `REQUEST_INSTALL_PACKAGES`（用户主动更新后调起系统安装器，非静默安装）。不登录、不埋点、不收集非必要数据、不引入外部 CDN 或第三方统计。

## 2. 项目识别摘要与目录

| 路径 | 职责 |
|---|---|
| `src/core.js` | 纯逻辑：索引（含 `unitById`）、干扰项、冷却与简化 SM-2、派生知识标签/考频、遗忘率与周报、模糊匹配、快照迁移与启动自愈 |
| `src/main.jsx` | 入口 + App 全局状态容器、主题/字号、导航、返回键层级、更新控制器挂载 |
| `src/ui.jsx` | 共享组件：`TABS`/`TabBar`/`TopBar`/`ExampleCard`/`AnswerBox`（折叠 + 反馈条）/`Tag`/`KnowledgeTags`/`PageTip`/`EmptyState`/`ErrorState`/`SettingsRow`/`TipLayer`/`ConfirmLayer` |
| `src/onboarding.jsx` | 首次启动三步引导，`byy_onboarding_v1` |
| `src/pagesLearn.jsx` | 背诵与温习答题状态机、手滑改判、长按跳过、断点续学、同类句判断微练习 |
| `src/pagesFlash.jsx` | 闪卡背词（默认只显示例句、逐句查看义译、每次随机重排） |
| `src/pagesLibrary.jsx` | 词库 / 词条详情 / 错词本 / 课内文言文页 |
| `src/pagesExtra.jsx` | 句式页 / 我的页（进度、周报、设置、备份恢复、更新卡片） |
| `src/update.js` | 双通道更新协议客户端与 `useUpdateCheck()` |
| `src/data/` | 词库唯一事实来源：`wordBank.js`（138 词 / 340 义项 / 9 类句式，另有 `sensesExtra.js` 补 61 个高频义项）、`examplesExtra.js`、`examExamples.js`、`related.js`、`polyphone.js`、`senseMeta.js`、`texts*.js` |
| `scripts/validate-content.mjs` | 作者端词库内容质量校验（V01~V09），接入发布门禁 |
| `scripts/release-gate.mjs` | 发布门禁：keystore、五处版本、APK 头/大小/SHA-256、清单字段、内容质量 |
| `scripts/gen-manifests.mjs` | 生成三份清单、复制 APK、调用发布门禁 |
| `scripts/sync-site.py` | 同步 `deploy/` 到 GitHub Pages 仓库 |
| `android/` | 安卓壳工程与 `build-apk.sh`（复用固定 keystore） |
| `tests/` | 单元、静态与 CDP 浏览器回归测试 |

### 7 Tab → 6 Tab 合并评估结论

现网底部导航实际为 **6 个 Tab**：背诵 / 词库 / 错词本 / 句式 / 课文 / 我的；「出处」已并入「课文」页（原文 + 逐字标注 + 篇目聚合），「扩展」已更名为「句式」。6 个位置在 360dp 屏宽下每格约 60dp、热区高度 ≥48px，未出现拥挤；因此**不再合并，也不删除任何原路由**（`openSource()` / `openPattern()` 兼容入口保留）。评估依据：`src/ui.jsx` 的 `TABS` 常量与 `tests/p1p2-browser-check.mjs` 实测。

## 3. 本地持久化与兼容性

| 键 | 内容 | 兼容策略 |
|---|---|---|
| `wenyan_progress` / `wenyan_mastered` / `wenyan_srs` / `wenyan_wrong_items` | 义项作答与例句覆盖、手动掌握、按句的记忆曲线、错题 | 主 key + `__bak` 影子双写 + 全量快照 + 私有文件 / IndexedDB 启动自愈 |
| `wenyan_settings` / `wenyan_practice_mode` / `wenyan_study_log` / `wenyan_study_words_log` | 设置、模式、学习日志 | `loadSettings()` 合并默认值；快照 `migrateSnapshot()` 按 `SNAPSHOT_VERSION` 迁移 |
| `wenyan_web_applied_version_code` | 网页版已应用版本码，与 APK 版本码解耦 | 防止网页热更后重复提示 |
| `byy_onboarding_v1` / `byy_tip_*` / `byy_font_scale` / `byy_recent_words` / `byy_wrong_filter` / `byy_learn_state` | 引导、页内 Tip、字号、最近查看、错词筛选、断点续学 | 均可丢失后自动重建，不影响学习数据 |

新增知识字段（`word.importance` / `word.sourceTags` / `word.knowledgeType` / `sense.*`）全部**可选、向后兼容**：旧数据无字段时按真实语料派生考频与知识类型，并显示「待标注」占位，绝不阻塞展示。

## 4. 构建与发布命令

```bash
cd /workspace/wenyan-recite
npm install
npm run build                                        # 产出 /workspace/背语雁.html 与 deploy/
UPDATE_BASE='https://xdbzys.github.io/beiyuyan/' bash android/build-apk.sh
node scripts/gen-manifests.mjs                        # 内部自动调用 release-gate.mjs
python3 scripts/sync-site.py                          # 同步 deploy/ 到 GitHub Pages
adb install -r /workspace/背语雁.apk                   # 覆盖升级（同签名同包名）
```

固定顺序：`npm run build` → `build-apk.sh` → `gen-manifests.mjs`（含门禁）→ `sync-site.py`。`UPDATE_BASE` 构建期注入 `android/assets/update-config.js`，`MainActivity.loadPage()` 在所有内联脚本前内存注入，**不改写 `assets/index.html`**。

**签名一致性**：所有版本必须复用 `android/beiyuyan.keystore`，否则同包名升级会被系统拒绝覆盖安装；口令仅通过构建环境变量注入，不写入仓库与文档。历史归档 `docs/PRD.md`、`docs/QA报告.md` 不参与构建。

## 5. GitHub 更新协议与发布规范

### 5.1 双通道清单

| 清单 | 用途 | 关键字段 |
|---|---|---|
| `deploy/version.json` | APK 客户端（通道 B） | `product`、`packageName`、`version`、`versionCode`、`apkVersion`、`apkVersionCode`、`webVersion`、`webVersionCode`、`minVersionCode`、`releaseDate`、`minSdk`、`webUrl`、`apkUrl`、`apkSize`、`apkSha256`、`changelog`、`webGzUrl`、`apkUrlCdn` |
| `deploy/app-update.json` | 网页版 / 应用内网页热更（通道 A） | 上表全字段超集 + `webHtmlUrl`、`devNotes` |
| `deploy/app/app-update.json` | `/app/` 同名等价副本 | 相对路径按 `/app/` 基准重写 |

字段由 `scripts/gen-manifests.mjs` 同源生成，禁止手工维护；版本比较以 `versionCode` 优先，禁止降级。可选扩展字段（未来灰度 / 渠道，如 `channel`、`rollout`、`manifestVersion`）必须旧客户端可忽略，不得破坏现有必填项。

### 5.2 原子发布顺序与缓存头建议

1. 构建并本地跑通 `release-gate.mjs` + 回归测试。
2. **先上传新 APK 与校验文件**（`deploy/背文雁.apk`），确认公网可下载且字节与本地 SHA-256 一致。
3. **再更新清单**（`version.json`、`app-update.json`、`deploy/app/app-update.json`）与官网首页。
4. 清单更新失败时保留旧清单 + 新 APK：客户端仍指向旧清单，不会拉取到未声明的新包；重新上传清单即可完成发布或撤回。

GitHub Pages 静态托管建议缓存策略：APK / HTML 不可变发布可带版本查询串；清单 `version.json` / `app-update.json` 使用 `Cache-Control: public, max-age=0, must-revalidate` 与 `ETag`，避免客户端读到过期清单；客户端已统一追加 `?v=<时间戳>` 与 `Cache-Control: no-store` 请求头。

### 5.3 客户端状态机与失败恢复

`idle → checking → available → downloading → verifying → ready → installing → success / failed / cancelled`。

- 启动延迟 2 秒静默检查 + 「我的 → 检查更新」手动检查；失败按原因区分提示（清单校验失败 / 检查超时 / 网络不可达），不重试风暴、不阻塞离线学习。
- `applyUpdate()` 仅在 `apk.usable === true`（`apkSize > 0` 且 `apkSha256` 为 64 位 hex）且 `inAppSupported()` 时调用 `WenyanUpdate.downloadVerified(primary, fallback, sha256, size)`；否则降级打开官网下载页并提示「安装包尚未就绪」。
- 原生层下载到应用私有目录 `.part` 临时文件，流式计算 SHA-256 与大小；校验失败删除临时文件并回调 `verify_failed`，自动切换备用源，通过后才经 `ApkProvider` 调起系统安装器。用户取消安装、被杀进程、断网均保留学习数据，下次启动可重试。

## 6. 作者端内容维护与发布检查清单

### 6.1 内容维护流程

1. 词库增改只改 `src/data/` 下的真实语料，不编造释义、出处、翻译；补充例句统一放 `examplesExtra.js`。
2. 运行 `node scripts/validate-content.mjs`；失败时按 `源文件 :: 词条/义项/字段` 定位修复（V01 基础字段、V02 义项重复、V03 例句与义译缺失、V04 占位文本、V05 标签冲突、V06 干扰项不足、V07 例句与义项错配、V08 出处交叉提示、V09 句式引用）。
3. 如显式标注 `importance` / `knowledgeType` / `sourceTags`，值须符合 `scripts/validate-content.mjs` 白名单，且不得与既有语料矛盾。
4. 递增五处版本号（见 `release-gate.mjs` 校验项）并在 `src/update.js` 的 `RELEASE_NOTES` 增补日志。

### 6.2 发布检查清单（每项必须打勾）

- [ ] `node scripts/validate-content.mjs` → `CONTENT_PASS: YES`
- [ ] `node tests/p1p2-check.mjs` → 0 失败
- [ ] `node scripts/release-gate.mjs` → 全项通过，APK 大小与 SHA-256 与清单一致
- [ ] `node tests/p0-browser-check.mjs`、`node tests/wording-audit-check.mjs`、`node tests/p1p2-browser-check.mjs`、`node tests/feature-v124-browser-check.mjs` → 0 失败、0 JS 异常
- [ ] `adb install -r /workspace/背语雁.apk` 覆盖安装成功，旧进度、错词本与设置不丢失
- [ ] 手动检查更新 → 下载 → 校验 → 安装链路实测通过
- [ ] 上传 APK 与校验文件后，再上传清单；公网 `curl -I` 与 `sha256sum` 核对一致

## 7. 手工测试矩阵

| 维度 | 覆盖项 |
|---|---|
| Android 版本 | 8 / 10 / 12 / 14（focus：未知来源授权、安装 Intent、WebView localStorage） |
| 网络 | Wi-Fi / 移动网络 / 飞行模式 / 弱网超时 |
| 中断与恢复 | 下载中断、切后台、杀进程、安装取消、低存储、重复检查 |
| 清单异常 | 404、JSON 损坏、`product` 不匹配、`apkSize=0` / 空 SHA-256、版本码降级 |
| 下载与校验 | SHA-256 不匹配、大小不符、备用地址切换、伪协议 CDN 拦截 |
| 学习主流程 | 首启三步引导、Q1/Q2 判分、手滑改判、长按跳过、断点续学、闪卡随机、温习独立界面、错词重测、周报与备份恢复 |
| 无障碍与显示 | 深色 / 护眼 / 字号 90%~115%、横屏 / 小屏、触控热区 ≥44px、软键盘避让 |

## 8. 风险与失败回滚手册

| 风险 | 现象 | 回滚动作 | 学习数据影响 |
|---|---|---|---|
| 清单发布后 APK 不可达 | 用户下载失败 | 恢复上一版 `version.json` / `app-update.json`；保留各历史 APK 至少 2 个版本 | 无 |
| 清单 SHA-256 / 大小不匹配 | 校验失败、不调起安装器 | 立即用上一版清单回滚，重新上传正确 APK 后重跑 `gen-manifests.mjs` | 无 |
| 新 APK 严重缺陷 | 崩溃或功能异常 | GitHub Pages 恢复上一版清单与 APK；用户端旧版继续使用，不强制升级；修复后递增版本码再发（禁止降级） | 无（localStorage 按应用数据保留） |
| 内容错漏 | 义译 / 出处错误 | 回退 `src/data/` 对应条目并提交修正版，跑 `validate-content.mjs` + 递增版本重新发布 | 无 |
| 签名密钥丢失 | 无法覆盖升级 | 从安全备份恢复 `android/beiyuyan.keystore`；严禁新建 keystore（需用户导出 JSON 备份后重装） | 需手动导出/导入备份 |

任何失败发布都遵循：**先回滚清单 → 保留旧 APK → 客户端继续旧版 → 修复后以更高 `versionCode` 重发**；不删除 localStorage 业务键，不执行静默降级安装。

## 9. 隐私与已知限制

- 全部学习功能离线可用；检查更新仅 GET 本站版本清单与更新包，无账号、无埋点、无第三方域名。详见 `/privacy.html`。
- `sources[].url` 仅作溯源文本，App 内不渲染为可点击外链。
- 跨设备迁移请使用「我的 → 数据备份 / 恢复」导出明文 JSON；同一签名覆盖升级自动保留进度。
- 生成器与测试依赖本地 Node / Python / Android SDK 工具链，构建全程不联网。

## 10. 下一步可执行任务

| # | 角色 | 产出物 | 验收标准 |
|---|---|---|---|
| 1 | 内容编辑 | 补齐通假字专字段与更多教材篇目标签 | `validate-content.mjs` 中 `待标注` 占位显著减少，且 0 失败 |
| 2 | 测试工程师 | Android 8/10/12/14 真机手工测试矩阵报告 | 全部场景按第 7 节逐项通过，覆盖未知来源拒绝与安装取消 |
| 3 | 发布负责人 | 灰度/渠道字段扩展与 ETag/Cache-Control 上线核验 | 旧客户端忽略新增字段正常升级；清单响应带 `must-revalidate` |
| 4 | UI 设计师 | 折叠态与深色/护眼视觉走查及小屏截图 | 6 Tab 无裁切、触控热区 ≥44px、无硬编码纯白纯黑 |
| 5 | 维护开发者 | 历史 APK 归档与发布门禁 CI 化 | 保留至少 2 个历史签名 APK；PR 合并前自动跑门禁与回归 |
