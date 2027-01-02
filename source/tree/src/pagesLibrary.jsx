/**
 * 词库页 / 词条详情 / 错词本 / 课内文言文页。
 *
 * 词库：实词库 / 虚词库 两个子库 -> 库内按词性筛选（也可再按词性分组浏览）-> 词条详情。
 * 错词本：按「义项」维度收录与温习，错题记录 (wordId + senseId + exampleId)。
 * 课内文言文：整篇原文 + 逐字考点标注（实词 / 虚词可切换），点字看义项与高考考点。
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  appTip, categoryCount, CROSS_CATEGORY, dateKey, EXTRA_WORDS, knowledgeTypesOf, loadJSON,
  matchTextUnit, nextReviewLabel, polyphoneOf, posGroups, relatedOf, saveJSON, senseMastery,
  senseUnitsOf, shortModern, sortedSenses, texts, useApp, wordInCategory, WRONG_TYPES, wrongTypeOf
} from './core.js';
import {
  AnswerBox, ChipRow, EmptyState, ExampleCard, Icon, KnowledgeTags, PageTip, Segmented, Tag, WordCard
} from './ui.jsx';
import { DictationView } from './pagesDictation.jsx';
import { loadDictationRecords } from './dictation.js';

const RECENT_KEY = 'byy_recent_words';
const WRONG_FILTER_KEY = 'byy_wrong_filter';
const WRONG_SORTS = [
  { value: 'count', label: '错误最多' },
  { value: 'recent', label: '最近错误' },
  { value: 'source', label: '按篇目' }
];

function recentWords() {
  try {
    const arr = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 20) : [];
  } catch (e) { return []; }
}
function rememberWord(id) {
  if (!id) return;
  const next = [id].concat(recentWords().filter(function (x) { return x !== id; })).slice(0, 20);
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch (e) { /* 忽略 */ }
}
function loadWrongFilter() {
  const dflt = { filter: '全部', sort: 'recent' };
  try {
    const v = JSON.parse(window.localStorage.getItem(WRONG_FILTER_KEY) || 'null');
    return v && typeof v === 'object' ? Object.assign({}, dflt, v) : dflt;
  } catch (e) { return dflt; }
}
function saveWrongFilter(v) {
  try { window.localStorage.setItem(WRONG_FILTER_KEY, JSON.stringify(v)); } catch (e) { /* 忽略 */ }
}

/** 错词搜索：字 / 例句 / 义译 / 词条释义 / 篇目 / 译文都能命中，不再只认字与例句。 */
function wrongRowMatches(unit, query) {
  const q = String(query || '').trim();
  if (!q) return true;
  if (!unit) return false;
  const ex = unit.example || {};
  const sense = unit.sense || {};
  const hay = [
    unit.word && unit.word.char, sense.gloss, sense.modern,
    ex.text, ex.source, ex.translation, ex.wordTranslation
  ].join(' ');
  return hay.indexOf(q) >= 0;
}

/* ------------------------------------------------------------------ *
 * 错词记录按词归拢：词库「错词本」板块与底部「错词本」Tab 共用同一口径
 * ------------------------------------------------------------------ */
function groupWrongItems(items, index) {
  const map = new Map();
  (Array.isArray(items) ? items : []).forEach(function (it) {
    const unit = index.exampleById[it.exampleId];
    if (!unit) return;
    if (!map.has(it.wordId)) map.set(it.wordId, { wordId: it.wordId, word: unit.word, items: [] });
    map.get(it.wordId).items.push({ record: it, unit: unit });
  });
  return Array.from(map.values());
}

/** 错词本筛选与排序控件（状态持久化到 byy_wrong_filter）。 */
function WrongFilterBar(props) {
  return (
    <div className="wrongFilterBar">
      <ChipRow
        items={WRONG_TYPES.map(function (t) { return { value: t, label: t }; })}
        value={props.filter}
        onChange={props.onFilter}
      />
      <Segmented options={WRONG_SORTS} value={props.sort} onChange={props.onSort} />
    </div>
  );
}

/** 按知识类型 / 掌握状态筛选错题行并排序，返回可重测的练习单元数组。 */
function selectWrongRows(items, index, mastered, filter, sort) {
  const rows = [];
  (Array.isArray(items) ? items : []).forEach(function (it) {
    const unit = index.exampleById[it.exampleId];
    if (!unit) return;
    const type = wrongTypeOf(it, unit);
    const isMastered = !!mastered[it.senseId];
    if (filter === '未掌握' && isMastered) return;
    if (filter === '已掌握' && !isMastered) return;
    if (filter !== '全部' && filter !== '未掌握' && filter !== '已掌握' && type !== filter) return;
    rows.push({ record: it, unit: unit, type: type, isMastered: isMastered });
  });
  const sorted = rows.slice().sort(function (a, b) {
    if (sort === 'count') {
      const d = Number(b.record.wrongCount || 0) - Number(a.record.wrongCount || 0);
      if (d) return d;
    } else if (sort === 'source') {
      const sa = String(a.unit.example && a.unit.example.source || '');
      const sb = String(b.unit.example && b.unit.example.source || '');
      const c = sa.localeCompare(sb, 'zh');
      if (c) return c;
    }
    return Number(b.record.ts || 0) - Number(a.record.ts || 0);
  });
  return sorted;
}

/**
 * 词库里的「错词本」板块（与实词库 / 虚词库并列）。
 * 内容口径与底部「错词本」一致：按词归拢、可查看解析 / 温习 / 移除；
 * 多一个「查看词条」直达词条详情，方便在词库里顺手查义项。
 */
