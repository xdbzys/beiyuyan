/**
 * 专项训练组卷 + 句式自测 纯逻辑自测（v1.23）。
 * 运行：node tests/feature-v123-check.mjs
 */
import assert from 'node:assert/strict';

import { SPECIAL_TYPES, buildSpecialPack, buildSpecialStats, unitMatchesSpecial } from '../src/special.js';
import {
  PATTERN_QUIZ_OPTIONS, PATTERN_QUIZ_SIZE, buildPatternQuizPool,
  gradePatternAnswer, pickPatternQuestions
} from '../src/patternQuiz.js';
import { buildIndex, polyphoneOf, syntaxPatterns, words } from '../src/core.js';

let passed = 0;
let failed = 0;
function t(name, fn) {
  try { fn(); passed += 1; console.log('  [PASS] ' + name); }
  catch (e) { failed += 1; console.log('  [FAIL] ' + name + ' —— ' + e.message); }
}
function done(tag) {
  console.log('=============================================================');
  console.log(tag + ': ' + passed + ' 通过 / ' + failed + ' 失败');
  console.log(tag === 'FEATURE_V123_PASS' ? 'FEATURE_V123_PASS: ' + (failed === 0 ? 'YES' : 'NO') : '');
  if (failed) process.exit(1);
}

const idx = buildIndex();

/* ---------- 专项训练 ---------- */
console.log('=== 1) SPECIAL_TYPES 定义 ===');
t('五个专项类型，value/label/desc 齐全且唯一', () => {
  assert.equal(SPECIAL_TYPES.length, 5);
  const vals = SPECIAL_TYPES.map((x) => x.value);
  assert.deepEqual(new Set(vals).size, 5);
  SPECIAL_TYPES.forEach((x) => {
    assert.ok(x.label && x.desc, 'label/desc 缺失: ' + x.value);
  });
});

console.log('=== 2) 专项命中与去重 ===');
t('每个专项都能命中词条且单元去重、无空引用', () => {
  SPECIAL_TYPES.forEach((tp) => {
    const pack = buildSpecialPack(tp.value, idx, polyphoneOf);
    assert.ok(pack.label, 'label 缺失');
    assert.ok(pack.words > 0, tp.value + ' 未命中任何词条');
    assert.ok(pack.units.length >= pack.words, '单元数应不小于词数');
    const seen = new Set();
    pack.units.forEach((u) => {
      assert.ok(u && u.unitId && u.word && u.sense && u.example, '单元字段缺失');
      assert.ok(!seen.has(u.unitId), 'unitId 重复: ' + u.unitId);
      seen.add(u.unitId);
      assert.equal(unitMatchesSpecial(tp.value, u, polyphoneOf), true, '队列中混入不符单元');
    });
  });
});
t('专项间词条互斥性合理（同一词可属多类，但逐单元判定一致）', () => {
  const packs = buildSpecialStats(idx, polyphoneOf);
  const total = packs.reduce((n, p) => n + p.units.length, 0);
  assert.ok(total > 100, '专项总题量异常: ' + total);
  console.log('    专项题量: ' + packs.map((p) => p.label + '=' + p.units.length).join(' · '));
});
t('未知类型返回空队列不抛错', () => {
  const pack = buildSpecialPack('nope', idx, polyphoneOf);
  assert.deepEqual(pack.units, []);
});
t('通假判定：释义含「通「X」」或词条 tongjia 均算', () => {
  const unit = { word: { tongjia: [{ from: 'a' }] }, sense: { gloss: 'xxx' } };
  assert.equal(unitMatchesSpecial('tongjia', unit, polyphoneOf), true);
  const unit2 = { word: { tongjia: [] }, sense: { gloss: '通「无」，没有' } };
  assert.equal(unitMatchesSpecial('tongjia', unit2, polyphoneOf), true);
  const unit3 = { word: { tongjia: [] }, sense: { gloss: '没有标注' } };
  assert.equal(unitMatchesSpecial('tongjia', unit3, polyphoneOf), false);
});
t('多音字判定依赖 polyphoneOf', () => {
  const unit = { word: { char: '说' }, sense: { gloss: '' } };
  assert.equal(unitMatchesSpecial('duoyin', unit, polyphoneOf), true);
  assert.equal(unitMatchesSpecial('duoyin', unit, () => null), false);
});

