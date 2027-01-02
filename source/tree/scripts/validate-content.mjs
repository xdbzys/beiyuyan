#!/usr/bin/env node
/**
 * 背文雁 · 词库内容质量校验（作者端，P1/P2）。
 *
 * 覆盖：字段完整性、义项重复、例句/出处/现代义译缺失、标签冲突、
 *       义项与例句错配、干扰项不足、真题与句式引用悬空、占位文本。
 * 校验失败给出 文件:词条/义项/字段 定位，不阻塞本地学习，但由
 * scripts/release-gate.mjs 拦截发布。
 *
 * 用法：node scripts/validate-content.mjs [--json]
 */
import { fileURLToPath } from 'node:url';
import { words, syntaxPatterns, sources } from '../src/data/wordBank.js';
import { examExamples } from '../src/data/examExamples.js';
import { examplesExtra } from '../src/data/examplesExtra.js';
import { sensesExtra } from '../src/data/sensesExtra.js';

const DATA_FILE = 'src/data/wordBank.js';
const EXAMPLE_FIELDS = ['text', 'source', 'author', 'era', 'context', 'translation', 'wordTranslation'];
const PATTERN_EXAMPLE_FIELDS = ['text', 'source', 'translation', 'analysis'];
const ALLOWED_IMPORTANCE = ['高', '中', '低'];
const ALLOWED_KNOWLEDGE_TYPES = [
  '古今异义', '词类活用', '通假字', '特殊句式', '多音字', '易混辨析', '高考真题', '语境义项'
];
const PLACEHOLDER_RE = /(示例|TODO|待补充|占位|placeholder|lorem ipsum|待填写)/i;
const PUNCT_RE = /[\s，,。；;、：:（）()【】\[\]…·.．!！?？~～\-/|「」『』《》"'<>]/g;

function nonEmpty(v) {
  return typeof v === 'string' && v.trim().length > 0;
}
function keyOf(s) {
  return String(s == null ? '' : s).replace(PUNCT_RE, '').toLowerCase();
}

/** 与 src/core.js 的 glossesTooClose 同口径（作者端独立实现，避免 import React 依赖）。 */
function meaningKey(s) {
  return String(s == null ? '' : s).replace(PUNCT_RE, '');
}
function editDistance(a, b) {
  let prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}
function tooClose(a, b) {
  const A = meaningKey(a);
  const B = meaningKey(b);
  if (!A || !B || A === B) return true;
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

/** 校验口径必须与 App 一致：词库 = wordBank + sensesExtra 追加（按 id 去重，兼容已合并数据）。 */
export function mergeSensesExtra(list) {
  return (Array.isArray(list) ? list : []).map(function (w) {
    const extra = w && Array.isArray(sensesExtra[w.id]) ? sensesExtra[w.id] : null;
    if (!extra || !extra.length) return w;
    const have = new Set((Array.isArray(w.senses) ? w.senses : []).map(function (s) { return s && s.id; }));
    const add = extra.filter(function (s) { return s && !have.has(s.id); });
    if (!add.length) return w;
    return Object.assign({}, w, { senses: (Array.isArray(w.senses) ? w.senses : []).concat(add) });
  });
}

export function validateContent(data) {
  const failures = [];
  const notes = [];
  const stats = {
    words: 0, senses: 0, examples: 0, patterns: 0, patternExamples: 0,
    examExamples: 0, taggedWords: 0, minimalDistractorSenses: 0
  };
  const fail = (code, loc, msg) => failures.push({ code, loc: DATA_FILE + ' :: ' + loc, msg });
  const note = (code, loc, msg) => notes.push({ code, loc: DATA_FILE + ' :: ' + loc, msg });

  const list = mergeSensesExtra(Array.isArray(data && data.words) ? data.words : []);
  const patterns = Array.isArray(data && data.syntaxPatterns) ? data.syntaxPatterns : [];
  const srcs = Array.isArray(data && data.sources) ? data.sources : [];
  const exams = Array.isArray(data && data.examExamples) ? data.examExamples : [];
  const extra = data && data.examplesExtra && typeof data.examplesExtra === 'object' ? data.examplesExtra : {};
  stats.words = list.length;
  stats.patterns = patterns.length;
  stats.examExamples = exams.length;

  const patternIds = new Set(patterns.map(function (p) { return p && p.id; }));
  const wordIds = new Set();
  const senseIds = new Set();
  const allModern = [];
  const sourceTitles = new Set(srcs.map(function (s) { return String((s && s.title) || '').replace(/[《》]/g, ''); }));

  // V01 词条基础字段 + 可选显式字段标签合法性
  list.forEach(function (w, wi) {
    const loc = 'words[' + (w && w.id ? w.id : wi) + ']';
    if (!w || typeof w !== 'object') { fail('V01', loc, '词条不是对象'); return; }
    wordIds.add(w.id);
    ['id', 'char', 'pinyin', 'pos', 'category', 'summary', 'examPoint'].forEach(function (f) {
      if (!nonEmpty(w[f])) fail('V01', loc + '.' + f, '必填字段缺失或为空');
    });
    if (w.category !== '实词' && w.category !== '虚词') {
      fail('V05', loc + '.category', 'category 只能是「实词/虚词」，当前为 ' + String(w.category));
    }
    if (w.importance != null && ALLOWED_IMPORTANCE.indexOf(w.importance) < 0) {
      fail('V05', loc + '.importance', 'importance 只能是 高/中/低，当前为 ' + String(w.importance));
    }
    if (w.sourceTags != null && !Array.isArray(w.sourceTags)) {
      fail('V05', loc + '.sourceTags', 'sourceTags 必须是字符串数组（可选字段）');
    }
    if (w.knowledgeType != null) {
      const kt = Array.isArray(w.knowledgeType) ? w.knowledgeType : [w.knowledgeType];
      kt.forEach(function (t) {
        if (ALLOWED_KNOWLEDGE_TYPES.indexOf(t) < 0) fail('V05', loc + '.knowledgeType', '未知知识类型标签 ' + String(t));
      });
    }
    if (w.importance || w.sourceTags || w.knowledgeType) stats.taggedWords += 1;
    if (Array.isArray(w.relatedPatterns)) {
      w.relatedPatterns.forEach(function (pid, i) {
        if (!patternIds.has(pid)) fail('V09', loc + '.relatedPatterns[' + i + ']', '悬空句式引用 ' + String(pid));
      });
    }
    ['flexUsage', 'ancientModern'].forEach(function (key) {
      const box = w[key];
      if (!box) return;
      if (typeof box.has !== 'boolean') fail('V05', loc + '.' + key + '.has', 'has 非布尔值');
      if (box.has === true && !(Array.isArray(box.items) && box.items.length)) {
        fail('V03', loc + '.' + key + '.items', 'has=true 但条目为空');
      }
      (Array.isArray(box.items) ? box.items : []).forEach(function (it, i) {
        if (!nonEmpty(it && it.source)) fail('V04', loc + '.' + key + '.items[' + i + '].source', '出处缺失');
      });
    });
  });

  // V02~V07 逐义项逐例句
  list.forEach(function (w, wi) {
    const wLoc = 'words[' + (w && w.id ? w.id : wi) + ']';
    const senses = Array.isArray(w && w.senses) ? w.senses : [];
    if (!senses.length) fail('V02', wLoc + '.senses', '词条无任何义项');
    const seenGloss = new Set();
    const seenModern = new Set();

    senses.forEach(function (s, si) {
      const sLoc = wLoc + '/senses[' + (s && s.id ? s.id : si) + ']';
      if (!s || typeof s !== 'object') { fail('V02', sLoc, '义项不是对象'); return; }
      senseIds.add(s.id);
      ['id', 'gloss', 'modern', 'scene'].forEach(function (f) {
        if (!nonEmpty(s[f])) fail('V02', sLoc + '.' + f, '义项字段缺失或为空');
      });
      if (s.importance != null && ALLOWED_IMPORTANCE.indexOf(s.importance) < 0) {
        fail('V05', sLoc + '.importance', '义项 importance 只能是 高/中/低');
      }
      if (s.knowledgeType != null) {
        const kt = Array.isArray(s.knowledgeType) ? s.knowledgeType : [s.knowledgeType];
        kt.forEach(function (t) {
          if (ALLOWED_KNOWLEDGE_TYPES.indexOf(t) < 0) fail('V05', sLoc + '.knowledgeType', '未知知识类型标签 ' + String(t));
        });
      }
      const gk = keyOf(s.gloss);
      const mk = keyOf(s.modern);
      if (gk && seenGloss.has(gk)) fail('V02', sLoc + '.gloss', '同词内义项释义重复：' + s.gloss);
      if (mk && seenModern.has(mk)) note('V02', sLoc + '.modern', '同词内现代义译重复：' + s.modern);
      seenGloss.add(gk);
      seenModern.add(mk);
      if (mk) allModern.push({ modern: s.modern, loc: sLoc });

      const exs = (Array.isArray(s.examples) ? s.examples : []).concat(Array.isArray(extra[s.id]) ? extra[s.id] : []);
      stats.senses += 1;
      stats.examples += exs.length;
      if (!exs.length) fail('V03', sLoc + '.examples', '义项没有任何例句');
      const seenText = new Set();
      exs.forEach(function (ex, ei) {
        const eLoc = sLoc + '/examples[' + ei + ']';
        if (!ex || typeof ex !== 'object') { fail('V03', eLoc, '例句不是对象'); return; }
        EXAMPLE_FIELDS.forEach(function (f) {
          if (!nonEmpty(ex[f])) fail('V03', eLoc + '.' + f, '例句字段缺失或为空（现代义译 / 出处不得为空）');
          if (typeof ex[f] === 'string' && PLACEHOLDER_RE.test(ex[f])) {
            fail('V04', eLoc + '.' + f, '疑似占位文本：' + ex[f]);
          }
        });
        // V07 义项与例句错配：原句必须含目标字
        if (nonEmpty(ex.text) && nonEmpty(w && w.char) && String(ex.text).indexOf(w.char) < 0) {
          fail('V07', eLoc + '.text', '例句不含目标字「' + w.char + '」，与义项错配');
        }
        const tk = keyOf(ex.text);
        if (tk && seenText.has(tk)) fail('V07', eLoc + '.text', '同义项内重复例句');
        seenText.add(tk);
        const bare = String(ex.source || '').replace(/[《》]/g, '').split(/[·（(]/)[0].trim();
        if (bare && !Array.from(sourceTitles).some(function (t) { return t.indexOf(bare) >= 0 || bare.indexOf(t) >= 0; })) {
          note('V08', eLoc + '.source', '出处「' + ex.source + '」未见于 sources 表（提示项）');
        }
      });
    });
  });

  // V06 干扰项充足性：每个义项在全库中至少有 3 个不相近的其它义译
  allModern.forEach(function (row) {
    let usable = 0;
    for (let i = 0; i < allModern.length && usable < 3; i += 1) {
      if (allModern[i].loc === row.loc) continue;
      if (!tooClose(allModern[i].modern, row.modern)) usable += 1;
    }
    if (usable < 3) {
      stats.minimalDistractorSenses += 1;
      fail('V06', row.loc + '.modern', '可用干扰项不足 3 个（仅 ' + usable + ' 个）');
    }
  });

  // V07 高考真题引用有效性
  exams.forEach(function (e, i) {
    const loc = 'examExamples[' + (e && e.id ? e.id : i) + ']';
    if (!wordIds.has(e && e.wordId)) fail('V07', loc + '.wordId', '悬空词条引用 ' + String(e && e.wordId));
    if (!senseIds.has(e && e.senseId)) fail('V07', loc + '.senseId', '悬空义项引用 ' + String(e && e.senseId));
    if (!nonEmpty(e && e.text) || !nonEmpty(e && e.source) || !nonEmpty(e && e.wordTranslation)) {
      fail('V03', loc, '真题字段 text/source/wordTranslation 不得为空');
    }
  });

  // V09 特殊句式例句
  patterns.forEach(function (p, pi) {
    const pLoc = 'syntaxPatterns[' + (p && p.id ? p.id : pi) + ']';
    if (!nonEmpty(p && p.id) || !nonEmpty(p && p.name) || !nonEmpty(p && p.definition)) {
      fail('V09', pLoc, '句式 id/name/definition 缺失');
    }
    const exs = Array.isArray(p && p.examples) ? p.examples : [];
    stats.patternExamples += exs.length;
    if (exs.length < 2) fail('V09', pLoc + '.examples', '句式例句少于 2 条');
    exs.forEach(function (ex, ei) {
      PATTERN_EXAMPLE_FIELDS.forEach(function (f) {
        if (!nonEmpty(ex && ex[f])) fail('V09', pLoc + '/examples[' + ei + '].' + f, '句式例句字段缺失');
      });
    });
  });

  return { pass: failures.length === 0, failures, notes, stats };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = validateContent({ words, syntaxPatterns, sources, examExamples, examplesExtra });
  const showJson = process.argv.includes('--json');
  if (showJson) {
    console.log(JSON.stringify({ pass: r.pass, stats: r.stats, failures: r.failures.slice(0, 50), failureCount: r.failures.length, noteCount: r.notes.length }, null, 2));
  } else {
    console.log('=== 背文雁词库内容质量校验 ===');
    console.log('规模：' + JSON.stringify(r.stats));
    console.log('失败 ' + r.failures.length + ' 条，提示 ' + r.notes.length + ' 条');
    r.failures.slice(0, 50).forEach(function (f, i) {
      console.log('  ' + String(i + 1).padStart(2) + '. [' + f.code + '] ' + f.loc + ' → ' + f.msg);
    });
    console.log('CONTENT_PASS: ' + (r.pass ? 'YES' : 'NO'));
  }
  if (!r.pass) process.exitCode = 1;
}
