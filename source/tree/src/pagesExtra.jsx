/**
 * 《背文雁》句式页（原扩展） / 我的页（含版本更新卡片）。
 *
 * 句式页例句卡只做文本展示。
 * 句式页承载 syntaxPatterns 8 类特殊句式知识，并与词条 relatedPatterns 双向跳转。
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS, appTip, buildReviewUnits, categoryCount, dailyTasks, forgettingRate,
  masteryStats, polyphoneOf, wordsInCategory, clearAllKeys, computeStreak, dateKey,
  patternUnit, syntaxPatterns, topWrongChars, useApp, weeklyReport, weeklyReportText, words
} from './core.js';
import {
  ChipRow, EmptyState, ErrorState, ExampleCard, Icon, PageTip, ProgressBar, Segmented, SettingsRow, WordCard
} from './ui.jsx';
import { ERROR_TEXT, TIP_COPY } from './constants/tips.js';
import { loadDictationRecords } from './dictation.js';
import { PATTERN_QUIZ_SIZE, buildPatternQuizPool, gradePatternAnswer, pickPatternQuestions } from './patternQuiz.js';
import {
  APP_VERSION, APP_VERSION_CODE, PACKAGE_NAME, PRIVACY_URL,
  RELEASE_NOTES, SITE_URL, WEB_APP_URL, openExternal
} from './update.js';

/* ------------------------------------------------------------------ *
 * 句式页（原「扩展」Tab）：8 类特殊句式知识，分类筛选 + 双向跳转
 * ------------------------------------------------------------------ */
/**
 * 固定结构按功能分组。收起时每组只露 2 条，展开时全出；
 * total 始终是整组条数，不因收起而变，避免「34 条」与实际显示不符。
 */
function groupStructures(list, expanded) {
  const groups = [];
  (list || []).forEach(function (s) {
    let g = groups.find(function (x) { return x.name === s.group; });
    if (!g) { g = { name: s.group, list: [], total: 0 }; groups.push(g); }
    g.list.push(s);
    g.total += 1;
  });
  if (expanded) return groups;
  return groups.map(function (g) { return { name: g.name, total: g.total, list: g.list.slice(0, 2) }; });
}

/**
 * 句式自测：「看例句选句式」四选一，答后展示翻译与句式分析，末尾给小结。
 * 例句与选项全部来自 syntaxPatterns 真实数据；组题逻辑在 patternQuiz.js（纯函数，带单测）。
 */