function WrongLibraryView() {
  const app = useApp();
  const [expanded, setExpanded] = useState(null);
  const [query, setQuery] = useState('');
  const [wf, setWf] = useState(loadWrongFilter);
  const [pageSize, setPageSize] = useState(100);
  const items = Array.isArray(app.wrongItems) ? app.wrongItems : [];
  const groups = useMemo(function () { return groupWrongItems(items, app.index); }, [items, app.index]);
  const rows = useMemo(function () {
    return selectWrongRows(items, app.index, app.mastered, wf.filter, wf.sort);
  }, [items, app.index, app.mastered, wf.filter, wf.sort]);

  const filtered = useMemo(function () {
    const q = String(query || '').trim();
    if (!q) return groups;
    return groups.filter(function (g) {
      return g.items.some(function (row) { return wrongRowMatches(row.unit, q); });
    }).map(function (g) {
      return Object.assign({}, g, {
        items: g.items.filter(function (row) { return wrongRowMatches(row.unit, q); })
      });
    });
  }, [groups, query]);

  function patchWf(patch) {
    const next = Object.assign({}, wf, patch);
    setWf(next);
    saveWrongFilter(next);
  }
  function startReview(units) {
    const list = units.filter(Boolean);
    if (!list.length) { appTip('当前筛选下没有可温习的错题', '错词本'); return; }
    app.startReview(list);
  }
  // 分页加载：每次先渲染 100 条，条目多时不一次挂载 500 个卡片，避免长列表卡顿。
  const visibleKeys = new Set(rows.slice(0, pageSize).map(function (r) { return r.record.key; }));

  return (
    <div className="wrongLibraryView">
      <PageTip id="wrong" autoCloseMs={4000} />
      <div className="librarySubBar">
        <div className="searchInputWrap inline">
          <Icon name="search" size={16} />
          <input className="searchInput" value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="搜索字 / 例句 / 义译 / 篇目" />
        </div>
      </div>
      <WrongFilterBar filter={wf.filter} sort={wf.sort}
        onFilter={function (v) { patchWf({ filter: v }); }}
        onSort={function (v) { patchWf({ sort: v }); }} />
      <div className="errorActions">
        <button className="primary" onClick={function () {
          startReview(rows.map(function (r) { return r.unit; }));
        }}><Icon name="refresh" size={15} /> 错词重测（{rows.length} 条）</button>
        <button className="dangerGhost" onClick={function () {
          app.askConfirm('清空错词本', '将删除全部 ' + items.length + ' 条错题记录，此操作不可撤销。', function () {
            app.setWrongItems([]);
            appTip('错词本已清空', '错词本');
          });
        }}>清空</button>
      </div>

      {filtered.length ? filtered.map(function (g) {
        const groupRows = g.items.filter(function (r) {
          if (!visibleKeys.has(r.record.key)) return false;
          if (wf.filter === '未掌握' && app.mastered[r.unit.senseId]) return false;
          if (wf.filter === '已掌握' && !app.mastered[r.unit.senseId]) return false;
          if (wf.filter !== '全部' && wf.filter !== '未掌握' && wf.filter !== '已掌握'
            && wrongTypeOf(r.record, r.unit) !== wf.filter) return false;
          return true;
        });
        if (!groupRows.length) return null;
        return (
          <div className="errorSection" key={g.wordId}>
            <div className="errorSectionTitle">
              {g.word.char} <span className="muted">（{groupRows.length} 条）</span>
              <button className="smallBtn titleBtn" onClick={function () { app.openDetail(g.wordId); }}>查看词条</button>
              <button className="smallBtn titleBtn" onClick={function () { startReview(groupRows.map(function (r) { return r.unit; })); }}>温习这个词</button>
            </div>
            {groupRows.map(function (row) {
              const it = row.record;
              const u = row.unit;
              const isOpen = expanded === it.key;
              const stepLabel = it.wrongStep === 'Q1' ? '成分判断错' : (it.wrongStep === 'Q2' ? '义译理解错' : '手动收藏');
              return (
                <div className="wrongItem" key={it.key}>
                  <ExampleCard
                    unit={u}
                    reveal={isOpen}
                    badge={stepLabel}
                    footnote={'正确义译：' + u.sense.gloss + ' ｜ 错 ' + (it.wrongCount || 0) + ' 次 ｜ 最近 ' + (it.ts ? dateKey(it.ts) : '—') + ' ｜ ' + nextReviewLabel(it, Date.now())}
                    onOpenSource={function (title) { app.openSource(title); }}
                    extra={
                      <React.Fragment>
                        <Tag tone="type">{wrongTypeOf(it, u)}</Tag>
                        <button className="smallBtn" onClick={function () { setExpanded(isOpen ? null : it.key); }}>{isOpen ? '收起解析' : '查看解析'}</button>
                        <button className="smallBtn" onClick={function () { startReview([u]); }}>温习这条</button>
                        <button className="smallBtn dangerGhost" onClick={function () {
                          app.setWrongItems(function (list) { return list.filter(function (x) { return x.key !== it.key; }); });
                        }}><Icon name="trash" size={13} /> 移除</button>
                      </React.Fragment>
                    }
                  />
                  {isOpen ? <AnswerBox word={g.word} sense={u.sense} example={u} patternIds={g.word.relatedPatterns} /> : null}
                </div>
              );
            })}
          </div>
        );
      }) : <EmptyState kind="wrong" onAction={function () { app.setTab('learn'); }} />}
      {rows.length > pageSize ? (
        <div className="wrongPageMore">
          <button className="navBtn byy-tap" onClick={function () { setPageSize(function (n) { return n + 100; }); }}>
            显示更多（已显示 {Math.min(pageSize, rows.length)} / {rows.length} 条）
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 词库页：实词库 / 虚词库 / 错词本三大板块并列，词性只作板块内的筛选条
 * ------------------------------------------------------------------ */
export function LibraryPage() {
  const app = useApp();
  const [libraryType, setLibraryType] = useState(function () {
    return app.nav.libraryType === '错词' ? '错词'
      : (app.nav.libraryType === '虚词' ? '虚词' : '实词');
  });
  const [pos, setPos] = useState('all');
  const [onlyMastered, setOnlyMastered] = useState(false);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(recentWords);
  const detailId = app.nav.detailWordId;

  // 搜索防抖 200ms：输入流畅，不逐字重算全库
  useEffect(function () {
    const timer = setTimeout(function () { setQuery(queryInput); }, 200);
    return function () { clearTimeout(timer); };
  }, [queryInput]);
  // 从词条详情返回时刷新「最近查看」chips（WordDetail 打开时写入 localStorage）
  useEffect(function () {
    setRecent(recentWords());
  }, [detailId]);

  const posList = useMemo(function () { return posGroups(libraryType); }, [libraryType]);

  const wordsInScope = useMemo(function () {
    let list = app.words.filter(function (w) { return wordInCategory(w, libraryType); });
    if (pos !== 'all') {
      list = list.filter(function (w) {
        const main = String(w.pos || '其他').split('/')[0].trim() || '其他';
        return main === pos;
      });
    }
    if (onlyMastered) {
      const ids = new Set(Object.keys(app.mastered).filter(function (k) { return !!app.mastered[k]; })
        .map(function (senseId) { return app.index.senseById[senseId]; })
        .filter(Boolean)
        .map(function (s) { return s.wordId; }));
      list = list.filter(function (w) { return ids.has(w.id); });
    }
    return list;
  }, [libraryType, pos, onlyMastered, app.words, app.mastered, app.index]);

  const filtered = useMemo(function () {
    const q = String(query || '').trim();
    if (!q) return wordsInScope;
    return wordsInScope.filter(function (w) {
      const sources = (w.senses || []).reduce(function (acc, s) {
        return acc.concat((s.examples || []).map(function (e) { return e.source || ''; }));
      }, []);
      const hay = [w.char, w.pinyin, w.pos, w.summary]
        .concat((w.senses || []).map(function (s) { return s.gloss + ' ' + s.modern; }))
        .concat(sources)
        .join(' ');
      return hay.indexOf(q) >= 0;
    });
  }, [wordsInScope, query]);

  const counts = useMemo(function () {
    return { 实词: categoryCount('实词', app.words), 虚词: categoryCount('虚词', app.words) };
  }, [app.words]);
  const wrongTotal = Array.isArray(app.wrongItems) ? app.wrongItems.length : 0;
  const recentWordList = useMemo(function () {
    return recent.map(function (id) { return app.index.wordById[id]; }).filter(Boolean).slice(0, 8);
  }, [recent, app.index]);

  if (detailId) return <WordDetail wordId={detailId} />;

  return (
    <section className="panel libraryPage">
      <div className="libraryHeader">
        <h2>词库</h2>
        <span className="muted">实词 {counts.实词.staple} 必考 · 虚词 {counts.虚词.staple} 必考 · 错词 {wrongTotal} 条</span>
      </div>

      <div className="libBoards">
        {['实词', '虚词', '错词'].map(function (c) {
          const isWrong = c === '错词';
          const n = isWrong ? wrongTotal : counts[c].staple;
          return (
            <button
              key={c}
              className={'libBoard ' + (isWrong ? 'wrong' : (c === '实词' ? 'shi' : 'xu')) + (libraryType === c ? ' on' : '')}
              onClick={function () { setLibraryType(c); setPos('all'); app.setNav({ libraryType: c }); }}
            >
              <span className="libBoardName">{isWrong ? '错词本' : c + '库'}</span>
              <b className="libBoardNum">{n}</b>
              <small className="libBoardNote">
                {isWrong ? (wrongTotal ? '答错自动收录' : '暂无错题')
                  : (c === '实词' ? '高考必考实词' : '高考必考虚词')
                    + (counts[c].extra ? ' · 另收 ' + counts[c].extra + ' 个高频补充' : '')}
              </small>
            </button>
          );
        })}
      </div>

      {libraryType === '错词' ? <WrongLibraryView /> : (
        <React.Fragment>
          <div className="posFilterBar">
            <span className="posFilterLabel">词性</span>
            <ChipRow
              items={[{ value: 'all', label: '全部' }].concat(posList.map(function (g) {
                return { value: g.pos, label: g.pos + ' ' + g.count };
              }))}
              value={pos}
              onChange={setPos}
            />
          </div>

          {recentWordList.length ? (
            <div className="recentChips" aria-label="最近查看">
              <span className="posFilterLabel">最近查看</span>
              {recentWordList.map(function (w) {
                return (
                  <button key={w.id} className="recentChip byy-tap" onClick={function () { app.openDetail(w.id); }}>
                    {w.char}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="librarySubBar">
            <div className="searchInputWrap inline">
              <Icon name="search" size={16} />
              <input className="searchInput" value={queryInput} onChange={function (e) { setQueryInput(e.target.value); }} placeholder="搜索单字 / 拼音 / 释义 / 篇目" />
            </div>
            <button className={'smallBtn byy-tap' + (onlyMastered ? ' on' : '')} onClick={function () { setOnlyMastered(!onlyMastered); }} title="只看有已掌握义项的词">
              已掌握
            </button>
          </div>

          {filtered.length ? (
            <div className="list">
              {filtered.map(function (w) {
                return <WordCard key={w.id} word={w} onClick={function () { app.openDetail(w.id); }} />;
              })}
            </div>
          ) : (
            <EmptyState kind="library" onAction={function () {
              setQueryInput(''); setQuery(''); setPos('all'); setOnlyMastered(false);
            }} />
          )}
        </React.Fragment>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * 词条详情：全部义译 + 每义多条例句（情景 / 背景 / 真题）+ 手动掌握 + 关联词
 * ------------------------------------------------------------------ */
export function WordDetail(props) {
  const app = useApp();
  const [openSense, setOpenSense] = useState(null);
  const [senseFilter, setSenseFilter] = useState('all');
  const [ktFilter, setKtFilter] = useState('全部');
  useEffect(function () {
    rememberWord(props.wordId);
    setOpenSense(null);
    setSenseFilter('all');
    setKtFilter('全部');
  }, [props.wordId]);
  const word = app.index.wordById[props.wordId];
  if (!word) return <EmptyState kind="library" onAction={app.closeDetail} />;

  const senses = sortedSenses(word, app.index)
    .map(function (s) { return app.index.senseById[s.id] || s; });
  const ktSet = new Set();
  (Array.isArray(word.senses) ? word.senses : []).forEach(function (s) {
    const full = app.index.senseById[s.id] || s;
    knowledgeTypesOf(word, full, app.index).forEach(function (t) { ktSet.add(t); });
  });
  const ktList = ['全部'].concat(Array.from(ktSet));
  const firstSrsUnit = senses.reduce(function (found, s) {
    if (found) return found;
    return senseUnitsOf(s.id, app.index).find(function (u) { return !!app.srs[u.unitId]; }) || null;
  }, null);
  const poly = polyphoneOf(word.char);
  const ancient = word.ancientModern && word.ancientModern.has ? (word.ancientModern.items || []) : [];
  const flex = word.flexUsage && word.flexUsage.has ? (word.flexUsage.items || []) : [];
  const related = relatedOf(word, app.index);
  const inTexts = (Array.isArray(app.texts) ? app.texts : []).filter(function (t) {
    return (t.paragraphs || []).join('').indexOf(word.char) >= 0;
  });
  const masteredCount = senses.filter(function (s) { return senseMastery(s.id, app.progress, app.mastered, app.index).mastered; }).length;
  // 部分掌握：至少有一条例句答对但未全部掌握的义项数
  const partialCount = senses.filter(function (s) {
    const m = senseMastery(s.id, app.progress, app.mastered, app.index);
    return !m.mastered && m.ok > 0;
  }).length;
  // 答题统计
  const totalAnswered = senses.reduce(function (n, s) {
    const p = app.progress[s.id];
    return n + Number(p && p.correct || 0) + Number(p && p.wrong || 0);
  }, 0);
  const totalCorrect = senses.reduce(function (n, s) {
    return n + Number(app.progress[s.id] && app.progress[s.id].correct || 0);
  }, 0);

  function toggleMastered(senseId) {
    if (app.mastered[senseId]) {
      app.setMastered(function (m) {
        const next = Object.assign({}, m);
        delete next[senseId];
        return next;
      });
      appTip('已取消掌握标记', '掌握');
    } else {
      app.setMastered(function (m) { return Object.assign({}, m, { [senseId]: true }); });
      appTip('已标记为掌握', '掌握');
    }
  }

  function openRelated(char) {
    const list = app.index.charToWords[char] || [];
    if (!list.length) { appTip('词库里还没有收录「' + char + '」', '关联词'); return; }
    app.openDetail(list[0].id);
  }

  return (
    <section className="panel detailPage">
      <div className="detailNav">
        <button className="smallBtn" onClick={function () { app.closeDetail(); }}><Icon name="prev" size={14} /> 返回词库</button>
        <span className="muted">{senses.length} 个义译</span>
      </div>

      <div className="wordDetailHead">
        <div className="wordDetailChar">{word.char}</div>
        <div>
          <div className="detailMetaRow">
            <h2>{word.char}</h2>
            <span className="freqTag">{word.pinyin}</span>
            <span className="posTag">{word.pos || word.category}</span>
            <span className="catTag">
              {CROSS_CATEGORY[word.char] ? word.category + '·兼' + CROSS_CATEGORY[word.char] : word.category}
              {EXTRA_WORDS.indexOf(word.char) >= 0 ? '·补充' : ''}
            </span>
            {poly ? <span className="polyTag">多音</span> : null}
            {ancient.length ? <span className="guTag">古今异义</span> : null}
            {flex.length ? <span className="flexTag">词类活用</span> : null}
          </div>
          <p className="muted">{senses.length} 个义译 · 已掌握 {masteredCount}/{senses.length}
            {firstSrsUnit ? ' · ' + nextReviewLabel(app.srs[firstSrsUnit.unitId], Date.now()) : ''}</p>
          <KnowledgeTags word={word} showMissing maxSources={3} />
          <div className="detailKnowledgeTypes">
            <span className="posFilterLabel">按知识类型筛选义项</span>
            <ChipRow items={ktList.map(function (t) { return { value: t, label: t }; })} value={ktFilter} onChange={setKtFilter} />
          </div>
        </div>
      </div>

      {word.examPoint ? <p className="examPointBox">{word.examPoint}</p> : null}

      {/* 掌握程度与答题情况 */}
      <div className="detailMasteryCard">
        <div className="masteryRow">
          <span className={'masteryBadge' + (masteredCount === senses.length ? ' full' : (masteredCount > 0 ? ' partial' : ''))}>
            {masteredCount === senses.length ? '完全掌握' : (masteredCount > 0 ? '部分掌握' : '未掌握')}
          </span>
          <span className="muted">{masteredCount}/{senses.length} 义项已掌握 · {partialCount} 义项部分掌握</span>
        </div>
        {totalAnswered > 0 ? (
          <p className="muted">已答 {totalAnswered} 次 · 正确 {totalCorrect} 次 · 正确率 {Math.round(totalCorrect * 100 / totalAnswered)}%</p>
        ) : null}
      </div>

      {/* 用法筛选：点哪个义项只看那个义项的例句 */}
      {senses.length > 1 ? (
        <div className="posFilterBar senseFilterBar">
          <span className="posFilterLabel">用法</span>
          <ChipRow
            items={[{ value: 'all', label: '全部' }].concat(senses.map(function (s, i) {
              const m = senseMastery(s.id, app.progress, app.mastered, app.index);
              return { value: s.id, label: (i + 1) + '. ' + s.gloss + (m.mastered ? ' ✓' : '') };
            }))}
            value={senseFilter}
            onChange={setSenseFilter}
          />
        </div>
      ) : null}

      <div className="senseList">
        {senses.filter(function (s) {
          return (senseFilter === 'all' || s.id === senseFilter)
            && (ktFilter === '全部' || knowledgeTypesOf(word, s, app.index).indexOf(ktFilter) >= 0);
        }).map(function (s, i) {
          const units = senseUnitsOf(s.id, app.index);
          const m = senseMastery(s.id, app.progress, app.mastered, app.index);
          const open = openSense === s.id;
          const shown = open ? units : units.slice(0, 2);
          return (
            <div className={'senseItem' + (m.mastered ? ' isMastered' : '')} key={s.id}>
              <div className="senseItemHead">
                <span className="senseNo">{i + 1}</span>
                <b className="senseGloss">{s.gloss}</b>
                <span className="posTag small">{s.pos}</span>
                {knowledgeTypesOf(word, s, app.index).slice(0, 2).map(function (t) {
                  return <Tag key={t} tone="type">{t}</Tag>;
                })}
                <button
                  className={'masterBtn' + (m.mastered ? ' on' : '')}
                  onClick={function () { toggleMastered(s.id); }}
                  title={m.mastered ? '取消掌握' : '标记为已掌握'}
                >
                  <Icon name="check" size={12} />{m.mastered ? '已掌握' : '标记掌握'}
                </button>
              </div>
              <p className="senseCov">
                共 {units.length} 条例句 · 已答对 {m.ok} 条
                {m.total > 1 ? (m.mastered ? ' · 全部答对，已掌握' : ' · 全部答对自动掌握') : ''}
              </p>
              {shown.map(function (u) {
                const ex = u.example;
                return (
                  <div className="senseEg" key={u.exampleId}>
                    <p className="senseEgText">{ex.text}</p>
                    <small className="senseEgSrc">
                      {ex.exam ? '高考真题 · ' : ''}{ex.source}{ex.author ? ' · ' + ex.author : ''}{ex.era ? ' · ' + ex.era : ''}
                    </small>
                    {ex.translation ? <p className="senseEgTr">{ex.translation}</p> : null}
                    {ex.wordTranslation ? <p className="senseEgWord">本句中：{ex.wordTranslation}</p> : null}
                    {ex.scene ? <p className="senseEgScene">情景：{ex.scene}</p> : null}
                    {ex.background ? <p className="senseEgScene">背景：{ex.background}</p> : null}
                  </div>
                );
              })}
              {units.length > 2 ? (
                <button className="smallBtn moreEgBtn" onClick={function () { setOpenSense(open ? null : s.id); }}>
                  {open ? '收起例句' : '还有 ' + (units.length - 2) + ' 条例句'}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {related.confuse.length || related.near.length || related.anti.length ? (
        <div className="relatedBox detailRelated">
          <div className="relatedHead">关联词 · 易混 / 近义 / 反义</div>
          {related.confuse.length ? (
            <p className="relatedRow confuse"><b>易混</b><span className="relatedChips">
              {related.confuse.map(function (it, i) {
                return <button className="relatedChip" key={i} onClick={function () { openRelated(it.char); }}>{it.char}<small>{it.why}</small></button>;
              })}
            </span></p>
          ) : null}
          {related.near.length ? (
            <p className="relatedRow near"><b>近义</b><span className="relatedChips">
              {related.near.map(function (it, i) {
                return <button className="relatedChip" key={i} onClick={function () { openRelated(it.char); }}>{it.char}<small>{it.why}</small></button>;
              })}
            </span></p>
          ) : null}
          {related.anti.length ? (
            <p className="relatedRow anti"><b>反义</b><span className="relatedChips">
              {related.anti.map(function (it, i) {
                return <button className="relatedChip" key={i} onClick={function () { openRelated(it.char); }}>{it.char}<small>{it.why}</small></button>;
              })}
            </span></p>
          ) : null}
        </div>
      ) : null}

      {inTexts.length ? (
        <div className="relatedBox detailRelated inTextsBox">
          <div className="relatedHead">课内篇目 · 出现「{word.char}」的课文（{inTexts.length} 篇）</div>
          <div className="tagWrap">
            {inTexts.map(function (t) {
              return (
                <button
                  key={t.id}
                  className="patternTag byy-tap"
                  onClick={function () {
                    app.setNav({ sourceFocus: t.id });
                    app.closeDetail();
                    app.setTab('source');
                  }}
                >
                  {bookTitle(t)}<small>{(t.stage || '高中')} · {t.author}</small>
                </button>
              );
            })}
          </div>
          <p className="hintTip">点篇名直接打开课文，正文中考点字可点开看本篇义项与考点例句。</p>
        </div>
      ) : null}

      {poly ? (
        <div className="polyBox">
          <div className="polyHead">多音字</div>
          {poly.readings.map(function (r, i) {
            return (
              <p className="polyLine" key={i}>
                <b className="polyPy">{r.py}</b>
                <span>{shortModern(r.meaning)}</span>
                {r.eg ? <small>{r.eg}</small> : null}
              </p>
            );
          })}
        </div>
      ) : null}

      {ancient.length ? (
        <div className="guBox">
          <div className="guHead">古今异义</div>
          {ancient.map(function (it, i) {
            return (
              <p className="guLine" key={i}>
                <b>古：</b>{it.ancient}　<b>今：</b>{it.modern}
                <small>{it.text}（{it.source}）</small>
              </p>
            );
          })}
        </div>
      ) : null}

      {flex.length ? (
        <div className="flexBox">
          <div className="flexHead">词类活用</div>
          {flex.map(function (it, i) {
            return (
              <p className="flexLine" key={i}>
                <b>{it.type}</b>：{it.text}
                <small>{it.source}</small>
              </p>
            );
          })}
        </div>
      ) : null}

      <div className="detailActions detailActionBar" role="group" aria-label="词条快捷操作">
        <button className="smallBtn byy-tap" onClick={function () {
          const units = senses.reduce(function (acc, s) { return acc.concat(senseUnitsOf(s.id, app.index)); }, []);
          if (!units.length) { appTip('该词暂无例句可加入错词本', '错词本'); return; }
          const now = Date.now();
          app.setWrongItems(function (list) {
            const existing = new Set((Array.isArray(list) ? list : []).map(function (x) { return x.key; }));
            const add = units.filter(function (u) { return !existing.has(u.unitId); }).map(function (u) {
              return {
                key: u.unitId, wordId: u.wordId, senseId: u.senseId, exampleId: u.exampleId,
                wordChar: u.word.char, exampleText: u.example.text, wrongStep: 'Q2',
                ts: now, box: 1, due: now, wrongCount: 1
              };
            });
            return add.concat(Array.isArray(list) ? list : []).slice(0, 500);
          });
          appTip('已把该词未收录的例句加入错词本', '错词本');
        }}><Icon name="flag" size={14} /> 加入错词本</button>
        <button className={'smallBtn byy-tap' + (masteredCount === senses.length ? ' on' : '')} onClick={function () {
          const allOn = masteredCount === senses.length;
          app.setMastered(function (m) {
            const next = Object.assign({}, m);
            senses.forEach(function (s) { if (allOn) delete next[s.id]; else next[s.id] = true; });
            return next;
          });
          appTip(allOn ? '已取消该词全部义项的掌握标记' : '已把该词全部义项标记为掌握', '掌握');
        }}><Icon name="check" size={14} /> {masteredCount === senses.length ? '取消掌握' : '标记已掌握'}</button>
        <button className="primary byy-tap" onClick={function () {
          app.startReview(app.index.allUnits.filter(function (u) { return u.wordId === word.id; }));
        }}>背诵此词</button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * 错词本：按义项分组，含出错例句与正确义项；专项温习 / 移除 / 清空
 * ------------------------------------------------------------------ */
export function WrongPage() {
  const app = useApp();
  const [expanded, setExpanded] = useState(null);
  const [query, setQuery] = useState('');
  const [wf, setWf] = useState(loadWrongFilter);
  const [pageSize, setPageSize] = useState(100);
  const items = Array.isArray(app.wrongItems) ? app.wrongItems : [];

  const groups = useMemo(function () { return groupWrongItems(items, app.index); }, [items, app.index]);
  const rows = useMemo(function () {
    const list = selectWrongRows(items, app.index, app.mastered, wf.filter, wf.sort);
    const q = String(query || '').trim();
    if (!q) return list;
    return list.filter(function (r) { return wrongRowMatches(r.unit, q); });
  }, [items, app.index, app.mastered, wf.filter, wf.sort, query]);

  function patchWf(patch) {
    const next = Object.assign({}, wf, patch);
    setWf(next);
    saveWrongFilter(next);
  }
  function startReview(units) {
    const list = units.filter(Boolean);
    if (!list.length) { appTip('当前筛选下没有可温习的错题', '专项温习'); return; }
    app.startReview(list);
  }
  const visibleKeys = new Set(rows.slice(0, pageSize).map(function (r) { return r.record.key; }));

  return (
    <section className="panel wrongPage">
      <PageTip id="wrong" autoCloseMs={4000} />
      <div className="libraryHeader">
        <h2>错词本</h2>
        <span className="muted">{items.length} 条错题 · 按词归拢</span>
      </div>
      <p className="muted">共 {items.length} 条；按知识类型筛选或按错误次数 / 最近错误 / 篇目排序，答对升一档，答错回到第一档。</p>
      <div className="librarySubBar">
        <div className="searchInputWrap inline">
          <Icon name="search" size={16} />
          <input className="searchInput" value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="搜索字 / 例句 / 义译 / 篇目" />
        </div>
      </div>
      <WrongFilterBar filter={wf.filter} sort={wf.sort}
        onFilter={function (v) { patchWf({ filter: v }); }}
        onSort={function (v) { patchWf({ sort: v }); }} />

      <div className="errorActions">
        <button className="primary" onClick={function () {
          startReview(rows.map(function (r) { return r.unit; }));
        }}><Icon name="refresh" size={15} /> 错词重测（{rows.length} 条）</button>
        <button className="dangerGhost" onClick={function () {
          app.askConfirm('清空错词本', '将删除全部 ' + items.length + ' 条错题记录，此操作不可撤销。', function () {
            app.setWrongItems([]);
            appTip('错词本已清空', '错词本');
          });
        }}>清空</button>
      </div>

      {groups.length && rows.length ? groups.map(function (g) {
        const groupRows = g.items.filter(function (r) {
          return visibleKeys.has(r.record.key) && wrongRowMatches(r.unit, query);
        });
        if (!groupRows.length) return null;
        return (
          <div className="errorSection" key={g.wordId}>
            <div className="errorSectionTitle">
              {g.word.char} <span className="muted">（{groupRows.length} 条）</span>
              <button className="smallBtn titleBtn" onClick={function () { startReview(groupRows.map(function (r) { return r.unit; })); }}>温习这个词</button>
            </div>
            {groupRows.map(function (row) {
              const it = row.record;
              const u = row.unit;
              const isOpen = expanded === it.key;
              const stepLabel = it.wrongStep === 'Q1' ? '成分判断错' : (it.wrongStep === 'Q2' ? '义译理解错' : '手动收藏');
              return (
                <div className="wrongItem" key={it.key}>
                  <ExampleCard
                    unit={u}
                    reveal={isOpen}
                    badge={stepLabel}
                    footnote={'正确义译：' + u.sense.gloss + ' ｜ 错 ' + (it.wrongCount || 0) + ' 次 ｜ 最近 ' + (it.ts ? dateKey(it.ts) : '—') + ' ｜ ' + nextReviewLabel(it, Date.now())}
                    onOpenSource={function (title) { app.openSource(title); }}
                    extra={
                      <React.Fragment>
                        <Tag tone="type">{wrongTypeOf(it, u)}</Tag>
                        <button className="smallBtn" onClick={function () { setExpanded(isOpen ? null : it.key); }}>{isOpen ? '收起解析' : '查看解析'}</button>
                        <button className="smallBtn" onClick={function () { startReview([u]); }}>温习这条</button>
                        <button className="smallBtn dangerGhost" onClick={function () {
                          app.setWrongItems(function (list) { return list.filter(function (x) { return x.key !== it.key; }); });
                        }}><Icon name="trash" size={13} /> 移除</button>
                      </React.Fragment>
                    }
                  />
                  {isOpen ? (
                    <AnswerBox word={g.word} sense={u.sense} example={u} patternIds={g.word.relatedPatterns} />
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      }) : (items.length ? (
        <EmptyState kind="wrong" title="没有匹配的错题" desc="换一个字、义译或篇目关键词试试。" action="清空搜索"
          onAction={function () { setQuery(''); }} />
      ) : <EmptyState kind="wrong" onAction={function () { app.setTab('learn'); }} />)}
      {rows.length > pageSize ? (
        <div className="wrongPageMore">
          <button className="navBtn byy-tap" onClick={function () { setPageSize(function (n) { return n + 100; }); }}>
            显示更多（已显示 {Math.min(pageSize, rows.length)} / {rows.length} 条）
          </button>
        </div>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * 课内文言文：整篇阅读 + 逐字考点标注（实词 / 虚词可切换）
 * ------------------------------------------------------------------ */

/** 该字在本库的词条（可能同时收实词与虚词两个词条）。 */
function wordsOfChar(ch, charToWords) {
  return charToWords[ch] || null;
}

/** 一篇课文中命中的全部词条，按正文首次出现顺序去重。 */
function collectHits(textObj, charToWords) {
  const seen = new Set();
  const hits = [];
  (textObj.paragraphs || []).forEach(function (para) {
    for (let i = 0; i < para.length; i += 1) {
      const ch = para[i];
      const list = wordsOfChar(ch, charToWords);
      if (!list || !list.length) continue;
      if (seen.has(ch)) continue;
      seen.add(ch);
      hits.push(list[0]);
    }
  });
  return hits;
}

/** 正文逐字渲染：命中本库字的位置变成可点标注（同段同字只标首现，避免满屏下划线）。
 *  showComp 模式下，命中字后面附「成分 + 义译」两项标注。
 *  compLabel 只来自“本篇真正对应的考点例句且有明确成分依据”的匹配结果（matchedByWord）；
 *  judgeComp 关闭时完全不显示成分，只显示现代义译。 */
function renderParagraph(para, charToWords, mode, onPick, showComp, index, matchedByWord, judgeComp) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < para.length; i += 1) {
    const ch = para[i];
    const list = wordsOfChar(ch, charToWords);
    const w = list ? list.find(function (item) { return mode === 'all' || item.category === mode; }) : null;
    if (!w || seen.has(ch)) {
      out.push(<span key={i}>{ch}</span>);
      continue;
    }
    seen.add(ch);
    const cls = 'txtMark ' + (w.category === '实词' ? 'isShi' : 'isXu');
    // 取本篇真正对应的义项与成分（按考点例句匹配）；matchedByWord 没有则退回第一个义项仅作义译。
    const mm = matchedByWord ? matchedByWord[w.id] : null;
    const sense = (mm && mm.sense) || (w.senses && w.senses[0]);
    let compLabel = '';
    let meanLabel = '';
    if (showComp && sense) {
      meanLabel = shortModern(sense.modern || sense.gloss || '');
      if (judgeComp && mm && mm.comp) compLabel = mm.comp;
    }
    const tipTail = (compLabel ? ' · 成分：' + compLabel : '') + (meanLabel ? ' · 义译：' + meanLabel : '');
    out.push(
      <React.Fragment key={i}>
        <button
          type="button"
          className={cls}
          title={w.char + '（' + w.category + '）' + tipTail}
          onClick={function () { onPick(w); }}
        >{ch}</button>
        {showComp && (compLabel || meanLabel) ? (
          <sup className="compSup">
            {compLabel ? <span className="txtComp">{compLabel}</span> : null}
            {meanLabel ? <span className="txtMean">{compLabel ? '·' : ''}{meanLabel}</span> : null}
          </sup>
        ) : null}
      </React.Fragment>
    );
  }
  return out;
}

/** 篇名已带书名号时不再重复套一层。 */
function bookTitle(t) {
  const name = String(t.title || '');
  return name.startsWith('《') ? name : '《' + name + '》';
}

/** 把例句中的目标字标成 <mark>，方便一眼对上。 */
function emphasizeChar(text, ch) {
  const str = String(text || '');
  const i = str.indexOf(ch);
  if (i < 0) return str;
  return (
    <React.Fragment>
      {str.slice(0, i)}<mark className="pickMark">{ch}</mark>{str.slice(i + 1)}
    </React.Fragment>
  );
}

export function TextPage() {
  const app = useApp();
  const [openId, setOpenId] = useState(app.nav.sourceFocus || null);
  const [mode, setMode] = useState('all');     // all | 实词 | 虚词
  const [stage, setStage] = useState('高中');  // 高中 | 初中 | all
  const [picked, setPicked] = useState(null);  // 当前点开的字
  const [showComp, setShowComp] = useState(false); // 是否显示成分标注
  const [dictating, setDictating] = useState(false); // 是否进入「默写本篇」全屏默写
  const [dictRecords, setDictRecords] = useState(loadDictationRecords);
  const [query, setQuery] = useState('');
  const [onlyDictated, setOnlyDictated] = useState(false);
  const charToWords = app.index.charToWords || {};

  // 返回键逐级返回：默写页 → 课文详情里点开的字 → 课文详情（由应用层收起）。
  useEffect(function () {
    if (dictating) {
      app.setBackHandler(function () {
        setDictating(false);
        setDictRecords(loadDictationRecords());
        return true;
      });
      return function () { app.setBackHandler(null); };
    }
    if (picked) {
      app.setBackHandler(function () { setPicked(null); return true; });
      return function () { app.setBackHandler(null); };
    }
    app.setBackHandler(null);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, dictating]);

  // 应用层返回键清掉了 sourceFocus（课文详情被关闭），同步收起本地 openId。
  useEffect(function () {
    if (!app.nav.sourceFocus && openId) {
      setOpenId(null);
      setPicked(null);
      setDictating(false);
    }
  }, [app.nav.sourceFocus, openId]);

  const list = useMemo(function () {
    return (app.texts || texts).map(function (t) {
      const hits = collectHits(t, charToWords);
      return {
        text: t,
        shiCount: hits.filter(function (w) { return w.category === '实词'; }).length,
        xuCount: hits.filter(function (w) { return w.category === '虚词'; }).length
      };
    });
  }, [app.texts, charToWords]);

  const qText = String(query || '').trim();
  const shown = list.filter(function (item) {
    const t = item.text;
    if (stage !== 'all' && (t.stage || '高中') !== stage) return false;
    if (onlyDictated && !dictRecords[t.id]) return false;
    if (!qText) return true;
    const hay = [t.title, t.author, t.book, t.genre, t.note].concat(t.paragraphs || []).join(' ');
    return hay.indexOf(qText) >= 0;
  });
  const dictCount = list.filter(function (item) { return !!dictRecords[item.text.id]; }).length;
  const current = list.find(function (item) { return item.text.id === openId; }) || null;
  const t = current ? current.text : null;

  // 本篇逐字标注：为每个命中的字预匹配“本篇真正对应的考点例句”所给出的义项与成分
  // （按例句出处匹配课文篇名，且成分须有明确依据，否则只为显示义译）。
  // 注意：此 useMemo 必须在「篇目列表」提前返回之前声明，否则列表态与详情态的
  // Hooks 数量不一致（详情态多一个），React 会报“渲染的 hooks 比上一次多”而整页崩溃。
  const matchedByWord = useMemo(function () {
    if (!t) return {};
    const map = {};
    collectHits(t, charToWords).forEach(function (w) { map[w.id] = matchTextUnit(w, t, app.index); });
    return map;
  }, [t, charToWords, app.index]);

  function backToList() {
    setOpenId(null);
    setPicked(null);
    setDictating(false);
    app.setNav({ sourceFocus: null });
  }

  /* ---------- 默写本篇（全屏默写页）：必须在所有 hooks 之后、列表/详情分支之前 ---------- */
  if (current && dictating) {
    return (
      <DictationView
        text={current.text}
        onExit={function () {
          setDictating(false);
          setDictRecords(loadDictationRecords());
        }}
      />
    );
  }

  /* ---------- 篇目列表 ---------- */
  if (!current) {
    return (
      <section className="panel textPage">
        <div className="libraryHeader">
          <h2>课内文言文</h2>
          <span className="muted">{list.length} 篇 · 正文逐字标注实词 / 虚词考点</span>
        </div>
        <p className="muted">统编版高中必修与选择性必修文言文全收，另附初中统编篇目。点击正文中标注的字，即可查看该字在此处的义项、词性与高考考点。</p>

        <div className="segmented stageFilter">
          {[{ v: '高中', t: '高中 ' + list.filter(function (x) { return (x.text.stage || '高中') === '高中'; }).length },
            { v: '初中', t: '初中 ' + list.filter(function (x) { return x.text.stage === '初中'; }).length },
            { v: 'all', t: '全部 ' + list.length }].map(function (o) {
            return (
              <button key={o.v} className={stage === o.v ? 'active' : ''} onClick={function () { setStage(o.v); }}>{o.t}</button>
            );
          })}
        </div>

        <div className="textSearchBar">
          <div className="searchInputWrap inline">
            <Icon name="search" size={16} />
            <input className="searchInput" value={query} onChange={function (e) { setQuery(e.target.value); }}
              placeholder="搜索篇名 / 作者 / 名句" aria-label="搜索课文" />
          </div>
          <button className={'smallBtn byy-tap' + (onlyDictated ? ' on' : '')} aria-pressed={onlyDictated}
            onClick={function () { setOnlyDictated(!onlyDictated); }}>
            已默写 {dictCount}
          </button>
        </div>
        {(qText || onlyDictated) ? (
          <p className="muted textFilterMeta">
            筛出 {shown.length} / {list.length} 篇
            <button className="linkBtn" onClick={function () { setQuery(''); setOnlyDictated(false); setStage('all'); }}>清空筛选</button>
          </p>
        ) : null}

        {shown.length ? (
          <div className="textGrid">
            {shown.map(function (item) {
              const t = item.text;
              const rec = dictRecords[t.id];
              return (
                <button key={t.id} className="textCard" onClick={function () { setOpenId(t.id); setPicked(null); app.setNav({ sourceFocus: t.id }); }}>
                  <div className="textCardTop">
                    <h3>{bookTitle(t)}</h3>
                    <span className="freqTag">{t.genre}</span>
                  </div>
                  <p className="textCardMeta">{t.author} · {t.era} · {t.book}</p>
                  <div className="textCardTags">
                    <span className="catTag shi">实词 {item.shiCount}</span>
                    <span className="catTag xu">虚词 {item.xuCount}</span>
                    {rec ? (
                      <span className="catTag dictTag">默写最佳 {Math.max(Number(rec.best || 0), Math.round(rec.ok / Math.max(1, rec.total) * 100))}%</span>
                    ) : null}
                  </div>
                  <small className="textCardNote">{t.note}</small>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState kind="pattern" title="没有匹配的课文" desc="换个篇名、作者或名句关键词；也可以清空筛选看全部篇目。"
            action="清空筛选" onAction={function () { setQuery(''); setOnlyDictated(false); setStage('all'); }} />
        )}
      </section>
    );
  }

  /* ---------- 课文详情 ---------- */
  const hits = collectHits(t, charToWords);
  const shiHits = hits.filter(function (w) { return w.category === '实词'; });
  const xuHits = hits.filter(function (w) { return w.category === '虚词'; });

  const judgeComp = !!app.settings.judgeComp;
  const pickedMatch = picked ? (matchedByWord && matchedByWord[picked.id]) || null : null;
  const pickedUnit = pickedMatch && pickedMatch.unitId ? app.index.unitById[pickedMatch.unitId] : null;

  return (
    <section className="panel textPage">
      <button className="smallBtn backBtn" onClick={backToList}><Icon name="close" size={13} /> 返回篇目</button>

      <div className="textHead">
        <h2>{bookTitle(t)}</h2>
        <p className="muted">{t.author} · {t.era} · {t.book} · {t.genre}</p>
        <p className="textNote">{t.note}</p>
        <div className="textCardTags">
          <span className="catTag shi">本篇实词考点 {shiHits.length}</span>
          <span className="catTag xu">本篇虚词考点 {xuHits.length}</span>
        </div>
        <div className="textActions">
          <button className="primary" disabled={!shiHits.length} onClick={function () {
            const ids = new Set(shiHits.map(function (w) { return w.id; }));
            app.startReview(app.index.allUnits.filter(function (u) { return ids.has(u.wordId); }));
          }}>背诵本篇实词</button>
          <button className="navBtn" disabled={!xuHits.length} onClick={function () {
            const ids = new Set(xuHits.map(function (w) { return w.id; }));
            app.startReview(app.index.allUnits.filter(function (u) { return ids.has(u.wordId); }));
          }}>背诵本篇虚词</button>
          <button className="navBtn dictEntryBtn" onClick={function () { setPicked(null); setDictating(true); }}><Icon name="book" size={14} /> 默写本篇</button>
        </div>
        {dictRecords[t.id] ? (
          <p className="dictRecordLine muted">
            上次默写{dictRecords[t.id].group ? '：第 ' + dictRecords[t.id].group + (dictRecords[t.id].groups ? ' / ' + dictRecords[t.id].groups : '') + ' 组，' : '：'}
            {dictRecords[t.id].total} 句中一次默对 {dictRecords[t.id].ok} 句（{Math.round(dictRecords[t.id].ok / Math.max(1, dictRecords[t.id].total) * 100)}% · {dateKey(dictRecords[t.id].ts)}）
            {dictRecords[t.id].best ? ' · 最佳 ' + dictRecords[t.id].best + '%' : ''}
          </p>
        ) : (
          <p className="dictRecordLine muted">默写按「挖空考点字 / 留半句 / 整句默写」三种难度逐句检测，错句可重练。</p>
        )}
      </div>

      <div className="textToolbar">
        <Segmented
          options={[
            { value: 'all', label: '全部标注' },
            { value: '实词', label: '只标实词' },
            { value: '虚词', label: '只标虚词' }
          ]}
          value={mode}
          onChange={function (v) { setMode(v); setPicked(null); }}
        />
        <button
          className={'smallBtn' + (showComp ? ' on' : '')}
          onClick={function () { setShowComp(!showComp); }}
          title={judgeComp ? '开启后考点字后面显示句子成分与现代义译' : '开启后考点字后面显示现代义译（成分开关未开）'}
        >
          <Icon name="layers" size={14} /> {showComp ? '隐藏标注' : (judgeComp ? '显示成分和义译' : '显示义译')}
        </button>
        <button
          className={'smallBtn' + (judgeComp ? ' on' : '')}
          onClick={function () { app.setSettings({ judgeComp: !judgeComp }); }}
          title="开启后才判断句中成分（仅对高考考察、有明确成分的考点字）；关闭时只显示现代义译，避免牵强判断"
        >
          <Icon name="scale" size={14} /> {judgeComp ? '判断成分：开' : '判断成分：关'}
        </button>
        <span className="muted legend"><i className="dot shi" />实词 <i className="dot xu" />虚词　点击标注字查看考点</span>
      </div>

      {picked ? (
        <div className="pickCard">
          <div className="pickHead">
            <b className="pickChar">{picked.char}</b>
            <span className="freqTag">{picked.pinyin}</span>
            <span className="posTag">{picked.pos}</span>
            <span className="catTag">{picked.category}</span>
            {polyphoneOf(picked.char) ? <span className="polyTag">多音</span> : null}
            {picked.ancientModern && picked.ancientModern.has ? <span className="guTag">古今异义</span> : null}
            <button className="smallBtn pickClose" onClick={function () { setPicked(null); }}>关闭</button>
          </div>
          {pickedUnit ? (
            <div className="pickContext">
              <div className="pickContextHead">
                本篇考点例句
                {pickedMatch.comp ? <span className="txtComp">{pickedMatch.comp}</span> : null}
                <span className="pickContextSense">义项：{pickedMatch.sense.gloss}</span>
              </div>
              <p className="pickContextEg">{emphasizeChar(pickedUnit.example.text, picked.char)}</p>
              <p className="pickContextMeta">
                {pickedUnit.example.source}{pickedUnit.example.author ? ' · ' + pickedUnit.example.author : ''}{pickedUnit.example.era ? ' · ' + pickedUnit.example.era : ''}
              </p>
              {pickedUnit.example.translation ? <p className="pickContextTr">译：{pickedUnit.example.translation}</p> : null}
              {pickedUnit.example.wordTranslation ? <p className="pickContextWord">此处：{pickedUnit.example.wordTranslation}</p> : null}
              <div className="pickContextActions">
                <button className="smallBtn byy-tap" onClick={function () {
                  setPicked(null);
                  app.startReview([pickedUnit]);
                }}><Icon name="learn" size={13} /> 温习本篇这句</button>
              </div>
            </div>
          ) : (
            <p className="pickNoCtx muted">本篇暂未匹配到该字的考点例句，以下为词条通用义项。</p>
          )}
          <p className="pickExam">{picked.examPoint}</p>
          {polyphoneOf(picked.char) ? (
            <p className="pickPoly"><b>多音：</b>{polyphoneOf(picked.char).readings.map(function (r) { return r.py + '＝' + r.meaning; }).join('；')}</p>
          ) : null}
          <div className="pickSenses">
            {(picked.senses || []).map(function (s, i) {
              return (
                <div className="pickSense" key={s.id}>
                  <span className="pickIdx">{i + 1}</span>
                  <div>
                    <b>{s.gloss}</b> → {s.modern}
                    {s.examples && s.examples[0] ? <small className="pickEg">例：{s.examples[0].text}（{s.examples[0].source}）</small> : null}
                  </div>
                </div>
              );
            })}
          </div>
          <button className="smallBtn" onClick={function () { app.openDetail(picked.id); }}>进入词条详情 <Icon name="arrow" size={13} /></button>
        </div>
      ) : null}

      <article className="textBody">
        {(t.paragraphs || []).map(function (para, pi) {
          return <p key={pi} className="textPara">{renderParagraph(para, charToWords, mode, setPicked, showComp, app.index, matchedByWord, judgeComp)}</p>;
        })}
      </article>

      <h3 className="sectionTitle">本篇实词考点（{shiHits.length}）</h3>
      <div className="hitWrap">
        {shiHits.length ? shiHits.map(function (w) {
          return <button key={w.id} className="hitChip shi" onClick={function () { app.openDetail(w.id); }}>{w.char}<small>{String(w.pos || '').split('/')[0]}</small></button>;
        }) : <span className="muted">本篇未命中实词考点。</span>}
      </div>

      <h3 className="sectionTitle">本篇虚词考点（{xuHits.length}）</h3>
      <div className="hitWrap">
        {xuHits.length ? xuHits.map(function (w) {
          return <button key={w.id} className="hitChip xu" onClick={function () { app.openDetail(w.id); }}>{w.char}<small>{String(w.pos || '').split('/')[0]}</small></button>;
        }) : <span className="muted">本篇未命中虚词考点。</span>}
      </div>
    </section>
  );
}
