#!/usr/bin/env node
/**
 * 闪卡「每次点开都随机顺序」专项验证。
 * 用法：node tests/flash-reshuffle-check.mjs
 *
 * 覆盖：
 *  1) seededRandom：同种子同序列、不同种子不同序列（可复现映射）。
 *  2) newShuffleSeed：产生 32 位无符号整数种子，多次调用有变化。
 *  3) shuffleUnits + seededRandom：换种子确实改变排列（>=4 元素确定性验证）。
 *  4) 静态检查：egList 打乱依赖 shuffleSeed；go / changeDisplay / active 往返三处都会 reshuffle。
 *  5) active prop 从 LearnPage 传入 FlashPanel。
 * 结论行：FLASH_RESHUFFLE_PASS: YES | NO
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const failures = [];
function assert(cond, name, detail) {
  if (cond) console.log('  [PASS] ' + name);
  else { console.log('  [FAIL] ' + name + (detail ? ' — ' + detail : '')); failures.push(name); }
}

const flashSrc = fs.readFileSync(path.join(ROOT, 'src/pagesFlash.jsx'), 'utf8');
const learnSrc = fs.readFileSync(path.join(ROOT, 'src/pagesLearn.jsx'), 'utf8');

// 从 JSX 源码里抽出三个纯函数定义并在沙箱里执行（它们只用标准 JS，无 JSX）。
function extractFn(name) {
  const start = flashSrc.indexOf('export function ' + name);
  if (start < 0) throw new Error('找不到函数 ' + name);
  let i = flashSrc.indexOf('{', start), depth = 0, end = -1;
  for (; i < flashSrc.length; i++) {
    const ch = flashSrc[i];
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  return flashSrc.slice(start, end).replace(/^export /, '');
}
const sandbox = new Function(
  extractFn('shuffleUnits') + '\n' + extractFn('seededRandom') + '\n' + extractFn('newShuffleSeed') +
  '\nreturn { shuffleUnits, seededRandom, newShuffleSeed };'
)();
const { shuffleUnits, seededRandom, newShuffleSeed } = sandbox;

console.log('--- 1) seededRandom 可复现映射 ---');
const seqA = Array.from({ length: 8 }, seededRandom(12345));
const seqA2 = Array.from({ length: 8 }, seededRandom(12345));
const seqB = Array.from({ length: 8 }, seededRandom(54321));
assert(seqA.every((v, i) => v === seqA2[i]), '同种子产生完全相同的随机序列');
assert(seqA.some((v, i) => v !== seqB[i]), '不同种子产生不同随机序列');
assert(seqA.every((v) => v >= 0 && v < 1), '随机值都落在 [0,1)');

console.log('--- 2) newShuffleSeed 种子生成 ---');
const seeds = Array.from({ length: 40 }, newShuffleSeed);
assert(seeds.every((s) => Number.isInteger(s) && s >= 0 && s <= 4294967295), '种子是 32 位无符号整数');
assert(new Set(seeds).size > 35, '多次调用种子基本各不相同（随机性）', 'unique=' + new Set(seeds).size);

console.log('--- 3) 换种子改变排列 ---');
const base = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'];
const p1 = shuffleUnits(base, seededRandom(111)).join(',');
const p2 = shuffleUnits(base, seededRandom(222)).join(',');
const p3 = shuffleUnits(base, seededRandom(333)).join(',');
assert(p1 !== p2 && p2 !== p3 && p1 !== p3, '不同种子对同一批例句产生不同顺序', p1 + ' | ' + p2 + ' | ' + p3);
assert(shuffleUnits(base, seededRandom(111)).join(',') === p1, '相同种子排列可复现');
const shuffled = shuffleUnits(base, seededRandom(999));
assert(shuffled.slice().sort().join(',') === base.slice().sort().join(','), '打乱不丢不重元素');
assert(base.join(',') === 'e1,e2,e3,e4,e5,e6', '打乱不修改原数组');

console.log('--- 4) 静态检查三处 reshuffle 时机 ---');
assert(/return shuffleUnits\(out, seededRandom\(shuffleSeed\)\)/.test(flashSrc), 'egList 用 seed 驱动打乱');
assert(/\[word, senses, scope, app\.index, shuffleSeed\]/.test(flashSrc), 'useMemo 依赖含 shuffleSeed（种子变即重算）');
assert(/function go\(step\)[\s\S]{0,300}reshuffle\(\)/.test(flashSrc), '翻卡 go() 会 reshuffle');
assert(/function changeDisplay\(v\)[\s\S]{0,300}reshuffle\(\)/.test(flashSrc), '切换模式 changeDisplay() 会 reshuffle');
assert(/if \(active && !wasActive\.current\) reshuffle\(\)/.test(flashSrc), '切 Tab 往返 active false→true 会 reshuffle');
assert(/useState\(newShuffleSeed\)/.test(flashSrc), '种子初值用 newShuffleSeed（跨会话不同）');

console.log('--- 5) active prop 传递 ---');
assert(/<FlashPanel words=\{wordList\} scope=\{exampleScope\} active=\{active\} \/>/.test(learnSrc),
  'LearnPage 把 active 传给 FlashPanel');

console.log('\n--- 汇总 ---');
if (failures.length) { console.log('FAIL: ' + failures.join('; ')); console.log('FLASH_RESHUFFLE_PASS: NO'); process.exit(1); }
console.log('FLASH_RESHUFFLE_PASS: YES');
