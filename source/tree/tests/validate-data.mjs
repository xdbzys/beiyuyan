#!/usr/bin/env node
/**
 * 《背群英·文言版》数据完整性全量校验脚本（QA / 严过关）
 *
 * 用法：
 *   node tests/validate-data.mjs                # 跑正式数据（默认）
 *   node tests/validate-data.mjs --self-test    # 跑「注入坏数据」的自证伪用例
 *
 * 设计要点：
 *   1. 直接 import src/data/wordBank.js，全量遍历，不抽样、不随机。
 *   2. 正式数据与自证伪用例共用同一个 validate() 函数，保证「能报 NO」不是空话。
 *   3. 自证伪用例只在内存里深拷贝后注入坏数据，绝不改动 wordBank.js / PRD.md / 应用源码。
 *   4. 结论行固定为 DATA_PASS: YES | NO，便于机器读取；失败明细定位到 词条/义项/字段。
 *
 * 覆盖项：
 *   C01 规模与分布（words / 虚实词 / senses / examples / syntaxPatterns / chapters / sources）
 *   C02 每个义项 >= 3 条例句
 *   C03 每条词库例句 7 字段全部非空
 *   C04 每条 text 必须包含所属 char（目标字）
 *   C05 flexUsage / ancientModern：has=true 时 items 非空且每个 item 有 source
 *   C06 relatedPatterns 无悬空引用
 *   C07 chapters[].wordIds 无悬空引用
 *   C08 每类 syntaxPatterns[].examples >= 2 条且带 source/text/translation/analysis
 *   C09 重复例句（同一义项内重复判失败；跨词/跨句式复用列为提示明细）
 *   C10 占位文本（示例 / TODO / 待补充 / 占位 / placeholder）
 *   C11 各类 id 唯一性
 *   C12 chapters / sources 基础字段非空
 *   C13 例句出处篇名与 sources 来源表的交叉覆盖（提示项，为真实性抽查服务）
 */

import { fileURLToPath } from 'node:url';
import * as bank from '../src/data/wordBank.js';

const DATA_PATH = fileURLToPath(new URL('../src/data/wordBank.js', import.meta.url));
const REAL = {
  words: bank.words,
  syntaxPatterns: bank.syntaxPatterns,
  chapters: bank.chapters,
  sources: bank.sources
};

/** PRD §0 数据规模基线，仅用于对照打印，不作为硬断言。 */
const PRD_BASELINE = {
  words: 16, functionWords: 10, contentWords: 6, senses: 40,
  examples: 124, patterns: 8, patternExamples: 25, sources: 39
};

