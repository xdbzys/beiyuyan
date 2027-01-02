/**
 * 文言文知识准确性回归测试（v1.17.8）
 * 背景：用户指出「得无……乎」把句末语气词写窄——固定结构的关键是「得无」本身，
 *       句末只要是否疑问语气词（乎/耶/欤/与/邪）都构成该固定句式。
 * 本测试锁定修复：
 *   1) 揣测判断结构的 form 必须体现「句末疑问语气词可替换」；
 *   2) 「无乃……欤」与其例句「无乃尔是过与」不再自相矛盾；
 *   3) 固定结构条的规则须点明「句末疑问语气词可换、译法不变」这一通用规律；
 *   4) markers 同步更新；条目总数与分组保持不变（不破坏 v19-check 的 34 条断言）。
 */
import { syntaxPatterns } from '../src/data/wordBank.js';

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.log('  ✗ ' + msg); }
}

const fixed = syntaxPatterns.find(function (p) { return p.id === 'fixed'; });
const structs = fixed.structures;
const find = function (kw) { return structs.find(function (s) { return s.form.indexOf(kw) >= 0; }); };
const hasAll = function (str, arr) { return arr.every(function (x) { return str.indexOf(x) >= 0; }); };

console.log('[1] 揣测判断结构：句末疑问语气词可替换');
const dewu = find('得无');
ok(!!dewu, '存在「得无」固定结构条目');
ok(hasAll(dewu.form, ['得无', '乎', '耶', '欤']), '「得无」form 含「乎/耶/欤」等可换语气词（实际：' + dewu.form + '）');
ok(hasAll(dewu.form, ['毋', '微']), '「得无」form 含同义结构「得毋/得微」（实际：' + dewu.form + '）');
const wunai = find('无乃……乎');
ok(!!wunai, '存在「无乃……乎」固定结构条目');
ok(hasAll(wunai.form, ['无乃', '乎', '欤', '耶']), '「无乃」form 含「乎/欤/耶」等可换语气词（实际：' + wunai.form + '）');

console.log('[2] 「无乃……与（欤）」不再重复成条，例句仍保留在规则里');
const wunaiList = structs.filter(function (s) { return s.form.indexOf('无乃') >= 0; });
ok(wunaiList.length === 1, '「无乃」只保留 1 条固定结构，不再拆成两条（实际 ' + wunaiList.length + ' 条）');
ok(hasAll(wunaiList[0].form, ['与', '欤']), '该条 form 采用「与（欤）」并存写法（实际：' + wunaiList[0].form + '）');
ok(rulesJoinedForCheck().indexOf('无乃尔是过与') >= 0, '「无乃尔是过与」例句保留在规则说明中');

console.log('[3] 通用规律写进规则');
const rulesJoined = fixed.rules.join(' ');
ok(/疑问语气词|语气词.*可换|可换.*语气词/.test(rulesJoined), '规则中点明「句末疑问语气词可替换」');

console.log('[4] markers 同步');
ok(hasAll(fixed.markers.join(' '), ['得无', '无乃']), 'markers 含得无/无乃');
ok(/得无[^\s]*[耶欤与]/.test(fixed.markers.join(' ')), 'markers 中得无写法体现语气词可换');

console.log('[5] 规模与分组');
ok(structs.length === 43, '固定结构 43 条（补齐高频时间 / 推论结构并去掉重复条后，实际 ' + structs.length + '）');
ok(new Set(structs.map(function (s) { return s.group; })).size === 5, '固定结构仍分 5 组');

function rulesJoinedForCheck() { return fixed.rules.join(' '); }

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
