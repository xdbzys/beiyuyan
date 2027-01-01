/**
 * 闪卡背词：一个字一张卡。
 *
 * 版式对齐「背群英」的极简卡：
 *   卡面  字 + 拼音 + 标签
 *   展开  先列全部义项（一行一个），再按义项给例句
 *
 * 两种显示（背诵页的「全部显示 / 只显示例句」）：
 *   all 显示义译 + 例句 + 关联词；
 *   eg  只给例句、不给任何释义——先自己回想这个字在句中的义译，再切回全部显示核对。
 *
 * 不重复展示「释义」与「现代义译」两份文本：义项行只给 gloss，
 * 总览只给短标签，避免同一个字出现两套看起来矛盾的说法。
 * 例句取自 index.allUnits，不新增、不编造。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isInClassSource, polyphoneOf, relatedOf, shortModern, useApp } from './core.js';
import { HighlightedText, Icon, Segmented } from './ui.jsx';

/** 取该义项下最符合当前例句范围的例句（默认最多 2 条：一条主例 + 一条换句）。 */
function pickExamples(sense, scope, index, limit) {
  const cap = Number(limit) > 0 ? Number(limit) : 2;
  const units = index.allUnits.filter(function (u) { return u.senseId === sense.id; });
  if (!units.length) return [];
  let ordered = units;
  if (scope === 'exam') {
    ordered = units.filter(function (u) { return u.example && u.example.exam; })
      .concat(units.filter(function (u) { return !(u.example && u.example.exam); }));
  } else if (scope === 'in' || scope === 'out') {
    const inside = function (u) {
      if (u.example && u.example.exam) return false;
      const isIn = isInClassSource(u.example && u.example.source);
      return scope === 'in' ? isIn : !isIn;
    };
    ordered = units.filter(inside).concat(units.filter(function (u) { return !inside(u); }));
  }
  return ordered.slice(0, cap);
}

/**
 * Fisher-Yates 打乱，返回新数组不改原数组。rand 可注入随机源，便于确定性测试。
 * 闪卡「只显示例句」模式用它打乱例句顺序，避免靠位置猜义项。
 */