function PatternQuizPanel(props) {
  const patterns = props.patterns;
  const pool = useMemo(function () { return buildPatternQuizPool(patterns); }, [patterns]);

  const [roundKey, setRoundKey] = useState(0);
  const questions = useMemo(function () {
    return pickPatternQuestions(pool, patterns, PATTERN_QUIZ_SIZE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, patterns, roundKey]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null); // null=未答，字符串=已选
  const [results, setResults] = useState([]);

  const q = questions[idx] || null;
  const done = idx >= questions.length;
  const okCount = results.filter(function (r) { return r.ok; }).length;
  const pct = results.length ? Math.round((okCount / results.length) * 100) : 0;

  function choose(name) {
    if (picked !== null || !q) return;
    const ok = gradePatternAnswer(q, name);
    setPicked(name);
    setResults(function (rs) { return rs.concat([{ key: q.key, text: q.text, ok: ok, picked: name, answer: q.answer }]); });
  }

  function nextQ() {
    setPicked(null);
    setIdx(function (i) { return i + 1; });
  }

  function restart() {
    setResults([]);
    setIdx(0);
    setPicked(null);
    setRoundKey(function (k) { return k + 1; }); // 换一轮新题
  }

  if (!pool.length) {
    return <p className="muted">暂无可用于自测的句式例句。</p>;
  }

  /* 小结 */
  if (done) {
    return (
      <div className="pqPanel card" aria-label="句式自测小结">
        <h3>本轮句式自测完成</h3>
        <p className="dictScore"><b>{okCount}</b> / {results.length} 题辨对 · 正确率 <b>{pct}%</b></p>
        <div className="todayTaskMeter dictMeter" role="progressbar" aria-label="句式自测正确率"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: pct + '%' }} /></div>
        {results.some(function (r) { return !r.ok; }) ? (
          <React.Fragment>
            <h4 className="dictWrongHead">辨错的句子（{results.filter(function (r) { return !r.ok; }).length}）</h4>
            <ul className="dictWrongList pqWrongList">
              {results.filter(function (r) { return !r.ok; }).map(function (r) {
                return <li key={r.key}>{r.text}<span className="pqWrongAns">→ {r.answer}</span></li>;
              })}
            </ul>
          </React.Fragment>
        ) : (
          <p className="dictAllRight">全部辨对，句式感觉在线！</p>
        )}
        <div className="dictSummaryActions">
          <button className="primary byy-tap" onClick={restart}><Icon name="refresh" size={15} /> 再来一轮（换一批句）</button>
          <button className="navBtn byy-tap" onClick={function () { props.onExit(); }}>返回浏览</button>
        </div>
      </div>
    );
  }

  /* 答题中 */
  return (
    <div className="pqPanel" aria-label="句式自测">
      <div className="dictMeta">
        <span className="dictMetaText">第 {idx + 1} / {questions.length} 题 · 已辨对 {okCount} 题</span>
        <button className="smallBtn" onClick={function () { props.onExit(); }}>退出自测</button>
      </div>
      <div className="todayTaskMeter dictMeter" role="progressbar" aria-label="句式自测进度"
        aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={idx}><i style={{ width: Math.round((idx / questions.length) * 100) + '%' }} /></div>
      {q ? (
        <div className="dictCard card pqCard" key={q.key}>
          <p className="dictHint muted">读例句，判断它属于哪一类句式：</p>
          <p className="dictSentence">{q.text}</p>
          <p className="pqSource muted">{q.source}</p>
          <div className="pqOptions" role="group" aria-label="句式选项">
            {q.options.map(function (name) {
              let cls = 'pqOpt';
              if (picked !== null) {
                if (name === q.answer) cls += ' right';
                else if (name === picked) cls += ' wrong';
              }
              return (
                <button key={name} className={cls} disabled={picked !== null} onClick={function () { choose(name); }}>
                  <span className="optKey">{q.options.indexOf(name) + 1}</span> {name}
                </button>
              );
            })}
          </div>
          {picked !== null ? (
            <div className={'dictFeedback ' + (gradePatternAnswer(q, picked) ? 'right' : 'wrong')} role="status">
              {gradePatternAnswer(q, picked)
                ? <React.Fragment><Icon name="checkCircle" size={16} /> 辨对了：{q.patternName}</React.Fragment>
                : <React.Fragment><Icon name="close" size={16} /> 正确答案：{q.answer}</React.Fragment>}
            </div>
          ) : null}
          {picked !== null ? (
            <div className="pqExplain">
              <p><b>译：</b>{q.translation}</p>
              {q.analysis ? <p><b>析：</b>{q.analysis}</p> : null}
              {picked !== q.answer && (q.rules || []).length ? (
                <p><b>判别：</b>{q.rules[0]}（更多规则可在「浏览」里查看「{q.answer}」）</p>
              ) : null}
            </div>
          ) : null}
          <div className="dictActions">
            {picked !== null ? (
              <button className="primary nextBtn byy-tap" onClick={nextQ}>{idx + 1 < questions.length ? '下一题' : '完成本轮'}</button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function PatternPage() {
  const app = useApp();
  const [category, setCategory] = useState('全部');
  const [sub, setSub] = useState(null);
  const [localFocus, setLocalFocus] = useState(null);
  const [openStructures, setOpenStructures] = useState(false);
  const [mode, setMode] = useState('browse'); // browse=知识浏览 | quiz=句式自测
  const focusId = localFocus || app.nav.patternFocusId || null;

  const categories = useMemo(function () {
    return ['全部'].concat(Array.from(new Set(syntaxPatterns.map(function (p) { return p.category; }))));
  }, []);

  // 倒装句下再分四类：宾语前置 / 定语后置 / 状语后置 / 主谓倒装，一次只看一类
  const drift = useMemo(function () {
    return syntaxPatterns.filter(function (p) { return p.category === '倒装句'; });
  }, []);
  const activeSub = sub || (drift[0] ? drift[0].id : null);

  const list = focusId
    ? syntaxPatterns.filter(function (p) { return p.id === focusId; })
    : (category === '全部'
      ? syntaxPatterns
      : category === '倒装句'
        ? drift.filter(function (p) { return p.id === activeSub; })
        : syntaxPatterns.filter(function (p) { return p.category === category; }));

  function relatedWords(patternId) {
    return words.filter(function (w) { return (w.relatedPatterns || []).indexOf(patternId) >= 0; });
  }

  return (
    <section className="panel patternPage">
      <div className="libraryHeader">
        <h2>特殊句式</h2>
        <span className="muted">{syntaxPatterns.length} 类 / {syntaxPatterns.reduce(function (n, p) { return n + (p.examples || []).length; }, 0)} 条例句 / {syntaxPatterns.reduce(function (n, p) { return n + (p.structures || []).length; }, 0)} 个固定结构</span>
      </div>
      <p className="muted">覆盖高考全部句式考点：判断句、被动句、省略句、四类倒装、疑问与反问句，以及 {(syntaxPatterns.find(function (p) { return p.id === 'fixed'; }) || { structures: [] }).structures.length} 个固定结构的定式译法（含且夫、已而、既而、俄而、未几、无何、比及、至于、庶几、而已等高频时间 / 推论词）。每类给出标志词、判别规则、带出处与翻译的例句和考场提示，并与词条详情双向跳转。</p>

      <Segmented
        options={[{ value: 'browse', label: '句式浏览' }, { value: 'quiz', label: '句式自测' }]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'quiz' ? (
        <PatternQuizPanel patterns={syntaxPatterns} onExit={function () { setMode('browse'); }} />
      ) : (
        <React.Fragment>
      <ChipRow items={categories.map(function (c) { return { value: c, label: c }; })} value={category} onChange={function (v) { setCategory(v); setSub(null); setLocalFocus(null); app.setNav({ patternFocusId: null }); }} />

      {category === '倒装句' && !focusId ? (
        <div className="subFilter">
          <span className="subFilterLabel">倒装类型</span>
          <ChipRow
            items={drift.map(function (p) { return { value: p.id, label: String(p.name).replace(/（[^）]*）/g, '') }; })}
            value={activeSub}
            onChange={function (v) { setSub(v); }}
          />
        </div>
      ) : null}

      {focusId ? (
        <button className="smallBtn focusClear" onClick={function () { setLocalFocus(null); app.setNav({ patternFocusId: null }); }}><Icon name="close" size={13} /> 清除定位，显示全部句式</button>
      ) : null}

      {list.length ? list.map(function (p) {
        const related = relatedWords(p.id);
        return (
          <article className="patternCard" key={p.id}>
            <div className="patternHead">
              <h3>{p.name}</h3>
              <span className="freqTag">{p.category}</span>
              <span className="muted">{(p.examples || []).length} 条例句</span>
            </div>

            <div className="patternSection">
              <h4>定义</h4>
              <p className="points">{p.definition}</p>
            </div>

            <div className="patternSection">
              <h4>标志词</h4>
              <div className="tagWrap">{(p.markers || []).map(function (m, i) { return <span className="freqTag" key={i}>{m}</span>; })}</div>
            </div>

            <div className="patternSection">
              <h4>判别规则</h4>
              <ol className="ruleList">{(p.rules || []).map(function (r, i) { return <li key={i}>{r}</li>; })}</ol>
            </div>

            <div className="patternSection">
              <h4>带出处与翻译的例句</h4>
              <div className="exampleList">
                {(p.examples || []).map(function (ex, i) {
                  const u = patternUnit(p, ex);
                  return (
                    <ExampleCard
                      key={p.id + '#' + i}
                      unit={u}
                      example={ex}
                      reveal
                      badge={'例 ' + (i + 1)}
                      onOpenSource={function (title) { app.openSource(title); }}
                    />
                  );
                })}
              </div>
            </div>

            {p.structures && p.structures.length ? (
              <div className="patternSection structSection">
                <h4>固定结构速查（{p.structures.length} 条）</h4>
                <p className="structHint">按功能分组：认出格式就能定译法，格式里的「之 / 是」多为提宾标志，不译。</p>
                {groupStructures(p.structures, openStructures).map(function (g) {
                  return (
                    <div className="structGroup" key={g.name}>
                      <div className="structGroupHead">{g.name}<span>{g.total} 条</span></div>
                      <ul className="structList">
                        {g.list.map(function (s) {
                          return (
                            <li className="structItem" key={s.form}>
                              <div className="structTop">
                                <span className="structForm">{s.form}</span>
                                <span className="structMeaning">{s.meaning}</span>
                              </div>
                              <p className="structEg">{s.example}<i>——{s.source}</i></p>
                              <p className="structTr">{s.translation}</p>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
                <button className="smallBtn structToggle" onClick={function () { setOpenStructures(!openStructures); }}>
                  <Icon name={openStructures ? 'close' : 'arrow'} size={13} /> {openStructures ? '收起固定结构' : '展开全部 ' + p.structures.length + ' 条'}
                </button>
              </div>
            ) : null}

            <div className="patternSection examTips">
              <h4><Icon name="flag" size={14} /> 考场提示</h4>
              <p className="points">{p.examTips}</p>
            </div>
            {related.length ? (
              <div className="patternSection">
                <h4>反向跳转：关联词条（{related.length}）</h4>
                <div className="tagWrap">
                  {related.map(function (w) {
                    return <button className="patternTag" key={w.id} onClick={function () { app.openDetail(w.id); }}>{w.char} · {w.category} <Icon name="arrow" size={13} /></button>;
                  })}
                </div>
              </div>
            ) : null}
          </article>
        );
      }) : <EmptyState kind="pattern" title="该分类下暂无句式" onAction={function () { setCategory('全部'); }} />}
        </React.Fragment>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * 我的页：进度 / 连续天数 / 设置 / 数据备份恢复 / 重置
 * ------------------------------------------------------------------ */
export function MePage() {
  const app = useApp();
  const [backupText, setBackupText] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const [showReleaseNotes, setShowReleaseNotes] = useState(false);
  const [showWeekly, setShowWeekly] = useState(false);
  const [weeklyCopied, setWeeklyCopied] = useState(false);
  const [migratedTip, setMigratedTip] = useState(false);

  useEffect(function () {
    try { setMigratedTip(window.localStorage.getItem('byy_data_migrated') === '1'); } catch (e) { /* 忽略 */ }
  }, []);

  // 版本更新控制器由 App 根组件提供：check 只查询，applyUpdate 需用户手动点击。
  const update = app.update || {};
  const apkInfo = update.apk || null;
  const releaseDate = update.manifest && update.manifest.releaseDate
    ? update.manifest.releaseDate : '2026-11-08';
  const minSdk = apkInfo && apkInfo.minSdk ? apkInfo.minSdk : 21;
  const androidLabel = minSdk >= 21 ? '5.0' : String(minSdk);
  const apkSizeMb = apkInfo && apkInfo.apkSize
    ? (Math.round(apkInfo.apkSize / 1048576 * 10) / 10).toFixed(1) : '—';

  const shiStat = categoryCount('实词', app.words);
  const xuStat = categoryCount('虚词', app.words);
  const totalSenses = app.index.allSenses.length;
  const masteredCount = Object.keys(app.mastered).filter(function (k) { return !!app.mastered[k]; }).length;
  const practicedCount = Object.keys(app.progress).length;
  const wrongCount = Array.isArray(app.wrongItems) ? app.wrongItems.length : 0;
  const streak = computeStreak(app.studyLog);
  const today = dateKey(Date.now());
  const todayCount = (Array.isArray(app.studyLog) ? app.studyLog : []).filter(function (e) { return e.date === today; }).length;
  const studiedDates = new Set((Array.isArray(app.studyLog) ? app.studyLog : []).map(function (e) { return e.date; }));
  const fr7 = forgettingRate(app.studyLog, 7, Date.now());
  const fr30 = forgettingRate(app.studyLog, 30, Date.now());
  // 课文默写记录（按篇目最近一次成绩，存 localStorage）——只读展示，不参与掌握度统计
  const dictRecords = loadDictationRecords();
  const dictIds = Object.keys(dictRecords);
  const dictOk = dictIds.reduce(function (n, id) { return n + Number(dictRecords[id].ok || 0); }, 0);
  const dictTotal = dictIds.reduce(function (n, id) { return n + Number(dictRecords[id].total || 0); }, 0);
  const dictRate = dictTotal > 0 ? Math.round(dictOk / dictTotal * 100) : 0;
  const report = useMemo(function () {
    return weeklyReport({
      index: app.index, words: app.words, progress: app.progress,
      mastered: app.mastered, studyLog: app.studyLog, wrongItems: app.wrongItems
    }, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.index, app.words, app.progress, app.mastered, app.studyLog, app.wrongItems]);

  /** 掌握度只按「实词 / 虚词」两大板块统计（词内全部义译掌握才算该词掌握）。 */
  const catStats = useMemo(function () {
    return {
      实词: masteryStats(wordsInCategory('实词', app.words), app.progress, app.mastered, app.index),
      虚词: masteryStats(wordsInCategory('虚词', app.words), app.progress, app.mastered, app.index)
    };
  }, [app.words, app.progress, app.mastered, app.index]);

  const calendarDays = useMemo(function () {
    const out = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setTime(base.getTime() - 27 * 86400000);
    for (let i = 0; i < 28; i += 1) {
      const ts = base.getTime();
      out.push({ ts: ts, key: dateKey(ts), day: new Date(ts).getDate(), today: dateKey(ts) === today });
      base.setTime(base.getTime() + 86400000);
    }
    return out;
  }, [today]);

  // 易错字 Top 榜（v1.25）：从作答日志聚合「两问没拿满分」的作答，按字统计出错次数
  const wrongChars = useMemo(function () {
    return topWrongChars(app.studyLog, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.studyLog]);

  function exportBackup() {
    const payload = {
      app: 'wenyan_recite',
      version: 1,
      exportedAt: Date.now(),
      progress: app.progress,
      settings: app.settings,
      practiceMode: app.practiceMode,
      studyLog: app.studyLog,
      studyWordsLog: app.studyWordsLog,
      wrongItems: app.wrongItems,
      mastered: app.mastered,
      srs: app.srs
    };
    setBackupText(JSON.stringify(payload, null, 2));
    appTip('已生成纯文本 JSON 备份，可复制到别处保存', '数据备份');
  }

  function restoreBackup() {
    try {
      const data = JSON.parse(backupText);
      if (!data || data.app !== 'wenyan_recite') {
        appTip(ERROR_TEXT.backupInvalid, '数据恢复');
        return;
      }
      if (data.progress && typeof data.progress === 'object') app.setProgress(data.progress);
      if (data.settings && typeof data.settings === 'object') app.setSettings(Object.assign({}, DEFAULT_SETTINGS, data.settings));
      if (typeof data.practiceMode === 'string') app.setPracticeMode(data.practiceMode);
      if (Array.isArray(data.studyLog)) app.setStudyLog(data.studyLog);
      if (Array.isArray(data.studyWordsLog)) app.setStudyWordsLog(data.studyWordsLog);
      if (Array.isArray(data.wrongItems)) app.setWrongItems(data.wrongItems);
      if (data.mastered && typeof data.mastered === 'object') app.setMastered(data.mastered);
      if (data.srs && typeof data.srs === 'object') app.setSrs(data.srs);
      appTip('备份已恢复，设置与进度已更新', '数据恢复');
    } catch (e) {
      appTip(ERROR_TEXT.backupBroken, '数据恢复');
    }
  }

  function resetAll() {
    app.askConfirm('重置全部数据', '将清空进度、错词本与设置，恢复到首次安装状态。此操作不可撤销。', function () {
      clearAllKeys();
      app.setProgress({});
      app.setSettings(Object.assign({}, DEFAULT_SETTINGS));
      app.setPracticeMode('context-sense');
      app.setStudyLog([]);
      app.setStudyWordsLog([]);
      app.setWrongItems([]);
      app.setMastered({});
      app.setSrs({});
      app.setNav({ detailWordId: null, patternFocusId: null, sourceFocus: null, reviewUnits: null, libraryChapterId: null });
      appTip('全部数据已重置', '数据重置');
    });
  }

  return (
    <section className="panel mePage">
      {migratedTip ? (
        <div className="pageTip inlineTip" role="status">
          <Icon name="info" size={16} />
          <span>{TIP_COPY.backupMigrated}</span>
          <button className="tipLink" onClick={exportBackup}>导出备份</button>
          <button className="tipClose" aria-label="关闭提示" onClick={function () {
            setMigratedTip(false);
            try { window.localStorage.removeItem('byy_data_migrated'); } catch (e) { /* 忽略 */ }
          }}><Icon name="close" size={14} /></button>
        </div>
      ) : null}
      <div className="meHeader">
        <div className="meAvatar">雁</div>
        <div className="meInfo">
          <h2>背文雁</h2>
          <div className="meStats">
            <span className="streakBadge">连续 {streak} 天</span>
            <span>今日 {todayCount} 题</span>
          </div>
        </div>
      </div>

      <ProgressBar
        current={catStats.实词.done}
        total={catStats.实词.total}
        label="实词掌握"
        extra={'练过 ' + catStats.实词.touched + ' 词 · 词内义译全对才算掌握'}
      />
      <ProgressBar
        current={catStats.虚词.done}
        total={catStats.虚词.total}
        label="虚词掌握"
        extra={'练过 ' + catStats.虚词.touched + ' 词'}
      />

      {/* 每日任务 · 温习
          原型取自背群英「温习入口」：错词本专项温习 + 最近练习词条 WordCard 复用（点进词条详情温习）。
          结合语文优化：温习「做过的题」按「例句 + 义项」复用背诵流程重做（先判成分再定义译），
          配合艾宾浩斯到期排期；错题汇编为「错词本」可在背诵页与实词 / 虚词并列选择。 */}
      <div className="settingsGroup dailyTaskGroup">
        <h3>每日任务 · 温习</h3>
        {(() => {
          const tasks = dailyTasks(app.studyLog, app.srs, app.index, Date.now(), !!app.settings.srsOn);
          // 最近练习过的词条（按倒序去重），供 WordCard 复用进详情温习
          const recentUnits = buildReviewUnits(app.studyLog, app.index, 8);
          const seen = new Set();
          const recentWords = [];
          recentUnits.forEach(function (u) {
            if (!u || seen.has(u.wordId)) return;
            seen.add(u.wordId);
            const w = app.index.wordById[u.wordId];
            if (w) recentWords.push(w);
          });
          return (
            <React.Fragment>
              <ProgressBar
                current={tasks.todayDone}
                total={Math.max(tasks.total, 1)}
                label="今日进度"
                extra={tasks.dueReview > 0 ? tasks.dueReview + ' 句到期温习' : (tasks.newLearn > 0 ? '推荐学 ' + tasks.newLearn + ' 个新词' : '今日已完成')}
              />
              {tasks.dueReview > 0 ? (
                <p className="hintTip">艾宾浩斯记忆法已开启：有 {tasks.dueReview} 句到期需要温习，优先温习到期内容。</p>
              ) : (
                <p className="hintTip">暂无到期温习内容，可以背新词或温习做过的题。{app.settings.srsOn ? '' : '开启艾宾浩斯记忆法后，每日任务会自动安排温习。'}</p>
              )}
              <div className="dailyTaskActions">
                <button className="navBtn" onClick={function () {
                  const units = buildReviewUnits(app.studyLog, app.index);
                  if (!units.length) { appTip('尚未作答，请先完成若干题后再来温习', '温习'); return; }
                  app.startReview(units);
                }}><Icon name="refresh" size={14} /> 温习做过的题</button>
                <button className="navBtn" onClick={function () {
                  app.setNav({ learnCategory: '错词' });
                  app.setTab('learn');
                }}><Icon name="flag" size={14} /> 错词本 · 专项温习</button>
                <button className="navBtn" onClick={function () { app.setTab('learn'); }}><Icon name="learn" size={14} /> 背诵新词</button>
              </div>
              {recentWords.length ? (
                <div className="reviewRecentWords">
                  <p className="hintTip">最近练习词条 · 点开进详情温习（用法选项 / 成分 / 义译 / 掌握程度）：</p>
                  <div className="list">
                    {recentWords.slice(0, 3).map(function (w) {
                      return <WordCard key={w.id} word={w} onClick={function () { app.openDetail(w.id); }} />;
                    })}
                  </div>
                </div>
              ) : <p className="hintTip">还没有练习记录，去背几题后，这里会列出最近练过的词条供温习。</p>}
            </React.Fragment>
          );
        })()}
      </div>

      <div className="todayProgress">
        <h3>学习概览（以高考为目标）</h3>
        <p className="muted">本库共 {app.words.length} 个文言词（高考必考实词 {shiStat.staple} + 必考虚词 {xuStat.staple}，另收 {shiStat.extra + xuStat.extra} 个高频补充），{totalSenses} 个义译、{app.index.allUnits.length} 条例句、{syntaxPatterns.length} 类特殊句式。掌握按「词」统计：一个词的全部义译都掌握才算这个词掌握。</p>
        <p className="muted">自动掌握：某个义译的全部例句都答对过（答错会撤掉该句标记）；也可以在任何词条或答题解析里手动标记。</p>
        <p className="muted">已标注 {words.filter(function (w) { return polyphoneOf(w.char); }).length} 个高考多音字（一音一义）、{words.filter(function (w) { return w.ancientModern && w.ancientModern.has; }).length} 个古今异义字、{words.filter(function (w) { return w.flexUsage && w.flexUsage.has; }).length} 个词类活用字。</p>
        <p className="muted">课文默写：{dictIds.length ? '已默写 ' + dictIds.length + ' 篇，各篇最近一组合计 ' + dictOk + ' / ' + dictTotal + ' 句一次默对（' + dictRate + '%）。' : '尚未默写过课文，可在「课文」页任选篇目点「默写本篇」开始。'}</p>
        <div className="meStatGrid">
          <div><b>{catStats.实词.done + catStats.虚词.done}</b><span>已掌握词</span></div>
          <div><b>{report.masteredSenses}</b><span>已掌握义项</span></div>
          <div><b>{wrongCount}</b><span>错题</span></div>
          <div><b>{fr7.reviews}</b><span>近 7 天温习</span></div>
          <div><b>{fr7.rate}%</b><span>近 7 天遗忘率</span></div>
          <div><b>{streak}</b><span>连续天数</span></div>
        </div>
        <p className="muted">
          遗忘率口径：近 7 天未按「成分 + 义译」两问全对作答占比（{fr7.forgot}/{fr7.total} 题）；近 30 天为 {fr30.rate}%（{fr30.forgot}/{fr30.total} 题）。
          高频错误知识类型：{report.topKnowledgeTypes.length ? report.topKnowledgeTypes.join('、') : '暂无'}。
        </p>
      </div>

      <div className="settingsGroup weeklyCard">
        <SettingsRow
          label="本地学习周报（近 7 天）"
          desc="掌握词数、义项掌握数、新增错词、温习次数、遗忘率与高频错误知识类型，全部在本机生成。"
        >
          <button className="navBtn byy-tap" onClick={function () { setShowWeekly(!showWeekly); }}>
            {showWeekly ? '收起' : '查看周报'}
          </button>
        </SettingsRow>
        {showWeekly ? (
          <div className="weeklyBody">
            <pre className="weeklyText">{weeklyReportText(report)}</pre>
            <div className="importActions">
              <button className="navBtn byy-tap" onClick={function () {
                const text = weeklyReportText(report);
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(text).then(function () {
                    setWeeklyCopied(true);
                    appTip('周报已复制到剪贴板，可自行粘贴分享', '周报', 1800);
                  }).catch(function () { setBackupText(text); });
                } else {
                  setBackupText(text);
                  appTip('已生成周报文本，可在下方备份框中复制', '周报', 1800);
                }
              }}>复制周报文本</button>
              <button className="navBtn byy-tap" onClick={function () { setShowWeekly(false); setWeeklyCopied(false); }}>收起</button>
            </div>
            {weeklyCopied ? <p className="hintTip">已复制，纯本地操作，不上传任何数据。</p> : null}
          </div>
        ) : null}
      </div>

      <div className="calendarSection">
        <h3>最近 28 天打卡</h3>
        <div className="calendarGrid">
          {calendarDays.map(function (d) {
            return <div key={d.key} className={'calDay' + (studiedDates.has(d.key) ? ' calStudied' : '') + (d.today ? ' calToday' : '')}>{d.day}</div>;
          })}
        </div>
      </div>

      {wrongChars.length ? (
        <div className="calendarSection wrongCharsCard">
          <h3>易错字 Top（按答错次数）</h3>
          <p className="muted">从最近的作答记录里统计「成分 + 义译」两问没拿满分的字，点一下直接打开词条温习。</p>
          <div className="wrongCharChips">
            {wrongChars.map(function (c) {
              return (
                <button key={c.wordId} className="wrongCharChip" onClick={function () { app.openDetail(c.wordId); }}>
                  <b>{c.char}</b><span>错 {c.n} 次</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <h3 className="sectionTitle">设置</h3>
      <p className="hintTip">
        常用开关（自动下一题、自动标记掌握、隐藏已掌握、难度、作答方式、音量键翻题）做成两列彩色磁贴排在「背诵」页上，带图标和当前状态、点整块就切换，开与关用颜色区分，题目和选项打开就能看到；例句范围、出题顺序、记忆法、间隔滚轮、答题音效，以及「答后展开词条全文」等低频项收在背诵页的「更多设置」里。这里不再重复一份，只留全 App 通用的显示设置。
      </p>
      <div className="settingsGroup">
        <SettingsRow label="主题配色" desc="深色 / 护眼由全局 --byy-* 变量覆盖，护眼用豆沙绿底 + 墨绿主色。">
          <Segmented
            options={[
              { value: 'light', label: '浅色' },
              { value: 'dark', label: '深色' },
              { value: 'eye', label: '护眼' }
            ]}
            value={app.settings.theme === 'eye' ? 'eye' : (app.settings.theme === 'dark' ? 'dark' : 'light')}
            onChange={function (v) { app.setSettings({ theme: v }); }}
          />
        </SettingsRow>
        <SettingsRow label="字号大小" desc={'当前 ' + Math.round(Number(app.settings.fontScale || 1) * 100) + '%（小 90% / 中 100% / 大 115%）'}>
          <input
            className="fontSlider"
            type="range"
            min="0.9"
            max="1.15"
            step="0.05"
            value={Number(app.settings.fontScale || 1)}
            aria-label="字号大小"
            onChange={function (e) {
              const v = Number(e.target.value);
              app.setSettings({ fontScale: v });
              document.documentElement.style.setProperty('--byy-font-scale', String(v));
              try { window.localStorage.setItem('byy_font_scale', String(v)); } catch (err) { /* 忽略 */ }
            }}
          />
        </SettingsRow>
        <div className="fontScalePresets">
          {[{ v: 0.9, l: '小' }, { v: 1, l: '中' }, { v: 1.15, l: '大' }].map(function (o) {
            return (
              <button key={o.v} className={'smallBtn byy-tap' + (Math.abs(Number(app.settings.fontScale || 1) - o.v) < 0.02 ? ' on' : '')}
                onClick={function () {
                  app.setSettings({ fontScale: o.v });
                  document.documentElement.style.setProperty('--byy-font-scale', String(o.v));
                  try { window.localStorage.setItem('byy_font_scale', String(o.v)); } catch (err) { /* 忽略 */ }
                }}>{o.l}</button>
            );
          })}
        </div>
        <SettingsRow label="打开软件时提示新版本" desc="关闭后静默检查仍进行，仅不弹出开屏提示。">
          <button className={'quickToggleBtn byy-tap' + (app.settings.splashUpdate !== false ? ' active' : '')}
            aria-pressed={app.settings.splashUpdate !== false}
            onClick={function () { app.setSettings({ splashUpdate: app.settings.splashUpdate === false }); }}>
            {app.settings.splashUpdate !== false ? '开' : '关'}
          </button>
        </SettingsRow>
        {Number(app.settings.skipUpdateCode) > 0 ? (
          <div className="settingsSwitchRow">
            <span>已跳过版本 {app.settings.skipUpdateCode}</span>
            <button className="quickToggleBtn" onClick={function () { app.setSettings({ skipUpdateCode: 0 }); }}>恢复提示</button>
          </div>
        ) : null}
      </div>

      <div className="settingsGroup">
        <h3>数据备份 / 恢复（纯文本 JSON，本地操作）</h3>
        <p className="hintTip">进度、错词本、设置与学习记录会自动双份保存，并生成全量快照：软件版另存到 App 私有文件，网页版另存到浏览器本地库。升级或清理存储后打开会自动恢复，通常不需要手动导出；跨设备迁移时请使用下方文本备份。</p>
        <div className="importActions">
          <button className="navBtn" onClick={exportBackup}>导出为文本</button>
          <button className="navBtn" onClick={restoreBackup}>从文本恢复</button>
        </div>
        <textarea value={backupText} onChange={function (e) { setBackupText(e.target.value); }} placeholder="点击「导出为文本」生成备份；或把备份 JSON 粘贴到这里再点「从文本恢复」。" />
      </div>

      <div className="settingsGroup updateGroup">
        <h3>版本更新</h3>
        <div className="updateVersionRow">
          <span className="versionBadge">v{APP_VERSION}</span>
          <span className="versionBadge">versionCode {APP_VERSION_CODE}</span>
          <span className="versionBadge">{PACKAGE_NAME}</span>
        </div>
        <p className="updateMetaLine">发布日期 {releaseDate} · 最低 Android {androidLabel}+ · 检查只查询版本清单，不会自动更新</p>
        <div className="updateActions">
          <button
            className="primary"
            disabled={!!update.checking}
            onClick={function () {
              setDismissed(false);
              if (update.check) update.check(false);
            }}
          >
            <Icon name="refresh" size={15} /> {update.checking ? '检查中…' : '检查更新'}
          </button>
          <button className="navBtn" onClick={function () { setShowReleaseNotes(!showReleaseNotes); }}>
            {showReleaseNotes ? '收起更新日志' : '更新日志'}
          </button>
        </div>

        {showReleaseNotes ? (
          <div className="releaseNotes">
            <p className="releaseNotesHint">只记录功能变化，方便查看每个版本改了什么。</p>
            {RELEASE_NOTES.map(function (rel) {
              return (
                <div className="releaseItem" key={rel.version}>
                  <h4>{rel.version}</h4>
                  {rel.items.map(function (line, i) {
                    return <div className="releaseLine" key={i}>{line}</div>;
                  })}
                </div>
              );
            })}
          </div>
        ) : null}

        <div className={'updateCard' + (update.status === 'available' ? ' updateCardNew' : '')}>
          <div className="updateCardHead">
            <span className="ic"><Icon name="info" size={16} /></span>
            {update.status === 'available' ? '有可用更新' : (update.message || '尚未检查更新')}
          </div>
          {update.status === 'failed' && !update.checking ? (
            <ErrorState kind="update" desc={update.message || ERROR_TEXT.manifestInvalid}
              onRetry={update.check} />
          ) : null}
          {apkInfo && apkInfo.hasUpdate && !dismissed ? (
            <div className="updateCardBody">
              <p className="updateNewVersion">发现新版本 v{apkInfo.version}</p>
              <div className="updateLog">
                {String(apkInfo.changelog || '')
                  .split('\n')
                  .filter(function (line) { return line.trim().length > 0; })
                  .map(function (line, i) {
                    return <div className="updateLogLine" key={i}>{line}</div>;
                  })}
              </div>
              <p className="updateMeta">新包约 {apkSizeMb} MB · Android {androidLabel}+</p>
              {apkInfo.usable === false ? (
                <p className="hintTip">{ERROR_TEXT.notReady}</p>
              ) : null}
              <div className="updateBtns">
                <button
                  className="primary"
                  disabled={!!update.applying || update.downloadStatus === 'downloading' || update.downloadStatus === 'verifying'}
                  onClick={function () { if (update.applyUpdate) update.applyUpdate(); }}
                >
                  {update.downloadStatus === 'downloading'
                    ? '下载中 ' + (update.downloadProgress || 0) + '%'
                    : (update.downloadStatus === 'verifying'
                      ? '正在校验安装包…'
                      : (update.apkCached || update.downloadStatus === 'installing_back'
                        ? '打开安装界面'
                        : (update.inAppSupported ? '下载并更新' : (update.applying ? '更新中…' : '立即更新'))))}
                </button>
                <button className="navBtn" onClick={function () { setDismissed(true); }}>暂不更新</button>
              </div>
              {update.downloadStatus === 'downloading' || update.downloadStatus === 'verifying' ? (
                <div className="apkProgress" role="progressbar" aria-valuenow={update.downloadProgress || 0}>
                  <div className="apkProgressFill" style={{ width: (update.downloadProgress || 0) + '%' }} />
                  <span className="apkProgressText">{update.downloadStatus === 'verifying' ? '校验中' : (update.downloadProgress || 0) + '%'}</span>
                </div>
              ) : null}
              {update.downloadStatus === 'installing' ? (
                <p className="hintTip">校验通过，正在打开安装界面… 若退出安装，返回后可直接重新打开，无需重新下载。</p>
              ) : null}
              {update.downloadStatus === 'installing_back' ? (
                <p className="hintTip">安装包已下载并校验完成，已保留在软件内；点「打开安装界面」即可继续安装，不会重新下载。</p>
              ) : null}
              {update.apkCached && update.downloadStatus !== 'installing_back' && update.downloadStatus !== 'installing' ? (
                <p className="hintTip">安装包已就绪，点「打开安装界面」直接安装，无需重新下载。</p>
              ) : null}
              {update.downloadStatus === 'verify_failed' ? (
                <p className="hintTip">
                  {ERROR_TEXT.verifyFailed}
                  <button className="linkBtn" onClick={function () { if (update.applyUpdate) update.applyUpdate(); }}>重试</button>
                  <button className="linkBtn" onClick={function () { if (update.goDownload) update.goDownload(); }}>官网</button>
                </p>
              ) : null}
              {update.downloadStatus === 'error' ? (
                <p className="hintTip">
                  {ERROR_TEXT.downloadFailed.split('，')[0]}，可<button className="linkBtn" onClick={function () { if (update.applyUpdate) update.applyUpdate(); }}>重试</button>
                  或<button className="linkBtn" onClick={function () { if (update.goDownload) update.goDownload(); }}>前往下载页</button>手动获取。
                </p>
              ) : null}
              {update.applyResult === 'download' ? (
                <p className="hintTip">已打开下载页，请在浏览器里完成下载与安装。</p>
              ) : null}
              <p className="hintTip">
                安卓版点「下载并更新」会在软件内直接下载并校验安装包，下载完自动跳到安装界面，点一次「安装」即可，不用再开浏览器；若退出安装，已下载的安装包会保留，返回后点「打开安装界面」即可继续，不会重新下载。网页版直接换成新页面。进度、错词本与设置会自动保留。
              </p>
            </div>
          ) : null}
        </div>
        <p className="hintTip">
          检查与更新都需要联网；失败时不会影响背诵、词库、错词本和学习进度，这些离线照常使用。
        </p>
      </div>

      <div className="settingsGroup siteEntryGroup">
        <h3>官网与网页版</h3>
        <p className="hintTip">官网可查更新日志、下载安装包；网页版无需安装，打开即可背诵。</p>
        <div className="updateActions siteEntryActions">
          <button className="navBtn" onClick={function () { openExternal(SITE_URL); }}>
            <Icon name="globe" size={15} /> 打开官网
          </button>
          <button className="navBtn" onClick={function () { openExternal(WEB_APP_URL); }}>
            <Icon name="link" size={15} /> 打开网页版
          </button>
        </div>
        <p className="hintTip">
          还可查看<button className="linkBtn" onClick={function () { openExternal(PRIVACY_URL); }}>隐私说明</button>；网址固定，不随版本变化。
        </p>
      </div>

      <div className="settingsGroup resetSection">
        <h3>数据重置</h3>
        <button className="dangerGhost fullWidth" onClick={resetAll}><Icon name="trash" size={14} /> 清空全部本地数据</button>
      </div>

      <div className="settingsInfo">
        <p>v{APP_VERSION} · 背文雁 · 纯前端单文件，核心功能完全离线；检查更新仅访问本站版本清单。</p>
        <p>版本说明：本版内置 {app.words.length} 词 / {totalSenses} 义项 / {app.index.allUnits.length} 条例句 / {syntaxPatterns.length} 类句式 / {app.texts.length} 篇课内文言文 / {app.sources.length} 条来源；例句可按「课内 / 高考真题 / 课外」分范围练习。</p>
        <p>包名 {PACKAGE_NAME} · 权限仅 INTERNET · 改包名不迁移旧进度，请用「数据备份 / 恢复」自行迁移。</p>
      </div>
    </section>
  );
}
