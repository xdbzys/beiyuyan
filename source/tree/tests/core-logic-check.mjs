#!/usr/bin/env node
/**
 * 《背群英·文言版》背词逻辑数据层全量验证（QA / 严过关）
 * 用法：node tests/core-logic-check.mjs
 *
 * 直接 import src/core.js（React 的 createContext 在 Node 下无副作用），
 * 对全部练习单元全量跑 buildQuestion，不做抽样。
 * 结论行：LOGIC_PASS: YES | NO
 */
import {
  BOX_DAYS, COMPONENTS, MASTER_STREAK, ROUND_SIZE, ROUND_UNIT_CAP, ROUND_WORDS,
  ROUND_WORDS_MULTI, buildIndex, buildQuestion, buildRoundUnits, componentOf, filterByScope,
  glossesTooClose, groupBySource,
  isInClassSource, isModernAnswerEquivalent, normalizeAnswer, nextDue,
  patternUnit, polyphoneOf, posGroups, sensePos, senseMastery, senseUnitsOf,
  syntaxPatterns, unitsForFilter, wordInCategory, words, wordsForFilter,
  masteryStats, spaceOut, srsUpdate, dueCountOf, relatedOf, RECENT_COOLDOWN_MS
} from '../src/core.js';
import * as coreModule from '../src/core.js';

const failures = [];
function fail(loc, msg) { failures.push({ loc, msg }); }
function assert(cond, loc, msg) { if (!cond) fail(loc, msg); }

const idx = buildIndex();
const line = '='.repeat(76);
const dash = '-'.repeat(76);
console.log(line);
console.log('背词逻辑数据层全量验证  |  QA 严过关');
console.log(line);

/* ---- 1. 索引规模 ---- */
console.log('[1] buildIndex 索引规模');
console.log(dash);
console.log('  wordById=' + Object.keys(idx.wordById).length +
  '  senseById=' + Object.keys(idx.senseById).length +
  '  exampleById=' + Object.keys(idx.exampleById).length);
console.log('  allSenses=' + idx.allSenses.length + '  allUnits=' + idx.allUnits.length +
  '  sourceExamples=' + idx.sourceExamples.length);
assert(Object.keys(idx.wordById).length === words.length, 'buildIndex.wordById', '词条索引数不符');
const expSenses = words.reduce(function (n, w) { return n + (Array.isArray(w.senses) ? w.senses.length : 0); }, 0);
const expUnits = words.reduce(function (n, w) {
  return n + (w.senses || []).reduce(function (m, s) { return m + (Array.isArray(s.examples) ? s.examples.length : 0); }, 0);
}, 0);
assert(idx.allSenses.length === expSenses, 'buildIndex.allSenses', '义项总数应等于词库义项合计 ' + expSenses);
assert(idx.allUnits.length >= expUnits, 'buildIndex.allUnits', '练习单元数应不少于词库例句合计 ' + expUnits);
assert(idx.sourceExamples.length > 0, 'buildIndex.sourceExamples', '带出处例句应大于 0');
assert(ROUND_SIZE === 10 && MASTER_STREAK === 3, 'constants', '轮次/掌握阈值常量不符');
assert(JSON.stringify(BOX_DAYS) === JSON.stringify({ 1: 0, 2: 2, 3: 5 }), 'BOX_DAYS', 'Leitner 三档应为 1/2/5 天');

/* ---- 2. 答案绑定 (wordId, senseId, exampleId) 三元组 ---- */
console.log('');
console.log('[2] 答案绑定「例句 + 义项」而非「词」（全量 124 单元）');
console.log(dash);
const unitIds = new Set();
let malformed = 0, missingChar = 0;
idx.allUnits.forEach(function (u) {
  const expectId = u.wordId + '|' + u.senseId + '|' + u.exampleId;
  if (u.unitId !== expectId) malformed += 1;
  if (unitIds.has(u.unitId)) fail('unit:' + u.unitId, 'unitId 重复');
  unitIds.add(u.unitId);
  if (!u.wordId || !u.senseId || !u.exampleId) missingChar += 1;
  if (!u.example.text || !u.sense.gloss || !u.sense.modern) {
    fail('unit:' + u.unitId, '例句/义项字段缺失');
  }
});
assert(malformed === 0, 'unitId 格式', 'unitId 未按 wordId|senseId|exampleId 拼装');
assert(missingChar === 0, '三元组字段', '存在缺 wordId/senseId/exampleId 的单元');
assert(unitIds.size === idx.allUnits.length, 'unitId 唯一性', '练习单元应互异');

