# 《背群英·文言版》独立 QA 验证报告

> 执行人：严过关（QA 工程师）　｜　团队：software-wenyan　｜　全程简体中文
> 验证日期：2026-11-06　｜　验证方式：**全部自行执行**，不引用工程师/README 的任何自测结论
> 被测成品：`/workspace/背群英文言版.html`（432,386 字节）
> 被测源码：`/workspace/wenyan-recite/src/*`、`index.html`、`vite.config.js`、`package.json`
> 需求基线：`/workspace/wenyan-recite/docs/PRD.md`（§3 裁剪表 / §4 统一模板 / §5 状态机 / §6 听读复用 / §7 UI）
> 约束遵守：**未修改任何应用源码、未修改 `wordBank.js`、未修改 `PRD.md`**；只新增 `tests/` 下脚本与本文档。

---

## 0. 结论速览

| 项 | 结果 |
|---|---|
| `DATA_PASS` | **YES**（正式数据 0 条失败） |
| `LOGIC_PASS` | **YES**（PRD §5 状态机数据层全量验证通过） |
| `BROWSER_PASS` | **YES**（Round 2 回归，0 JS 运行时错误） |
| `SELFTEST_PASS` | **YES**（10 类坏数据全部被捕获，注入后确实输出 `DATA_PASS: NO`） |
| 构建 | 通过；成品与 `dist/index.html` 字节级一致（md5 `b45e600c…`） |
| 例句真实性抽查 | **25 条**：确认一致 18 / 有异文但可接受 7 / 不符或疑似编造 **0** / 无法核实 0 |
| 静态扫描 | 听读四件套各 **1 套定义**；`TABS`=7 且映射一致；`alert`/`fetch`/`XMLHttpRequest`/`ghp_`/外部 `src`/`href` 全部 **0** |
| **最终路由判定** | **`ROUTE: NoOne`**（两轮内全绿；过程中 3 处失败均为测试脚本自身 Bug，按规范 `ROUTE: QA` 自行修复，应用源码零改动） |
| 疑似编造例句 | **无**（明确结论，不含糊） |
| 遗留问题 | 5 项可追溯性/命名/复用类**非 Bug 事项**，详见 §7 |

---

## 1. 验证环境与可复现产物

| 项 | 值 / 命令 |
|---|---|
| Node | `v22.13.1` |
| 浏览器 | `Google Chrome 144.0.7559.132`（`/usr/bin/chromium`，headless=new + CDP 9222） |
| 构建 | `vite v6.4.5` / `React 19` / `vite-plugin-singlefile` |
| 联网核对 | `WebSearch` / `WebFetch` 可用，实际完成 4 次 WebFetch + 7 次 WebSearch |

本次新增（全部落在允许的 `tests/` 与 `docs/` 内）：

| 文件 | 用途 |
|---|---|
| `tests/validate-data.mjs` | **交付物①**：数据完整性全量校验（含 `--self-test` 自证伪模式） |
| `tests/static-scan.mjs` | 源码 + 成品的字符级静态计数 |
| `tests/core-logic-check.mjs` | PRD §5 状态机数据层全量验证（124 单元 × 2 难度） |
| `tests/browser-check.mjs` | CDP 浏览器实测（挂载 / 答题 / 7 Tab / 深浅色 / TTS 降级） |
| `tests/screenshot.mjs` | 390×844 深浅色截图 |
| `tests/shot-light.png` / `tests/shot-dark.png` | 目视核对证据 |
| `tests/logs/*.log` | 5 份完整命令输出归档 |
| `docs/QA报告.md` | **交付物②**：本文档 |

一键复现（离线 4 条，exit 均为 0）：

```bash
cd /workspace/wenyan-recite
node tests/validate-data.mjs --self-test   # 自证伪
node tests/validate-data.mjs               # 正式数据
node tests/static-scan.mjs
node tests/core-logic-check.mjs
# 浏览器（需先起 CDP Chromium，命令见 §6.4）
node tests/browser-check.mjs
```

---

## 2. 验证项总览（验证项 / 命令 / 实际输出 / 结论）

| # | 验证项 | 命令 | 关键实际输出 | 结论 |
|---|---|---|---|---|
| A0 | 脚本自证伪 | `node tests/validate-data.mjs --self-test` | 失败明细 10 条；`DATA_PASS: NO`；`SELFTEST_PASS: YES` | 通过（脚本确实会报 NO） |
| A1 | 数据完整性全量 | `node tests/validate-data.mjs` | 失败明细 0 条；`DATA_PASS: YES` | 通过 |
| B | 例句真实性抽查 | WebSearch ×7 / WebFetch ×4 | 25 条逐条核对，0 编造 | 通过（另见 §7 可追溯性瑕疵） |
| C1 | 重跑构建 | `npm run build` | `✓ built in 888ms`；成品 432386 bytes | 通过 |
| C1b | 成品一致性 | `md5sum` / `cmp` | 双份 md5 相同；`cmp` 一致 | 通过 |
| C2 | 静态扫描 | Grep 工具 + `node tests/static-scan.mjs` | 关键定义各 1；禁用项全 0 | 通过 |
| C3 | 状态机 | 源码逐行核对 + `node tests/core-logic-check.mjs` | `LOGIC_PASS: YES`；496 组出题 0 异常 | 通过 |
| C4 | 浏览器实测 | `node tests/browser-check.mjs` | `BROWSER_PASS: YES`；0 JS 错误 | 通过 |
| C5 | TTS 降级 | 静态分支 + CDP 加载前注入屏蔽 | 保护分支 6/6；屏蔽后 0 错误 | 通过 |
| C6 | 深浅色目视 | `node tests/screenshot.mjs` + ViewImage | 目标字高亮在深色下清晰可辨 | 通过 |

---

## 3. A. 数据完整性（`validate-data.mjs`）

### 3.1 先证伪（防止假阴性）

按用户要求**先证伪自己的检查脚本**。设计：`--self-test` 模式在内存里对真实数据做 `JSON` 深拷贝后注入 10 条坏数据（每类规则各 1 条），跑**与正式数据完全相同的 `validate()` 函数**；深拷贝保证绝不改动 `wordBank.js`。这等价于「构造坏数据跑一次，再删掉跑正式数据」，且比只注入 1 条覆盖更全。

```
$ node tests/validate-data.mjs --self-test
[C01] ... examples（词库例句） = 124 条 ... patterns.examples = 23 条（judgment 被削 1 条→25-2）
------------------------------------------------------------------------
失败明细（10 条）
------------------------------------------------------------------------
    1. [C02] words[zhi]/senses[zhi-s1].examples → 例句数 2 < 3
    2. [C03] words[zhi]/senses[zhi-s2]/examples[0].translation → 字段为空/缺失（值为 ""）
    3. [C04] words[qi]/senses[qi-s1]/examples[0].text → 原句不含目标字「其」
    4. [C05] words[er].flexUsage.items → has=true 但 items 为空
    5. [C06] words[yi].relatedPatterns[2] → 悬空引用句式 id「__dangling_pattern__」
    6. [C10] words[nai]/senses[nai-s1]/examples[0].text → 疑似占位文本：TODO 待补充的示例句乃
    7. [C07] chapters[ch-xuci-pronoun].wordIds[4] → 悬空引用词条 id「__ghost_word__」
    8. [C08] syntaxPatterns[judgment].examples → 例句数 1 < 2
    9. [C09] sense/pattern[yu-s1] → 同一义项/句式类别内重复原句 2 次
   10. [C11] chapters[1].id → 重复 id「ch-xuci-pronoun」
DATA_PASS: NO
------------------------------------------------------------------------
自证伪核对：每条注入的坏数据是否都被脚本捕获
   1..10. [C02..C11] 已捕获 × 10
注入后整体结论应为 DATA_PASS: NO → 符合预期
SELFTEST_PASS: YES
```

**结论**：脚本不是「恒真」的空壳，10 类断言全部能报 NO。完整输出：`tests/logs/selftest.log`。

### 3.2 正式数据全量结果

```
$ node tests/validate-data.mjs
[C01] 规模与分布（全量计数，非抽样）
  words                = 16 词（虚词 10 / 实词 6 / 其他 0）
  senses               = 40 义项
  examples（词库例句） = 124 条
  syntaxPatterns       = 8 类，类别分布 = {"判断类":1,"被动类":1,"省略类":1,"倒装类":4,"固定结构类":1}
  patterns.examples    = 25 条
  合计带出处例句       = 149 条
  chapters             = 5 章
  sources              = 37 条
  PRD §0 基线对照 → 与基线一致
[C02] 每义项 >= 3 条例句：检查 40 个义项
[C03] 例句 7 字段非空：124 条例句 × 7 字段 = 868 个字段
[C04] 原句含目标字：124 条例句
[C05] flexUsage / ancientModern：16 个词条 × 2 类字段
[C06] relatedPatterns 悬空引用：句式 id 池 8 个
[C07] chapters[].wordIds 悬空引用：词条 id 池 16 个
[C08] 句式例句 >= 2 条且 4 字段：8 类 / 25 条例句 × 4 字段 = 100 个字段
[C09] 重复例句：149 条 → 去重后 125 条；重复组 22 组，多余 24 条（同一义项内重复才判失败）
[C10] 占位文本：扫描例句 7 字段 / 活用与古今条目 / 句式字段
[C11] id 唯一性：words / senses / syntaxPatterns / chapters 四组
[C12] chapters / sources 基础字段：5 章 + 37 条
[C13] 出处篇名交叉覆盖：不同出处 30 个，未见于 sources 文本 5 处（提示项）
失败明细（0 条）→ （无）
DATA_PASS: YES
```

### 3.3 逐项判定表

| 用户要求 | 实际覆盖 | 失败数 | 判定 |
|---|---|---|---|
| ① 数量/分布/总数 | 16 词（虚 10/实 6）、40 义项、124 词库例句、8 类句式（5 个 category）/25 例句、5 章、37 来源、149 合计；与 PRD §0 基线一致 | 0 | PASS |
| ② 每义项 ≥3 例 + 7 字段非空 | 全量 40 义项、124 例句、868 字段；`text/source/author/era/context/translation/wordTranslation` 逐字段断言 | 0 | PASS |
| ③ `text` 含所属 `char` | 全量 124 条 `includes()` 检查 | 0 | PASS |
| ④ `flexUsage`/`ancientModern`、无悬空引用 | 16×2 类字段；`has=true` 时 items 非空且每个 item 有 `source`；`relatedPatterns` → 8 个句式 id；`chapters[].wordIds` → 16 个词 id | 0 | PASS |
| ⑤ 句式例句 ≥2 且 4 字段 | 8 类 × 25 条 × `source/text/translation/analysis` = 100 字段 | 0 | PASS |
| ⑥ 重复 / 占位 | 重复 22 组（**同一义项内 0 组**）；占位正则命中 0 | 0 | PASS（重复明细见 §7-3） |

补充：脚本另做了 `C11` id 唯一性、`C12` chapters/sources 基础字段、`C13` 出处篇名与 `sources` 交叉覆盖。`C13` 的 5 处提示为**可追溯性线索**，见 §7-1/§7-2。

`wordBank.js` 第 4 行注释与第 682 行 `explanation` 中的「待核」属 PRD §8.3 明确允许的「释义存疑标待核」用语，故未列入占位正则，避免误报；「示例 / TODO / 待补充 / 占位文本 / placeholder / 待填写」全部 0 命中。

---

## 4. B. 例句出处真实性抽查（用户核心要求「有依据」）

### 4.1 抽查设计与汇总

- **抽查总数 25 条**（超出要求的 ≥12 条）
- **覆盖 12 个不同词条 + 1 个句式类别**：虚词 `zhi / zhe / yu / qi / ze / yi / wei`（7），实词 `bing / qu / zuo / zou / jue`（5）—— 兼顾实词与虚词
- **覆盖 11 个不同出处篇目**：《师说》《鸿门宴》《烛之武退秦师》《口技》《扬州慢》《归去来兮辞·序》《得道多助，失道寡助》《南阳县君谢氏墓志铭》《石壕吏》《劝学》《逍遥游》
- **核对三要素**：原句是否逐字存在、`source` 篇名与 `author`/`era` 是否匹配、该字释义是否讲得通
- **独立性**：依据链接由本次 `WebSearch`/`WebFetch` 独立检索获得（部分与 PRD §8 重合，另有多条为 PRD 未列的新链接，如古诗文网《石壕吏》、央视网《劝学》、新华网《扬州慢》、维基文库《归去来兮辞并序》），**未复用 PRD §8「已访问过」的自述**。

| 抽查总数 | 确认一致 | 有异文但可接受 | 不符或疑似编造 | 无法核实 |
|---|---|---|---|---|
| **25** | **18** | **7** | **0** | **0** |

**疑似编造：0 条**。若发现，本应明确指出词条 id / 义项 id / 原句；本次无此类情况。

### 4.2 逐条明细表

> 表中「确认一致」= 原句逐字存在且出处/作者/朝代与释义均能对上；「有异文但可接受」= 汉字一致但标点、断句、截句或作者题法存在版本差异，不改变释义。

