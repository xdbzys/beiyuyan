/**
 * 课文默写 · 纯逻辑层（不依赖 React / DOM，可在 Node 里单测）
 *
 * 面向「高考名篇名句默写」：把课内文言文原文按句拆开，按三种难度挖空，
 * 用户按顺序填入空缺字，逐字判对错，错句进「重练」队列。
 *
 * 三种难度：
 *   key  挖空考点字 —— 优先挖掉本库收录的 138 个实词 / 虚词（高频考点）；
 *                    命中不足 2 处时按句子长度均匀补挖，保证每句都有 2 处以上空缺。
 *   half 留半句     —— 逗号前的分句给出，逗号后（或句子的后半）留空。
 *   full 整句默写   —— 只保留句首一字与标点，其余全空。
 *
 * 判分口径与背诵页填空一致：去掉空白与标点后逐字全等才算对，不做模糊包含。
 */

/** 默写难度（与 UI 分段选择器一一对应）。 */
export const DICTATION_MODES = Object.freeze([
  { value: 'key', label: '挖空考点字' },
  { value: 'half', label: '留半句' },
  { value: 'full', label: '整句默写' }
]);

/** 每组句数：长文（如《鸿门宴》过百句）分组成每组 8 句，默完一组再下一组。 */
export const DICTATION_PAGE_SIZE = 8;

/** 默写记录本地存储键（按篇目保存最近一次成绩）。 */
export const DICTATION_STORE_KEY = 'byy_dictation_records';

/** 默写难度偏好存储键。 */
export const DICTATION_MODE_KEY = 'byy_dictation_mode';

const PUNCT_RE = /[\s，。；：！？、,.!?;:"'“”‘’「」『』（）()《》〈〉【】…—·\-]/;

/** 是否为可填空的「字」（非空白、非标点）。 */
export function isBlankable(ch) {
  return !!ch && !PUNCT_RE.test(ch);
}

/** 是否可默写的最短句：不足 3 个字的感叹/衬字（如「噫！」「嗟夫！」）不成句，不进默写。 */
export const DICTATION_MIN_CHARS = 3;

/** 一句最多挖几个空：考点字太密的超长句按均匀抽样封顶，避免一次要连写十几个空。 */
export const DICTATION_MAX_BLANKS = 8;

/** 超长句（汉字 > 24）按逗号/分号切成 ≤16 字的分句组再默写，贴合惯常的默写分句。 */
export const DICTATION_LONG_HAN = 24;
export const DICTATION_CHUNK_HAN = 16;

/** 去掉原文里的编排性括注（如《论语》十二章句末的「（《八佾》）」），默写只考正文。 */
export function cleanDictationSentence(s) {
  return String(s || '').replace(/[（(][^）)]{0,24}[）)]/g, '').trim();
}