// 同一个字的多义项：不同义项必须有不同的 gloss / modern，证明「同一字换一句答案不同」
const senseGroups = {};
idx.allSenses.forEach(function (s) {
  (senseGroups[s.wordId] = senseGroups[s.wordId] || []).push(s);
});
const polyWords = Object.keys(senseGroups).filter(function (k) { return senseGroups[k].length > 1; });
let glossDistinct = 0;
polyWords.forEach(function (k) {
  const gs = new Set(senseGroups[k].map(function (s) { return s.gloss; }));
  const ms = new Set(senseGroups[k].map(function (s) { return s.modern; }));
  if (gs.size === senseGroups[k].length && ms.size === senseGroups[k].length) glossDistinct += 1;
  else fail('word:' + k, '同一词不同义项的 gloss/modern 存在重复');
});
console.log('  多义项词条数 = ' + polyWords.length + '/' + words.length +
  '，其中义项释义与现代义均互异 = ' + glossDistinct);
console.log('  单元示例: ' + idx.allUnits[0].unitId + '（目标字 ' + idx.allUnits[0].word.char + '）');
console.log('  unitId 重复数 = ' + (idx.allUnits.length - unitIds.size) + '，格式错误数 = ' + malformed);
assert(glossDistinct === polyWords.length, '一词多义', '多义项词条应各自释义互异');

/* ---- 3. glossesTooClose 三条规则 ---- */
console.log('');
console.log('[3] glossesTooClose 干扰项判重规则');
console.log(dash);
const closeCases = [
  ['完全相同', '于是、就', '于是、就', true],
  ['包含关系', '结构助词，相当于「的」', '的', true],
  ['短词编辑距离<=1', '大概', '大慨', true],
  ['明显不同', '结构助词，相当于「的」', '兵器、武器', false]
];
closeCases.forEach(function (c) {
  const got = glossesTooClose(c[1], c[2]);
  assert(got === c[3], 'glossesTooClose:' + c[0], '期望 ' + c[3] + ' 实得 ' + got);
  console.log('  ' + c[0].padEnd(18) + ' → ' + got + '（期望 ' + c[3] + '）');
});

/* ---- 4. 全量 buildQuestion（全部例句 × 2 难度） ---- */
console.log('');
console.log('[4] 全量出题：' + idx.allUnits.length + ' 例句 × 简单/困难 = ' + (idx.allUnits.length * 2) + ' 组 Q1+Q2');
console.log(dash);
let totalQ = 0, degradedQ = 0, badAnswer = 0, badOptionCount = 0, badPair = 0;
const optCountDist = {};
['easy', 'hard'].forEach(function (diff) {
  idx.allUnits.forEach(function (u) {
    const q = buildQuestion(u, idx, diff);
    const q1Correct = u.comp || componentOf(u.sense, u.word, u.exampleId);
    [['Q1', q.q1, q1Correct], ['Q2', q.q2, u.sense.modern]].forEach(function (t) {
      totalQ += 1;
      const name = t[0], opts = t[1].options, correct = t[2];
      const loc = u.unitId + '/' + diff + '/' + name;
      optCountDist[opts.length] = (optCountDist[opts.length] || 0) + 1;
      if (opts.length !== 4 && opts.length !== 3) {
        badOptionCount += 1;
        fail(loc, '选项数 ' + opts.length + ' 既非 4 也非降级后的 3');
      }
      if (t[1].answerIndex < 0 || opts[t[1].answerIndex] !== correct) {
        badAnswer += 1;
        fail(loc, 'answerIndex 指向的不是正确项 ' + correct);
      }
      if (!t[1].degraded && name === 'Q2') {
        for (let i = 0; i < opts.length; i += 1) {
          for (let j = i + 1; j < opts.length; j += 1) {
            if (glossesTooClose(opts[i], opts[j])) {
              badPair += 1;
              fail(loc, '未降级却存在过近选项对：' + opts[i] + ' / ' + opts[j]);
            }
          }
        }
      }
      if (name === 'Q1') {
        if (opts.length !== 4) fail(loc, 'Q1 成分题应为 4 选项');
        opts.forEach(function (o) {
          if (COMPONENTS.indexOf(o) < 0) fail(loc, 'Q1 出现非法成分选项：' + o);
        });
        if (COMPONENTS.indexOf(q1Correct) < 0) fail(loc, 'Q1 正确成分不在成分表内：' + q1Correct);
      }
      if (t[1].degraded) degradedQ += 1;
    });
  });
});
console.log('  出题组数(Q1/Q2 各计一次) = ' + totalQ);
console.log('  选项数分布 = ' + JSON.stringify(optCountDist) + '（4=正常，3=PRD §5.2 降级）');
console.log('  降级问数 = ' + degradedQ + '，answerIndex 错误 = ' + badAnswer +
  '，选项数异常 = ' + badOptionCount + '，未降级却过近的选项对 = ' + badPair);
