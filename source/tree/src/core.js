/**
 * 《背文雁》核心逻辑层（纯数据/算法，不含任何 JSX 与 DOM 渲染）。
 *
 * 唯一事实来源：src/data/wordBank.js 的导出 words / syntaxPatterns / sources，
 * 以及 src/data/texts.js 的课内文言文原文。
 * 本模块只做「索引化 + 派生」，不复制、不改写、不编造任何词库内容。
 *
 * 词库只分「实词库 / 虚词库」两库，库内再按词性筛选，不再有章节概念。
 *
 * 与英语版背词逻辑的本质区别在这里落地：
 *   最小练习单位 = (wordId, senseId, exampleId) 三元组，即「例句 + 义项」，而非「词」。
 */
import { createContext, useContext } from 'react';
import { words as baseWords, syntaxPatterns, sources } from './data/wordBank.js';
import { sensesExtra } from './data/sensesExtra.js';
import { texts } from './data/texts.js';
import { COMPONENTS, EXAMPLE_COMP, SENSE_COMP, SENSE_POS } from './data/senseMeta.js';
import { isInClassSource, scopeLabel } from './data/curriculum.js';
import { polyphoneOf } from './data/polyphone.js';
import { examExamples } from './data/examExamples.js';
import { examplesExtra } from './data/examplesExtra.js';
import { wordRelated } from './data/related.js';

/**
 * 补全义项合并：sensesExtra 按 wordId 追加到词条原有 senses 之后，
 * 只新增义项、不改写原词条字段；全应用统一经这里取词库，保证背诵 / 词库 /
 * 专项训练 / 干扰项 / 统计看到的都是同一份完整数据。
 */
export const words = baseWords.map(function (w) {
  const extra = sensesExtra && Array.isArray(sensesExtra[w.id]) ? sensesExtra[w.id] : null;
  if (!extra || !extra.length) return w;
  return Object.assign({}, w, {
    senses: (Array.isArray(w.senses) ? w.senses : []).concat(extra)
  });
});

export {
  syntaxPatterns, sources, texts, COMPONENTS, isInClassSource, scopeLabel,
  polyphoneOf, examExamples, examplesExtra, wordRelated
};

/** 本地存储键（沿用参考项目命名风格，去掉英语语义，见 PRD §7.2）。 */
export const KEYS = Object.freeze({
  progress: 'wenyan_progress',
  settings: 'wenyan_settings',
  practiceMode: 'wenyan_practice_mode',
  studyLog: 'wenyan_study_log',
  studyWordsLog: 'wenyan_study_words_log',
  wrongItems: 'wenyan_wrong_items',
  mastered: 'wenyan_mastered',
  srs: 'wenyan_srs'
});

/* ------------------------------------------------------------------ *
 * v1.14.0 数据保护：网页版与软件版共用同一套本地持久化。
 *
 * 三层兜底，任何一层失败都不影响背诵主流程：
 *   L1 双写影子备份 —— 每个业务 key 另存一份 key + '__bak'；主数据损坏
 *      或缺失时自动从影子恢复并回写主 key；
 *   L2 全量自动快照 —— 8 项业务数据聚合写一份快照（同样双写），并同步
 *      镜像到软件版 App 私有文件 / 网页版 IndexedDB；
 *   L3 启动自愈 —— 若检测到所有业务 key 都不存在（WebView 数据被清、
 *      浏览器清了站点数据等），从快照 / 文件备份 / IndexedDB 恢复。
 *
 * 更新、热替换、reload 全程不删除任何业务 key；只有用户主动「重置全部数据」
 * 才会连同影子、快照与外部备份一起清除。
 * ------------------------------------------------------------------ */
/** 影子备份 key 后缀。 */
const BAK_SUFFIX = '__bak';
/** 全量自动快照 key。 */
export const SNAPSHOT_KEY = 'wenyan_auto_snapshot';
/** 自动快照结构版本。 */
export const SNAPSHOT_VERSION = 1;
/** 网页版 IndexedDB 镜像库 / 表 / 键。 */
const IDB_NAME = 'wenyan_backup';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'latest';
/** 快照里允许恢复的业务字段（与「我的」页导出备份口径一致）。 */
export const SNAPSHOT_FIELDS = Object.freeze([
  'progress', 'settings', 'practiceMode', 'studyLog', 'studyWordsLog',
  'wrongItems', 'mastered', 'srs'
]);

/** 全局设置默认值。 */
export const DEFAULT_SETTINGS = Object.freeze({
  wordCategory: 'all',   // all | 实词 | 虚词 —— 词库只有这两个库
  wordPos: 'all',        // 库内词性筛选
  difficulty: 'easy',
  autoNext: true,
  autoNextGap: 2,
  autoMaster: true,
  q2Mode: 'choice',
  exampleScope: 'in',   // in=课内例句 | out=课外例句（背诵页可切换）
  learnMode: 'quiz',    // quiz=语境判义项 | flash=闪卡背词
  queueOrder: 'word',   // word=逐词连考（一个词的全部义项连续出完）| random=随机抽考
  sameSenseMultiExample: false, // 同一义项是否连着换例句考（默认一义项一句）
  srsOn: false,          // 艾宾浩斯间隔重复：开启后只背「到期 / 新词」
  flashDisplay: 'eg',    // 闪卡显示：eg=只给例句（默认，先自测再核对）| all=义译+例句
  theme: 'light',
  fontScale: 1,           // 字号倍率：0.9 小 / 1 中 / 1.15 大，写入 --byy-font-scale
  hideMasteredInQueue: false,
  splashUpdate: true,      // 打开软件时若发现新版本，开屏提示一次
  skipUpdateCode: 0,       // 「不再提示这个版本」记住的 versionCode，0 = 没跳过
  soundOn: true,           // 答题音效总开关：每次作答即时反馈
  soundPack: 'ding',       // 当前音效方案 id，见 sound.js 的 SOUND_PACKS
  answerDetail: false,     // 答题后展开该词在词库里的全部内容（义译 / 例句 / 考点 / 关联词）
  volumeKeyControl: false,  // 软件版用音量键翻到下一题（背群英同款），网页版可用键盘等价键
  judgeComp: false,         // 课文逐字标注是否判断句中成分：默认关，关时只显示现代义译
  askComp: true             // 背诵页是否先考「该词在句中充当什么成分」（Q1）：默认开；关时直接考现代义译（Q2）
});

/**
 * 「下一题间隔」滚轮的可选档位（秒）。0 = 答完立即进入下一题。
 * 由横向滚轮 WheelPicker 渲染，比原来的 0/1/2/3 四个按钮覆盖更多节奏；
 * 0.5 / 1.5 这类小数秒由 100ms 计时器支持，不再被 Math.round 抹掉。
 */
export const AUTO_NEXT_GAPS = Object.freeze([
  { value: 0, label: '立即' },
  { value: 0.5, label: '0.5s' },
  { value: 1, label: '1s' },
  { value: 1.5, label: '1.5s' },
  { value: 2, label: '2s' },
  { value: 3, label: '3s' },
  { value: 4, label: '4s' },
  { value: 5, label: '5s' },
  { value: 8, label: '8s' },
  { value: 10, label: '10s' }
]);

/**
 * 自动标记已掌握的条件：该义项下的**全部例句**都答对过。
 * （v1.7 起不再用「连续答对 3 次」，改为按例句覆盖判定，见 senseMastery()）
 */
export const MASTER_STREAK = 3;

/** 简化 Leitner 三档：Box1 当天 / Box2 2 天后 / Box3 5 天后（PRD §5.2）。 */
export const BOX_DAYS = Object.freeze({ 1: 0, 2: 2, 3: 5 });

/** 一轮练习的题数上限。 */
export const ROUND_SIZE = 10;

/** 逐词连考模式下，一轮最多取多少个词。 */
export const ROUND_WORDS = 10;

/** 逐词连考模式下，一轮最多多少道题（一个词常带 2~3 个义项，避免一轮过长）。 */
export const ROUND_UNIT_CAP = 24;

/** 「同一义项换例句考」开启时：词数与题数上限（一个义项会带 2 句）。 */
export const ROUND_WORDS_MULTI = 4;
export const ROUND_UNIT_CAP_MULTI = 40;

/** 同义多句时，同一个义译的两条例句之间至少隔几道题（不连续轰炸同一句义）。 */
export const MULTI_GAP = 4;

/* ------------------------------------------------------------------ *
 * 艾宾浩斯 / 间隔重复（SRS，v1.25 升级为自适应间隔）
 *   每次作答都记一条 { n 连续答对次数, last 上次作答时间, due 下次到期时间,
 *   ease 难度因子, lapses 累计答错次数 }，键是练习单元 unitId
 *   （= 词 + 义项 + 例句），即「这一句」的独立记忆曲线。
 *   基准节奏：答对按 12 小时 → 1 → 2 → 4 → 7 → 15 → 30 天逐级拉长；
 *   自适应：从第 3 级起，实际间隔 = 基准间隔 × ease。ease 默认 1.0（与旧版节奏一致），
 *   每连续答对一次 +0.05（上限 1.8，记得牢的句子越拉越开），答错一次 −0.2（下限 0.6，
 *   老是忘的句子温习越来越密）。
 *   初学期（前两级 12 小时 / 1 天）不受 ease 放大，保持紧凑的第一次温习节奏；
 *   单级间隔最高封顶 60 天，避免 ease 大的句子被排到半年外。
 *   答错：回到第 0 级，10 分钟后再来，ease 下调。
 *   旧数据兼容：老记录没有 ease 字段时按默认 2.5 参与，n / last / due / lapses 全部沿用。
 *   开关关闭时不按 due 排期，只保留「刚答过、还没掌握的先别重复出现」的冷却：
 *   冷却时长取每句自己的记忆曲线到期间隔（答错 10 分钟档 / 刚对更长），并封顶在 RECENT_COOLDOWN_MS，
 *   即「结合记忆法选取间隔时间」。
 * ------------------------------------------------------------------ */
export const SRS_STEPS = Object.freeze([0.5, 1, 2, 4, 7, 15, 30]);
/** 答错后的重来间隔。 */
export const SRS_WRONG_MS = 10 * 60 * 1000;
/** 关闭艾宾浩斯时的冷却：答过又没标记掌握的句子，这么多毫秒内不再抽到。 */
export const RECENT_COOLDOWN_MS = 30 * 60 * 1000;
/** 自适应难度因子：默认 / 下限 / 上限。默认 1.0 = 旧版固定节奏。 */
export const SRS_EASE_DEFAULT = 1.0;
export const SRS_EASE_MIN = 0.6;
export const SRS_EASE_MAX = 1.8;
/** 答对一次 ease 的增量 / 答错一次的减量。 */
export const SRS_EASE_STEP_OK = 0.05;
export const SRS_EASE_STEP_WRONG = 0.2;
/** 自适应单级间隔封顶（天）。 */
export const SRS_INTERVAL_CAP_DAYS = 60;