/** 把超长句按停顿切成 ≤16 字的默写单元（保持原文顺序与标点）。 */
export function splitLongSentence(text) {
  const han = Array.from(String(text)).filter(isBlankable).length;
  if (han <= DICTATION_LONG_HAN) return [String(text)];
  const clauses = String(text).match(/[^，、；：,;:]+[，、；：,;:]?/g) || [String(text)];
  const out = [];
  let cur = '';
  let curHan = 0;
  clauses.forEach(function (cl) {
    const h = Array.from(cl).filter(isBlankable).length;
    if (cur && curHan + h > DICTATION_CHUNK_HAN) {
      out.push(cur.trim());
      cur = '';
      curHan = 0;
    }
    cur += cl;
    curHan += h;
  });
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** 按句末标点（。！？；）拆句，保留标点；空句、过短句与编排括注丢弃，超长句再按分句切分。 */
export function splitSentences(paragraphs) {
  const out = [];
  (Array.isArray(paragraphs) ? paragraphs : []).forEach(function (para, pi) {
    const text = String(para || '');
    const parts = text.match(/[^。！？；]+[。！？；]?/g) || [text];
    parts.forEach(function (part) {
      const t = cleanDictationSentence(String(part).trim());
      if (!t) return;
      splitLongSentence(t).forEach(function (piece) {
        const s = piece.trim();
        if (!s) return;
        if (Array.from(s).filter(isBlankable).length < DICTATION_MIN_CHARS) return;
        out.push({ para: pi, text: s });
      });
    });
  });
  return out;
}

/**
 * 给一句话规划空缺。
 * @param {string} sentence 句子原文
 * @param {'key'|'half'|'full'} mode 难度
 * @param {Set<string>} [charSet] 考点字集合（词库 charToWords 的键）
 * @returns {{text:string, tokens:Array<{ch:string, blank:boolean}>, answer:string, blanks:number, visible:string}}
 */
export function planSentence(sentence, mode, charSet) {
  const chars = Array.from(String(sentence || ''));
  const cand = [];
  chars.forEach(function (c, i) { if (isBlankable(c)) cand.push(i); });
  const blank = new Set();

  if (mode === 'full') {
    // 只留句首第一字作提示，其余全空
    cand.slice(1).forEach(function (i) { blank.add(i); });
  } else if (mode === 'half') {
    // 找第一个分句停顿（，、；、：），其后全部留空；没有停顿则空后半句
    let split = -1;
    for (let i = 0; i < chars.length; i += 1) {
      if (chars[i] === '，' || chars[i] === ',' || chars[i] === '；' || chars[i] === ';' || chars[i] === '：' || chars[i] === ':') {
        split = i;
        break;
      }
    }
    if (split >= 0) {
      cand.forEach(function (i) { if (i > split) blank.add(i); });
    } else {
      const start = Math.max(1, Math.floor(cand.length / 2));
      cand.slice(start).forEach(function (i) { blank.add(i); });
    }
    // 半句留空至少 2 处：不足时从后往前补（不挖句首第一字）
    if (blank.size < 2) {
      for (let k = cand.length - 2; k >= 1 && blank.size < 2; k -= 1) blank.add(cand[k]);
    }
  } else {
    // key：挖考点字
    const hits = [];
    cand.forEach(function (i) { if (charSet && charSet.has(chars[i])) { blank.add(i); hits.push(i); } });
    // 命中不足 2 处时，按句长均匀补挖（不挖句首第一字，避免整句只剩一个提示也不至于全空）
    if (blank.size < 2) {
      const pool = cand.slice(1).filter(function (i) { return !blank.has(i); });
      const need = Math.min(pool.length, Math.max(2, Math.round(cand.length / 4)) - blank.size);
      for (let k = 0; k < need; k += 1) {
        const idx = Math.floor((k + 0.5) * pool.length / need);
        blank.add(pool[Math.min(pool.length - 1, idx)]);
      }
    }
    // 考点字过密：均匀抽样封顶，一句最多默 8 处
    if (blank.size > DICTATION_MAX_BLANKS) {
      const arr = Array.from(blank).sort(function (a, b) { return a - b; });
      const keep = new Set();
      for (let k = 0; k < DICTATION_MAX_BLANKS; k += 1) {
        keep.add(arr[Math.floor(k * arr.length / DICTATION_MAX_BLANKS)]);
      }
      blank.clear();
      keep.forEach(function (i) { blank.add(i); });
    }
  }

  // 安全兜底：整句不能一个字都不留（否则没有上下文可依）
  if (blank.size >= cand.length && cand.length > 1) {
    blank.delete(cand[0]);
  }

  const tokens = chars.map(function (c, i) { return { ch: c, blank: blank.has(i) }; });
  const answer = tokens.filter(function (t) { return t.blank; }).map(function (t) { return t.ch; }).join('');
  const visible = tokens.filter(function (t) { return !t.blank; }).map(function (t) { return t.ch; }).join('');
  return { text: String(sentence || ''), tokens: tokens, answer: answer, blanks: blank.size, visible: visible };
}

/** 把整篇课文按难度规划成可默写的句子列表（跳过过短句与没有空缺的句子）。 */
export function buildDictation(paragraphs, mode, charSet) {
  const out = [];
  splitSentences(paragraphs).forEach(function (s, i) {
    const han = Array.from(s.text).filter(isBlankable).length;
    if (han < DICTATION_MIN_CHARS) return;
    const plan = planSentence(s.text, mode, charSet);
    if (plan.blanks > 0) out.push(Object.assign({ idx: i, para: s.para }, plan));
  });
  return out;
}

/** 分组成每组 size 句（最后一组可不足）。 */
export function chunkSentences(list, size) {
  const arr = Array.isArray(list) ? list : [];
  const n = Math.max(1, Number(size) || DICTATION_PAGE_SIZE);
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

/** 判分前归一化：去掉空白与标点（全角/半角都去）。 */
export function normalizeDictation(s) {
  return String(s == null ? '' : s).replace(new RegExp(PUNCT_RE.source, 'g'), '');
}

/** 逐字判分：去空白标点后与答案完全一致才算对。 */
export function gradeDictation(input, answer) {
  const expected = normalizeDictation(answer);
  const got = normalizeDictation(input);
  return { ok: expected.length > 0 && got === expected, expected: expected, got: got };
}

/** 逐空对错标记：按序把输入与答案逐字比对，不足按错字计。 */
export function markDictation(input, answer) {
  const exp = Array.from(normalizeDictation(answer));
  const got = Array.from(normalizeDictation(input));
  return exp.map(function (c, i) { return { ch: c, ok: got[i] === c, typed: got[i] || '' }; });
}

/** 读取全部篇目的默写记录（失败时返回空对象，不影响默写流程）。 */
export function loadDictationRecords() {
  try {
    const raw = window.localStorage.getItem(DICTATION_STORE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (e) {
    return {};
  }
}

/** 保存某篇最近一组默写成绩：{ ok 默对句数, total 总句数, ts 时间, best 历史最佳正确率, group/groups 第几组/共几组 }。 */
export function saveDictationRecord(textId, result) {
  if (!textId) return null;
  const records = loadDictationRecords();
  const prev = records[textId] || {};
  const total = Math.max(1, Number(result && result.total) || 0);
  const ok = Math.max(0, Math.min(total, Number(result && result.ok) || 0));
  const pct = Math.round(ok / total * 100);
  const group = Math.max(0, Number(result && result.group) || 0);
  const groups = Math.max(0, Number(result && result.groups) || 0);
  const next = {
    ok: ok,
    total: total,
    ts: Number(result && result.ts) || Date.now(),
    best: Math.max(Number(prev.best || 0), pct),
    group: group || Number(prev.group || 0),
    groups: groups || Number(prev.groups || 0)
  };
  records[textId] = next;
  try { window.localStorage.setItem(DICTATION_STORE_KEY, JSON.stringify(records)); } catch (e) { /* 忽略 */ }
  return next;
}

/** 读默认难度（无效值回退到 key）。 */
export function loadDictationMode() {
  try {
    const v = window.localStorage.getItem(DICTATION_MODE_KEY);
    if (DICTATION_MODES.some(function (m) { return m.value === v; })) return v;
  } catch (e) { /* 忽略 */ }
  return 'key';
}

/** 记住难度偏好。 */
export function saveDictationMode(mode) {
  try { window.localStorage.setItem(DICTATION_MODE_KEY, String(mode || 'key')); } catch (e) { /* 忽略 */ }
}