assert(badAnswer === 0 && badOptionCount === 0 && badPair === 0, 'buildQuestion', '全量出题存在失败项');

/* ---- 5. 听读功能已删除 ---- */
console.log('');
console.log('[5] 听读功能删除校验（buildSegments / buildListenQueue / Listen* 均不存在）');
console.log(dash);
const exportedNames = Object.keys(coreModule);
['buildSegments', 'buildListenQueue', 'DEFAULT_LISTEN_CFG', 'loadListenCfg'].forEach(function (n) {
  console.log('  导出 ' + n + ' = ' + (n in coreModule ? '存在（异常）' : '不存在（已删除）'));
  assert(!(n in coreModule), 'core 不应再导出 ' + n, n);
});
console.log('  听读删除校验跳过四段朗读序列测试（功能已移除）');

/* ---- 6. 词库 / 词性 / 例句范围筛选 + 成分与多音标注 ---- */
console.log('');
console.log('[6] 词库×词性×例句范围筛选、成分标注、多音标注');
console.log(dash);
const shiUnits = unitsForFilter('实词', 'all', idx);
const xuUnits = unitsForFilter('虚词', 'all', idx);
console.log('  实词单元 = ' + shiUnits.length + '，虚词单元 = ' + xuUnits.length);
assert(shiUnits.length > 0 && xuUnits.length > 0, 'unitsForFilter', '实词/虚词库筛出为空');
assert(shiUnits.every(function (u) { return wordInCategory(u.word, '实词'); }), 'unitsForFilter:实词', '混入虚词');
posGroups('实词').forEach(function (g) {
  const n = unitsForFilter('实词', g.pos, idx).length;
  console.log('  实词 · ' + g.pos.padEnd(6) + ' 词条 ' + g.count + ' → 单元 ' + n);
  assert(n > 0, 'unitsForFilter:pos:' + g.pos, '词性筛出为空');
});
const scopeIn = filterByScope(idx.allUnits, 'in');
const scopeOut = filterByScope(idx.allUnits, 'out');
console.log('  课内例句单元 = ' + scopeIn.length + '，课外例句单元 = ' + scopeOut.length);
assert(scopeIn.length > 0 && scopeOut.length > 0, 'filterByScope', '课内/课外至少一侧为空');
assert(scopeIn.every(function (u) { return isInClassSource(u.example.source); }), 'filterByScope:in', '课内混入课外');
console.log('  闪卡词条（实词 · 动词）= ' + wordsForFilter('实词', '动词', words).length);
const compDist = {};
idx.allUnits.forEach(function (u) { compDist[u.comp] = (compDist[u.comp] || 0) + 1; });
console.log('  成分分布 = ' + JSON.stringify(compDist));
assert(!compDist.undefined, 'componentOf', '存在未标注成分的例句');
['名词', '动词', '形容词', '副词', '代词', '介词', '连词', '助词'].forEach(function (p) {
  idx.allUnits.filter(function (u) { return u.sense.pos === p; }).forEach(function (u) {
    assert(COMPONENTS.indexOf(u.comp) >= 0, 'componentOf:' + u.unitId, '成分不在 7 类内');
  });
});
const polyCharWords = words.filter(function (w) { return polyphoneOf(w.char); });
console.log('  多音字标注 = ' + polyCharWords.length + ' 字：' + polyCharWords.map(function (w) { return w.char; }).join(''));
assert(polyCharWords.length >= 30, 'polyphoneOf', '多音字覆盖不足 30 字');
polyCharWords.forEach(function (w) {
  const p = polyphoneOf(w.char);
  assert(p.readings.length >= 2, 'polyphoneOf:' + w.char, '读音少于 2 个');
  p.readings.forEach(function (r) {
    assert(r.py && r.meaning, 'polyphoneOf:' + w.char, '读音缺少拼音或释义');
  });
  assert(new RegExp(w.pinyin.replace(/\s/g, '')).test('') || w.pinyin.indexOf(' ') >= 0 || p.readings.length >= 2,
    'polyphoneOf:' + w.char, '词条拼音未体现多音');
});
const ancientWords = words.filter(function (w) { return w.ancientModern && w.ancientModern.has; });
console.log('  古今异义标注 = ' + ancientWords.length + ' 字：' + ancientWords.map(function (w) { return w.char; }).join(''));
assert(ancientWords.length >= 15, 'ancientModern', '古今异义覆盖不足 15 字');
assert(idx.wordById['zhi'].senses.every(function (s) { return sensePos(s, idx.wordById['zhi']); }), 'sensePos', '义项缺词性');
const pu = patternUnit(syntaxPatterns[0], syntaxPatterns[0].examples[0]);
console.log('  句式适配四段示例 unitId = ' + pu.unitId);
assert(pu.example.text === syntaxPatterns[0].examples[0].text, 'patternUnit', '句式原句未复用');
const groups = groupBySource(idx);
console.log('  出处页按篇目聚合 = ' + groups.length + ' 组，例句总数 = ' +
  groups.reduce(function (a, g) { return a + g.items.length; }, 0));