/** 读取一条记忆记录的自适应难度因子（旧记录缺字段时回落到默认值）。 */
export function srsEaseOf(rec) {
  const raw = rec && typeof rec === 'object' ? Number(rec.ease) : NaN;
  if (!Number.isFinite(raw) || raw <= 0) return SRS_EASE_DEFAULT;
  return Math.min(SRS_EASE_MAX, Math.max(SRS_EASE_MIN, raw));
}

/**
 * 到期队列的「紧急度」比较（v1.25）：
 *   ① 超期最久的先来（due 越小 = 拖得越久）；
 *   ② 同样超期时，累计答错次数多（lapses 大）的优先；
 *   ③ 再按上次作答时间最久优先。
 * 用于到期池超过一轮容量时的截取，保证最需要温习的句子一定入选。
 */
export function srsUrgencyCmp(a, b, srs) {
  const map = srs && typeof srs === 'object' ? srs : {};
  const ra = map[a.unitId] || {};
  const rb = map[b.unitId] || {};
  const da = Number(ra.due || 0);
  const db = Number(rb.due || 0);
  if (da !== db) return da - db;
  const la = Number(ra.lapses || 0);
  const lb = Number(rb.lapses || 0);
  if (la !== lb) return lb - la;
  return Number(ra.last || 0) - Number(rb.last || 0);
}

/** 一条记忆记录答完后的新状态。 */
export function srsUpdate(prev, ok, now) {
  const rec = prev && typeof prev === 'object' ? prev : {};
  const n = Math.max(0, Number(rec.n || 0));
  const ts = Number(now || Date.now());
  if (!ok) {
    const nextEase = Math.max(SRS_EASE_MIN, srsEaseOf(rec) - SRS_EASE_STEP_WRONG);
    return { n: 0, last: ts, due: ts + SRS_WRONG_MS, lapses: Number(rec.lapses || 0) + 1, ease: nextEase };
  }
  const nextN = n + 1;
  const step = SRS_STEPS[Math.min(nextN - 1, SRS_STEPS.length - 1)];
  const nextEase = Math.min(SRS_EASE_MAX, srsEaseOf(rec) + SRS_EASE_STEP_OK);
  // 初学期（前两级）保持基准节奏；第 3 级起按个人难度因子伸缩。
  const days = nextN <= 2 ? step : Math.min(step * nextEase, SRS_INTERVAL_CAP_DAYS);
  return { n: nextN, last: ts, due: ts + days * 86400000, lapses: Number(rec.lapses || 0), ease: nextEase };
}

/** 某批单元里「现在到期或从未学过」的条数（背诵页显示今日到期用）。 */
export function dueCountOf(units, srs, now) {
  const ts = Number(now || Date.now());
  const map = srs && typeof srs === 'object' ? srs : {};
  let n = 0;
  (Array.isArray(units) ? units : []).forEach(function (u) {
    const rec = map[u.unitId];
    if (!rec || !rec.due || Number(rec.due) <= ts) n += 1;
  });
  return n;
}

/** 取某义项在本库中的全部练习单元（含课内 / 课外 / 高考真题例句）。 */
export function senseUnitsOf(senseId, index) {
  if (!index || !index.senseUnits) return [];
  return index.senseUnits[senseId] || [];
}

/** 某义项共有多少条例句（自动掌握要求这些例句全部答对过）。 */
export function senseExampleCount(senseId, index) {
  return senseUnitsOf(senseId, index).length;
}

/**
 * 义项掌握判定：该义项的全部例句都答对过才算掌握。
 * progress[senseId].okExamples 记录「已答对的例句 id」，答错会把该例句的标记撤掉，
 * 因此「答对又答错」不会留下虚假的已掌握。
 * 手动标记（mastered[senseId] === true）优先级最高，始终算掌握。
 */
export function senseMastery(senseId, progress, mastered, index) {
  if (mastered && mastered[senseId]) {
    return { mastered: true, ok: senseExampleCount(senseId, index), total: senseExampleCount(senseId, index), manual: true };
  }
  const units = senseUnitsOf(senseId, index);
  const okMap = (progress && progress[senseId] && progress[senseId].okExamples) || {};
  const ok = units.filter(function (u) { return !!okMap[u.exampleId]; }).length;
  return { mastered: units.length > 0 && ok >= units.length, ok: ok, total: units.length, manual: false };
}

/** 词条掌握判定：词内全部义项都掌握，才算这个词掌握（词库与「我的」按词统计）。 */
export function wordMastery(word, progress, mastered, index) {
  const senses = (word && word.senses) || [];
  let ok = 0;
  senses.forEach(function (s) {
    if (senseMastery(s.id, progress, mastered, index).mastered) ok += 1;
  });
  return { ok: ok, total: senses.length, mastered: senses.length > 0 && ok === senses.length };
}

/**
 * 一批词条的掌握汇总（背诵页「所选词库掌握进度」与「我的」共用同一口径）：
 *   done    词内全部义项都掌握的词数
 *   touched 至少答对过一条例句的词数（练过但还没全掌握）
 */
export function masteryStats(list, progress, mastered, index) {
  let done = 0;
  let touched = 0;
  (Array.isArray(list) ? list : []).forEach(function (w) {
    if (wordMastery(w, progress, mastered, index).mastered) done += 1;
    const any = (w.senses || []).some(function (s) {
      return senseMastery(s.id, progress, mastered, index).ok > 0;
    });
    if (any) touched += 1;
  });
  return { total: (Array.isArray(list) ? list : []).length, done: done, touched: touched };
}

/**
 * 某单元是否处于「刚答过、先别重复」的冷却期。
 * 冷却时长取该句记忆曲线的剩余间隔（答错约 10 分钟、刚对更长但封顶 30 分钟）；
 * last / due 都是 Date.now() 的绝对时间戳，因此退出软件重开后仍按剩余时间继续递减，
 * 不会因为重开而把冷却清零——这正是「退出软件的也要遵循」的实现基础。
 */
export function isUnitCooling(u, srs, now, cooldownMs) {
  const cap = Number(cooldownMs || 0);
  if (!(cap > 0)) return false;
  const ts = Number(now || Date.now());
  const rec = (srs && srs[u.unitId]) || null;
  if (!rec || !rec.last) return false;
  const remaining = Number(rec.due || 0) - ts;
  const cd = remaining > 0 ? Math.min(remaining, cap) : 0;
  return cd > 0 && (ts - Number(rec.last)) < cd;
}

/**
 * 同冷度打散后取最久没考的若干条：越久没出现越优先，同样久则先照顾掌握得少的。
 * progress 传入后，答对过但该义项未掌握的例句会被排到后面，让未答对的例句优先出场。
 * 冷却中的句子一律排到最后并排除：只要该义项还有别的例句就「换一句」，
 * 只剩这一句时本轮就不出这个义项——避免刚答过又立刻抽到同一句。
 */
function coldest(list, srs, count, progress, now, cooldownMs) {
  const prog = progress && typeof progress === 'object' ? progress : {};
  const ts = Number(now || Date.now());
  const pool = shuffleArray(list).map(function (u) {
    const rec = (srs && srs[u.unitId]) || {};
    const okEx = (prog[u.senseId] && prog[u.senseId].okExamples) || {};
    const answered = !!okEx[u.exampleId];
    return {
      u: u,
      last: Number(rec.last || 0),
      n: Number(rec.n || 0),
      answered: answered,
      cooling: isUnitCooling(u, srs, ts, cooldownMs)
    };
  });
  pool.sort(function (a, b) {
    // 冷却中的句子排最后：非冷却句先出场，冷却句只作为「整个义项都在冷却」的兜底
    if (a.cooling !== b.cooling) return a.cooling ? 1 : -1;
    // 未答对的优先，答对过的退后
    if (a.answered !== b.answered) return a.answered ? 1 : -1;
    if (a.last !== b.last) return a.last - b.last;
    return a.n - b.n;
  });
  return pool.slice(0, Math.max(1, count))
    .filter(function (x) { return !x.cooling; })
    .map(function (x) { return x.u; });
}

/**
 * 打散同一个义项的多条例句：保证同一义项的两条之间至少隔 gap 道题。
 * 只搬动「撞在一起的那一条」，其余相对顺序不变，逐词连考的词块不会被整体拆散。
 */
export function spaceOut(list, gap) {
  const pending = list.slice();
  const out = [];
  const lastPos = {};
  const minGap = Math.max(1, Number(gap) || 1);
  // 每个义项还剩几条没排：优先把「剩得多」的排进去，否则它会被挤到最后连成一串
  const remain = {};
  pending.forEach(function (u) { remain[u.senseId] = (remain[u.senseId] || 0) + 1; });

  while (pending.length) {
    let pick = -1;
    let pickRemain = -1;
    for (let i = 0; i < pending.length; i += 1) {
      const sid = pending[i].senseId;
      const pos = lastPos[sid];
      if (pos !== undefined && out.length - pos <= minGap) continue;
      const r = remain[sid] || 0;
      if (r > pickRemain) { pickRemain = r; pick = i; }
    }
    if (pick < 0) {
      // 全都太近：挑「离上次最远」的那条，尽量把间距拉到最大
      let bestDist = -1;
      pending.forEach(function (u, i) {
        const p = lastPos[u.senseId];
        const d = p === undefined ? Number.MAX_SAFE_INTEGER : out.length - p;
        if (d > bestDist) { bestDist = d; pick = i; }
      });
    }
    const u = pending.splice(pick, 1)[0];
    remain[u.senseId] -= 1;
    lastPos[u.senseId] = out.length;
    out.push(u);
  }
  return out;
}

/**
 * 组一轮题。只从传入的 pool（已按词库 / 词性 / 例句范围筛过）里取，不新增、不改写数据。
 *   order = 'word'   逐词连考：按词分组，一个词的全部义项连续出完再换下一个词。
 *   order = 'random' 随机抽考：全部练习单元打散后随机抽 ROUND_SIZE 题。
 * priorityWordIds：到期错词所在的词，优先排到队首。
 *
 * options:
 *   multiExample  同一个义项本轮带几条例句（true = 最多 2 条，且强制拉开距离）
 *   srs           记忆记录 { unitId: { n, last, due } }
 *   srsOn         开启艾宾浩斯：只取到期 / 新题，按到期先后排
 *   cooldownMs    关闭艾宾浩斯时的冷却上限（默认 30 分钟）；实际冷却按每句记忆曲线到期间隔收敛，封顶此值
 *   now           当前时间戳（测试可注入）
 *
 * 选句规则：每个义项优先取「最久没考过」的那一句，因此同一句不会反复出现，
 * 同一义项的多条例句会分散到很多轮里，而不是连着出。
 */