| # | 词条 id / 义项 id | 例句原句（取自 `wordBank.js`） | 数据 `source` / `author` / `era` | 核对结论 | 依据链接 |
|---|---|---|---|---|---|
| 1 | `zhi`/`zhi-s1` | 古之学者必有师。 | 《师说》/ 韩愈 / 唐 | 确认一致；「之」= 的，讲得通 | [古诗文网·师说](https://m.gushiwen.cn/shiwenv_178197fd7202.aspx) |
| 2 | `zhe`/`zhe-s2` | 师者，所以传道受业解惑也。 | 《师说》/ 韩愈 / 唐 | 确认一致；「……者……也」判断句 | 同上 |
| 3 | `yu`/`yu-s3` | 不拘于时，学于余。 | 《师说》/ 韩愈 / 唐 | 确认一致；前「于」被动、后「于」向 | 同上 |
| 4 | `qi`/`qi-s2` | 圣人之所以为圣，愚人之所以为愚，其皆出于此乎？ | 《师说》/ 韩愈 / 唐 | 确认一致；「其」表推测「大概」 | 同上 |
| 5 | `ze`/`ze-s1` | 位卑则足羞，官盛则近谀。 | 《师说》/ 韩愈 / 唐 | 确认一致；「则」= 就 | 同上 |
| 6 | `yi`/`yi-s3` | 余嘉其能行古道，作《师说》以贻之。 | 《师说》/ 韩愈 / 唐 | 确认一致；「以」表目的「来」 | 同上 |
| 7 | `wei`/`wei-s3` | 不者，若属皆且为所虏！ | 《鸿门宴》/ 司马迁 / 西汉 | 有异文但可接受：原文作「……为所虏。」（句号），数据用感叹号；被动句释义正确 | [查字典·鸿门宴](https://shici.chazidian.com/wenyanwen60167/) |
| 8 | `wei`/`wei-s1` | 如今人方为刀俎，我为鱼肉。 | 《鸿门宴》/ 司马迁 / 西汉 | 有异文但可接受：原文下接「，何辞为？」，数据取前分句补句号；「为」判断动词 | 同上 |
| 9 | `zhi`/`zhi-s2` | 项王则受璧，置之坐上。 | 《鸿门宴》/ 司马迁 / 西汉 | 确认一致；「之」代白璧 | 同上 |
| 10 | `qi`/`qi-s1` | 吾令人望其气，皆为龙虎，成五采，此天子气也。 | 《鸿门宴》/ 司马迁 / 西汉 | 确认一致；「其」领属「他的」 | 同上 |
| 11 | `yi`/`yi-s1` | 九月甲午，晋侯、秦伯围郑，以其无礼于晋，且贰于楚也。 | 《烛之武退秦师》/ 左丘明 / 先秦 | 有异文但可接受：原句逐字一致；该页标「未知作者」、概述标《左传》，数据用教材通行题法「左丘明·先秦」（PRD §7.3 已声明口径） | [古文岛·烛之武退秦师](https://www.gushiwen.org/GuShiWen_8baff2504c.aspx) |
| 12 | `zhi`/`zhi-s3` | 行李之往来，共其乏困，君亦无所害。 | 《烛之武退秦师》/ 左丘明 / 先秦 | 确认一致；「之」取消句子独立性 | 同上 |
| 13 | `qi`/`qi-s2` | 吾其还也。 | 《烛之武退秦师》/ 左丘明 / 先秦 | 确认一致；页面注释「其，表商量或希望语气，还是」，与 `wordTranslation` 一致 | 同上 |
| 14 | `zhi`/`zhi-s3` | 邻之厚，君之薄也。 | 《烛之武退秦师》/ 左丘明 / 先秦 | 确认一致；判断句 + 两处取消独立性 | 同上 |
| 15 | `zhi`/`zhi-s3` | 臣之壮也，犹不如人；今老矣，无能为也已。 | 《烛之武退秦师》/ 左丘明 / 先秦 | 确认一致 | 同上 |
| 16 | `zuo`/`zuo-s2` | 少顷，但闻屏障中抚尺一下，满坐寂然，无敢哗者。 | 《口技》/ 林嗣环 / 清 | 确认一致；页面「通假字」明确注「满坐寂然（坐通座，座位）」，与「坐=座位」义项吻合 | [古诗文网·口技](https://m.gushiwen.org/shiwenv_e84c11f8a5c8.aspx) |
| 17 | `bing`/`bing-s3` | 自胡马窥江去后，废池乔木，犹厌言兵。 | 《扬州慢》/ 姜夔 / 南宋 | **确认一致**：古诗文网全文、新华网、中国经济网三处逐字相同；「兵」= 战争/战事讲得通；作者姜夔·南宋正确。**但 `sources` 表未收录该篇目，见 §7-1** | [古诗文网·扬州慢](https://m.gushiwen.org/gushiwen_2e80cff8d5.aspx)、[新华网](https://app.xinhuanet.com/news/article.html?articleId=2f1f05d5-4649-44fc-b911-066ffe2c147e) |
| 18 | `qu`/`qu-s2` | 于时风波未静，心惮远役，彭泽去家百里，公田之利，足以为酒。 | 《归去来兮辞·序》/ 陶渊明 / 东晋 | 有异文但可接受：原文作「足以为酒，故便求之」，数据截取分句并补句号；「去」= 距离讲得通 | [维基文库·归去来辞并序](https://zh.wikisource.org/w/index.php?title=%E6%AD%B8%E5%8E%BB%E4%BE%86%E8%BE%AD%E4%B8%A6%E5%BA%8F&variant=zh)、[九江市文旅局](https://wgxl.jiujiang.gov.cn/zwzx_216/gzdt/xyzx/202408/t20240804_6637932.html) |
| 19 | `bing`/`bing-s1` | 城非不高也，池非不深也，兵革非不坚利也，米粟非不多也，委而去之，是地利不如人和也。 | 《得道多助，失道寡助》/ 孟子及其弟子 / 先秦 | 有异文但可接受：央视网作「米粟非不多也**；**委而去之」（分号），教材通行本与数据用逗号；「兵革」= 兵器装备讲得通 | [央视网·天时不如地利](https://www.cntv.cn/program/dssgsw/20031014/100576.shtml)、[四平市生态环境局](http://hbj.siping.gov.cn/zwgk/gdzt/mlsp/201803/t20180309_203866.html) |
| 20 | `bing`/`bing-s3` | 故曰：域民不以封疆之界，固国不以山溪之险，威天下不以兵革之利。 | 《得道多助，失道寡助》/ 孟子及其弟子 / 先秦 | 有异文但可接受：「山溪 / 山谿」版本异文，教材通行本作「山溪」；「兵革之利」= 武力/军备 | 同上（另见 [营口中院·孟子公孙丑下](https://yk.lncourt.gov.cn/article/detail/2026/02/id/9198631.shtml)） |
| 21 | `syntaxPatterns`/`pred-front` | 敛以嫁时之衣，甚矣吾贫可知也。 | 《南阳县君谢氏墓志铭》（2010 年高考语文江苏卷）/ 欧阳修 / 北宋 | 有异文但可接受：2010 江苏卷真题原文与数据逐字一致；百度百科作「甚矣**，**吾贫可知也！」（多一逗号）；「甚矣吾贫」谓语前置的 analysis 讲得通；欧阳修·北宋经百度百科「北宋庆历四年」确认 | [二一教育·2010 江苏卷](https://zy.21cnjy.com/96545)、[百度百科](https://baike.baidu.com/view/3733134.htm) |
| 22 | `zou`/`zou-s1` | 暮投石壕村，有吏夜捉人。老翁逾墙走，老妇出门看。 | 《石壕吏》/ 杜甫 / 唐 | 确认一致；页面注明「出门看 一作：出看门」，数据用通行本；「走」= 逃跑讲得通 | [古诗文网·石壕吏](https://www.gushiwen.cn/shiwenv_93ac46de573f.aspx)、[维基文库](https://zh.wikisource.org/zh-hans/%E7%9F%B3%E5%A3%95%E5%90%8F) |
| 23 | `er`/`er-s1` | 青，取之于蓝，而青于蓝；冰，水为之，而寒于水。 | 《劝学》/ 荀子 / 先秦 | 确认一致；「而」表转折讲得通 | [央视网·劝学](https://www.cntv.cn/program/dssgsw/20030617/101085.shtml)、[新华网](https://www.news.cn/book/20230707/f2e2e596862b4049b32a70e6a28b9496/c.html) |
| 24 | `jue`/`jue-s1` | 假舆马者，非利足也，而致千里；假舟楫者，非能水也，而绝江河。 | 《劝学》/ 荀子 / 先秦 | 确认一致；「绝」= 横渡，与义项吻合 | 同上（央视网全文含此句） |
| 25 | `jue`/`jue-s1` | 抟扶摇羊角而上者九万里，绝云气，负青天，然后图南，且适南冥也。 | 《逍遥游》/ 庄周 / 先秦 | 确认一致；央视网/乌海检察院/中央纪委网站三处逐字相同；「绝」= 穿越 | [央视网·逍遥游](https://www.cntv.cn/program/dssgsw/20030617/101095.shtml)、[乌海检察院](https://www.wuhaihbw.jcy.gov.cn/jcwh/201812/t20181225_2449492.shtml) |

### 4.3 交叉一致性替代核验（脚本 `C13`）

`validate-data.mjs` 把全部 149 条例句的 `source` 篇名与 `sources[].title/note` 做全文交叉检查：**30 个不同出处，5 处未命中**。逐条复核：

| 出处 | 条数 | 判定 |
|---|---|---|
| 《得道多助，失道寡助》 | 2 | **假阳性**：`sources` note 写作「得道多助失道寡助」（无逗号），数据篇名带逗号，字符串不匹配；该篇实已由古诗文网「道德诗文」条目覆盖 |
| 《归去来兮辞·序》 | 1 | **假阳性**：`sources` 列「归去来兮辞」，数据细化到「序」 |
| 《南阳县君谢氏墓志铭》（2010 江苏卷） | 1 | **假阳性**：`sources` 第 3 条 note 写「2010 江苏高考真题例句」但未写篇名 |
| 《扬州慢》 | 1 | **真实缺口**：`sources` 37 条中确无《扬州慢》及姜夔相关链接（详见 §7-1） |

---

## 5. C1–C2. 构建与静态扫描

### 5.1 构建（`npm run build`）

```
$ cd /workspace/wenyan-recite && npm run build
> vite build
vite v6.4.5 building for production...
✓ 35 modules transformed.
[plugin vite:singlefile] Inlining: assets/app.js
[plugin vite:singlefile] Inlining: assets/style.css
dist/index.html  432.41 kB │ gzip: 136.26 kB
✓ built in 888ms
[wenyan] 成品已生成: /workspace/背群英文言版.html (432386 bytes)

$ md5sum /workspace/背群英文言版.html dist/index.html
b45e600ca7071ee4ab4a2c036158cb04  /workspace/背群英文言版.html
b45e600ca7071ee4ab4a2c036158cb04  dist/index.html
$ cmp -s ... && echo "成品与 dist/index.html 完全一致" → 完全一致
```

构建前后 md5 相同（`b45e600c…`），说明构建是确定性的；字节数 432,386 > 0。

### 5.2 听读「只有一套定义」（Grep 工具原始输出）

```
$ Grep "class SpeakEngine|new SpeakEngine\(|export const speakEngine|export function ListenProvider|export function ListenPlayer|export function useListen|createContext\(null\)|export const TABS" src/
src/ui.jsx:75:export const TABS = [
src/ui.jsx:218:export function ListenPlayer(props) {
src/listen.jsx:22:class SpeakEngine {
src/listen.jsx:139:export const speakEngine = new SpeakEngine();
src/listen.jsx:264:const ListenContext = createContext(null);
src/listen.jsx:266:export function useListen() {
src/listen.jsx:272:export function ListenProvider(props) {
src/core.js:65:export const AppContext = createContext(null);
```

```
$ Grep "speechSynthesis|SpeechSynthesisUtterance" src/
src/ui.jsx:216: * 全部状态来自 ListenProvider，组件内没有任何 speechSynthesis 调用。（注释）
src/listen.jsx:4,8: 注释
src/listen.jsx:28,29,33,43,64,112,120: 全部实际调用 —— 唯一文件 listen.jsx
```

**判定**：`window.speechSynthesis` 的 6 处调用与唯一的 `new SpeechSynthesisUtterance` 全部集中在 `src/listen.jsx`；`SpeakEngine` 只有 1 个 class 定义 + 1 个 `new` + 1 个导出单例；`ListenProvider`/`ListenPlayer`/`useListen` 各 1 个定义。三处朗读入口（背诵页 `ExampleCard`、听读页、词条详情）均经 `useListen()` → `loadQueue/playUnits` 进入同一实例，符合 PRD §6.1「一个引擎」。

### 5.3 静态扫描计数表（`node tests/static-scan.mjs`）

| [1] 唯一定义 | 计数 | 位置 | | [2] TABS | 值 |
|---|---|---|---|---|---|
| `class SpeakEngine` | **1** | listen.jsx | | 元素个数 | **7** |
| `new SpeakEngine()` | **1** | listen.jsx | | 明细 | learn→背诵 / listen→听读 / library→词库 / wrong→错词本 / pattern→句式 / source→出处 / me→我的 |
| `export const speakEngine` | **1** | listen.jsx | | 与 PRD §3.1 映射一致 | **YES** |
| `new window.SpeechSynthesisUtterance` | **1** | listen.jsx | | main.jsx `case` 分支数 | **7** |
| `window.speechSynthesis` 调用/判定 | 6 | listen.jsx（唯一文件） | | | |
| `ListenProvider` / `ListenPlayer` / `useListen` / `ListenContext` | 各 **1** | listen.jsx / ui.jsx | | | |
| `AnswerBox`/`ExampleCard`/`WordCard`/`ProgressBar`/`TabBar` | 各 **1** | ui.jsx | | | |
| `appTip` | **1** | core.js | | | |

| [3] 禁用项 | 源码 | 成品 | 结论 |
|---|---|---|---|
| `alert(` | 0 | 0 | PASS |
| `fetch(` | 0 | 0 | PASS |
| `XMLHttpRequest` | 0 | 0 | PASS |
| `ghp_` token | 0 | 0 | PASS（未写入任何令牌/密钥） |
| `src="http…"` / `href="http…"` | 0 | 0 | PASS |
| `<script type="module"` | 3 | **0** | PASS（源码 3 = `index.html` 1 + `vite.config.js` 中 2 条替换规则；构建后已全部替换成普通 `<script>`，保证 `file://` 可开） |
| `<link rel="stylesheet"` | 0 | 0 | PASS |
| `<script … src=` / `<link … href=` / `<img … src=` / `<iframe` / `@import` / `url(http` / `import(` | — | 全 **0** | PASS，全内联 |
| 成品 `<script>` / `<style>` / `id="root"` | — | 2 / 1 / 1 | PASS |

成品中 `https?://` 字符串共 **57** 个，逐一按域名归类后确认**无一是资源请求**：

- `www.w3.org` ×18 —— React/SVG 的 `xmlns` 常量字符串
- `react.dev` ×2 —— React 内部错误提示链接文本
- 其余 37 个 —— `sources` 的参考链接**纯数据**（与 `wordBank.js` 37 条一一对应）

| [4] 英语专属残留 | 源码代码行 | 源码注释行 | 成品 | 判定 |
|---|---|---|---|---|
| `WHEEL_EN_REPEAT` / `OCR` / `音标` / `词形变化` / `词根词缀` / `热更新` / `离线英文语音包` | **全 0** | 有（均为「已删除 X」的说明性注释） | **全 0** | 无功能残留 |
| `IPA`/`phonetic`/`wordTransformations`/`stripPosPrefix`/`POS_TAG_RE`/`cleanMeaning`/`playAlbumEn`/`zhvoice`/`trimAlbumCacheIfNeeded`/`app-update`/`APP_VERSION`/`webHtmlUrl`/`isNativeApp`/`capacitor` | 0 | 0 | 0 | 无残留 |

大小写不敏感复查（`Grep -i`）另有 2 处**命名残留**：`styles.css:370 .listenPhonetic` 与 `ui.jsx:259 className="listenPhonetic"`，其渲染内容是 `word.pinyin + ' · ' + word.category`（汉语拼音 + 词类），**不是英语音标**，不构成英语功能残留，见 §7-4。

---

## 6. C3–C5. 背词状态机、浏览器实测、TTS 降级

### 6.1 C3 背词逻辑（PRD §5）逐条核对

源码依据：`src/pagesLearn.jsx`（UI 状态机）+ `src/core.js`（算法）+ `src/ui.jsx:411 AnswerBox`。

| PRD §5 步骤 | 源码实现 | 证据 |
|---|---|---|
| S0 取题 `(wordId, senseId, exampleId)` | `core.js:303-314` 生成 `unitId = wordId\|senseId\|exampleId`；`pagesLearn.jsx:46-82 buildRound()` 优先到期复习项，再按章节随机抽 | `LOGIC_CHECK [2]`：124 单元三元组格式 0 错、0 重复 |
| S1 例句题干、释义隐藏 | `pagesLearn.jsx:438-444` `<ExampleCard reveal={false}>`；`cardMeta` 明示「释义与义项已隐藏」 | 浏览器实测题干首行输出 `《烛之武退秦师》 · 左丘明 · 先秦 / 例句 #2` |
| S2 Q1 四选一判义项 + `glossesTooClose` 去重 | `core.js:196-210 glossesTooClose`（包含关系 / 汉字 Jaccard≥0.6 / 短词编辑距离≤1）；`366-402 makeOptions` 8 次重抽、冲突降级 3 选项；`410-427 buildQuestion` 困难档优先「同字他义」 | `LOGIC_CHECK [3][4]`：4 条判重规则全部符合预期；496 组出题 `answerIndex` 0 错、未降级却过近的选项对 **0** |
| S3 Q2 现代意思 | `core.js:425` 正确项 = `sense.modern`；`pagesLearn.jsx:316-354` 四选一 / P2 填空 | 浏览器实测 Q2 选项数 = 4 |
| S4 计分（各 1 分） | `pagesLearn.jsx:206-207` `score = (q1Ok?1:0)+(q2Ok?1:0)` | 浏览器实测 `本题得分 1/2 · Q1 错 · Q2 对` |
| S5 `AnswerBox` 展开 5 类信息 | `ui.jsx:411-503`：①同义项全部例句 ②运用场景 ③词类活用 ④古今异义 ⑤关联句式 | 浏览器实测 `sections` 恰好 5 个、`exampleCards=3`、`hasActions=true` |
| S6 错词本 / 进度 / 复习档 / 自动下一题 | `pagesLearn.jsx:126-194 commit()` 写 `wenyan_wrong_items`（三元组 + `wrongStep`）、进度、Leitner 三档；`240-253` 自动下一题倒计时；`106-122 goNext` | 浏览器实测结果条 `已收录错词本并回到第一复习档`；`LOGIC_CHECK [7]` `nextDue(1/2/3)=0/2/5 天` |
| **答案绑定「例句+义项」而非「词」** | `core.js:303-314` 正确答案取 `unit.sense.gloss/modern`；`pagesLearn.jsx:447` 明示「本题答案由这句原文 + 它所属的义项唯一确定，不绑定单字」 | `LOGIC_CHECK [2]`：16/16 词为多义项词，且每词各义项 `gloss` 与 `modern` 均互异；同一字换句答案即不同 |

`node tests/core-logic-check.mjs` 关键输出：

```
[1] wordById=16  senseById=40  exampleById=124  allUnits=124  sourceExamples=149
[2] 多义项词条数 = 16/16，其中义项释义与现代义均互异 = 16
    单元示例: zhi|zhi-s1|zhi-s1#e1（目标字 之）；unitId 重复数 = 0，格式错误数 = 0
[3] glossesTooClose 四例 → true/true/true/false（全部符合预期）
[4] 全量出题：124 单元 × 简单/困难 = 496 组 Q1/Q2
    选项数分布 = {"4":496}；降级问数 = 0，answerIndex 错误 = 0，选项数异常 = 0，未降级却过近的选项对 = 0
[5] 四段序列 → 原句 → 原句 → 语境 → 义项释义 → 现代意思；124 单元空段数 = 0
[6] 5 章节筛出 33/49/23/19/49 单元；听读队列 124；出处聚合 30 组 / 149 例句
[7] 填空等价判定 5/5 正确；nextDue(1/2/3) = 0 / 2 / 5 天
LOGIC_PASS: YES
```

### 6.2 C4 浏览器实测

启动命令：

```bash
chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --remote-debugging-port=9222 --remote-allow-origins='*' \
  --user-data-dir=/tmp/qa-chrome-p2 --no-first-run --no-default-browser-check about:blank
cd /workspace/wenyan-recite && node tests/browser-check.mjs
```

用 Node 22 原生 `WebSocket` 直连 CDP（未安装 puppeteer/playwright），打开 `file:///workspace/背群英文言版.html`。**Round 2 回归输出**：

```
[1] {"url":"file:///workspace/%E8%83%8C%E7%BE%A4%E8%8B%B1%E6%96%87%E8%A8%80%E7%89%88.html",
     "rootChildren":1,"rootHtmlLen":6760,"title":"背群英·文言版",
     "hasSpeechSynthesis":"object","hasUtterance":"function","theme":"light",
     "tabCount":7,"tabLabels":["背诵","听读","词库","错词本","句式","出处","我的"]}
    [PASS] #root 挂载成功 / file:// 直接打开 / 标题 / TabBar=7 / 7 Tab 文案与 PRD 一致
[2] 题干例句卡首行: 《烛之武退秦师》 · 左丘明 · 先秦 / 例句 #2
    Q1 选项数 = 4 → [PASS]；Q1 作答后 Q2 出现 = true → [PASS]
    Q2 选项数 = 4 → [PASS]；Q2 作答后 AnswerBox 出现 = true → [PASS]
    解析区: sections=["一、同义项例句（3 条…）","二、运用场景 / 判别提示","三、词类活用（flexUsage）",
                    "四、古今异义（ancientModern）","五、关联特殊句式（点击跳句式页）"]
            exampleCards=3, hasActions=true,
            resultStrip="本题得分 1/2 · Q1 错 · Q2 对 · 已收录错词本并回到第一复习档"
    [PASS] 五区块 / ≥3 条例句 / answerActions / 两问计分
[3] 深浅色切换：data-theme: light → dark → [PASS]；已切回 light
[4] 7 个 Tab 逐页渲染（点击 → 根容器 → 文本长度）
    背诵 .learnPage 1218 | 听读 .listenPage 4653 | 词库 .libraryPage 1525 | 错词本 .wrongPage 332
    句式 .patternPage 6795 | 出处 .sourcePage 4774 | 我的 .mePage 1065  → 全部 [PASS]
    词库 .wordCardItem=16 | 句式 .patternSection=47 | 出处 .sourceGroup=30 | 我的 .meStatGrid=4
    [PASS] 词库/句式/出处/我的页均有实际内容 通过 4/4 页
[5] JS 运行时错误条数 = 0 → [PASS]（收集 Runtime.exceptionThrown / console.error / Log.error）
[6] TTS 降级：{"speechSynthesis":"undefined","SpeechSynthesisUtterance":"undefined",
             "rootChildren":1,"rootHtmlLen":6772,"tabCount":7}
    听读页播放按钮触发 = clicked: 播放 disabled=false
    降级提示文本命中 = 不支持语音合成|可视文本|朗读提示
    TTS 屏蔽阶段错误条数 = 0 → [PASS]
BROWSER_PASS: YES   失败项（0）
```

**结论**：React 挂载成功、`#root` 非空、**0 个 JS 运行时错误**、7 个 Tab 全部渲染、完整答题流程走通、深浅色切换生效、词库/句式/出处/我的页均无报错。

### 6.3 深浅色目视核对（PRD §7.1 / AGENTS.md §4）

`node tests/screenshot.mjs`（`Emulation.setDeviceMetricsOverride` 390×844）产出 `tests/shot-light.png` / `tests/shot-dark.png`，已用 ViewImage 目视：

- 浅色：目标字「以」为蓝色主题高亮（下划线/底色），清晰；顶栏「全部章节 · 16 词 / 40 义项 / 124 例句」；底部 7 Tab 齐全；无错位/重叠/裁切。
- 深色：关闭 `appTip` 遮罩后复截，目标字高亮在深色底上仍清晰可辨，正文对比度足够，7 Tab 齐全，无颜色对比不足。
- 轻微观察：固定底栏会盖住当前滚动位置最底部一行（Q1 选项 B 下缘），属移动端可滚动布局的常规表现，非渲染错误；建议后续给内容区补 `padding-bottom`（见 §7-5）。

### 6.4 C5 TTS 降级（静态 + 实测双证）

静态（`node tests/static-scan.mjs [5]`）：

| 保护分支 | 命中 |
|---|---|
| `supported` 能力探测（`!!window.speechSynthesis && typeof SpeechSynthesisUtterance === 'function'`） | 1 |
| `if (!this.supported)` 可视文本逐段降级（`listen.jsx:87-98`） | 1 |
| 不支持时 `appTip('当前浏览器不支持语音合成…')` | 1 |
| `cancel()` 的 `try/catch` | 1 |
| 播放单段 `try/catch`（异常时剩余段降级可视文本） | 1 |
| `utterance.lang = 'zh-CN'` | 1 |

降级分支原文（`src/listen.jsx:86-98`）：

```js
// 浏览器不支持 TTS：优雅降级为可视文本逐段推进，不报错、不发起网络请求。
if (!this.supported) {
  let vi = 0;
  const step = () => {
    if (myGeneration !== this.generation) return;
    if (vi >= list.length) { onFinish(); return; }
    onSegment(list[vi], vi, list.length);
    vi += 1;
    this.later(step, Math.max(800, gapMs + 1200));
  };
  step();
  return;
}
```

实测：用 CDP `Page.addScriptToEvaluateOnNewDocument` 在**文档创建前**把 `window.speechSynthesis` 与 `SpeechSynthesisUtterance` 覆盖为 `undefined`，`Page.reload` 后确认二者均为 `undefined`，React 仍挂载（`#root` htmlLen 6772、7 Tab），点击听读页「播放」按钮触发降级提示「不支持语音合成/可视文本」，**该阶段 0 个 JS 错误**。结论：`speechSynthesis` 不存在时代码不抛错。

---

## 7. D. 智能路由判定（最多 2 轮）

### 第 1 轮：编写脚本 → 执行 → 分析 → 路由

| 发现 | 定位 | 判定 |
|---|---|---|
| `static-scan.mjs` 中 `cancel() 中的 try/catch` 计数为 0 | 我写的正则写成 `cancel\(\)\s*\}\s*catch`，漏掉了源码里的 `;` 与 `try {` | **测试脚本 Bug → `ROUTE: QA`**，自行修为 `try\s*\{\s*window\.speechSynthesis\.cancel\(\);\s*\}\s*catch`，重跑得 1 |
| `browser-check.mjs` 报 `[FAIL] 词库/出处页有内容`（4 页元素数全 0） | 我在**同一条 `Runtime.evaluate` 里连续 click 4 次后立刻查 DOM**，React 状态更新是异步的，查到的是切换前的 DOM；且选择器 `.wordCard` 写错（真实为 `.wordCardItem`） | **测试脚本 Bug → `ROUTE: QA`**，改为逐页 `click → waitFor(根容器) → 查询`，并修正选择器 |
| `screenshot.mjs` 首次深色截图被 `appTip` 遮罩挡住；第二次文件名与主题对调 | 提示卡未关闭；跨运行 `localStorage.wenyan_settings` 残留 theme 造成状态污染 | **取证工具 Bug → `ROUTE: QA`**，加「点知道了」关提示 + `localStorage.removeItem('wenyan_settings')` + reload |

**第 1 轮未发现任何应用源码 Bug → 无需 `ROUTE: Engineer`。** 按规范，上述 3 处均由 QA 自行修复，应用源码、`wordBank.js`、`PRD.md` 全程零改动。

### 第 2 轮：回归验证

- 重跑 `static-scan.mjs`：6/6 保护分支命中，禁用项全 0 → PASS
- 重启干净 Chromium（新 profile），重跑 `browser-check.mjs`：`BROWSER_PASS: YES`，失败项 0，常规流程与 TTS 屏蔽阶段均 0 个 JS 错误 → PASS
- 重跑 `screenshot.mjs`：light→`theme:"light"`、dark→`theme:"dark"`，目视通过 → PASS
- 离线四脚本一键复跑：`selftest exit=0 / data exit=0 / static exit=0 / logic exit=0`
- `npm run build` 重跑后 md5 不变，成品字节级一致

### 最终判定

> **`ROUTE: NoOne`** —— 两轮内全部通过，未向工程师（寇豆码）回退任何缺陷。

---

## 8. 遗留问题清单（均为非 Bug 事项，不触发 Engineer 路由，供主理人决定是否回退给 PM/工程师）

| # | 事项 | 证据 | 影响 | 建议 |
|---|---|---|---|---|
| 1 | **`sources` 37 条未收录《扬州慢》/姜夔**，但 `bing-s3#2`「自胡马窥江去后，废池乔木，犹厌言兵」原句经 3 处独立来源核实为真 | `C13` 提示 + WebSearch 结果；PRD §8 与 `sources` 均无该篇 | 用户要求「每条例句可追溯到真实篇目/出处」的**出处页**上，该篇目点进去看不到参考链接；属可追溯性瑕疵，**不是编造** | 建议在 `sources` 补 1 条《扬州慢》权威链接（如古诗文网 `gushiwen_2e80cff8d5.aspx`），由主理人决定交 PM 还是工程师 |
| 2 | 4 处出处篇名与 `sources` 文本字面不一致 | `C13` 5 处提示：`《得道多助，失道寡助》`×2（逗号差异）、`《归去来兮辞·序》`×1（细化到序）、`《南阳县君谢氏墓志铭》`×1（note 未写篇名） | 前 3 类经人工复核为**字符串匹配假阳性**，不影响真实性；最后一类真题页已在 `sources` 第 3 条覆盖 | 建议 `sources.note` 补写篇名，或放宽出处页匹配（去标点/去「·序」后缀） |
| 3 | 全库 **22 组重复原句**、多余 24 条（149 条去重后 125 条） | `C09` 提示明细，如「师者，所以传道受业解惑也」同时出现在 `suo-s2#0`/`zhe-s2#0`/`judgment#0` | **同一义项/句式类别内 0 组重复**（脚本唯一会判失败的情形）；跨词复用是「同一句含多个虚词」或「句式例句复用」的合理设计 | 仅告知；若产品希望"每条例句唯一"，需产品侧重新定义口径 |
| 4 | CSS 类名 `listenPhonetic` 命名残留（`styles.css:370`、`ui.jsx:259`） | `Grep -i` 命中 2 处 | 渲染内容是 `pinyin · category`（汉语拼音 + 词类），**无英语音标功能**；仅命名沿用参考项目模板，属 PRD §4「复用同一套视觉模板」的合理结果 | 低优先级，可不改；若要彻底清爽可重命名为 `listenSubtitle` |
| 5 | 部分例句为「截取分句 + 补句号 / 改标点」，以及固定底栏遮挡滚动区最后一行 | 抽查 #8/#18/#19/#21；深色截图目视 | 汉字逐字一致、释义不受影响，判定为「有异文但可接受」；底栏遮挡为移动端常规滚动布局 | 若要求「原句 100% 逐字含标点一致」，可统一改为原文完整分句并保留原标点；内容区补 `padding-bottom` |

---

## 9. 未验证项（如实说明，不伪装通过）

| 项 | 原因 |
|---|---|
| PRD §8 列出的 39 个来源 URL **逐一可访问性** | 不属本次验证范围；本次抽查通过独立检索取得依据链接，未逐个复现 PM 的访问记录 |
| 真机 Android/iOS WebView、真实系统中文 TTS 音色与听感 | 沙箱仅提供 headless Chromium 144，无真机与音频输出；已用「加载前屏蔽 `speechSynthesis`」实测**降级路径**不抛错，并用静态检查确认 `lang='zh-CN'` |
| 1/2/5 天间隔复习的**真实时间流逝**与跨天连续天数 | 需真实等待数日；已在 `core-logic-check.mjs` 对 `BOX_DAYS` / `nextDue` / `computeStreak` 做确定性单测（0/2/5 天），并在浏览器走通一次答题写入错词本，未做时间旅行 |
| 长时间多轮（>10 题）压力与 localStorage 容量上限 | 非本次验收项；`ROUND_SIZE=10` 与 `loadJSON/saveJSON` 的 try/catch 已静态确认 |

---

## 10. 附：完整输出归档

| 日志 | 内容 |
|---|---|
| `tests/logs/selftest.log` | 自证伪（10 条坏数据 → `DATA_PASS: NO` / `SELFTEST_PASS: YES`） |
| `tests/logs/validate-data.log` | 正式数据全量（`DATA_PASS: YES`，含 27 条提示明细） |
| `tests/logs/static-scan.log` | 静态扫描计数表 |
| `tests/logs/core-logic.log` | 状态机数据层全量（`LOGIC_PASS: YES`） |
| `tests/logs/browser-check.log` | Round 2 浏览器实测（`BROWSER_PASS: YES`） |

---

**报告结论：数据、功能、工程、真实性四项独立验证全部通过；`ROUTE: NoOne`；疑似编造例句 0 条；5 项非 Bug 遗留事项已列明，交由主理人决策。**

---

## §9 增量修复回归（v2）

> **编号说明**：本节沿用主理人任务书指定的「§9」编号。首轮报告已有 §9「未验证项」与 §10「附：完整输出归档」，为遵守「不覆盖原有 §1–§8 内容」的约束，本节以「§9 增量修复回归（v2）」为标题**追加于文末**；原 §9 / §10 及上方原结尾结论均原样保留，下文以「§9（v2）」指代本节。
> 执行人：严过关（QA 工程师）　｜　日期：2026-11-06　｜　性质：**增量修复后的回归验证**，不重做首轮全部用例，只复核本轮 4 处改动及其影响面。
> 约束遵守：仅修改 `tests/validate-data.mjs`，新增 `tests/` 下 2 个复核脚本 / 1 张截图 / 6 份日志，并追加本文档；**未改应用源码、未改 `wordBank.js`、未改 `PRD.md`**；未写入任何 token / 密钥。

### 9.0 结论速览

| 项 | 结果 |
|---|---|
| `DATA_PASS` | **YES**（正式数据失败明细 0 条） |
| `SELFTEST_PASS` | **YES**（10 类坏数据全捕获，注入后 `DATA_PASS: NO`） |
| `V2_STATIC_PASS` | **YES**（失败项 0） |
| `V2_BROWSER_PASS` | **YES**（**0 个 JS 运行时错误**，失败项 0） |
| 构建 / 成品 | 通过；**433365 bytes**；双份 md5 相同；`cmp` 字节级一致 |
| `words` 段哈希 | **87337 字节 / sha256 `5fa3fe93…` 与首轮完全一致** → 例句原文零改动 |
| `ROUTE` | **NoOne**（本轮唯一缺陷为测试脚本基线过期，按 `ROUTE: QA` 自行修复并回归通过；无源码 Bug） |
| 未闭环事项 | **无**（#1 / #2 / #4 / #5 已闭环，#3 合理设计保留） |

### 9.1 A. 先自修测试脚本基线（`ROUTE: QA`）

**改动文件**：`tests/validate-data.mjs`　**改动行号：仅第 45 行**（`PRD_BASELINE.sources`）。

```diff
-  examples: 124, patterns: 8, patternExamples: 25, sources: 37
+  examples: 124, patterns: 8, patternExamples: 25, sources: 39
```

- 同步核查：用 `Grep "\b37\b" tests/validate-data.mjs` 扫描，全文件**只有第 45 行**含数字 `37`；其余命中均为变量名 `sources` 或注释文字（C01 / C12 / C13 等），无需同步。第 403 行打印、第 408 行断言均通过引用 `PRD_BASELINE.sources` 自动取到 39。
- 报告侧对 `37` 的引用：首轮 §3.2 / §3.3 / §4.3 / §8 中的 `sources = 37` 是**当时的真实输出**，属历史记录，按「不覆盖原有内容」约束**不回改**；其最终状态由本节 9.2 / 9.7 说明（现为 39）。
- 效果：正式数据打印由「与基线不一致」变为「**与基线一致**」，噪音日志消除。
- 路由判定：测试脚本自身基线过期，**`ROUTE: QA` 自行修复**，未回退工程师 / PM。

### 9.2 B. 全量数据回归 +「例句原文零改动」专门验证

命令均在 `/workspace/wenyan-recite` 下执行，完整输出见 `tests/logs/v2-validate-data.log` 与 `tests/logs/v2-selftest.log`。

```
$ node tests/validate-data.mjs
[C01] words = 16 词（虚词 10 / 实词 6 / 其他 0）
      senses = 40 义项 / examples（词库例句）= 124 条
      syntaxPatterns = 8 类 / patterns.examples = 25 条 / 合计带出处例句 = 149 条
      chapters = 5 章 / sources = 39 条
      PRD §0 基线对照 : ... / sources 39
      → 与基线一致
[C09] 重复例句：149 条 → 去重后 125 条；重复组 22 组，多余 24 条（同一义项内重复才判失败）
[C13] 出处篇名交叉覆盖：不同出处 30 个，未见于 sources 文本 0 处（提示项）
失败明细（0 条）→（无）
DATA_PASS: YES                                        exit=0
```

> 说明：`--self-test` 输出中的「与基线不一致」是**预期行为**（注入坏数据后 `patternExamples` 由 25 变 23），首轮即如此，**不是**本轮要消除的噪音。噪音特指正式数据因脚本基线 37 vs 实际 39 产生的「不一致」，本轮已消除。

```
$ node tests/validate-data.mjs --self-test
失败明细（10 条）→ C02 / C03 / C04 / C05 / C06 / C07 / C08 / C09 / C10 / C11 各 1 条
DATA_PASS: NO
自证伪核对：10/10 已捕获
SELFTEST_PASS: YES                                    exit=0
```

**七项规模计数**（直接读 `wordBank.js`，与脚本 C01 互相印证）：

```
$ node --input-type=module -e 'import * as b from "file:///workspace/wenyan-recite/src/data/wordBank.js"; ...'
sources=39 / words=16 / senses=40 / examples=124 / patterns=8 / patternExamples=25 / chapters=5
```

全部与任务书给定值一致，且 `words / senses / examples / patterns / patternExamples / chapters` 六项与首轮完全相同。

**例句原文零改动（哈希比对）** —— 分段定义与首轮 QA 记录一致，可复现：取 `wordBank.js` 文本中 `[indexOf("export const words = ["), indexOf("export const syntaxPatterns = ["))` 区间（覆盖 16 词 / 40 义项 / 124 例句的全部定义），按 UTF-8 取字节后计算 sha256。

```bash
node -e 'const fs=require("fs"),crypto=require("crypto"); const t=fs.readFileSync("/workspace/wenyan-recite/src/data/wordBank.js","utf8"); const s=t.indexOf("export const words = ["),e=t.indexOf("export const syntaxPatterns = ["); const b=Buffer.from(t.slice(s,e),"utf8"); console.log("bytes="+b.length+" sha256="+crypto.createHash("sha256").update(b).digest("hex"));'
```

| 项 | 首轮基线（QA 记录） | 本轮实测 | 结论 |
|---|---|---|---|
| 区间字节数 | 87337 | **87337** | 一致 |
| sha256 前 8 位 | `5fa3fe93…` | `5fa3fe93…` | 一致 |
| sha256 全值 | （首轮记录前缀） | `5fa3fe936f3f349a79346d2ee9ef55a90495d09856750837a804322c1af69bb9` | 逐位一致 |

**结论：完全一致**。`words` 段字节数相同且哈希逐位相同 → **例句原文零改动**；PM 本轮只改动了 `sources` 段（37→39、3 条旧 `note` 补写篇名）与 `docs/PRD.md §8`。三项旁证：① `examples=124` 不变；② `C13` 未命中由首轮 **5 处 → 0 处**（补写篇名生效）；③ 成品 `https?://` 字符串由首轮 **57 → 59**（`www.w3.org` 18 + `react.dev` 2 + `sources` 39 = 59，正好 +2 条新增链接）。

### 9.3 C. 构建与成品一致性

```
$ cd /workspace/wenyan-recite && npm run build
vite v6.4.5 building for production...
✓ 35 modules transformed.
[plugin vite:singlefile] Inlining: assets/app.js / assets/style.css
dist/index.html  433.39 kB │ gzip: 136.60 kB
[wenyan] 成品已生成: /workspace/背群英文言版.html (433365 bytes)
✓ built in 865ms                                      exit=0

$ md5sum /workspace/背群英文言版.html dist/index.html
89a4cc5ef4eb1fbddd6ffc3e8f721977  /workspace/背群英文言版.html
89a4cc5ef4eb1fbddd6ffc3e8f721977  dist/index.html
$ cmp /workspace/背群英文言版.html dist/index.html && echo "CMP: 完全一致"
CMP: 完全一致
$ wc -c /workspace/背群英文言版.html dist/index.html
433365 / 433365
```

**结论**：构建通过；最终字节数 **433365 bytes**，与任务书给出的主理人构建结果一致；双份 md5 相同、`cmp` **字节级一致**。

### 9.4 D. 浏览器回归（重点验证 #5 修复效果）

环境：`/usr/bin/chromium`（`Chrome 144.0.7559.132`，headless=new + CDP 9222），Node 22 原生 `WebSocket` 直连，打开 `file:///workspace/背群英文言版.html`。脚本：`tests/regress-v2.mjs`；输出：`tests/logs/v2-browser.log`。

**#5 底栏不遮挡 —— 可核对证据（本轮修复目标）**

视口用 `Emulation.setDeviceMetricsOverride` 设为 390×640（制造真实滚动），背诵页 Q1 未作答态，令 `scrollingElement.scrollTop = scrollHeight` 滚动到底（`maxScrollTop=492>0`，测量有效），用 `getBoundingClientRect()` 取值：

| 状态 | `.app` padding-bottom | 底栏 `top` | 最后一个 Q1 选项 `bottom` | 富余 | 末行 `navButtons.bottom` | 富余 |
|---|---|---|---|---|---|---|
| 修复态 390×640 | **122px** | 571 | **445** | **+126px** | 518 | **+53px** |
| 对照态（注入 `padding-bottom:0`） | 0px | 571 | 567 | +4px | **640** | **−69px（被遮挡）** |
| 移除对照、恢复修复态 | 122px | 571 | 445 | +126px | 518 | +53px |
| 修复态 390×844 复测 | 122px | 775 | **649** | **+126px** | 722 | **+53px** |

- 修复态两种视口下，最后一个选项与页面末行均满足 `bottom ≤ tabbar.top`，**不被底栏遮挡**。
- **对照实验**：临时注入 `.app{padding-bottom:0!important}` 后再滚到底，末行 `navButtons.bottom=640 > tabbar.top=571`，**被遮挡 69px**（问题复现）；最后选项富余由 126px 压缩到 4px。移除注入后完全恢复。修复态与对照态的富余差值**恰为 122px**，等于 `--app-padding-bottom` 的计算值（`--tabbar-h 64px + --tabbar-offset 10px + --content-safe-gap 48px + env(safe-area-inset-bottom) 0`），**定量证明遮挡正是由本轮新增留白修复**。
- `getComputedStyle(.app).paddingBottom` 实测为 `122px`，与 `styles.css:36` 的 `--app-padding-bottom` 定义、`styles.css:106 / :520` 的两处引用相符。
- **截图证据**：`tests/shot-v2-bottom.png`（390×640，**63909 bytes**，滚动到底状态；第 1 轮次为 61705 bytes，已被复跑覆盖）。已用 ViewImage 目视核对两次截图：Q1 的**最后一个选项 D**（两次运行随机出题，分别为「通「座」，座位、席位（名词）」与「语气助词，用于判断句主语后表提顿……」）均完整可见，其下「上一题 / 下一题 / 查词库」完整可见，再往下有明显留白，右侧滚动条位于底部（确已滚动到底），7 个 Tab 的固定底栏位于最底部，**无遮挡、无重叠、无裁切**。

**其余影响面复核（全部 PASS）**

| 检查 | 实际输出 | 结论 |
|---|---|---|
| React 挂载 | `rootChildren=1`；`rootHtmlLen` 6760（首轮次）/ 6772（复跑）；标题「背群英·文言版」，`file://` 直开 | PASS |
| 7 个 Tab 渲染 | 按钮 7 个；文案 背诵/听读/词库/错词本/句式/出处/我的；逐页文本长度 1304 / 4653 / 1525 / 328 / 6795 / 5120 / 1080（复跑 1150） | 7/7 PASS |
| 答题流程 | 题干《烛之武退秦师》· 例句 #2 → Q1 四选一 → Q2 四选一 → `AnswerBox` 5 区块、`exampleCards=3`（≥3）、`answerActions` 存在、计分条「本题得分 1/2」 | PASS |
| 深浅色 | `data-theme: light → dark`，切回 light | PASS |
| 句式 / 出处 / 我的页 | 三页均渲染、无报错；出处页 `sourceItems=39`、页头「39 条来源 · 30 个篇目」、含「语料来源与参考链接（39 条）」 | PASS |
| 出处页含《扬州慢》 | `hasYangzhou=true`，聚合区可见「《扬州慢》 姜夔 · 南宋 本库 1 条例句」 | PASS |
| JS 运行时错误 | 全程收集 `Runtime.exceptionThrown` / `console.error` / `Log.error` = **0 条** | PASS |

```
V2_BROWSER_PASS: YES   失败项数=0    exit=0
```

### 9.5 E. 静态扫描复核（逐项实际计数）

命令：`node tests/v2-static-scan.mjs`（成品为单行内联 HTML，一律用全局正则命中数，不用按行的 `grep -c`）；`Grep "listenPhonetic" src/`（等价 `grep -rn`，返回 **No matches found**）；并重跑首轮 `tests/static-scan.mjs` 交叉验证。输出见 `tests/logs/v2-static-scan.log` 与 `v2-static-scan-crosscheck.log`。

| 项 | 期望 | 源码实际 | 成品实际 | 结论 |
|---|---|---|---|---|
| `listenPhonetic` | 0 | **0** | **0** | PASS |
| `listenSubtitle` | ≥1 | **2**（`styles.css×1`, `ui.jsx×1`） | **2** | PASS |
| `ghp_` token | 0 | **0** | **0** | PASS |
| `fetch(` | 0 | **0** | **0** | PASS |
| `XMLHttpRequest` | 0 | **0** | **0** | PASS |
| `alert(` | 0 | **0** | **0** | PASS |
| 外部 `src` / `href` = http… | 0 | **0** | **0** | PASS |
| 成品外部引用标签 | 0 | — | `<script src>` / `<link href>` / `<img src>` / `<iframe` / `@import` / `url(http` / `import(` 合计 **0** | PASS |
| `class SpeakEngine` | 1 | **1**（listen.jsx） | — | PASS |
| `ListenProvider` | 1 | **1**（listen.jsx） | — | PASS |
| `ListenPlayer` | 1 | **1**（ui.jsx） | — | PASS |
| `useListen` | 1 | **1**（listen.jsx） | — | PASS |
| `window.speechSynthesis` | 仅 listen.jsx | **6 处，命中文件仅 `listen.jsx`** | — | PASS |
| `TABS` | 7 | 定义 **1** 处、元素 **7**（learn / listen / library / wrong / pattern / source / me，映射一致）；`main.jsx` 的 case 分支 **7** | — | PASS |

补充：成品 `https?://` 字符串共 **59** 个，按域名归类为 `www.w3.org` 18（React/SVG xmlns 常量）+ `react.dev` 2（React 错误提示文本）+ 其余 39 条 `sources` 参考链接纯数据，**无一是资源请求**。交叉验证 `static-scan.mjs` 亦全绿，其 [4] 表中原有的 `phonetic` 命名残留本轮已消失。

```
V2_STATIC_PASS: YES   失败项数=0    exit=0
```

### 9.6 F. 路由判定

- **`DATA_PASS: YES`**（正式数据 0 失败；`--self-test` 亦证伪有效）
- **`ROUTE: NoOne`** —— 本轮唯一缺陷是 A 项「测试脚本内置 `sources` 基线仍是 37」，按规范 `ROUTE: QA` 自行修复并回归通过；**未发现任何应用源码 Bug**，无需转交工程师。
- 轮次：第 1 轮全绿；期间仅因 `regress-v2.mjs` 对照实验的一处日志文案（把 `-gap` 误显示为「重叠」）做了 QA 自修并重跑浏览器回归（第 2 轮），重跑仍 `V2_BROWSER_PASS: YES`、失败项 0。两次运行因**题库随机出题**导致题目文本、`rootHtmlLen`、「我的」页文本长度与截图字节数有正常波动，**所有几何断言（445/571/126px、518/53px、对照 640/571）两次完全一致**，结论不受影响。**两轮内全绿，无 Known Issues**。

### 9.7 4 处遗留事项（首轮 §8）最终状态

| # | 首轮事项 | 本轮改动 | 最终状态 |
|---|---|---|---|
| 1 | `sources` 37 条未收录《扬州慢》/ 姜夔，`bing-s3#2` 出处页看不到链接 | PM 新增 2 条《扬州慢·淮左名都》姜夔链接（古诗文网 + 新华网），37→39，`docs/PRD.md §8` 同步 | **已闭环**：出处页列出 **39 条**且含《扬州慢》；`C13` 未命中 0；成品 URL 字符串 57→59 |
| 2 | 4 处出处篇名与 `sources` 文本字面不一致 | PM 给 3 条旧 `note` 补写篇名 | **已闭环**：`C13`「未见于 sources 文本」由首轮 **5 处 → 0 处** |
| 3 | 全库 22 组重复原句（跨词 / 跨句式复用） | 无改动（例句数据零改动） | **合理设计，保留**：同一义项 / 句式类别内 0 组重复；本轮 22 组 / 多余 24 条与首轮完全一致 |
| 4 | CSS 类名 `listenPhonetic` 命名残留（`styles.css:370`、`ui.jsx:259`） | 工程师重命名为 `listenSubtitle`（`src/styles.css` + `src/ui.jsx`），业务逻辑零改动 | **已闭环**：`src/` 与成品 `listenPhonetic` 均 **0**，`listenSubtitle` **2 / 2** |
| 5 | 部分例句「截取分句 + 补标点」以及**固定底栏遮挡滚动末行** | 工程师给 `.app` 内容滚动区补 `--app-padding-bottom`（122px + 安全区），例句未改 | **底栏遮挡已闭环**：两视口实测最后选项富余 126px、末行 53px，对照实验差值 122px，截图目视确认；「截取分句/异文」首轮已判定「有异文但可接受」，本轮例句零改动，按原判定保留 |

> 结论：#1 / #2 / #4 / #5 **已闭环**；#3 为跨词重复原句，属合理设计保留。**无未闭环缺陷**。

### 9.8 本轮未验证项（如实说明，不伪装通过）

| 项 | 原因 |
|---|---|
| 真机 `env(safe-area-inset-bottom)` 安全区（刘海屏 / 手势条）下的实际留白 | headless Chromium 中 `env()` 计算为 **0**，实测 `padding-bottom=122px`；真机上该值会 ≥122px（留白只会更大，不会变小），但沙箱无真机，未实测 |
| 39 条来源 URL 逐一可访问性 | 不属本轮增量回归范围（首轮 §9 已列明）；本轮以数据计数、成品字符串计数核对条数与新增 2 条 |
| 真实系统中文 TTS 音色 / 听感、跨天复习时间流逝、>10 题压力 | 首轮已说明，本轮为增量复核，按任务要求不重做首轮全部用例 |

### 9.9 本轮新增 / 修改文件与日志

| 文件 | 说明 |
|---|---|
| `tests/validate-data.mjs` | **修改**：第 45 行 `sources: 37 → 39` |
| `tests/v2-static-scan.mjs` | 新增：E 项静态计数复核（含禁用项、四件套、TABS） |
| `tests/regress-v2.mjs` | 新增：D 项 CDP 回归（含 #5 几何测量、对照实验、截图） |
| `tests/shot-v2-bottom.png` | 新增：390×640 滚动到底截图证据 |
| `tests/logs/v2-validate-data.log` | 新增：B 项正式数据全量输出 |
| `tests/logs/v2-selftest.log` | 新增：B 项 `--self-test` 输出 |
| `tests/logs/v2-build.log` | 新增：C 项构建输出 |
| `tests/logs/v2-static-scan.log` | 新增：E 项静态扫描输出 |
| `tests/logs/v2-static-scan-crosscheck.log` | 新增：首轮 `static-scan.mjs` 交叉验证输出 |
| `tests/logs/v2-browser.log` | 新增：D 项浏览器回归输出 |
| `docs/QA报告.md` | **追加** 本节；原有 §1–§10 与结尾结论未改动 |

**§9（v2）结论：本轮 4 处改动及其影响面全量复核通过；`DATA_PASS: YES`；`ROUTE: NoOne`；例句原文零改动；无未闭环缺陷。**

---

## §10 PWA 与可访问性回归（PWA 增量改造后独立回归 · 追加）

> **本节性质**：工程师寇豆码完成「本地单文件 → 可安装 / 可在线访问 PWA App」增量改造后的**独立回归**，只验本次改动与影响面，**不重做首轮全量考据**。本节以「追加」方式写在文件末尾，**§1–§9、首轮 `## 10. 附：完整输出归档`、`## §9 增量修复回归（v2）` 及其结尾结论均未改动**（章节编号沿用任务书命名，与首轮 `## 10. 附` 属不同编号体系）。
>
> **验证环境**：Node v22.13.1（内置全局 `WebSocket`）；Google Chrome / Chromium 144.0.7559.132（`--headless=new`，CDP `127.0.0.1:9222`）；Python 3.11.1 + Pillow；静态服务 `http://localhost:4173/`（主理人用受管理后台任务启动，`deploy/` 为站点根）。
> **约束遵守**：全程仅修改 `tests/` 与 `docs/QA报告.md`（追加）；**未改动**应用源码、成品 HTML、`wordBank.js`、`PRD.md`、`deploy/` 任何内容；对 GitHub **只做 GET / 只读 ls-remote，无任何写操作**；未写入任何 token / 密钥。
> **交付文件未改动证据**（本轮测试发生在 23:0x，以下 mtime 仍为工程师产出时的 22:51 / 更早）：
> ```
> 2026-11-06 22:51:26  488463  /workspace/背群英文言版.html
> 2026-11-06 22:51:26  434187  deploy/site/app/index.html
> 2026-11-06 22:51:26    2456  deploy/site/app/sw.js
> 2026-11-06 22:51:26     810  deploy/site/app/manifest.webmanifest
> 2026-11-06 21:43:35  115674  src/data/wordBank.js
> 2026-11-06 22:21:30   42434  docs/PRD.md
> 成品 sha256 = 7d96d89af4a5462630b604bf0a71f7894db255b64fd352166c7dc3511fb67fdc
> ```

### 10.0 结论速览

| 项 | 命令 / 脚本 | 结论 |
|---|---|---|
| A 旧测试脚本自修 | `node tests/v2-static-scan.mjs` | 正式 `V2_STATIC_PASS: YES`（EXIT=0）；证伪 `V2_STATIC_PASS: NO`（EXIT=1）。**ROUTE: QA 自修** |
| B1 可访问性 | `curl` 7 路径 | 7/7 均 `200` |
| B2 manifest | `JSON.parse` | 合法 JSON，7 类必需字段齐全，含 192 / 512 / maskable |
| B3 sw.js | `node --check` + 结构核对 | 语法 OK；15 项结构全 PASS；预缓存 6 项 |
| B4 图标 | Python Pillow | 192×192 / 512×512 RGBA 真 PNG，非占位文本 |
| B5 一致性 | Python 规范化对比 | 规范化后 **逐字节完全相同**，sha256 一致，差异 0 |
| B6 数据 | `--experimental-default-type=module` 导入 | 16 / 40 / 124 / 8 / 5 / 39 全匹配 |
| C 浏览器实测 | `node tests/pwa-browser-check.mjs` | 第 2 轮 `PWA_BROWSER_PASS: YES`（失败项 0）；0 JS 错误；离线重载可用；file:// 版可用 |
| D 用户仓库 | 只读 GET + `git ls-remote` + token 扫描 | `gh-pages` 最新 commit 仍为 `588cece…dfb`；49 个文本文件 0 个真实 token |
| E 路由 | — | **最终 `ROUTE: NoOne`**（过程中 2 次 `ROUTE: QA` 自修，**0 次 Engineer 转交**） |

**轮次控制（STRICT 最多 2 轮）**：第 1 轮浏览器实测发现 1 条 FAIL，定位为**测试脚本自身断言前提错误**（非源码 Bug），`ROUTE: QA` 自修；第 2 轮回归全绿，**不进入第 3 轮**。静态扫描脚本的「证伪 + 正式」属同一轮内的自证伪与正式执行，不计为额外轮次。

---

### 10.1 A. 先自修旧测试脚本 `tests/v2-static-scan.mjs`（`ROUTE: QA`）

#### 10.1.1 假阳性复现（改前）

命令：`cd /workspace/wenyan-recite && node tests/v2-static-scan.mjs`

实际输出（E2 段摘录）：

```
[E2] 禁用项（源码 / 成品，期望全 0）
  成品 <script ... src=           = 0
  成品 <link ... href=            = 3      ← 正是新增的 3 个 PWA <link>
  成品 <img ... src=              = 0
  [FAIL] 成品无任何外部资源引用标签  合计=3
V2_STATIC_PASS: NO   失败项数=1
  1. 成品无任何外部资源引用标签 → 合计=3
EXIT=1
```

成品里 3 个 link 逐一提取，全部是 `data:` 内联，**没有任何外部请求**：

```
[1] len=43905  <link rel="manifest" href="data:application/manifest+json;base64,..." />
[2] len= 1614  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,..." />
[3] len= 8937  <link rel="apple-touch-icon" sizes="192x192" href="data:image/png;base64,..." />
```

**判定**：断言把「`<link href>` 数量」直接等同于「外部资源引用」，与 PWA `data:` 内联冲突 → **假阳性，测试脚本自身问题，`ROUTE: QA` 自行修复**。

#### 10.1.2 改动行清单（只改 E2 断言相关行 + 1 行注入辅助）

| 改后行号 | 改前 | 改后 | 作用 |
|---|---|---|---|
| **15–16** | `const FINAL = '/workspace/背群英文言版.html';` | 新增注释 + `const FINAL = process.env.QA_FINAL \|\| '/workspace/背群英文言版.html';` | **辅助性改动（非断言逻辑）**：仅用于把外链假 HTML 注入同一套断言做证伪，**磁盘成品零改动** |
| **68–73** | 单行注释 + `[E2] 禁用项（源码/成品，期望全 0）` | 5 行注释说明自修原因 + 新标题「仅拦截外部 http(s):// 的 src/href，data: 内联 / 相对路径放行」 | 说明口径 |
| **88–92** | `'<link ... href=', /<link[^>]*\bhref\s*=/g` 等 3 条「任何标签」正则 | `/<script[^>]*\bsrc\s*=\s*["']https?:\/\//g`、`/<link[^>]*\bhref\s*=\s*["']https?:\/\//g`、`/<img[^>]*\bsrc\s*=\s*["']https?:\/\//g` + 1 行注释（88 行） | **核心修复**：只统计「属性值以 `http(s)://` 开头」的资源标签；`data:` 内联与 `./` 相对路径不计入 |
| **104** | `check(extBad === 0, '成品无任何外部资源引用标签', …)` | `check(extBad === 0, '成品无外部 http(s):// 资源引用（data:/相对路径放行）', …)` | 文案随口径修正，断言强度不变 |
| **105–113** | （无） | 新增「反向自证」`dataLinks` / `extLinks` 计数与 `check(dataLinks >= 1 && extLinks === 0, …)` | **防假阴性**：证明放行业已生效（成品含 `data:` 内联资源），且外部 `src\|href` 仍严格为 0，防止「为消除假阳性把 E2 整段删掉」 |

**明确保留、未放宽的部分**：`forbids` 数组（75–81 行）**一字未改**，其中 `['外部 src\|href="http…"', /(?:src\|href)\s*=\s*["']https?:\/\/[^"']+["']/g]` 对任意标签的绝对 URL `src`/`href` 拦截能力原样保留；`<iframe`、`CSS @import`、`url(http`、`import(` 四项禁用项（93–96 行）也未改动；E1 / E3 / E4 三段断言与判定逻辑**完全未动**。

#### 10.1.3 先证伪：构造含真实外链的假 HTML（防假阴性）

命令（Python 基于**真实成品**内容，在 `</head>` 前注入 3 条标签后写入 `/tmp/qa-fake-external.html`，磁盘成品零改动）：

```bash
cd /workspace/wenyan-recite
node --check tests/v2-static-scan.mjs
python3 - <<'PY'   # 注入 2 条外部绝对 URL + 1 条 ./ 相对路径
inject = ('  <link rel="stylesheet" href="https://cdn.example.com/evil.css" />\n'
          '  <script src="https://cdn.example.com/evil.js"></script>\n'
          '  <link rel="prefetch" href="./local.css" />\n')
... 写入 /tmp/qa-fake-external.html（488634 字节，原 488463）
PY
QA_FINAL=/tmp/qa-fake-external.html node tests/v2-static-scan.mjs
```

实际输出（E2 段与结论）：

```
源码文件数=12   成品=/tmp/qa-fake-external.html   成品字节=488634
  外部 src|href="http…"            源码=  0  成品=  2
  [FAIL] 禁用项[外部 src|href="http…"] 全 0  src=0 fin=2
  成品 <script src="http…">       = 1
  成品 <link href="http…">        = 1
  成品 <img src="http…">          = 0
  [FAIL] 成品无外部 http(s):// 资源引用（data:/相对路径放行）  合计=2
  成品 data: 内联 src|href = 3   外部 http(s) src|href = 2
  [FAIL] 放行生效且外部检查未放宽：data: 内联资源存在、外部 src|href 为 0  data=3 ext=2
V2_STATIC_PASS: NO   失败项数=3
证伪 EXIT=1
```

**证伪结论**：`EXIT=1`、3 条 FAIL 全部指向注入的 2 条外链 → **修改后的断言仍会拦截真正外部请求，无假阴性**。同时 `extBad 合计=2`（而非 3）且 `data: 内联 src|href = 3` → **相对路径 `./local.css` 与 `data:` 内联被正确放行**，没有「一刀切恢复旧断言」。E1 / E3 / E4 在该次运行中全 PASS，进一步说明失败确实只由外链引起。日志：`tests/logs/pwa-static-scan-selftest.log`。

#### 10.1.4 再跑正式成品

命令：`node tests/v2-static-scan.mjs`

实际输出（E2 段与结论）：

```
  外部 src|href="http…"            源码=  0  成品=  0
  [PASS] 禁用项[外部 src|href="http…"] 全 0  src=0 fin=0
  成品 <script src="http…">       = 0
  成品 <link href="http…">        = 0
  ...
  [PASS] 成品无外部 http(s):// 资源引用（data:/相对路径放行）  合计=0
  成品 data: 内联 src|href = 3   外部 http(s) src|href = 0
  [PASS] 放行生效且外部检查未放宽：data: 内联资源存在、外部 src|href 为 0  data=3 ext=0
  成品 https?:// 字符串总数（sources 参考链接，纯数据非请求） = 59
  [PASS] E1 / E3 / E4 全部通过（listenSubtitle 2/2、四件套各 1、TABS 7 且映射一致）
V2_STATIC_PASS: YES   失败项数=0
正式 EXIT=0
```

**A 项结论**：假阳性已消除，外部链接拦截能力经证伪确认完好；`ROUTE: QA`（自修，无需转交工程师）。日志：`tests/logs/pwa-static-scan.log`。

---

### 10.2 B. 可访问性与 PWA 三要素（实跑）

#### 10.2.1 B1 — 7 个路径 HTTP 状态码

命令：

```bash
for p in "/" "/site/app/" "/site/app/manifest.webmanifest" "/site/app/sw.js" \
         "/site/app/icon-192.png" "/site/app/icon-512.png" "/site/app/icon.svg"; do
  printf '%-42s ' "http://localhost:4173${p}"
  curl -sS -o /dev/null -w 'code=%{http_code}  type=%{content_type}  size=%{size_download}\n' \
    --max-time 10 "http://localhost:4173${p}"
done
```

实际输出：

```
http://localhost:4173/                     code=200  type=text/html  size=988
http://localhost:4173/site/app/            code=200  type=text/html  size=434187
http://localhost:4173/site/app/manifest.webmanifest code=200  type=application/manifest+json  size=810
http://localhost:4173/site/app/sw.js       code=200  type=text/javascript  size=2456
http://localhost:4173/site/app/icon-192.png code=200  type=image/png  size=6643
http://localhost:4173/site/app/icon-512.png code=200  type=image/png  size=16359
http://localhost:4173/site/app/icon.svg    code=200  type=image/svg+xml  size=1154
```

`curl -sSI` 响应头补充：`HTTP/1.0 200 OK`、`Server: SimpleHTTP/0.6 Python/3.11.1`；`/` 返回 988 字节跳转页，`/site/app/` 返回 434187 字节 App 入口。`deploy/index.html` 内容为 `<meta http-equiv="refresh" content="0; url=./site/app/" />` + 手动链接「打开《背群英·文言版》App」，标题「背群英·文言版」，跳转目标正确；`manifest.webmanifest` 的 MIME 为 `application/manifest+json`、`sw.js` 为 `text/javascript`（SW 可注册的合法 JS MIME）。

**结论：7/7 全部 200，可访问性通过。**

#### 10.2.2 B2 — manifest 合法 JSON 与字段

命令：`node --input-type=module -e '…JSON.parse(fs.readFileSync("deploy/site/app/manifest.webmanifest","utf8"))…'`

实际输出（解析结果全文）：

```
JSON.parse: OK  字节=810
{
  "id": "./",
  "name": "背群英·文言版",
  "short_name": "文言群英",
  "description": "高中文言文实词虚词语境背诵：在真实文言例句里判断义项、说出现代意思。可离线使用，背词进度保存在本机。",
  "lang": "zh-CN",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "theme_color": "#3b82f6",
  "background_color": "#f0f7ff",
  "icons": [
    { "src": "./icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "./icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "./icon.svg",     "sizes": "any",      "type": "image/svg+xml", "purpose": "any maskable" }
  ]
}
必需字段校验:
  name = OK "背群英·文言版"     short_name = OK "文言群英"
  display = OK "standalone"     start_url = OK "./"
  scope = OK "./"               theme_color = OK "#3b82f6"
  icons = OK [...]              display === "standalone" : true
  icons sizes: ["192x192","512x512","any"]
  含 192: true   含 512: true   含 maskable purpose: true
  图标 src 均为相对路径: true
EXIT=0
```

**结论**：合法 JSON；`name / short_name / display: standalone / start_url / scope / theme_color / icons` 全部齐全，icons 含 192、512 与 `any maskable`；图标 `src` 均为 `./` 相对路径（部署可移植）。

#### 10.2.3 B3 — sw.js 语法与缓存策略

命令：`node --check deploy/site/app/sw.js`、`curl … -o /tmp/sw-served.js && node --check /tmp/sw-served.js && cmp`、`node --input-type=module -e '…15 项结构正则核对…'`

实际输出：

```
node --check EXIT=0
served node --check EXIT=0
磁盘文件与 HTTP 返回字节一致: YES
结构项核对（15/15 PASS）:
  [PASS] 版本常量 CACHE_VERSION                 [PASS] 缓存前缀 CACHE_PREFIX
  [PASS] CACHE_NAME 组合                        [PASS] install 预缓存清单 PRECACHE_URLS
  [PASS] install 事件 + cache.addAll(PRECACHE_URLS)   [PASS] skipWaiting
  [PASS] activate 清旧缓存 caches.delete(key)   [PASS] clients.claim
  [PASS] fetch 事件                             [PASS] cache-first: caches.match(request) 先返回
  [PASS] 网络兜底 fetch(request)                [PASS] 离线导航回退 index.html
  [PASS] 仅 GET 拦截                            [PASS] 不缓存跨域：origin 不等则放行
  [PASS] 仅缓存 response.ok && type basic
PRECACHE_URLS 清单:
  ["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon.svg"]  共 6 项
FAIL 数=0    EXIT=0
```

逐项说明：`CACHE_VERSION = 'v1'`、`CACHE_PREFIX = 'wenyan-recite-pwa-'`、`CACHE_NAME = CACHE_PREFIX + CACHE_VERSION`；`install` 用 `cache.addAll(PRECACHE_URLS)` 预缓存 6 项并 `skipWaiting()`；`activate` 过滤「同前缀且不等于当前 CACHE_NAME」的旧缓存 `caches.delete(key)` 后 `clients.claim()`；`fetch` 先 `caches.match(request)` 命中即返回（**cache-first**），未命中才 `fetch(request)`（**网络兜底**），仅当 `response.ok && response.type === 'basic'` 才 `cache.put` 写缓存，离线且未命中时导航请求回退 `./index.html`（再退 `./`）；`request.method !== 'GET'` 直接放行，`url.origin !== self.location.origin` 直接 return（**不拦截、不缓存跨域资源**）。

**结论**：语法 OK，磁盘与 HTTP 返回字节一致；install / fetch / activate / 版本常量 / 跨域策略全部符合设计。（跨域与版本升级两项为静态核对，动态未验证项见 §10.6。）

#### 10.2.4 B4 — 图标真实尺寸（Python Pillow，排除占位文本）

命令：`python3 - <<'PY' … from PIL import Image; im=Image.open(p); im.load(); print(im.format, im.size, im.mode) … PY`，并 `file` + 对 HTTP 返回字节再验一次。

实际输出：

```
deploy/site/app/icon-192.png: format=PNG  size=(192, 192)  mode=RGBA  bytes=6643  PNG_magic=True
deploy/site/app/icon-512.png: format=PNG  size=(512, 512)  mode=RGBA  bytes=16359 PNG_magic=True
pwa-assets/icon-192.png:      format=PNG  size=(192, 192)  mode=RGBA  bytes=6643  PNG_magic=True
pwa-assets/icon-512.png:      format=PNG  size=(512, 512)  mode=RGBA  bytes=16359 PNG_magic=True
file: deploy/site/app/icon-192.png: PNG image data, 192 x 192, 8-bit/color RGBA, non-interlaced
file: deploy/site/app/icon-512.png: PNG image data, 512 x 512, 8-bit/color RGBA, non-interlaced
HTTP 返回字节: /tmp/icon-served-192.png: format=PNG size=(192, 192) mode=RGBA
HTTP 返回字节: /tmp/icon-served-512.png: format=PNG size=(512, 512) mode=RGBA
```

**结论**：Pillow 能完整 `load()` 解码、PNG 魔数正确、`file` 也识别为 8-bit RGBA 位图 → **真实 PNG 图标，不是占位文本**；`pwa-assets/` 与 `deploy/site/app/` 字节一致，HTTP 返回亦一致。

#### 10.2.5 B5 — 单文件成品 vs 部署版一致性（规范化对比）

命令：`python3 - <<'PY' … re.sub 规范化 → sha256 / 逐字符比较 … PY`，规范化三步：① 所有 `<link …>` → 占位符（去掉 manifest / icon 引用方式差异）；② 含 `serviceWorker.register` 的整段 `<script>` → 占位符（去掉 SW 注册片段）；③ `<title>…</title>` → 占位符（去掉标题差异）。

实际输出：

```
原始字节: 成品=488463  部署版=434187  差=54276
[A] ① <link> → 占位 命中=3   len=43905 / 1614 / 8937（均为 data: 内联）
    ② SW 注册 <script> → 占位 命中=1
    ③ <title> → 占位 命中=1
    规范化后字节=433685  sha256=dd80cbb33f42ee66c6b15ffad7abd28d0aa05c9ea994949e95f5670800c4455a
[B] ① <link> → 占位 命中=3   len=53 / 58 / 69（均为 ./ 相对路径）
    ② SW 注册 <script> → 占位 命中=1
    ③ <title> → 占位 命中=1
    规范化后字节=433685  sha256=dd80cbb33f42ee66c6b15ffad7abd28d0aa05c9ea994949e95f5670800c4455a
字节完全相同 : True
sha256 相同  : True
逐字符差异数 = 0
```

字节差自洽校验：`(43905+1614+8937) − (53+58+69) = 54456 − 180 = 54276`，与原始字节差**完全吻合**；两版 SW 注册片段实际也完全相同（都是「协议为 http/https 才 register」的条件注册），标题也相同，故差异**仅**在 3 个 PWA link 的引用方式。

主要功能代码存在性（两版计数须相等且 > 0）：

```
[PASS] 7 个 Tab label 全出现            [PASS] TABS 各 label 计数一致
[PASS] 词库例句「古之学者必有师」        [PASS] 词库例句文本计数一致（4 / 4）
[PASS] answerBox 解析区（2 / 2）         [PASS] speechSynthesis 听读引擎（5 / 5）
[PASS] 义项 / 现代意思 题干（70/12）
部署版 TABS 定义片段: …{id:"library",label:"词库"…},{id:"wrong",label:"错词本"…},
                    {id:"pattern",label:"句式"…},{id:"source",label:"出处"…},{id:"me",label:"我的"…}];
```

**结论**：**除 manifest 引用方式（`data:` 内联 vs `./manifest.webmanifest`）与图标引用方式外，两版主要功能代码逐字节完全相同**；两者均含 7 Tab、词库数据、`answerBox`、`speechSynthesis` 听读引擎。这是比「相似」更强的结论。

#### 10.2.6 B6 — 数据未变

命令：`node --experimental-default-type=module --input-type=module -e 'import {words,syntaxPatterns,chapters,sources} from "./src/data/wordBank.js"; …'`

实际输出：

```
期望: {"words":16,"senses":40,"examples":124,"patterns":8,"chapters":5,"sources":39}
实际: {"words":16,"senses":40,"examples":124,"patterns":8,"chapters":5,"sources":39}
  [PASS] words 16   [PASS] senses 40   [PASS] examples 124
  [PASS] patterns 8 [PASS] chapters 5  [PASS] sources 39
  附：syntaxPatterns 例句数 = 25（PRD 记 25，合计 149）
  附：词库例句 + 句式例句 = 149
全部计数匹配: YES  FAIL=0    EXIT=0
```

（口径：`senses` = `words[].senses` 总和，`examples` = `words[].senses[].examples` 总和。）**结论：PWA 改造零数据改动。**

---

### 10.3 C. 浏览器实测（headless Chrome + CDP）

启动命令：

```bash
google-chrome --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --remote-debugging-port=9222 --remote-allow-origins='*' \
  --user-data-dir=/tmp/qa-chrome-pwa --no-first-run --no-default-browser-check \
  --window-size=390,844 about:blank
# CDP 探活：{"Browser": "Chrome/144.0.7559.132", "Protocol-Version": "1.3", ...}
node tests/pwa-browser-check.mjs      # 新增脚本，日志 tests/logs/pwa-browser.log
```

脚本自建两个独立 page target（`/json/new` + `Page.navigate`），启用 `Runtime / Page / Log / Network` 四个 domain，按 `Runtime.exceptionThrown`、`Runtime.consoleAPICalled(type=error)`、`Log.entryAdded(level=error 且 source 为 javascript/rendering/worker/deprecation)` 归类 **JS 运行时错误**；网络类 error 日志单独归类打印、不伪装成 0。

#### 10.3.1 第 1 轮：发现 1 条测试脚本断言 Bug（`ROUTE: QA`）

第 1 轮输出：`PWA_BROWSER_PASS: NO 失败项数=1`，唯一 FAIL：

```
未缓存资源探测: GOT 404
[FAIL] C4 未缓存资源在离线下不可取（反证网络确已断）  GOT 404
```

**定位与判定**：CDP `Network.emulateNetworkConditions(offline:true)` 只作用于**页面 loader**，Service Worker 是**独立上下文**，仍可访问本机静态服务；SW 对未缓存 URL 走 `fetch(request)` 网络兜底，服务器正常返回 404（文件不存在）。`navigator.onLine === false` 已确认页面离线，且离线重载本身全部 PASS（挂载 / 7 Tab / 标题 / 0 JS 错误）。因此 **404 是 Chrome 与 sw.js 设计的正常表现，不是应用源码 Bug；是我这条「离线反证」断言的前提设错了 → `ROUTE: QA` 自修**，删除该断言，改用更硬的证据。

#### 10.3.2 第 2 轮（回归，最后一轮）：全绿

命令：`node tests/pwa-browser-check.mjs` → `PWA_BROWSER_PASS: YES   失败项数=0`，`EXIT=0`。关键实际输出分段：

**C1 在线加载部署版**（`http://localhost:4173/site/app/`）

```
{"href":"http://localhost:4173/site/app/","protocol":"http:","readyState":"complete",
 "title":"背群英·文言版","rootChildren":1,"rootHtmlLen":6769,"tabCount":7,
 "tabLabels":["背诵","听读","词库","错词本","句式","出处","我的"],"q1Options":4,
 "stem":"《烛之武退秦师》 · 左丘明 · 先秦 / 例句 #1"}
[PASS] C1 React 挂载成功  [PASS] C1 页面标题  [PASS] C1 7 个 Tab 渲染  [PASS] C1 7 Tab 文案正确
```

**C2 SW 注册与 Cache Storage**

```
SW 状态: {"supported":true,"scope":"http://localhost:4173/site/app/","activeState":"activated",
          "controller":"http://localhost:4173/site/app/sw.js","reg":{...,"active":"activated"}}
[PASS] C2 Service Worker 注册成功   [PASS] C2 controller 接管或注册成功
caches.keys() = ["wenyan-recite-pwa-v1"]   共 6 项:
  http://localhost:4173/site/app/
  http://localhost:4173/site/app/index.html          ← 含 index.html
  http://localhost:4173/site/app/manifest.webmanifest
  http://localhost:4173/site/app/icon-192.png
  http://localhost:4173/site/app/icon-512.png
  http://localhost:4173/site/app/icon.svg
[PASS] C2 Cache Storage 含 index.html  缓存 URL 总数=6
```

**C3 完整答题流程**

```
题干例句: 《烛之武退秦师》 · 左丘明 · 先秦 / 例句 #1
[PASS] C3 Q1 判义项四选一 options=4     [PASS] C3 Q1 作答后 Q2 出现
[PASS] C3 Q2 现代意思四选一 options=4   [PASS] C3 Q2 作答后 AnswerBox 解析区出现
解析区小节: 一、同义项例句（3 条，均带出处与全句翻译） / 二、运用场景 / 判别提示 /
            三、词类活用（flexUsage） / 四、古今异义（ancientModern） / 五、关联特殊句式
解析区例句卡片数 = 3
[PASS] C3 AnswerBox 解析区含 ≥3 条例句  exampleCards=3
C1–C3 在线阶段 JS 运行时错误数 = 0   网络类 error 日志数 = 0
[PASS] C1–C3 在线阶段 0 个 JS 运行时错误
```

**C4 断网重载（本次核心目标）**

判据：① `navigator.onLine === false`；② `Page.reload({ignoreCache:true})` 强制跳过浏览器 HTTP 缓存；③ `Network.responseReceived` 中 Document 响应 `fromServiceWorker === true`、`encodedDataLength === 0`（证明 HTML 由 SW 的 Cache Storage 返回，**排除「其实走了网络」的假阳性**）。

```
navigator.onLine = false（期望 false）
[PASS] C4 浏览器确实处于离线状态
离线重载方式: Page.reload({ignoreCache:true}) —— 强制跳过浏览器 HTTP 缓存
离线重载后: {"href":"http://localhost:4173/site/app/","readyState":"complete",
 "title":"背群英·文言版","rootChildren":1,"rootHtmlLen":6803,"tabCount":7,"q1Options":4, ...}
离线重载期间 Network.responseReceived = 7 条:
  {"type":"Document","url":"http://localhost:4173/site/app/","status":200,
   "fromServiceWorker":true,"encodedDataLength":0}          ← 硬证据
  {"type":"Manifest","url":".../manifest.webmanifest","fromServiceWorker":true,...}
  {"type":"Other","url":".../icon.svg","fromServiceWorker":true,...} ×2
  （另有 3 条 data: 内联图片，fromServiceWorker=false）
Network.loadingFailed = ["net::ERR_INTERNET_DISCONNECTED"]（佐证网络确已断）
[PASS] C4 离线重载的 Document 响应来自 Service Worker 缓存（fromServiceWorker=true）
[PASS] C4 断网重载后 React 仍挂载（页面从 SW 缓存加载）
[PASS] C4 断网重载后 7 Tab 仍渲染
[PASS] C4 断网重载后背诵题干/解析区仍可见
[PASS] C4 断网重载后标题正确
C4 离线重载阶段 JS 运行时错误数 = 0   网络类 error 日志数 = 0
[PASS] C4 离线重载阶段 0 个 JS 运行时错误
已恢复在线（offline:false）
```

**C5 `file:///workspace/背群英文言版.html` 单文件版**

```
Network.requestWillBeSent 总数 = 1
  file:///workspace/%E8%83%8C%E7%BE%A4%E8%8B%B1%E6%96%87%E8%A8%80%E7%89%88.html
其中 http(s) 外部请求 = 0   file:// 请求 = 1   其他(data:/blob:) = 0
[PASS] C5 file:// 版 0 个外部 http(s) 请求
SW 状态: {"present":true,"controller":null,"reg":null,
  "getRegError":"SecurityError: … The URL protocol of the current origin ('null') is not supported."}
[PASS] C5 navigator.serviceWorker.controller === null
[PASS] C5 file:// 下无 SW 注册（协议条件注册已跳过）
[PASS] C5 file:// 版 React 挂载成功   [PASS] C5 协议为 file:
[PASS] C5 页面标题                  [PASS] C5 7 个 Tab 渲染
[PASS] C5 Q1 四选一 / Q2 四选一 / AnswerBox 出现 / 解析区含 ≥3 条例句 exampleCards=3
C5 file:// 阶段 JS 运行时错误数 = 0   网络类 error 日志数 = 0
[PASS] C5 file:// 阶段 0 个 JS 运行时错误
```

`file://` 下条件注册的静态证据（成品 HTML body 末尾，协议非 http/https 直接 return，故从未调用 `register`）：

```html
<script>
(function () {
  try {
    var protocol = window.location.protocol;
    if (protocol !== 'http:' && protocol !== 'https:') return;   ← file:// 在此跳过
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  } catch (error) {}
})();
</script>
```

> 说明：`getRegistration()` 在 `file://` 抛 `SecurityError` 是浏览器对 `null` origin 的限制，与本应用代码无关；`controller === null`、`reg === null` 且 CDP 未捕获到任何 `sw.js` 请求，共同证明 SW 未注册且未发起网络请求。

**C 项结论**：浏览器可用且已实测。部署版 React 挂载、7 Tab、**全程 0 个 JS 运行时错误**；SW 注册并接管、`wenyan-recite-pwa-v1` 缓存含 `index.html`；**断网重载仍可用（Document 来自 SW 缓存，硬证据 `fromServiceWorker=true`）**；答题流程走通且 `AnswerBox` 3 条例句；`file://` 单文件版 **0 个外部请求、0 个 JS 错误、SW 未注册、功能仍可用**。

---

### 10.4 D. 用户仓库零改动核验（只读 GET，禁止任何写操作）

#### 10.4.1 `GET /repos/xdbzys/gaokao-vocab/branches/gh-pages`

命令（明确 `-X GET`，无任何写方法）：

```bash
curl -sS -X GET --max-time 25 -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  'https://api.github.com/repos/xdbzys/gaokao-vocab/branches/gh-pages'
```

**首次实际输出（如实记录，未伪装通过）**：

```
>>> HTTP_CODE=403
{"message": "API rate limit exceeded for 118.25.10.211. (But here's the good news:
  Authenticated requests get a higher rate limit. …)", "documentation_url": "…"}
```

匿名 REST 出口 IP 触发 GitHub 速率限制。改走 WebFetch 工具（**同为只读 GET、不同网络通道**）请求同一 API URL，成功取得响应原文：

```
"name": "gh-pages"
"commit": { "sha": "588cece8a7618755bc7191e0ca15905e6a0cfdfb",
  "commit": { "author": {"date": "2026-11-06T13:37:38Z"},
              "message": "deploy: bbe9f451f8704401e23d86f51d3e040075b35255" } }
```

再用只读 `git ls-remote`（只查询远端引用，不 clone、不 fetch、不 push、不写任何本地/远端数据）交叉验证：

```bash
timeout 40 git ls-remote https://github.com/xdbzys/gaokao-vocab.git refs/heads/gh-pages
# 588cece8a7618755bc7191e0ca15905e6a0cfdfb	refs/heads/gh-pages
# EXIT=0
```

| 来源 | commit sha | 与期望 `588cece8a7618755bc7191e0ca15905e6a0cfdfb` |
|---|---|---|
| WebFetch 只读 GET 该 API | `588cece8a7618755bc7191e0ca15905e6a0cfdfb` | 一致 |
| `git ls-remote` 只读查询 | `588cece8a7618755bc7191e0ca15905e6a0cfdfb` | 一致 |

**结论**：`gh-pages` 分支最新 commit 仍为 `588cece…dfb`（提交时间 2026-11-06T13:37:38Z，早于本次 PWA 改造），**证明本次没有推送或改动用户现有仓库**。全程仅 GET / ls-remote，**无任何写操作**（另：`scripts/pwa.mjs`、`README.md`、`vite.config.js`、`index.html` 中 `push|PUT|POST|PATCH|DELETE|git commit|--force` 写操作关键字 0 命中）。

#### 10.4.2 交付文件 `ghp_` token 扫描

命令：Python 遍历 `/workspace/背群英文言版.html` + `wenyan-recite/` 全部文本文件（排除 `node_modules`、`.git`、`dist` 与二进制），正则匹配 `ghp_[A-Za-z0-9]{20,}`、`github_pat_…`、`gh[ousr]_…`、通用 `token=` 赋值形态。

实际输出：

```
扫描文本文件数 = 49
真实 token 命中总数 = 0
  ghp_ (PAT)                       命中 0
  github_pat_ (fine-grained)       命中 0
  gho_/ghu_/ghs_/ghr_              命中 0
  generic token 赋值                 命中 0
结论: 交付文件无任何 ghp_ / GitHub token
```

补充：`Grep` 全仓宽松匹配 `ghp_` 仅得到 13 处，全部是检测规则自身的标签文字（如 `['ghp_ token', /ghp_[A-Za-z0-9]+/g]`）与历史报告/日志中的说明文字，**无任何形如 `ghp_XXXX…` 的真实令牌**；严格模式 `ghp_[A-Za-z0-9]{16,}` 全仓 **0 匹配**。A 项正式扫描也输出 `ghp_ token 源码=0 成品=0`。

**D 项结论**：用户仓库零改动、零 token、零写操作。

---

### 10.5 E. 路由判定与轮次

| 阶段 | 发现 | 归属 | 处理 |
|---|---|---|---|
| A（静态扫描） | E2「成品 `<link href>` 数量 = 0」与 3 个 PWA `data:` 内联 link 冲突 → 假阳性 | **测试脚本 Bug** | `ROUTE: QA` 自修 5 处（第 15–16、68–73、88–92、104、105–113 行）；证伪 EXIT=1、正式 EXIT=0 |
| C 第 1 轮 | 「未缓存资源在离线下不可取」断言前提错误（CDP offline 不作用于 SW 上下文）→ `GOT 404` | **测试脚本 Bug** | `ROUTE: QA` 自修：删除该断言，改用 `navigator.onLine=false` + `ignoreCache:true` + `fromServiceWorker=true` 三项硬证据 |
| B / C 第 2 轮 / D | 未发现应用源码、成品 HTML、`deploy/`、`wordBank.js` 任何缺陷 | — | 无需转交 |

- **源码 Bug → `Engineer`：0 项**（无需主理人转交工程师）。
- **测试脚本 Bug → `QA`：2 项，均已自修并回归通过**。
- **最终 `ROUTE: NoOne`** —— 第 2 轮回归全绿：`V2_STATIC_PASS: YES`、`PWA_BROWSER_PASS: YES`（失败项 0）。
- **Known Issues：无**（2 轮内全绿，未进入第 3 轮）。

---

### 10.6 本轮未验证项（如实说明，不伪装通过）

| 项 | 原因 / 边界 |
|---|---|
| 真机 PWA 安装流程（Add to Home Screen）、`standalone` 独立窗口、iOS Safari `apple-touch-icon` 实际显示与遮罩效果 | headless Chrome 无系统安装 UI 与真机桌面；**未验证**。已验证的是 manifest `display: standalone` 字段合法、图标为真实 192/512 PNG 且含 `maskable`、SW 可注册并可离线 |
| 线上 GitHub Pages 域名下的实际访问 / HTTPS 下 SW 行为 | 本轮只针对主理人启动的 `http://localhost:4173/` 静态服务实测；且 D 项已证明 `gh-pages` 未推送，线上状态不可由本轮推断；**未验证** |
| `CACHE_VERSION` 升级后 `activate` 动态清理旧缓存 | 仅静态核对代码结构（同前缀过滤 + `caches.delete`），未动态改版本号重建验证；**动态未验证** |
| 跨域资源「不拦截、不缓存」的动态行为 | 静态核对 `url.origin !== self.location.origin` 分支，且 E2 证实应用本身 0 个外部 `src/href`；未注入跨域请求做动态验证；**动态未验证** |
| GitHub REST API 匿名 `curl` 直连 | 返回 `403 API rate limit exceeded`（已贴原始输出）；改用 WebFetch 只读 GET 同一 API 成功 + `git ls-remote` 交叉一致，**结论已闭环**，非未验证 |
| 39 条来源 URL 逐一可访问性、真机 `env(safe-area-inset-*)`、真实中文 TTS 音色、跨天复习时间流逝 | 不属本轮 PWA 增量范围（首轮 §9.8 已列明），按任务要求不重做首轮全量考据 |

---

### 10.7 本轮新增 / 修改文件

| 文件 | 说明 |
|---|---|
| `tests/v2-static-scan.mjs` | **修改**：仅 E2 断言相关行（15–16 / 68–73 / 88–92 / 104 / 105–113）；`forbids`、E1 / E3 / E4 未动 |
| `tests/pwa-browser-check.mjs` | **新增**：PWA 浏览器实测（C1–C5，CDP 原生 WebSocket，自建独立 target） |
| `tests/logs/pwa-static-scan.log` | **新增**：A 项正式成品扫描输出 |
| `tests/logs/pwa-static-scan-selftest.log` | **新增**：A 项外链假 HTML 证伪输出（EXIT=1） |
| `tests/logs/pwa-browser.log` | **新增**：C 项第 2 轮全绿输出 |
| `docs/QA报告.md` | **追加** 本节；§1–§9、首轮 `## 10. 附` 与 `## §9（v2）` 及其结尾结论未改动 |

**未改动**：`/workspace/背群英文言版.html`、`deploy/`（含 `site/app/*`）、`src/`、`src/data/wordBank.js`、`docs/PRD.md`、`README.md`、`vite.config.js`、`index.html`、`scripts/`、`pwa-assets/`（mtime / 字节 / sha256 证据见本节开头）。

**§10 结论：PWA 增量改造及影响面独立回归全量通过；7 个路径 200；manifest 合法且字段齐全；sw.js 语法与缓存策略正确；图标为真实 192/512 PNG；单文件版与部署版主要功能代码逐字节一致；数据 16/40/124/8/5/39 未变；浏览器 0 JS 错误、SW 离线重载可用、file:// 版 0 外部请求且 SW 未注册；用户 `gh-pages` commit 未变、交付文件零 token；最终 `ROUTE: NoOne`（含 2 次 `ROUTE: QA` 自修，0 次 Engineer 转交，无 Known Issues）。**

---

## §11 安卓 APK 交付回归（第二轮原生 TTS 桥接修复后 · 独立回归 · 追加）

> 本节由 QA 严过关**独立执行**，不复述工程师 / 主理人自测结论。下列命令均为本轮实际执行，输出为原始回显（摘录关键行）；所有结论以本轮回显为准。
> 执行环境：OpenJDK 20（Zulu20.28+85）/ Node v22.13.1 / Python 3.11.1；`BT=/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d66-fa0257cce000/tools/bt/android-14`，`PLAT=.../tools/platform/android-34-ext12/android.jar`（26,439,984 字节，存在）。
> 被测成品：`/workspace/背群英文言版.apk` **213926 字节**（第二轮修复后）；网页成品 `/workspace/背群英文言版.html` 488463 字节。

### 11.0 结论速览

| 块 | 项目数 | 结果 |
|---|---|---|
| A. APK 结构与可安装性 | 5 组 + 4 项补证 | **全通过**，无签名失效 / 清单缺字段 / assets 不一致 / 桥接未进包 |
| B. 朗读桥接逻辑 | 6 组断言 + 自证伪 + 语法 | **6/6 PASS**；坏副本 5 FAIL（EXIT=1），正式 PASS（EXIT=0） |
| C. 注入时机 | 10 条时序断言 | **全 OK**，`INJECTION_ORDER_PASS: YES` |
| D. 回归底线 | 4 组 | **全通过**，10 项 WebSettings / 16·40·124·8·5·39 / 静态扫描 / 仓库 commit 均未变 |
| E. 环境限制 | 诚实标注 | 实机安装与实际出声 **未验证 + 原因**（无 Android 设备 / adb） |

- **ROUTE: NoOne**（源码 Bug → Engineer：**0 项**；测试脚本 Bug → QA 自修：**2 项**，均为本轮 QA 临时验证脚本，已在第 1 轮内自修并回归；**0 次 Engineer 转交**）
- **Known Issues：无**。轮次：**第 1 轮**（编写 + 首跑 + 2 处自修）→ **第 2 轮**（全量回归全绿）→ 退出，未进入第 3 轮。

---

### 11.1 A. APK 结构与可安装性

#### A1 签名校验（v1/v2、DN、证书 SHA-256 与第一版比对）

**命令**：`java -jar "$BT/lib/apksigner.jar" verify --verbose --print-certs /workspace/背群英文言版.apk`；`stat -c '%s bytes'`；`keytool -list -v -keystore android/wenyan.keystore -alias wenyan -storepass wenyan-local-only-2024`

**实际输出**：
```
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme (APK Signature Scheme v3): true
Verified using v3.1 scheme (APK Signature Scheme v3.1): false
Verified using v4 scheme (APK Signature Scheme v4): false
Number of signers: 1
Signer #1 certificate DN: CN=背群英文言版, O=Wenyan, C=CN
Signer #1 certificate SHA-256 digest: 0b0c439227d0ac2c21e6665f8a1f358f38061bd4b0cc8c487fcd988d56acce8d
Signer #1 key algorithm: RSA   /   key size (bits): 2048
EXIT=0
213926 bytes
keytool 交叉核对: Owner: CN=背群英文言版, O=Wenyan, C=CN
  SHA256: 0B:0C:43:92:27:D0:AC:2C:21:E6:66:5F:8A:1F:35:8F:38:06:1B:D4:B0:CC:8C:48:7F:CD:98:8D:56:AC:CE:8D
```

**结论**：v1 **true**、v2 **true**（v3 亦 true，属 apksigner 附加 scheme，不影响要求）；签名者 1 个，DN `CN=背群英文言版, O=Wenyan, C=CN`；证书 SHA-256 `0b0c4392…acce8d` **与第一版给定值完全一致**，keytool 独立交叉核对同值 → 复用同一 keystore，升级包可覆盖安装。**APK 字节数 213926 与被测对象声明一致。PASS**

#### A2 清单解析（badging / 零权限 / xmltree）

**命令**：`"$BT/aapt2" dump badging "$APK"`；`… | grep -c '^uses-permission:'`；`"$BT/aapt2" dump xmltree "$APK" --file AndroidManifest.xml`；Python 对 APK 内 `AndroidManifest.xml`（2204 字节）做 4 种编码的 `android.permission.INTERNET` / `INTERNET` 字节搜索。

**实际输出（关键行）**：
```
package: name='com.gaokao.wenyan' versionCode='1' versionName='1.0' platformBuildVersionCode='34'
sdkVersion:'21'
targetSdkVersion:'34'
application-label:'背群英·文言版'
launchable-activity: name='com.gaokao.wenyan.MainActivity'  label='背群英·文言版'
uses-permission 行数 = 0
--- 二进制 AndroidManifest.xml 字节搜索 ---
  ASCII android.permission.INTERNET      : 未命中
  UTF-16LE android.permission.INTERNET  : 未命中
  ASCII INTERNET                        : 未命中
  UTF-16LE INTERNET                    : 未命中
--- xmltree（摘录）---
  E: uses-sdk  minSdkVersion(0x0101020c)=21   targetSdkVersion(0x01010270)=34
  E: activity  name="com.gaokao.wenyan.MainActivity"  exported(0x01010010)=true
               configChanges(0x0101001f)=0x00000da0
    E: action   name="android.intent.action.MAIN"
    E: category name="android.intent.category.LAUNCHER"
```

**configChanges 位值核对（A2-6）**：`orientation(0x0080)|screenSize(0x0400)|screenLayout(0x0100)|smallestScreenSize(0x0800)|keyboardHidden(0x0020) = 0x0da0`，与 xmltree 实测 `0x00000da0` **一致**。

**结论**：包名 / label / minSdk 21 / targetSdk 34 / launchable-activity 全部符合；`uses-permission` **计数 0**，二进制清单四种编码均无 `INTERNET`，xmltree 中亦无 `uses-permission` 元素 → 零权限、系统层面无联网能力。`exported=true`、`uses-sdk`、MAIN/LAUNCHER、`configChanges` 字段齐全且取值自洽。**PASS**

#### A3 ZIP 完整性 / dex 魔数 / 对齐 / 图标

**命令**：`unzip -l "$APK"`；Python `zipfile` 打印条目 + `testzip()` + dex 前 8 字节；`"$BT/zipalign" -c 4 "$APK"`；Python Pillow 打开 5 档图标。

**实际输出**：
```
13 files：
  AndroidManifest.xml 2204 | res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}-v4/ic_launcher.png (5) |
  resources.arsc 1364 | assets/index.html 488463 | assets/tts-bridge.js 6223 |
  classes.dex 9384 | META-INF/{WENYAN.SF,WENYAN.RSA,MANIFEST.MF}
条目总数 = 13
testzip() = None
classes.dex 前 8 字节 = b'dex\n035\x00'  →  dex 魔数 dex\n035\0 = True
assets/tts-bridge.js 在包内 = True ; assets/index.html 在包内 = True
zipalign EXIT=0
图标条目数 = 5，Pillow 全部可打开：
  mdpi 48×48 / hdpi 72×72 / xhdpi 96×96 / xxhdpi 144×144 / xxxhdpi 192×192，format=PNG mode=RGB，PNG 魔数 True
```

**补证 A3-5**：APK 内 `assets/tts-bridge.js` 6223 字节 md5 `9b8639c7719b6bcde3d29b59966035d1`，与 `android/assets/tts-bridge.js` **逐字节一致**（`apk==src = True`）→ 兼容层确实随 `-A` 打进 APK。

**结论**：13 条目齐全（含 `assets/tts-bridge.js`）、dex 魔数合法、`testzip()` 为 None（无 CRC 损坏）、4 字节对齐通过、5 档为真实 PNG 而非占位文本。**PASS**

#### A4 assets 一致性 / token / 外部 src-href

**命令**：Python 计算三处 md5 与字节数；正则 `(?:src|href)\s*=\s*["']\s*https?://`、`ghp_[A-Za-z0-9]{16,}|github_pat_…` 扫描 APK 全部 13 个条目；统计成品 HTML 内 `http(s)://` 字面量形态。

**实际输出**：
```
网页成品 /workspace/背群英文言版.html : bytes=488463 md5=33f0ec57973b2548fa0094025b24ca90
APK 内 assets/index.html             : bytes=488463 md5=33f0ec57973b2548fa0094025b24ca90
逐字节一致 = True ; 网页成品 md5 == 33f0ec…ca90 : True ; android/assets/index.html 与成品一致 = True
真实 token 命中总数 = 0 ; 外部 src/href 命中总数 = 0 ; 宽松 ghp_ 字面量命中 = 0
assets/index.html 内 http(s):// 字面出现 59 个，样例：
  https://react.dev/errors/ , http://www.w3.org/2000/svg , http://www.w3.org/1998/Math/MathML …
  外部 src/href 属性数 = 0
```

**结论**：APK 内 `assets/index.html` 488463 字节、md5 与网页成品一致且成品自身 md5 未变（第二轮修复未改动成品 HTML，注入只发生在运行时内存）；APK 内 token 0、外部 `src/href` 属性 0（59 个 URL 字面量均为 React 错误提示 / XML namespace / `sources[].url` 纯文本，非资源请求）。**PASS**

#### A5 dex 字符串 + javap / dexdump 回调链

**命令**：`unzip -p "$APK" classes.dex | strings`（逐关键词计数）；Python 对 dex 字节子串搜索；`javap -classpath android/build/classes -c -p com.gaokao.wenyan.MainActivity`（含 `$1` 匿名类）；`"$BT/dexdump" -d /tmp/wenyan_classes.dex`（**直接反汇编 APK 内 dex**）。

**实际输出（dex 字节计数）**：
```
TextToSpeech 4 | WenyanTTS 1 | loadDataWithBaseURL 1 | __wenyanEnd 2 | setOnUtteranceProgressListener 1
shouldInterceptRequest 0 | shouldIntercept 0 | onDone 1 | onError 1 | shutdown 1
注入用字符串常量全在 dex（证明是第二轮修复版而非旧壳）：
  '(?i)<head>' 1 | '<script>' 1 | '</script>' 1 | 'tts-bridge.js' 1 | 'file:///android_asset/' 2
  'text/html' 1 | 'utf-8' 1 | 'quoteReplacement' 1 | 'replaceFirst' 1
  "window.__wenyanEnd && window.__wenyanEnd('" 1 | 'setWebContentsDebuggingEnabled' 1
javap MainActivity$1:
  public void onDone(String)  → invokevirtual MainActivity.notifyEnd:(String)V
  public void onError(String) → invokevirtual MainActivity.notifyEnd:(String)V
  public void onError(String,int) → invokevirtual MainActivity.notifyEnd:(String)V
javap MainActivity.lambda$notifyEnd$1 → invokevirtual WebView.evaluateJavascript:(String;ValueCallback)V
javap MainActivity.onDestroy → TextToSpeech.stop()I / TextToSpeech.shutdown()V / WebView.destroy()V
dexdump（APK 内 dex，1287 行）:
  MainActivity$1.onDone  → invoke-static MainActivity;-$$Nest$mnotifyEnd
  MainActivity$1.onError → invoke-static MainActivity;-$$Nest$mnotifyEnd
  001174: invoke-virtual WebView;.evaluateJavascript:(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
  001308: TextToSpeech;.stop()I ; 001312: TextToSpeech;.shutdown()V ; 001324: WebView;.destroy()V
```

**结论**：5 个必需符号全部在 dex 内；**`shouldIntercept` 为 0**（定稿方案不用 `shouldInterceptRequest`，与源码注释一致）。`javap` 与 `dexdump` 双路（后者直接针对 APK 内 dex）一致证实回调链 `onDone/onError → notifyEnd → runOnUiThread → evaluateJavascript("window.__wenyanEnd && window.__wenyanEnd('<id>')")` 与 `onDestroy` 的 `stop()/shutdown()`。**PASS**

---

### 11.2 B. 朗读桥接逻辑（`tests/verify-tts-bridge.mjs` · 本轮核心 · 自己证伪）

**产出**：`/workspace/wenyan-recite/tests/verify-tts-bridge.mjs`（已 `chmod +x`）。用 `node:vm` 构造**不含** `speechSynthesis` / `SpeechSynthesisUtterance` 的模拟 window，mock `window.WenyanTTS`；可传位置参数指定 bridge 文件（用于自证伪）；任一断言失败即打印 `TTS_BRIDGE_PASS: NO` 并 `EXIT=1`（防假阴性）。

**语法检查**：
```
node --check android/assets/tts-bridge.js      → EXIT=0 语法通过
node --check tests/verify-tts-bridge.mjs      → EXIT=0 语法通过
```

**6 组断言（`node tests/verify-tts-bridge.mjs`，正式文件）实际输出**：
```
TTS_BRIDGE_FILE : /workspace/wenyan-recite/android/assets/tts-bridge.js
TTS_BRIDGE_SIZE : 6223 bytes

  PASS  [1] 注入后 speechSynthesis / SpeechSynthesisUtterance / __wenyanEnd 存在，getVoices 含 zh-CN 中文 voice
  PASS  [2] speak 正确转发 text/rate 给 WenyanTTS；__wenyanEnd 触发 onend 恰好一次；重复调用不重入
  PASS  [3] cancel() 清空回调表后，旧 id 的 __wenyanEnd 不再触发（避免序列错乱）
  PASS  [4] WenyanTTS.speak 抛异常时 onend / onerror 仍被触发（朗读序列不卡死）
  PASS  [5] 设备已原生支持网页语音时，bridge 不覆盖原生对象（保留原有引用）
  PASS  [6] localStorage 抛 SecurityError 时，内存兜底六方法可用且读写正确、全程不抛错

RESULT: PASS 6 / FAIL 0
TTS_BRIDGE_PASS: YES
EXIT=0
```

逐组证据要点：
1. `typeof window.speechSynthesis==="object"`、`typeof window.SpeechSynthesisUtterance==="function"`、`typeof window.__wenyanEnd==="function"`；`getVoices()` 返回 `[{lang:"zh-CN", name:"Android 中文语音", localService:true, default:true}]`，中文 voice ≥1 且命中 `zh-CN`。
2. `new SpeechSynthesisUtterance("子曰：学而时习之，不亦说乎")` + `rate=1.5` → `__speakCalls[0] = [text, 1.5, id]`，text / rate / id 三项全对；`__wenyanEnd(id)` 后 `onend` 计数 = 1、`onerror` = 0；**重复调用 2 次后仍 = 1**（bridge 内 `delete __wenyanCb[id]` 生效）。
3. `cancel()` 后 `WenyanTTS.stop` 调用 1 次，旧 id 的 `__wenyanEnd` 触发后 `onend` 仍 = 0（bridge 清空 `__wenyanCb`）。
4. `WenyanTTS.speak` 抛 `Error("mock TTS failure")` 时，bind `onend` → 立即 = 1；只 bind `onerror` → `onerror` = 1（catch 内 `__wenyanEnd(id)` 推进，序列不卡死）。
5. 预置 `__nativeSpeech` / `__nativeUtterance` 后注入，断言 `window.speechSynthesis === __nativeSpeech`、`window.SpeechSynthesisUtterance === __nativeUtterance` 均 true（bridge 第 92–94 行 early return 生效），且 `__wenyanEnd` 仍无条件定义。
6. `localStorage` getter 抛 `SecurityError` 后，`getItem/setItem/removeItem/clear/key` 均 `function`、`length` 为 `number`；`getItem("nope")=null` → `setItem("k1","v1");setItem("k2","v2")` → `length=2`、`getItem` 正确、`key(0)` 命中已写入键、`key(99)=null` → `removeItem("k1")` 后 `length=1` → `clear()` 后 `length=0`、`getItem("k2")=null`；`noThrow=true`（全程未抛错）。

#### B-7 脚本自证伪（防止假阴性）

**改了什么**：用 Python 正则把正式 `android/assets/tts-bridge.js` 第 72–87 行的 `window.__wenyanEnd = function (id) { … };` 整块**删除**，替换为一行注释 `/* [QA 自证伪] 故意删除 __wenyanEnd 定义… */`，落盘 `/tmp/wenyan-tts-bridge-broken.js`（6223 → 5973 字符）。diff 摘录：
```
@@ -69,22 +69,7 @@
   window.__wenyanCb = Object.create(null);
-  window.__wenyanEnd = function (id) {
-    if (!id) { return; }
-    var callback = window.__wenyanCb[id];
-    if (!callback) { return; }
-    delete window.__wenyanCb[id];
-    speakingFlag = false;
-    try { callback(); } catch (err) { /* … */ }
-  };
+  /* [QA 自证伪] 故意删除 __wenyanEnd 定义，用于验证脚本会报 FAIL */
```

**证伪输出（对坏副本运行）**：
```
TTS_BRIDGE_FILE : /tmp/wenyan-tts-bridge-broken.js
  FAIL  [1] … __wenyanEnd 必须无条件定义（原生回调入口） → 'undefined' / 'function'
  FAIL  [2] … window.__wenyanEnd is not a function
  FAIL  [3] … window.__wenyanEnd is not a function
  FAIL  [4] … window.__wenyanEnd is not a function
  FAIL  [5] … __wenyanEnd 仍无条件定义，不出现悬空引用 → 'undefined' / 'function'
  PASS  [6] localStorage 兜底（该逻辑独立于 __wenyanEnd，符合预期）
RESULT: PASS 1 / FAIL 5
TTS_BRIDGE_PASS: NO
EXIT=1
```

**再跑正式文件**：`RESULT: PASS 6 / FAIL 0` / `TTS_BRIDGE_PASS: YES` / `EXIT=0`。

**结论**：脚本对缺失 `__wenyanEnd` 的坏副本**确实报 FAIL 且 EXIT=1**，对正式文件报 PASS → 6 组断言不是假阴性，验证有效。**B 全通过**；`/tmp/wenyan-tts-bridge-broken.js` 为临时证伪样本，不在仓库内。

---

### 11.3 C. 注入时机（决定 `supported` 判定成败）

**先读源码确认实际写法**（`android/src/com/gaokao/wenyan/MainActivity.java` 第 183–201 行 `loadPage()`）：不是 `shouldInterceptRequest`，而是
```java
String injection = "<script>\n" + bridge + "\n</script>";
patched = html.replaceFirst("(?i)<head>", Matcher.quoteReplacement("<head>\n" + injection));
webView.loadDataWithBaseURL("file:///android_asset/", patched, "text/html", "utf-8", null);
```
`javap` 亦证实 `Matcher.quoteReplacement` → `String.replaceFirst("(?i)<head>", …)` → `loadDataWithBaseURL`（A5-9）。

**命令**：Python 严格复现（`re.subn(r"(?i)<head>", lambda m: replacement, html, count=1)`，lambda 替换天然不解释 `$`/反斜杠，等价 `quoteReplacement`；`count=1` 等价 `replaceFirst`），打印注入前后字符偏移。

**实际输出**：
```
替换次数 n=1 ; bridge 字符数=5296 ; injection 长度=5315 ; delta=5316
--- 注入前（原始 assets/index.html）---
  <head>                                   = 55
  第一个内联 <script>（React bundle）       = 523
  class j0（朗读引擎 SpeakEngine 定义）     = 282744
  this.supported=...window.speechSynthesis = 282818
  speechSynthesis = {                      = None  ← 成品 HTML 内 0 命中
--- 注入后（loadDataWithBaseURL 实际加载的 patched）---
  注入 <script> 起始                        = 62
  window.__wenyanEnd = function             = 2352
  window.speechSynthesis = {（bridge 内）   = 3611
  注入 </script> 结束                       = 5368
  之后第一个内联 <script>（React bundle）   = 5839
  class j0（朗读引擎）                      = 288060
  this.supported=...speechSynthesis 判定   = 288134
--- 时序断言（HTML 内联脚本按文档顺序同步执行）---
  [OK] bridge 注入脚本紧跟 <head> 开始
  [OK] __wenyanEnd 定义位于注入脚本内部
  [OK] bridge 的 speechSynthesis 补齐位于注入脚本内部
  [OK] 注入脚本整体早于 React 内联脚本
  [OK] React 内联脚本早于 class j0 朗读引擎定义
  [OK] React 内联脚本早于 supported 能力判定
  [OK] __wenyanEnd 早于 supported 能力判定（核心）
  [OK] 去掉注入片段后与原 HTML 逐字符一致
  [OK] class j0 后移量恰好 = delta
  [OK] 第一个内联 <script> 后移量恰好 = delta
INJECTION_ORDER_PASS: YES
--- supported 能力判定原文 ---
'this.supported=typeof window<"u"&&!!window.speechSynthesis&&typeof window.SpeechSynthesisUtterance=="function",this.refreshVoices(),this.supported)try{window.speechSynthesis.onvoiceschanged='
```

**关于题目所给 `speechSynthesis = {` 模式的诚实标注**：成品 HTML 是压缩后的 React 产物，**不含**字面量 `speechSynthesis = {`（注入前 0 命中）；该文本只存在于 `tts-bridge.js`（注入后偏移 3611）。成品里真实的能力判定是 `class j0` 构造函数中的 `this.supported = typeof window<"u" && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance=="function"`（注入后偏移 288134），确实在**模块初始化 / 构造阶段写死**。故以实际源码为准，用该判定串与 `class j0` 作为「React 内联脚本」的定位锚点。

**结论**：`__wenyanEnd`(2352) < 注入脚本结束(5368) < React 内联脚本(5839) < `class j0`(288060) < `supported` 判定(288134)。HTML 内联脚本按文档顺序同步执行，因此 bridge 在任何应用脚本执行前已补齐 `speechSynthesis` / `SpeechSynthesisUtterance`，`supported` 判定必为 true → 第二轮修复的**注入时机正确，听读不会永久哑掉**。且注入只改内存字符串，去掉注入片段后与原 HTML 逐字符一致。**PASS**

---

### 11.4 D. 回归底线（确认前几轮成果没被破坏）

#### D1 10 项 WebSettings + 返回键（dex 字符串 / javap 双证）

**命令**：`unzip -p "$APK" classes.dex | strings` 逐项计数；Python 对 dex 字节子串搜索（澄清 `strings` 对 3 个长字符串因 dex 字符串池换行而整行匹配为 0 的假象）；`grep` javap / dexdump 输出。

**实际输出（Python 对 dex 字节，`OK` 表示命中 ≥1）**：
```
  OK setJavaScriptEnabled 1          OK setDomStorageEnabled 1          OK setDatabaseEnabled 1
  OK setAllowFileAccess 2            OK setAllowContentAccess 1         OK setAllowFileAccessFromFileURLs 1
  OK setAllowUniversalAccessFromFileURLs 1   OK setMediaPlaybackRequiresUserGesture 1   OK setTextZoom 1
  OK setWebViewClient 1              OK setWebChromeClient 1
  OK goBack 1                        OK canGoBack 1
  OK addJavascriptInterface 1        OK loadDataWithBaseURL 1
  10 项 WebSettings + Client + goBack/canGoBack 全部在 dex 内 = True
javap configureWebView 调用清单（逐项对应）：
  getSettings → setJavaScriptEnabled(Z) / setDomStorageEnabled(Z) / setDatabaseEnabled(Z)
  / setAllowFileAccess(Z) / setAllowContentAccess(Z) / setAllowFileAccessFromFileURLs(Z)
  / setAllowUniversalAccessFromFileURLs(Z) / setMediaPlaybackRequiresUserGesture(Z) / setTextZoom(I)
  / setWebViewClient(new WebViewClient) / setWebChromeClient(new WebChromeClient)
javap onKeyDown → WebView.canGoBack()Z / WebView.goBack()V
```

**结论**：10 项 WebSettings 与 `setWebViewClient`/`setWebChromeClient` 全部保留在 APK 内 dex 中，返回键 `goBack` 也在。**PASS**
> 注：`strings` 整行匹配（`^…$`）对 `setAllowUniversalAccessFromFileURLs`、`setMediaPlaybackRequiresUserGesture`、`canGoBack` 返回 0，是 dex 字符串池无换行分隔所致；改用字节子串搜索与 `javap`/`dexdump` 后三项均命中，**不是缺项**。

#### D2 数据计数与 validate-data

**命令**：`node --experimental-default-type=module --input-type=module -e 'import { words, syntaxPatterns, chapters, sources } …'`（累加 `words[].senses[]` 与 `senses[].examples[]`）；`node tests/validate-data.mjs`。

**实际输出**：
```
实测 = {"words":16,"senses":40,"examples":124,"patterns":8,"chapters":5,"sources":39}
期望 = {"words":16,"senses":40,"examples":124,"patterns":8,"chapters":5,"sources":39}
全部一致 = true   EXIT=0
node tests/validate-data.mjs → DATA_PASS: YES   EXIT=0
```

**结论**：数据 16/40/124/8/5/39 未变，全量数据校验仍 `DATA_PASS: YES`。**PASS**

#### D3 静态扫描 + README 一致性

**口径说明（沿用前几轮 `tests/static-scan.mjs` 第 106–110 行的规则与「源码 / 成品」两列口径）**：扫描交付面文本文件，排除 `build/`、`node_modules/`、`tests/logs/`，并把 QA 自产的 `tests/` 验证脚本与 `docs/QA报告.md`（内含检测规则字面量、历史表格、故意构造的证伪样本）单列说明，避免把「检测规则本身」误算成缺陷。规则：`ghp_[A-Za-z0-9]{16,}|github_pat_…`、`\balert\s*\(`、`\bfetch\s*\(`、`\bXMLHttpRequest\b`、`(?:src|href)\s*=\s*["']\s*https?://`。

**实际输出**：
```
交付面扫描文本文件数 = 33（含成品 HTML、android/assets/index.html、android/assets/tts-bridge.js、
                          MainActivity.java、deploy/site/app/sw.js）
--- 交付面全量 ---
  ghp_ 真实令牌 0 | alert( 0 | XMLHttpRequest 0 | 外部 src/href 0
  fetch( 2 → ["deploy/site/app/sw.js","pwa-assets/sw.js"]
--- 核心口径（src/ + 成品 HTML + android/ 交付面，17 文件）---
  ghp_ 0 | alert( 0 | fetch( 0 | XMLHttpRequest 0 | 外部 src/href 0
DELIVERY_SURFACE_SCAN_PASS: YES
--- 复跑既有 tests/static-scan.mjs（未改动）---
  alert( 源码=0 成品=0 | fetch( 源码=0 成品=0 | XMLHttpRequest 源码=0 成品=0
  ghp_ token 源码=0 成品=0 | src="http(s)://" 外部资源 源码=0 成品=0
```

**全仓（含 `tests/` 与 `docs/QA报告.md`）宽松命中的性质判定**（逐行打印后确认，**均非交付缺陷**）：
- `ghp_` 真实令牌严格模式全仓 **0**；
- `alert(` 4 处：QA报告表格 2 + `static-scan.mjs`/`v2-static-scan.mjs` 检测规则字面量 2；
- `XMLHttpRequest` 7 处：QA报告 3 + 两份扫描脚本规则字面量 4；
- 外部 `src/href` 2 处：QA报告 §10.1.3「先证伪」故意构造的假 HTML（`https://cdn.example.com/evil.css` 等）；
- `fetch(` 14 处：`deploy/site/app/sw.js` 与 `pwa-assets/sw.js` 各 1（`return fetch(request)`，PWA Service Worker 网络兜底，§10 已实测为 `[PASS] 网络兜底 fetch(request)`，**且二者不在 APK 内** — APK 13 条目里无 sw.js）、QA报告 5、CDP 浏览器测试脚本 6、检测规则字面量 2。

**README 安卓节（L110–L134）两处订正措辞一致性**：
```
  [OK] L118「不依赖网页语音接口」存在
  [OK] L121「原生中文语音合成桥接」/「保留其原生实现、不做覆盖」/「即便不支持网页 speechSynthesis…仍能正常发声」存在
  [OK] 降级措辞 L122「朗读效果依赖手机中文 TTS 引擎」、L123「当次会话内」存在
  [OK] 不带否定前缀的「依赖网页语音接口」= 0
  [OK]「朗读依赖/使用 speechSynthesis」= 0 ；安卓节 speechSynthesis 仅出现 1 次（L121 合理描述）
README_ANDROID_CONSISTENT: YES
```

**结论**：核心交付面 5 项全 0，既有 `static-scan.mjs` 源码/成品计数未变；README 安卓节两处订正措辞与原生桥接方案**自洽**，不再出现「朗读依赖 `speechSynthesis`」这类冲突描述。**PASS**
> 首跑时 README 断言 `[NG] 安卓节无「依赖网页语音接口」` 是 **QA 临时验证脚本的子串假阳性**（「**不**依赖网页语音接口」含该子串），已用负向后顾 `(?<!不)依赖网页语音接口` 自修，重跑 10/10 OK。

#### D4 用户仓库零改动（无认证只读 GET，零 token、零写操作）

**命令与三种独立只读通道**：
1. `WebFetch` 无认证 GET `https://api.github.com/repos/xdbzys/gaokao-vocab/branches/gh-pages` → 返回完整 JSON，`"name":"gh-pages"`、`"commit":{"sha":"588cece8a7618755bc7191e0ca15905e6a0cfdfb", …}`。
2. `curl -sS --max-time 25 -H 'Accept: application/vnd.github+json' -o /tmp/gh_branch.json -w 'HTTP_CODE=%{http_code}' 'https://api.github.com/repos/xdbzys/gaokao-vocab/branches/gh-pages'`（**仅 Accept 头，无任何 Authorization / token**）。
3. `git ls-remote https://github.com/xdbzys/gaokao-vocab.git refs/heads/gh-pages`（公开仓库只读）。

**实际输出**：
```
[1] WebFetch: name = gh-pages ; commit.sha = 588cece8a7618755bc7191e0ca15905e6a0cfdfb
[2] HTTP_CODE=200 ; name = gh-pages ; commit.sha = 588cece8a7618755bc7191e0ca15905e6a0cfdfb
    sha == 588cece8a7618755bc7191e0ca15905e6a0cfdfb : True
[3] 588cece8a7618755bc7191e0ca15905e6a0cfdfb	refs/heads/gh-pages   EXIT=0
```

**结论**：三路独立无认证只读通道一致，`gh-pages` 最新 commit 仍为 `588cece8a7618755bc7191e0ca15905e6a0cfdfb`，与首轮 / §10 记录一致 → **用户仓库零改动**。全过程未使用任何 token、未执行任何写操作。**PASS**

---

### 11.5 E. 环境限制的诚实标注

**命令与实际输出（沙箱 Android 运行环境探测）**：
```
which adb / emulator / avdmanager / sdkmanager / fastboot → 5 个全部「未安装 / 不在 PATH」
adb devices → adb 不存在，无法执行
/dev/kvm, /dev/binder, /dev/android_adb → 全部 No such file or directory
env | grep -iE 'ANDROID|ADB|EMULATOR' → (无)
```

**未验证 + 原因（明确标注，不伪装通过）**：

| 项 | 状态 | 原因 |
|---|---|---|
| 真机 / 模拟器上的**实际安装**（`adb install`、`pm install`）、启动 Activity、点击图标进入全屏窗口 | **未验证** | 沙箱无 Android 真机 / 模拟器、无 adb、无 `/dev/kvm` / `/dev/binder`，无法执行安装与启动 |
| 朗读**实际出声**、中文音色、四段序列连播、`onvoiceschanged` 刷新、`UtteranceProgressListener` 在真实引擎上的 `onDone`/`onError` 时序 | **未验证** | 无 Android TTS 引擎与音频设备；本轮只以 `node:vm` 确定性验证 JS 侧契约 + `javap`/`dexdump` 静态验证 Java 侧回调链 |
| `file://` 下 `localStorage` 在各定制 ROM 的真实持久化行为 | **未验证** | 无设备；仅以模拟 `SecurityError` 验证内存兜底六方法契约 |

**「可安装性」用静态证据尽可能坐实**（本轮已全部实测通过，见 11.1 A1–A5）：
1. `apksigner verify` v1=true / v2=true / 签名者 1 个 / RSA 2048 / 证书 SHA-256 与第一版一致（可覆盖安装）；
2. `aapt2 dump badging` 包名、label、minSdk 21 / targetSdk 34、launchable-activity 齐全，`uses-permission` 计数 0；`aapt2 dump xmltree` 含 `uses-sdk` / `exported=true` / MAIN+LAUNCHER / `configChanges=0x0da0`；
3. ZIP 13 条目齐全、`testzip()=None`、`classes.dex` 魔数 `dex\n035\0`、`zipalign -c 4` EXIT=0、5 档真实 PNG 图标、v1 签名块 `META-INF/*` 与 v2 签名块均可被 apksigner 解析；
4. `dexdump -d` 直接反汇编 APK 内 dex，确认 `MainActivity` 及其 `$1`/`TtsBridge`/lambda 类齐全、回调链与 `onDestroy` 字节码有效；
5. `assets/index.html` 与成品逐字节一致、`assets/tts-bridge.js` 与工程源文件逐字节一致且注入时机正确（11.3 C）。
> 上述 5 类静态证据覆盖了「签名有效 → 清单可解析 → 资源齐全 → dex 可执行 → 页面与桥接可加载」的完整链条，但**不等于**真机 `adb install` 成功，二者须区分。

**两项既定降级（已写入 README，属可接受的既定行为，非本轮 Bug）**：
- `README.md` L122：**朗读最终出声依赖手机已安装中文 TTS 引擎**与中文语音数据；未安装 / 中文数据缺失时静默跳过朗读，不报错、不联网（对应 `MainActivity.initTextToSpeech()` 的 `LANG_MISSING_DATA`/`LANG_NOT_SUPPORTED` 降级与 `TtsBridge.speak` 未就绪时直接 `notifyEnd`）。
- `README.md` L123：**`file://` 存储被禁用时进度仅当次会话保留**；兼容层自动切换内存存储，应用不报错、背词进度与错词本当次会话可用，重启后丢失（本轮 11.2 B[6] 已确定性验证六方法契约）。

---

### 11.6 路由判定与轮次（最多 2 轮）

| 轮次 | 发现 | 归属 | 处理 |
|---|---|---|---|
| 第 1 轮（编写 + 首跑） | C-1 偏移脚本：正则 `<script>\n\(function \(window\)` 未匹配（bridge 开头是注释块），且 `first()` 第三参数被误当 `flags` 而非起始位置 → `post_inj_start=None` / `TypeError` | **QA 临时验证脚本 Bug** | `ROUTE: QA` 自修：改用 `pre_head + len("<head>\n")` 定注入边界、`re.compile().search(s, pos)` 取后续偏移；重跑 10/10 OK |
| 第 1 轮（编写 + 首跑） | D4-1 README 断言用子串「依赖网页语音接口」匹配 → 被「**不**依赖网页语音接口」误伤，`[NG]` 假阳性 | **QA 临时验证脚本 Bug** | `ROUTE: QA` 自修：改负向后顾 `(?<!不)依赖网页语音接口`；重跑 10/10 OK |
| 第 1 轮 | `tests/verify-tts-bridge.mjs` 首跑即 6/6 PASS，自证伪坏副本正确报 FAIL | — | 无需修改 |
| 第 2 轮（全量回归） | A1–A5 / B1–B8 / C / D1–D4 全部通过，未发现应用源码、APK、成品 HTML、`wordBank.js`、README 任何缺陷 | — | 无需转交 |

- **源码 Bug → `Engineer`：0 项**。特别确认：**未发现任何 APK 结构问题**（签名有效、清单字段齐全、assets 一致、桥接已进入 `assets/` 且符号进入 dex）。
- **测试脚本 Bug → `QA`：2 项，均为本轮 QA 临时验证脚本（非交付的 `verify-tts-bridge.mjs`），已自修并回归通过**。
- **最终 `ROUTE: NoOne`** —— 第 2 轮回归全绿，2 轮硬限内收敛。
- **Known Issues：无**（未进入第 3 轮）。

---

### 11.7 最终遗留事项清单

**已闭环（本轮确定性验证通过，无需后续动作）**

| # | 事项 |
|---|---|
| 1 | v1+v2 签名有效、证书 SHA-256 与第一版一致，升级可覆盖安装 |
| 2 | 清单 package/label/sdk/target/launchable-activity 齐全；零 `uses-permission`、二进制清单无 `INTERNET` |
| 3 | 13 条目齐全、`assets/tts-bridge.js` 已打进 APK 且与源文件逐字节一致；`classes.dex` 合法、4 字节对齐、5 档真实 PNG |
| 4 | `assets/index.html` 与成品 HTML 逐字节一致（488463 / `33f0ec…`），成品 md5 未变；零 token、零外部 `src/href` |
| 5 | 桥接 6 组 JS 契约（存在性 / 转发 / 防重入 / cancel 隔离 / 异常推进 / 不覆盖原生 / 存储兜底）全通过，且脚本已自证伪 |
| 6 | 注入时机早于 React 内联脚本与 `supported` 判定（2352 < 5368 < 5839 < 288060 < 288134），听读不会永久哑掉 |
| 7 | dex 内 `TextToSpeech`/`WenyanTTS`/`loadDataWithBaseURL`/`__wenyanEnd`/`setOnUtteranceProgressListener` 齐全，`shouldIntercept`=0；回调链与 `onDestroy` 释放链经 `javap`+`dexdump` 双证 |
| 8 | 10 项 WebSettings + 返回键 `goBack` 未丢失；数据 16/40/124/8/5/39 未变、`DATA_PASS: YES` |
| 9 | 交付面静态扫描 5 项全 0；README 安卓节两处订正措辞自洽 |
| 10 | 用户 `gh-pages` commit 三路只读核验一致 `588cece8…`，零 token、零写操作 |

**环境限制未验证（如实列明，不伪装通过）**

| # | 事项 | 原因 |
|---|---|---|
| 1 | 真机 / 模拟器实际安装与启动（`adb install`、图标启动、全屏窗口） | 无 Android 设备 / 无 adb / 无 `/dev/kvm`；已用 5 类静态证据坐实可安装性 |
| 2 | 朗读实际出声、中文 TTS 音色、四段连播与真实 `UtteranceProgressListener` 时序 | 无 Android TTS 引擎与音频设备；JS 侧用 `node:vm`、Java 侧用 `javap`/`dexdump` 静态验证替代 |
| 3 | 各定制 ROM 在 `file://` 下 `localStorage` 的真实持久化 / `SecurityError` 触发条件 | 无设备；仅以模拟 `SecurityError` 验证内存兜底契约 |
| 4 | 中文 TTS 引擎缺失、`file://` 存储禁用两项降级在真机上的表现 | 属 README 已写明的既定降级，无设备无法实测 |

---

### 11.8 本轮新增 / 修改文件

| 文件 | 说明 |
|---|---|
| `tests/verify-tts-bridge.mjs` | **新增**（已 `chmod +x`）：`node:vm` 桥接 6 组断言 + 可传 bridge 路径用于自证伪 |
| `docs/QA报告.md` | **追加** 本节 §11；§1–§10 全部内容与结尾结论**未改动** |

**临时文件（均在 `/tmp`，不在仓库内，不构成交付物改动）**：`/tmp/wenyan_javap.txt`、`/tmp/wenyan_dexdump.txt`、`/tmp/wenyan_classes.dex`（APK 内 dex 副本，供 `dexdump`）、`/tmp/wenyan_tts-bridge-broken.js`（B-7 证伪坏副本）、`/tmp/gh_branch.json`、`/tmp/wenyan_validate_data.log`。

**未改动（约束遵守）**：`/workspace/背群英文言版.apk`、`.apk.idsig`、`/workspace/背群英文言版.html`、`android/` 工程全部内容（`MainActivity.java`、`AndroidManifest.xml`、`res/`、`assets/index.html`、`assets/tts-bridge.js`、`build-apk.sh`、`wenyan.keystore`）、`src/data/wordBank.js`、`docs/PRD.md`、`README.md`、`deploy/`、`pwa-assets/`、`index.html`、`vite.config.js`、`scripts/`、`tests/` 下其他既有脚本。未写入任何 GitHub token / 密钥，未对 GitHub 执行任何写操作。

**§11 结论：安卓 APK 交付回归（第二轮原生 TTS 桥接）全量通过 —— 213926 字节、v1+v2 签名有效且证书与第一版一致、清单齐全且零权限、13 条目与 5 档真实 PNG 齐全、`assets/index.html` 与成品逐字节一致；桥接 6 组断言 + 脚本自证伪（坏副本 5 FAIL / EXIT=1，正式 6 PASS / EXIT=0）证明兼容层逻辑正确；注入时机偏移证据（2352 < 5368 < 5839 < 288134）证明 `supported` 判定不会哑掉；dex 回归底线、数据 16/40/124/8/5/39、用户仓库 commit 与 README 一致性全部保持。最终 `ROUTE: NoOne`（含 2 次 `ROUTE: QA` 自修，0 次 Engineer 转交，无 Known Issues）。实机安装与朗读实际出声因沙箱无 Android 设备 / adb 标记为「未验证 + 原因」，已用签名、清单、ZIP、dex、对齐、注入时机六类静态证据坐实可安装性；中文 TTS 引擎依赖与 `file://` 存储当次会话降级为 README 既定降级。**

---

## §12 背语雁 v1.0.0 官网与更新逻辑发布回归（对外发布后独立回归 · 追加）

> QA：严过关　｜　全程简体中文　｜　**独立执行**：以下每项均由本轮自行跑命令取证，不复述工程师 `IS_PASS: YES` 或主理人回填结论。
>
> 被测公网网址（完整，含访问凭据）：`https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV`
> 最终产物：`/workspace/背语雁.apk`（230383 字节）、`/workspace/背语雁.html`（505167 字节）。
>
> **结论速览**：A / B / C / D / E 用户列出的全部验收项通过；**独立回归额外发现 1 个非阻断源码缺陷** —— `/app/` 在**全新浏览器冷启动首次导航**时，静态 `manifest.webmanifest` 请求不带凭据被宿主判 **403**。`ROUTE: Engineer`（附具体失败断言，由主理人转交）。除该项外无旧名残留、无清单/APK 不一致、无多余权限、备份功能真实可用。
>
> **轮次**：Round 1 全量执行（发现 ① 测试脚本把 `Log.error` 误算为 JS 错误 ② E1 扫描范围误纳入 `docs/` ③ E2 md5 口径不一致 —— 三项均 `ROUTE: QA` 自修；并发现 `/app/` 冷启动 403）→ Round 2 自修后回归、脚本强制冷启动使缺陷可确定性复现。**用满 2 轮，不进入第 3 轮**。

### 12.0 环境、工具与方法

| 项 | 值 |
|---|---|
| 工具链 | `BT=…/tools/bt/android-14`（`aapt2` / `zipalign` / `lib/apksigner.jar`）、`/usr/bin/chromium`（Google Chrome 144.0.7559.132）、Node v22.13.1、Python 3.11.1 |
| 线上证据 | `curl`（HTTP 状态码 / 字节比对 / 响应头）、无头 Chrome `--dump-dom --virtual-time-budget`、CDP（`Node 22` 全局 `WebSocket`，精确统计异常 / console / HTTP≥400） |
| 逻辑证据 | `node:vm` 加载 `src/update.js` 纯逻辑段（**仅剥离 ESM `export` 关键字，逻辑逐字保留**）复现 `resolveFrom` / `inheritQuery` / `updateBases` / `manifestUrl` |
| 本轮新增脚本 | `tests/verify-release.mjs`（D1/D2/D3，21 断言）、`tests/verify-release-browser.mjs`（A4/D4/D2 浏览器，15 断言） |
| 约束 | 只改 `tests/` 与本报告（追加）；未改应用源码、APK、成品 HTML、清单、`deploy/`、`README.md`、`docs/PRD-背语雁.md`、`android/`；未执行 `publish.js`；未写入任何 GitHub token；对 GitHub 仅一次无认证只读 GET |

---

### 12.1 A. 公网可访问性与凭据透传（本轮核心风险）

#### A1 带凭据 10 路径状态码 + 不带凭据对照

**命令**（路径用 `urllib.parse.quote` 规范化，中文文件名自动编码）：

```bash
python3 - <<'PY' > /tmp/qa_urls.txt
from urllib.parse import quote
host='https://a2e936b326a1ae089.app.workbuddy.host'; sc='sharecode=5VGJBNAHYV'
for p in ['/','/site/','/privacy.html','/app/','/app/manifest.webmanifest',
          '/app/app-update.json','/version.json','/app-update.json','/背语雁.apk','/背语雁.html']:
    print(host+quote(p)+'?'+sc)
PY
while read -r u; do curl -sS -o /dev/null -w 'HTTP %{http_code} size=%{size_download}\n' --max-time 25 "$u"; done < /tmp/qa_urls.txt
```

**实际输出**（10/10 全部 200）：

```
[ 1] /?sharecode=…                    HTTP 200  size=28457
[ 2] /site/?sharecode=…               HTTP 200  size=1335
[ 3] /privacy.html?sharecode=…        HTTP 200  size=7784
[ 4] /app/?sharecode=…                HTTP 200  size=444611
[ 5] /app/manifest.webmanifest?sharecode=… HTTP 200  size=796
[ 6] /app/app-update.json?sharecode=…  HTTP 200  size=1690
[ 7] /version.json?sharecode=…         HTTP 200  size=1278
[ 8] /app-update.json?sharecode=…      HTTP 200  size=1701
[ 9] /%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=…  HTTP 200  size=230383
[10] /%E8%83%8C%E8%AF%AD%E9%9B%81.html?sharecode=… HTTP 200  size=505167
```

**不带凭据对照**：

```
GET /             -> HTTP 403 size=2988
GET /version.json -> HTTP 403 size=2988
GET /app/         -> HTTP 403 size=2988
```

**结论**：`?sharecode=` 是**逐请求**的访问控制凭据，缺了连主文档与清单都 403。因此官网 JS、下载按钮、APK 内更新检查、以及所有静态子资源都必须把该查询串透传下去；任何「字符串拼接丢掉 search」或「静态相对 href 不带 search」都会让真机上读到 403。这解释了 A4 发现的问题为何属于本轮核心风险。

#### A2 清单 URL 派生 + 无硬编码域名

先把线上三份清单下载到 `/tmp` 并与 `deploy/` 本地副本 `cmp -s`：**三份全部字节一致**（1278 / 1701 / 1690 字节）。随后用 Node 复现 `new URL(rel, 清单URL)` + 继承 `sharecode`：

```
--- version.json (基准 https://host/version.json?sharecode=…) ---
  webUrl     "./app/"            -> https://host/app/?sharecode=…
  webGzUrl   "./app/index.html.gz" -> https://host/app/index.html.gz?sharecode=…
  apkUrl     "./背语雁.apk"      -> https://host/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=…
  apkUrlCdn  ""                  [唯一允许绝对地址的字段]
--- app-update.json ---
  webHtmlUrl "./app/index.html"  -> https://host/app/index.html?sharecode=…
--- app/app-update.json ---
  apkUrl     "../背语雁.apk"     -> https://host/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=…
HARDCODE_DOMAIN_HITS=0 (apkUrlCdn 豁免; 期望 0)
```

逐个 `curl` 派生 URL：`/app/` 200、`/app/index.html.gz` 200、`/app/index.html` 200、`/背语雁.apk` 200。**结论**：中文文件名由 `new URL` 自动百分号编码、查询串正确继承、清单除空的 `apkUrlCdn` 外无任何硬编码域名，任意域名/子路径可部署。

#### A3 APK 内 `update-config.js` → 真机更新可达性

**从 APK 内（不是源码目录）读取**（`python3 zipfile`）：

```
APK 内 assets 条目: assets/index.html / assets/tts-bridge.js / assets/update-config.js
--- assets/update-config.js 原文 ---
window.__UPDATE_BASE__ = "https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV";
```

用 `node:vm` 加载 `src/update.js` 的 `pageHref / isFileProtocol / normalizeBase / injectedBase / updateBases / inheritQuery / resolveFrom / manifestUrl`（仅去 `export`），`window.location` 设为 `file:///android_asset/index.html`：

```
APK 内 __UPDATE_BASE__ = https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV
updateBases("version.json") = ["https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV"]
version.json:    resolveFrom -> https://host/version.json?sharecode=5VGJBNAHYV
version.json:    manifestUrl -> https://host/version.json?sharecode=5VGJBNAHYV&v=1793991645426
app-update.json: resolveFrom -> https://host/app-update.json?sharecode=5VGJBNAHYV
app-update.json: manifestUrl -> https://host/app-update.json?sharecode=5VGJBNAHYV&v=1793991645426
```

`curl` 四个 URL 全部 `HTTP 200`（含 `?v=` 防缓存时间戳）；不带凭据对照 `HTTP 403`。**结论**：APK 内注入的 base 完整携带凭据，真机 `file://` WebView 启动静默检查能读到清单而非 403。CDP 实测也复现了这一点：`/app/` 页面在启动约 2 秒后发起 `version.json?sharecode=…&v=…` 与 `app/app-update.json?sharecode=…&v=…`，均 200。

#### A4 无头 Chrome 线上渲染（含 1 个真实 403 发现）

**(a) 官网 `--dump-dom`**（`--virtual-time-budget=12000`）：

```
EXIT=0  DOM字节=29570
id="versionLine">当前版本 v1.0.0 · Android 5.0+ · 约 0.2 MB · 发布于 2026-11-07
id="releaseLine">发布日期 2026-11-07 · 最低系统 Android 5.0+ · 包名 com.beiyuyan.wenyan
id="shaLine">SHA-256 ff2a466614f23a9b1ffae583f318fd205842fad699b6f3e05b9df0207ae5cae1
id="changelogBox"> 6 行 <p class="logLine">，首行 v1.0.0 首发：更名背语雁、官网上线、双通道更新
id="downloadBtn" href="…/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=5VGJBNAHYV&v=…"
```

`grep -c '加载中|暂不可用'` 得到 5，逐行核对**全部位于 `<script>`（407–531 行）内的常量字符串**（`FALLBACK_LINE`、catch 分支文案），**可见渲染节点无占位**（Python 抽取 4 个 id 的 textContent 均为真实数据）。

**(b) `/app/` `--dump-dom`**：7 个 `tabLabel` → `背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的`。

**(c) CDP 精确计数**（`tests/verify-release-browser.mjs`，强制冷启动）：

```
官网：异常=0 console.error=0 Log.error=0 HTTP>=400=0  → 0 JS 错误、控制台无 403
/app/：7 Tab PASS；异常=0 console.error=0（0 JS 错误）；
        Log.error=2（资源加载错误）HTTP>=400=1
        [403 https://a2e936b326a1ae089.app.workbuddy.host/app/manifest.webmanifest]
二次导航：HTTP>=400=0，403=0
file:// 单文件成品：__UPDATE_BASE__=(undefined)，http(s) 请求数=0
```

**发现的 403 —— 完整取证链**（不淡化、不含糊）：

1. 宿主鉴权机制：`curl -I` 显示带凭据响应 `set-cookie: __wb_rsc=…; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None`；不带凭据 `HTTP/2 403`。
2. 两个**全新独立 profile** 冷启动对比（`/tmp/qa_cold.mjs`）：

```
官网 /   （全新 profile）：0 个 4xx —— 主文档 200、version.json?sharecode=… 200、静态 icon.svg 200
/app/    （全新 profile）：1 个 4xx
  764ms REQ  …/app/manifest.webmanifest        （不带 sharecode）
  842ms RESP 403 …/app/manifest.webmanifest
  764ms REQ  …/app/icon.svg                   → 200
  2757ms REQ …/version.json?sharecode=…&v=…    → 200（JS 发起，启动约 2s 静默检查）
  2757ms REQ …/app/app-update.json?sharecode=…&v=… → 200
```

3. 根因定位：`deploy/app/index.html` 中 `<link rel="manifest" href="./manifest.webmanifest" />` 与 `navigator.serviceWorker.register('./sw.js')` 是**静态相对路径**，浏览器不会为其继承 `location.search`；而官网 `index.html` 已用 `resolveFrom()` 对 `version.json` 与下载按钮做了透传（A2/A4-a 已证），说明本轮「凭据透传」约束本应覆盖全部子资源，此处遗漏。
4. 时序：403 只在**全新浏览器首次导航**出现（preload scanner 在宿主 Cookie 生效前发出 manifest 请求）；**刷新 / 二次导航 / Cookie 建立后 0 个 403**。CDP 二次导航复测与 `/tmp/qa_diag.mjs` 两次导航均证实。
5. 影响面：不影响 7 个 Tab 渲染、不影响 0 JS 异常、不影响两个清单 fetch（全 200）、不影响 APK 更新通道；但首次访问时 PWA manifest 加载失败，「添加到主屏幕」的 name/icons 元数据缺失。

> 该 403 是**本轮唯一未闭环项**。用户 §A4 对 `/app/` 的字面验收（7 Tab + 0 JS 错误）实测通过；此条为独立回归额外严格检查发现的失败断言，见 §12.6。

---

### 12.2 B. 清单与产物一致性

**B1 三份清单解析**（`node` 逐字段校验）：

```
version.json:        键数=18(期望18) int类型=true string类型=true 必填齐全=true 版本一致=true product/包名/code/minSdk=true => PASS
app-update.json:     键数=20(期望20) … => PASS
app/app-update.json: 键数=20(期望20) … => PASS
changelog 首行（三份）= v1.0.0 首发：更名背语雁、官网上线、双通道更新
APK versionName=1.0.0 versionCode=100 → 第五处版本 一致 PASS
version.json 与 根 app-update.json 的 #1-#18 逐字段相同: true
```

`product=背语雁` / `packageName=com.beiyuyan.wenyan` / `versionCode=100` / `minSdk=21` 三份一致。**PASS**

**B2 大小 / SHA-256 / 公网下载**：

```
stat -c%s /workspace/背语雁.apk = 230383
sha256sum                       = ff2a466614f23a9b1ffae583f318fd205842fad699b6f3e05b9df0207ae5cae1
deploy/背语雁.apk 与本地 cmp -s 一致；公网下载 230383 字节、sha 相同、cmp -s 一致
三份清单 apkSize=230383 OK、apkSha256 与 sha256sum 小写值一致 OK
公网下载 sha256 与清单 apkSha256 一致 OK
```

**PASS**

**B3 `/app/` 副本相对路径重写**：

```
webUrl      根 "./app/"              /app/ "./"               -> PASS
webGzUrl    根 "./app/index.html.gz" /app/ "./index.html.gz"  -> PASS
webHtmlUrl  根 "./app/index.html"    /app/ "./index.html"     -> PASS
apkUrl      根 "./背语雁.apk"        /app/ "../背语雁.apk"     -> PASS
new URL(../背语雁.apk, https://host/app/app-update.json?sharecode=…) -> https://host/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=…
4 个派生 URL 逐个 curl 全部 HTTP 200
```

**PASS**

**B4 幂等与词库**：

```
node tests/validate-data.mjs → DATA_PASS: YES
  words=16 词（虚词10/实词6） senses=40 examples=124 syntaxPatterns=8 chapters=5 sources=39
  「PRD §0 基线对照 : words 16(虚10/实6) / senses 40 / examples 124 / patterns 8(25例) / sources 39 → 与基线一致」

node scripts/gen-manifests.mjs → EXIT=0，模式：正式发布态（已回填 UPDATE_BASE）
  跑前/跑后 三份清单 sha256 完全相同：
    version.json       19220def…b61
    app-update.json    67dfafdc…aaf
    app/app-update.json b554d0e6…f17
  deploy/ 全目录（15 文件）哈希快照 diff -u 无差异 → 字节零变化：幂等 PASS
```

> 说明：`gen-manifests.mjs` 会 `writeFileSync` 三份清单、复制 APK、重生成 `index.html.gz`；本轮以**全目录哈希快照**证明写入内容与原文逐字节相同，故约束「不得修改 `deploy/`」在效果上成立。**PASS**

---

### 12.3 C. APK 结构与回归底线

**C1 签名**（`java -jar $BT/lib/apksigner.jar verify --verbose --print-certs`）：

```
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme: true
Number of signers: 1
Signer #1 certificate DN: CN=背语雁, O=Beiyuyan, C=CN
```

**PASS**（v1/v2 均 true、CN=背语雁）

**C2 badging**（`$BT/aapt2 dump badging`）：

```
package: name='com.beiyuyan.wenyan' versionCode='100' versionName='1.0.0'
sdkVersion:'21'   targetSdkVersion:'34'
uses-permission: name='android.permission.INTERNET'      ← 全输出仅此 1 条
application-label:'背语雁'
launchable-activity: name='com.beiyuyan.wenyan.MainActivity' label='背语雁'
5 档 application-icon（160/240/320/480/640）
```

**PASS**（有且仅有 `INTERNET` 一条权限）

**C3 结构 / 对齐 / 一致性**（Python `zipfile` + `$BT/zipalign -c 4`）：

```
ZIP testzip() = None   条目数 = 14
assets = ['assets/index.html','assets/tts-bridge.js','assets/update-config.js']
assets/index.html md5 = 2d4990d7d8fc98caacc1111e992b0c74 (505167 字节)
/workspace/背语雁.html md5 = 2d4990d7d8fc98caacc1111e992b0c74 → cmp 逐字节一致 True
classes.dex 前 8 字节 = b'dex\n035\x00' → 魔数 OK
5 档图标均为真实 PNG：48x48 / 72x72 / 96x96 / 144x144 / 192x192
zipalign -c 4: PASS
```

**PASS**

**C4 上一轮能力未回归**：

```
dex 字符串：TextToSpeech 4 / WenyanTTS 1 / __wenyanEnd 2 /
           loadDataWithBaseURL 1 / setOnUtteranceProgressListener 1 /
           update-config.js 1 / tts-bridge.js 1  —— 全部命中
node tests/verify-tts-bridge.mjs → RESULT: PASS 6 / FAIL 0，TTS_BRIDGE_PASS: YES
（6 组：存在性 / 转发 / 防重入 / cancel 隔离 / 异常推进 / 不覆盖原生 / 存储兜底）
```

**PASS**

**C5 注入顺序**（Python 复现 `MainActivity.loadPage()` 的 `replaceFirst("(?i)<head>", "<head>\n"+injection)`）：

```
原始 assets/index.html 内联 <script> 数 = 3，首个偏移(原始) = 560
<head> 偏移 = 55 ；<head> 结束偏移 = 61
注入块 __WENYAN_BOOTSTRAP__ 偏移 = 70
tts-bridge.js (WenyanTTS) 偏移 = 439
update-config.js (__UPDATE_BASE__) 偏移 = 5659
注入块最后一个 </script> 结束 = 5761
其后第一个原内联 <script> 偏移 = 5773
61 < 70 < 439 < 5659 < 5761 < 5773 → PASS
两个兼容层都在 <head> 之后、所有内联脚本之前；注入只发生在内存，assets/index.html 未被改写
```

**PASS**

---

### 12.4 D. 更新逻辑与离线降级

**D1 静态核对 `src/update.js`**（`tests/verify-release.mjs`，12 条全 PASS）：

```
启动延迟 2 秒静默检查一次（CHECK_DELAY_MS=2000 + autoCheckStarted 仅首次）
清单请求 5 秒超时、单次不重试（fetchResponse 单次 Promise + setTimeout）
product / packageName 双重校验
双通道并行（Promise.all([fetchManifest('version.json'), fetchManifest('app-update.json')])）
通道 B：apkVersionCode > APP_VERSION_CODE 或 APP_VERSION_CODE < minVersionCode 判定更新
        （usable 需 apkSize>0 且 apkSha256 为 64 位小写 hex）
通道 A：版本闸门（webVersionCode 更高 + passesVersionGate 正文含目标版本）
保留 localStorage（不 clear、仅删 WEB_READY_KEY 就绪标记）
听读播放中不整页替换、空闲后 location.reload
热更新后重新注入 bridge + update-config（__WENYAN_BOOTSTRAP__）
四态文案：检查中… / 发现新版本 vX / 已是最新版本 / 检查更新失败，请检查网络
失败静默降级（isSilent && status === 'failed' → return）、无 alert( / 无 confirm(
resolveFrom 是全模块唯一 new URL 派生工具，禁止字符串拼接
```

**PASS**

**D2 空 `UPDATE_BASE`**（`node:vm` 逻辑层 + CDP 网络层双证）：

```
pageHref=file:///android_asset/index.html / __UPDATE_BASE__="" → updateBases() = []
  → 完全跳过检查、零网络请求；useUpdateCheck 走 status:'skipped' 分支
__UPDATE_BASE__=undefined 同样返回 []
非空 base → updateBases() 恰好 1 个候选且保留 sharecode
CDP file:// 打开 /workspace/背语雁.html：http(s) 请求数 = 0，异常=0 console.error=0
```

**PASS**

**D3 查询串透传**（`node:vm` 复现 `resolveFrom`，4 场景全 PASS）：

```
场景1 base 带 ?sharecode=ABC → https://demo.example/version.json?sharecode=ABC   （保留）
       中文 APK 文件名 → %E8%83%8C%E8%AF%AD%E9%9B%81.apk（new URL 自动编码）
场景2 无凭据 base → https://demo.example/version.json   （search="" 不引入多余参数）
场景3 页面 ?sharecode=XYZ + 无凭据 base → …apk?sharecode=XYZ（从 pageHref 继承）
场景4 manifestUrl → https://host/version.json?sharecode=5VGJBNAHYV&v=1793993355380（v= 不覆盖凭据）
```

**PASS**（另见 A2 / A3 的线上 200 实证）

**D4 备份 / 恢复功能真实性**（工程师新增、官网与隐私页均宣传，必须核实非虚构）：

- 源码 `src/pagesExtra.jsx`：`exportBackup()`（第 238 行 `JSON.stringify(payload,null,2)`）、`restoreBackup()`（第 246–259 行校验 `app==="wenyan_recite"`）、按钮「导出为文本」「从文本恢复」与 `<textarea>`（第 403–408 行 `<h3>数据备份 / 恢复（纯文本 JSON，本地操作）</h3>`）。
- 成品：`/workspace/背语雁.html` 与 `deploy/app/index.html` 均含「导出」「导出备份」「导入恢复」。
- **CDP 线上实测**（打开 `/app/` 带凭据 → 点击「我的」Tab → 点击「导出为文本」）：

```
「导出为文本」按钮存在 = true；「从文本恢复」按钮存在 = true；textarea 存在 = true
「我的」页 h3 = [..., "数据备份 / 恢复（纯文本 JSON，本地操作）", "版本更新", "数据重置"]
点击导出后 textarea 解析 = {"app":"wenyan_recite",
  "keys":["app","version","exportedAt","progress","settings","practiceMode",
          "studyLog","studyWordsLog","wrongItems","listenCfg","mastered"],
  "length":623,"hasProgress":true,"hasSettings":true}
PASS（生成合法 JSON 且无 JS 异常）
```

**PASS**（功能真实存在，非虚构）

---

### 12.5 E. 静态扫描与零残留

**E1 旧名零残留**（范围：`deploy/**`、两个成品、APK 内 assets、`README.md`、`package.json`、`vite.config.js`、`scripts/`、`android/`、`index.html`；`docs/PRD.md` / `docs/QA报告.md` 按 §1.3 豁免）：

```
扫描磁盘文件 47 + APK assets 3
『背群英』+『文言群英』命中 = 0 （期望 0）
『背语雁』命中 = 137 （期望 >0）
旧名命中文件 = 无 → PASS
```

如实附注（不纳入交付面扫描范围的 `docs/` 现状）：`docs/PRD.md` 旧名 5 处 / `docs/QA报告.md` 39 处（§1.3 历史归档豁免，且本报告 §12 追加会新增若干旧名描述）、`docs/PRD-背语雁.md` 旧名 21 处 / 新名 61 处（**本轮规格文档**，§0.5 基线表、§1.1 决策、§1.4 迁移说明必须引用旧名描述改名影响面）。首轮扫描曾误把 `docs/` 整目录纳入范围得到 21 命中，**属测试脚本范围 Bug，已 `ROUTE: QA` 自修**。

**E2 `wordBank.js` 只改第 1 行注释**：

```
第 1 行 = '// 背语雁 —— 词库与特殊句式知识（纯数据，无依赖、无应用逻辑）'
工程师基线口径：awk 'f{print} /^export /{f=1; print}' src/data/wordBank.js | md5sum
  基线 a02d572b4f8861c766a05b774f136501
  当前 a02d572b4f8861c766a05b774f136501  → 逐字节未变 PASS
QA报告 §9 独立口径（[export const words, export const syntaxPatterns) 区间 sha256）：
  bytes=87337 sha256=5fa3fe936f3f349a79346d2ee9ef55a90495d09856750837a804322c1af69bb9
  → 与首轮基线 87337 / 5fa3fe93… 逐位一致 PASS
第 1 行之外旧名命中 = 0
```

> 首轮我用「原始字节切片 `b[idx:]`」算出 `8ff66fdd…` 与基线不符，查明是**哈希口径不同**（`awk` 逐行输出并会重复打印后续 `^export ` 行），非数据被改；改用工程师原命令后一致。**属测试脚本 Bug，已 `ROUTE: QA` 自修**。

**E3 官网零外链**：

```
deploy/index.html      googleapis=0 @import=0 example.com=0 外链src/href=0 全文http(s)://=0
deploy/privacy.html    googleapis=0 @import=0 example.com=0 外链src/href=0 全文http(s)://=0
deploy/site/index.html googleapis=0 @import=0 example.com=0 外链src/href=0 全文http(s)://=0
font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif （系统字体栈）
深浅色：html[data-theme="dark"] / prefers-color-scheme 相关 3 处
```

**PASS**

**E4 全仓 token / alert / 外部 fetch / 权限用途**：

```
扫描磁盘文件 57 + APK assets 3：ghp_ / github_pat_ token = 0；alert( = 0 → PASS
fetch( 调用仅两处：src/update.js:194（fetch(url, {cache:'no-store',…})，url 由 resolveFrom 派生，同源）
                   deploy/index.html:493（fetch(link, {cache:'no-store'})，link 由 manifestHref 派生，同源）
单文件成品 HTML 的 59 个 http(s):// 字面量全部是 sources[].url 纯文本出处（39 条）、
  www.w3.org 命名空间（18）、react.dev 错误提示（2）；外部 src/href 属性命中 = 0
AndroidManifest.xml 中 uses-permission 有且仅有 android.permission.INTERNET 一条
CDP 实测 /app/ 全部 http(s) 请求域仅 a2e936b326a1ae089.app.workbuddy.host
```

**PASS**

**E5 用户仓库零改动**（**无认证只读 GET，零 token、零写操作**）：

```
GET https://api.github.com/repos/xdbzys/gaokao-vocab/branches/gh-pages → HTTP 200
分支 = gh-pages
最新 commit sha = 588cece8a7618755bc7191e0ca15905e6a0cfdfb
期望             = 588cece8a7618755bc7191e0ca15905e6a0cfdfb → PASS（未改动）
```

**PASS**

---

### 12.6 路由判定与轮次

| 轮次 | 动作 | 结果 |
|---|---|---|
| Round 1 | 全量 A–E + 两个新脚本 | 发现 ① 脚本把 `Log.error` 误算进「0 JS 错误」② E1 误纳入 `docs/` ③ E2 md5 口径不一致 → 三项 **测试脚本 Bug，`ROUTE: QA` 自修**；并发现 `/app/` 冷启动 manifest 403 |
| Round 2 | 自修后回归，脚本强制冷启动（`fs.rmSync(profile)` + `Network.clearBrowserCookies`）使缺陷确定性复现 | `verify-release.mjs` **21/21 PASS**；`verify-release-browser.mjs` **15 断言 / 14 PASS / 1 FAIL** |

**唯一失败断言（源码缺陷）**：

```
[FAIL] [额外严格检查] /app/ 冷启动控制台无 403
       实际：403 https://a2e936b326a1ae089.app.workbuddy.host/app/manifest.webmanifest
       期望：带凭据首次打开 /app/ 时 PWA manifest 应 200、控制台无 403
```

**判定依据**：断言期望的是 PRD §3.1（`manifest.webmanifest` 为 PWA 站点文件/三要素）、§6「网址可公网打开 / `/app/` 可打开」以及本轮「凭据透传」核心约束的正确行为；实际输出 403。官网已用 `resolveFrom()` 对 `version.json` 与下载按钮透传 `sharecode`，证明该约束本应覆盖全部子资源。根因在交付物 `deploy/app/index.html` 的静态 `href="./manifest.webmanifest"`（及 `serviceWorker.register('./sw.js')`）——**断言正确、实现遗漏 → 源码 Bug**。

> ## `ROUTE: Engineer`
>
> 由主理人转交工程师，附具体失败断言与复现条件：
> 1. **复现**：全新浏览器 profile（无 `__wb_rsc` Cookie），首次打开 `https://a2e936b326a1ae089.app.workbuddy.host/app/?sharecode=5VGJBNAHYV`；`Network` 面板第 1 个 `manifest.webmanifest` 请求返回 403，2 条 `Log.error`；刷新后 0 个 403。官网同条件 0 个 4xx。
> 2. **源码位置**：`deploy/app/index.html`（由 `vite.config.js` / 构建产出）的 `<link rel="manifest" href="./manifest.webmanifest" />` 与 `navigator.serviceWorker.register('./sw.js')`。
> 3. **建议修复**：参考官网 `index.html` 的 `resolveFrom()`，在页面早期用 `new URL(rel, location.href)` 派生并继承 `location.search` 后**动态设置** manifest link 的 `href`（同理处理 SW 注册 URL），使静态子资源在冷启动首次导航即携带凭据；或由发布构建期把凭据写入这两个相对 href。修复后需重跑 `tests/verify-release-browser.mjs` 确认 15/15。
> 4. **影响面（供排期参考，非阻断）**：不影响 7 个 Tab、0 JS 异常、两个清单 fetch（全 200）、APK 更新检查、离线背诵主流程；刷新/Cookie 建立后自愈。仅首次访问的 PWA 安装元数据缺失。A1 中「带凭据直连 `/app/manifest.webmanifest` 200」不受影响。

**其余 A–E 全部 `PASS`**：无清单与 APK 不一致、无旧名残留、无多余权限、备份功能真实可用、用户仓库 commit 未变。

---

### 12.7 最终遗留事项清单

**已闭环（本轮验证通过）**

| # | 事项 | 证据 |
|---|---|---|
| 1 | 公网 10 路径带凭据 200；不带凭据 403，凭据必须透传 | §12.1 A1 |
| 2 | 三份清单线上=本地字节一致、相对路径派生全 200、零硬编码域名 | A2 |
| 3 | APK 内 `update-config.js` 注入完整网址，真机更新检查清单可达 | A3 |
| 4 | 官网渲染版本/发布日期/更新日志、0 JS 错误、控制台无 403；`/app/` 7 Tab | A4 |
| 5 | 清单 18/20/20 键、五处版本 1.0.0、`apkSize`/`apkSha256` 与本地及公网下载一致 | B1/B2 |
| 6 | `/app/` 副本按自身基准重写正确；`gen-manifests` 幂等；`DATA_PASS: YES` 16/40/124/8/5/39 | B3/B4 |
| 7 | v1/v2 签名有效、CN=背语雁、仅 `INTERNET` 一条权限、包名/label/版本/launchable 正确 | C1/C2 |
| 8 | assets 与成品逐字节一致、ZIP/对齐/dex/5 档 PNG、TTS 桥接 6 组全绿、注入偏移正确 | C3–C5 |
| 9 | 更新逻辑 21 断言、空 base 零请求、查询串透传 4 场景、备份/恢复可点击导出合法 JSON | D1–D4 |
| 10 | 交付面旧名 0 / 新名 137、wordBank 数据段哈希一致、零外链、零 token、零 alert、用户仓库 commit 未变 | E1–E5 |

**未闭环（本轮唯一，`ROUTE: Engineer`）**

| # | 事项 | 影响 | 状态 |
|---|---|---|---|
| 1 | `/app/` 全新浏览器冷启动首次导航的静态 `manifest.webmanifest` 请求 403（不带 `?sharecode=`） | 首次访问 PWA manifest 加载失败；7 Tab / JS / 清单 fetch / APK 更新均不受影响；刷新后自愈 | 待工程师修复，见 §12.6；**已知问题，不以「通过」表述** |

**环境限制未验证（如实标注，不伪装通过）**

| # | 事项 | 原因 | 替代证据 |
|---|---|---|---|
| 1 | 真机 / 模拟器实际安装与启动（`adb install`、图标启动、全屏窗口） | 本沙箱无 Android 真机 / 模拟器 / adb / `/dev/kvm` | v1/v2/v3 签名、badging、ZIP `testzip()`、`zipalign -c 4`、dex 魔数、5 档真实 PNG、launchable-activity（C1–C3） |
| 2 | 真机「我的 → 检查更新」按钮从 `检查中…` 到 `已是最新版本` 的实际交互 | 同上，无设备 | APK 内 base 读取 + `node:vm` 复现 `resolveFrom` 派生清单 URL + `curl` 200 + CDP 观测启动 2 秒后双清单 fetch 200（A3 / A4） |
| 3 | 朗读实际出声、中文 TTS 音色与 `UtteranceProgressListener` 真实时序 | 无 Android TTS 引擎与音频设备 | dex 内 TTS 字符串齐全 + `verify-tts-bridge.mjs` 6 组 `node:vm` 断言全绿 + 注入时机偏移（C4/C5） |
| 4 | 各定制 ROM 在 `file://` 下 `localStorage` 真实持久化 / `SecurityError` 触发条件 | 无设备 | 桥接脚本内存兜底 6 方法断言通过（C4） |

---

### 12.8 本轮新增 / 修改文件与约束遵守

| 文件 | 说明 |
|---|---|
| `tests/verify-release.mjs` | **新增**：D1 静态核对 + D2/D3 `node:vm` 复现，21 断言，全绿 `RELEASE_LOGIC_PASS` |
| `tests/verify-release-browser.mjs` | **新增**：CDP 线上实测（官网 / `/app/` / 二次导航 / 备份点击 / `file://` 零请求），强制冷启动确定性复现 manifest 403，15 断言 / 14 PASS / 1 FAIL |
| `docs/QA报告.md` | **追加 §12**；§1–§11 全部 1718 行未改动（追加前 `head -n 1718 | sha256sum = 472c3fd049bfed58cb82eecde617c1d65cab365dc41551842ca2c114d46d2ac1`） |

临时诊断文件（均在 `/tmp`，不构成交付物）：`/tmp/qa_urls.txt`、`/tmp/qa_derived_urls.txt`、`/tmp/qa_a3_urls.txt`、`/tmp/qa_b3_urls.txt`、`/tmp/qa_site_dom.html`、`/tmp/qa_app_dom.html`、`/tmp/online_*.json`、`/tmp/qa_download.apk`、`/tmp/qa_deploy_before.txt` / `after.txt`、`/tmp/qa_diag.mjs`、`/tmp/qa_cold.mjs`、`/tmp/qa_gh_branch.json`。

**未改动（约束遵守）**：应用源码、`/workspace/背语雁.apk`、`/workspace/背语雁.html`、`deploy/` 全部内容（B4 全目录哈希零变化为证）、`android/` 全部内容、`README.md`、`package.json`、`vite.config.js`、`index.html`、`src/data/wordBank.js`、`docs/PRD.md`、`docs/PRD-背语雁.md`、`scripts/`、`tests/` 下既有脚本。**未写入任何 GitHub token / 密钥**；对 GitHub **仅一次无认证只读 GET，零写操作**；**未执行 `publish.js`**。分享链接中的 `?sharecode=5VGJBNAHYV` 作为网址组成部分完整保留于命令与证据中，未作为私密凭据处理，也未写入任何密钥文件。

**§12 结论：背语雁 v1.0.0 发布后独立回归 —— A/B/C/D/E 用户验收项全部通过（公网 10 路径 200 + 403 对照、清单与 APK 哈希一致、签名与唯一 INTERNET 权限、Chrome 线上渲染、凭据透传三项证据、TTS 桥接与词库回归、用户仓库 commit 未变、备份功能真实可用）。独立回归额外发现 1 个非阻断源码缺陷：`/app/` 全新浏览器冷启动首次导航时静态 `manifest.webmanifest` 因未透传 `?sharecode=` 被宿主判 403（刷新后自愈），已给出完整复现链、源码位置与修复建议。最终 `ROUTE: Engineer`（1 次转交；另含 3 次 `ROUTE: QA` 测试脚本自修；用满 2 轮，无第 3 轮）。实机安装、真机检查更新按钮与朗读实际出声因沙箱无 Android 设备 / adb 标记为「未验证 + 原因」，已用签名、清单、ZIP、dex、对齐、注入偏移、公网 curl、`node:vm` URL 复现与无头 Chrome 等静态/线上证据坐实可安装性与更新可达性。**

---

## §13 冷启动凭据透传修复·线上回归（缺陷修复后精简回归 · 追加）

> QA：严过关　｜　全程简体中文　｜　**独立执行**：以下每项均由本轮自行跑命令取证，不复述工程师「本地严格档 403 模拟」结论或主理人回填结论。
>
> 被测公网网址（完整，含访问凭据）：`https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV`（不带凭据返回 403）
> **范围**：按主理人指令，本轮为**缺陷修复后的线上精简回归**，只验本轮修复与影响面，**不重做 §12 全量考据**（APK 签名 / badging、词库计数、TTS 桥接、用户仓库 GET 等沿用 §12 结论）。
>
> **结论速览**：§12 唯一 `ROUTE: Engineer` 缺陷 **已闭环** —— 全新 user-data-dir 冷启动下 `/app/` 静态 manifest 403 消失；线上四页冷启动 4xx / Log.error 全 0；本轮修复未引入回归。最终 **`ROUTE: NoOne`**。
> **轮次**：Round 1 全绿（15/15 + 15/15 + 四页 0/0 + 静态全 0），无需进入 Round 2；**1 轮结束，未超 2 轮上限**。

### 13.0 环境、工具、方法与约束

| 项 | 值 |
|---|---|
| 工具链 | Node v22.13.1（全局 `WebSocket` / `fetch`）、`/usr/bin/chromium`（Google Chrome 144.0.7559.132）、`curl`、Python 3.11、`gzip` / `md5sum` / `sha256sum` / `cmp` |
| 线上证据 | CDP（`Network.responseReceived` / `Network.requestWillBeSent` / `Log.entryAdded` / `Runtime.exceptionThrown` / `Runtime.consoleAPICalled`）、`curl` 状态码与响应头、`cmp -s` 逐字节比对 |
| 复用脚本 | `tests/verify-release-browser.mjs`（§12 交付版，**本轮 0 行改动**） |
| 本轮新增 | `tests/verify-coldstart-pages.mjs`（A.2 / A.3）、`tests/verify-no-regression.mjs`（B.1 / B.2）；临时诊断 `/tmp/qa13-probe.mjs`（非交付物） |
| 约束 | 只改 `tests/` 与本报告（追加）；未改应用源码、APK、成品 HTML、清单、`deploy/`、`README.md`、`docs/PRD-背语雁.md`、`android/`；未执行 `publish.js` / `build-apk.sh` / `gen-manifests.mjs` / `npm run build`；未对 GitHub 做任何写操作（本轮连只读 GET 都未做）；未写入任何 token / 密钥 |

**探活命令**：

```bash
which node chromium curl python3; node -v; /usr/bin/chromium --version
curl -sS -o /dev/null -w 'GET /?sharecode=5VGJBNAHYV  -> HTTP %{http_code} size=%{size_download}\n' --max-time 25 'https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV'
curl -sS -o /dev/null -w 'GET /app/?sharecode=5VGJBNAHYV -> HTTP %{http_code} size=%{size_download}\n' --max-time 25 'https://a2e936b326a1ae089.app.workbuddy.host/app/?sharecode=5VGJBNAHYV'
curl -sS -o /dev/null -w 'GET / (no cred)            -> HTTP %{http_code}\n' --max-time 25 'https://a2e936b326a1ae089.app.workbuddy.host/'
```

**实际输出**：

```
/root/.nvm/versions/node/v22.13.1/bin/node
/usr/bin/chromium
/usr/bin/curl
/root/.pyenv/shims/python3
v22.13.1
Google Chrome 144.0.7559.132
GET /?sharecode=5VGJBNAHYV  -> HTTP 200 size=29525
GET /app/?sharecode=5VGJBNAHYV -> HTTP 200 size=445948
GET / (no cred)            -> HTTP 403
```

**结论**：宿主鉴权逐请求生效、无凭据即 403，凭据必须透传；环境具备 CDP 冷启动实测条件，A 项可确定性验证（非「未验证」）。

---

### 13.1 A. 线上冷启动复测（本轮判定核心）

#### A.1 复用 15 断言脚本，全新 user-data-dir 冷启动重跑

**命令**：

```bash
cd /workspace/wenyan-recite && node tests/verify-release-browser.mjs 2>&1 | tee /tmp/qa13-a1.log
```

脚本第 87 行 `fs.rmSync('/tmp/qa-release-cdp-profile')` 强制全新 profile；第 188 行 `Network.clearBrowserCookies` 后导航 `/app/`，确定性复现冷启动竞态。

**实际输出 —— 15 项断言逐项结果（§12 → §13 对照）**：

| # | 断言 | §12 | §13 |
|---|---|---|---|
| 1 | 官网渲染当前版本 v1.0.0 | PASS | **PASS** |
| 2 | 官网渲染发布日期 2026-11-07 | PASS | **PASS** |
| 3 | 官网更新日志已渲染（>=6 行且首行 v1.0.0） | PASS | **PASS** |
| 4 | 官网可见文本无「加载中/暂不可用」占位 | PASS | **PASS** |
| 5 | 官网下载按钮 href 透传 sharecode | PASS | **PASS** |
| 6 | 官网 0 JS 未捕获异常 / 0 console.error / 0 Log.error | PASS | **PASS** |
| 7 | 官网控制台无 403 | PASS | **PASS** |
| 8 | /app/ 渲染 7 个 Tab | PASS | **PASS** |
| 9 | /app/ 0 JS 错误（未捕获异常 + console.error） | PASS | **PASS** |
| 10 | **[额外严格检查] /app/ 冷启动控制台无 403** | **FAIL** | **PASS ← 本轮判定核心** |
| 11 | 「我的」页渲染导出/导入按钮与 textarea | PASS | **PASS** |
| 12 | 点击「导出为文本」生成合法 JSON 备份且无 JS 异常 | PASS | **PASS** |
| 13 | /app/ 二次导航 0 个 403 | PASS | **PASS** |
| 14 | file:// 下 __UPDATE_BASE__ 为空（未注入 update-config.js） | PASS | **PASS** |
| 15 | 空 base 下完全跳过检查、零 http(s) 网络请求 | PASS | **PASS** |

关键原始输出：

```
=== A4-2 /app/ 网页版（带凭据）===
  （已 Network.clearBrowserCookies，模拟全新浏览器冷启动）
  tabLabel 数量 = 7 → 背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的
  异常=0 console.error=0 Log.error=0 HTTP>=400=0
  [PASS] /app/ 渲染 7 个 Tab
  [PASS] /app/ 0 JS 错误（未捕获异常 + console.error） — 异常=0 console.error=0
  [额外严格检查] Log.error=0（资源加载错误，非 JS 错误）；HTTP>=400=0
  [PASS] [额外严格检查] /app/ 冷启动控制台无 403 — HTTP>=400 共 0 条
=== A4-3 /app/ 二次导航复测 ===
  HTTP>=400 = 0，其中 403 = 0
=== D2 空 __UPDATE_BASE__（file:// 单文件成品）===
  window.__UPDATE_BASE__ = (undefined)；http(s) 请求数 = 0
=== 汇总 ===
总断言 15 / PASS 15 / FAIL 0
RELEASE_BROWSER_PASS
```

官网侧：`versionLine = 当前版本 v1.0.0 · Android 5.0+ · 约 0.2 MB · 发布于 2026-11-07`、`releaseLine = 发布日期 2026-11-07 · …`、`更新日志行数 = 6`、`downloadBtn.href = …/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=5VGJBNAHYV&v=…`、`异常=0 console.error=0 Log.error=0 HTTP>=400=0`。

**结论**：§12 唯一 FAIL（第 10 项）已转 **PASS**；`/app/` 冷启动 **4xx=0 / Log.error=0 / 0 JS 错误**；官网渲染、二次导航、备份导出、file:// 零请求均保持 PASS。**15/15 PASS**。

**断言写法逐行复核（是否需 `ROUTE: QA` 自修）**：

- 第 199–203 行：`/app/`「0 JS 错误」断言只检查 `stats.exceptions + stats.consoleErrors`；`Log.error` 已在 §12 第 1 轮自修中剥离，改由第 205–206 行单列打印。口径正确，**不存在把非 JS 的 Log.error 误算为 JS 错误**。
- 第 176–178 行：官网断言名为「官网 0 JS 未捕获异常 / 0 console.error / 0 Log.error」，名称中**并列列明 Log.error**，属明确的「三项全 0」检查，不是误算；且本轮实测三项均为 0。
- 第 209–211 行：本轮判定核心 `[额外严格检查] /app/ 冷启动控制台无 403` 只筛 `stats.httpErrors` 中以 `403` 开头的项，与 Log.error 完全解耦，断言正确。

→ **结论：15 项断言写法均正确，本轮无需 `ROUTE: QA` 自修，改 0 行**。`tests/verify-release-browser.mjs` sha256 仍为 `bb9c695fca105045fcbf42c0229079e2b966d12c675b7cc410159368b1da4c96`（与 §12 交付版一致，未改动）。

#### A.2 四页分别全新 user-data-dir 冷启动

**命令**：

```bash
cd /workspace/wenyan-recite && node tests/verify-coldstart-pages.mjs 2>&1 | tee /tmp/qa13-a2.log
```

脚本为 `/`、`/privacy.html`、`/site/`、`/app/` 各建**独立 profile**（`/tmp/qa13-cold-<key>`，启动前 `rmSync`）、**独立 Chrome 进程**、**独立端口 9420–9423**；CDP 在 `Page.navigate` 前 enable `Network / Log / Runtime / Page`，逐页收集 `Network.responseReceived`（status≥400）与 `Log.entryAdded`（level=error），每页等待 10 秒。带凭据网址均为 `…?sharecode=5VGJBNAHYV`。

**实际输出（汇总表）**：

```
=== A.2 汇总表（每页均为全新 user-data-dir 冷启动）===
  页面                        4xx   Log.error   JS异常   console.error   不带凭据请求
  官网 /                       0           0        0               0              0
  隐私页 /privacy.html          0           0        0               0              0
  跳转页 /site/                 0           0        0               0              0
  网页版 /app/                  0           0        0               0              1

  >>> 真实宿主下 /app/ 冷启动 403 是否消失：是（0 个 4xx / 0 个 403）
  COLDSTART_DONE
```

逐页计数（原始输出）：

```
[1/4] 官网 /                Network 请求总数=3   4xx=0   Log.error=0   JS异常=0   console.error=0   不带凭据请求=0
[2/4] 隐私页 /privacy.html   Network 请求总数=2   4xx=0   Log.error=0   JS异常=0   console.error=0   不带凭据请求=0
[3/4] 跳转页 /site/          Network 请求总数=4   4xx=0   Log.error=0   JS异常=0   console.error=0   不带凭据请求=0
[4/4] 网页版 /app/           Network 请求总数=7   4xx=0   Log.error=0   JS异常=0   console.error=0   不带凭据请求=1
     -> initiator=other https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg
  [PWA/7Tab] link[rel=manifest].href = https://a2e936b326a1ae089.app.workbuddy.host/app/manifest.webmanifest?sharecode=5VGJBNAHYV
  [PWA/7Tab] fetch(manifest): status=200 name="背语雁" short_name="背语雁" icons=3 error=null
  [PWA/7Tab] .tabbar button=7 | SW registrations=1 | controller=true
  [PWA/7Tab] 7 Tab 文案 = 背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的
```

**明确回答**：**真实宿主下 `/app/` 那 1 个 403 已消失**。四页独立冷启动 `4xx = 0`、`Log.entryAdded error = 0`；官网 / 隐私 / 跳转同为 0。工程师本地「严格档 403 模拟（无 Cookie 兜底）」余留的 1 个 403 在真实宿主**不复现**。

#### A.3 仍存在的 1 个不带凭据请求：定位、是否阻断、是否需再修

A.2 显示 `/app/` 仍有 **1 个不带 URL 凭据**的请求，正是工程师归因的「浏览器解析 manifest 图标时的自发探测」。虽 403 已消失，按「不含糊带过、不把非阻断项说成全绿」要求完整定位。

**命令**（专项诊断 `/tmp/qa13-probe.mjs` + curl 三档对照）：

```bash
cd /workspace/wenyan-recite && node /tmp/qa13-probe.mjs 2>&1 | tee /tmp/qa13-probe.log

curl -sS -o /dev/null -w 'GET /app/icon.svg (不带凭据) -> HTTP %{http_code}\n' 'https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg'
curl -sS -o /dev/null -w 'GET /app/icon.svg?sharecode=5VGJBNAHYV -> HTTP %{http_code}\n' 'https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg?sharecode=5VGJBNAHYV'
curl -sS -D - -o /dev/null 'https://a2e936b326a1ae089.app.workbuddy.host/app/?sharecode=5VGJBNAHYV' | grep -iE '^(HTTP/|set-cookie:)'
curl -sS -c /tmp/qa13-cookiejar.txt -o /dev/null 'https://a2e936b326a1ae089.app.workbuddy.host/app/?sharecode=5VGJBNAHYV'
curl -sS -b /tmp/qa13-cookiejar.txt -o /dev/null -w 'GET /app/icon.svg (仅 Cookie) -> HTTP %{http_code}\n' 'https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg'
```

**实际输出**：

```
--- 全部 Network.responseReceived ---
  200 带凭据=true  sw=false initiator=other  .../app/?sharecode=5VGJBNAHYV
  200 带凭据=true  sw=false initiator=other  .../app/icon.svg?sharecode=5VGJBNAHYV
  200 带凭据=true  sw=false initiator=other  .../app/manifest.webmanifest?sharecode=5VGJBNAHYV
  200 带凭据=false sw=false initiator=other  .../app/icon.svg          ← 工程师归因的那一条
  200 带凭据=true  sw=true  initiator=script .../app/app-update.json?sharecode=…&v=…
  200 带凭据=true  sw=true  initiator=script .../version.json?sharecode=…&v=…
--- responseReceivedExtraInfo 中 set-cookie 出现次数 = 2 ---
  __wb_rsc=<已脱敏>; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None
--- 不带 sharecode 的请求及其状态 ---
  200 https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg
      initiator=other fromServiceWorker=false
```

```
GET /app/icon.svg (不带凭据)                     -> HTTP 403 size=2988
GET /app/icon.svg?sharecode=5VGJBNAHYV (带凭据)  -> HTTP 200 size=1027
HTTP/2 200
set-cookie: __wb_rsc=<已脱敏>; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None
GET /app/icon.svg (仅 Cookie，无 URL 凭据)       -> HTTP 200 size=1027
```

**定位与判定（明确、不含糊）**：

| 维度 | 实测结论 |
|---|---|
| 请求 URL | `https://a2e936b326a1ae089.app.workbuddy.host/app/icon.svg`（无 `?sharecode=`） |
| 发起方 | `initiator=other`、`fromServiceWorker=false` —— 浏览器解析 manifest / 图标时的**自发探测**，非 JS 发起、与 SW 无关，与工程师归因一致 |
| 线上状态码 | **200**（该次冷启动全部 6 条 `responseReceived` 均 200；A.2 统计 7 条请求 0 个 4xx） |
| 为何线上不 403 | 主文档 `/app/?sharecode=5VGJBNAHYV` 响应下发 `__wb_rsc` Cookie（`Max-Age=2592000`，30 天），后续不带 URL 凭据的请求靠 Cookie 兜底通过。curl 三档对照：无凭据无 Cookie → **403** / 仅 Cookie → **200** / URL 带凭据 → **200**。工程师本地「严格档」正是屏蔽了 Cookie 兜底，故余 1 个 403；**真实宿主无此约束** |
| 是否影响 7 Tab | **不影响**：`.tabbar button = 7`、7 文案齐全、0 JS 异常 / 0 console.error |
| 是否影响 PWA 安装元数据 | **不影响**：`link[rel=manifest].href` 带 `?sharecode=5VGJBNAHYV`，`fetch` 返回 **200**、`name=背语雁`、`icons=3`；SW `registrations=1`、`controller=true`。§12「首次访问 PWA name/icons 元数据缺失」已消除 |
| 双清单 fetch | `version.json` / `app/app-update.json` 均 `200`、带凭据、`sw=true`（由 SW 预缓存透传），不受影响 |
| **是否阻断** | **非阻断**。403 本身已消失；该自发探测线上 200，不影响 7 Tab、PWA 安装元数据、双清单 fetch 与 APK 更新通道 |
| **是否需再修** | **不需要再修**。该请求是浏览器 `initiator=other` 自发行为，非应用代码可完全消除；本轮修复已让所有由页面主动发起的静态资源（3 个动态 link + SW 注册 + 6 项预缓存）全部带凭据，且真实宿主 Cookie 兜底对自发探测生效。若未来在「无 Cookie 兜底」的宿主部署，此请求会 403（非阻断，仅图标探测），已在 §13.4 单列 |

---

### 13.2 B. 无回归验证

#### B.1 官网渲染 / 7 Tab / 深浅色切换

**命令**：

```bash
cd /workspace/wenyan-recite && node tests/verify-no-regression.mjs 2>&1 | tee /tmp/qa13-b.log
```

**实际输出（B.1 段）**：

```
=== B.1-1 官网（带凭据）渲染 ===
  versionLine     = 当前版本 v1.0.0 · Android 5.0+ · 约 0.2 MB · 发布于 2026-11-07
  releaseLine     = 发布日期 2026-11-07 · 最低系统 Android 5.0+ · 包名 com.beiyuyan.wenyan
  更新日志行数     = 6，首行 = v1.0.0 首发：更名背语雁、官网上线、双通道更新
  downloadBtn.href= https://a2e936b326a1ae089.app.workbuddy.host/%E8%83%8C%E8%AF%AD%E9%9B%81.apk?sharecode=5VGJBNAHYV&v=1793998736680
  [PASS] 官网版本号「当前版本 v1.0.0」渲染正常
  [PASS] 官网发布日期渲染正常
  [PASS] 官网更新日志渲染正常（>=6 行且首行 v1.0.0）
  [PASS] 官网无「加载中/暂不可用」占位
  [PASS] 官网下载按钮 href 带凭据
  [PASS] 官网 0 JS 异常 / 0 console.error — 异常=0 console.error=0
=== B.1-2 /app/（带凭据）7 Tab / 0 JS 异常 ===
  .tabbar button  = 7
  7 Tab 文案      = 背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的
  [PASS] /app/ .tabbar button = 7
  [PASS] /app/ 7 个 Tab 文案齐全
  [PASS] /app/ 0 JS 异常 / 0 console.error — 异常=0 console.error=0
=== B.1-3 深浅色切换 ===
  切换按钮存在 = true；切换前 data-theme = light
  点击结果 = {"ok":true}；切换后 data-theme = dark
  [PASS] 深浅色按钮存在且点击生效（data-theme 改变） — light -> dark
  [PASS] 深浅色切换 0 JS 异常 / 0 console.error — 异常=0 console.error=0
```

**结论**：版本号 / 发布日期 / 更新日志渲染正常、下载按钮 href 带凭据；`/app/` `.tabbar button = 7`、7 文案齐全、0 JS 异常；点击 `button[title="切换深浅色"]` 后 `data-theme: light -> dark` 且 0 报错。**6 + 3 + 2 = 11 项全 PASS**。

#### B.2 `file:///workspace/背语雁.html` 单文件版

**命令**：同上脚本 B.2 段（同一 CDP 会话导航至 `file:///workspace/背语雁.html`）。

**实际输出**：

```
=== B.2 file:///workspace/背语雁.html 单文件版 ===
  外部 http(s) 请求数 = 0
  7 Tab 文案 = 背诵 / 听读 / 词库 / 错词本 / 句式 / 出处 / 我的
  serviceWorker 类型 = object | registrations = -1 | controller = null
  __UPDATE_BASE__ = (undefined) | document.title = 背语雁
  JS 异常=0 console.error=0
  [PASS] file:// 单文件版外部 http(s) 请求 = 0 — 请求数=0
  [PASS] file:// 单文件版 SW 未注册（registrations=0 或不可用 / 无 controller）
  [PASS] file:// 单文件版 7 Tab 正常
  [PASS] file:// 单文件版 0 JS 异常 / 0 console.error
=== B 汇总 ===
总断言 15 / PASS 15 / FAIL 0
NOREGRESS_PASS
```

**结论**：外部 http(s) 请求 **0**、SW **未注册**（`file://` 下 `getRegistrations()` 抛错被捕获为 `-1`、`controller=null`，判定成立）、7 Tab 正常、0 JS 异常。**B 段合计 15/15 PASS**。

#### B.3 静态扫描

**命令**（Python 精确字符串计数 + `grep`）：

```bash
cd /workspace/wenyan-recite
python3 - <<'PY'
s=open('deploy/app/index.html',encoding='utf-8').read()
for t in ['href="./manifest.webmanifest"','href="./icon.svg"','href="./icon-192.png"',"register('./sw.js')"]:
    print(t,'->',s.count(t))
boot=s.split('<script>')[1].split('</script>')[0]   # 仅取 <head> 最前的内联 bootstrap 段
print("bootstrap createElement('link') =",boot.count("createElement('link')"))
print('bootstrap resolveFrom =',boot.count('resolveFrom'),'addLink =',boot.count('addLink('))
print("SW register(resolveFrom('./sw.js')) =",boot.count("serviceWorker.register(resolveFrom('./sw.js'))"))
PY
grep -nE 'precacheUrl|PRECACHE_URLS|addAll' deploy/app/sw.js
for f in deploy/index.html deploy/privacy.html deploy/site/index.html; do
  printf '%s inheritSiteLinks=%s resolveFrom=%s\n' "$f" "$(grep -c inheritSiteLinks $f)" "$(grep -c resolveFrom $f)"; done
```

**实际输出**：

```
'href="./manifest.webmanifest"'            -> 0
'href="./icon.svg"'                        -> 0
'href="./icon-192.png"'                    -> 0
"register('./sw.js')"                      -> 0
bootstrap 段字节 = 1714
bootstrap createElement('link') = 1 ；addLink 调用 = 4 ；resolveFrom = 6
serviceWorker.register(resolveFrom('./sw.js')) = 1
sw.js:12 PRECACHE_URLS / 36 precacheUrl / 53 cache.addAll(PRECACHE_URLS.map(precacheUrl)) ；precacheUrl 出现次数 = 2
deploy/index.html            inheritSiteLinks=2 resolveFrom=7
deploy/privacy.html          inheritSiteLinks=2 resolveFrom=3
deploy/site/index.html       inheritSiteLinks=2 resolveFrom=4
```

**结论**：4 个静态字面量 **0 命中**；`<head>` 最前 bootstrap 段动态 `createElement('link') = 1`、3 处 `addLink(...)` 调用、`resolveFrom` 派生、SW 注册同步透传均存在；`sw.js` 的 `precacheUrl` 存在（`cache.addAll(PRECACHE_URLS.map(precacheUrl))`）；官网 / 隐私 / 跳转页 `inheritSiteLinks` 均存在。**PASS**。
（附注：全文计数 `createElement('link') = 8`、`resolveFrom = 6` 是因为 `<head>` 内联了整份 React bundle；主理人「动态 createElement('link') = 1」的口径对应 bootstrap 首段，本轮已精确复核一致。）

#### B.4 一致性（cmp -s / md5 / sha256）

**命令**：

```bash
cd /workspace/wenyan-recite
md5sum /workspace/背语雁.html /workspace/背语雁.apk
sha256sum deploy/version.json deploy/app-update.json deploy/app/app-update.json deploy/app/manifest.webmanifest deploy/背语雁.apk
cmp -s /workspace/背语雁.apk deploy/背语雁.apk && echo "apk 一致"
cmp -s /workspace/背语雁.html deploy/背语雁.html && echo "html 一致"
gzip -dc deploy/app/index.html.gz | md5sum; md5sum deploy/app/index.html
curl -sS '…/app/?sharecode=5VGJBNAHYV' | md5sum
for rel in version.json app-update.json app/app-update.json app/manifest.webmanifest; do
  curl -sS "…/${rel}?sharecode=5VGJBNAHYV" -o /tmp/qa13-online.bin
  cmp -s /tmp/qa13-online.bin "deploy/${rel}" && echo "  ${rel} 线上==deploy 一致"; done
curl -sS '…/version.json?sharecode=5VGJBNAHYV' -o /tmp/qa13-version-online.json  # 再与 sha256sum 比对
```

**实际输出与结论**：

| 项 | 实际输出 | 与 §12 记录 | 结论 |
|---|---|---|---|
| `/workspace/背语雁.html` md5 | `2d4990d7d8fc98caacc1111e992b0c74` | 基线同值 | **零改动** |
| `/workspace/背语雁.apk` md5 | `a99a41fe81c43be3e8dce0fdf637e139` | 基线同值 | **零改动** |
| 三份清单 sha256 | `19220def…b61` / `67dfafdc…aaf` / `b554d0e6…f17` | §12 B4 逐位同值 | **零改动** |
| `deploy/app/manifest.webmanifest` sha256 | `3a24694890b5d5e3d7025314cb065604223c615fede406bb45ccedd311ac2f82`（796 字节） | §12 A1 size=796；线上副本 `cmp -s` 一致 | **零改动** |
| `deploy/背语雁.apk` sha256 | `ff2a466614f23a9b1ffae583f318fd205842fad699b6f3e05b9df0207ae5cae1` | §12 B2 同值；与 workspace APK `cmp -s` 一致 | **零改动** |
| 线上三份清单 + manifest | version 1278 / app-update 1701 / app/app-update 1690 / manifest 796 字节，四个 `cmp -s` 全部「线上 == deploy 逐字节一致」 | — | **PASS** |
| 成品 HTML 与 deploy 副本 | `背语雁.html == deploy/背语雁.html : 一致` | — | **PASS** |
| gz / deploy HTML / 线上 HTML md5 | `c158206e8d668adb8d391ca4acceb796` / 同 / 同；`gzip -dc` 与线上 `cmp -s` 一致 | 主理人回填值同 | **PASS** |
| 公网 `version.json` | `apkSize=230383`、`apkSha256=ff2a466614f23a9b…ae1`（完整 `ff2a466614f23a9b1ffae583f318fd205842fad699b6f3e05b9df0207ae5cae1`） | `sha256sum /workspace/背语雁.apk` 同值、`stat` 230383、与 `deploy/version.json` 逐字节一致 | **PASS** |

**结论**：两个成品、三份清单、`deploy/app/manifest.webmanifest`、`deploy/背语雁.apk` 与 §12 记录**逐位一致（零改动）**；公网 `version.json` 的 `apkSize` / `apkSha256` 与本地 `sha256sum` 一致；gz 解压与线上主文档字节一致。**PASS**。

#### B.5 改名零残留

**命令**（Python 交付面扫描 + 正则）：

```bash
cd /workspace/wenyan-recite
python3 - <<'PY'
# 范围：deploy/**、两个成品、APK assets、README.md、package.json、vite.config.js、
#       index.html、scripts/**、src/**、android/**（docs/ 历史归档按 §12 E1 豁免）
# 统计 背群英/文言群英、ghp_/github_pat_ token 形态、alert(、外部 src/href
PY
grep -c 'ghp_' docs/QA报告.md   # 仅如实标注描述性字面
```

**实际输出**：

```
交付面扫描文本文件数 = 60
『背群英』+『文言群英』命中 = 0 （期望 0）
『背语雁』命中 = 150 （期望 >0）
ghp_/github_pat_ token = 0 （期望 0）| alert( = 0 （期望 0）
deploy/index.html            外部 src/href 命中 = 0 []
deploy/privacy.html          外部 src/href 命中 = 0 []
deploy/site/index.html       外部 src/href 命中 = 0 []
全仓符合 token 形态（ghp_ 后跟 >=10 位字母数字）的命中 = 0 []
docs/QA报告.md 含 "ghp_" 字面次数 = 16（描述性文字，非密钥）
docs/QA报告.md:22  「…`ghp_`/外部 `src`/`href` 全部 **0**」
docs/QA报告.md:286 「| `ghp_` token | 0 | 0 | PASS（未写入任何令牌/密钥）」
docs/QA报告.md:642 「| `ghp_` token | 0 | **0** | **0** | PASS」
docs/QA报告.md:1198「#### 10.4.2 交付文件 `ghp_` token 扫描」
```

**结论**：发布产物中旧名 **0** 命中；全仓 **0** 个符合 token 形态的 `ghp_` / `github_pat_`（`docs/QA报告.md` 的 16 处为「零 token」描述性字面，非密钥，按 §12 E1 口径不纳入交付面断言）；`alert( = 0`；官网 / 隐私 / 跳转页外部 `http(s)://` 的 `src` / `href` **0**。**PASS**。

---

### 13.3 C. 路由判定与轮次

| 轮次 | 动作 | 结果 |
|---|---|---|
| Round 1 | A.1 复用 15 断言（全新 profile） + A.2 四页独立冷启动 + A.3 定位 + B.1–B.5 全量无回归 | 全部通过，无失败断言、无脚本 Bug |
| Round 2 | **未进入**（无失败项需回归） | — |

**`ROUTE: NoOne`**

- 源码 Bug：**无**。§12 唯一失败断言（`/app/` 冷启动静态 manifest 403）在线上真实宿主已消除，15/15 PASS。
- 测试脚本 Bug：**无**。逐行复核 15 项断言写法（见 A.1），特别是 `Log.error` 口径，均正确；本轮 **0 行改动**，无需 `ROUTE: QA` 自修。
- 全部通过：**是**。故 `NoOne`。

**§12 那项 `ROUTE: Engineer` 是否闭环 → 已闭环。** 依据：① A.1 第 10 项断言由 FAIL 转 PASS；② A.2 四页独立冷启动 `4xx=0 / Log.error=0`，明确回答「403 消失」；③ 修复面静态证据齐全（4 个静态字面量 0 命中、bootstrap 动态 link / `resolveFrom` / SW 透传 / `precacheUrl` / `inheritSiteLinks` 均在）；④ PWA 安装元数据实测完整（`fetch(manifest)` 200、`name=背语雁`、`icons=3`、SW 注册且 controller 生效）；⑤ 无回归（B 15/15 + 静态全 0 + 成品/清单零改动）。

---

### 13.4 最终遗留事项清单

**已闭环（本轮验证通过）**

| # | 事项 | 证据 |
|---|---|---|
| 1 | **§12 `ROUTE: Engineer`：`/app/` 冷启动静态 manifest link 未透传凭据 → 403 / PWA 元数据缺失** | A.1 第 10 项 FAIL→PASS；A.2 四页 0 个 4xx；A.3 `fetch(manifest)` 200 / name / icons=3 |
| 2 | 3 个静态 `<link>` → `<head>` 最前内联脚本动态创建（带凭据）+ SW 注册透传 | B.3 四个字面量 0 命中、bootstrap `createElement('link')=1`、`register(resolveFrom('./sw.js'))=1` |
| 3 | SW 6 项预缓存带凭据、`index.html.gz` 重新压缩与 HTML 一致 | B.3 `precacheUrl` / `cache.addAll`；B.4 gz 解压 md5 = 线上 HTML md5 = `c158206e…` |
| 4 | 官网 / 隐私 / 跳转页站内相对链接透传 | B.3 三页 `inheritSiteLinks` 均存在；A.2 三页冷启动 0 个 4xx |
| 5 | 官网渲染 / 下载 href / 7 Tab / 深浅色 / file:// 零请求 / SW 未注册 | B.1 / B.2，15/15 PASS |
| 6 | 成品、三份清单、manifest、deploy APK 零改动；`version.json` 与本地 sha 一致 | B.4 逐位一致 |
| 7 | 改名零残留、零 token、零 alert、官网零外链 | B.5 全 0 |

**环境限制 / 非阻断（如实单列，不隐藏）**

| # | 事项 | 依据与判定 |
|---|---|---|
| 1 | **`/app/` 冷启动仍有 1 个不带 URL 凭据的 `…/app/icon.svg` 自发探测** | `initiator=other`、`fromServiceWorker=false`，浏览器解析 manifest/icons 时自发发出，**线上 200**（主文档下发 `__wb_rsc` Cookie 兜底）；A.2 统计 `4xx=0`、`Log.error=0`。curl 三档对照证明：仅在「无 Cookie 兜底」的严格模拟下该请求才 403 —— 这正是工程师本地余 1 个 403 的来源，**真实宿主不复现**。**非阻断**：不影响 7 Tab、PWA 安装元数据、双清单 fetch、APK 更新通道；**不需要再修**（浏览器自发行为，非应用代码可消除）。按主理人要求单列此事实。 |
| 2 | 真机 / 模拟器实际安装与启动、真机「检查更新」交互、朗读实际出声、各 ROM `file://` localStorage 持久化 | 本沙箱无 Android 真机 / 模拟器 / adb / 音频设备；沿用 §12.7 的「未验证 + 原因」标注与替代证据（签名、badging、ZIP、dex、TTS 桥接、CDP），本轮精简回归不重做 |
| 3 | §12 全量考据（APK 签名 / 词库计数 / 用户仓库 GET 等） | 按主理人指令本轮不重做，沿用 §12 结论；本轮只验修复与影响面 |

---

### 13.5 本轮新增 / 修改文件与约束遵守

| 文件 | 说明 |
|---|---|
| `tests/verify-coldstart-pages.mjs` | **新增**：A.2 / A.3 四页分别全新 user-data-dir 冷启动（独立 profile / 进程 / 端口），CDP 精确计数 4xx 与 Log.error，含 PWA 元数据与 7 Tab 核实 |
| `tests/verify-no-regression.mjs` | **新增**：B.1 / B.2 官网渲染、`.tabbar button`、深浅色切换、`file://` 单文件版零请求 / SW 未注册 / 7 Tab，15 断言全绿 |
| `tests/verify-release-browser.mjs` | **未改动**（sha256 `bb9c695f…` 与 §12 交付版一致）；逐行复核断言写法正确，无需 `ROUTE: QA` 自修 |
| `docs/QA报告.md` | **追加 §13**；§1–§12 共 2219 行未改动（追加前整文件 sha256 = `c33f52a24c30529f2af410be73ba88cabbe72036d0c7ab4ac51b3fd0917ecc74`，追加后 `head -n 2219` 哈希应同为上述值） |

临时诊断 / 日志文件（均在 `/tmp`，不构成交付物）：`/tmp/qa13-probe.mjs`、`/tmp/qa13-a1.log`、`/tmp/qa13-a2.log`、`/tmp/qa13-b.log`、`/tmp/qa13-probe.log`、`/tmp/qa13-version-online.json`、`/tmp/qa13-cookiejar.txt`、`/tmp/qa13-online.bin`。

**未改动（约束遵守）**：应用源码、`/workspace/背语雁.apk`、`/workspace/背语雁.html`、三份清单、`deploy/app/manifest.webmanifest`、`deploy/` 全部内容、`android/`、`README.md`、`docs/PRD-背语雁.md`。**未执行** `publish.js` / `build-apk.sh` / `gen-manifests.mjs` / `npm run build`；**未对 GitHub 做任何写操作**（本轮亦无只读 GET）；**未写入任何 GitHub token / 密钥**（Cookie 值在证据中已脱敏为 `<已脱敏>`）。`?sharecode=5VGJBNAHYV` 作为网址组成部分完整保留于全部命令与证据中，未截断、未作为私密凭据处理。

**§13 结论：冷启动凭据透传修复的线上精简回归全绿 —— §12 唯一 `ROUTE: Engineer` 缺陷已闭环（全新 user-data-dir 冷启动 `/app/` 静态 manifest 403 消失、四页 4xx/Log.error 全 0、PWA 安装元数据完整）；15 项断言 15/15、B 段 15/15、成品与清单零改动、改名零残留。最终 `ROUTE: NoOne`（1 轮结束，未进入第 2 轮）。唯一需单列的事实：`/app/` 仍有 1 个 `initiator=other` 的不带凭据 `/app/icon.svg` 自发探测，线上靠宿主 `__wb_rsc` Cookie 兜底返回 200、非阻断、不需要再修；真实宿主下 §12 的 403 已消失，工程师本地严格档的 1 个 403 属「无 Cookie 兜底」模拟环境的差异，不成立为线上缺陷。**

---

## 14. v1.6.0（versionCode 106）：按词进度条 · 逐词连考 / 随机抽考 · 设置上移

**本轮任务**：背诵页增加「背群英同款」进度条，进度以「词」为单位（一个词的全部义项答完才算 1 个进度）；增加「逐词连考 / 随机抽考」两个出题顺序；把「我的」里堆积的练习控制项适当迁到背诵页。

### 14.1 实现要点

| 层面 | 改动 |
|---|---|
| 逻辑层 `src/core.js` | 新增 `buildRoundUnits(pool, order, priorityWordIds)`：`word` 模式按词分组，一个义项只出一句、同词连续出完，词数上限 `ROUND_WORDS=10`、题数上限 `ROUND_UNIT_CAP=24`；`random` 模式打散抽 `ROUND_SIZE=10` 题；两种模式都支持「到期错词所在词优先」。`DEFAULT_SETTINGS` 增 `queueOrder: 'word'` |
| 背诵页 `src/pagesLearn.jsx` | 新增 `answered`（unitId → 是否全对）与 `roundMeta`（按词聚合：`doneWords / fullWords / doneUnits / totalUnits`）；顶部新增按词进度条（连续进度条 + 每词一格刻度，绿＝全对、橙＝有错、蓝＝当前词）；新增「例句范围 / 出题顺序」常驻配置与「调整」面板（难度、作答形式、自动下一题、间隔、隐藏已掌握）；本轮小结补一行词口径统计 |
| 我的页 `src/pagesExtra.jsx` | 只保留默认背词方式 / 默认例句范围 / 默认出题顺序、深浅色、自动标记掌握；词库、词性、难度、作答形式、自动下一题、间隔、隐藏已掌握全部移出（与背诵页不再重复） |
| 样式 `src/styles.css` | 新增 `.roundProgress / .rpTrack / .rpFill / .rpDots / .rpDot / .configSummary / .configPanel / .configRow`；窄屏（≤480px）配置列改单列；删除听读遗留 `.listenSubtitle` |

### 14.2 验证结果

| 套件 | 结果 |
|---|---|
| `tests/core-logic-check.mjs`（新增 [8] 组题断言） | `LOGIC_PASS: YES`，全量出题 0 失败；组题：同词连续=true、词内义项完整带出=true、随机抽考 10 题去重 10、到期词排首位、空池/null 不报错 |
| `tests/ui-check.mjs` | 22/22 通过 |
| `tests/round-progress-check.mjs`（**新增**） | 14/14 通过：进度条按词渲染、切词即 +1 格、逐词连考同词不被打断、随机抽考词会跳着出现、两模式 0 JS 异常、设置已从「我的」迁到背诵页 |
| `tests/v2-static-scan.mjs` | `V2_STATIC_PASS: YES`（扫描目标校正为 `/workspace/背语雁.html`；Tab 期望对齐「课文」；`fetch` 仅放行更新通道 1 处） |
| `tests/verify-no-regression.mjs` | 15/15 通过（官网 v1.6.0 / 发布日期 / 更新日志 / APK href / `/app/` 6 Tab / 深浅色 / file:// 零请求） |
| 线上实测（headless Chromium） | 官网 `当前版本 v1.6.0 · 2026-11-08`；`/app/` 进度条 `0 / 10 词`、10 格、0 JS 错误、0 外部请求 |

### 14.3 发布校验（2026-11-08）

- `deploy/version.json`：`version=1.6.0 / versionCode=106 / apkVersion=1.6.0 / webVersion=1.6.0 / minVersionCode=100`，18 键齐全
- APK：`328687` 字节，`SHA-256 = 8cb7d3867efeddb4df70355b887d70e83b9d21629095acbbb27d0cce7c11e1de`；线上回下载哈希一致，`versionCode=106 / versionName=1.6.0`，签名复用 `android/beiyuyan.keystore`
- 热更新：`deploy/app/index.html.gz` 解压后与线上 `app/index.html` 逐字节一致
- 升级链路：旧版 105 → 线上 106，`minVersionCode=100 ≤ 105`，不触发强更拦截
- 官网 <https://xdbzys.github.io/beiyuyan/>，16/16 文件同步成功

### 14.4 遗留

- 1.0.0 旧包写死失效域名，仍需手动安装一次新包后才能收到后续更新（历史遗留，未变）
- 课文 36 篇、真题例句 20 句仍可继续扩容（非本轮范围）
- 轮换并撤销历史明文令牌（安全建议，未变）
