#!/usr/bin/env node
/**
 * v1.25.0 底层优化 —— 纯逻辑测试（Node 直跑，无需浏览器）。
 *
 * 覆盖：
 *  1) SRS 自适应间隔（ease）：初学期不受 ease、第 3 级起伸缩、答错回落、旧记录无 ease 兼容。
 *  2) 到期队列紧急度 srsUrgencyCmp：超期最久 > 惯犯（lapses）> 久未考。
 *  3) buildRoundUnits：候选超过一轮容量时按紧急度截取，最紧急的句子一定入选。
 *  4) topWrongChars 易错字聚合：score<2 / ok===false 双口径、unitId 前缀解析、排序与 limit。
 * 结论行：FEATURE_V125_CHECK: YES | NO
 */
import assert from 'node:assert';

const failures = [];
function t(name, fn) {
  try { fn(); console.log('  [PASS] ' + name); }
  catch (e) { failures.push(name + ' -> ' + (e && e.message || e)); console.log('  [FAIL] ' + name); }
}

const {
  srsUpdate, srsEaseOf, srsUrgencyCmp, buildRoundUnits, topWrongChars,
  SRS_EASE_DEFAULT, SRS_EASE_MIN, SRS_EASE_MAX,
  SRS_WRONG_MS, SRS_STEPS
} = await import('../src/core.js');

const now = 1700000000000;
const DAY = 86400000;
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

console.log('=== 1) SRS 自适应间隔（ease） ===');
t('新记录默认 ease = 1.0（节奏与旧版一致）', () => {
  assert.equal(SRS_EASE_DEFAULT, 1.0);
  assert.equal(srsEaseOf(null), SRS_EASE_DEFAULT);
  assert.equal(srsEaseOf({}), SRS_EASE_DEFAULT);
});
t('旧记录无 ease 字段：按默认 1.0 参与，n/last/due/lapses 沿用', () => {
  const rec = srsUpdate({ n: 2, last: now, due: now, lapses: 1 }, true, now);
  assert.equal(rec.n, 3);
  assert.equal(rec.lapses, 1);
  assert.ok(near(rec.ease, 1.05));
});
t('初学期前两级不受 ease 放大：0.5 天 / 1 天', () => {
  let rec = srsUpdate(null, true, now);
  assert.ok(near(rec.due - now, 0.5 * DAY));
  assert.ok(near(rec.ease, 1.05));
  rec = srsUpdate(rec, true, now);
  assert.ok(near(rec.due - now, 1 * DAY));
  assert.ok(near(rec.ease, 1.1));
});
t('第 3 级起按 ease 伸缩：连对 3 次间隔 = 2 × 1.15 天', () => {
  let rec = srsUpdate(null, true, now);
  rec = srsUpdate(rec, true, now);
  rec = srsUpdate(rec, true, now);
  assert.ok(near(rec.due - now, SRS_STEPS[2] * 1.15 * DAY));
});
t('答错：n 归零、10 分钟档、ease 回落 0.2（不低于下限）', () => {
  const rec = srsUpdate({ n: 3, last: now, due: now + DAY, lapses: 0, ease: 1.2 }, false, now);
  assert.equal(rec.n, 0);
  assert.equal(rec.due - now, SRS_WRONG_MS);
  assert.equal(rec.lapses, 1);
  assert.ok(near(rec.ease, 1.0));
  const floor = srsUpdate({ n: 0, ease: SRS_EASE_MIN }, false, now);
  assert.ok(near(floor.ease, SRS_EASE_MIN));
});
t('ease 上下限钳制：连对不越过上限，出错不跌破下限', () => {
  const capRec = srsUpdate({ n: 5, ease: SRS_EASE_MAX }, true, now);
  assert.ok(near(capRec.ease, SRS_EASE_MAX));
  assert.ok(SRS_EASE_MIN <= capRec.ease && capRec.ease <= SRS_EASE_MAX);
});

