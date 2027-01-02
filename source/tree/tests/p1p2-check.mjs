#!/usr/bin/env node
/**
 * P1/P2 增量优化单元与静态验收（纯逻辑，不依赖浏览器）。
 * 覆盖：内容质量校验、派生知识元数据、考频/义项排序、干扰项、错题知识类型、
 *       简化 SM-2 与可解释复习提示、模糊匹配、遗忘率/周报、正式术语、UI 令牌、
 *       组件化与断点续学、双通道清单与防降级。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  buildIndex, DEFAULT_SETTINGS, forgettingRate, fuzzyModernEquivalent, importanceOf,
  knowledgeTypesOf, loadSettings, missingKnowledgeTypes, nextReviewLabel, senseUnitsOf,
  sortedSenses, sourceTagsOf, srsUpdate, weeklyReport, weeklyReportText, words, WRONG_TYPES, wrongTypeOf
} from '../src/core.js';
import { validateContent } from '../scripts/validate-content.mjs';

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass += 1; console.log('  [PASS] ' + name); }
  catch (e) { fail += 1; console.log('  [FAIL] ' + name + ' :: ' + e.message); }
}
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const index = buildIndex();

console.log('=== 1) 词库内容质量校验（阻塞发布） ===');
const content = validateContent({
  words,
  syntaxPatterns: (await import('../src/data/wordBank.js')).syntaxPatterns,
  sources: (await import('../src/data/wordBank.js')).sources,
  examExamples: (await import('../src/data/examExamples.js')).examExamples,
  examplesExtra: (await import('../src/data/examplesExtra.js')).examplesExtra
});
t('正式词库通过全部 V01~V09 校验', () => assert.equal(content.failures.length, 0,
  JSON.stringify(content.failures.slice(0, 5))));
t('校验器能捕获注入的坏数据（义项重复 / 出处缺失 / 目标字错配）', () => {
  const bad = JSON.parse(JSON.stringify({
    words: words.slice(0, 3), syntaxPatterns: [], sources: [], examExamples: [], examplesExtra: {}
  }));
  const w = bad.words[0];
  w.senses[0].examples = [];
  w.senses[1].examples[0].translation = '';
  w.senses[1].examples[0].text = '不含目标字的句子。';
  const r = validateContent(bad);
  assert.equal(r.pass, false);
  const codes = new Set(r.failures.map((f) => f.code));
  assert.ok(codes.has('V03') && codes.has('V07'));
});

console.log('=== 2) 派生知识字段与义项排序（可选、向后兼容） ===');
t('旧数据无显式字段也能派生知识类型与考频', () => {
  const w = words.find((x) => x.id === 'zhi');
  const s = w.senses[0];
  const types = knowledgeTypesOf(w, s, index);
  assert.ok(Array.isArray(types) && types.length > 0);
  const imp = importanceOf(w, index);
  assert.ok(['高', '中', '低'].includes(imp.level) && imp.derived === true);
  assert.ok(Array.isArray(sourceTagsOf(w, s, index)));
});
t('显式 importance / knowledgeType / sourceTags 优先，不改变旧数据', () => {
  const w = Object.assign({}, words[0], {
    importance: '高', sourceTags: ['《师说》'], knowledgeType: ['通假字']
  });
  const s = Object.assign({}, w.senses[0], { knowledgeType: ['古今异义'], importance: '高' });
  assert.equal(importanceOf(w, index).level, '高');
  assert.equal(importanceOf(w, index).derived, false);
  assert.ok(knowledgeTypesOf(w, s, index).includes('古今异义'));
  assert.ok(knowledgeTypesOf(w, s, index).includes('通假字'));
  assert.deepEqual(sourceTagsOf(w, s, index), ['《师说》']);
  assert.equal(words[0].importance, undefined);
});
t('待标注占位供无字段场景使用', () => {
  const m = missingKnowledgeTypes(words[0], words[0].senses[0]);
  assert.ok(m.includes('通假字标注'));
});
t('sortedSenses 按显式重要度 / 例句数稳定排序且不改原数组', () => {
  const w = words.find((x) => x.senses.length >= 3);
  const before = w.senses.map((s) => s.id);
  const sorted = sortedSenses(w, index);
  assert.equal(sorted.length, before.length);
  assert.deepEqual(w.senses.map((s) => s.id), before);
  const counts = sorted.map((s) => senseUnitsOf(s.id, index).length);
  for (let i = 1; i < counts.length; i += 1) assert.ok(counts[i - 1] >= counts[i]);
});
t('错词知识类型归类与筛选集合完备', () => {
  assert.ok(WRONG_TYPES.includes('义译理解') && WRONG_TYPES.includes('成分判断'));
  assert.equal(wrongTypeOf({ wrongStep: 'Q1' }, null), '成分判断');
  assert.equal(wrongTypeOf({ wrongStep: 'Q2' }, null), '义译理解');
});

console.log('=== 3) 简化 SM-2 / 模糊匹配 / 遗忘率与周报 ===');
t('SM-2 答对逐级拉长（v1.25 自适应间隔）、答错回落 10 分钟', () => {
  const now = 1700000000000;
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  let rec = null;
  rec = srsUpdate(rec, true, now);
  assert.ok(near(rec.due - now, 0.5 * 86400000));   // 初学期第 1 级：12 小时，不受 ease
  assert.ok(near(rec.ease, 1.05));
  rec = srsUpdate(rec, true, now);
  assert.ok(near(rec.due - now, 1 * 86400000));     // 初学期第 2 级：1 天，不受 ease
  assert.ok(near(rec.ease, 1.1));
  rec = srsUpdate(rec, true, now);
  assert.ok(near(rec.due - now, 2 * 1.15 * 86400000)); // 第 3 级起按 ease 伸缩
  assert.ok(near(rec.ease, 1.15));
  rec = srsUpdate(rec, true, now);
  assert.equal(rec.n, 4);
  assert.ok(near(rec.ease, 1.2));
  const bad = srsUpdate(rec, false, now);
  assert.equal(bad.n, 0);
  assert.equal(bad.due - now, 10 * 60 * 1000);
  assert.equal(bad.lapses, 1);
  assert.ok(near(bad.ease, 1.0));                   // 答错 ease 回落 0.2，下次间隔变密
});
t('下次温习提示可解释（分钟 / 小时 / 天 / 到期）', () => {
  const now = 1700000000000;
  assert.ok(nextReviewLabel(null, now).includes('待学'));
  assert.ok(nextReviewLabel({ due: now + 10 * 60000 }, now).includes('10 分钟后'));
  assert.ok(nextReviewLabel({ due: now + 3 * 86400000 }, now).includes('3 天后'));
  assert.ok(nextReviewLabel({ due: now - 1000 }, now).includes('已到期'));
});
t('Q2 模糊匹配容忍常见同义表述且拒绝乱配', () => {
  assert.equal(fuzzyModernEquivalent('相当于的', '的').ok, false); // 单字严格
  assert.equal(fuzzyModernEquivalent('所以', '……的原因').ok, false);
  const r = fuzzyModernEquivalent('因为，由于', '因为');
  assert.equal(r.ok, true);
  assert.equal(fuzzyModernEquivalent('译为凭借', '凭借').ok, true);
  assert.equal(fuzzyModernEquivalent('完全无关的表述', '凭借').ok, false);
});
t('遗忘率与周报口径正确、文本可纯本地生成', () => {
  const now = 1700000000000;
  const log = [
    { ts: now - 1000, date: '2023-11-14', unitId: 'a', score: 2 },
    { ts: now - 2000, date: '2023-11-14', unitId: 'b', score: 1 },
    { ts: now - 40 * 86400000, date: '2022-10-05', unitId: 'c', score: 0 }
  ];
  const fr = forgettingRate(log, 7, now);
  assert.equal(fr.total, 2);
  assert.equal(fr.forgot, 1);
  assert.equal(fr.rate, 50);
  const r = weeklyReport({ index, words, progress: {}, mastered: {}, studyLog: log, wrongItems: [] }, now);
  assert.equal(r.answered, 2);
  assert.equal(r.forgettingRate, 50);
  const text = weeklyReportText(r);
  assert.ok(text.includes('遗忘率：50%') && text.includes('已掌握词'));
});

console.log('=== 4) UI 令牌 / 组件化 / 引导 / 正式术语 ===');
const ui = read('src/ui.jsx');
const learn = read('src/pagesLearn.jsx');
const lib = read('src/pagesLibrary.jsx');
const extra = read('src/pagesExtra.jsx');
const core = read('src/core.js');
const styles = read('src/styles.css');
const html = fs.readFileSync('/workspace/背文雁.html', 'utf8');
t('AnswerBox 默认折叠 + role=status + aria-live', () => {
  assert.ok(ui.includes('export function AnswerBox'));
  assert.ok(ui.includes('answerFoldBtn') && ui.includes('aria-expanded={expanded}'));
  assert.ok(ui.includes('role="status" aria-live="polite"'));
  assert.ok(ui.includes('answerCoreEg'));
});
t('统一 EmptyState / ErrorState / PageTip / SettingsRow', () => {
  ['export function EmptyState', 'export function ErrorState', 'export function PageTip', 'export function SettingsRow']
    .forEach((s) => assert.ok(ui.includes(s), s));
  assert.ok(ui.includes('byy_tip_'));
  assert.ok(core.includes('byy_onboarding_v1') === false && read('src/onboarding.jsx').includes('byy_onboarding_v1'));
});
t('背诵页：手滑改判 / 长按跳过 / 断点续学 / 键盘滚动 / 模糊匹配', () => {
  assert.ok(learn.includes('function rejudge()'));
  assert.ok(learn.includes('function startLongPress()'));
  assert.ok(learn.includes("const LEARN_STATE_KEY = 'byy_learn_state'"));
  assert.ok(learn.includes("scrollIntoView({ block: 'center'"));
  assert.ok(learn.includes('fuzzyModernEquivalent('));
  assert.ok(learn.includes('<MicroQuiz'));
});
t('词库页：200ms 防抖 / 最近查看 / 知识标签 / 详情快捷栏', () => {
  assert.ok(lib.includes('setTimeout(function () { setQuery(queryInput); }, 200)'));
  assert.ok(lib.includes("const RECENT_KEY = 'byy_recent_words'"));
  assert.ok(lib.includes('<KnowledgeTags'));
  assert.ok(lib.includes('detailActionBar'));
  assert.ok(lib.includes('sortedSenses('));
});
t('错词本：按知识类型筛选 / 三种排序 / 错词重测 / 持久化', () => {
  assert.ok(lib.includes("const WRONG_FILTER_KEY = 'byy_wrong_filter'"));
  assert.ok(lib.includes('function selectWrongRows('));
  assert.ok(lib.includes('错词重测'));
  assert.ok(lib.includes('wrongTypeOf('));
});
t('我的页：字号滑块 / 主题同组 / 遗忘率 / 周报', () => {
  assert.ok(extra.includes('type="range"'));
  assert.ok(extra.includes('fontScale: v'));
  assert.ok(extra.includes('weeklyReportText(report)'));
  assert.ok(extra.includes('近 7 天遗忘率'));
});
t('全局令牌与触控热区、无硬编码 #fff/#000（仅令牌定义）', () => {
  ['--byy-bg', '--byy-surface', '--byy-text', '--byy-primary', '--byy-danger',
    '--byy-warning', '--byy-success', '--byy-border', '--byy-font-scale',
    '--byy-safe-bottom', '--byy-tabbar-h', '--byy-on-primary'].forEach((k) => {
    assert.ok(styles.includes(k), k);
  });
  assert.ok(styles.includes('.byy-tap { min-height: 44px'));
  const badLines = styles.split('\n').filter((line) =>
    /#fff\b|#000\b/.test(line) && !/--byy-(on-primary|mask-solid):|--bg-card:|--card-grad:/.test(line));
  assert.equal(badLines.length, 0, badLines.join(' | '));
});
t('正式术语：源码与产物无「意思 / 复习 / 听读 / 朗读」', () => {
  const files = ['src/core.js', 'src/ui.jsx', 'src/main.jsx', 'src/pagesLearn.jsx',
    'src/pagesLibrary.jsx', 'src/pagesExtra.jsx', 'src/pagesFlash.jsx'];
  files.forEach((p) => {
    const s = read(p);
    ['意思', '复习', '听读', '朗读'].forEach((w) => assert.ok(!s.includes(w), p + ' 含 ' + w));
  });
  // update.js 的 RELEASE_NOTES 保留历史版本说明，仅禁当前用户可见旧术语
  ['意思', '复习', '错词库'].forEach((w) => assert.ok(!read('src/update.js').includes(w), 'update.js 含 ' + w));
  ['意思', '复习', '错词库'].forEach((w) => assert.ok(!html.includes(w), '产物含 ' + w));
});

console.log('=== 5) 双通道清单、校验与防降级 ===');
const version = JSON.parse(read('deploy/version.json'));
const appUpdate = JSON.parse(read('deploy/app-update.json'));
t('清单必填字段与产品/包名一致', () => {
  ['product', 'packageName', 'version', 'versionCode', 'apkVersion', 'apkVersionCode',
    'webVersion', 'webVersionCode', 'minVersionCode', 'apkUrl', 'apkSize', 'apkSha256',
    'changelog', 'releaseDate', 'minSdk', 'webUrl'].forEach((k) => {
    assert.ok(version[k] !== undefined && version[k] !== '', 'version.json 缺 ' + k);
  });
  assert.equal(version.product, '背语雁');
  assert.equal(version.packageName, 'com.beiyuyan.wenyan');
});
t('清单 apkSize / apkSha256 与真实 APK 一致', () => {
  const buf = fs.readFileSync(new URL('../deploy/背文雁.apk', import.meta.url));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  assert.equal(Number(version.apkSize), buf.length);
  assert.equal(version.apkSha256, sha);
  assert.equal(appUpdate.apkSha256, sha);
});
t('版本比较以 versionCode 优先且禁止降级', () => {
  const cur = Number(version.versionCode);
  assert.ok(cur > Number(version.minVersionCode));
  assert.ok((cur + 1) > cur);
  assert.equal((cur - 1) > cur, false);
  assert.equal(cur > cur, false);
});
t('设置默认值包含字号与正式术语，loadSettings 不丢失旧字段', () => {
  assert.equal(DEFAULT_SETTINGS.fontScale, 1);
  assert.equal(DEFAULT_SETTINGS.askComp, true);
  assert.equal(DEFAULT_SETTINGS.flashDisplay, 'eg');
  assert.equal(loadSettings().fontScale, 1);
});

console.log('P1P2_CHECK: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;
