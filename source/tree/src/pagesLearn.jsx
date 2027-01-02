/**
 * 背诵页 —— 两条背词路径，共用同一份「词库 / 词性 / 例句范围」筛选。
 *
 * 路径一 语境判义项（题库）：
 *   S0 取题 (wordId, senseId, exampleId) -> S1 真实例句（目标字高亮、释义隐藏）
 *   -> S2 Q1 先判「在句中充当什么成分」-> S3 Q2 再定「现代义译」
 *   -> S4 判定（两问各 1 分）-> S5 AnswerBox 解析区顶替选项位置
 *   -> S6 收录错词本 / 更新进度 / 温习档 -> S8 下一题 -> S9 本轮小结
 *
 * 路径二 闪卡背词：一个字一张卡，展开即见全部义项、词性、成分与例句（见 pagesFlash.jsx）。
 *
 * 答案唯一绑定「例句 + 义项」，不是绑定「词」：同一字换一句，成分与义译都可能变。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTO_NEXT_GAPS, KEYS, ROUND_SIZE, appTip, buildQuestion, buildRoundUnits,
  categoryCount, computeStreak, dailyTasks, dateKey, dueCountOf, filterByScope,
  fuzzyModernEquivalent, glossesTooClose,   masteryStats, nextDue, nextReviewLabel, polyphoneOf,
  posGroups, saveJSON, senseMastery, senseUnitsOf, shortModern, shuffleArray,
  srsUpdate, unitsForFilter, useApp, wordsForFilter
} from './core.js';
import {
  AnswerBox, ChipRow, EmptyState, ExampleCard, Icon, PageTip, Segmented, WheelPicker
} from './ui.jsx';
import { SOUND_PACKS, getSoundPack, playAnswerSound, playPreview, soundPackLabel } from './sound.js';
import { buildMicroQuiz, microQuizKinds } from './microQuiz.js';
import { SPECIAL_TYPES, buildSpecialStats } from './special.js';
import { FlashPanel } from './pagesFlash.jsx';
import { WordFullBrief } from './wordFull.jsx';

const EMPTY_STATS = { total: 0, full: 0, wrongAdded: 0, bySense: {} };
/** 断点续学：记住本轮队列 / 游标 / 阶段，刷新或退出软件再进来接着答。 */
const LEARN_STATE_KEY = 'byy_learn_state';