console.log('=== 2) 到期队列紧急度 ===');
const mk = (id) => ({
  unitId: id, senseId: id.split('|')[1], wordId: id.split('|')[0],
  exampleIndex: 0, word: { id: id.split('|')[0], char: '测', senses: [] },
  sense: { id: id.split('|')[1], examples: [] }, example: { text: '测测测测测' }
});
const u1 = mk('w1|w1-s1|w1-s1#e1');
const u2 = mk('w2|w2-s1|w2-s1#e1');
const u3 = mk('w3|w3-s1|w3-s1#e1');
const u4 = mk('w4|w4-s1|w4-s1#e1');
t('srsUrgencyCmp：超期最久 > 惯犯 > 久未考', () => {
  const srs = {
    [u1.unitId]: { n: 1, last: now - 2 * DAY, due: now - 2 * DAY, lapses: 0 },
    [u2.unitId]: { n: 1, last: now - 5 * DAY, due: now - 5 * DAY, lapses: 0 },
    [u3.unitId]: { n: 1, last: now - 2 * DAY, due: now - 2 * DAY, lapses: 3 },
    [u4.unitId]: { n: 1, last: now - 1 * DAY, due: now - 1 * DAY, lapses: 0 }
  };
  const sorted = [u1, u2, u3, u4].slice().sort((a, b) => srsUrgencyCmp(a, b, srs));
  assert.deepEqual(sorted.map((u) => u.unitId), [u2, u3, u1, u4].map((u) => u.unitId));
});

console.log('=== 3) buildRoundUnits 紧急度截取 ===');
t('到期池超过一轮容量：最紧急的句子入选，非紧急的靠后', () => {
  const units = [];
  const srs = {};
  // 12 个词各 1 句，全部到期；u2 超期最久、u3 是惯犯，必须进入本轮
  for (let i = 1; i <= 12; i += 1) {
    const u = mk('w' + i + '|w' + i + '-s1|w' + i + '-s1#e1');
    units.push(u);
    srs[u.unitId] = { n: 1, last: now - 1 * DAY, due: now - 1 * DAY, lapses: 0 };
  }
  srs[units[1].unitId].due = now - 9 * DAY;   // w2 超期最久
  srs[units[2].unitId].lapses = 5;            // w3 惯犯（同样超期 1 天）
  const q = buildRoundUnits(units, 'random', [], { srs: srs, srsOn: true, now: now });
  const ids = q.map((x) => x.unitId);
  assert.ok(q.length <= 10, '一轮不超过容量，实际 ' + q.length);
  assert.ok(ids.indexOf(units[1].unitId) >= 0, '超期最久的句子入选');
  assert.ok(ids.indexOf(units[2].unitId) >= 0, '惯犯句子入选');
});

console.log('=== 4) topWrongChars 易错字聚合 ===');
t('score<2 判错、ok===false 兜底、unitId 前缀解析', () => {
  const log = [
    { ts: now, date: 'd1', unitId: 'bei|bei-s1|bei-s1#e1', wordChar: '被', score: 0 },
    { ts: now + 1, date: 'd1', unitId: 'bei|bei-s1|bei-s1#e1', wordChar: '被', score: 1 },
    { ts: now + 2, date: 'd2', unitId: 'wang|wang-s1|wang-s1#e1', wordChar: '王', ok: false },
    { ts: now + 3, date: 'd2', unitId: 'bei|bei-s1|bei-s1#e1', wordChar: '被', score: 2 }  // 满分不计
  ];
  const top = topWrongChars(log, 5);
  assert.equal(top.length, 2);
  assert.equal(top[0].wordId, 'bei');
  assert.equal(top[0].char, '被');
  assert.equal(top[0].n, 2);
  assert.equal(top[1].wordId, 'wang');
  assert.equal(top[1].n, 1);
});
t('排序：次数降序，同次数按最近出错时间降序；limit 生效', () => {
  const log = [
    { ts: 100, unitId: 'a|a-s1|a-s1#e1', wordChar: '甲', score: 0 },
    { ts: 200, unitId: 'a|a-s1|a-s1#e1', wordChar: '甲', score: 1 },
    { ts: 300, unitId: 'b|b-s1|b-s1#e1', wordChar: '乙', score: 0 },
    { ts: 900, unitId: 'c|c-s1|c-s1#e1', wordChar: '丙', score: 1 }
  ];
  const top = topWrongChars(log, 2);
  assert.equal(top.length, 2);
  assert.equal(top[0].char, '甲');
  assert.equal(top[1].char, '丙');   // 乙、丙都 1 次，丙最近出错时间 900 更晚
});
t('无错题时返回空数组', () => {
  assert.deepEqual(topWrongChars([{ ts: now, unitId: 'a|a-s1|a-s1#e1', wordChar: '甲', score: 2 }]), []);
});

console.log('FEATURE_V125_CHECK: ' + (failures.length === 0 ? 'YES' : 'NO'));
failures.forEach((f) => console.log('  FAIL ' + f));
process.exit(failures.length ? 1 : 0);
