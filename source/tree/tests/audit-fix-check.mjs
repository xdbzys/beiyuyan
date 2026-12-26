/**
 * 全面审计发现问题的回归测试（纯逻辑，无浏览器）。
 * 覆盖：
 *  A. dailyTasks 在 srsOn=false 时不应给出「到期复习」量（错误文案的根因）。
 */
import assert from 'node:assert/strict';
import { dailyTasks } from '../src/core.js';

let pass = 0;
function ok(name, fn) {
  try { fn(); pass += 1; console.log('  PASS  ' + name); }
  catch (e) { console.log('  FAIL  ' + name + '  ' + e.message); process.exitCode = 1; }
}
function mmAgo(ms) { return Date.now() - ms; }

console.log('[A] dailyTasks 与 srsOn 开关一致性');
const srsDue = { u1: { n: 1, last: mmAgo(2 * 86400000), due: mmAgo(1000) } };
const idx = { allUnits: [{ unitId: 'u1' }, { unitId: 'u2' }] };

ok('srsOn=false 时 dueReview=0（不应提示「记忆法已开启/到期复习」）', function () {
  const r = dailyTasks([], srsDue, idx, Date.now(), false);
  assert.equal(r.dueReview, 0, '关记忆法时不应有到期复习数');
  assert.ok(r.newLearn > 0, '关记忆法时应推荐新学');
});

ok('srsOn=true 时 dueReview 正常统计', function () {
  const r = dailyTasks([], srsDue, idx, Date.now(), true);
  assert.equal(r.dueReview, 1);
  assert.equal(r.newLearn, 0);
});

ok('不传 srsOn 时默认按开启处理（向后兼容）', function () {
  const r = dailyTasks([], srsDue, idx, Date.now());
  assert.equal(r.dueReview, 1);
});

console.log('\n审计修复回归：' + pass + ' 项通过');