export function buildRoundUnits(pool, order, priorityWordIds, options) {
  const units = Array.isArray(pool) ? pool : [];
  if (!units.length) return [];
  const opts = options || {};
  const multi = !!opts.multiExample;
  const now = Number(opts.now || Date.now());
  const srs = opts.srs && typeof opts.srs === 'object' ? opts.srs : {};
  const progress = opts.progress && typeof opts.progress === 'object' ? opts.progress : {};
  const srsOn = !!opts.srsOn;
  const cooldownMs = opts.cooldownMs === undefined ? RECENT_COOLDOWN_MS : Number(opts.cooldownMs || 0);
  const priority = priorityWordIds instanceof Set ? priorityWordIds : new Set(priorityWordIds || []);

  // 按义项分组，每个义项定下本轮用哪几句
  const bySense = new Map();
  units.forEach(function (u) {
    if (!bySense.has(u.senseId)) bySense.set(u.senseId, []);
    bySense.get(u.senseId).push(u);
  });
  // 冷却在选句阶段就介入：coldest 已把冷却句排到最后并排除，
  // 因此只要义项里还有「没在冷却」的例句就会换那一句，只剩冷却句则该义项本轮不出。
  // 这样「回答过的问题短时间内不再重复」对单句义项、同义多句都一致生效，
  // 而不是像旧版那样 filter 后一旦发现候选变少就整批放弃冷却。
  let chosen = [];
  bySense.forEach(function (list) {
    chosen.push.apply(chosen, coldest(list, srs, multi ? 2 : 1, progress, now, cooldownMs));
  });
  // 兜底：若整池单元恰好都在冷却（例如刚把筛选范围内全部答完），
  // 冷却后就没有一句可选——降级取「冷却中最久没考」的，避免给出空队列卡住用户。
  // 正常规模题库不会触发；一旦触发也只是回到旧行为，不会比修复前更差。
  if (!chosen.length && units.length && cooldownMs > 0) {
    bySense.forEach(function (list) {
      chosen.push.apply(chosen, coldest(list, srs, multi ? 2 : 1, progress, now, 0));
    });
  }

  if (srsOn) {
    // 到期优先；到期不够凑一轮时，用最近到期的补足（刚开始用时就是全库新题）。
    // 注意：补足时也必须先剔除冷却单元——否则刚答错（10 分钟档）的题 due 最近，
    // 会在「到期题不够」时被立刻补进来，破坏「答过先别重复」。

    // 先把所有冷却单元从候选里拿掉；若这样一条都不剩（例如刚把整库答完），
    // 才退回用冷却中最久没考的补足，保证还能继续背，而不是给出空队列。
    let base = chosen;
    if (cooldownMs > 0) {
      const notCooling = base.filter(function (u) { return !isUnitCooling(u, srs, now, cooldownMs); });
      if (notCooling.length) base = notCooling;
    }
    const due = [];
    const later = [];
    base.forEach(function (u) {
      const rec = srs[u.unitId];
      if (!rec || !rec.due || Number(rec.due) <= now) due.push(u);
      else later.push(u);
    });
    const cap = multi ? ROUND_UNIT_CAP_MULTI : ROUND_UNIT_CAP;
    if (due.length >= cap) {
      // 到期队列按「紧急度」排序（v1.25，见 srsUrgencyCmp）：
      //   ① 超期最久的先来（due 越小 = 拖得越久）；
      //   ② 同样超期时，累计答错次数多的（惯犯）优先；
      //   ③ 再按上次作答时间最久优先。
      // 这比旧版「按到期时间自然序」更能把最需要温习的句子顶到本轮开头。
      due.sort(function (a, b) { return srsUrgencyCmp(a, b, srs); });
      chosen = due;
    } else {
      later.sort(function (a, b) { return Number(srs[a.unitId].due) - Number(srs[b.unitId].due); });
      chosen = due.concat(later.slice(0, cap - due.length));
    }
  }
  // 关闭艾宾浩斯时冷却已在 coldest 选句阶段完成，无需再二次 filter。

  // v1.25：候选超过一轮容量时，先按「紧急度」截取（超期最久 > 累计答错多 > 久未考），
  // 再在入选集合内打散顺序。旧版直接 shuffle 后随机截断，最需要温习的句子可能被
  // 随机性挤出本轮；现在保证「最先出现的是最紧急的」，多样性由打散保持。
  if (order === 'random') {
    const size = multi ? ROUND_UNIT_CAP_MULTI : ROUND_SIZE;
    let pool = chosen;
    if (pool.length > size) {
      pool = pool.slice().sort(function (a, b) { return srsUrgencyCmp(a, b, srs); }).slice(0, size);
    }
    const first = shuffleArray(pool.filter(function (u) { return priority.has(u.wordId); }));
    const rest = shuffleArray(pool.filter(function (u) { return !priority.has(u.wordId); }));
    let out = first.concat(rest).slice(0, size);
    out = dedupeUnits(out);
    return multi ? spaceOut(out, MULTI_GAP) : out;
  }

  const byWord = new Map();
  chosen.forEach(function (u) {
    if (!byWord.has(u.wordId)) byWord.set(u.wordId, []);
    byWord.get(u.wordId).push(u);
  });
  // 逐词连考：priority 词置顶；其余词按「该词最紧急例句的 due」升序（v1.25），
  // 让最需要温习的词先占用本轮容量；同等紧急时保持随机（shuffled 已打散）。
  const shuffled = shuffleArray(Array.from(byWord.keys()));
  function wordUrgency(id) {
    const list = byWord.get(id) || [];
    let best = Infinity;
    list.forEach(function (u) {
      const rec = srs[u.unitId];
      const d = rec && rec.due ? Number(rec.due) : Infinity;
      if (d < best) best = d;
    });
    return best;
  }
  const wordOrder = shuffled.filter(function (id) { return priority.has(id); })
    .concat(
      shuffled.filter(function (id) { return !priority.has(id); })
        .sort(function (a, b) { return wordUrgency(a) - wordUrgency(b); })
    );

  const maxWords = multi ? ROUND_WORDS_MULTI : ROUND_WORDS;
  const cap = multi ? ROUND_UNIT_CAP_MULTI : ROUND_UNIT_CAP;
  const out = [];
  const usedSenses = new Set();
  let wordCount = 0;
  for (let i = 0; i < wordOrder.length; i += 1) {
    if (wordCount >= maxWords) break;
    if (out.length >= cap) break;
    const list = byWord.get(wordOrder[i]).slice().sort(function (a, b) {
      if (a.senseId === b.senseId) return Number(a.exampleIndex || 0) - Number(b.exampleIndex || 0);
      return 0;
    });
    const picked = [];
    list.forEach(function (u) {
      if (!multi && usedSenses.has(u.senseId)) return;
      if (multi) usedSenses.add(u.senseId);
      picked.push(u);
    });
    if (!picked.length) continue;
    if (wordCount >= 3 && out.length + picked.length > cap) break;
    out.push.apply(out, picked);
    wordCount += 1;
  }
  const queue = dedupeUnits(out);
  return multi ? spaceOut(queue, MULTI_GAP) : queue;
}

/** 同一单元一轮里只出现一次。 */
function dedupeUnits(list) {
  const seen = new Set();
  return list.filter(function (u) {
    if (seen.has(u.unitId)) return false;
    seen.add(u.unitId);
    return true;
  });
}


/** 全局状态容器，由 main.jsx 的 App 提供。 */
export const AppContext = createContext(null);

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('AppContext 未提供，请检查 main.jsx 的 Provider');
  return value;
}

/* ------------------------------------------------------------------ *
 * appTip：全 App 唯一提示入口，渲染成应用内提示卡，绝不使用 alert。
 * 沿用参考项目 main.jsx:149 的 sink 注入机制：调用方不关心是否已挂载。
 * ------------------------------------------------------------------ */
let tipSink = null;

export function setTipSink(fn) {
  tipSink = typeof fn === 'function' ? fn : null;
}

export function appTip(message, title, autoCloseMs) {
  const text = String(message == null ? '' : message);
  try {
    if (tipSink) {
      tipSink({ text: text, title: title || '提示', autoCloseMs: autoCloseMs || 0 });
      return;
    }
  } catch (e) {
    // sink 异常时继续降级，不阻塞调用方
  }
  try {
    // eslint-disable-next-line no-console
    console.log('[tip] ' + text);
  } catch (e) {
    // 无控制台时静默
  }
}

/* ------------------------------------------------------------------ *
 * localStorage 读写（无后端、无网络请求）+ 三层数据保护
 * ------------------------------------------------------------------ */

/** 解析出的值必须与 fallback 同型，避免损坏数据被当成有效值读取。 */
function typeMatches(parsed, fallback) {
  if (Array.isArray(fallback)) return Array.isArray(parsed);
  if (fallback && typeof fallback === 'object') {
    return !!parsed && typeof parsed === 'object' && !Array.isArray(parsed);
  }
  if (typeof fallback === 'string') return typeof parsed === 'string';
  if (typeof fallback === 'boolean' || typeof fallback === 'number') {
    return typeof parsed === typeof fallback;
  }
  return true;
}

