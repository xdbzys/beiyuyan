/**
 * 词库页 / 词条详情 / 错词本 / 课内文言文页。
 *
 * 词库：实词库 / 虚词库 两个子库 -> 库内按词性筛选（也可再按词性分组浏览）-> 词条详情。
 * 错词本：按「义项」维度收录与温习，错题记录 (wordId + senseId + exampleId)。
 * 课内文言文：整篇原文 + 逐字考点标注（实词 / 虚词可切换），点字看义项与高考考点。
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  appTip, categoryCount, CROSS_CATEGORY, EXTRA_WORDS, matchTextUnit, polyphoneOf, posGroups, relatedOf,
  senseMastery, senseUnitsOf, shortModern, texts, useApp, wordInCategory
} from './core.js';
import {
  AnswerBox, ChipRow, ExampleCard, Icon, Segmented, WordCard
} from './ui.jsx';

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

/**
 * 词库里的「错词本」板块（与实词库 / 虚词库并列）。
 * 内容口径与底部「错词本」一致：按词归拢、可查看解析 / 温习 / 移除；
 * 多一个「查看词条」直达词条详情，方便在词库里顺手查义项。
 */
function WrongLibraryView() {
  const app = useApp();
  const [expanded, setExpanded] = useState(null);
  const [query, setQuery] = useState('');
  const items = Array.isArray(app.wrongItems) ? app.wrongItems : [];
  const groups = useMemo(function () { return groupWrongItems(items, app.index); }, [items, app.index]);

  const filtered = useMemo(function () {
    const q = String(query || '').trim();
    if (!q) return groups;
    return groups.filter(function (g) {
      const char = g.word && g.word.char ? g.word.char : '';
      if (char.indexOf(q) >= 0) return true;
      return g.items.some(function (row) {
        return String(row.unit.example && row.unit.example.text || '').indexOf(q) >= 0;
      });
    });
  }, [groups, query]);

  function startReview(units) {
    const list = units.filter(Boolean);
    if (!list.length) { appTip('当前没有可温习的错题', '错词本'); return; }
    app.startReview(list);
  }

  return (
    <div className="wrongLibraryView">
      <div className="librarySubBar">
        <div className="searchInputWrap inline">
          <Icon name="search" size={16} />
          <input className="searchInput" value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="搜索错字 / 例句" />
        </div>
      </div>
      <div className="errorActions">
        {/* 全部错题不再单独做「一键温习」：错题已汇编为「错词本」，
            与实词 / 虚词并列，直接在背诵页选择即可成套温习。 */}
        <button className="primary" onClick={function () {
          app.setNav({ learnCategory: '错词' });
          app.setTab('learn');
          appTip('已切到背诵页「错词本」，可成套温习全部错题', '错词本');
        }}><Icon name="learn" size={15} /> 去背诵页成套温习错题</button>
        <button className="dangerGhost" onClick={function () {
          app.askConfirm('清空错词本', '将删除全部 ' + items.length + ' 条错题记录，此操作不可撤销。', function () {
            app.setWrongItems([]);
            appTip('错词本已清空', '错词本');
          });
        }}>清空</button>
      </div>

      {filtered.length ? filtered.map(function (g) {
        return (
          <div className="errorSection" key={g.wordId}>
            <div className="errorSectionTitle">
              {g.word.char} <span className="muted">（{g.items.length} 条）</span>
              <button className="smallBtn titleBtn" onClick={function () { app.openDetail(g.wordId); }}>查看词条</button>
              <button className="smallBtn titleBtn" onClick={function () { startReview(g.items.map(function (r) { return r.unit; })); }}>温习这个词</button>
            </div>
            {g.items.map(function (row) {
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
                    footnote={'正确义译：' + u.sense.gloss + ' ｜ 第 ' + (it.box || 1) + ' 档 ｜ 错 ' + (it.wrongCount || 0) + ' 次'}
                    onOpenSource={function (title) { app.openSource(title); }}
                    extra={
                      <React.Fragment>
                        <button className="smallBtn" onClick={function () { setExpanded(isOpen ? null : it.key); }}>{isOpen ? '收起解析' : '查看解析'}</button>
                        <button className="smallBtn" onClick={function () { startReview([u]); }}>温习这条</button>
                        <button className="smallBtn dangerGhost" onClick={function () {
                          app.setWrongItems(function (list) { return list.filter(function (x) { return x.key !== it.key; }); });
                        }}><Icon name="trash" size={13} /> 移除</button>
                      </React.Fragment>
                    }
                  />
                  {isOpen ? <AnswerBox word={g.word} sense={u.sense} patternIds={g.word.relatedPatterns} /> : null}
                </div>
              );
            })}
          </div>
        );
      }) : <div className="empty">错词本是空的。答错任意一问会按「例句 + 义译」自动收录到这里。</div>}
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
  const [query, setQuery] = useState('');
  const detailId = app.nav.detailWordId;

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
      const hay = [w.char, w.pinyin, w.pos, w.summary]
        .concat((w.senses || []).map(function (s) { return s.gloss + ' ' + s.modern; }))
        .join(' ');
      return hay.indexOf(q) >= 0;
    });
  }, [wordsInScope, query]);

  const counts = useMemo(function () {
    return { 实词: categoryCount('实词', app.words), 虚词: categoryCount('虚词', app.words) };
  }, [app.words]);
  const wrongTotal = Array.isArray(app.wrongItems) ? app.wrongItems.length : 0;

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

          <div className="librarySubBar">
            <div className="searchInputWrap inline">
              <Icon name="search" size={16} />
              <input className="searchInput" value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="搜索单字 / 拼音 / 释义" />
            </div>
            <button className={'smallBtn' + (onlyMastered ? ' on' : '')} onClick={function () { setOnlyMastered(!onlyMastered); }} title="只看有已掌握义项的词">
              已掌握
            </button>
          </div>

          {filtered.length ? (
            <div className="list">
              {filtered.map(function (w) {
                return <WordCard key={w.id} word={w} onClick={function () { app.openDetail(w.id); }} />;
              })}
            </div>
          ) : <div className="empty">没有匹配的词条，请调整搜索词或切换词性。</div>}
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
  const word = app.index.wordById[props.wordId];
  if (!word) return <div className="empty">未找到该词条，请返回词库重新选择。</div>;

  const senses = (Array.isArray(word.senses) ? word.senses : [])
    .map(function (s) { return app.index.senseById[s.id] || s; });
  const poly = polyphoneOf(word.char);
  const ancient = word.ancientModern && word.ancientModern.has ? (word.ancientModern.items || []) : [];
  const flex = word.flexUsage && word.flexUsage.has ? (word.flexUsage.items || []) : [];
  const related = relatedOf(word, app.index);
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
          <p className="muted">{senses.length} 个义译 · 已掌握 {masteredCount}/{senses.length}</p>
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
        {senses.filter(function (s) { return senseFilter === 'all' || s.id === senseFilter; }).map(function (s, i) {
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

      <div className="detailActions">
        <button className="primary" onClick={function () {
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
  const items = Array.isArray(app.wrongItems) ? app.wrongItems : [];

  const groups = useMemo(function () { return groupWrongItems(items, app.index); }, [items, app.index]);

  function startReview(units) {
    const list = units.filter(Boolean);
    if (!list.length) { appTip('当前没有可温习的错题', '专项温习'); return; }
    app.startReview(list);
  }

  return (
    <section className="panel wrongPage">
      <div className="libraryHeader">
        <h2>错词本</h2>
        <span className="muted">{items.length} 条错题 · 按词归拢</span>
      </div>
      <p className="muted">共 {items.length} 条，按词归拢；答对升一档，答错回到第一档。</p>

      <div className="errorActions">
        {/* 「全部错题温习」已取消：错题汇编为背诵页的「错词本」，
            与实词 / 虚词并列，直接切过去即可成套温习。 */}
        <button className="primary" onClick={function () {
          app.setNav({ learnCategory: '错词' });
          app.setTab('learn');
          appTip('已切到背诵页「错词本」，可成套温习全部错题', '错词本');
        }}><Icon name="learn" size={15} /> 去背诵页成套温习错题</button>
        <button className="dangerGhost" onClick={function () {
          app.askConfirm('清空错词本', '将删除全部 ' + items.length + ' 条错题记录，此操作不可撤销。', function () {
            app.setWrongItems([]);
            appTip('错词本已清空', '错词本');
          });
        }}>清空</button>
      </div>

      {groups.length ? groups.map(function (g) {
        return (
          <div className="errorSection" key={g.wordId}>
            <div className="errorSectionTitle">
              {g.word.char} <span className="muted">（{g.items.length} 条）</span>
              <button className="smallBtn titleBtn" onClick={function () { startReview(g.items.map(function (r) { return r.unit; })); }}>温习这个词</button>
            </div>
            {g.items.map(function (row) {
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
                    footnote={'正确义译：' + u.sense.gloss + ' ｜ 第 ' + (it.box || 1) + ' 档 ｜ 错 ' + (it.wrongCount || 0) + ' 次'}
                    onOpenSource={function (title) { app.openSource(title); }}
                    extra={
                      <React.Fragment>
                        <button className="smallBtn" onClick={function () { setExpanded(isOpen ? null : it.key); }}>{isOpen ? '收起解析' : '查看解析'}</button>
                        <button className="smallBtn" onClick={function () { startReview([u]); }}>温习这条</button>
                        <button className="smallBtn dangerGhost" onClick={function () {
                          app.setWrongItems(function (list) { return list.filter(function (x) { return x.key !== it.key; }); });
                        }}><Icon name="trash" size={13} /> 移除</button>
                      </React.Fragment>
                    }
                  />
                  {isOpen ? (
                    <AnswerBox word={g.word} sense={u.sense} patternIds={g.word.relatedPatterns} />
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      }) : <div className="empty">错词本是空的。答错任意一问会按「例句 + 义译」自动收录到这里。</div>}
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

export function TextPage() {
  const app = useApp();
  const [openId, setOpenId] = useState(app.nav.sourceFocus || null);
  const [mode, setMode] = useState('all');     // all | 实词 | 虚词
  const [stage, setStage] = useState('高中');  // 高中 | 初中 | all
  const [picked, setPicked] = useState(null);  // 当前点开的字
  const [showComp, setShowComp] = useState(false); // 是否显示成分标注
  const charToWords = app.index.charToWords || {};

  // 返回键逐级返回：课文详情里先点开的字优先关闭；课文详情本身由应用层
  // 在 sourceFocus 被清空时统一收起（见下方 effect）。
  useEffect(function () {
    if (picked) {
      app.setBackHandler(function () { setPicked(null); return true; });
      return function () { app.setBackHandler(null); };
    }
    app.setBackHandler(null);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  // 应用层返回键清掉了 sourceFocus（课文详情被关闭），同步收起本地 openId。
  useEffect(function () {
    if (!app.nav.sourceFocus && openId) {
      setOpenId(null);
      setPicked(null);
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

  const shown = stage === 'all'
    ? list
    : list.filter(function (item) { return (item.text.stage || '高中') === stage; });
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
    app.setNav({ sourceFocus: null });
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

        <div className="textGrid">
          {shown.map(function (item) {
            const t = item.text;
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
                </div>
                <small className="textCardNote">{t.note}</small>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  /* ---------- 课文详情 ---------- */
  const hits = collectHits(t, charToWords);
  const shiHits = hits.filter(function (w) { return w.category === '实词'; });
  const xuHits = hits.filter(function (w) { return w.category === '虚词'; });

  const judgeComp = !!app.settings.judgeComp;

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
        </div>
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