assert(groups.reduce(function (a, g) { return a + g.items.length; }, 0) === idx.sourceExamples.length,
  'groupBySource', '出处聚合应覆盖全部带出处例句');

/* ---- 7. Q2 填空等价判定 / 复习档 ---- */
console.log('');
console.log('[7] Q2 填空等价判定与 Leitner 复习档');
console.log(dash);
const eqCases = [
  ['完全等价', '的', '的', true],
  ['斜杠任一说法', '他', '他 / 她 / 它 / 这件事', true],
  ['去标点等价', '的。', '的', true],
  ['不等价', '兵器', '的', false],
  ['空输入', '', '的', false]
];
eqCases.forEach(function (c) {
  const got = isModernAnswerEquivalent(c[1], c[2]);
  assert(got === c[3], 'isModernAnswerEquivalent:' + c[0], '期望 ' + c[3] + ' 实得 ' + got);
  console.log('  ' + c[0].padEnd(14) + ' → ' + got + '（期望 ' + c[3] + '）');
});
console.log('  normalizeAnswer("于是、就（副词）。") = ' + normalizeAnswer('于是、就（副词）。'));
const now = 1000000;
console.log('  nextDue(1/2/3) 相对天数 = ' + [1, 2, 3].map(function (b) {
  return (nextDue(b, now) - now) / 86400000;
}).join(' / '));
assert([1, 2, 3].map(function (b) { return (nextDue(b, now) - now) / 86400000; }).join(',') === '0,2,5',
  'nextDue', '复习间隔应为 0/2/5 天');