function parseStored(raw, fallback) {
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed == null || !typeMatches(parsed, fallback)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

/** 读业务数据：主 key 损坏 / 缺失时自动从影子备份恢复并回写主 key。 */
export function loadJSON(key, fallback) {
  try {
    const main = parseStored(window.localStorage.getItem(key), fallback);
    if (main != null) return main;
    const backup = parseStored(window.localStorage.getItem(key + BAK_SUFFIX), fallback);
    if (backup != null) {
      try { window.localStorage.setItem(key, JSON.stringify(backup)); } catch (e) { /* 忽略 */ }
      return backup;
    }
  } catch (e) {
    // localStorage 整体不可用（隐私模式 / WebView 异常）：静默用默认值
  }
  return fallback;
}

/** 写业务数据：主 key + 影子备份双写，写后读回校验；配额不足时清快照重试。 */
export function saveJSON(key, value) {
  let text;
  try { text = JSON.stringify(value); } catch (e) { return false; }
  let ok = false;
  try {
    window.localStorage.setItem(key, text);
    ok = window.localStorage.getItem(key) === text;
  } catch (e) { ok = false; }
  if (!ok) {
    // 最可能是 QuotaExceeded：快照是可重建的冗余，先腾出空间再写一次业务数据。
    try { window.localStorage.removeItem(SNAPSHOT_KEY); } catch (e) { /* 忽略 */ }
    try { window.localStorage.removeItem(SNAPSHOT_KEY + BAK_SUFFIX); } catch (e) { /* 忽略 */ }
    try {
      window.localStorage.setItem(key, text);
      ok = window.localStorage.getItem(key) === text;
    } catch (e) { ok = false; }
  }
  // 影子备份写失败不影响主数据，静默跳过（下次写入还会再试）。
  try { window.localStorage.setItem(key + BAK_SUFFIX, text); } catch (e) { /* 忽略 */ }
  return ok;
}

/** 是否还存在任意业务数据（主 key 或影子 key）。 */
export function hasAnyStoredData() {
  try {
    return Object.keys(KEYS).some(function (k) {
      return window.localStorage.getItem(KEYS[k]) != null
        || window.localStorage.getItem(KEYS[k] + BAK_SUFFIX) != null;
    });
  } catch (e) {
    return false;
  }
}

/**
 * 快照版本迁移：按快照 v 字段把历史数据映射到当前结构，缺字段补默认值。
 * 当前 SNAPSHOT_VERSION=1 直接返回 data；未来版本在此追加 v1→v2 映射，
 * 保证旧备份在新版客户端上可恢复，且不因字段缺失抛异常。
 * @param {unknown} version 快照 v 字段（可能缺失或为 0）
 * @param {object} data 快照 data 字段
 * @returns {object} 迁移后的数据
 */
export function migrateSnapshot(version, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const v = Number(version);
  const out = Object.assign({}, data);
  if (!Number.isFinite(v) || v <= 0 || v === 1) return out;
  // 未来版本：从低到高依次迁移，例如 if (v < 2) { ... }
  return out;
}

/** 把一份快照数据逐字段写回主 key（供启动自愈复用）。 */
export function restoreSnapshotFields(data) {
  if (!data || typeof data !== 'object') return 0;
  let n = 0;
  SNAPSHOT_FIELDS.forEach(function (f) {
    const v = data[f];
    if (v == null) return;
    if (f === 'studyLog' || f === 'studyWordsLog' || f === 'wrongItems') {
      if (!Array.isArray(v)) return;
    } else if (f === 'practiceMode') {
      if (typeof v !== 'string') return;
    } else if (!v || typeof v !== 'object' || Array.isArray(v)) {
      return;
    }
    if (saveJSON(KEYS[f], v)) n += 1;
  });
  return n;
}

/** 生成全量快照文本。 */
export function snapshotText(data) {
  return JSON.stringify({
    app: 'wenyan_recite', kind: 'auto', v: SNAPSHOT_VERSION,
    at: Date.now(), data: data || {}
  });
}

/** 软件版文件备份桥接是否存在（Android MainActivity 注入）。 */
function fileBackupBridge() {
  try {
    const b = window.WenyanBackup;
    if (b && typeof b.saveBackup === 'function'
      && typeof b.loadBackup === 'function'
      && typeof b.clearBackup === 'function') return b;
  } catch (e) { /* 网页版无此桥接 */ }
  return null;
}

/** 网页版才用 IndexedDB：软件版已有 App 私有文件备份，不必重复。 */
function idbAvailable() {
  try {
    return !fileBackupBridge() && !!window.indexedDB
      && window.location.protocol !== 'file:';
  } catch (e) { return false; }
}

/** 异步把快照镜像进 IndexedDB（网页版），失败静默。 */
function idbPut(text) {
  if (!idbAvailable()) return;
  try {
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = function () {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = function () {
      try {
        const db = req.result;
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(text, IDB_KEY);
        tx.oncomplete = function () { db.close(); };
        tx.onerror = function () { db.close(); };
      } catch (e) { /* 忽略 */ }
    };
    req.onerror = function () { /* 忽略 */ };
  } catch (e) { /* 忽略 */ }
}

/**
 * 写全量自动快照：localStorage 双写 + 软件版 App 私有文件 + 网页版 IndexedDB。
 * @returns {boolean} localStorage 主快照是否写入成功
 */
export function saveSnapshot(data) {
  const text = snapshotText(data);
  let ok = false;
  try {
    window.localStorage.setItem(SNAPSHOT_KEY, text);
    ok = window.localStorage.getItem(SNAPSHOT_KEY) === text;
  } catch (e) { ok = false; }
  try { window.localStorage.setItem(SNAPSHOT_KEY + BAK_SUFFIX, text); } catch (e) { /* 忽略 */ }
  try {
    const bridge = fileBackupBridge();
    if (bridge) bridge.saveBackup(text);
  } catch (e) { /* 忽略 */ }
  idbPut(text);
  return ok;
}

/** 同步读快照：localStorage 主 / 影子 → 软件版 App 私有文件。 */
export function readSnapshot() {
  const candidates = [];
  try {
    candidates.push(window.localStorage.getItem(SNAPSHOT_KEY));
    candidates.push(window.localStorage.getItem(SNAPSHOT_KEY + BAK_SUFFIX));
  } catch (e) { /* 忽略 */ }
  try {
    const bridge = fileBackupBridge();
    if (bridge) candidates.push(bridge.loadBackup());
  } catch (e) { /* 忽略 */ }
  for (let i = 0; i < candidates.length; i += 1) {
    const raw = candidates[i];
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.app === 'wenyan_recite' && parsed.kind === 'auto'
        && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
        return migrateSnapshot(parsed.v, parsed.data);
      }
    } catch (e) { /* 换下一个来源 */ }
  }
  return null;
}

/** 启动同步自愈：业务数据全空但快照还在时，把快照写回主 key。 */
export function restoreFromLocalOrFile() {
  try {
    if (hasAnyStoredData()) return 0;
    const data = readSnapshot();
    return data ? restoreSnapshotFields(data) : 0;
  } catch (e) {
    return 0;
  }
}

/**
 * 启动异步自愈（网页版）：localStorage 被清但 IndexedDB 镜像还在时恢复。
 * 带超时兜底，绝不阻塞 App 挂载；软件版有文件备份，直接跳过。
 * @returns {Promise<number>} 恢复的字段数
 */
export function restoreFromIndexedDb(timeoutMs) {
  return new Promise(function (resolve) {
    let done = false;
    function finish(n) { if (!done) { done = true; resolve(n || 0); } }
    if (!idbAvailable() || hasAnyStoredData()) { finish(0); return; }
    const timer = setTimeout(function () { finish(0); }, Math.max(300, timeoutMs || 900));
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = function () {
        try {
          const db = req.result;
          const tx = db.transaction(IDB_STORE, 'readonly');
          const get = tx.objectStore(IDB_STORE).get(IDB_KEY);
          get.onsuccess = function () {
            let n = 0;
            try {
              const text = get.result;
              if (typeof text === 'string' && text) {
                const parsed = JSON.parse(text);
                if (parsed && parsed.app === 'wenyan_recite' && parsed.data) {
                  n = restoreSnapshotFields(migrateSnapshot(parsed.v, parsed.data));
                }
              }
            } catch (e) { /* 忽略 */ }
            try { db.close(); } catch (e) { /* 忽略 */ }
            clearTimeout(timer); finish(n);
          };
          get.onerror = function () {
            try { db.close(); } catch (e) { /* 忽略 */ }
            clearTimeout(timer); finish(0);
          };
        } catch (e) { clearTimeout(timer); finish(0); }
      };
      req.onerror = function () { clearTimeout(timer); finish(0); }
    } catch (e) { clearTimeout(timer); finish(0); }
  });
}

/** 主动重置：主 key、影子、快照、外部备份一起清，避免重置后被备份「复活」。 */
export function clearAllKeys() {
  try {
    Object.keys(KEYS).forEach(function (k) {
      window.localStorage.removeItem(KEYS[k]);
      window.localStorage.removeItem(KEYS[k] + BAK_SUFFIX);
    });
    window.localStorage.removeItem(SNAPSHOT_KEY);
    window.localStorage.removeItem(SNAPSHOT_KEY + BAK_SUFFIX);
  } catch (e) {
    return false;
  }
  try {
    const bridge = fileBackupBridge();
    if (bridge) bridge.clearBackup();
  } catch (e) { /* 忽略 */ }
  // 网页版 IndexedDB 镜像也清掉，避免重置后异步恢复把旧数据带回来。
  if (idbAvailable()) {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onsuccess = function () {
        try {
          const db = req.result;
          if (db.objectStoreNames.contains(IDB_STORE)) {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(IDB_KEY);
            tx.oncomplete = function () { db.close(); };
          } else { db.close(); }
        } catch (e) { /* 忽略 */ }
      };
      req.onerror = function () { /* 忽略 */ };
    } catch (e) { /* 忽略 */ }
  }
  return true;
}

export function clampNum(v, min, max, dflt) {
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(min, Math.min(max, n));
}

export function clampInt(v, min, max, dflt) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return dflt;
  return Math.max(min, Math.min(max, n));
}

export function loadSettings() {
  const fulfilled = loadJSON(KEYS.settings, {});
  const merged = Object.assign({}, DEFAULT_SETTINGS, fulfilled && typeof fulfilled === 'object' ? fulfilled : {});
  const scale = Number(merged.fontScale);
  merged.fontScale = Number.isFinite(scale) && scale >= 0.85 && scale <= 1.25 ? scale : 1;
  return merged;
}

/* ------------------------------------------------------------------ *
 * glossesTooClose：干扰项判重，算法完全沿用参考项目 meaningsTooClose()
 * （main.jsx:10079~10111）。三条确定性规则：
 *   ① 去标点后相同 / 包含关系
 *   ② 汉字 Jaccard >= 0.6
 *   ③ 4 字以内编辑距离 <= 1
 * 仅在清洗字符集上补入 '/' 与直角/书名引号，以适配文言义项文本。
 * ------------------------------------------------------------------ */