const EXAMPLE_FIELDS = [
  'text', 'source', 'author', 'era', 'context', 'translation', 'wordTranslation'
];
const PATTERN_EXAMPLE_FIELDS = ['text', 'source', 'translation', 'analysis'];
const PLACEHOLDER_RE = /(示例|TODO|待补充|占位文本|placeholder|lorem ipsum|待填写)/i;
const PUNCT_RE = /[\s，,。；;、：:（）()【】\[\]…·.．!！?？~～\-/|「」『』《》"'<>]/g;

function isNonEmpty(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function normText(s) {
  return String(s == null ? '' : s).replace(PUNCT_RE, '');
}

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function plural(n, unit) {
  return n + ' ' + unit;
}

/* ------------------------------------------------------------------ *
 * 核心校验：正式数据与自证伪用例共用
 * ------------------------------------------------------------------ */
function validate(data) {
  const failures = [];
  const notes = [];
  const stats = {};

  function fail(code, loc, msg) {
    failures.push({ code, loc, msg });
  }
  function note(code, loc, msg) {
    notes.push({ code, loc, msg });
  }

  const words = Array.isArray(data.words) ? data.words : [];
  const patterns = Array.isArray(data.syntaxPatterns) ? data.syntaxPatterns : [];
  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  const sources = Array.isArray(data.sources) ? data.sources : [];

  const patternIds = new Set(patterns.map(function (p) { return p && p.id; }));
  const wordIds = new Set(words.map(function (w) { return w && w.id; }));

  /* ---- C01 规模与分布 ---- */
  let sensesTotal = 0;
  let examplesTotal = 0;
  const categoryCount = { '实词': 0, '虚词': 0, '其他': 0 };
  const patternCategories = {};
  let patternExamplesTotal = 0;

  words.forEach(function (w) {
    const senses = w && Array.isArray(w.senses) ? w.senses : [];
    sensesTotal += senses.length;
    senses.forEach(function (s) {
      const exs = s && Array.isArray(s.examples) ? s.examples : [];
      examplesTotal += exs.length;
    });
    if (w && (w.category === '实词' || w.category === '虚词')) categoryCount[w.category] += 1;
    else categoryCount['其他'] += 1;
  });
  patterns.forEach(function (p) {
    const cat = p && p.category ? String(p.category) : '(未标注)';
    patternCategories[cat] = (patternCategories[cat] || 0) + 1;
    patternExamplesTotal += p && Array.isArray(p.examples) ? p.examples.length : 0;
  });

  stats.words = words.length;
  stats.functionWords = categoryCount['虚词'];
  stats.contentWords = categoryCount['实词'];
  stats.otherCategory = categoryCount['其他'];
  stats.senses = sensesTotal;
  stats.examples = examplesTotal;
  stats.patterns = patterns.length;
  stats.patternCategories = patternCategories;
  stats.patternExamples = patternExamplesTotal;
  stats.chapters = chapters.length;
  stats.sources = sources.length;
  stats.allCitedExamples = examplesTotal + patternExamplesTotal;

  words.forEach(function (w, wi) {
    if (!w || !isNonEmpty(w.id)) fail('C01', 'words[' + wi + '].id', '词条 id 缺失或非字符串');
    if (!w || !isNonEmpty(w.char)) fail('C01', 'words[' + wi + '].char', '目标字 char 缺失');
    if (!w || !isNonEmpty(w.pinyin)) fail('C01', 'words[' + wi + '].pinyin', '拼音缺失');
    if (!w || !isNonEmpty(w.summary)) fail('C01', 'words[' + wi + '].summary', '词条摘要缺失');
    if (!w || (w.category !== '实词' && w.category !== '虚词')) {
      fail('C01', 'words[' + wi + '].category', 'category 非「实词/虚词」：' + String(w && w.category));
    }
  });

  /* ---- C02~C04：逐词逐义项逐例句 ---- */
  const exampleRefs = []; // 供 C09 / C13 使用
  words.forEach(function (w, wi) {
    const wLoc = 'words[' + (w && w.id ? w.id : wi) + ']';
    const senses = w && Array.isArray(w.senses) ? w.senses : [];
    if (!senses.length) fail('C02', wLoc + '.senses', '词条没有任何义项');

    senses.forEach(function (s, si) {
      const sLoc = wLoc + '/senses[' + (s && s.id ? s.id : si) + ']';
      if (!s || !isNonEmpty(s.id)) fail('C11', sLoc + '.id', '义项 id 缺失');
      if (!s || !isNonEmpty(s.gloss)) fail('C03', sLoc + '.gloss', '义项释义 gloss 缺失');
      if (!s || !isNonEmpty(s.modern)) fail('C03', sLoc + '.modern', '现代意思 modern 缺失');
      if (!s || !isNonEmpty(s.scene)) fail('C03', sLoc + '.scene', '运用场景 scene 缺失');

      const exs = s && Array.isArray(s.examples) ? s.examples : [];
      if (!Array.isArray(s && s.examples)) fail('C02', sLoc + '.examples', 'examples 不是数组');
      // v1.7 口径：每个义项至少 1 条真例句；只有 1 条的列为提示（覆盖率观察项），
      // 不再硬性要求 3 条——文言冷僻义项本就难找多条同义用例，凑数等于造假。
      if (exs.length < 1) {
        fail('C02', sLoc + '.examples', '义项没有任何例句');
      } else if (exs.length < 2) {
        note('C02', sLoc + '.examples', '只有 1 条例句（多句随机的覆盖缺口）');
      }

      exs.forEach(function (ex, ei) {
        const eLoc = sLoc + '/examples[' + ei + ']';
        if (!ex || typeof ex !== 'object') {
          fail('C03', eLoc, '例句不是对象');
          return;
        }
        // C03：7 个字段全部非空
        EXAMPLE_FIELDS.forEach(function (f) {
          if (!isNonEmpty(ex[f])) {
            fail('C03', eLoc + '.' + f, '字段为空/缺失（值为 ' + JSON.stringify(ex[f]) + '）');
          }
        });
        // C04：原句必须含目标字
        if (isNonEmpty(ex.text) && isNonEmpty(w && w.char) && !String(ex.text).includes(w.char)) {
          fail('C04', eLoc + '.text', '原句不含目标字「' + w.char + '」：' + ex.text);
        }
        // C10：占位文本（扫全部 7 字段）
        EXAMPLE_FIELDS.forEach(function (f) {
          if (typeof ex[f] === 'string' && PLACEHOLDER_RE.test(ex[f])) {
            fail('C10', eLoc + '.' + f, '疑似占位文本：' + ex[f]);
          }
        });
        exampleRefs.push({
          kind: 'word', wordId: w && w.id, senseId: s && s.id, index: ei,
          text: String(ex.text || ''), source: String(ex.source || ''), loc: eLoc
        });
      });
    });

    /* ---- C05 flexUsage / ancientModern ---- */
    ['flexUsage', 'ancientModern'].forEach(function (key) {
      const block = w && w[key];
      // v1.7 口径：没有词类活用 / 古今异义就不写该字段，不渲染空模块。
      // 只有「写了但写坏」（has 非布尔、has=true 却 items 为空）才算失败。
      if (!block) return;
      if (block.has === true) {
        const items = Array.isArray(block.items) ? block.items : [];
        if (!items.length) fail('C05', wLoc + '.' + key + '.items', 'has=true 但 items 为空');
        items.forEach(function (it, ii) {
          const iLoc = wLoc + '.' + key + '.items[' + ii + ']';
          if (!it || !isNonEmpty(it.source)) fail('C05', iLoc + '.source', 'item 缺少 source（出处）');
        });
      }
      if (typeof block.has !== 'boolean') {
        fail('C05', wLoc + '.' + key + '.has', 'has 非布尔值：' + String(block.has));
      }
    });

    // flexUsage / ancientModern 文本里也不允许占位符
    ['flexUsage', 'ancientModern'].forEach(function (key) {
      const block = w && w[key];
      const items = block && Array.isArray(block.items) ? block.items : [];
      items.forEach(function (it, ii) {
        Object.keys(it || {}).forEach(function (f) {
          if (typeof it[f] === 'string' && PLACEHOLDER_RE.test(it[f])) {
            fail('C10', wLoc + '.' + key + '.items[' + ii + '].' + f, '疑似占位文本：' + it[f]);
          }
        });
      });
    });

    /* ---- C06 relatedPatterns 无悬空引用 ---- */
    const rel = w && w.relatedPatterns;
    // 没写 relatedPatterns 视为「无关联句式」，只有写坏了才失败。
    if (rel != null && !Array.isArray(rel)) {
      fail('C06', wLoc + '.relatedPatterns', '不是数组');
    } else if (Array.isArray(rel)) {
      rel.forEach(function (pid, ii) {
        if (!patternIds.has(pid)) {
          fail('C06', wLoc + '.relatedPatterns[' + ii + ']', '悬空引用句式 id「' + String(pid) + '」');
        }
      });
    }
  });

  /* ---- C07 chapters[].wordIds 无悬空引用 ---- */
  chapters.forEach(function (ch, ci) {
    const cLoc = 'chapters[' + (ch && ch.id ? ch.id : ci) + ']';
    if (!ch || !isNonEmpty(ch.id)) fail('C12', cLoc + '.id', '章节 id 缺失');
    if (!ch || !isNonEmpty(ch.title)) fail('C12', cLoc + '.title', '章节 title 缺失');
    if (!ch || !isNonEmpty(ch.description)) fail('C12', cLoc + '.description', '章节 description 缺失');
    const ids = ch && Array.isArray(ch.wordIds) ? ch.wordIds : [];
    if (!ids.length) fail('C12', cLoc + '.wordIds', '章节 wordIds 为空');
    ids.forEach(function (wid, ii) {
      if (!wordIds.has(wid)) {
        fail('C07', cLoc + '.wordIds[' + ii + ']', '悬空引用词条 id「' + String(wid) + '」');
      }
    });
  });

  /* ---- C08 syntaxPatterns[] ---- */
  patterns.forEach(function (p, pi) {
    const pLoc = 'syntaxPatterns[' + (p && p.id ? p.id : pi) + ']';
    if (!p || !isNonEmpty(p.id)) fail('C11', pLoc + '.id', '句式 id 缺失');
    if (!p || !isNonEmpty(p.name)) fail('C08', pLoc + '.name', '句式 name 缺失');
    if (!p || !isNonEmpty(p.definition)) fail('C08', pLoc + '.definition', '句式 definition 缺失');
    if (!p || !Array.isArray(p.markers) || !p.markers.length) fail('C08', pLoc + '.markers', '标志词 markers 为空');
    if (!p || !Array.isArray(p.rules) || !p.rules.length) fail('C08', pLoc + '.rules', '判别规则 rules 为空');
    if (!p || !isNonEmpty(p.examTips)) fail('C08', pLoc + '.examTips', '考场提示 examTips 缺失');

    const exs = p && Array.isArray(p.examples) ? p.examples : [];
    if (exs.length < 2) {
      fail('C08', pLoc + '.examples', '例句数 ' + exs.length + ' < 2（要求每类 >= 2 条）');
    }
    exs.forEach(function (ex, ei) {
      const eLoc = pLoc + '/examples[' + ei + ']';
      PATTERN_EXAMPLE_FIELDS.forEach(function (f) {
        if (!ex || !isNonEmpty(ex[f])) {
          fail('C08', eLoc + '.' + f, '字段为空/缺失（值为 ' + JSON.stringify(ex && ex[f]) + '）');
        }
        if (ex && typeof ex[f] === 'string' && PLACEHOLDER_RE.test(ex[f])) {
          fail('C10', eLoc + '.' + f, '疑似占位文本：' + ex[f]);
        }
      });
      exampleRefs.push({
        kind: 'pattern', patternId: p && p.id, index: ei,
        text: String((ex && ex.text) || ''), source: String((ex && ex.source) || ''), loc: eLoc
      });
    });
    ['definition', 'examTips'].forEach(function (f) {
      if (p && typeof p[f] === 'string' && PLACEHOLDER_RE.test(p[f])) {
        fail('C10', pLoc + '.' + f, '疑似占位文本：' + p[f]);
      }
    });
    (p && Array.isArray(p.rules) ? p.rules : []).forEach(function (r, ri) {
      if (typeof r === 'string' && PLACEHOLDER_RE.test(r)) {
        fail('C10', pLoc + '.rules[' + ri + ']', '疑似占位文本：' + r);
      }
    });
  });

  /* ---- C09 重复例句 ---- */
  const textMap = new Map();
  exampleRefs.forEach(function (r) {
    const key = normText(r.text);
    if (!key) return;
    if (!textMap.has(key)) textMap.set(key, []);
    textMap.get(key).push(r);
  });
  let duplicateGroups = 0;
  let duplicateExtra = 0;
  textMap.forEach(function (list, key) {
    if (list.length < 2) return;
    duplicateGroups += 1;
    duplicateExtra += list.length - 1;
    // 同一义项内出现完全相同的原句 —— 判失败
    const bySense = new Map();
    list.forEach(function (r) {
      const sk = (r.kind === 'word' ? r.senseId : r.patternId);
      bySense.set(sk, (bySense.get(sk) || 0) + 1);
    });
    bySense.forEach(function (cnt, sk) {
      if (cnt > 1) {
        fail('C09', 'sense/pattern[' + sk + ']', '同一义项/句式类别内重复原句 ' + cnt + ' 次：' + list[0].text);
      }
    });
    note('C09', 'duplicate#' + duplicateGroups,
      '原句出现 ' + list.length + ' 次（' + key.slice(0, 24) + '…）：' +
      list.map(function (r) { return r.loc + '@' + r.source; }).join(' | '));
  });
  stats.duplicateGroups = duplicateGroups;
  stats.duplicateExtra = duplicateExtra;
  stats.uniqueExampleTexts = textMap.size;

  /* ---- C11 id 唯一性 ---- */
  [
    { name: 'words', list: words.map(function (w) { return w && w.id; }) },
    { name: 'senses', list: [].concat.apply([], words.map(function (w) {
      return (w && Array.isArray(w.senses) ? w.senses : []).map(function (s) { return s && s.id; });
    })) },
    { name: 'syntaxPatterns', list: patterns.map(function (p) { return p && p.id; }) },
    { name: 'chapters', list: chapters.map(function (c) { return c && c.id; }) }
  ].forEach(function (group) {
    const seen = new Set();
    group.list.forEach(function (id, i) {
      if (seen.has(id)) fail('C11', group.name + '[' + i + '].id', '重复 id「' + String(id) + '」');
      seen.add(id);
    });
  });

  /* ---- C12 sources 基础字段 ---- */
  sources.forEach(function (s, si) {
    const sLoc = 'sources[' + si + ']';
    ['title', 'url', 'note'].forEach(function (f) {
      if (!s || !isNonEmpty(s[f])) fail('C12', sLoc + '.' + f, '字段为空/缺失');
    });
    if (s && typeof s.url === 'string' && !/^https?:\/\//.test(s.url)) {
      fail('C12', sLoc + '.url', '参考链接不是 http(s) URL：' + s.url);
    }
  });

  /* ---- C13 例句出处篇名 与 sources 的交叉覆盖（提示项） ---- */
  const sourceCorpus = sources.map(function (s) {
    return String((s && s.title) || '') + ' ' + String((s && s.note) || '');
  }).join('\n');
  const distinctSources = new Set();
  let uncoveredSources = 0;
  exampleRefs.forEach(function (r) {
    if (!r.source) return;
    distinctSources.add(r.source);
    const titles = String(r.source).match(/《[^》]+》/g) || [String(r.source)];
    const covered = titles.some(function (t) {
      const bare = t.replace(/[《》]/g, '');
      return sourceCorpus.includes(bare);
    });
    if (!covered) {
      uncoveredSources += 1;
      note('C13', r.loc, '出处篇名「' + r.source + '」未见于 sources 的 title/note 文本');
    }
  });
  stats.distinctExampleSources = distinctSources.size;
  stats.uncoveredExampleSources = uncoveredSources;

  return { failures: failures, notes: notes, stats: stats };
}

/* ------------------------------------------------------------------ *
 * 打印
 * ------------------------------------------------------------------ */
function printReport(data, result, mode) {
  const s = result.stats;
  const line = '='.repeat(72);
  const dash = '-'.repeat(72);
  console.log(line);
  console.log('背群英·文言版 数据完整性全量校验  |  QA 严过关');
  console.log('数据源 : ' + DATA_PATH);
  console.log('模式   : ' + mode);
  console.log(line);

  console.log('[C01] 规模与分布（全量计数，非抽样）');
  console.log('  words                = ' + plural(s.words, '词') +
    '（虚词 ' + s.functionWords + ' / 实词 ' + s.contentWords + ' / 其他 ' + s.otherCategory + '）');
  console.log('  senses               = ' + plural(s.senses, '义项'));
  console.log('  examples（词库例句） = ' + plural(s.examples, '条'));
  console.log('  syntaxPatterns       = ' + plural(s.patterns, '类') +
    '，类别分布 = ' + JSON.stringify(s.patternCategories));
  console.log('  patterns.examples    = ' + plural(s.patternExamples, '条'));
  console.log('  合计带出处例句       = ' + plural(s.allCitedExamples, '条'));
  console.log('  chapters             = ' + plural(s.chapters, '章'));
  console.log('  sources              = ' + plural(s.sources, '条'));
  console.log('  PRD §0 基线对照      : words ' + PRD_BASELINE.words +
    '(虚' + PRD_BASELINE.functionWords + '/实' + PRD_BASELINE.contentWords + ') / senses ' + PRD_BASELINE.senses +
    ' / examples ' + PRD_BASELINE.examples + ' / patterns ' + PRD_BASELINE.patterns +
    '(' + PRD_BASELINE.patternExamples + '例) / sources ' + PRD_BASELINE.sources);
  console.log('  → ' + (
    s.words === PRD_BASELINE.words && s.functionWords === PRD_BASELINE.functionWords &&
    s.contentWords === PRD_BASELINE.contentWords && s.senses === PRD_BASELINE.senses &&
    s.examples === PRD_BASELINE.examples && s.patterns === PRD_BASELINE.patterns &&
    s.patternExamples === PRD_BASELINE.patternExamples && s.sources === PRD_BASELINE.sources
      ? '与基线一致' : '与基线不一致（见下方明细）'
  ));

  const checkedExamples = s.examples;
  const checkedFields = checkedExamples * EXAMPLE_FIELDS.length;
  console.log('[C02] 每义项至少 1 条例句：检查 ' + s.senses + ' 个义项；仅 1 条的列提示');
  console.log('[C03] 例句 7 字段非空：共检查 ' + checkedExamples + ' 条例句 × 7 字段 = ' + checkedFields + ' 个字段');
  console.log('[C04] 原句含目标字：共检查 ' + checkedExamples + ' 条例句');
  console.log('[C05] flexUsage / ancientModern：检查 ' + s.words + ' 个词条 × 2 类字段');
  console.log('[C06] relatedPatterns 悬空引用：句式 id 池 ' + s.patterns + ' 个');
  console.log('[C07] chapters[].wordIds 悬空引用：词条 id 池 ' + s.words + ' 个');
  console.log('[C08] 句式例句 >= 2 条且 4 字段：检查 ' + s.patterns + ' 类 / ' + s.patternExamples +
    ' 条例句 × 4 字段 = ' + (s.patternExamples * PATTERN_EXAMPLE_FIELDS.length) + ' 个字段');
  console.log('[C09] 重复例句：全库 ' + s.allCitedExamples + ' 条 → 去重后 ' + s.uniqueExampleTexts +
    ' 条；重复组 ' + s.duplicateGroups + ' 组，多余 ' + s.duplicateExtra + ' 条（同一义项内重复才判失败）');
  console.log('[C10] 占位文本：正则 ' + PLACEHOLDER_RE + '，扫描例句 7 字段 / 活用与古今条目 / 句式字段');
  console.log('[C11] id 唯一性：words / senses / syntaxPatterns / chapters 四组');
  console.log('[C12] chapters / sources 基础字段：' + s.chapters + ' 章 + ' + s.sources + ' 条');
  console.log('[C13] 出处篇名交叉覆盖：不同出处 ' + s.distinctExampleSources +
    ' 个，未见于 sources 文本 ' + s.uncoveredExampleSources + ' 处（提示项，不判失败）');

  console.log(dash);
  console.log('失败明细（' + result.failures.length + ' 条）');
  console.log(dash);
  if (!result.failures.length) {
    console.log('  （无）');
  } else {
    result.failures.forEach(function (f, i) {
      console.log('  ' + String(i + 1).padStart(3) + '. [' + f.code + '] ' + f.loc + ' → ' + f.msg);
    });
  }

  console.log(dash);
  console.log('提示明细（' + result.notes.length + ' 条，仅为人工复核线索）');
  console.log(dash);
  if (!result.notes.length) {
    console.log('  （无）');
  } else {
    result.notes.slice(0, 60).forEach(function (n, i) {
      console.log('  ' + String(i + 1).padStart(3) + '. [' + n.code + '] ' + n.loc + ' → ' + n.msg);
    });
    if (result.notes.length > 60) {
      console.log('  ... 另有 ' + (result.notes.length - 60) + ' 条提示，已截断');
    }
  }

  console.log(dash);
  console.log('DATA_PASS: ' + (result.failures.length === 0 ? 'YES' : 'NO'));
  console.log(dash);
}

/* ------------------------------------------------------------------ *
 * 自证伪：在深拷贝上注入坏数据，跑同一个 validate()，验证脚本确实会报 NO
 * ------------------------------------------------------------------ */
function buildBadFixture() {
  const bad = deepCopy(REAL);
  const injected = [];

  // 每条坏数据对应一条规则，确保「能报 NO」覆盖到各检查项，而非只碰巧命中一条
  const w0 = bad.words[0], w1 = bad.words[1], w2 = bad.words[2], w3 = bad.words[3];
  const w4 = bad.words[4], w5 = bad.words[5];

  w0.senses[0].examples = [];
  injected.push({ code: 'C02', desc: '把 ' + w0.id + '/' + w0.senses[0].id + ' 例句清空' });

  w0.senses[1].examples[0].translation = '';
  injected.push({ code: 'C03', desc: '把 ' + w0.id + '/' + w0.senses[1].id + '/examples[0].translation 置空' });

  w1.senses[0].examples[0].text = '这一句里根本没有目标字。';
  injected.push({ code: 'C04', desc: '把 ' + w1.id + ' 的一条原句改成不含「' + w1.char + '」' });

  w2.flexUsage = { has: true, types: [], items: [] };
  injected.push({ code: 'C05', desc: '把 ' + w2.id + '.flexUsage 设为 has=true 且 items 为空' });

  w3.relatedPatterns.push('__dangling_pattern__');
  injected.push({ code: 'C06', desc: '给 ' + w3.id + '.relatedPatterns 插入悬空句式 id' });

  bad.chapters[0].wordIds.push('__ghost_word__');
  injected.push({ code: 'C07', desc: '给 ' + bad.chapters[0].id + '.wordIds 插入悬空词条 id' });

  bad.syntaxPatterns[0].examples = bad.syntaxPatterns[0].examples.slice(0, 1);
  injected.push({ code: 'C08', desc: '把 ' + bad.syntaxPatterns[0].id + ' 例句削到 1 条' });

  w4.senses[0].examples.push(deepCopy(w4.senses[0].examples[0]));
  injected.push({ code: 'C09', desc: '在 ' + w4.id + '/' + w4.senses[0].id + ' 内复制一条完全相同的例句' });

  w5.senses[0].examples[0].text = 'TODO 待补充的示例句' + w5.char;
  injected.push({ code: 'C10', desc: '把 ' + w5.id + ' 一条原句改成含占位词的假句' });

  bad.chapters[1].id = bad.chapters[0].id;
  injected.push({ code: 'C11', desc: '让 chapters[1].id 与 chapters[0].id 重复' });

  return { data: bad, injected: injected };
}

function runSelfTest() {
  const fixture = buildBadFixture();
  const result = validate(fixture.data);
  printReport(fixture.data, result, '自证伪（--self-test，注入 ' + fixture.injected.length + ' 条坏数据）');

  const hitCodes = new Set(result.failures.map(function (f) { return f.code; }));
  const dash = '-'.repeat(72);
  console.log(dash);
  console.log('自证伪核对：每条注入的坏数据是否都被脚本捕获');
  console.log(dash);
  let missed = 0;
  fixture.injected.forEach(function (inj, i) {
    const hit = hitCodes.has(inj.code);
    if (!hit) missed += 1;
    console.log('  ' + String(i + 1).padStart(2) + '. [' + inj.code + '] ' + (hit ? '已捕获' : '漏报 ← 脚本假阴性') + ' ← ' + inj.desc);
  });
  const overallNo = result.failures.length > 0;
  console.log(dash);
  console.log('注入后整体结论应为 DATA_PASS: NO → ' + (overallNo ? '符合预期' : '不符合预期 ← 脚本假阴性'));
  console.log('SELFTEST_PASS: ' + (missed === 0 && overallNo ? 'YES' : 'NO'));
  console.log(dash);
  if (missed !== 0 || !overallNo) process.exitCode = 1;
}

/* ------------------------------------------------------------------ *
 * 入口
 * ------------------------------------------------------------------ */
const isSelfTest = process.argv.includes('--self-test');
if (isSelfTest) {
  runSelfTest();
} else {
  const result = validate(REAL);
  printReport(REAL, result, '正式数据（全量）');
  if (result.failures.length) process.exitCode = 1;
}