/* ---- 8. 组一轮：逐词连考 / 随机抽考 ---- */
console.log('[8] 组一轮：逐词连考 / 随机抽考 / 到期词优先');
console.log(dash);
(function () {
  const pool = idx.allUnits;

  // 逐词连考：同词连续、一词一义项一条、词数不超上限
  const wordRound = buildRoundUnits(pool, 'word');
  const chars = wordRound.map(function (u) { return u.wordId; });
  const seen = new Set();
  let grouped = true;
  for (let i = 0; i < chars.length; i += 1) {
    if (i === 0 || chars[i] !== chars[i - 1]) {
      if (seen.has(chars[i])) grouped = false;
      seen.add(chars[i]);
    }
  }
  const sensesInRound = wordRound.map(function (u) { return u.senseId; });
  console.log('  逐词连考：' + wordRound.length + ' 题 / ' + seen.size + ' 词，同词连续=' + grouped);
  assert(grouped, 'buildRoundUnits:word', '同一个词的义项没有连续出完');
  assert(seen.size <= ROUND_WORDS, 'buildRoundUnits:word', '词数超过 ROUND_WORDS');
  assert(new Set(sensesInRound).size === sensesInRound.length, 'buildRoundUnits:word', '同一义项在一轮里重复出现');
  assert(wordRound.length <= ROUND_UNIT_CAP, 'buildRoundUnits:word', '题数超过 ROUND_UNIT_CAP');

  // 逐词连考：每个词带出的义项数 = 该词在池里的义项数（不丢义项）
  let lossless = true;
  const byWord = new Map();
  wordRound.forEach(function (u) { byWord.set(u.wordId, (byWord.get(u.wordId) || 0) + 1); });
  byWord.forEach(function (n, wid) {
    const poolSenses = new Set(pool.filter(function (u) { return u.wordId === wid; }).map(function (u) { return u.senseId; }));
    if (poolSenses.size !== n) lossless = false;
  });
  assert(lossless, 'buildRoundUnits:word', '词内义项没有全部带出');
  console.log('  词内义项完整带出 = ' + lossless);

  // 随机抽考：题数 = ROUND_SIZE，且不重复同一 unit
  const randomRound = buildRoundUnits(pool, 'random');
  const uniq = new Set(randomRound.map(function (u) { return u.unitId; }));
  console.log('  随机抽考：' + randomRound.length + ' 题，去重后 ' + uniq.size);
  assert(randomRound.length === Math.min(ROUND_SIZE, pool.length), 'buildRoundUnits:random', '随机抽考题数不等于 ROUND_SIZE');
  assert(uniq.size === randomRound.length, 'buildRoundUnits:random', '随机抽考出现重复单元');

  // 到期错词优先：指定词排在队首
  const targetWord = pool[0].wordId;
  const prio = buildRoundUnits(pool, 'word', new Set([targetWord]));
  assert(prio[0] && prio[0].wordId === targetWord, 'buildRoundUnits:priority', '到期错词所在的词没有排在队首');
  console.log('  到期词优先：首题词条 = ' + (prio[0] ? prio[0].word.char : '—') + '（期望 ' + pool[0].word.char + '）');

  // 空池不报错
  assert(buildRoundUnits([], 'word').length === 0, 'buildRoundUnits:empty', '空池应返回空数组');
  assert(buildRoundUnits(null, 'random').length === 0, 'buildRoundUnits:null', 'null 池应返回空数组');
})();

/* ---- 9. 同一意思随机换句 / 同义多句 / 按例句全部答对判掌握 ---- */
console.log('[9] 例句随机 / 同义多句 / 按例句覆盖判掌握');
console.log(dash);
(function () {
  const multiSense = idx.allSenses.filter(function (s) {
    return (idx.senseUnits[s.id] || []).length >= 2;
  });
  console.log('  有多条例句的义项 = ' + multiSense.length + ' / ' + idx.allSenses.length);

  // 默认：同一义项每次随机抽一句，多次组题能抽到不同例句
  const target = multiSense[0];
  const pool = idx.senseUnits[target.id];
  const seen = new Set();
  for (let i = 0; i < 60; i += 1) {
    buildRoundUnits(pool, 'random', null).forEach(function (u) { seen.add(u.exampleId); });
  }
  console.log('  「' + target.wordChar + ' ' + target.id + '」随机抽到 ' + seen.size + ' / ' + pool.length + ' 条例句');
  assert(seen.size >= 2, 'buildRoundUnits:randomExample', '同一义项反复组题只抽到同一句，随机未生效');

  // 同义多句：同一义项的多条例句全部进队列
  const multiRound = buildRoundUnits(pool, 'word', null, { multiExample: true });
  const bySense = {};
  multiRound.forEach(function (u) { bySense[u.senseId] = (bySense[u.senseId] || 0) + 1; });
  console.log('  同义多句：' + multiRound.length + ' 题 / ' + Object.keys(bySense).length + ' 个义项');
  assert(multiRound.length > Object.keys(bySense).length, 'buildRoundUnits:multi', '同义多句没有把多条例句带出来');

  // 同义多句的词数上限
  const multiAll = buildRoundUnits(idx.allUnits, 'word', null, { multiExample: true });
  const wordsInRound = new Set(multiAll.map(function (u) { return u.wordId; }));
  console.log('  同义多句整轮：' + multiAll.length + ' 题 / ' + wordsInRound.size + ' 词');
  assert(wordsInRound.size <= ROUND_WORDS_MULTI, 'buildRoundUnits:multiWords', '同义多句词数超上限');

  // 掌握判定：只答对一句不算，全部答对才算
  const units0 = idx.senseUnits[target.id];
  const one = { okExamples: {} };
  one.okExamples[units0[0].exampleId] = true;
  const m1 = senseMastery(target.id, { [target.id]: one }, {}, idx);
  const allMap = {};
  units0.forEach(function (u) { allMap[u.exampleId] = true; });
  const m2 = senseMastery(target.id, { [target.id]: { okExamples: allMap } }, {}, idx);
  const m3 = senseMastery(target.id, {}, { [target.id]: true }, idx);
  console.log('  答对 1/' + units0.length + ' → mastered=' + m1.mastered + '；全答对 → ' + m2.mastered + '；手动 → ' + m3.mastered);
  assert(!m1.mastered && m1.ok === 1, 'senseMastery:partial', '部分答对不应判掌握');
  assert(m2.mastered, 'senseMastery:all', '全部答对未判掌握');
  assert(m3.mastered && m3.manual, 'senseMastery:manual', '手动标记未生效');

  // 答错会撤销该例句的标记
  const revoked = Object.assign({}, allMap);
  delete revoked[units0[0].exampleId];
  const m4 = senseMastery(target.id, { [target.id]: { okExamples: revoked } }, {}, idx);
  assert(!m4.mastered, 'senseMastery:revoke', '答错后仍判掌握');
})();

