#!/usr/bin/env node
/**
 * 「答过的问题短时间内不再重复 + 退出软件也遵循」专项验证。
 * 用法：node tests/cooldown-persist-check.mjs
 *
 * 覆盖四条主线：
 *  1) 冷却期内，刚答过的那一句在随机组题中一次都不出现（含单句义项）。
 *  2) 同义多句时「换一句」而不是「抽空整个义项」；只剩一句在冷却才跳过该义项。
 *  3) 模拟退出重开：把 srs 序列化再读回（等价于从 localStorage 恢复），冷却仍生效。
 *  4) 冷却到期后，最久没考的那句重新回到队列。
 *  另测 srsOn=true 时补足候选也不会混入刚答错的冷却单元。
 * 结论行：COOLDOWN_PERSIST_PASS: YES | NO
 */
import {
  buildIndex, buildRoundUnits, isUnitCooling, srsUpdate,
  RECENT_COOLDOWN_MS
} from '../src/core.js';

const failures = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + (detail ? ' → ' + detail : ''));
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}

const idx = buildIndex();
const now = 1700000000000;
const dash = '-'.repeat(72);

console.log(dash);
console.log('答后冷却 / 退出重开遵循 —— 专项验证');
console.log(dash);

// 取一个有多条例句的义项，和一个只有一条例句的义项
const multiSense = idx.allSenses.filter(function (s) { return (idx.senseUnits[s.id] || []).length >= 2; })[0];
const multiList = idx.senseUnits[multiSense.id];
const singleSense = idx.allSenses.filter(function (s) { return (idx.senseUnits[s.id] || []).length === 1; })[0];
const singleList = idx.senseUnits[singleSense.id];

console.log('\n[1] 冷却期内不重复抽到刚答过的句子');
(function () {
  const hot = multiList[0];
  const srs = {};
  // 1 分钟前刚答对：due 12 小时后，冷却 = min(12h, 30min) = 30min
  srs[hot.unitId] = srsUpdate(null, true, now - 60000);
  let hit = 0;
  for (let i = 0; i < 40; i += 1) {
    buildRoundUnits(multiList, 'random', null, { srs: srs, now: now }).forEach(function (u) {
      if (u.unitId === hot.unitId) hit += 1;
    });
  }
  assert(isUnitCooling(hot, srs, now, RECENT_COOLDOWN_MS), 'isUnitCooling 判定冷却中');
  assert(hit === 0, '冷却句 40 次组题一次都不出现', 'hit=' + hit);
}());

console.log('\n[2] 多句义项换一句；单句义项整句在冷却则该义项不出');
(function () {
  const hot = multiList[0];
  const srs = {};
  srs[hot.unitId] = srsUpdate(null, true, now - 60000);
  const picked = buildRoundUnits(multiList, 'random', null, { srs: srs, now: now });
  assert(picked.length > 0, '多句义项换句后仍有题', 'picked=' + picked.length);
  assert(picked.every(function (u) { return u.unitId !== hot.unitId; }), '换出的不是冷却句');

  if (singleList.length === 1) {
    const only = singleList[0];
    const s2 = {};
    s2[only.unitId] = srsUpdate(null, false, now - 60000); // 答错：10 分钟冷却
    // 混合池：这句在冷却，其余是从未答过的题（真实场景就是「整库里只有刚答的这句在冷却」）
    const others = idx.allUnits.filter(function (u) { return u.unitId !== only.unitId; }).slice(0, 20);
    let hitOnce = 0;
    for (let i = 0; i < 40; i += 1) {
      buildRoundUnits(others.concat(only), 'random', null, { srs: s2, now: now }).forEach(function (u) {
        if (u.unitId === only.unitId) hitOnce += 1;
      });
    }
    assert(hitOnce === 0,
      '单句义项答错后冷却期内不再抽到同一句（旧版会重复）', 'hitOnce=' + hitOnce);
  }
}());

console.log('\n[3] 模拟退出重开：srs 经序列化恢复后冷却仍生效');
(function () {
  const hot = multiList[0];
  const srs = {};
  srs[hot.unitId] = srsUpdate(null, true, now - 60000);
  // 等价于 localStorage.getItem(KEYS.srs) -> JSON.parse：时间戳是绝对值，不受重开影响
  const restored = JSON.parse(JSON.stringify(srs));
  assert(isUnitCooling(hot, restored, now, RECENT_COOLDOWN_MS), '恢复后的 srs 仍能判定冷却中');
  let hit = 0;
  for (let i = 0; i < 40; i += 1) {
    buildRoundUnits(multiList, 'random', null, { srs: restored, now: now }).forEach(function (u) {
      if (u.unitId === hot.unitId) hit += 1;
    });
  }
  assert(hit === 0, '重开后冷却句依然一次都不出现', 'hit=' + hit);

  // 时间正常前进：冷却到期后不再被判定为冷却
  const muchLater = now + RECENT_COOLDOWN_MS + 60000;
  assert(!isUnitCooling(hot, restored, muchLater, RECENT_COOLDOWN_MS), '冷却到期后判定为已过期');
}());

console.log('\n[4] 冷却到期后最久没考的句子回到队列');
(function () {
  const srs = {};
  // 三条都考过，各自早已过冷却，最后一条 last 最小 = 最久没考
  multiList.forEach(function (u, i) {
    srs[u.unitId] = { n: 1, last: now - RECENT_COOLDOWN_MS * (i + 2), due: now - 1 };
  });
  const oldest = multiList[multiList.length - 1];
  let back = 0;
  for (let i = 0; i < 20; i += 1) {
    buildRoundUnits(multiList, 'random', null, { srs: srs, now: now }).forEach(function (u) {
      if (u.unitId === oldest.unitId) back += 1;
    });
  }
  assert(back > 0, '冷却结束后最久没考的句子被抽到', 'back=' + back);
}());

console.log('\n[5] srsOn=true 时补足候选也不混入刚答错的冷却单元');
(function () {
  const hot = multiList[0];
  const srs = {};
  // 刚答错：10 分钟后到期；其余句子设为很久没考但已到期
  srs[hot.unitId] = srsUpdate(null, false, now - 1000); // due = now + 10min - 1000
  const pool = idx.allUnits.filter(function (u) { return u.unitId !== hot.unitId; }).slice(0, 30);
  pool.forEach(function (u) { srs[u.unitId] = { n: 2, last: now - 86400000, due: now - 1000 }; });
  let hotHit = 0;
  for (let i = 0; i < 30; i += 1) {
    buildRoundUnits(pool.concat(hot), 'random', null, { srs: srs, srsOn: true, now: now }).forEach(function (u) {
      if (u.unitId === hot.unitId) hotHit += 1;
    });
  }
  assert(hotHit === 0, '艾宾浩斯模式下冷却期内也不补入刚答错单元', 'hotHit=' + hotHit);
}());

console.log(dash);
if (failures.length) {
  console.log('失败明细（' + failures.length + ' 条）');
  failures.forEach(function (f) { console.log('  - ' + f); });
  console.log('COOLDOWN_PERSIST_PASS: NO');
} else {
  console.log('失败明细（0 条）');
  console.log('  （无）');
  console.log('COOLDOWN_PERSIST_PASS: YES');
}
console.log(dash);
process.exitCode = failures.length ? 1 : 0;
