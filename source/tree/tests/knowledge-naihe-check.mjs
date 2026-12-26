/**
 * 文言文知识回归测试（v1.17.9）
 * 用户指出：「如…何」被省略了省略号，导致写成「如何」，与另一个固定句式「如何/何如」(怎么样) 混淆，
 *          出现两个「如何」固定句式，且与例句「如太行、王屋何？」(拆开式 如……何) 及译法「把……怎么办」三处矛盾。
 * 权威（高考网/沪江/百度百科/21cnjy/查字典）：
 *   - 拆开插入式「如……何 / 奈……何 / 若……何」= 把/对/拿……怎么样（中间夹名词代词）。
 *   - 不拆开式「奈何 / 如何 / 若何 / 何如」= 怎么办 / 怎么样。
 * 本测试锁定：
 *   1) 拆开式条目 form 必须带省略号，且译法为「……怎么样/怎么办」；
 *   2) 不拆开式条目独立、译法为「怎么样/怎么办」，不再与拆开式混成一条；
 *   3) 例句与各自 form 一致；条目总数与分组不变（不破坏 v19-check 的 34 条断言）。
 */
import { syntaxPatterns } from '../src/data/wordBank.js';

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.log('  ✗ ' + msg); }
}

const fixed = syntaxPatterns.find(function (p) { return p.id === 'fixed'; });
const structs = fixed.structures;
const split = structs.find(function (s) { return s.example.indexOf('如太行、王屋何') >= 0; });
const nosplit = structs.find(function (s) { return s.example.indexOf('今日之事何如') >= 0; });

console.log('[1] 拆开式「如……何」条目');
ok(!!split, '存在「如太行、王屋何？」拆开式例句条目');
ok(split.form.indexOf('如……何') >= 0, '拆开式 form 含带省略号的「如……何」（实际：' + split.form + '）');
ok(split.form.indexOf('奈……何') >= 0 && split.form.indexOf('若……何') >= 0, '拆开式 form 含「奈……何 / 若……何」');
ok(!/奈何\s*\/\s*如何/.test(split.form), '拆开式 form 不再把「奈何 / 如何」并列（避免与不拆开式混淆）');
ok(/怎么样|怎么办/.test(split.meaning), '拆开式译法为「把……怎么样/怎么办」（实际：' + split.meaning + '）');

console.log('[2] 不拆开式「何如/如何」条目');
ok(!!nosplit, '存在「今日之事何如？」不拆开式例句条目');
ok(hasAll(nosplit.form, ['何如', '如何']), '不拆开式 form 含「何如 / 如何」（实际：' + nosplit.form + '）');
ok(/怎么样/.test(nosplit.meaning), '不拆开式译法为「怎么样」（实际：' + nosplit.meaning + '）');

console.log('[3] 不出现两个「如何」混淆');
const formsWithRuh = structs.filter(function (s) { return /(^|[\/（\s])如何($|[\/）\s])/.test(s.form); });
ok(formsWithRuh.length === 1, '全表仅 1 条固定结构 form 含独立「如何」（实际 ' + formsWithRuh.length + ' 条）');

console.log('[4] 规模不回归');
ok(structs.length === 34, '固定结构仍为 34 条（实际 ' + structs.length + '）');
ok(new Set(structs.map(function (s) { return s.group; })).size === 5, '固定结构仍分 5 组');

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

function hasAll(str, arr) { return arr.every(function (x) { return str.indexOf(x) >= 0; }); }
