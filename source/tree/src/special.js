/**
 * 专项训练组卷（纯逻辑，无 UI / 无存储依赖）。
 *
 * 背景：此前按知识类型（通假字 / 古今异义 / 词类活用 / 多音字 / 句式考点）
 * 只能在词库里逐词筛选、逐词「温习这个词」，缺少高考专项突破的成套练习入口。
 * 这里把「一类考点 → 命中的例句单元队列」抽成纯函数，供背诵页专项训练
 * 一键组卷后走 app.startReview(units) 的独立温习流程（与错词本专项温习同路）。
 *
 * 约定：
 * - 一律按词条（word）判定资格，该词的全部例句单元入队，保证同一词的多个
 *   义项 / 例句成套出现，而不是只考恰好带标注的那一条；
 * - unitId 去重（真题例句与课内例句可能撞同一 (word,sense) 组合不会撞 unitId，
 *   这里仍兜底去重防重复出题）；
 * - 顺序按词条在库中的原始顺序稳定输出，便于「开始新一轮」轮转翻页。
 */

/** 专项类型定义：value / label / 说明（用于入口文案与 aria-label）。 */
export const SPECIAL_TYPES = [
  { value: 'tongjia', label: '通假字', desc: '按通假标注成套练习' },
  { value: 'gujin', label: '古今异义', desc: '古今异义字专项' },
  { value: 'huoyong', label: '词类活用', desc: '词类活用专项' },
  { value: 'duoyin', label: '多音字', desc: '高考多音字（一音一义）专项' },
  { value: 'jushi', label: '句式考点', desc: '关联特殊句式与固定结构的词条' }
];

/** 义项释义里「通「X」」的写法即视为通假标注（全库通假义项均用此格式）。 */
export function hasTongjiaMark(word, sense) {
  if (word && Array.isArray(word.tongjia) && word.tongjia.length) return true;
  return /通「[^」]+」/.test(String((sense && sense.gloss) || ''));
}

/** 单条例句单元是否符合专项类型。 */
export function unitMatchesSpecial(type, unit, polyphoneOf) {
  const w = unit && unit.word;
  const s = unit && unit.sense;
  if (!w) return false;
  switch (type) {
    case 'tongjia':
      return hasTongjiaMark(w, s);
    case 'gujin':
      return !!(w.ancientModern && w.ancientModern.has);
    case 'huoyong':
      return !!(w.flexUsage && w.flexUsage.has);
    case 'duoyin':
      return typeof polyphoneOf === 'function' && !!polyphoneOf(w.char);
    case 'jushi':
      return Array.isArray(w.relatedPatterns) && w.relatedPatterns.length > 0;
    default:
      return false;
  }
}

/**
 * 组一份专项队列：按 wordId 去重后的词条集合 → 其全部例句单元（unitId 兜底去重）。
 * 返回 { value, label, desc, words, units }；没有命中时 units 为空数组。
 */
export function buildSpecialPack(type, index, polyphoneOf, meta) {
  const allUnits = (index && index.allUnits) || [];
  const info = SPECIAL_TYPES.filter(function (t) { return t.value === type; })[0] || {};
  const seenWord = new Set();
  const seenUnit = new Set();
  const units = [];
  let words = 0;
  allUnits.forEach(function (u) {
    if (!unitMatchesSpecial(type, u, polyphoneOf)) return;
    if (!seenWord.has(u.wordId)) { seenWord.add(u.wordId); words += 1; }
    if (seenUnit.has(u.unitId)) return;
    seenUnit.add(u.unitId);
    units.push(u);
  });
  return {
    value: type,
    label: info.label || type,
    desc: (meta && meta.desc) || info.desc || '',
    words: words,
    units: units
  };
}

/** 全部专项的命中统计（入口 chips 用），一次性算好避免渲染中重复扫描。 */
export function buildSpecialStats(index, polyphoneOf) {
  return SPECIAL_TYPES.map(function (t) {
    return buildSpecialPack(t.value, index, polyphoneOf);
  });
}