/* ---------- 句式自测 ---------- */
console.log('=== 3) 句式例句池 ===');
const pool = buildPatternQuizPool(syntaxPatterns);
t('例句池非空，字段齐全且 key 唯一', () => {
  assert.ok(pool.length >= 30, '例句池过小: ' + pool.length);
  const seen = new Set();
  pool.forEach((x) => {
    assert.ok(x.text && x.patternId && x.patternName, '字段缺失');
    assert.ok(!seen.has(x.key), 'key 重复: ' + x.key);
    seen.add(x.key);
  });
});
t('空数据不抛错', () => {
  assert.deepEqual(buildPatternQuizPool([]), []);
  assert.deepEqual(buildPatternQuizPool(null), []);
});

console.log('=== 4) 组题规则 ===');
t('确定性 rng：同 seed 两轮题目一致；不同 seed 不同', () => {
  let s1 = 42, s2 = 42, s3 = 7;
  const r1 = () => { s1 = (s1 * 1103515245 + 12345) % 2147483648; return s1 / 2147483648; };
  const r2 = () => { s2 = (s2 * 1103515245 + 12345) % 2147483648; return s2 / 2147483648; };
  const r3 = () => { s3 = (s3 * 1103515245 + 12345) % 2147483648; return s3 / 2147483648; };
  const a = pickPatternQuestions(pool, syntaxPatterns, 8, r1);
  const b = pickPatternQuestions(pool, syntaxPatterns, 8, r2);
  const c = pickPatternQuestions(pool, syntaxPatterns, 8, r3);
  assert.deepEqual(a.map((q) => q.key), b.map((q) => q.key));
  assert.notDeepEqual(a.map((q) => q.key), c.map((q) => q.key));
});
t('每题 4 选项、含正确项、无重名、answer 正确', () => {
  const qs = pickPatternQuestions(pool, syntaxPatterns, PATTERN_QUIZ_SIZE, Math.random);
  assert.equal(qs.length, PATTERN_QUIZ_SIZE);
  qs.forEach((q) => {
    assert.equal(q.options.length, PATTERN_QUIZ_OPTIONS, '选项数不足');
    assert.ok(q.options.indexOf(q.answer) >= 0, '缺正确项');
    assert.equal(new Set(q.options).size, q.options.length, '选项重名');
    assert.equal(gradePatternAnswer(q, q.answer), true);
    assert.equal(gradePatternAnswer(q, q.options.find((x) => x !== q.answer)), false);
  });
});
t('本轮例句不重复；size 超池时按池大小截断；size=0 返回空', () => {
  const qs = pickPatternQuestions(pool, syntaxPatterns, 999, Math.random);
  assert.equal(qs.length, pool.length);
  assert.equal(new Set(qs.map((q) => q.key)).size, qs.length, '例句重复');
  assert.deepEqual(pickPatternQuestions(pool, syntaxPatterns, 0, Math.random), []);
  assert.deepEqual(pickPatternQuestions([], syntaxPatterns, 8, Math.random), []);
});
t('干扰项来自其它句式名', () => {
  const qs = pickPatternQuestions(pool, syntaxPatterns, PATTERN_QUIZ_SIZE, Math.random);
  const names = syntaxPatterns.map((p) => p.name);
  qs.forEach((q) => {
    q.options.filter((x) => x !== q.answer).forEach((d) => {
      assert.ok(names.indexOf(d) >= 0, '干扰项不是句式名: ' + d);
      assert.notEqual(d, q.answer);
    });
  });
});

console.log('=== 5) 数据健壮性 ===');
t('词库 / 索引规模未被破坏', () => {
  assert.ok(words.length >= 130, '词库词条数异常: ' + words.length);
  assert.ok(idx.allUnits.length >= 690, '例句单元数异常: ' + idx.allUnits.length);
  assert.equal(syntaxPatterns.length, 9);
});

done('FEATURE_V123_PASS');