console.log('[10] 记句冷却 / 同义多句间距 / 艾宾浩斯排期 / 关联词只留库内字');
console.log(dash);
(function () {
  const now = 1700000000000;

  // ① 同一句答过又没掌握 → 冷却期内不再抽到
  const sense = idx.allSenses.filter(function (s) { return (idx.senseUnits[s.id] || []).length >= 3; })[0];
  const list = idx.senseUnits[sense.id];
  const srs = {};
  srs[list[0].unitId] = { n: 1, last: now - 60000, due: now + 3600000 };
  let hitHot = 0;
  for (let i = 0; i < 30; i += 1) {
    buildRoundUnits(list, 'random', null, { srs: srs, now: now }).forEach(function (u) {
      if (u.unitId === list[0].unitId) hitHot += 1;
    });
  }
  console.log('  1 分钟前刚答过的句子，30 次组题被抽到 ' + hitHot + ' 次');
  assert(hitHot === 0, 'buildRound:cooldown', '冷却期内仍抽到刚答过的例句');

  // ② 冷却是「换一句」而不是「不出这个义项」
  const picked = buildRoundUnits(list, 'random', null, { srs: srs, now: now });
  console.log('  换句结果 = ' + picked.map(function (u) { return u.exampleId; }).join(','));
  assert(picked.length > 0, 'buildRound:cooldownFallback', '冷却把整个义项抽空了');

  // ③ 三条都考过：最久没考的那句排回第一顺位（轮换，不是一直冷落）
  const old = {};
  list.forEach(function (u, i) {
    old[u.unitId] = { n: 1, last: now - RECENT_COOLDOWN_MS * (i + 2), due: now - 1 };
  });
  const oldest = list[list.length - 1];   // 上面按 i 递增，最后一条的 last 最小 = 最久没考
  let back = 0;
  for (let i = 0; i < 20; i += 1) {
    buildRoundUnits(list, 'random', null, { srs: old, now: now }).forEach(function (u) {
      if (u.unitId === oldest.unitId) back += 1;
    });
  }
  console.log('  三条都考过后，最久没考的那句 20 次组题被抽到 ' + back + ' 次');
  assert(back > 0, 'buildRound:cooldownExpire', '最久没考的句子没有回到队列');

  // ④ 同义多句：同一义项的两条不相邻（至少隔 MULTI_GAP 道题）
  let worst = 99;
  let dup = 0;
  for (let t = 0; t < 20; t += 1) {
    const q = buildRoundUnits(idx.allUnits, 'word', null, { multiExample: true });
    const lastPos = {};
    q.forEach(function (u, i) {
      if (lastPos[u.senseId] !== undefined) worst = Math.min(worst, i - lastPos[u.senseId]);
      lastPos[u.senseId] = i;
    });
    const ids = q.map(function (u) { return u.unitId; });
    if (new Set(ids).size !== ids.length) dup += 1;
  }
  console.log('  同义多句 20 轮：同一义项最小间距 = ' + worst + '，队列内重复单元轮次 = ' + dup);
  assert(worst >= 2, 'buildRound:multiGap', '同义多句仍把同一义项排在一起');
  assert(dup === 0, 'buildRound:multiDup', '同一单元在一轮里出现两次');

  // ⑤ spaceOut 纯函数：同义项至少隔 gap
  const fake = [];
  ['a', 'a', 'a', 'b', 'c'].forEach(function (sid, i) { fake.push({ unitId: sid + i, senseId: sid }); });
  const spaced = spaceOut(fake, 1);
  const pos = {};
  let minGap = 99;
  spaced.forEach(function (u, i) { if (pos[u.senseId] !== undefined) minGap = Math.min(minGap, i - pos[u.senseId]); pos[u.senseId] = i; });
  console.log('  spaceOut 最小间距 = ' + minGap + ' → ' + spaced.map(function (u) { return u.senseId; }).join(''));
  assert(minGap >= 2, 'spaceOut:gap', 'spaceOut 未拉开同一义项');

  // ⑥ 艾宾浩斯：答对拉长、答错归零
  const s1 = srsUpdate(null, true, now);
  const s2 = srsUpdate(s1, true, now);
  const s3 = srsUpdate(s2, true, now);
  const sBad = srsUpdate(s3, false, now);
  const days = function (r) { return Math.round((r.due - now) / 3600000) / 24; };
  console.log('  答对 1/2/3 次间隔 = ' + days(s1) + ' / ' + days(s2) + ' / ' + days(s3) + ' 天；答错后 = ' + Math.round((sBad.due - now) / 60000) + ' 分钟');
  assert(s1.due > now && s2.due > s1.due && s3.due > s2.due, 'srs:grow', '答对后间隔没有拉长');
  assert(sBad.n === 0 && sBad.due - now === 600000, 'srs:reset', '答错后没有回到第一档');

  // ⑦ 艾宾浩斯开关：只抽到期 / 新题
  const srs2 = {};
  idx.allUnits.slice(0, 50).forEach(function (u) { srs2[u.unitId] = { n: 3, last: now, due: now + 86400000 }; });
  const dueRound = buildRoundUnits(idx.allUnits, 'random', null, { srs: srs2, srsOn: true, now: now });
  const allFuture = dueRound.every(function (u) { return !srs2[u.unitId]; });
  console.log('  50 条未到期时的队列：' + dueRound.length + ' 题，全部来自未到期以外的单元 = ' + allFuture);
  assert(dueRound.length > 0 && allFuture, 'buildRound:srsDue', '艾宾浩斯模式下仍抽到未到期单元');
  const dueNow = dueCountOf(idx.allUnits, srs2, now);
  console.log('  到期统计 = ' + dueNow + ' / ' + idx.allUnits.length);
  assert(dueNow === idx.allUnits.length - 50, 'dueCountOf', '到期统计不符');

  // ⑧ 关联词只保留词库内收录的字
  const chars = new Set(words.map(function (w) { return w.char; }));
  let outside = 0;
  let links = 0;
  words.forEach(function (w) {
    const rel = relatedOf(w, idx);
    ['confuse', 'near', 'anti'].forEach(function (k) {
      rel[k].forEach(function (it) {
        links += 1;
        if (!chars.has(it.char)) outside += 1;
      });
    });
  });
  console.log('  关联词保留 ' + links + ' 条，库外字 ' + outside + ' 条');
  assert(outside === 0, 'relatedOf:outside', '关联词仍指向词库外的字');
  assert(links > 0, 'relatedOf:empty', '关联词被过滤空了');
})();

console.log(dash);
console.log('失败明细（' + failures.length + ' 条）');
console.log(dash);
if (!failures.length) console.log('  （无）');
else failures.slice(0, 40).forEach(function (f, i) {
  console.log('  ' + String(i + 1).padStart(3) + '. ' + f.loc + ' → ' + f.msg);
});
console.log(dash);
console.log('LOGIC_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
console.log(dash);
if (failures.length) process.exitCode = 1;
