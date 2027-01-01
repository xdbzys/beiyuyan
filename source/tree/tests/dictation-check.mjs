#!/usr/bin/env node
/**
 * 课文默写 · 纯逻辑自测（Node，无浏览器）。
 * 覆盖：拆句、三种难度的挖空规划、判分、逐空标记、分组、全篇课文可默写性。
 *
 * 用法：node tests/dictation-check.mjs
 */
import {
  DICTATION_MIN_CHARS, DICTATION_MODES, DICTATION_PAGE_SIZE, buildDictation, chunkSentences, gradeDictation,
  isBlankable, markDictation, normalizeDictation, planSentence, splitSentences
} from '../src/dictation.js';
import { texts } from '../src/data/texts.js';
import { words } from '../src/data/wordBank.js';

let pass = 0; const fails = [];
function t(name, fn) {
  try { fn(); pass += 1; console.log('  [PASS] ' + name); }
  catch (e) { fails.push(name + ' → ' + e.message); console.log('  [FAIL] ' + name + ' → ' + e.message); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || '断言失败'); }
function eq(a, b, msg) { if (a !== b) throw new Error((msg || '') + ' 期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a)); }

const charSet = new Set(words.map((w) => w.char));

console.log('=== 1) 拆句 ===');
t('按句末标点拆句并保留标点', () => {
  const s = splitSentences(['山不在高，有仙则名。水不在深，有龙则灵。', '孔子云：何陋之有？']);
  eq(s.length, 3, '句数');
  eq(s[0].text, '山不在高，有仙则名。');
  eq(s[1].text, '水不在深，有龙则灵。');
  eq(s[2].text, '孔子云：何陋之有？');
  eq(s[0].para, 0); eq(s[2].para, 1);
});
t('空段落与空串不会产生空句', () => {
  eq(splitSentences(['', null, '  ']).length, 0);
  eq(splitSentences(null).length, 0);
});

console.log('=== 2) 挖空规划 · 考点字 ===');
t('考点字优先被挖空，答案按原序拼出', () => {
  const p = planSentence('学而时习之，不亦说乎？', 'key', charSet);
  ok(p.tokens.some((x) => x.ch === '而' && x.blank), '「而」应被挖空');
  ok(p.tokens.some((x) => x.ch === '之' && x.blank), '「之」应被挖空');
  ok(p.tokens.some((x) => x.ch === '说' && x.blank), '「说」应被挖空');
  ok(p.tokens.some((x) => x.ch === '乎' && x.blank), '「乎」应被挖空');
  ok(p.tokens.some((x) => !x.blank && isBlankable(x.ch)), '至少保留一个可见字');
  const ans = p.tokens.filter((x) => x.blank).map((x) => x.ch).join('');
  eq(p.answer, ans, '答案与空缺一致');
  eq(p.blanks, Array.from(p.answer).length);
});
t('考点字不足 2 处时按句长补挖，答案非空', () => {
  const p = planSentence('之一二三四五。', 'key', new Set());
  ok(p.blanks >= 2, '至少挖 2 处，实际 ' + p.blanks);
  ok(p.answer.length >= 2);
  ok(p.tokens[0].blank === false, '首字不挖，留下语境');
});
t('极短句不会整句全空', () => {
  const p = planSentence('之乎者也。', 'key', charSet);
  ok(p.visible.length > 0, '必须留可见字');
});

console.log('=== 3) 挖空规划 · 留半句 / 整句 ===');
t('留半句：逗号前的分句保留，逗号后留空', () => {
  const p = planSentence('学而时习之，不亦说乎？', 'half', charSet);
  const comma = p.tokens.findIndex((x) => x.ch === '，');
  p.tokens.forEach((x, i) => {
    if (i < comma && isBlankable(x.ch)) ok(!x.blank, '逗号前字 ' + x.ch + ' 不应被挖');
    if (i > comma && isBlankable(x.ch)) ok(x.blank, '逗号后字 ' + x.ch + ' 应被挖');
  });
  ok(p.blanks >= 2);
});
t('留半句：无停顿的句子空后半段', () => {
  const p = planSentence('不足为外人道也。', 'half', charSet);
  const idx = p.tokens.map((x) => x.blank ? 1 : 0);
  ok(idx.some((v) => v === 1), '应有空缺');
  ok(p.tokens[0].blank === false, '首字应保留');
});
t('整句默写：只留首字与标点，其余全空', () => {
  const p = planSentence('古之学者必有师。', 'full', charSet);
  const blanks = p.tokens.filter((x) => x.blank).map((x) => x.ch);
  eq(p.tokens.find((x) => x.ch === '古').blank, false, '首字保留');
  eq(blanks.join(''), '之学者必有师', '其余汉字全空');
  eq(p.answer, '之学者必有师');
});
t('三种难度都保证：原文含目标字、答案非空、可见字非空', () => {
  const s = '位卑则足羞，官盛则近谀。';
  DICTATION_MODES.forEach((m) => {
    const p = planSentence(s, m.value, charSet);
    ok(p.blanks > 0, m.label + ' 应有空缺');
    ok(p.answer.length === p.blanks);
    ok(p.visible.replace(/[，。！？；：、]/g, '').length >= 1, m.label + ' 应留可见字');
  });
});

console.log('=== 4) 判分与逐空标记 ===');
t('归一化去掉空白与标点', () => {
  eq(normalizeDictation(' 抑 郁 。'), '抑郁');
  eq(normalizeDictation('不—知'), '不知');
});
t('全对才判对（忽略标点空白），错一字判错', () => {
  ok(gradeDictation('学 而 时习 之', '学而时习之').ok, '忽略空白应判对');
  ok(gradeDictation('学而时习之。', '学而时习之').ok, '忽略句号应判对');
  ok(!gradeDictation('学而时习也', '学而时习之').ok, '错一字应判错');
  ok(!gradeDictation('', '学而时习之').ok, '空输入判错');
  ok(!gradeDictation('学而', '学而时习之').ok, '漏字判错');
  ok(!gradeDictation('学而时习之之', '学而时习之').ok, '多字判错');
});
t('逐空标记按序给出每个空的对错', () => {
  const m = markDictation('学而时习也', '学而时习之');
  eq(m.length, 5);
  ok(m[0].ok && m[1].ok && m[2].ok && m[3].ok, '前四点对');
  eq(m[4].ok, false); eq(m[4].ch, '之'); eq(m[4].typed, '也');
  const short = markDictation('学而', '学而时习之');
  eq(short[2].ok, false); eq(short[2].typed, '');
});

console.log('=== 5) 分组 ===');
t('按每组固定句数切分，末组可不足', () => {
  const list = new Array(20).fill(0).map((_, i) => ({ idx: i }));
  const chunks = chunkSentences(list, 8);
  eq(chunks.length, 3);
  eq(chunks[0].length, 8); eq(chunks[1].length, 8); eq(chunks[2].length, 4);
  eq(DICTATION_PAGE_SIZE, 8);
});

console.log('=== 6) 全篇课文可默写性（36 篇 × 3 难度） ===');
t('所有课文三种难度均可规划，不缺字段、不空答案', () => {
  let total = 0; let skipped = 0; let badSkip = 0;
  texts.forEach((tx) => {
    DICTATION_MODES.forEach((m) => {
      const plans = buildDictation(tx.paragraphs, m.value, charSet);
      ok(plans.length > 0, '《' + tx.title + '》' + m.label + ' 无可默写句');
      plans.forEach((p) => {
        total += 1;
        ok(Array.isArray(p.tokens) && p.tokens.length > 0, 'tokens 缺失');
        ok(p.blanks >= 1 && p.answer.length >= 1, '无空缺: ' + p.text);
        ok(p.visible.length >= 1, '无可见字: ' + p.text);
        ok(p.tokens.every((x) => typeof x.ch === 'string' && x.ch.length > 0), '空 token');
        ok(p.tokens.map((x) => x.ch).join('') === p.text, 'tokens 拼接应还原原句');
      });
    });
    // 键：只允许「过短（不足 3 字）/ 纯标点」的句子被跳过
    splitSentences(tx.paragraphs).forEach((s) => {
      const han = Array.from(s.text).filter(isBlankable).length;
      const kept = buildDictation([s.text], 'key', charSet).length;
      if (!kept) {
        if (han >= DICTATION_MIN_CHARS) badSkip += 1;
        else skipped += 1;
      }
    });
  });
  ok(total > 1000, '总句数异常: ' + total);
  ok(badSkip === 0, '有本可默写却被跳过的句子: ' + badSkip);
  console.log('    规划句数=' + total + ' · 跳过过短句=' + skipped);
});
t('考点字难度：每句挖空数合理（2~14 处）', () => {
  let tooFew = 0; let tooMany = 0;
  texts.forEach((tx) => {
    buildDictation(tx.paragraphs, 'key', charSet).forEach((p) => {
      if (p.blanks < 2) tooFew += 1;
      if (p.blanks > 14) tooMany += 1;
    });
  });
  ok(tooFew === 0, '挖空过少的句子: ' + tooFew);
  ok(tooMany === 0, '挖空过多的句子: ' + tooMany);
});

console.log(pass + ' 通过 / ' + fails.length + ' 失败');
fails.forEach((f) => console.log('  FAIL ' + f));
console.log('DICTATION_CHECK: ' + (fails.length === 0 ? 'YES' : 'NO'));
if (fails.length) process.exitCode = 1;