export function shuffleUnits(list, rand) {
  const arr = (Array.isArray(list) ? list : []).slice();
  const rnd = typeof rand === 'function' ? rand : Math.random;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/**
 * 由整数种子生成 [0,1) 随机序列（mulberry32）：同一 seed 结果稳定，换 seed 就换排列。
 * 闪卡「每次点开都重新随机」用它把「种子」映射成确定的打乱序列，
 * 便于测试断言「换种子必换顺序」，同时运行时用随机种子做到每次点开都不同。
 */
export function seededRandom(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 生成一个新的随机种子（每次点开都不同）。 */
export function newShuffleSeed() {
  return (Math.random() * 4294967295) >>> 0;
}

export function FlashPanel(props) {
  const app = useApp();
  const list = Array.isArray(props.words) ? props.words : [];
  const scope = props.scope || 'in';
  const active = props.active !== false;
  const [cursor, setCursor] = useState(0);
  const [open, setOpen] = useState(false);
  // 「只显示例句」模式下，记录哪些例句已被单项展开核对（key = exampleId）。
  // 一句一个开关：背完自己回想后，逐句点开核对，互不影响。
  const [revealedEg, setRevealedEg] = useState({});
  // 打乱种子：每次「点开/翻到这张卡的例句列表」都换新种子，让例句顺序每次重新随机，
  // 而不是被 useMemo 缓存成固定顺序（停在同一张卡或切 Tab 往返时尤其明显）。
  const [shuffleSeed, setShuffleSeed] = useState(newShuffleSeed);
  const display = app.settings.flashDisplay === 'eg' ? 'eg' : 'all';

  // 切换词库 / 词性导致词表变短时，把游标拉回有效区间
  useEffect(function () {
    if (cursor > 0 && cursor >= list.length) setCursor(0);
  }, [list.length, cursor]);

  const word = list[Math.min(cursor, Math.max(0, list.length - 1))] || null;
  const senses = useMemo(function () {
    if (!word) return [];
    return (word.senses || []).map(function (s) { return app.index.senseById[s.id] || s; });
  }, [word, app.index]);

  const poly = word ? polyphoneOf(word.char) : null;
  const flex = word && word.flexUsage && word.flexUsage.has ? (word.flexUsage.items || []) : [];
  const ancient = word && word.ancientModern && word.ancientModern.has ? (word.ancientModern.items || []) : [];
  // 只保留词库里已收录的关联字，避免点到查不到的词
  const related = word ? relatedOf(word, app.index) : { confuse: [], near: [], anti: [] };

  /** 只显示例句模式：全部义译的例句平铺后打乱顺序，不带任何释义。
   *  打乱后同一义项的例句不会被排在一起，避免靠固定顺序猜义项。
   *  shuffleSeed 一变就重新打乱，实现「每次点开都随机顺序」。 */
  const egList = useMemo(function () {
    if (!word) return [];
    const out = [];
    senses.forEach(function (s) {
      pickExamples(s, scope, app.index, 3).forEach(function (u) { out.push(u); });
    });
    return shuffleUnits(out, seededRandom(shuffleSeed));
  }, [word, senses, scope, app.index, shuffleSeed]);

  /** 换一次打乱顺序：每次点开 / 翻到例句列表时调用。 */
  function reshuffle() {
    setShuffleSeed(newShuffleSeed);
  }

  // 切到别的 Tab 再切回闪卡（active false→true）：视为「重新点开」，重新随机例句顺序。
  const wasActive = useRef(active);
  useEffect(function () {
    if (active && !wasActive.current) reshuffle();
    wasActive.current = active;
  }, [active]);

  function toggleMastered(senseId) {
    if (app.mastered[senseId]) {
      app.setMastered(function (m) {
        const next = Object.assign({}, m);
        delete next[senseId];
        return next;
      });
    } else {
      app.setMastered(function (m) { return Object.assign({}, m, { [senseId]: true }); });
    }
  }

  // 总览给完整现代义，不用缩写：一个义项常有「喜爱 / 爱护」这类并列说法，
  // 截断会让人误以为该义项只有一个义译。
  const summary = useMemo(function () {
    return senses.map(function (s) { return String(s.modern || ''); });
  }, [senses]);

  /** 只显示例句模式：单项展开 / 收起某一句的义译（背完再逐句核对）。 */
  function toggleEg(id) {
    setRevealedEg(function (m) {
      const next = Object.assign({}, m);
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  }

  function go(step) {
    if (!list.length) return;
    setOpen(false);
    setRevealedEg({});   // 换词时收起所有已展开的句意，回到干净卡面
    reshuffle();          // 每次翻到一张卡都重新随机例句顺序
    setCursor(function (c) { return (c + step + list.length) % list.length; });
  }

  function changeDisplay(v) {
    app.setSettings({ flashDisplay: v });
    setOpen(false);
    setRevealedEg({});
    reshuffle();   // 切回「只显示例句」时重新随机，等于重新点开例句列表
  }

  /** 底部「看义译」：切到「义译 + 例句」模式并直接展开，自动跳到义译内容。 */
  function revealAll() {
    app.setSettings({ flashDisplay: 'all' });
    setOpen(true);
    setRevealedEg({});
  }

  if (!word) {
    return <div className="empty">当前筛选下没有词条，请切换词库或词性。</div>;
  }

  return (
    <div className="flashWrap">
      <Segmented
        options={[{ value: 'all', label: '义译 + 例句' }, { value: 'eg', label: '只显示例句' }]}
        value={display}
        onChange={changeDisplay}
      />

      <div className="flashCard" key={word.id || word.char}>
        <div className="flashTop">
          <span className="posTag">{word.pos}</span>
          <span className="catTag">{word.category}</span>
          {display === 'all' && poly ? <span className="polyTag">多音</span> : null}
          {display === 'all' && ancient.length ? <span className="guTag">古今异义</span> : null}
          <span className="flashIndex">{Math.min(cursor + 1, list.length)} / {list.length}</span>
        </div>

        <div className="flashCharRow">
          <div className="flashChar">{word.char}</div>
          <div className="flashSide">
            <div className="flashPy">{word.pinyin}</div>
            <div className="flashCount">{senses.length} 个义译</div>
          </div>
        </div>

        {display === 'eg' ? (
          <div className="flashEgOnly">
            <p className="egOnlyHint">只给例句：先自行推断「{word.char}」在每句中的义译，背完再点每句下方「看这句义译」逐句核对。</p>
            {egList.map(function (u) {
              const shown = !!revealedEg[u.exampleId];
              // 「这一个例句的义译」优先用该字在本句中的义项(wordTranslation)，
              // 再退到该句全句翻译(translation)，最后兜底到所属义项 modern / gloss。
              const wordMean = u.example.wordTranslation
                || u.example.translation
                || (u.sense && u.sense.modern)
                || (u.sense && u.sense.gloss)
                || '';
              const fullTr = u.example.translation && u.example.wordTranslation ? u.example.translation : '';
              return (
                <div className="egOnlyItem" key={u.exampleId}>
                  <p className="flashEgText"><HighlightedText text={u.example.text} targetChar={word.char} /></p>
                  <small className="flashEgSrc">
                    {u.example.exam ? '高考真题 · ' : ''}{u.example.source}{u.example.author ? ' · ' + u.example.author : ''}
                  </small>
                  <button
                    className={'egOnlyReveal' + (shown ? ' on' : '')}
                    onClick={function () { toggleEg(u.exampleId); }}
                    aria-expanded={shown}
                  >
                    {shown ? '收起这句义译' : '看这句义译'}
                  </button>
                  {shown ? (
                    <div className="egOnlyMean">
                      {wordMean ? <p className="egMeanWord"><b>「{word.char}」在此句：</b>{wordMean}</p> : null}
                      {fullTr ? <p className="egMeanTr"><b>全句：</b>{fullTr}</p> : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (!open ? (
          <button className="flashReveal" onClick={function () { setOpen(true); }}>
            <span>看「{word.char}」的全部义译</span>
            <small>先列义译，再逐条给例句</small>
            <Icon name="arrow" size={18} />
          </button>
        ) : (
          <React.Fragment>
            <div className="senseSummary">
              <div className="summaryHead">全部义译</div>
              <ol>
                {senses.map(function (s, i) {
                  return (
                    <li key={s.id}>
                      <span className="summaryNo">{i + 1}</span>
                      <span className="summaryText">{summary[i]}</span>
                      <small>{s.pos}</small>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="flashSenses">
              {senses.map(function (s, i) {
                const units = pickExamples(s, scope, app.index);
                const mastered = !!app.mastered[s.id];
                return (
                  <section className="flashSense" key={s.id}>
                    <div className="flashSenseHead">
                      <span className="senseNo">{i + 1}</span>
                      <b className="flashGloss">{s.gloss}</b>
                      <button
                        className={'masterBtn' + (mastered ? ' on' : '')}
                        onClick={function () { toggleMastered(s.id); }}
                        title={mastered ? '取消掌握' : '标记为已掌握'}
                      >
                        <Icon name="check" size={12} />{mastered ? '已掌握' : '标记掌握'}
                      </button>
                    </div>
                    {units.map(function (u, k) {
                      return (
                        <div className={'flashEg' + (k > 0 ? ' flashEgAlt' : '')} key={u.exampleId}>
                          <p className="flashEgText">{u.example.text}</p>
                          <small className="flashEgSrc">
                            {u.example.exam ? '高考真题 · ' : ''}{u.example.source}{u.example.author ? ' · ' + u.example.author : ''}
                          </small>
                          {u.example.translation ? <p className="flashEgTr">{u.example.translation}</p> : null}
                          {k === 0 && u.example.context ? <p className="flashEgCtx">{u.example.context}</p> : null}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </div>

            {related.confuse.length || related.near.length || related.anti.length ? (
              <div className="flashRelated">
                <div className="flashRelatedHead">关联词</div>
                {related.confuse.length ? (
                  <p className="flashRelLine"><b>易混</b>{related.confuse.map(function (it, i) { return <span key={i}>{it.char}<small>{it.why}</small></span>; })}</p>
                ) : null}
                {related.near.length ? (
                  <p className="flashRelLine"><b>近义</b>{related.near.map(function (it, i) { return <span key={i}>{it.char}<small>{it.why}</small></span>; })}</p>
                ) : null}
                {related.anti.length ? (
                  <p className="flashRelLine"><b>反义</b>{related.anti.map(function (it, i) { return <span key={i}>{it.char}<small>{it.why}</small></span>; })}</p>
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
                      <small>{it.text}</small>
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
                    </p>
                  );
                })}
              </div>
            ) : null}
          </React.Fragment>
        ))}

        <div className="flashActions">
          <button className="navBtn" onClick={function () { go(-1); }}><Icon name="prev" size={14} /> 上一个</button>
          {display === 'all' ? (
            <button className="primary" onClick={function () { setOpen(!open); }}>{open ? '收起' : '展开'}</button>
          ) : (
            <button className="primary" onClick={revealAll}>看义译</button>
          )}
          <button className="navBtn" onClick={function () { go(1); }}>下一个 <Icon name="next" size={14} /></button>
        </div>
      </div>
    </div>
  );
}