/** 专项训练入口：按知识类型一键成套组卷（该词全部例句入队），走独立温习流程。 */
function SpecialTrainingRow(props) {
  const app = props.app;
  const stats = useMemo(function () {
    return buildSpecialStats(app.index, polyphoneOf);
  }, [app.index]);
  const total = stats.reduce(function (n, s) { return n + s.units.length; }, 0);
  if (!total) return null;
  return (
    <div className="specialRow" aria-label="专项训练入口">
      <span className="specialLabel">专项训练</span>
      <div className="specialChips">
        {stats.map(function (s) {
          const go = function () {
            if (!s.units.length) {
              appTip('「' + s.label + '」暂无收录词条，先去背几题吧', '专项训练', 1800);
              return;
            }
            app.startReview(s.units);
          };
          return (
            <button
              key={s.value}
              className={'specialChip' + (s.units.length ? '' : ' empty')}
              onClick={go}
              title={s.desc}
              aria-label={s.label + '专项 · ' + s.words + ' 个词 ' + s.units.length + ' 题'}
            >
              {s.label} <b>{s.units.length}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}


/** 判定后微练习：同类句 / 古今异义 / 词类活用 / 通假识别 / 特殊句式，全部源自本库真实数据。 */
function MicroQuiz(props) {
  const [pick, setPick] = useState(-1);
  const [kind, setKind] = useState('');
  const unit = props.unit;
  const index = props.index;
  const kinds = microQuizKinds(unit, index);
  const activeKind = kinds.some(function (k) { return k.key === kind; })
    ? kind : (kinds[0] ? kinds[0].key : '');
  const quiz = buildMicroQuiz(unit, index, activeKind);

  useEffect(function () { setPick(-1); }, [unit && unit.unitId, activeKind]);

  if (!quiz) return null;
  return (
    <div className="microQuizBox">
      <div className="microQuizHead">
        <h4>{quiz.label} · 微练习</h4>
        {kinds.length > 1 ? (
          <div className="microQuizTabs">
            {kinds.map(function (k) {
              return (
                <button key={k.key}
                  className={'microQuizTab byy-tap' + (k.key === activeKind ? ' on' : '')}
                  onClick={function () { setKind(k.key); }}>{k.label}</button>
              );
            })}
          </div>
        ) : null}
      </div>
      <p>{quiz.prompt}</p>
      <div className="microQuizOpts">
        {quiz.options.map(function (opt, i) {
          const cls = pick < 0 ? '' : (opt.ok ? 'right' : (pick === i ? 'wrong' : ''));
          return (
            <button key={i} className={'microQuizOpt byy-tap ' + cls} onClick={function () { setPick(i); }}>
              <b>{String.fromCharCode(65 + i)}</b> {opt.label}
            </button>
          );
        })}
      </div>
      {pick >= 0 ? (
        <p className="microQuizResult" role="status" aria-live="polite">
          {quiz.options[pick].ok ? '✓ 判断正确' : '✕ 再看出处与义译'} · {quiz.trace}
        </p>
      ) : null}
    </div>
  );
}

export function LearnPage(props) {
  const app = useApp();
  // 常驻挂载：切到别的 Tab 时 active=false，暂停自动下一题计时，但保留本轮队列。
  const active = !props || props.active !== false;
  // 独立温习界面：由 main.jsx 在 nav.reviewOpen 时以全屏形态渲染。
  // 复用全部答题逻辑，但换独立外壳（顶栏 / 进度 / 退出），隐藏背诵页专属控件。
  const standalone = !!(props && props.standalone);

  const [wordCategory, setWordCategory] = useState(['虚词', '错词'].indexOf(app.settings.wordCategory) >= 0 ? app.settings.wordCategory : '实词');
  const wrongTotal = Array.isArray(app.wrongItems) ? app.wrongItems.length : 0;
  const [wordPos, setWordPos] = useState(app.settings.wordPos || 'all');
  const [difficulty, setDifficulty] = useState(app.settings.difficulty || 'easy');
  const [learnMode, setLearnMode] = useState(app.settings.learnMode || 'quiz');
  // 温习固定用「语境判义项」答题，不闪卡（闪卡的题来自词表、与 reviewUnits 无关）。
  // 注意：必须放在 learnMode 声明之后，否则 TDZ 报「Cannot access before initialization」。
  const isFlash = !standalone && learnMode === 'flash';
  const totalReview = app.nav.reviewUnits ? app.nav.reviewUnits.length : 0;
  const [queueOrder, setQueueOrder] = useState(app.settings.queueOrder || 'word');
  const [multiExample, setMultiExample] = useState(!!app.settings.sameSenseMultiExample);
  const [exampleScope, setExampleScope] = useState(app.settings.exampleScope || 'in');
  const [scopeFallback, setScopeFallback] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  const [queue, setQueue] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [phase, setPhase] = useState('Q1'); // Q1 | Q2 | DONE | SUMMARY
  const [q1Pick, setQ1Pick] = useState(-1);
  const [q2Pick, setQ2Pick] = useState(-1);
  const [fillText, setFillText] = useState('');
  const [result, setResult] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [roundWrong, setRoundWrong] = useState([]);
  const [fuzzyHint, setFuzzyHint] = useState('');
  const [rejudged, setRejudged] = useState(false);
  const [todayStarted, setTodayStarted] = useState(false);

  const todayTask = useMemo(function () {
    return dailyTasks(app.studyLog, app.srs, app.index, Date.now(), !!app.settings.srsOn);
  }, [app.studyLog, app.srs, app.index, app.settings.srsOn]);

  const queueRef = useRef([]);
  const poolEmptyRef = useRef(false);
  const cursorRef = useRef(0);
  const goNextRef = useRef(null);
  const snapshotRef = useRef(null);
  const restoredRef = useRef(false);
  const longPressRef = useRef(null);

  useEffect(function () { queueRef.current = queue; }, [queue]);
  useEffect(function () { cursorRef.current = cursor; }, [cursor]);

  // 软键盘高度变化时（visualViewport.resize）再把当前填空输入滚到可视区中央，
  // 兼容不同安卓 WebView 输入键盘弹起时机；不支持 visualViewport 时已有 onFocus 兜底。
  useEffect(function () {
    const vv = window.visualViewport;
    if (!vv || !vv.addEventListener || phase !== 'Q2' || app.settings.q2Mode !== 'fill') return undefined;
    function onViewportResize() {
      const el = document.activeElement;
      if (el && el.classList && el.classList.contains('fillInput')) {
        try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { /* 忽略 */ }
      }
    }
    vv.addEventListener('resize', onViewportResize);
    return function () { vv.removeEventListener('resize', onViewportResize); };
  }, [phase, app.settings.q2Mode]);

  /** 当前「词库 + 词性」筛选下的原始练习池。
   *  实词 / 虚词走词库索引；「错词」把错词本里的错题直接汇编成练习池，
   *  与实词 / 虚词并列可选（同一句 + 同一义项去重）。 */
  function rawPool() {
    if (wordCategory === '错词') {
      const items = Array.isArray(app.wrongItems) ? app.wrongItems : [];
      const seen = new Set();
      const arr = [];
      items.forEach(function (it) {
        const u = app.index.exampleById[it.exampleId];
        if (!u || seen.has(u.unitId)) return;
        seen.add(u.unitId);
        arr.push(u);
      });
      if (wordPos !== 'all') {
        return arr.filter(function (u) {
          const main = String(u.word.pos || '其他').split('/')[0].trim() || '其他';
          return main === wordPos;
        });
      }
      return arr;
    }
    return unitsForFilter(wordCategory, wordPos, app.index);
  }

  /** S0 取题：先按「词库 + 词性 + 例句范围」筛池，再按「逐词连考 / 随机抽考」组一轮。 */
  function buildRound() {
    const idx = app.index;

    // 温习 / 错词本专项温习：直接用传入的单元出题，不再另组池。
    // 题目超过一轮时按 roundKey 轮转，让「开始新一轮」继续后面的题，
    // 而不是永远重刷最前面的 10 题（温习要能覆盖更多回答过的题目）。
    if (app.nav.reviewUnits && app.nav.reviewUnits.length) {
      const review = app.nav.reviewUnits.filter(Boolean);
      const pages = Math.max(1, Math.ceil(review.length / ROUND_SIZE));
      const start = (roundKey % pages) * ROUND_SIZE;
      return review.slice(start, start + ROUND_SIZE).map(function (u) {
        return { unit: u, question: buildQuestion(u, idx, difficulty) };
      });
    }

    const base = rawPool();
    poolEmptyRef.current = !base.length;
    // 错词本本身就是一个独立集合（按「例句 + 义项」收录），不再被课内 / 课外 / 真题切分，
    // 选中即完整温习全部错题，例句范围筛选只对实词 / 虚词库生效。
    const isWrongLib = wordCategory === '错词';
    let pool = isWrongLib ? base.slice() : filterByScope(base, exampleScope);
    let fellBack = false;
    if (!pool.length && base.length) { pool = base; fellBack = true; }
    setScopeFallback(isWrongLib ? false : fellBack);

    const candidates = app.settings.hideMasteredInQueue
      ? pool.filter(function (u) { return !app.mastered[u.senseId]; })
      : pool;
    // 筛选为空就保持空队列，由 LearnPage 展示明确空态与「重置筛选」，
    // 不再静默回退整库导致「选了不存在的词性却出全库题」。
    const source = candidates.length ? candidates : pool;

    // 错词本里已到期的词先出场：逐词模式让整词先来，随机模式让这几题先来
    const now = Date.now();
    const dueWordIds = new Set(
      (Array.isArray(app.wrongItems) ? app.wrongItems : [])
        .filter(function (it) { return Number(it.due || 0) <= now; })
        .map(function (it) { return it.wordId; })
    );

    return buildRoundUnits(source, queueOrder, dueWordIds, {
      multiExample: multiExample,
      srs: app.srs,
      srsOn: !!app.settings.srsOn,
      progress: app.progress
    }).map(function (u) {
      return { unit: u, question: buildQuestion(u, idx, difficulty) };
    });
  }

  // 队列只在「词库 / 词性 / 难度 / 例句范围 / 出题顺序 / 同义多句 / 重新开轮 / 专项温习队列」变化时重建。
  useEffect(function () {
    const next = buildRound();
    setQueue(next);
    setCursor(0);
    cursorRef.current = 0;
    setPhase(next.length ? (app.settings.askComp !== false ? 'Q1' : 'Q2')
      : (poolEmptyRef.current && !app.nav.reviewUnits ? 'EMPTY' : 'SUMMARY'));
    setQ1Pick(-1);
    setQ2Pick(-1);
    setFillText('');
    setResult(null);
    setStats(EMPTY_STATS);
    setRoundWrong([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  // 注意：不要把 app.wrongItems 放进依赖——commit() 每次答题都会 setWrongItems 返回新数组引用，
  // 会触发本 effect 重建队列并把 DONE 解析状态冲回 Q1。错词本的内容刷新由切库 / 换词性 /
  // 「开始新一轮」(roundKey) 重建时通过 rawPool() 读取当前错题即可，无需跟每次答题联动。
  }, [wordCategory, wordPos, difficulty, exampleScope, queueOrder, multiExample, roundKey, app.nav.reviewUnits, app.index, app.settings.srsOn]);

  // 断点续学：仅在首次挂载且筛选条件一致、队列可完整还原时恢复；温习独立界面不参与。
  const filterSig = [wordCategory, wordPos, exampleScope, difficulty, queueOrder, multiExample].join('|');
  useEffect(function () {
    if (restoredRef.current || standalone || app.nav.reviewUnits) return;
    restoredRef.current = true;
    try {
      const saved = JSON.parse(window.localStorage.getItem(LEARN_STATE_KEY) || 'null');
      if (!saved || saved.sig !== filterSig || !Array.isArray(saved.ids) || !saved.ids.length) return;
      const cur = Number(saved.cursor || 0);
      if (!(cur >= 0 && cur < saved.ids.length)) return;
      const restored = saved.ids.map(function (id) {
        const u = app.index.unitById[id];
        return u ? { unit: u, question: buildQuestion(u, app.index, difficulty) } : null;
      });
      if (restored.some(function (x) { return !x; })) return;
      const savedPhase = ['Q1', 'Q2', 'DONE'].indexOf(saved.phase) >= 0 ? saved.phase : 'Q1';
      const askCompOn = app.settings.askComp !== false;
      // 已答完（DONE）时强退重开：不把用户停回刚答那句的解析页，
      // 而是续到下一题；队尾则进入小结。这样「答过短时间内不重复」跨退出也成立。
      let nextCursor = cur;
      let nextPhase = savedPhase;
      if (savedPhase === 'DONE') {
        if (cur + 1 < restored.length) {
          nextCursor = cur + 1;
          nextPhase = askCompOn ? 'Q1' : 'Q2';
        } else {
          nextPhase = 'SUMMARY';
        }
      } else {
        // 断点续学必须与当前「考句中成分」开关一致：关时不得停在已隐藏的 Q1（否则空白无题），
        // 开时若尚未作答 Q1 则应回到 Q1，避免跳过成分判定。
        nextPhase = savedPhase === 'Q1' && !askCompOn ? 'Q2'
          : (savedPhase === 'Q2' && askCompOn && !result ? 'Q1' : savedPhase);
      }
      setQueue(restored);
      queueRef.current = restored;
      setCursor(nextCursor);
      cursorRef.current = nextCursor;
      setPhase(nextPhase);
    } catch (e) { /* 快照损坏则走正常组题，不阻塞学习 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 一致性兜底：关闭「考句中成分」时绝不允许停留在已隐藏的 Q1，避免任何路径出现空白题面。
  useEffect(function () {
    if (!standalone && !app.nav.reviewUnits && phase === 'Q1' && app.settings.askComp === false) {
      setPhase('Q2');
    }
  }, [phase, app.settings.askComp, standalone, app.nav.reviewUnits]);

  useEffect(function () {
    if (!restoredRef.current || standalone || app.nav.reviewUnits) return;
    try {
      // 首帧尚未组题 / 恢复时队列为空，不得删除已保存的断点；仅在明确进入空态或小结时清理。
      if (phase === 'EMPTY' || phase === 'SUMMARY') {
        window.localStorage.removeItem(LEARN_STATE_KEY);
        return;
      }
      if (!queue.length) return;
      window.localStorage.setItem(LEARN_STATE_KEY, JSON.stringify({
        sig: filterSig,
        ids: queue.map(function (r) { return r.unit.unitId; }),
        cursor: cursor,
        phase: phase
      }));
    } catch (e) { /* 存储不可用则退化为仅内存续学 */ }
  }, [queue, cursor, phase, filterSig, standalone, app.nav.reviewUnits]);

  const current = queue[cursor] || null;
  const unit = current ? current.unit : null;
  const question = current ? current.question : null;
  // 当前筛选下的词表：词库掌握进度、「闪卡」词表、「今日到期」都用它
  const wordList = useMemo(function () {
    if (wordCategory === '错词') {
      const seen = new Set();
      const list = [];
      (Array.isArray(app.wrongItems) ? app.wrongItems : []).forEach(function (it) {
        const u = app.index.exampleById[it.exampleId];
        if (!u || seen.has(u.wordId)) return;
        seen.add(u.wordId);
        list.push(u.word);
      });
      return wordPos === 'all' ? list : list.filter(function (w) {
        const main = String(w.pos || '其他').split('/')[0].trim() || '其他';
        return main === wordPos;
      });
    }
    return wordsForFilter(wordCategory, wordPos, app.words);
  }, [wordCategory, wordPos, app.words, app.wrongItems, app.index]);
  const baseUnits = rawPool();
  const inCount = filterByScope(baseUnits, 'in').length;
  const examCount = filterByScope(baseUnits, 'exam').length;
  const outCount = filterByScope(baseUnits, 'out').length;
  const allCount = baseUnits.length;

  /** 所选词库（含词性筛选）的掌握进度：与「我的」同一口径，词内全部义译掌握才记 1 词。 */
  const libStats = useMemo(function () {
    return masteryStats(wordList, app.progress, app.mastered, app.index);
  }, [wordList, app.progress, app.mastered, app.index]);

  const srsOn = !!app.settings.srsOn;
  const hasSrs = Object.keys(app.srs || {}).length > 0;
  const dueCount = useMemo(function () {
    return dueCountOf(filterByScope(rawPool(), exampleScope), app.srs, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordCategory, wordPos, exampleScope, app.srs, app.index, libStats, app.wrongItems]);

  /** S8 下一题：重置两问状态，走到队尾进入 S9 小结。
   *  注意：依赖里必须含 askComp——否则 useCallback 空依赖会捕获初次渲染的 settings，
   *  关掉「考句中成分」后新题仍被旧值设成 Q1（又被隐藏）导致空白无题。 */
  const goNext = useCallback(function () {
    const next = cursorRef.current + 1;
    if (next >= queueRef.current.length) {
      setPhase('SUMMARY');
      setCountdown(0);
      return;
    }
    cursorRef.current = next;
    setCursor(next);
    setPhase(app.settings.askComp !== false ? 'Q1' : 'Q2');
    setQ1Pick(-1);
    setQ2Pick(-1);
    setFillText('');
    setResult(null);
    setCountdown(0);
  }, [app.settings.askComp]);
  goNextRef.current = goNext;

  /**
   * 音量键翻到下一题（背群英同款，软件版专属）。
   * - 软件版：MainActivity 拦截音量上/下键后调用 window.__wenyanVolumeKey；
   * - 网页版 / 单文件版：无物理音量键，用 PageDown / → / 空格 等价触发，方便同样可用与验证；
   * - 只在「答题完成（DONE）」后翻题，Q1/Q2 未答完时给轻提示，避免跳过作答、破坏掌握统计；
   * - 开关状态通过 WenyanVolume.setEnabled 同步给安卓层：关闭或离开背诵页时音量键恢复系统调音量。
   */
  const volumeRef = useRef(null);
  const lastVolumeAtRef = useRef(0);
  volumeRef.current = {
    on: !!app.settings.volumeKeyControl,
    active: active,
    isFlash: learnMode === 'flash',
    phase: phase,
    goNext: goNext
  };

  useEffect(function () {
    function advance() {
      const s = volumeRef.current;
      if (!s || !s.on || !s.active || s.isFlash) return false;
      // 短节流：自动下一题与连按不重复跳题。
      const now = Date.now();
      if (now - lastVolumeAtRef.current < 280) return true;
      lastVolumeAtRef.current = now;
      if (s.phase !== 'DONE') {
        appTip('答完这一题后，再按音量键翻到下一题', '音量键', 1300);
        return false;
      }
      if (s.goNext) s.goNext();
      return true;
    }
    window.__wenyanVolumeKey = advance;
    function onKey(e) {
      const s = volumeRef.current;
      if (!s || !s.on || !s.active || s.isFlash || s.phase !== 'DONE') return;
      const t = e.target;
      const tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (t && t.closest && t.closest('.wheelPicker')) return;
      if (e.key === 'PageDown' || e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        advance();
      }
    }
    document.addEventListener('keydown', onKey);
    return function () {
      document.removeEventListener('keydown', onKey);
      try { delete window.__wenyanVolumeKey; } catch (err) { window.__wenyanVolumeKey = null; }
    };
  }, []);

  // 把「是否接管音量键」同步给软件版：仅开开关且停在背诵页、非闪卡时为 true。
  useEffect(function () {
    const enabled = !!app.settings.volumeKeyControl && active && learnMode !== 'flash';
    try {
      if (window.WenyanVolume && typeof window.WenyanVolume.setEnabled === 'function') {
        window.WenyanVolume.setEnabled(enabled);
      }
    } catch (err) { /* 网页版无此桥接，忽略 */ }
  }, [app.settings.volumeKeyControl, active, learnMode]);

  /** S6：收录错词本 / 更新进度 / 升档降档 / 写学习日志（全部按义项维度）。
   *  amend=true 用于「手滑改判」：以首次作答前的快照重算，替换学习日志中的同一条，
   *  不新增当日题量，也不重复计入错词与掌握统计。 */
  function commit(r, u, amend) {
    const now = Date.now();
    const senseId = u.senseId;
    const prior = amend ? snapshotRef.current : null;
    const prev = (prior && prior.progress) || app.progress[senseId] || { streak: 0, correct: 0, wrong: 0, box: 1, due: now };
    const next = Object.assign({}, prev);
    if (r.allOk) {
      next.correct = Number(prev.correct || 0) + 1;
      next.streak = Number(prev.streak || 0) + 1;
      next.box = Math.min(3, Number(prev.box || 1) + 1);
    } else {
      next.wrong = Number(prev.wrong || 0) + 1;
      next.streak = 0;
      next.box = 1;
    }
    next.due = nextDue(next.box, now);
    next.lastTs = now;
    // 记录「这个义项下哪些例句已经答对过」：自动掌握要按例句覆盖判定，
    // 答错某一句会把该句的标记撤掉，避免「答对一次就算掌握」。
    const okExamples = Object.assign({}, prev.okExamples || {});
    if (r.allOk) okExamples[u.exampleId] = true;
    else delete okExamples[u.exampleId];
    next.okExamples = okExamples;
    app.setProgress(function (p) { return Object.assign({}, p, { [senseId]: next }); });

    // 记忆曲线按「这一句」记：艾宾浩斯排期、以及「刚答过别马上重复」的冷却都读它。
    // 答题当刻同步落盘一次：React 的 useEffect 持久化是异步的，若用户答完立刻被系统
    // 杀掉进程（Android WebView 强退 / 直接关网页），异步写入可能还没执行，重开软件后
    // srs.last/due 丢失，冷却时间戳随之清空——这里先同步写主 key + 影子备份，
    // 保证「退出软件再进来」仍能按剩余冷却时间继续避免重复出题。
    app.setSrs(function (m) {
      const base = prior ? (prior.srs ? Object.assign({}, m, { [u.unitId]: prior.srs }) : (function () {
        const copy = Object.assign({}, m); delete copy[u.unitId]; return copy;
      })()) : m;
      const nextMap = Object.assign({}, base, { [u.unitId]: srsUpdate(base[u.unitId], r.allOk, now) });
      saveJSON(KEYS.srs, nextMap);
      return nextMap;
    });

    const senseAll = senseUnitsOf(senseId, app.index);
    const doneEx = senseAll.filter(function (x) { return !!okExamples[x.exampleId]; }).length;
    if (app.settings.autoMaster && senseAll.length > 0 && doneEx >= senseAll.length
      && !(prior ? prior.mastered : app.mastered[senseId])) {
      app.setMastered(function (m) { return Object.assign({}, m, { [senseId]: true }); });
      if (!amend) appTip('这个义项的 ' + senseAll.length + ' 条例句已全部答对，自动标记已掌握', '掌握提示', 2000);
    } else if (prior && !prior.mastered && app.mastered[senseId]) {
      // 改判为错时撤销此前自动掌握的标记（手动标记的保留）
      app.setMastered(function (m) {
        const copy = Object.assign({}, m); delete copy[senseId]; return copy;
      });
    }

    app.setWrongItems(function (list) {
      const base = prior && Array.isArray(prior.wrongItems) ? prior.wrongItems : (Array.isArray(list) ? list : []);
      if (!r.allOk) {
        const wrongStep = !r.q1Ok ? 'Q1' : 'Q2';
        const old = base.find(function (it) { return it.key === u.unitId; });
        const item = {
          key: u.unitId,
          wordId: u.wordId,
          senseId: senseId,
          exampleId: u.exampleId,
          wordChar: u.word.char,
          exampleText: u.example.text,
          wrongStep: wrongStep,
          ts: now,
          box: 1,
          due: now,
          wrongCount: Number(old && old.wrongCount ? old.wrongCount : 0) + 1
        };
        return [item].concat(base.filter(function (it) { return it.key !== u.unitId; })).slice(0, 500);
      }
      // 全对：若该例句曾在错词本里，升一档（Leitner 1/2/5 天）
      return base.map(function (it) {
        if (it.key !== u.unitId) return it;
        const box = Math.min(3, Number(it.box || 1) + 1);
        return Object.assign({}, it, { box: box, due: nextDue(box, now) });
      });
    });

    const entry = {
      ts: now,
      date: dateKey(now),
      unitId: u.unitId,
      senseId: senseId,
      wordChar: u.word.char,
      exampleText: u.example.text,
      comp: u.comp,
      q1Ok: r.q1Ok,
      q2Ok: r.q2Ok,
      score: r.score
    };
    if (amend) {
      app.setStudyLog(function (log) {
        const arr = Array.isArray(log) ? log.slice() : [];
        for (let i = arr.length - 1; i >= 0; i -= 1) {
          if (arr[i] && arr[i].unitId === u.unitId) {
            arr[i] = Object.assign({}, arr[i], { q1Ok: r.q1Ok, q2Ok: r.q2Ok, score: r.score });
            return arr;
          }
        }
        return arr;
      });
      app.setStudyWordsLog(function (log) {
        const arr = Array.isArray(log) ? log.slice() : [];
        for (let i = arr.length - 1; i >= 0; i -= 1) {
          if (arr[i] && arr[i].unitId === u.unitId) {
            arr[i] = Object.assign({}, arr[i], { ok: r.allOk });
            return arr;
          }
        }
        return arr;
      });
      return;
    }
    app.setStudyLog(function (log) { return log.concat(entry).slice(-1000); });
    app.setStudyWordsLog(function (log) {
      return log.concat({ ts: now, unitId: u.unitId, wordId: u.wordId, senseId: senseId, exampleId: u.exampleId, ok: r.allOk }).slice(-1000);
    });
  }

  /** S2：Q1 判定后滑入 Q2（Q1 选项保留正误态并禁用）。 */
  function handleQ1(i) {
    if (phase !== 'Q1' || !question) return;
    // 每次作答即时反馈：答对 / 答错走两条独立音轨，总开关关闭时静音。
    playAnswerSound(i === question.q1.answerIndex, app.settings);
    setQ1Pick(i);
    setPhase('Q2');
  }

  /** S4/S5/S6：Q2 判定 -> 解析区顶替选项位置 -> 收录/进度/日志。 */
  function finish(q2Ok, approximate) {
    if (!current || phase !== 'Q2') return;
    const askCompOn = app.settings.askComp !== false;
    // 「考句中成分」关闭、或虽开启但本题 Q1 确实没作答过（q1Pick<0，例如中途才打开开关）
    // 时，Q1 不参与判分，直接以 Q2 作答结果定对错，避免把未作答误当答错。
    const q1Ok = (askCompOn && q1Pick >= 0) ? (q1Pick === question.q1.answerIndex) : true;
    const r = { q1Ok: q1Ok, q2Ok: !!q2Ok, score: (q1Ok ? 1 : 0) + (q2Ok ? 1 : 0), allOk: q1Ok && !!q2Ok };
    // 保存首次作答前的快照，供「手滑改判」确定性回滚再判（不增加当日题量）。
    snapshotRef.current = {
      progress: app.progress[unit.senseId],
      srs: app.srs[unit.unitId],
      wrongItems: app.wrongItems,
      mastered: app.mastered[unit.senseId]
    };
    setRejudged(false);
    setFuzzyHint(approximate
      ? '已按常见同义表述判对；标准义译为「' + unit.sense.modern + '」'
      : '');
    // Q2 同样即时反馈；掌握判定仍按两问全对（r.allOk）执行，不受音效影响。
    playAnswerSound(!!q2Ok, app.settings);
    setResult(r);
    setPhase('DONE');
    commit(r, unit, false);
    setStats(function (prev) {
      const bySense = Object.assign({}, prev.bySense);
      const s = bySense[unit.senseId] || { total: 0, full: 0 };
      bySense[unit.senseId] = { total: s.total + 1, full: s.full + (r.allOk ? 1 : 0) };
      return {
        total: prev.total + 1,
        full: prev.full + (r.allOk ? 1 : 0),
        wrongAdded: prev.wrongAdded + (r.allOk ? 0 : 1),
        bySense: bySense
      };
    });
    if (!r.allOk) {
      setRoundWrong(function (prev) {
        return prev.some(function (x) { return x.unitId === unit.unitId; }) ? prev : prev.concat([unit]);
      });
    }
  }

  function handleQ2Choice(i) {
    if (phase !== 'Q2' || !question) return;
    setQ2Pick(i);
    finish(i === question.q2.answerIndex);
  }

  function handleFillSubmit() {
    if (phase !== 'Q2' || !unit) return;
    const text = String(fillText || '').trim();
    if (!text) {
      appTip('请先填写这个义项的现代义译', '尚未作答');
      return;
    }
    const match = fuzzyModernEquivalent(text, unit.sense.modern);
    finish(match.ok, match.approximate);
  }

  /** 手滑改判：按首次作答前快照重算进度 / SRS / 错词，并原地修正学习日志，当日题量不变。 */
  function rejudge() {
    if (phase !== 'DONE' || !unit || !result || rejudged || !snapshotRef.current) return;
    const targetOk = !result.allOk;
    const r2 = targetOk
      ? { q1Ok: true, q2Ok: true, score: 2, allOk: true }
      : { q1Ok: false, q2Ok: false, score: 0, allOk: false };
    commit(r2, unit, true);
    setResult(r2);
    setRejudged(true);
    setFuzzyHint('已手滑改判，未新增当日题量');
    const delta = targetOk ? 1 : -1;
    setStats(function (prev) {
      const bySense = Object.assign({}, prev.bySense);
      const s = bySense[unit.senseId] || { total: 0, full: 0 };
      bySense[unit.senseId] = { total: s.total, full: Math.max(0, s.full + delta) };
      return {
        total: prev.total,
        full: Math.max(0, prev.full + delta),
        wrongAdded: Math.max(0, prev.wrongAdded - delta),
        bySense: bySense
      };
    });
    appTip(targetOk ? '已改判为答对，本题不计入新增题量' : '已改判为答错，已收进错词本', '手滑改判', 1800);
    setRoundWrong(function (prev) {
      if (targetOk) return prev.filter(function (x) { return x.unitId !== unit.unitId; });
      return prev.some(function (x) { return x.unitId === unit.unitId; }) ? prev : prev.concat([unit]);
    });
  }

  /** 长按词条 → 标记已掌握并跳过当前循环（触摸与鼠标均支持，桌面另有等价按钮）。 */
  function startLongPress() {
    clearTimeout(longPressRef.current);
    longPressRef.current = setTimeout(function () {
      longPressRef.current = null;
      if (!unit || !active) return;
      app.setMastered(function (m) { return Object.assign({}, m, { [unit.senseId]: true }); });
      appTip('已标记该义项为掌握，并跳过当前循环', '长按标记', 1600);
      goNext();
    }, 650);
  }
  function cancelLongPress() {
    clearTimeout(longPressRef.current);
    longPressRef.current = null;
  }
  useEffect(function () { return cancelLongPress; }, []);

  /**
   * 自动下一题与间隔秒数：滚轮可选「立即 / 0.5s / 1s / … / 10s」。
   * 0 秒 = 答完直接下一题（留 260ms 看清答案）；小数秒用 100ms 计时器，
   * 不再把 0 强制成 1 秒、也不再把 0.5 抹成 1 秒。切到其他 Tab 时暂停，回来继续。
   */
  useEffect(function () {
    if (phase !== 'DONE' || !app.settings.autoNext || !active) return;
    const raw = Number(app.settings.autoNextGap);
    const secs = Number.isFinite(raw) ? Math.max(0, raw) : 2;
    function fmt(ms) { return Number((Math.max(0, ms) / 1000).toFixed(1)); }
    if (secs <= 0) {
      setCountdown(0);
      const jump = setTimeout(function () { if (goNextRef.current) goNextRef.current(); }, 260);
      return function () { clearTimeout(jump); };
    }
    let leftMs = Math.round(secs * 1000);
    setCountdown(fmt(leftMs));
    const timer = setInterval(function () {
      leftMs -= 100;
      setCountdown(fmt(leftMs));
      if (leftMs <= 0) {
        clearInterval(timer);
        if (goNextRef.current) goNextRef.current();
      }
    }, 100);
    return function () { clearInterval(timer); };
  }, [phase, cursor, app.settings.autoNext, app.settings.autoNextGap, active]);

  function changeCategory(v) {
    setWordCategory(v);
    setWordPos('all');                 // 换库时词性回落到「全部」，避免出现空池
    app.setSettings({ wordCategory: v, wordPos: 'all' });
  }

  /** 空队列空态的一键重置：回到默认词库 / 词性 / 例句范围并重开一轮。 */
  function resetFilters() {
    setWordCategory('实词');
    setWordPos('all');
    setExampleScope('all');
    setRoundKey(0);
    app.setSettings({ wordCategory: '实词', wordPos: 'all', exampleScope: 'all' });
  }

  const emptyQueueView = <EmptyState kind="learn" onAction={resetFilters} />;

  // 从错词本 / 词库错词本板块「去背诵页成套温习错题」跳来时，切换本页词库到错词本。
  // LearnPage 常驻挂载（切 Tab 不卸载），本地 wordCategory 不会随 nav 自动更新，故显式同步。
  useEffect(function () {
    const target = app.nav.learnCategory;
    if (!target) return;
    setWordCategory(target);
    setWordPos('all');
    app.setNav({ learnCategory: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.nav.learnCategory]);

  // 每次开始一轮新的专项温习（拿到新的 reviewUnits 数组）时把轮次翻页归零。
  // 否则 roundKey 会沿用上一轮「开始新一轮」的累加值，导致新温习（>10 题）从第 (roundKey%pages)*10 题
  // 开始，甚至新温习只有 1 题时看不到第一题。
  const reviewUnitsRef = useRef(null);
  useEffect(function () {
    const units = app.nav.reviewUnits;
    if (units && units !== reviewUnitsRef.current) {
      reviewUnitsRef.current = units;
      setRoundKey(0);
    }
    if (!units) reviewUnitsRef.current = null;
  }, [app.nav.reviewUnits]);
  function changePos(v) {
    setWordPos(v);
    app.setSettings({ wordPos: v });
  }
  function changeMode(v) {
    setLearnMode(v);
    app.setSettings({ learnMode: v });
  }
  function changeScope(v) {
    setExampleScope(v);
    app.setSettings({ exampleScope: v });
  }
  /** 出题顺序：逐词连考 / 随机抽考。改顺序即重开一轮。 */
  function changeOrder(v) {
    setQueueOrder(v);
    app.setSettings({ queueOrder: v });
  }
  /** 同一个义译是否换例句考：开启后一个义项的多条例句会连着出。 */
  function changeMultiExample(v) {
    setMultiExample(v);
    app.setSettings({ sameSenseMultiExample: v });
  }
  function changeDifficulty(v) {
    setDifficulty(v);
    app.setSettings({ difficulty: v });
  }
  /** 背诵页「考句中成分」开关：关掉后直接考现代义译（Q2），跳过成分判断（Q1）。
   *  若当前正停在 Q1，立即跳到 Q2，避免卡在没人问的题上。 */
  function toggleAskComp() {
    const nextVal = app.settings.askComp === false;
    app.setSettings({ askComp: nextVal });
    // 关：当前停在 Q1 就直接跳到 Q2，避免卡在没人问的题上。
    if (!nextVal && phase === 'Q1') setPhase('Q2');
    // 开：若当前这题停在 Q2、但 Q1 从未作答（之前关着成分跳过了），回到 Q1 让用户真正作答。
    // 否则会显示虚假的「Q1 错误」，且 finish() 会把未作答的 Q1 判错，连累答对的 Q2 一起进错词本。
    if (nextVal && phase === 'Q2' && q1Pick < 0) setPhase('Q1');
  }

  /** 手动标记 / 取消「该义项已掌握」——自动判定之外的人工兜底。 */
  function toggleMastered() {
    if (!unit) return;
    const sid = unit.senseId;
    if (app.mastered[sid]) {
      app.setMastered(function (m) {
        const next = Object.assign({}, m);
        delete next[sid];
        return next;
      });
      appTip('已取消「' + unit.sense.gloss + '」的掌握标记', '掌握');
    } else {
      app.setMastered(function (m) { return Object.assign({}, m, { [sid]: true }); });
      appTip('已手动标记掌握了这个义项', '掌握');
    }
  }

  /** 关联词跳转：按字找词条，未收录则提示。 */
  function openRelated(wordChar) {
    const list = app.index.charToWords[wordChar] || [];
    if (!list.length) {
      appTip('词库里还没有收录「' + wordChar + '」，可先记住这条辨析', '关联词');
      return;
    }
    app.openDetail(list[0].id);
  }

  const isCollected = unit ? app.wrongItems.some(function (it) { return it.key === unit.unitId; }) : false;

  function toggleCollect() {
    if (!unit) return;
    if (isCollected) {
      app.setWrongItems(function (list) { return list.filter(function (it) { return it.key !== unit.unitId; }); });
      appTip('已从错词本移除', '收藏');
    } else {
      const now = Date.now();
      app.setWrongItems(function (list) {
        const item = {
          key: unit.unitId, wordId: unit.wordId, senseId: unit.senseId, exampleId: unit.exampleId,
          wordChar: unit.word.char, exampleText: unit.example.text, wrongStep: 'manual',
          ts: now, box: 1, due: now, wrongCount: 0
        };
        return [item].concat(list.filter(function (it) { return it.key !== unit.unitId; }));
      });
      appTip('已加入错词本（按例句 + 义项收录）', '收藏');
    }
  }

  function renderQ1() {
    const correct = question.q1.comp;
    const pos = question.q1.pos;
    return (
      <div className="questionBlock">
        <h3>第一步 · 此句中「<b className="qChar">{unit.word.char}</b>」充当什么成分？</h3>
        <div className="options compOptions">
          {question.q1.options.map(function (text, i) {
            const isRight = i === question.q1.answerIndex;
            const isPicked = i === q1Pick;
            let cls = '';
            if (phase !== 'Q1') {
              if (isRight) cls = 'right';
              else if (isPicked) cls = 'wrong';
            }
            return (
              <button key={i} className={cls} disabled={phase !== 'Q1'} onClick={function () { handleQ1(i); }}>
                {text}
              </button>
            );
          })}
        </div>
        {phase !== 'Q1' ? (
          <p className={'q1Feedback' + (q1Pick === question.q1.answerIndex ? ' ok' : ' bad')}>
            {q1Pick === question.q1.answerIndex ? 'Q1 正确' : 'Q1 错误'}
            ：本句作「{correct}」· 词性「{pos}」
          </p>
        ) : null}
      </div>
    );
  }

  function renderQ2() {
    return (
      <div className="questionBlock q2Block">
        <h3>第二步 · 此句中「<b className="qChar">{unit.word.char}</b>」对应的现代义译是什么？</h3>
        {app.settings.q2Mode === 'fill' ? (
          <div className="fillRow">
            <input
              className="fillInput"
              value={fillText}
              onChange={function (e) { setFillText(e.target.value); }}
              onKeyDown={function (e) { if (e.key === 'Enter') handleFillSubmit(); }}
              onFocus={function (e) {
                // 手机软键盘弹出时把输入框滚到视口中央，避免被键盘遮挡；尊重减少动效设置
                const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                try { e.target.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } catch (err) { /* 忽略 */ }
              }}
              placeholder="输入该义项的现代义译"
            />
            <button className="primary fillSubmit" onClick={handleFillSubmit}>提交</button>
            <p className="fillRule">
              等价判定规则（无歧义）：去除标点、空白与括号说明后，与参考答案或其「/」分隔的任一等同说法<b>完全一致</b>即判对；不做模糊包含与同义联想。
            </p>
          </div>
        ) : (
          <div className="options grid2">
            {question.q2.options.map(function (text, i) {
              const isRight = i === question.q2.answerIndex;
              const isPicked = i === q2Pick;
              let cls = '';
              if (phase === 'DONE') {
                if (isRight) cls = 'right';
                else if (isPicked) cls = 'wrong';
              }
              return (
                <button key={i} className={cls} disabled={phase !== 'Q2'} onClick={function () { handleQ2Choice(i); }}>
                  <b className="optKey">{String.fromCharCode(65 + i)}</b> {text}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderAnswer() {
    const isMastered = !!app.mastered[unit.senseId];
    const mastery = senseMastery(unit.senseId, app.progress, app.mastered, app.index);
    const fb = rejudged ? 'rejudged' : (fuzzyHint ? 'approx'
      : (result && result.allOk ? 'correct' : 'wrong'));
    const moreExamples = senseUnitsOf(unit.senseId, app.index).filter(function (u) {
      return u.unitId !== unit.unitId && u.example && u.example.text && u.example.text !== unit.example.text;
    }).slice(0, 2);
    return (
      <React.Fragment>
        <AnswerBox
          word={unit.word}
          sense={unit.sense}
          comp={unit.comp}
          pos={unit.sense.pos}
          example={unit}
          moreExamples={moreExamples}
          feedback={fb}
          feedbackText={fb === 'approx' ? fuzzyHint : ''}
          nextReview={nextReviewLabel(app.srs[unit.unitId], Date.now())}
          patternIds={unit.word.relatedPatterns}
          degraded={question.degraded}
          onOpenWord={openRelated}
          onOpenSource={function (title) { app.openSource(title); }}
          onRejudge={rejudge}
          rejudgeLabel={rejudged ? '已改判' : '手滑改判'}
          microQuiz={<MicroQuiz unit={unit} index={app.index} />}
          actions={
            <React.Fragment>
              <button className="primary nextBtn byy-tap" onClick={goNext}>{countdown > 0 ? '下一题（' + countdown + 's）' : '下一题'}</button>
              <button className={'smallBtn byy-tap' + (isMastered ? ' on' : '')} onClick={toggleMastered}>
                <Icon name="check" size={13} /> {isMastered ? '已掌握（点击取消）' : '标记已掌握'}
              </button>
              <button className="smallBtn byy-tap" onClick={toggleCollect}>{isCollected ? '移出错词本' : '加入错词本'}</button>
            </React.Fragment>
          }
        />
        {mastery.total > 1 ? (
          <p className={'senseCoverage' + (mastery.mastered ? ' done' : '')}>
            这个义译共 {mastery.total} 条例句，已答对 {mastery.ok} 条{mastery.mastered ? ' · 已掌握' : '（全部答对自动掌握）'}
          </p>
        ) : null}
        {app.settings.answerDetail ? <WordFullBrief key={unit.wordId} wordId={unit.wordId} /> : null}
      </React.Fragment>
    );
  }

  /**
   * 所选词库的掌握进度（取代「本轮进度」）：
   * 一格不看这一轮抽了哪些词，只看这个词库里已经掌握多少词——同「背群英」的全局进度。
   */
  function renderMasterProgress() {
    if (!libStats.total) return null;
    const pct = Math.round((libStats.done / libStats.total) * 100);
    return (
      <div className={'masterProgress' + (pct >= 100 ? ' isFull' : '')}>
        <div className="mpTop">
          <span className="mpLabel">{wordCategory}掌握</span>
          <span className="mpNums"><b>{libStats.done}</b> / {libStats.total} 词</span>
          <span className="mpPct">{pct}%</span>
        </div>
        <div className="mpTrack"><div className="mpFill" style={{ width: pct + '%' }} /></div>
        <p className="mpMeta">
          练过 {libStats.touched} 词 · 词内全部义译掌握记 1 词
          {srsOn ? (hasSrs ? ' · 今日到期 ' + dueCount + ' 句' : ' · 待学 ' + dueCount + ' 句') : ''}
        </p>
      </div>
    );
  }

  function renderSummary() {
    const pct = stats.total ? Math.round((stats.full / stats.total) * 100) : 0;
    const senseKeys = Object.keys(stats.bySense);
    return (
      <div className="panel summaryPanel">
        <h2>本轮完成</h2>
        <p className="muted">
          这一轮答了 {stats.total} 题 · 全对 {stats.full} 题 · 正确率 {pct}%
          {srsOn && dueCount ? ' · 还有 ' + dueCount + ' 句到期' : ''}
        </p>
        <p className="muted">涉及 {senseKeys.length} 个义译 · 新增错题 {stats.wrongAdded} 条 · 连续 {computeStreak(app.studyLog)} 天</p>
        <div className="summaryActions">
          {roundWrong.length ? (
            <button className="navBtn" onClick={function () { app.startReview(roundWrong.slice()); }}>
              <Icon name="refresh" size={14} /> 重练本轮错题（{roundWrong.length}）
            </button>
          ) : null}
          <button className="primary" onClick={function () { setRoundKey(function (k) { return k + 1; }); }}><Icon name="refresh" size={15} /> 开始新一轮</button>
          <button className="navBtn" onClick={function () {
            // 独立温习界面下先关闭温习态，再跳错词本，避免 reviewOpen 残留挡住目标页。
            if (standalone) { app.setNav({ reviewUnits: null, reviewOpen: false, reviewFromTab: null }); }
            app.setTab('wrong');
          }}>去错词本</button>
          {app.nav.reviewUnits ? <button className="navBtn" onClick={app.clearReview}>退出温习</button> : null}
        </div>
      </div>
    );
  }

  // 独立温习界面的顶栏：返回 / 标题 / 进度 / 退出（像背群英一样是一个专门界面）。
  function renderReviewHeader() {
    const total = app.nav.reviewUnits ? app.nav.reviewUnits.length : 0;
    const done = phase === 'SUMMARY';
    return (
      <header className="reviewScreenHead">
        <button className="reviewBackBtn" onClick={app.clearReview} aria-label="退出温习，返回上一页">
          <Icon name="arrow" size={20} /> 返回
        </button>
        <div className="reviewScreenTitle">
          <b>温习</b>
          <span>{done ? '本轮完成' : ('第 ' + (cursor + 1) + ' / ' + total + ' 题')}</span>
        </div>
        <button className="reviewExitBtn" onClick={app.clearReview}>
          <Icon name="close" size={16} /> 退出
        </button>
      </header>
    );
  }

  /** 首屏「今日任务」主卡片：新词 / 待温习 / 错词 / 预计用时；开始后收成细条不占屏。 */
  function renderTodayTask() {
    if (standalone) return null;
    const wrong = Array.isArray(app.wrongItems) ? app.wrongItems.length : 0;
    const newLearn = Number(todayTask.newLearn || 0);
    const dueReview = Number(todayTask.dueReview || 0);
    const doneToday = Number(todayTask.todayDone || 0);
    const estimate = Math.max(1, Math.ceil((newLearn + dueReview) * 0.5));
    const complete = todayTask.total > 0 && doneToday >= todayTask.total;
    const pct = todayTask.total > 0 ? Math.min(100, Math.round(doneToday / todayTask.total * 100)) : 0;

    function scrollToQuestion() {
      setTodayStarted(true);
      const q = document.querySelector('.questionBlock');
      if (q && q.scrollIntoView) {
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        q.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }

    if (todayStarted) {
      return (
        <div className="todayTaskBar">
          <span>今日已答 <b>{doneToday}</b> 题 · 错词 <b>{wrong}</b> 条</span>
          <button className="smallBtn" onClick={function () { setTodayStarted(false); }}>今日任务</button>
        </div>
      );
    }

    return (
      <section className="todayTaskCard" aria-label="今日任务">
        <div className="todayTaskHead">
          <h2><Icon name="flame" size={17} /> {complete ? '今日任务已完成' : '今日任务'}</h2>
          <span className="todayTaskProgress">{doneToday} / {todayTask.total || 0} 题</span>
        </div>
        {complete ? <p className="todayTaskDone">今天的目标已达成，可以复盘错词或继续加练。</p> : null}
        <div
          className="todayTaskMeter"
          role="progressbar"
          aria-label="今日任务进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <i style={{ width: pct + '%' }} />
        </div>
        <div className="todayTaskGrid">
          <div><b>{newLearn}</b><span>今日新词</span></div>
          <div><b>{dueReview}</b><span>待温习</span></div>
          <div><b>{wrong}</b><span>错词</span></div>
          <div><b>约 {estimate} 分钟</b><span>预计用时</span></div>
        </div>
        <div className="todayTaskActions">
          {complete ? (
            <React.Fragment>
              <button className="primary byy-tap" onClick={function () {
                setTodayStarted(true);
                changeCategory('错词');
              }}><Icon name="learn" size={15} /> 复盘错词</button>
              <button className="navBtn byy-tap" onClick={scrollToQuestion}>继续加练</button>
            </React.Fragment>
          ) : (
            <React.Fragment>
              <button className="primary byy-tap" onClick={scrollToQuestion}>
                <Icon name="learn" size={16} /> 开始学习
              </button>
              <button className="navBtn byy-tap" onClick={function () { app.setTab('source'); }}>
                <Icon name="book" size={15} /> 名篇默写
              </button>
            </React.Fragment>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={'learnPage' + (standalone ? ' learnPageReview' : '')}>
      {standalone ? renderReviewHeader() : <PageTip id="learn" autoCloseMs={3000} />}
      {/* 非独立的背诵页才显示这条温习横幅；独立界面有自己的顶栏，不再需要。
          （保留给未来可能的「就地温习」入口使用，当前独立界面下不会触发。） */}
      {!standalone && app.nav.reviewUnits && app.nav.reviewUnits.length ? (
        <div className="reviewBanner">
          <span><b>温习模式</b> · 共 {app.nav.reviewUnits.length} 题</span>
          <button className="smallBtn" onClick={app.clearReview}><Icon name="close" size={13} /> 退出温习</button>
        </div>
      ) : null}

      {/* 词库 / 词性 / 模式切换 / 常用开关 / 更多设置均为「背诵页」专属控件，
          独立温习界面里全部隐藏——温习只做题，界面更聚焦（背群英同款）。 */}
      {!standalone ? (
        <React.Fragment>
          {renderTodayTask()}
          <div className="learnTop">
            <Segmented
              options={[
                { value: '实词', label: '实词库 ' + categoryCount('实词', app.words).staple },
                { value: '虚词', label: '虚词库 ' + categoryCount('虚词', app.words).staple },
                { value: '错词', label: '错词本 ' + wrongTotal }
              ]}
              value={wordCategory}
              onChange={changeCategory}
            />
            <div className="filterPair">
              <ChipRow
                items={[{ value: 'all', label: '全部' }].concat(
                  posGroups(wordCategory).map(function (g) {
                    return { value: g.pos, label: g.pos + ' ' + g.count };
                  })
                )}
                value={wordPos}
                onChange={changePos}
              />
            </div>
          </div>

          <Segmented
            options={[{ value: 'quiz', label: '语境判义项' }, { value: 'flash', label: '闪卡背词' }]}
            value={learnMode}
            onChange={changeMode}
          />
          {learnMode === 'quiz' ? <SpecialTrainingRow app={app} /> : null}
        </React.Fragment>
      ) : null}

      {/*
        常用开关：常显在背诵页上，无需展开即可查看与切换。
        v1.13.2 改为背群英同款「2 列彩色磁贴网格」：每块是淡彩圆角卡片 + 左侧图标 +
        文字 + 当前状态，整块点击即切换；开启用主题色、关闭收敛为中性灰。
        6 项开关与全部功能逻辑不变；「答后展开词条全文」仍收进「更多设置」。
        闪卡是自查模式，不出现语境判义项的这些设置（延续既有约定）。
      */}
      {!isFlash && !standalone ? (
        <div className="quickSettings" aria-label="常用开关">
          <div className="qsGrid">
            {/* 布尔开关：整块磁贴点击切换，开=主题色 + 「开」，关=中性灰 + 「关」 */}
            <button type="button"
              className={'qsItem qsTile' + (app.settings.autoNext ? ' on' : ' off')}
              data-setting="autoNext" data-tone="blue"
              aria-pressed={!!app.settings.autoNext}
              onClick={function () { app.setSettings({ autoNext: !app.settings.autoNext }); }}>
              <Icon name="next" size={16} />
              <span className="qsLabel">自动下一题</span>
              <span className="qsState">{app.settings.autoNext ? '开' : '关'}</span>
            </button>
            <button type="button"
              className={'qsItem qsTile' + (app.settings.autoMaster ? ' on' : ' off')}
              data-setting="autoMaster" data-tone="green"
              aria-pressed={!!app.settings.autoMaster}
              onClick={function () { app.setSettings({ autoMaster: !app.settings.autoMaster }); }}>
              <Icon name="checkCircle" size={16} />
              <span className="qsLabel">自动标记掌握</span>
              <span className="qsState">{app.settings.autoMaster ? '开' : '关'}</span>
            </button>
            <button type="button"
              className={'qsItem qsTile' + (app.settings.hideMasteredInQueue ? ' on' : ' off')}
              data-setting="hideMasteredInQueue" data-tone="violet"
              aria-pressed={!!app.settings.hideMasteredInQueue}
              onClick={function () { app.setSettings({ hideMasteredInQueue: !app.settings.hideMasteredInQueue }); }}>
              <Icon name="eyeOff" size={16} />
              <span className="qsLabel">隐藏已掌握义项</span>
              <span className="qsState">{app.settings.hideMasteredInQueue ? '开' : '关'}</span>
            </button>
            <button type="button"
              className={'qsItem qsTile' + (app.settings.volumeKeyControl ? ' on' : ' off')}
              data-setting="volumeKeyControl" data-tone="teal"
              aria-pressed={!!app.settings.volumeKeyControl}
              onClick={function () { app.setSettings({ volumeKeyControl: !app.settings.volumeKeyControl }); }}>
              <Icon name="sound" size={16} />
              <span className="qsLabel">音量键翻题</span>
              <span className="qsState">{app.settings.volumeKeyControl ? '开' : '关'}</span>
            </button>
            {/* 二档设置：整块磁贴点击在两档间切换，副文字常显当前档位 */}
            <button type="button" className="qsItem qsTile on"
              data-setting="difficulty" data-tone="rose"
              aria-label={'难度，当前' + (difficulty === 'hard' ? '困难' : '简单') + '，点击切换'}
              onClick={function () { changeDifficulty(difficulty === 'easy' ? 'hard' : 'easy'); }}>
              <Icon name="flame" size={16} />
              <span className="qsLabel">难度</span>
              <span className="qsState">{difficulty === 'hard' ? '困难' : '简单'}</span>
            </button>
            {/* 同义多句：与「难度」并列的常用开关，整块磁贴点击在两档间切换。
                关 = 一义一句（每个义译每轮只出一句，最久没考的优先）；开 = 同义多句（同一义译多带一句例句）。 */}
            <button type="button"
              className={'qsItem qsTile' + (multiExample ? ' on' : ' off')}
              data-setting="sameSenseMultiExample" data-tone="indigo"
              aria-pressed={!!multiExample}
              aria-label={'例句模式，当前' + (multiExample ? '同义多句' : '一义一句') + '，点击切换'}
              onClick={function () { changeMultiExample(!multiExample); }}>
              <Icon name="layers" size={16} />
              <span className="qsLabel">例句模式</span>
              <span className="qsState">{multiExample ? '同义多句' : '一义一句'}</span>
            </button>
            <button type="button" className="qsItem qsTile on"
              data-setting="q2Mode" data-tone="amber"
              aria-label={'作答方式，当前' + (app.settings.q2Mode === 'fill' ? '填空' : '4 选 1') + '，点击切换'}
              onClick={function () { app.setSettings({ q2Mode: app.settings.q2Mode === 'fill' ? 'choice' : 'fill' }); }}>
              <Icon name="pattern" size={16} />
              <span className="qsLabel">作答方式</span>
              <span className="qsState">{app.settings.q2Mode === 'fill' ? '填空' : '4 选 1'}</span>
            </button>
            <button type="button"
              className={'qsItem qsTile' + ((app.settings.askComp !== false) ? ' on' : ' off')}
              data-setting="askComp" data-tone="blue"
              aria-pressed={app.settings.askComp !== false}
              onClick={toggleAskComp}>
              <Icon name="scale" size={16} />
              <span className="qsLabel">考句中成分</span>
              <span className="qsState">{app.settings.askComp !== false ? '开' : '关'}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* 低频设置仍可折叠：例句范围 / 出题顺序 / 记忆法 / 间隔 / 音效（同义多句已提到上方常用区，与难度并列） */}
      {!standalone ? <button
        className={'configSummary' + (showConfig ? ' open' : '')}
        onClick={function () { setShowConfig(!showConfig); }}
        aria-expanded={showConfig}
      >
        <Icon name="settings" size={14} />
        <span className="csText">
          {exampleScope === 'in' ? '课内' : (exampleScope === 'exam' ? '真题' : (exampleScope === 'out' ? '课外' : '全部'))}
          {isFlash ? (
            <React.Fragment><i>·</i>闪卡只看例句范围</React.Fragment>
          ) : (
            <React.Fragment>
              <i>·</i>{queueOrder === 'word' ? '逐词连考' : '随机抽考'}
              {srsOn ? <React.Fragment><i>·</i>艾宾浩斯</React.Fragment> : null}
            </React.Fragment>
          )}
        </span>
        <span className="configToggleHint">{showConfig ? '收起' : '更多设置'}</span>
      </button> : null}

      {showConfig && !standalone ? (
        <div className="configPanel">
          <div className="configRow">
            <span className="configRowLabel">例句范围</span>
            <Segmented
              options={[
                { value: 'in', label: '课内 ' + inCount },
                { value: 'exam', label: '真题 ' + examCount },
                { value: 'out', label: '课外 ' + outCount },
                { value: 'all', label: '全部 ' + allCount }
              ]}
              value={exampleScope}
              onChange={changeScope}
            />
          </div>
          {isFlash ? (
            <p className="hintTip">
              闪卡是自查模式，没有出题顺序、难度、作答形式这些语境判义的设置；只按上面的例句范围取例句。
            </p>
          ) : (
            <React.Fragment>
              <div className="settingsSwitchRow" data-setting="answerDetail">
                <span>答后展开词条全文</span>
                <button
                  className={'quickToggleBtn' + (app.settings.answerDetail ? ' active' : '')}
                  aria-pressed={!!app.settings.answerDetail}
                  onClick={function () { app.setSettings({ answerDetail: !app.settings.answerDetail }); }}
                >{app.settings.answerDetail ? '开' : '关'}</button>
              </div>
              <p className="gapWheelHint">开启后，答完一题会一并列出该词在词库里的全部义译、例句、考点与关联词。</p>
              <div className="configRow">
                <span className="configRowLabel">出题顺序</span>
                <Segmented
                  options={[{ value: 'word', label: '逐词连考' }, { value: 'random', label: '随机抽考' }]}
                  value={queueOrder}
                  onChange={changeOrder}
                />
              </div>
              <div className="configRow">
                <span className="configRowLabel">记忆法</span>
                <Segmented
                  options={[{ value: 'off', label: '顺序背' }, { value: 'on', label: '艾宾浩斯' }]}
                  value={srsOn ? 'on' : 'off'}
                  onChange={function (v) { app.setSettings({ srsOn: v === 'on' }); }}
                />
              </div>
              {srsOn ? (
                <p className="srsHint">
                  按简化 SM-2 间隔重复排期：答对一次间隔拉长（12 小时 → 1 → 2 → 4 → 7 → 15 → 30 天），答错 10 分钟后再来；
                  每条「例句 + 义项」独立记录掌握度，当前「{wordCategory}」下有 <b>{dueCount}</b> 句到期。
                </p>
              ) : null}
              <p className="gapWheelHint">
                「跳过已掌握词」= 上方「隐藏已掌握义项」开关：开启后本轮不再抽已掌握义项；
                长按词条（或点「标记掌握并跳过」）可当场标记掌握并跳过当前循环，断点自动续学。
              </p>
              <div className="wheelRow gapWheelRow">
                <span className="wheelRowLabel">下一题间隔</span>
                <WheelPicker
                  ariaLabel="下一题间隔，左右滑动选择"
                  options={AUTO_NEXT_GAPS}
                  value={Number(app.settings.autoNextGap)}
                  onChange={function (v) { app.setSettings({ autoNextGap: v }); }}
                />
              </div>
              <p className="gapWheelHint">
                左右滑动或滚动滚轮选择，共 {AUTO_NEXT_GAPS.length} 档；「立即」= 答完直接下一题，最短 0.5 秒。
              </p>
              <div className="settingsSwitchRow">
                <span>答题音效</span>
                <span className="soundCtlBtns">
                  <button
                    className={'quickToggleBtn' + (app.settings.soundOn !== false ? ' active' : '')}
                    onClick={function () { app.setSettings({ soundOn: app.settings.soundOn === false }); }}
                  >{app.settings.soundOn !== false ? '开' : '关'}</button>
                  <button className="navBtn soundChangeBtn" onClick={function () { setShowSoundPicker(true); }}>更换</button>
                </span>
              </div>
              <p className="gapWheelHint">
                当前「{soundPackLabel(app.settings.soundPack)}」· 答对、答错用不同音效；点「更换」可试听并切换 {SOUND_PACKS.length} 套。
              </p>
              <p className="hintTip">
                逐词连考：一个词的全部义译连着出完再换词。随机抽考：全库打散，同一个词的义译会分开出现。
                「一义一句」每轮每个义译只出一句，优先挑最久没考过的那句；「同义多句」本轮会多带一句，
                但两条例句之间至少隔 4 道题，不会被排在一起。答过又没掌握的那句，按各自记忆曲线到期间隔冷却、封顶 30 分钟，不会马上重复——答错约 10 分钟、新学 / 刚对最长 30 分钟后再被抽到（艾宾浩斯开启时直接按到期排期）。
              </p>
            </React.Fragment>
          )}
        </div>
      ) : null}

      {scopeFallback && !isFlash && !standalone ? (
        <p className="scopeHint">当前「词库 + 词性」下没有{exampleScope === 'in' ? '课内' : (exampleScope === 'exam' ? '高考真题' : (exampleScope === 'out' ? '课外' : '可用'))}例句，本轮临时改用全部例句。</p>
      ) : null}

      {isFlash ? (
        <FlashPanel words={wordList} scope={exampleScope} active={active} />
      ) : (
        <React.Fragment>
          {standalone ? (
            <div className="reviewStatusBar">
              <span><b>温习进度</b> · 已答 {stats.total} / {totalReview} 题</span>
              <div className="reviewProgressTrack">
                <div className="reviewProgressFill" style={{ width: (totalReview ? Math.round(stats.total / totalReview * 100) : 0) + '%' }} />
              </div>
            </div>
          ) : renderMasterProgress()}
          {phase === 'EMPTY' ? emptyQueueView : (phase === 'SUMMARY' ? renderSummary() : (
            current ? (
              <div className="card" key={unit.unitId}>
                <div className="cardMeta">
                  <span className="posTag">{unit.word.category}</span>
                  <span className="scopeTag">{unit.example && unit.example.exam ? '高考真题' : (exampleScope === 'in' ? '课内' : (exampleScope === 'out' ? '课外' : '全部'))}</span>
                  <button
                    className="smallBtn longPressAlt"
                    title="长按词条也可触发"
                    onClick={function () {
                      app.setMastered(function (m) { return Object.assign({}, m, { [unit.senseId]: true }); });
                      appTip('已标记该义项为掌握，并跳过当前循环', '标记跳过', 1600);
                      goNext();
                    }}
                  >标记掌握并跳过</button>
                </div>

                <div
                  className="exampleLongPress"
                  onTouchStart={startLongPress}
                  onTouchEnd={cancelLongPress}
                  onTouchMove={cancelLongPress}
                  onMouseDown={startLongPress}
                  onMouseUp={cancelLongPress}
                  onMouseLeave={cancelLongPress}
                >
                  <ExampleCard
                    unit={unit}
                    reveal={false}
                    onOpenSource={function (title) { app.openSource(title); }}
                  />
                </div>

                {phase === 'DONE' ? renderAnswer() : (
                  <div className="questionAreaWrap">
                    {app.settings.askComp !== false ? renderQ1() : null}
                    {phase === 'Q2' ? renderQ2() : null}
                    {/* 允许不答题直接跳到下一题 */}
                    <div className="skipRow">
                      <button className="navBtn skipBtn" onClick={goNext}>
                        <Icon name="next" size={14} /> 跳过此题
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : emptyQueueView
          ))}

        </React.Fragment>
      )}

      {/* 更换答题音效：5 套方案，每套都能分别试听答对 / 答错，再选用 */}
      {showSoundPicker && !isFlash ? (
        <div className="pickerMask" onClick={function () { setShowSoundPicker(false); }}>
          <div className="soundPicker" role="dialog" aria-label="更换答题音效" onClick={function (e) { e.stopPropagation(); }}>
            <div className="sheetHead">
              <h3>更换答题音效</h3>
              <button className="navBtn" onClick={function () { setShowSoundPicker(false); }}>关闭</button>
            </div>
            <p className="hintTip">
              答对、答错各有一条独立音轨；先分别试听，再点「选用」。音效全部在本地合成，断网也能响，不会下载任何音频文件。
            </p>
            <div className="soundPackList">
              {SOUND_PACKS.map(function (p) {
                const using = getSoundPack(app.settings.soundPack).id === p.id;
                return (
                  <div key={p.id} className={'soundPackItem' + (using ? ' on' : '')}>
                    <div className="spInfo">
                      <b>{p.name}</b>
                      <span>{p.desc}</span>
                    </div>
                    <div className="spActions">
                      <button className="quickToggleBtn" onClick={function () { playPreview(p.id, true); }}>试听答对</button>
                      <button className="quickToggleBtn" onClick={function () { playPreview(p.id, false); }}>试听答错</button>
                      <button
                        className={using ? 'quickToggleBtn active' : 'primary spUseBtn'}
                        onClick={function () { app.setSettings({ soundPack: p.id, soundOn: true }); setShowSoundPicker(false); }}
                      >{using ? '使用中' : '选用'}</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
