#!/usr/bin/env node
/**
 * 闪卡「默认只显示例句 + 单项查看某句意思」专项验证。
 * 用法：node tests/flash-eg-check.mjs
 *
 * 覆盖：
 *  1) 默认 flashDisplay = eg（新用户默认只给例句）。
 *  2) 「义译 + 例句」(all) 模式仍在——Segmented 两个选项都保留，不删除。
 *  3) 只显示例句模式下每条例句都有独立展开按钮，展开读该字在本句中的意思
 *     wordTranslation / 全句 translation / 义项 modern 兜底。
 *  4) 换词、换模式时已展开的句意会收起（revealedEg 重置）。
 * 结论行：FLASH_EG_PASS: YES | NO
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SETTINGS, buildIndex } from '../src/core.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const failures = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + (detail ? ' → ' + detail : ''));
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}
const src = fs.readFileSync(path.join(ROOT, 'src', 'pagesFlash.jsx'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');

console.log('--- 闪卡只显示例句 / 单项查看句意 ---');

assert(DEFAULT_SETTINGS.flashDisplay === 'eg', '默认只显示例句 flashDisplay=eg',
  'default=' + DEFAULT_SETTINGS.flashDisplay);

assert(/value:\s*'all'[\s\S]{0,40}label:\s*'义译 \+ 例句'/.test(src)
  && /value:\s*'eg'[\s\S]{0,40}label:\s*'只显示例句'/.test(src),
  '「义译 + 例句」与「只显示例句」两种模式都保留', 'Segmented 两项俱在');

assert(/const \[revealedEg, setRevealedEg\] = useState\(\{\}\)/.test(src),
  '每项独立展开状态 revealedEg 存在（按 exampleId 区分）');
assert(/function toggleEg\(id\)/.test(src) && /setRevealedEg\(function \(m\)/.test(src),
  '单项展开切换函数 toggleEg 存在');

assert(/u\.example\.wordTranslation[\s\S]{0,200}u\.example\.translation/.test(src)
  && /u\.sense && u\.sense\.modern/.test(src),
  '句意来源：wordTranslation → translation → 义项 modern 兜底');

assert(/egOnlyReveal/.test(src) && /看这句义译/.test(src) && /收起这句义译/.test(src),
  '每条例句带「看这句义译 / 收起这句义译」按钮');
assert(/className="egOnlyMean"/.test(src), '展开后显示句意区 egOnlyMean');

// 换词 / 换模式应重置展开状态
const goReset = /function go\(step\)[\s\S]{0,200}setRevealedEg\(\{\}\)/.test(src);
const changeReset = /function changeDisplay\(v\)[\s\S]{0,200}setRevealedEg\(\{\}\)/.test(src);
assert(goReset, '换词 go() 收起所有已展开句意');
assert(changeReset, '换模式 changeDisplay() 收起所有已展开句意');

assert(/\.egOnlyReveal[\s\S]{0,200}\.egOnlyMean/.test(css), '新增样式已写入 styles.css');

// 本次新增：例句打乱 + 底部「看义译」自动跳转展开
assert(/export function shuffleUnits\(list, rand\)/.test(src)
  && /for \(let i = arr\.length - 1; i > 0; i -= 1\)/.test(src),
  'shuffleUnits Fisher-Yates 打乱纯函数存在');
assert(/return shuffleUnits\(out, seededRandom\(shuffleSeed\)\)/.test(src), 'egList 例句经 seed 驱动的 shuffleUnits 打乱顺序');
assert(/function revealAll\(\)[\s\S]{0,200}setOpen\(true\)/.test(src),
  'revealAll() 切到 all 并 setOpen(true) 自动展开');
assert(/onClick=\{revealAll\}>看义译/.test(src), '底部「看义译」按钮调用 revealAll');

// shuffleUnits 纯函数行为：用固定随机源做确定性验证（不改原数组、能产生不同排列）
(function () {
  const srcFlash = fs.readFileSync(path.join(ROOT, 'src', 'pagesFlash.jsx'), 'utf8');
  const m = /export function shuffleUnits\(list, rand\)[\s\S]*?\n\}/.exec(srcFlash);
  assert(!!m, '提取 shuffleUnits 源码用于行为验证');
  if (m) {
    // eslint-disable-next-line no-new-func
    const shuffleUnits = new Function('return (' + m[0].replace('export function', 'function') + ')')();
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const copy = input.slice();
    // 固定随机源：恒返回 0 → 每步都取 j=0，得到一个确定但不同的排列
    const out = shuffleUnits(input, function () { return 0; });
    assert(out.length === input.length && out.slice().sort(function (a, b) { return a - b; }).join() === '1,2,3,4,5,6,7,8',
      'shuffleUnits 打乱后元素不丢不重');
    assert(JSON.stringify(input) === JSON.stringify(copy), 'shuffleUnits 不修改原数组');
    assert(JSON.stringify(out) !== JSON.stringify(input), 'shuffleUnits 确实改变顺序（固定源下）');
  }
}());

// 数据层：确认例句确实带 wordTranslation / translation，能支撑「看某句意思」
const idx = buildIndex();
let withWordMean = 0;
let withFullTr = 0;
idx.allUnits.slice(0, 200).forEach(function (u) {
  const ex = u.example || {};
  if (ex.wordTranslation) withWordMean += 1;
  if (ex.translation) withFullTr += 1;
});
console.log('  抽样 200 单元：wordTranslation=' + withWordMean + '，translation=' + withFullTr);
assert(withWordMean > 0, '例句含该字在本句中的意思(wordTranslation)数据');

console.log('\n--- 汇总 ---');
if (failures.length) {
  failures.forEach(function (f) { console.log('  FAIL: ' + f); });
  console.log('FLASH_EG_PASS: NO');
} else {
  console.log('FLASH_EG_PASS: YES');
}
process.exitCode = failures.length ? 1 : 0;
