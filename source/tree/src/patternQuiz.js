/**
 * 句式自测组题（纯逻辑，无 UI / 无存储依赖）。
 *
 * 背景：句式页此前只能浏览（定义 / 标志词 / 规则 / 例句）。高考文言翻译的
 * 第一步是「辨句式」，因此提供「看例句选句式」的四选一练习：
 * 例句 + 翻译打头，答后展示句式分析，错题附判别规则提示。
 *
 * 设计约束：
 * - rng 注入（默认 Math.random），保证可测试、可复现；
 * - 干扰项取其它句式的名称，且不与正确项重名；句式不足 4 类时按可用数出题；
 * - 每题的例句在本轮内不重复；例句池不足时按池大小出题。
 */

/** 每轮自测题数。 */
export const PATTERN_QUIZ_SIZE = 8;
/** 选项数（正确项 + 干扰项）。 */
export const PATTERN_QUIZ_OPTIONS = 4;

/** 例句池：把各类句式的例句摊平，附上所属句式信息。 */
export function buildPatternQuizPool(patterns) {
  const pool = [];
  (Array.isArray(patterns) ? patterns : []).forEach(function (p) {
    (p && Array.isArray(p.examples) ? p.examples : []).forEach(function (ex, i) {
      if (!ex || !String(ex.text || '').trim()) return;
      pool.push({
        key: p.id + '#' + i,
        text: String(ex.text).trim(),
        source: ex.source || '',
        translation: ex.translation || '',
        analysis: ex.analysis || '',
        patternId: p.id,
        patternName: p.name,
        category: p.category,
        markers: p.markers || [],
        rules: p.rules || []
      });
    });
  });
  return pool;
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/**
 * 从例句池出一轮题。
 * @param {Array} pool   buildPatternQuizPool 的输出
 * @param {Array} patterns 全部句式（提供干扰项名称）
 * @param {number} size  本轮题数
 * @param {Function} rng () => [0,1)
 * @returns {Array} 题：{ key, text, source, translation, analysis, patternId, patternName, markers, rules, options, answer }
 */
export function pickPatternQuestions(pool, patterns, size, rng) {
  const random = typeof rng === 'function' ? rng : Math.random;
  // size 必须先判「非数字」再判「0」：Number(0) 是假值，不能直接 || 默认值，
  // 否则 size=0 会错误回退成默认题数（自测抓到的边界 bug）。
  const req = typeof size === 'number' && isFinite(size) ? Math.floor(size) : PATTERN_QUIZ_SIZE;
  const n = Math.max(0, Math.min(req, Array.isArray(pool) ? pool.length : 0));
  if (!n) return [];
  const names = (Array.isArray(patterns) ? patterns : [])
    .map(function (p) { return p && p.name; })
    .filter(function (x, i, arr) { return !!x && arr.indexOf(x) === i; });
  const picked = shuffle(pool, random).slice(0, n);
  return picked.map(function (ex) {
    // 干扰项：排除正确句式名，随机取 3 个；名称不足时允许凑不满 4 个选项。
    const distract = shuffle(names.filter(function (nm) { return nm !== ex.patternName; }), random)
      .slice(0, PATTERN_QUIZ_OPTIONS - 1);
    const options = shuffle([ex.patternName].concat(distract), random);
    return {
      key: ex.key,
      text: ex.text,
      source: ex.source,
      translation: ex.translation,
      analysis: ex.analysis,
      patternId: ex.patternId,
      patternName: ex.patternName,
      markers: ex.markers,
      rules: ex.rules,
      options: options,
      answer: ex.patternName
    };
  });
}

/** 判分：所选选项是否为正确句式名。 */
export function gradePatternAnswer(question, picked) {
  return !!question && picked === question.answer;
}
