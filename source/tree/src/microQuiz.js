/**
 * 判定后的「微练习」题库（全部复用背语雁现有 wordBank / syntaxPatterns 数据，
 * 不引入外部题库；每题可回溯到词条、义项与出处）。
 *
 * 支持五类：同类句判断 / 古今异义 / 词类活用 / 通假识别 / 特殊句式。
 * 某类缺少真实数据或干扰项不足时自动跳过，绝不编造例句或选项。
 */
import {
  glossesTooClose, senseUnitsOf, shuffleArray, shortModern, syntaxPatterns, words
} from './core.js';

const FLEX_TYPES = [
  '名词作动词', '名词作状语', '形容词作动词', '形容词作名词',
  '动词作名词', '使动用法', '意动用法', '为动用法'
];

/** 全库「通「X」」义项索引（延迟构建一次）。 */
let tongjiaCache = null;
function tongjiaPool() {
  if (tongjiaCache) return tongjiaCache;
  const list = [];
  (Array.isArray(words) ? words : []).forEach(function (w) {
    (w.senses || []).forEach(function (s) {
      const m = String(s.gloss || '').match(/通「([^」]+)」/);
      if (!m) return;
      const ex = (s.examples || [])[0];
      list.push({
        word: w.char,
        target: m[1],
        gloss: s.gloss,
        senseId: s.id,
        text: ex && ex.text ? ex.text : '',
        source: ex && ex.source ? ex.source : ''
      });
    });
  });
  tongjiaCache = list;
  return list;
}

/** 全库古今异义条目。 */
function ancientPool() {
  const out = [];
  (Array.isArray(words) ? words : []).forEach(function (w) {
    const am = w.ancientModern;
    if (!am || !Array.isArray(am.items)) return;
    am.items.forEach(function (it) {
      out.push(Object.assign({}, it, { word: w.char, wordId: w.id }));
    });
  });
  return out;
}

/** 全库词类活用类型（来自真实 flexUsage.items + 高考常考类型表）。 */
function flexTypePool() {
  const set = new Set(FLEX_TYPES);
  (Array.isArray(words) ? words : []).forEach(function (w) {
    const fu = w.flexUsage;
    if (fu && Array.isArray(fu.items)) {
      fu.items.forEach(function (it) { if (it && it.type) set.add(it.type); });
    }
  });
  return Array.from(set);
}

