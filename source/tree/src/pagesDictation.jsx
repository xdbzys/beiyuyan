/**
 * 课文默写页（全屏，供课文详情「默写本篇」进入）。
 *
 * 交互：每组最多 8 句，逐句默写 → 提交后逐空标对错 → 下一句；
 * 组末给出「一次默对」正确率与错句清单，可「重练错句」或继续下一组。
 * 成绩按篇目记到 localStorage（byy_dictation_records），供课文列表回显。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { appTip, useApp } from './core.js';
import { Icon, Segmented } from './ui.jsx';
import {
  DICTATION_MODES, DICTATION_PAGE_SIZE, buildDictation, chunkSentences,
  gradeDictation, loadDictationMode, markDictation, saveDictationMode, saveDictationRecord
} from './dictation.js';

/** 温习错句考点时的队列上限：3 轮（每轮 10 题）封顶，避免一词多例句把队列撑爆。 */
const DICTATION_REVIEW_CAP = 30;

/** 从错句答案字（被挖空的考点字）反查词库例句单元，组成温习队列。 */
function unitsFromAnswerChars(plans, index, cap) {
  const charToWords = (index && index.charToWords) || {};
  const wordIds = new Set();
  (Array.isArray(plans) ? plans : []).forEach(function (p) {
    String((p && p.answer) || '').split('').forEach(function (ch) {
      (charToWords[ch] || []).forEach(function (w) { wordIds.add(w.id); });
    });
  });
  const seen = new Set();
  const units = [];
  ((index && index.allUnits) || []).forEach(function (u) {
    if (units.length >= cap) return;
    if (!wordIds.has(u.wordId) || seen.has(u.unitId)) return;
    seen.add(u.unitId);
    units.push(u);
  });
  return units;
}

function markSummary(attempts, list) {
  let ok = 0;
  const wrong = [];
  list.forEach(function (p) {
    const rec = attempts[p.idx];
    if (rec && rec.first) ok += 1;
    else wrong.push(p);
  });
  return { ok: ok, wrong: wrong };
}

