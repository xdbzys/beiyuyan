/**
 * 答题后「展开更详细内容」用的词条全文（只读展示）。
 *
 * 内容口径 = 词库详情页里该词的全部内容：词头（字 / 拼音 / 词性 / 分类 /
 * 兼类 / 补充 / 多音 / 古今异义 / 词类活用）、一句话总览、详细考点、高考提示、
 * 全部义项与每义项的「全部」例句（课内 / 课外 / 高考真题，含出处 / 译文 /
 * 情景 / 背景 / 该句字义）、关联词、多音字、古今异义、词类活用。
 *
 * 与 pagesLibrary.jsx 的 WordDetail 同源同字段，但刻意去掉导航 / 「背诵此词」/
 * 「标记掌握」等操作按钮，关联词也只读不跳转：它嵌在答题流程里，点任何跳转
 * 都会打断本轮答题。例句不折叠、一次列全，比词库详情页默认只露 2 条更详细。
 */
import React, { useState } from 'react';
import {
  CROSS_CATEGORY, EXTRA_WORDS, polyphoneOf, relatedOf,
  senseMastery, senseUnitsOf, shortModern, useApp
} from './core.js';
import { ChipRow } from './ui.jsx';

function EgLine(props) {
  const ex = props.ex || {};
  return (
    <div className="senseEg">
      <p className="senseEgText">{ex.text}</p>
      <small className="senseEgSrc">
        {ex.exam ? '高考真题 · ' : ''}{ex.source || '未标注出处'}
        {ex.author ? ' · ' + ex.author : ''}{ex.era ? ' · ' + ex.era : ''}
      </small>
      {ex.translation ? <p className="senseEgTr">译：{ex.translation}</p> : null}
      {ex.wordTranslation ? <p className="senseEgWord">本句中：{ex.wordTranslation}</p> : null}
      {ex.context ? <p className="senseEgScene">语境：{ex.context}</p> : null}
      {ex.scene ? <p className="senseEgScene">情景：{ex.scene}</p> : null}
      {ex.background ? <p className="senseEgScene">背景：{ex.background}</p> : null}
    </div>
  );
}

const RELATED_ROWS = [
  { key: 'confuse', label: '易混' },
  { key: 'near', label: '近义' },
  { key: 'anti', label: '反义' }
];

export function WordFullBrief(props) {
  const app = useApp();
  // 用法筛选：与词库详情一致，一词多义时点某个用法只看这一个义项的例句。
  // key 变化时（下一题换词）由调用方通过 key 强制重挂载，筛选自动回到「全部」。
  const [senseFilter, setSenseFilter] = useState('all');
  const word = app.index.wordById[props.wordId];
  if (!word) return null;

  const senses = (Array.isArray(word.senses) ? word.senses : [])
    .map(function (s) { return app.index.senseById[s.id] || s; });
  const shownSenses = senses.filter(function (s) { return senseFilter === 'all' || s.id === senseFilter; });
  const related = relatedOf(word, app.index);
  const poly = polyphoneOf(word.char);
  const hints = Array.isArray(word.gaokaoHints) ? word.gaokaoHints : [];
  const ancient = word.ancientModern && word.ancientModern.has ? (word.ancientModern.items || []) : [];
  const flex = word.flexUsage && word.flexUsage.has ? (word.flexUsage.items || []) : [];
  const masteredCount = senses.filter(function (s) {
    return senseMastery(s.id, app.progress, app.mastered, app.index).mastered;
  }).length;
  const catLabel = word.category
    + (CROSS_CATEGORY[word.char] ? '·兼' + CROSS_CATEGORY[word.char] : '')
    + (EXTRA_WORDS.indexOf(word.char) >= 0 ? '·补充' : '');
  const hasRelated = related.confuse.length + related.near.length + related.anti.length > 0;

  return (
    <section className="wordFullBrief" aria-label={'「' + word.char + '」在词库里的全部内容'}>
      <div className="wfbTitle">
        <b>词库里「{word.char}」的全部内容</b>
        <span className="wfbCount">{senses.length} 个义译</span>
      </div>

      <div className="wordDetailHead">
        <div className="wordDetailChar">{word.char}</div>
        <div>
          <div className="detailMetaRow">
            <h2>{word.char}</h2>
            <span className="freqTag">{word.pinyin}</span>
            <span className="posTag">{word.pos || word.category}</span>
            <span className="catTag">{catLabel}</span>
            {poly ? <span className="polyTag">多音</span> : null}
            {ancient.length ? <span className="guTag">古今异义</span> : null}
            {flex.length ? <span className="flexTag">词类活用</span> : null}
          </div>
          <p className="muted">{senses.length} 个义译 · 已掌握 {masteredCount}/{senses.length}</p>
        </div>
      </div>

      {word.summary ? <p className="wfbSummary">{word.summary}</p> : null}
      {word.examPoint ? <p className="examPointBox">{word.examPoint}</p> : null}

      {hints.length ? (
        <div className="wfbBox">
          <div className="wfbBoxHead">高考提示</div>
          {hints.map(function (h, i) {
            return (
              <p className="wfbLine" key={i}>
                <b>{h.type}</b>：{h.text}{h.ref ? <small>（{h.ref}）</small> : null}
              </p>
            );
          })}
        </div>
      ) : null}

      {/* 用法筛选：一词多义时给选项，点一个只看这一个翻译 / 用法的例句 */}
      {senses.length > 1 ? (
        <div className="posFilterBar senseFilterBar wfbSenseFilter">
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
        {shownSenses.map(function (s) {
          const units = senseUnitsOf(s.id, app.index);
          const m = senseMastery(s.id, app.progress, app.mastered, app.index);
          // 序号仍按该词全部义项的原始顺序，筛选单条时不会错乱
          const senseNo = senses.indexOf(s) + 1;
          return (
            <div className={'senseItem' + (m.mastered ? ' isMastered' : '')} key={s.id}>
              <div className="senseItemHead">
                <span className="senseNo">{senseNo}</span>
                <b className="senseGloss">{s.gloss}</b>
                <span className="posTag small">{s.pos}</span>
                {m.mastered ? <span className="masteredTag">已掌握</span> : null}
              </div>
              <p className="senseCov">
                现代义译：{shortModern(s.modern || s.gloss)}　·　共 {units.length} 条例句，已答对 {m.ok} 条
              </p>
              {s.scene ? <p className="senseEgScene">情景：{s.scene}</p> : null}
              {s.usageHint ? <p className="senseEgScene">辨析：{s.usageHint}</p> : null}
              {units.map(function (u) {
                return <EgLine key={u.exampleId} ex={u.example} />;
              })}
            </div>
          );
        })}
      </div>

      {hasRelated ? (
        <div className="relatedBox detailRelated">
          <div className="relatedHead">关联词 · 易混 / 近义 / 反义</div>
          {RELATED_ROWS.map(function (row) {
            const list = related[row.key];
            if (!list.length) return null;
            return (
              <p className={'relatedRow ' + row.key} key={row.key}>
                <b>{row.label}</b>
                <span className="relatedChips">
                  {list.map(function (it, i) {
                    return (
                      <span className="relatedChip static" key={i}>
                        {it.char}<small>{it.why}</small>
                      </span>
                    );
                  })}
                </span>
              </p>
            );
          })}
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
                <b>{it.type}</b>：{it.text}<small>{it.source}</small>
                {it.explanation ? <small>{it.explanation}</small> : null}
              </p>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