export function meaningKey(s) {
  return String(s == null ? '' : s)
    .replace(/[\s，,。；;、：:（）()【】\[\]…·.．!！?？~～\-/|「」『』《》"'<>]/g, '');
}

export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function glossesTooClose(a, b) {
  const A = meaningKey(a);
  const B = meaningKey(b);
  if (!A || !B) return true;
  if (A === B) return true;
  if (A.indexOf(B) >= 0 || B.indexOf(A) >= 0) return true;
  const sa = new Set(Array.from(A));
  const sb = new Set(Array.from(B));
  let inter = 0;
  sa.forEach(function (c) { if (sb.has(c)) inter += 1; });
  const union = sa.size + sb.size - inter;
  if (union > 0 && inter / union >= 0.6) return true;
  if (A.length <= 4 && B.length <= 4 && editDistance(A, B) <= 1) return true;
  return false;
}

/* ------------------------------------------------------------------ *
 * Q2 填空模式的等价判定规则（确定性、无歧义，规则文本同时展示在 UI 上）：
 *   1) 去除全部标点、空白、括号及其中的说明文字后做精确比对；
 *   2) 参考答案按 '/' '、' '，' 拆成若干等同说法，命中任一即判对；
 *   3) 不做模糊包含、不做同义词联想，避免「差不多就算对」的歧义。
 * ------------------------------------------------------------------ */
export function normalizeAnswer(s) {
  return String(s == null ? '' : s)
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[\s，,。；;、：:（）()【】\[\]…·.．!！?？~～\-/|「」『』《》"'<>]/g, '')
    .toLowerCase();
}

export function isModernAnswerEquivalent(input, correctModern) {
  const a = normalizeAnswer(input);
  if (!a) return false;
  const raw = String(correctModern == null ? '' : correctModern);
  const variants = raw.split(/[/、,，]/).map(normalizeAnswer).filter(Boolean);
  if (variants.some(function (v) { return v === a; })) return true;
  return normalizeAnswer(raw) === a;
}

/* ------------------------------------------------------------------ *
 * 通用工具
 * ------------------------------------------------------------------ */
export function shuffleArray(input) {
  const arr = Array.isArray(input) ? input.slice() : [];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

export function dateKey(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export function computeStreak(studyLog) {
  const dates = new Set((Array.isArray(studyLog) ? studyLog : []).map(function (e) { return e && e.date; }).filter(Boolean));
  if (!dates.size) return 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  // 按本地日历日逐日回退，避免跨夏令时日固定减 86400000 造成重复或漏算一天。
  if (!dates.has(dateKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  for (let i = 0; i < 3660; i += 1) {
    if (!dates.has(dateKey(cursor.getTime()))) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * 背群英式「温习」：把**回答过的题目**按原句原义重做，而不是只挑错题、
 * 也不是跳去错词本。studyLog 每条含 unitId（词 + 义项 + 例句三元组），
 * 从最新一条往前去重，映射回 index.allUnits 里对应的练习单元。
 *
 * 只认 unitId，不认 exampleId：studyLog 存的是完整 unitId，而
 * index.exampleById 以 exampleId 为键，二者不能直接互换。
 * 词库升级后若某条记录已不在索引里会被跳过，不会让温习崩掉。
 *
 * @param {Array} studyLog 作答记录（app.studyLog）
 * @param {object} index buildIndex() 产物
 * @param {number} [limit] 最多取多少条，默认 ROUND_SIZE * 3
 * @returns {Array} 练习单元数组，可直接交给 app.startReview
 */
export function buildReviewUnits(studyLog, index, limit) {
  const log = Array.isArray(studyLog) ? studyLog : [];
  const units = index && Array.isArray(index.allUnits) ? index.allUnits : [];
  const byUnitId = {};
  units.forEach(function (u) { if (u && u.unitId) byUnitId[u.unitId] = u; });

  const cap = Number(limit) > 0 ? Math.floor(Number(limit)) : ROUND_SIZE * 3;
  const seen = new Set();
  const out = [];
  for (let i = log.length - 1; i >= 0 && out.length < cap; i -= 1) {
    const id = log[i] && log[i].unitId;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const unit = byUnitId[id];
    if (unit) out.push(unit);
  }
  return out;
}

export function nextDue(box, fromTs) {
  const days = BOX_DAYS[box] || 0;
  return Number(fromTs || Date.now()) + days * 86400000;
}

/* ------------------------------------------------------------------ *
 * 句法成分 / 词性（高考「先判成分、再定释义」的判分依据）
 * ------------------------------------------------------------------ */

/** 义项词性：优先取 gloss 开头自报的词性，其次退回词条主词性。 */
export function sensePos(sense, word) {
  if (sense && SENSE_POS[sense.id]) return SENSE_POS[sense.id];
  const gloss = String(sense && sense.gloss ? sense.gloss : '');
  const head = gloss.split(/[，,；;]/)[0] || '';
  const alias = {
    '结构助词': '助词',
    '人称代词': '代词',
    '指示代词': '代词',
    '疑问代词': '代词',
    '语气副词': '副词',
    '固定结构': '其他',
    '形容词词尾': '其他'
  };
  const keys = Object.keys(alias).sort(function (a, b) { return b.length - a.length; });
  for (let i = 0; i < keys.length; i += 1) {
    if (head.indexOf(keys[i]) >= 0) return alias[keys[i]];
  }
  const m = head.match(/(名词|动词|形容词|副词|代词|介词|连词|助词|语气词|兼词|数词|量词)/);
  if (m) return m[1];
  const fallback = String((word && word.pos) || '其他').split('/')[0].trim();
  return fallback || '其他';
}

/** 由词性推定义项在句中的典型成分。 */
function defaultComp(pos) {
  if (pos === '副词' || pos === '兼词') return '状语';
  if (pos === '动词' || pos === '形容词') return '谓语';
  if (pos === '数词' || pos === '量词') return '定语';
  if (pos === '名词' || pos === '代词') return '宾语';
  return '不作句子成分';
}

/** 某义项在某句中的成分：例句级覆盖 > 义项级标注 > 词性默认。 */
export function componentOf(sense, word, exampleId) {
  if (exampleId && EXAMPLE_COMP[exampleId]) return EXAMPLE_COMP[exampleId];
  if (sense && SENSE_COMP[sense.id]) return SENSE_COMP[sense.id];
  return defaultComp(sensePos(sense, word));
}

/** 成分是否“有明确依据”：例句级 / 义项级显式标注，而非按词性硬推的默认值。 */
export function explicitCompOf(sense, exampleId) {
  if (exampleId && EXAMPLE_COMP[exampleId]) return EXAMPLE_COMP[exampleId];
  if (sense && SENSE_COMP[sense.id]) return SENSE_COMP[sense.id];
  return '';
}

/** 去掉书名号并压平空白，用于例句出处与课文篇名互比。 */
function cleanTitle(s) {
  return String(s || '').replace(/[《》]/g, '').replace(/[，,；;]/g, ' ').trim();
}

/** 取篇名首段（处理「史记·淮阴侯列传」这类带子篇名的出处）。 */
function titleHead(s) {
  const c = cleanTitle(s);
  const m = c.split(/[·\s]/)[0];
  return m || c;
}

/**
 * 课文逐字标注：为本篇里命中的某个词条，找到它在这篇课文中真正对应的考点例句，
 * 据此给出「成分」与「义项」。
 *
 * 匹配规则（按考点例句匹配，避免凭词性硬推）：
 *   - 遍历该词全部义项的全部例句，例句出处（example.source）与课文篇名 / 书名能对应上，
 *     才算“这篇课文里的这个字”对应的例句；
 *   - 命中的例句里，优先取成分有明确依据（EXAMPLE_COMP / SENSE_COMP）的那条，返回其成分；
 *   - 其余命中的例句只提供义项（用于显示义译），成分留空——
 *     不在高考考察范围、或只能靠词性硬推的成分，一律不判断。
 *
 * @returns {{sense:object, comp:string, unitId:?string}|null}
 */
export function matchTextUnit(word, textObj, index) {
  if (!word || !textObj) return null;
  const title = cleanTitle(textObj.title);
  const book = cleanTitle(textObj.book);
  const tHead = titleHead(textObj.title);
  const bHead = titleHead(textObj.book);
  let found = false;
  let result = null;
  let fallback = null;
  (word.senses || []).forEach(function (s) {
    if (found) return;
    const units = (index && index.senseUnits && index.senseUnits[s.id]) || [];
    units.forEach(function (u) {
      if (found) return;
      const src = cleanTitle(u.example && u.example.source);
      if (!src) return;
      const matched = src === title || src === book
        || src.indexOf(title) >= 0 || title.indexOf(src) >= 0
        || src.indexOf(book) >= 0 || book.indexOf(src) >= 0
        || src === tHead || src === bHead
        || tHead.indexOf(src) >= 0 || bHead.indexOf(src) >= 0
        || src.indexOf(tHead) >= 0 || src.indexOf(bHead) >= 0;
      if (!matched) return;
      const comp = explicitCompOf(s, u.exampleId);
      if (comp) { result = { sense: s, comp: comp, unitId: u.unitId }; found = true; }
      else if (!fallback) { fallback = { sense: s, comp: '', unitId: u.unitId }; }
    });
  });
  return result || fallback;
}

/* ------------------------------------------------------------------ *
 * 数据索引：把 wordBank.js 的导出派生为应用可直接消费的结构。
 * 不新增任何例句、不修改任何字段值。
 * ------------------------------------------------------------------ */
export function buildIndex() {
  const wordById = {};
  const senseById = {};
  const exampleById = {};
  const unitById = {};
  const allSenses = [];
  const allUnits = [];
  const sourceExamples = [];
  const charToWords = {};
  const senseUnits = {};

  words.forEach(function (w) {
    wordById[w.id] = w;
    (charToWords[w.char] = charToWords[w.char] || []).push(w);
    const senses = Array.isArray(w.senses) ? w.senses : [];
    senses.forEach(function (s) {
      const sensePosValue = sensePos(s, w);
      // 补充例句（examplesExtra）挂在义项末尾：只做数据扩容，不改原词条字段。
      const extra = Array.isArray(examplesExtra[s.id]) ? examplesExtra[s.id] : [];
      const examples = (Array.isArray(s.examples) ? s.examples : []).concat(extra);
      const sense = Object.assign({}, s, {
        wordId: w.id,
        wordChar: w.char,
        wordPinyin: w.pinyin,
        wordCategory: w.category,
        wordSummary: w.summary,
        pos: sensePosValue,
        comp: componentOf(s, w, ''),
        examples: examples
      });
      senseById[s.id] = sense;
      allSenses.push(sense);
      senseUnits[s.id] = senseUnits[s.id] || [];
      examples.forEach(function (ex, i) {
        const exampleId = s.id + '#e' + (i + 1);
        const unit = {
          unitId: w.id + '|' + s.id + '|' + exampleId,
          wordId: w.id,
          senseId: s.id,
          exampleId: exampleId,
          exampleIndex: i,
          word: w,
          sense: sense,
          example: ex,
          comp: componentOf(s, w, exampleId)
        };
        allUnits.push(unit);
        senseUnits[s.id].push(unit);
        exampleById[exampleId] = unit;
        unitById[unit.unitId] = unit;
        sourceExamples.push(Object.assign({}, ex, {
          kind: 'word',
          wordId: w.id,
          senseId: s.id,
          unitId: unit.unitId,
          targetChar: w.char,
          context: ex.context || ''
        }));
      });
    });
  });

  // 高考真题语境：原文句子 + 本库义项一一对上，单独打 exam 标记，
  // 供「例句范围 = 高考真题」筛选用，不混入课内 / 课外两类。
  examExamples.forEach(function (e) {
    const w = wordById[e.wordId];
    const sense = senseById[e.senseId];
    if (!w || !sense) return;
    const example = {
      text: e.text,
      source: e.source,
      wordTranslation: e.wordTranslation,
      exam: true
    };
    const unit = {
      unitId: w.id + '|' + sense.id + '|' + e.id,
      wordId: w.id,
      senseId: sense.id,
      exampleId: e.id,
      exampleIndex: 0,
      word: w,
      sense: sense,
      example: example,
      comp: componentOf(sense, w, '')
    };
    allUnits.push(unit);
    (senseUnits[sense.id] = senseUnits[sense.id] || []).push(unit);
    exampleById[e.id] = unit;
    unitById[unit.unitId] = unit;
    sourceExamples.push(Object.assign({}, example, {
      kind: 'word',
      wordId: w.id,
      senseId: sense.id,
      unitId: unit.unitId,
      targetChar: w.char,
      context: ''
    }));
  });

  syntaxPatterns.forEach(function (p) {
    const examples = Array.isArray(p.examples) ? p.examples : [];
    examples.forEach(function (ex) {
      sourceExamples.push(Object.assign({}, ex, {
        kind: 'pattern',
        patternId: p.id,
        patternName: p.name,
        targetChar: '',
        era: '',
        context: ex.analysis || '',
        analysis: ex.analysis || ''
      }));
    });
  });

  // 课内文言文原文用例：按句切分，把每句归到它包含的考点字上。
  // 这样每个词条都能额外获得一批「真实、可溯源」的原文例句，且零编造。
  const sentences = [];
  texts.forEach(function (t) {
    (t.paragraphs || []).forEach(function (para) {
      const parts = para.match(/[^。！？；]+[。！？；]?/g) || [];
      parts.forEach(function (s) {
        const txt = s.trim();
        if (txt) sentences.push({ text: txt, source: '《' + t.title + '》', author: t.author, era: t.era, textId: t.id });
      });
    });
  });
  const charUsages = {};
  sentences.forEach(function (item) {
    const seen = new Set();
    for (let i = 0; i < item.text.length; i += 1) {
      const ch = item.text[i];
      if (seen.has(ch) || !charToWords[ch]) continue;
      seen.add(ch);
      (charUsages[ch] = charUsages[ch] || []).push(item);
    }
  });

  return {
    wordById: wordById,
    senseById: senseById,
    exampleById: exampleById,
    unitById: unitById,
    allSenses: allSenses,
    allUnits: allUnits,
    senseUnits: senseUnits,
    sourceExamples: sourceExamples,
    charToWords: charToWords,
    charUsages: charUsages
  };
}

/* ------------------------------------------------------------------ *
 * 词库筛选：全库只有「实词库 / 虚词库」两大板块，库内词性只作筛选条
 * ------------------------------------------------------------------ */

/** 高考 120 必考实词之外、本库额外收录的高频补充字（不计入 120）。 */
export const EXTRA_WORDS = Object.freeze(['求', '向', '业']);

/** 兼类字：主词条在虚词库，同时承担实词考点（何 / 乃 / 若）。 */
export const CROSS_CATEGORY = Object.freeze({ 何: '实词', 乃: '实词', 若: '实词' });

/** 词条是否属于某一大板块（含兼类）。 */
export function wordInCategory(w, category) {
  if (!w) return false;
  if (!category || category === 'all') return true;
  if (w.category === category) return true;
  return (w.alsoCategory || CROSS_CATEGORY[w.char] || '') === category;
}

/** 去掉拼音声调，用于稳定排序（带调字符的 localeCompare 结果不可靠）。 */
function plainPinyin(w) {
  return String((w && w.pinyin) || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** 某板块下的全部词条：必考字在前，补充字在后，各自按拼音排序。 */
export function wordsInCategory(category, allWords) {
  const list = (Array.isArray(allWords) ? allWords : words).filter(function (w) {
    return wordInCategory(w, category);
  });
  return list.sort(function (a, b) {
    const ae = EXTRA_WORDS.indexOf(a.char) >= 0 ? 1 : 0;
    const be = EXTRA_WORDS.indexOf(b.char) >= 0 ? 1 : 0;
    if (ae !== be) return ae - be;
    return plainPinyin(a).localeCompare(plainPinyin(b));
  });
}

/** 板块统计：必考 N 个 + 补充 M 个（实词 120+3 / 虚词 18+0）。 */
export function categoryCount(category, allWords) {
  const list = wordsInCategory(category, allWords);
  const extra = list.filter(function (w) { return EXTRA_WORDS.indexOf(w.char) >= 0; }).length;
  return { total: list.length, staple: list.length - extra, extra: extra };
}

/** 取某词库下实际出现的词性及词条数，按词条数降序。category 传 'all' 表示不限库。 */
export function posGroups(category) {
  const scoped = (!category || category === 'all')
    ? words
    : words.filter(function (w) { return wordInCategory(w, category); });
  const map = new Map();
  scoped.forEach(function (w) {
    // pos 可能是「名词/动词」，取主词性归类，与词库页分组口径一致
    const key = String(w.pos || '其他').split('/')[0].trim() || '其他';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(function (pair) { return { pos: pair[0], count: pair[1] }; })
    .sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return String(a.pos).localeCompare(String(b.pos), 'zh');
    });
}

/** 该词条是否属于指定词性与词库。pos 为 'all' 时不限词性。 */
export function wordMatches(w, category, pos) {
  if (!wordInCategory(w, category)) return false;
  if (pos && pos !== 'all') {
    const main = String(w.pos || '其他').split('/')[0].trim() || '其他';
    if (main !== pos) return false;
  }
  return true;
}

/** 按「词库 + 词性」取练习单元；两者都为 all 时取全库。 */
export function unitsForFilter(category, pos, index) {
  const all = index.allUnits;
  if ((!category || category === 'all') && (!pos || pos === 'all')) return all.slice();
  return all.filter(function (u) { return wordMatches(u.word, category, pos); });
}

/** 按「课内 / 课外 / 真题」过滤例句；scope 为 all 时不过滤。
 *  in = 严格课内出处；out = 课外；exam = 高考真题；三者互不重叠。 */
export function filterByScope(units, scope) {
  if (!scope || scope === 'all') return units.slice();
  return units.filter(function (u) {
    const ex = u.example || {};
    if (scope === 'exam') return !!ex.exam;
    if (scope === 'in') return isInClassSource(ex.source);
    // out = 课外
    if (ex.exam) return false;
    return !isInClassSource(ex.source);
  });
}

/** 判断某出处标题是否已收录为课内文言文原文（用于控制「课文原文」按钮显隐）。 */
export function sourceHasText(title, allTexts) {
  const clean = String(title || '').replace(/[《》]/g, '').trim();
  if (!clean) return false;
  const list = Array.isArray(allTexts) ? allTexts : texts;
  return list.some(function (t) {
    if (t.title === clean) return true;
    return clean.indexOf(t.title) >= 0 || t.title.indexOf(clean) >= 0;
  });
}

/**
 * 每日任务计算（配合艾宾浩斯记忆法）。
 * 返回今日需要完成的学习量：到期温习数、新学推荐数、今日已答数。
 */
export function dailyTasks(studyLog, srs, index, now, srsOn) {
  const ts = Number(now || Date.now());
  const today = dateKey(ts);
  const log = Array.isArray(studyLog) ? studyLog : [];
  const todayCount = log.filter(function (e) { return e.date === today; }).length;

  // 到期温习数：只有开启艾宾浩斯（srsOn）时才按记忆曲线的 due 统计。
  // 关闭记忆法时按冷却/新学排期，due 不再具备「今日到期」含义，
  // 否则「我的」页会错误显示「艾宾浩斯已开启 / X 句到期温习」。
  // 不传 srsOn 时按开启处理（向后兼容旧调用）。
  const useSrs = srsOn !== false;
  const srsMap = srs && typeof srs === 'object' ? srs : {};
  const allUnits = index && Array.isArray(index.allUnits) ? index.allUnits : [];
  let dueCount = 0;
  if (useSrs) {
    allUnits.forEach(function (u) {
      const rec = srsMap[u.unitId];
      if (rec && rec.due && Number(rec.due) <= ts) dueCount += 1;
    });
  }

  // 新学推荐：如果没有到期项，推荐学新词
  const newTarget = dueCount > 0 ? 0 : Math.min(10, Math.max(5, allUnits.length - log.length));
  const total = dueCount + newTarget;

  return {
    todayDone: todayCount,
    dueReview: dueCount,
    newLearn: newTarget,
    total: total,
    progress: total > 0 ? Math.min(100, Math.round((todayCount / total) * 100)) : 0
  };
}

/** 闪卡背词用：按「词库 + 词性」取词条。 */
export function wordsForFilter(category, pos, allWords) {
  return (Array.isArray(allWords) ? allWords : words).filter(function (w) {
    return wordMatches(w, category, pos);
  });
}

/* ------------------------------------------------------------------ *
 * 干扰项生成（PRD §5.2 S2/S3，对齐参考项目 options + meaningsTooClose）
 * ------------------------------------------------------------------ */
function makeOptions(correctText, pool, pickText) {
  const candidates = pool
    .map(pickText)
    .filter(function (t) { return typeof t === 'string' && t.trim() && t !== correctText; });

  let chosen = [];
  let clean = false;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const shuffled = shuffleArray(candidates);
    chosen = [];
    for (let i = 0; i < shuffled.length && chosen.length < 3; i += 1) {
      const t = shuffled[i];
      if (glossesTooClose(t, correctText)) continue;
      if (chosen.some(function (c) { return glossesTooClose(t, c); })) continue;
      chosen.push(t);
    }
    if (chosen.length === 3) { clean = true; break; }
  }

  // 仍冲突则降级为 3 选项（PRD §5.2 第 4 条），并在解析区标注。
  let distractors = chosen.slice(0, 3);
  if (!clean && distractors.length < 2) {
    shuffleArray(candidates).forEach(function (t) {
      if (distractors.length >= 2) return;
      if (t === correctText || distractors.indexOf(t) >= 0) return;
      distractors.push(t);
    });
  }
  if (!clean) distractors = distractors.slice(0, 2);

  const options = shuffleArray([correctText].concat(distractors));
  return {
    options: options,
    answerIndex: options.indexOf(correctText),
    degraded: !clean
  };
}

/**
 * 构造一道题的两问。
 * 两类题都不使用「同字他义」作干扰项：同一个字在选项里出现两种现代义译，
 * 会让人误以为词条释义自相矛盾。干扰项一律取他词义项。
 * 简单档取全部他词义项；困难档优先同类别（实词 / 虚词）义项，更易混。
 * 选项只显示 modern，不显示所属词，避免「看词猜答案」的漏题。
 */
export function buildQuestion(unit, index, difficulty) {
  const hard = difficulty === 'hard';
  const senses = index.allSenses;
  const sameWord = senses.filter(function (s) { return s.wordId === unit.wordId && s.id !== unit.senseId; });
  const sameCategory = senses.filter(function (s) { return s.wordId !== unit.wordId && s.wordCategory === unit.wordCategory; });
  const others = senses.filter(function (s) { return s.wordId !== unit.wordId && s.wordCategory !== unit.wordCategory; });

  const q1Pool = hard
    ? sameWord.concat(sameCategory, others)
    : sameCategory.concat(others);
  // Q2 只用他词义项，且排除与本字任一义项同写的选项：
  // 同一个字在一次作答里出现两种「现代义译」，会让人以为释义自相矛盾。
  const ownModerns = new Set((unit.word.senses || []).map(function (s) { return s.modern; }));
  const q2Pool = sameCategory.concat(others).filter(function (s) { return !ownModerns.has(s.modern); });

  // Q1 先判成分：正确项来自例句级/义项级标注，干扰项取「最易混的相邻成分」，
  // 避免出现「主语 vs 补语」这种一眼排除的组合。
  const correctComp = unit.comp || componentOf(unit.sense, unit.word, unit.exampleId);
  const NEAR = {
    '不作句子成分': ['状语', '定语', '谓语'],
    '状语': ['定语', '补语', '谓语'],
    '定语': ['状语', '宾语', '主语'],
    '宾语': ['主语', '定语', '状语'],
    '主语': ['宾语', '定语', '谓语'],
    '谓语': ['状语', '定语', '宾语'],
    '补语': ['状语', '定语', '宾语']
  };
  const nearPool = (NEAR[correctComp] || []).filter(function (c) { return c !== correctComp; });
  const extraPool = COMPONENTS.filter(function (c) { return c !== correctComp && nearPool.indexOf(c) < 0; });
  const compDistractors = shuffleArray(nearPool).concat(shuffleArray(extraPool)).slice(0, 3);
  const compOptions = shuffleArray([correctComp].concat(compDistractors));
  const q1 = {
    options: compOptions,
    answerIndex: compOptions.indexOf(correctComp),
    degraded: false,
    comp: correctComp,
    pos: unit.sense.pos || sensePos(unit.sense, unit.word)
  };

  // Q2 再定释义：干扰项从他词义项中取，绝不取同字他义。
  const q2 = makeOptions(unit.sense.modern, q2Pool, function (s) { return s.modern; });
  return { q1: q1, q2: q2, degraded: q2.degraded };
}

/** 义项短标签：用于「全部义项」总览，去掉括号补充与「/」并列的后半段。 */
export function shortModern(modern) {
  const raw = String(modern || '');
  const cut = raw.replace(/（[^）]*）/g, '').split(/[\/／]/)[0].trim();
  return cut || raw;
}

/**
 * 只取「与本义项例句对得上」的词类活用 / 古今异义。
 * 词条级数据往往只对应某一个义项，挂到别的义项上会显得答非所问。
 */
export function senseNotes(word, sense) {
  const texts = (Array.isArray(sense && sense.examples) ? sense.examples : [])
    .map(function (e) { return String(e.text || ''); })
    .filter(Boolean);
  function pick(box) {
    const items = box && Array.isArray(box.items) ? box.items : [];
    return items.filter(function (it) {
      const t = String(it.text || '');
      if (!t) return false;
      return texts.some(function (x) { return x.indexOf(t) >= 0 || t.indexOf(x) >= 0; });
    });
  }
  const ancientBox = word && word.ancientModern;
  const flexBox = word && word.flexUsage;
  return {
    ancient: ancientBox && ancientBox.has ? { has: true, items: pick(ancientBox) } : { has: false, items: [] },
    flex: flexBox && flexBox.has ? { has: true, items: pick(flexBox) } : { has: false, items: [] }
  };
}

/* ------------------------------------------------------------------ *
 * 关联词：易混 / 近义 / 反义（对齐「背群英」的词条关联网络）
 * ------------------------------------------------------------------ */
const RELATED_KEYS = ['confuse', 'near', 'anti'];

/**
 * 取某词的关联词，统一成 [{ char, why }]。
 * 传入 index 时只保留**词库内已收录**的字：点进去一定看得到词条，不留死链。
 * 库里没收录的辨析不再展示（v1.8 起）。
 */
export function relatedOf(word, index) {
  const raw = (word && wordRelated[word.id]) || {};
  const known = index && index.charToWords ? index.charToWords : null;
  const out = { confuse: [], near: [], anti: [] };
  RELATED_KEYS.forEach(function (k) {
    const list = Array.isArray(raw[k]) ? raw[k] : [];
    out[k] = list.map(function (it) {
      return typeof it === 'string' ? { char: it, why: '' } : { char: it.char, why: it.why || '' };
    }).filter(function (it) {
      if (!it.char) return false;
      if (!known) return true;
      if (word && it.char === word.char) return false;
      return !!known[it.char];
    });
  });
  return out;
}

/** 关联词是否为空（空则不渲染模块）。 */
export function hasRelated(word, index) {
  const r = relatedOf(word, index);
  return r.confuse.length + r.near.length + r.anti.length > 0;
}

/**
 * 特殊句式例句适配成同样的四段展示单元：
 * 原句 -> 语境(analysis) -> 义项释义(句式定义) -> 现代义译(全句译文)。
 * 不新增例句，只复用 wordBank.js 中 syntaxPatterns[].examples 的既有字段。
 */
export function patternUnit(pattern, example) {
  return {
    unitId: 'pattern|' + pattern.id + '|' + example.text,
    wordId: '',
    senseId: pattern.id,
    exampleId: pattern.id,
    word: { char: pattern.name, pinyin: '', category: '句式', summary: pattern.definition },
    sense: { gloss: pattern.name + '：' + pattern.definition, modern: example.translation || '' },
    example: {
      text: example.text,
      source: example.source || '',
      author: example.author || '',
      era: example.era || '',
      context: example.analysis || '',
      translation: example.translation || '',
      wordTranslation: ''
    }
  };
}

/**
 * 出处页：按篇目聚合本库全部例句（词库例句 + 特殊句式例句）
 * ------------------------------------------------------------------ */
export function groupBySource(index) {
  const map = new Map();
  index.sourceExamples.forEach(function (ex) {
    const key = ex.source || '未标注出处';
    if (!map.has(key)) {
      map.set(key, { source: key, author: ex.author || '', era: ex.era || '', items: [] });
    }
    const group = map.get(key);
    if (!group.author && ex.author) group.author = ex.author;
    if (!group.era && ex.era) group.era = ex.era;
    group.items.push(ex);
  });
  return Array.from(map.values()).sort(function (a, b) {
    if (b.items.length !== a.items.length) return b.items.length - a.items.length;
    return String(a.source).localeCompare(String(b.source), 'zh');
  });
}

/* ------------------------------------------------------------------ *
 * 知识体系派生元数据（P1/P2）
 *   原则：不编造词库字段。word.importance / word.sourceTags /
 *   sense.knowledgeType / sense.importance 均为**可选**显式字段；
 *   缺失时只从现有真实字段（例句、出处、活用、古今、句式、真题、关联词）
 *   派生标签与考频档位，旧数据无字段时展示「待标注」占位，不阻塞展示。
 * ------------------------------------------------------------------ */
export const IMPORTANCE_ORDER = Object.freeze({ '高': 3, '中': 2, '低': 1 });
export const KNOWLEDGE_TYPES = Object.freeze([
  '古今异义', '词类活用', '通假字', '特殊句式', '多音字', '易混辨析', '高考真题', '语境义项'
]);

function asTagList(value) {
  if (Array.isArray(value)) return value.map(function (v) { return String(v || '').trim(); }).filter(Boolean);
  if (typeof value === 'string') return value.split(/[、,，/|]/).map(function (v) { return v.trim(); }).filter(Boolean);
  return [];
}

/** 词条/义项的知识类型标签：显式字段优先，否则从现有真实字段派生。 */
export function knowledgeTypesOf(word, sense, index) {
  const explicit = asTagList(sense && sense.knowledgeType).concat(asTagList(word && word.knowledgeType));
  if (explicit.length) return Array.from(new Set(explicit));
  const out = [];
  if (word && word.ancientModern && word.ancientModern.has && (word.ancientModern.items || []).length) out.push('古今异义');
  if (word && word.flexUsage && word.flexUsage.has && (word.flexUsage.items || []).length) out.push('词类活用');
  // 通假字：优先取词条显式 tongjia；没有时看义项释义里的「通「X」」标注（全库 13 个通假义项都用这种写法）
  if ((word && Array.isArray(word.tongjia) && word.tongjia.length)
    || /通「[^」]+」/.test(String((sense && sense.gloss) || ''))) out.push('通假字');
  if (word && Array.isArray(word.relatedPatterns) && word.relatedPatterns.length) out.push('特殊句式');
  if (word && polyphoneOf(word.char)) out.push('多音字');
  if (word && relatedOf(word, index).confuse.length) out.push('易混辨析');
  const exs = (sense && Array.isArray(sense.examples)) ? sense.examples : [];
  if (exs.some(function (e) { return !!e.exam; })) out.push('高考真题');
  return out.length ? out : ['语境义项'];
}

/** 需要人工标注的知识类型（词库暂无通假字专字段时保留「待标注」占位）。 */
export function missingKnowledgeTypes(word, sense) {
  const declared = asTagList(sense && sense.knowledgeType).concat(asTagList(word && word.knowledgeType));
  const missing = [];
  if (!asTagList(word && word.sourceTags).length) missing.push('教材/篇目标签');
  const hasTongjia = (word && Array.isArray(word.tongjia) && word.tongjia.length)
    || /通「[^」]+」/.test(String((sense && sense.gloss) || ''));
  if (!declared.length && !hasTongjia) missing.push('通假字标注');
  return missing;
}

/** 考频 / 重要度：显式 importance 优先，否则按真实语料覆盖度派生（高 / 中 / 低）。 */
export function importanceOf(word, index) {
  if (word && IMPORTANCE_ORDER[word.importance]) {
    const level = word.importance;
    return { level: level, label: '考频' + level, score: IMPORTANCE_ORDER[level], derived: false };
  }
  const senses = (word && Array.isArray(word.senses)) ? word.senses : [];
  const unitCount = senses.reduce(function (n, s) {
    return n + senseUnitsOf(s.id, index).length;
  }, 0);
  let score = 0;
  if (word && word.category === '虚词') score += 3;    // 18 个必考虚词
  if (EXTRA_WORDS.indexOf(word && word.char) >= 0) score -= 1; // 补充字
  score += Math.min(4, Math.floor(unitCount / 3));
  score += Math.min(3, ((word && word.gaokaoHints) || []).length);
  score += (word && word.relatedPatterns && word.relatedPatterns.length) ? 1 : 0;
  score += (word && word.ancientModern && word.ancientModern.has) ? 1 : 0;
  score += (word && word.flexUsage && word.flexUsage.has) ? 1 : 0;
  const level = score >= 8 ? '高' : (score >= 5 ? '中' : '低');
  return { level: level, label: '考频' + level, score: score, derived: true };
}

/** 义项排序：按显式重要度 → 例句覆盖数稳定排序，不改动原词库数组。 */
export function sortedSenses(word, index) {
  const senses = (word && Array.isArray(word.senses)) ? word.senses.slice() : [];
  return senses.map(function (s, i) { return { sense: s, i: i }; }).sort(function (a, b) {
    const ia = IMPORTANCE_ORDER[a.sense.importance] || 0;
    const ib = IMPORTANCE_ORDER[b.sense.importance] || 0;
    if (ia !== ib) return ib - ia;
    const ca = senseUnitsOf(a.sense.id, index).length;
    const cb = senseUnitsOf(b.sense.id, index).length;
    if (ca !== cb) return cb - ca;
    return a.i - b.i;
  }).map(function (row) { return row.sense; });
}

/** 出处 / 教材篇目标签：显式 sourceTags 优先，否则从例句出处去重派生。 */
export function sourceTagsOf(word, sense, index) {
  const explicit = asTagList(word && word.sourceTags);
  if (explicit.length) return explicit.slice(0, 4);
  const units = sense ? senseUnitsOf(sense.id, index) : ((word && word.senses) || []).reduce(function (acc, s) {
    return acc.concat(senseUnitsOf(s.id, index));
  }, []);
  const seen = new Set();
  units.forEach(function (u) {
    const src = String((u.example && u.example.source) || '').replace(/[《》]/g, '').trim();
    if (src) seen.add(src);
  });
  return Array.from(seen).slice(0, 4);
}

/** 错题的知识类型归类（用于错词本按知识类型筛选与高频错误统计）。 */
export const WRONG_TYPES = Object.freeze([
  '全部', '未掌握', '已掌握', '成分判断', '义译理解', '古今异义', '词类活用', '特殊句式', '出处篇目'
]);

export function wrongTypeOf(record, unit) {
  if (!record) return '义译理解';
  const explicit = record.knowledgeType;
  if (explicit && WRONG_TYPES.indexOf(explicit) >= 0 && explicit !== '全部') return explicit;
  const ex = (unit && unit.example) || {};
  const word = (unit && unit.word) || {};
  const sense = (unit && unit.sense) || {};
  if (ex.exam && /出处|篇目/.test(String(record.wrongNote || ''))) return '出处篇目';
  if (record.wrongStep === 'Q1') return '成分判断';
  const notes = senseNotes(word, sense);
  if (notes.ancient.items.length) return '古今异义';
  if (notes.flex.items.length) return '词类活用';
  if (Array.isArray(word.relatedPatterns) && word.relatedPatterns.length) return '特殊句式';
  return '义译理解';
}

/* ------------------------------------------------------------------ *
 * 简化 SM-2 的可解释提示与统计（遗忘率 / 周报）
 * ------------------------------------------------------------------ */
export function nextReviewLabel(rec, now) {
  const ts = Number(now || Date.now());
  const due = rec && Number(rec.due);
  if (!due || !Number.isFinite(due)) return '待学 · 首次作答后安排温习';
  const diff = due - ts;
  if (diff <= 0) return '已到期 · 现在可以温习';
  const mins = Math.round(diff / 60000);
  if (mins < 60) return '下次温习：' + Math.max(1, mins) + ' 分钟后';
  const days = diff / 86400000;
  if (days < 1) return '下次温习：约 ' + (diff / 3600000).toFixed(1) + ' 小时后';
  return '下次温习：' + (days >= 1.5 ? Math.round(days) : 1) + ' 天后';
}

/** 近 N 天遗忘率：未按两问全对作答占比。返回 0~100 的整数百分比。 */
export function forgettingRate(studyLog, days, now) {
  const windowDays = Number(days || 7);
  const ts = Number(now || Date.now());
  const start = ts - windowDays * 86400000;
  const log = (Array.isArray(studyLog) ? studyLog : []).filter(function (e) {
    return e && Number(e.ts || 0) >= start;
  });
  const forgot = log.filter(function (e) { return Number(e.score || 0) < 2; }).length;
  const reviews = log.filter(function (e) { return !!e.wasReview; }).length;
  return {
    total: log.length,
    forgot: forgot,
    rate: log.length ? Math.round((forgot / log.length) * 100) : 0,
    reviews: reviews
  };
}

/** 纯本地学习周报（近 7 天）：不联网、不上传、不引入外部库。 */
export function weeklyReport(appData, now) {
  const ts = Number(now || Date.now());
  const log = Array.isArray(appData.studyLog) ? appData.studyLog : [];
  const start = ts - 7 * 86400000;
  const week = log.filter(function (e) { return e && Number(e.ts || 0) >= start; });
  const idx = appData.index || {};
  const progress = appData.progress || {};
  const mastered = appData.mastered || {};
  const senses = Array.isArray(idx.allSenses) ? idx.allSenses : [];
  const masteredSenses = senses.filter(function (s) {
    return !!mastered[s.id] || senseMastery(s.id, progress, mastered, idx).mastered;
  }).length;
  const words = Array.isArray(appData.words) ? appData.words : [];
  const masteredWords = words.filter(function (w) {
    return wordMastery(w, progress, mastered, idx).mastered;
  }).length;
  const fr = forgettingRate(week, 7, ts);
  const typeCounts = {};
  const wrongItems = Array.isArray(appData.wrongItems) ? appData.wrongItems : [];
  wrongItems.forEach(function (it) {
    const t = wrongTypeOf(it, idx.exampleById ? idx.exampleById[it.exampleId] : null);
    if (t === '未掌握' || t === '已掌握' || t === '全部') return;
    typeCounts[t] = (typeCounts[t] || 0) + 1;
  });
  const topTypes = Object.keys(typeCounts).sort(function (a, b) { return typeCounts[b] - typeCounts[a]; }).slice(0, 3);
  const dates = Array.from(new Set(week.map(function (e) { return e.date; }).filter(Boolean)));
  return {
    days: 7,
    masteredWords: masteredWords,
    masteredSenses: masteredSenses,
    answered: week.length,
    wrongAdded: week.filter(function (e) { return Number(e.score || 0) < 2; }).length,
    reviews: fr.reviews,
    forgettingRate: fr.rate,
    topKnowledgeTypes: topTypes,
    activeDays: dates.length,
    streak: computeStreak(log),
    wrongTotal: wrongItems.length
  };
}

export function weeklyReportText(r) {
  return [
    '背文雁 · 本地学习周报（近 ' + r.days + ' 天）',
    '已掌握词：' + r.masteredWords + ' 个 · 已掌握义项：' + r.masteredSenses + ' 个',
    '本周作答：' + r.answered + ' 题 · 温习：' + r.reviews + ' 题 · 新增错词：' + r.wrongAdded + ' 条',
    '遗忘率：' + r.forgettingRate + '%（未按两问全对占比）',
    '高频错误知识类型：' + (r.topKnowledgeTypes.length ? r.topKnowledgeTypes.join('、') : '暂无'),
    '连续学习：' + r.streak + ' 天 · 本周活跃 ' + r.activeDays + ' 天'
  ].join('\n');
}

/**
 * 易错字 Top 榜（v1.25）：从作答日志聚合「两问未全对」的作答，按字统计出错次数。
 * 口径：
 *   - 新日志条目带 score（0~2），score < 2 即本题没拿满分；旧条目无 score 时按 ok === false 判错；
 *   - wordId 从 unitId 前缀解析（unitId = wordId|senseId|exampleId），兼容旧日志；
 *   - 只统计能解析出字的条目，最多返回 limit 条（默认 5）。
 * 返回 [{ wordId, char, n, last }]，按出错次数降序、次数相同按最近出错时间降序。
 */
export function topWrongChars(studyLog, limit) {
  const log = Array.isArray(studyLog) ? studyLog : [];
  const max = Number(limit) > 0 ? Math.floor(Number(limit)) : 5;
  const counts = new Map();
  log.forEach(function (e) {
    if (!e) return;
    const hasScore = e.score !== undefined && e.score !== null;
    const wrong = hasScore ? Number(e.score) < 2 : e.ok === false;
    if (!wrong) return;
    const wordId = String(e.unitId || '').split('|')[0] || '';
    const char = String(e.wordChar || '');
    if (!wordId || !char) return;
    const cur = counts.get(wordId) || { wordId: wordId, char: char, n: 0, last: 0 };
    cur.n += 1;
    cur.last = Math.max(cur.last, Number(e.ts || 0));
    counts.set(wordId, cur);
  });
  return Array.from(counts.values())
    .sort(function (a, b) { return b.n - a.n || b.last - a.last; })
    .slice(0, max);
}

/* ------------------------------------------------------------------ *
 * Q2 填空的「常见同义表述」模糊匹配（保留答案唯一性提示）
 *   规则：① 先走原严格等价；② 去掉「相当于 / 译为 / 含义是 / 指 / 表示 / 即」
 *   等提示前缀与括号说明后再比对；③ 仅当清洗后长度 >= 2 时允许 1 字差异或
 *   互为包含，避免单字乱命中。判为 approximate 时 UI 明示标准义译。
 * ------------------------------------------------------------------ */
const FUZZY_PREFIX = /^(相当于|含义是|译为|解释为|指的是|表示|指|即|就是|同|等于)+/;

export function fuzzyModernEquivalent(input, correctModern) {
  const strict = isModernAnswerEquivalent(input, correctModern);
  if (strict) return { ok: true, approximate: false };
  const clean = function (s) {
    return normalizeAnswer(String(s == null ? '' : s).replace(FUZZY_PREFIX, ''));
  };
  const a = clean(input);
  if (a.length < 2) return { ok: false, approximate: false };
  const raw = String(correctModern == null ? '' : correctModern);
  const variants = raw.split(/[/、,，]/).map(clean).filter(Boolean);
  const hit = variants.some(function (v) {
    if (v.length < 2) return false;
    if (v === a) return true;
    if (a.indexOf(v) >= 0 || v.indexOf(a) >= 0) return true;
    if (Math.abs(a.length - v.length) <= 1 && editDistance(a, v) <= 1) return true;
    return false;
  });
  return { ok: hit, approximate: hit };
}