export function DictationView(props) {
  const app = useApp();
  const text = props.text || {};
  const onExit = props.onExit || function () {};

  const charSet = useMemo(function () {
    return new Set(Object.keys((app.index && app.index.charToWords) || {}));
  }, [app.index]);

  const [mode, setMode] = useState(function () { return loadDictationMode(); });
  const plans = useMemo(function () {
    return buildDictation(text.paragraphs, mode, charSet);
  }, [text, mode, charSet]);
  const pages = useMemo(function () {
    return chunkSentences(plans, DICTATION_PAGE_SIZE);
  }, [plans]);

  const [pageIdx, setPageIdx] = useState(0);
  const [customQueue, setCustomQueue] = useState(null);
  const [pos, setPos] = useState(0);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('asking'); // asking | right | wrong | revealed
  const [marks, setMarks] = useState(null);
  const [attempts, setAttempts] = useState({});
  const [phase, setPhase] = useState('run'); // run | summary
  const inputRef = useRef(null);

  const queue = customQueue || pages[pageIdx] || [];
  const plan = phase === 'run' ? (queue[pos] || null) : null;

  useEffect(function () {
    if (phase !== 'run' || status !== 'asking') return;
    const el = inputRef.current;
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
  }, [phase, status, pos, pageIdx, customQueue]);

  function clearRound() {
    setPos(0);
    setInput('');
    setStatus('asking');
    setMarks(null);
    setAttempts({});
  }

  function changeMode(next) {
    if (next === mode) return;
    saveDictationMode(next);
    setMode(next);
    setPageIdx(0);
    setCustomQueue(null);
    clearRound();
    setPhase('run');
  }

  function gotoPage(idx) {
    if (idx < 0 || idx >= pages.length) return;
    setPageIdx(idx);
    setCustomQueue(null);
    clearRound();
    setPhase('run');
  }

  function submit() {
    if (!plan || status !== 'asking') return;
    const g = gradeDictation(input, plan.answer);
    const rec = attempts[plan.idx] || { tries: 0, first: false, revealed: false };
    const first = rec.tries === 0 ? g.ok : rec.first;
    // 错字诊断（v1.25）：本次提交答错时，逐空比对拿到写错的字，记进该句的作答记录，
    // 组末小结据此聚合「高频错字」，并可一键只重练含某个错字的句子。
    const badChars = g.ok ? [] : markDictation(input, plan.answer)
      .filter(function (m) { return !m.ok; })
      .map(function (m) { return m.ch; });
    setAttempts(function (m) {
      const next = Object.assign({}, m);
      next[plan.idx] = { tries: rec.tries + 1, first: first, revealed: rec.revealed, badChars: badChars };
      return next;
    });
    setMarks(g.ok ? null : markDictation(input, plan.answer));
    setStatus(g.ok ? 'right' : 'wrong');
  }

  function tryAgain() {
    setInput('');
    setMarks(null);
    setStatus('asking');
  }

  function hintFirst() {
    if (!plan || status !== 'asking') return;
    const first = String(plan.answer || '').slice(0, 1);
    if (first && !input) setInput(first);
  }

  function reveal() {
    if (!plan || status !== 'asking') return;
    const rec = attempts[plan.idx] || { tries: 0, first: false, revealed: false };
    setAttempts(function (m) {
      const next = Object.assign({}, m);
      next[plan.idx] = { tries: rec.tries + 1, first: false, revealed: true };
      return next;
    });
    setMarks(markDictation(input, plan.answer));
    setStatus('revealed');
  }

  function next() {
    if (!plan) return;
    if (pos + 1 < queue.length) {
      setPos(pos + 1);
      setInput('');
      setMarks(null);
      setStatus('asking');
      return;
    }
    // 组末结算：只把「整组完整默完」的成绩记账，错句重练不覆盖本篇成绩
    if (!customQueue) {
      const s = markSummary(attempts, queue);
      saveDictationRecord(text.id, {
        ok: s.ok, total: queue.length, ts: Date.now(),
        group: pageIdx + 1, groups: pages.length
      });
    }
    setPhase('summary');
  }

  function retryWrong(onlyChar) {
    // 注意：按钮若直接 onClick={retryWrong}，React 会把事件对象传进来；
    // 只有显式传字符串（错字 chip）才走「只练含该字的句子」分支。
    const ch = typeof onlyChar === 'string' && onlyChar ? onlyChar : '';
    const s = markSummary(attempts, queue);
    let list = s.wrong;
    if (ch) {
      // 「只练含错字 X 的句子」：挑出诊断里写过这个字的错句
      list = s.wrong.filter(function (p) {
        const bc = (attempts[p.idx] && attempts[p.idx].badChars) || [];
        return bc.indexOf(ch) >= 0;
      });
      if (!list.length) return;
    }
    setCustomQueue(list);
    clearRound();
    setPhase('run');
  }

  /** 组末错字诊断：把错句里写错的字按出现次数聚合（v1.25）。 */
  function charDiagnosis(attemptMap, wrongList) {
    const counts = new Map();
    wrongList.forEach(function (p) {
      const bc = (attemptMap[p.idx] && attemptMap[p.idx].badChars) || [];
      bc.forEach(function (ch) {
        const cur = counts.get(ch) || { ch: ch, n: 0 };
        cur.n += 1;
        counts.set(ch, cur);
      });
    });
    return Array.from(counts.values()).sort(function (a, b) { return b.n - a.n || a.ch.localeCompare(b.ch); });
  }

  /** 温习错句考点：把错句中被挖空的考点字对应词条组成队列，进独立温习界面。 */
  function reviewWrongPoints() {
    const s = markSummary(attempts, queue);
    const units = unitsFromAnswerChars(s.wrong, app.index, DICTATION_REVIEW_CAP);
    if (!units.length) {
      appTip('这些错句没有命中词库考点字，直接重练即可', '温习错句考点', 2200);
      return;
    }
    app.startReview(units);
  }

  function backToGroup() {
    setCustomQueue(null);
    clearRound();
    setPhase('run');
  }

  function restartGroup() {
    clearRound();
    setPhase('run');
  }

  function onKeyDown(e) {
    if (e.nativeEvent && e.nativeEvent.isComposing) return;
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (status === 'asking') submit();
    else next();
  }

  /* ---------- 顶栏 ---------- */
  const head = (
    <header className="dictHead">
      <button className="smallBtn backBtn" onClick={onExit} aria-label="退出默写，返回课文">
        <Icon name="arrow" size={14} /> 返回课文
      </button>
      <div className="dictTitle">
        <b>默写 · {text.title || '课文'}</b>
        <span className="muted">
          {phase === 'summary' ? '本组完成' : ('第 ' + (pos + 1) + ' / ' + Math.max(1, queue.length) + ' 句')}
          {customQueue ? ' · 错句重练' : ''}
        </span>
      </div>
    </header>
  );

  if (!queue.length) {
    return (
      <section className="panel dictPage">
        {head}
        <p className="muted">本篇暂无可默写的句子。</p>
      </section>
    );
  }

  /* ---------- 组末小结 ---------- */
  if (phase === 'summary') {
    const s = markSummary(attempts, queue);
    const total = queue.length;
    const pct = Math.round((s.ok / total) * 100);
    const diag = s.wrong.length ? charDiagnosis(attempts, s.wrong) : [];
    return (
      <section className="panel dictPage">
        {head}
        <div className="dictSummary card">
          <h3>本组默写完成</h3>
          <p className="dictScore">
            <b>{s.ok}</b> / {total} 句一次默对 · 正确率 <b>{pct}%</b>
          </p>
          <div className="todayTaskMeter dictMeter" role="progressbar" aria-label="本组默写正确率"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: pct + '%' }} /></div>
          {s.wrong.length ? (
            <React.Fragment>
              {diag.length ? (
                <div className="dictCharDiag">
                  <span className="muted">本组高频错字（点一下只练含这个字的句子）：</span>
                  <div className="dictCharChips">
                    {diag.map(function (c) {
                      return (
                        <button key={c.ch} className="smallBtn dictCharChip" onClick={function () { retryWrong(c.ch); }}>
                          「{c.ch}」× {c.n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <h4 className="dictWrongHead">需重练的句子（{s.wrong.length}）</h4>
              <ul className="dictWrongList">
                {s.wrong.map(function (p) {
                  return <li key={p.idx}>{p.text}</li>;
                })}
              </ul>
              <div className="dictSummaryActions">
                <button className="primary" onClick={retryWrong}><Icon name="refresh" size={15} /> 重练错句（{s.wrong.length}）</button>
                <button className="navBtn" onClick={reviewWrongPoints}><Icon name="learn" size={14} /> 温习错句考点</button>
                {!customQueue && pageIdx + 1 < pages.length ? (
                  <button className="navBtn" onClick={function () { gotoPage(pageIdx + 1); }}>下一组（第 {pageIdx + 2} / {pages.length} 组）</button>
                ) : null}
                <button className="navBtn" onClick={restartGroup}>重默本组</button>
                <button className="navBtn" onClick={onExit}>返回课文</button>
              </div>
            </React.Fragment>
          ) : (
            <React.Fragment>
              <p className="dictAllRight">全部一次默对，本组通过！</p>
              <div className="dictSummaryActions">
                {!customQueue && pageIdx + 1 < pages.length ? (
                  <button className="primary" onClick={function () { gotoPage(pageIdx + 1); }}>下一组（第 {pageIdx + 2} / {pages.length} 组）</button>
                ) : null}
                <button className="navBtn" onClick={restartGroup}>重默本组</button>
                <button className="navBtn" onClick={onExit}>返回课文</button>
              </div>
            </React.Fragment>
          )}
        </div>
      </section>
    );
  }

  /* ---------- 默写进行中 ---------- */
  const total = queue.length;
  const pctDone = Math.round((pos / total) * 100);
  let wrongMarks = 0;
  if (status === 'wrong' && marks) {
    marks.forEach(function (m) { if (!m.ok) wrongMarks += 1; });
  }

  let bi = -1;
  const sentenceTokens = plan.tokens.map(function (t, i) {
    if (!t.blank) return <span key={i} className="dictFixed">{t.ch}</span>;
    bi += 1;
    let cls = 'dictBlank';
    let txt = '\u3000';
    if (status === 'right') { cls += ' ok'; txt = t.ch; }
    else if (status === 'wrong') {
      const m = marks && marks[bi];
      cls += (m && m.ok) ? ' ok' : ' bad';
      txt = t.ch;
    } else if (status === 'revealed') { cls += ' reveal'; txt = t.ch; }
    return <span key={i} className={cls}>{txt}</span>;
  });

  return (
    <section className="panel dictPage">
      {head}

      <div className="dictTools">
        <Segmented
          options={DICTATION_MODES.map(function (m) { return { value: m.value, label: m.label }; })}
          value={mode}
          onChange={changeMode}
        />
        <div className="dictMeta">
          <span className="dictMetaText">
            {queue[pos] && queue[pos].blanks ? '本句 ' + queue[pos].blanks + ' 个空' : ''}
            {customQueue ? ' · 重练 ' + queue.length + ' 句' : ' · 共 ' + pages.length + ' 组 · 每组 ' + DICTATION_PAGE_SIZE + ' 句'}
          </span>
          {customQueue ? (
            <button className="smallBtn" onClick={backToGroup}>返回本组</button>
          ) : (
            <span className="dictPager">
              <button className="smallBtn" disabled={pageIdx <= 0} onClick={function () { gotoPage(pageIdx - 1); }}>上一组</button>
              <button className="smallBtn" disabled={pageIdx >= pages.length - 1} onClick={function () { gotoPage(pageIdx + 1); }}>下一组</button>
            </span>
          )}
        </div>
        <div className="todayTaskMeter dictMeter" role="progressbar" aria-label="本组默写进度"
          aria-valuemin={0} aria-valuemax={total} aria-valuenow={pos}><i style={{ width: pctDone + '%' }} /></div>
      </div>

      <div className={'dictCard card' + (status === 'right' ? ' isRight' : (status === 'wrong' ? ' isWrong' : ''))}>
        <p className="dictHint muted">
          {mode === 'key' ? '按原文填出被挖掉的考点字（按顺序连续输入）'
            : (mode === 'half' ? '按原文补出后半句被留空的字（按顺序连续输入）'
              : '按原文默写整句，只保留句首一字提示（按顺序连续输入）')}
        </p>

        <p className="dictSentence" aria-label="默写原句">{sentenceTokens}</p>

        {status === 'asking' ? (
          <div className="dictAnswerRow">
            <input
              ref={inputRef}
              className="fillInput dictInput"
              value={input}
              onChange={function (e) { setInput(e.target.value); }}
              onKeyDown={onKeyDown}
              placeholder={'按顺序填写 ' + plan.blanks + ' 个字'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-label="默写答案"
            />
            <button className="primary fillSubmit" onClick={submit}>提交</button>
          </div>
        ) : (
          <div className={'dictFeedback ' + status} role="status">
            {status === 'right' ? <React.Fragment><Icon name="checkCircle" size={16} /> 默写正确</React.Fragment> : null}
            {status === 'wrong' ? <React.Fragment><Icon name="close" size={16} /> 写错 {wrongMarks} 处，红字为应填的字</React.Fragment> : null}
            {status === 'revealed' ? <React.Fragment>答案：<b>{plan.answer}</b></React.Fragment> : null}
          </div>
        )}

        <div className="dictActions">
          {status === 'asking' ? (
            <React.Fragment>
              <button className="smallBtn" onClick={hintFirst} disabled={!!input}>提示首字</button>
              <button className="smallBtn" onClick={reveal}>看答案</button>
            </React.Fragment>
          ) : null}
          {status === 'wrong' ? (
            <React.Fragment>
              <button className="navBtn" onClick={tryAgain}>重写这句</button>
              <button className="primary nextBtn byy-tap" onClick={next}>{pos + 1 < total ? '下一句' : '完成本组'}</button>
            </React.Fragment>
          ) : null}
          {status === 'right' || status === 'revealed' ? (
            <button className="primary nextBtn byy-tap" onClick={next}>{pos + 1 < total ? '下一句' : '完成本组'}</button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