function uniqueBy(arr, pick) {
  const seen = new Set();
  return arr.filter(function (x) {
    const k = String(pick(x) || '');
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function pickDistractors(pool, exclude, count, pick) {
  return uniqueBy(
    shuffleArray(pool.filter(function (x) { return String(pick(x)) !== String(exclude); })),
    pick
  ).slice(0, count);
}

/** 返回当前例句可出的全部题型（按优先级：同类句 → 古今异义 → 词类活用 → 通假 → 句式）。 */
export function microQuizKinds(unit, index) {
  if (!unit || !index) return [];
  const kinds = [];
  const same = senseUnitsOf(unit.senseId, index).filter(function (u) {
    return u.unitId !== unit.unitId && u.example && u.example.text && u.example.text !== unit.example.text;
  });
  const otherSense = index.allUnits.filter(function (u) {
    return u.senseId !== unit.senseId && u.example && u.example.text
      && u.example.text !== unit.example.text
      && !glossesTooClose(u.sense.modern, unit.sense.modern);
  });
  if (same.length && otherSense.length) kinds.push({ key: 'same', label: '同类句判断' });

  const ancient = ancientPool();
  if (unit.word.ancientModern && Array.isArray(unit.word.ancientModern.items)
    && unit.word.ancientModern.items.length
    && ancient.some(function (a) { return a.wordId !== unit.wordId; })) {
    kinds.push({ key: 'ancient', label: '古今异义' });
  }
  if (unit.word.flexUsage && Array.isArray(unit.word.flexUsage.items)
    && unit.word.flexUsage.items.length) {
    kinds.push({ key: 'flex', label: '词类活用' });
  }
  const tj = tongjiaPool().filter(function (x) { return x.word === unit.word.char; });
  if (tj.length && tongjiaPool().some(function (x) { return x.word !== unit.word.char; })) {
    kinds.push({ key: 'tongjia', label: '通假识别' });
  }
  if (Array.isArray(unit.word.relatedPatterns) && unit.word.relatedPatterns.length
    && Array.isArray(syntaxPatterns) && syntaxPatterns.length > 3) {
    kinds.push({ key: 'pattern', label: '特殊句式' });
  }
  return kinds;
}

/**
 * 构造一道微练习。
 * @returns {{kind:string,label:string,prompt:string,options:Array<{label:string,ok:boolean}>,trace:string}|null}
 */
export function buildMicroQuiz(unit, index, kind) {
  if (!unit || !index) return null;
  const kinds = microQuizKinds(unit, index);
  const chosen = kinds.find(function (k) { return k.key === kind; }) || kinds[0];
  if (!chosen) return null;

  if (chosen.key === 'same') {
    const same = senseUnitsOf(unit.senseId, index).filter(function (u) {
      return u.unitId !== unit.unitId && u.example && u.example.text && u.example.text !== unit.example.text;
    });
    const pool = index.allUnits.filter(function (u) {
      return u.senseId !== unit.senseId && u.example && u.example.text
        && u.example.text !== unit.example.text
        && !glossesTooClose(u.sense.modern, unit.sense.modern);
    });
    const truth = same[0];
    const wrong = pickDistractors(pool, unit.unitId, 1, function (u) { return u.example.text; });
    if (!truth || !wrong.length) return null;
    const opts = shuffleArray([{ label: truth.example.text, ok: true }]
      .concat(wrong.map(function (u) { return { label: u.example.text, ok: false }; })));
    return {
      kind: chosen.key, label: chosen.label,
      prompt: '下列哪一句中的「' + unit.word.char + '」也表「' + shortModern(unit.sense.modern) + '」？',
      options: opts,
      trace: '「' + truth.word.char + '」→ ' + truth.sense.gloss + '（' + (truth.example.source || '未标注出处') + '）'
    };
  }

  if (chosen.key === 'ancient') {
    const all = ancientPool();
    const truth = all.find(function (a) { return a.wordId === unit.wordId; });
    if (!truth) return null;
    const wrong = pickDistractors(all, truth.wordId, 2, function (a) { return a.wordId; });
    if (wrong.length < 2) return null;
    const fmt = function (a) { return a.ancient + ' → ' + a.modern; };
    const opts = shuffleArray([{ label: fmt(truth), ok: true }]
      .concat(wrong.map(function (a) { return { label: fmt(a), ok: false }; })));
    return {
      kind: chosen.key, label: chosen.label,
      prompt: '「' + unit.word.char + '」的哪一组古今义译对应正确？',
      options: opts,
      trace: truth.text + '（' + (truth.source || '未标注出处') + '）'
    };
  }

  if (chosen.key === 'flex') {
    const item = unit.word.flexUsage.items[0];
    if (!item || !item.type) return null;
    const wrong = pickDistractors(flexTypePool(), item.type, 2, function (t) { return t; });
    if (wrong.length < 2) return null;
    const opts = shuffleArray([{ label: item.type, ok: true }]
      .concat(wrong.map(function (t) { return { label: t, ok: false }; })));
    return {
      kind: chosen.key, label: chosen.label,
      prompt: '「' + unit.word.char + '」在「' + item.text + '」中属于哪类词类活用？',
      options: opts,
      trace: item.explanation || ('出处：' + (item.source || '未标注出处'))
    };
  }

  if (chosen.key === 'tongjia') {
    const all = tongjiaPool();
    const truth = all.find(function (t) { return t.word === unit.word.char; });
    if (!truth) return null;
    const wrong = pickDistractors(all, truth.word, 2, function (x) { return x.word; });
    if (wrong.length < 2) return null;
    const opts = shuffleArray([{ label: '通「' + truth.target + '」', ok: true }]
      .concat(wrong.map(function (x) { return { label: '通「' + x.target + '」', ok: false }; })));
    return {
      kind: chosen.key, label: chosen.label,
      prompt: '「' + truth.word + '」在「' + (truth.text || unit.example.text) + '」中通哪个字？',
      options: opts,
      trace: truth.gloss + (truth.source ? '（' + truth.source + '）' : '')
    };
  }

  if (chosen.key === 'pattern') {
    const all = syntaxPatterns || [];
    const truth = all.find(function (p) { return unit.word.relatedPatterns.indexOf(p.id) >= 0; });
    if (!truth) return null;
    const wrong = pickDistractors(all, truth.id, 2, function (p) { return p.id; });
    if (wrong.length < 2) return null;
    const opts = shuffleArray([{ label: truth.name, ok: true }]
      .concat(wrong.map(function (p) { return { label: p.name, ok: false }; })));
    return {
      kind: chosen.key, label: chosen.label,
      prompt: '「' + unit.word.char + '」常关联下列哪一类特殊句式？',
      options: opts,
      trace: '关联句式：' + truth.name + '（词库 relatedPatterns 标注）'
    };
  }
  return null;
}
