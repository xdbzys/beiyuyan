/**
 * 《背文雁》共享 UI 组件（高考向：背诵 / 词库 / 错词本 / 句式 / 课文 / 我的）。
 *
 * 例句卡与词条卡只做文本展示，不渲染任何播放器或音频按钮。
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AppContext, appTip, categoryCount, CROSS_CATEGORY, EXTRA_WORDS, hasRelated,
  importanceOf, knowledgeTypesOf, missingKnowledgeTypes, polyphoneOf, relatedOf,
  senseNotes, senseUnitsOf, setTipSink, shortModern, sourceHasText, sourceTagsOf, useApp
} from './core.js';
import { APP_VERSION, RELEASE_NOTES } from './update.js';
import { ERROR_TEXT, TIP_COPY } from './constants/tips.js';

/* ------------------------------------------------------------------ *
 * 线性 SVG 图标（沿用参考项目同一套图标体系，去 emoji）
 * ------------------------------------------------------------------ */
const ICON_PATHS = {
  learn: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  library: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
  wrong: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
  pattern: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  source: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z M9 7h7 M9 11h5',
  me: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  sound: 'M11 5L6 9H2v6h4l5 4V5z M15.5 8.5a5 5 0 0 1 0 7 M18.5 5.5a9 9 0 0 1 0 13',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
  prev: 'M19 20L9 12l10-8v16z M5 19V5',
  next: 'M5 4l10 8-10 8V4z M19 5v14',
  sun: 'M12 1v2 M12 21v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M1 12h2 M21 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z',
  check: 'M20 6L9 17l-5-5',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4 12 14.01l-3-3',
  flame: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  eyeOff: 'M9.88 9.88a3 3 0 1 0 4.24 4.24 M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68 M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61 M2 2l20 20',
  close: 'M18 6L6 18 M6 6l12 12',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  trash: 'M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.3-4.3',
  refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15 6.7L3 16 M3 21v-5h5',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 16v-4 M12 8h.01',
  flag: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7',
  layers: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
  settings: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  scale: 'M12 3v18 M12 3a1.6 1.6 0 1 0 0 .01 M5 7h14 M12 7L4 7 M12 7l8 0 M3 7l2 7h-4z M21 7l-2 7h4z M9 21h6'
};

export function Icon(props) {
  const name = props.name || 'info';
  const size = props.size || 18;
  const d = ICON_PATHS[name] || ICON_PATHS.info;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'play' || name === 'pause' || name === 'prev' || name === 'next' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={props.style}
    >
      {d.split(' M').map(function (part, i) {
        return <path key={i} d={(i === 0 ? part : 'M' + part)} />;
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * 底部 Tab：仍是 7 个位置、单一常量（PRD §3.1 / P0-2）
 * 「导入」改造为「出处」，「扩展」按 PRD §3.1 重命名为「句式」并承载特殊句式知识页。
 * ------------------------------------------------------------------ */
export const TABS = [
  { id: 'learn', label: '背诵', icon: 'learn' },
  { id: 'library', label: '词库', icon: 'library' },
  { id: 'wrong', label: '错词本', icon: 'wrong' },
  { id: 'pattern', label: '句式', icon: 'pattern' },
  { id: 'source', label: '课文', alias: '课内文言文', icon: 'source' },
  { id: 'me', label: '我的', icon: 'me' }
];

export function TabBar() {
  const app = useApp();
  return (
    <nav className="tabbar" aria-label="底部导航">
      {TABS.map(function (t) {
        return (
          <button
            key={t.id}
            className={app.tab === t.id ? 'active' : ''}
            onClick={function () { app.setTab(t.id); }}
            aria-current={app.tab === t.id ? 'page' : undefined}
          >
            <span className="tabIcon"><Icon name={t.icon} size={21} /></span>
            <span className="tabLabel">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ *
 * 顶栏：词库范围 · 数据规模 · 深浅色切换（固定 56px，PRD §7.1）
 * ------------------------------------------------------------------ */
export function TopBar() {
  const app = useApp();
  const tabInfo = TABS.find(function (t) { return t.id === app.tab; }) || TABS[0];
  const theme = app.settings.theme === 'dark' ? 'dark' : (app.settings.theme === 'eye' ? 'eye' : 'light');
  // 三态循环：浅色 → 深色 → 护眼 → 浅色，按钮上写「点一下会变成什么」
  const nextTheme = theme === 'light' ? 'dark' : (theme === 'dark' ? 'eye' : 'light');
  const nextLabel = nextTheme === 'dark' ? '深色' : (nextTheme === 'eye' ? '护眼' : '浅色');
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">实词 {categoryCount('实词', app.words).staple} 必考 · 虚词 {categoryCount('虚词', app.words).staple} 必考 · {app.index.allUnits.length} 条例句</p>
        <h1>背文雁 <span className="topbarTab">/ {tabInfo.label}{tabInfo.alias ? '（' + tabInfo.alias + '）' : ''}</span></h1>
      </div>
      <button
        className="iconBtn themeBtn"
        onClick={function () {
          app.setSettings({ theme: nextTheme });
          appTip('已切换到' + nextLabel + '主题', '主题', 1200);
        }}
        title="切换主题：浅色 / 深色 / 护眼"
      >
        <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
        <span>{nextLabel}</span>
      </button>
    </header>
  );
}

/* ------------------------------------------------------------------ *
 * ProgressBar：current/total，来源可为「本轮题数」或「播放队列进度」
 * ------------------------------------------------------------------ */
export function ProgressBar(props) {
  const current = Math.max(0, Number(props.current || 0));
  const total = Math.max(0, Number(props.total || 0));
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <div className="progressBar">
      <div className="progressTrack"><div className="progressFill" style={{ width: pct + '%' }} /></div>
      <div className="progressInfo">
        <span>{props.label || '进度'} {current}/{total}</span>
        {props.extra ? <span>{props.extra}</span> : null}
        <span>{pct}%</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * WordCard 词条卡：char / pinyin / category / summary / 义项数 / 掌握度
 * ------------------------------------------------------------------ */
export function WordCard(props) {
  const app = useApp();
  const word = props.word;
  if (!word) return null;
  const senses = Array.isArray(word.senses) ? word.senses : [];
  const masteredCount = senses.filter(function (s) { return !!app.mastered[s.id]; }).length;
  const exampleCount = senses.reduce(function (n, s) { return n + senseUnitsOf(s.id, app.index).length; }, 0);
  return (
    <div
      className={'listItem wordCardItem' + (props.onClick ? ' clickable' : '')}
      onClick={props.onClick}
      role={props.onClick ? 'button' : undefined}
      tabIndex={props.onClick ? 0 : undefined}
      onKeyDown={function (e) { if (props.onClick && (e.key === 'Enter' || e.key === ' ')) props.onClick(); }}
    >
      <div className="wordCharBox">{word.char}</div>
      <div className="listItemMain">
        <div className="listItemTitle">
          <h3>{word.char}</h3>
          <span className="posTag">{word.pos || word.category}</span>
          <span className="freqTag">{word.pinyin}</span>
          <span className="catTag">
            {CROSS_CATEGORY[word.char] ? word.category + '·兼' + CROSS_CATEGORY[word.char] : word.category}
            {EXTRA_WORDS.indexOf(word.char) >= 0 ? '·补充' : ''}
          </span>
          {polyphoneOf(word.char) ? <span className="polyTag">多音</span> : null}
          {word.ancientModern && word.ancientModern.has && (word.ancientModern.items || []).length ? <span className="guTag">古今异义</span> : null}
          {masteredCount > 0 ? <span className="masteredTag">已掌握 {masteredCount}/{senses.length}</span> : null}
        </div>
        <p className="clamp2">{word.summary}</p>
        <small>{senses.length} 个义译 · {exampleCount} 条例句</small>
      </div>
      <div className="listActions"><Icon name="arrow" size={16} /></div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 目标字高亮（主题色底 + 下划线，PRD §7.1）
 * ------------------------------------------------------------------ */
export function HighlightedText(props) {
  const text = String(props.text || '');
  const char = String(props.targetChar || '');
  if (!char) return <span>{text}</span>;
  const parts = text.split(char);
  return (
    <span>
      {parts.map(function (p, i) {
        return (
          <React.Fragment key={i}>
            {i > 0 ? <mark className="targetChar">{char}</mark> : null}
            {p}
          </React.Fragment>
        );
      })}
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * ExampleCard 例句卡：目标字高亮、释义隐藏开关、出处行、出处跳转
 * ------------------------------------------------------------------ */
export function ExampleCard(props) {
  const app = useApp();
  const unit = props.unit || null;
  const ex = props.example || (unit && unit.example) || {};
  const char = props.targetChar || (unit && unit.word ? unit.word.char : '');
  const reveal = props.reveal !== false;
  const sourceTitle = props.sourceTitle || ex.source || '';
  // 只有课文已收录时才显示「课文原文」按钮，未收录不展示
  const hasText = sourceHasText(sourceTitle, app.texts);

  return (
    <article className={'exampleCard' + (props.className ? ' ' + props.className : '') + (reveal ? ' revealed' : '')}>
      <div className="exampleTopRow">
        <span className="exampleSource">{ex.source || '未标注出处'}{ex.author ? ' · ' + ex.author : ''}{ex.era ? ' · ' + ex.era : ''}</span>
        {ex.exam ? <span className="examBadge">高考真题</span> : null}
        {props.badge ? <span className="freqTag">{props.badge}</span> : null}
      </div>
      <p className="exampleText"><HighlightedText text={ex.text} targetChar={char} /></p>
      {reveal ? (
        <div className="exampleReveal">
          {ex.translation ? <p className="examplePair"><span className="exampleEn">{ex.translation}</span></p> : null}
          {ex.wordTranslation ? <p className="exampleZh">该字在此句中：{ex.wordTranslation}</p> : null}
          {ex.scene ? <p className="exampleScene"><b>情景：</b>{ex.scene}</p> : null}
          {ex.background ? <p className="exampleScene"><b>背景：</b>{ex.background}</p> : null}
          {ex.analysis ? <p className="exampleAnalysis"><b>句式分析：</b>{ex.analysis}</p> : null}
        </div>
      ) : null}
      <div className="exampleActions">
        {props.onOpenSource && hasText ? (
          <button className="smallBtn" onClick={function () { props.onOpenSource(sourceTitle); }}><Icon name="source" size={14} /> 课文原文</button>
        ) : null}
        {props.onOpenWord ? (
          <button className="smallBtn" onClick={props.onOpenWord}><Icon name="book" size={14} /> 词条</button>
        ) : null}
        {props.onOpenPattern ? (
          <button className="smallBtn" onClick={props.onOpenPattern}><Icon name="layers" size={14} /> 句式</button>
        ) : null}
        {props.extra ? props.extra : null}
      </div>
      {props.footnote ? <p className="exampleFootnote">{props.footnote}</p> : null}
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * 统一标签 / 知识类型胶囊（考频 · 知识类型 · 出处，旧数据无字段显示「待标注」）
 * ------------------------------------------------------------------ */
export function Tag(props) {
  return (
    <span className={'byyTag' + (props.tone ? ' tone-' + props.tone : '') + (props.muted ? ' isMuted' : '')}>
      {props.children}
    </span>
  );
}

export function KnowledgeTags(props) {
  const word = props.word;
  const sense = props.sense;
  if (!word) return null;
  const imp = importanceOf(word, appIndexFallback(props));
  const types = knowledgeTypesOf(word, sense, appIndexFallback(props));
  const srcs = props.sources || sourceTagsOf(word, sense, appIndexFallback(props));
  const missing = props.showMissing ? missingKnowledgeTypes(word, sense) : [];
  return (
    <div className="knowledgeTags" aria-label="知识标签">
      <Tag tone={imp.level === '高' ? 'high' : (imp.level === '中' ? 'mid' : 'low')}>{imp.label}</Tag>
      {types.map(function (t) { return <Tag key={t} tone="type">{t}</Tag>; })}
      {srcs.slice(0, props.maxSources || 2).map(function (s) { return <Tag key={s} tone="source">{s}</Tag>; })}
      {missing.map(function (m) { return <Tag key={m} muted>待标注：{m}</Tag>; })}
    </div>
  );
}
function appIndexFallback(props) {
  // 允许组件在纯单元测试中传 index，正常渲染时从 useApp 取
  try { return props.index || React.useContext(AppContext).index; } catch (e) { return props.index || null; }
}

/* ------------------------------------------------------------------ *
 * AnswerBox 解析区（唯一渲染函数，背诵页 / 错词本回顾 / 词条详情共用）
 * P2 折叠：默认只显示「义项释义 + 1 条核心例句」，
 * 古今异义 / 词类活用 / 多音 / 关联辨析 / 文化常识收进「展开更多」。
 * ------------------------------------------------------------------ */
const FEEDBACK_TEXT = Object.freeze({
  correct: '✓ 回答正确',
  wrong: '✕ 回答有误',
  approx: '≈ 按常见同义表述判对',
  rejudged: '已手滑改判（不计入当日新增题量）'
});

export function AnswerBox(props) {
  const app = useApp();
  const word = props.word;
  const sense = props.sense;
  const [expanded, setExpanded] = useState(!!props.defaultExpanded);

  useEffect(function () {
    setExpanded(!!props.defaultExpanded);
  }, [props.sense && props.sense.id, props.word && props.word.id]);

  if (!word || !sense) return null;

  const notes = senseNotes(word, sense);
  const poly = polyphoneOf(word.char);
  const comp = props.comp || sense.comp || '';
  const pos = props.pos || sense.pos || word.pos || '';
  const core = props.example || null;
  const coreEx = core && core.example ? core.example : null;
  const fb = props.feedback || '';
  const hasFolded = !!(notes.ancient.items.length || notes.flex.items.length || poly
    || (coreEx && (coreEx.scene || coreEx.background || coreEx.analysis || (props.moreExamples && props.moreExamples.length)))
    || hasRelated(word, app.index));
  const foldLabels = [];
  if (notes.ancient.items.length) foldLabels.push('古今异义');
  if (notes.flex.items.length) foldLabels.push('词类活用');
  if (poly) foldLabels.push('多音');
  if (hasRelated(word, app.index)) foldLabels.push('关联辨析');
  if (props.moreExamples && props.moreExamples.length) foldLabels.push('更多例句');

  return (
    <div className="answerBox">
      {fb ? (
        <div className={'answerFeedback feedback-' + fb} role="status" aria-live="polite">
          <b>{FEEDBACK_TEXT[fb] || fb}</b>
          {props.feedbackText ? <span>{props.feedbackText}</span> : null}
        </div>
      ) : null}

      <div className="answerHead">
        <h3><Icon name="check" size={16} /> {sense.gloss}</h3>
        <p className="answerMeta">{pos} · 本句作{comp}</p>
        <KnowledgeTags word={word} sense={sense} />
      </div>

      {coreEx ? (
        <div className="answerCoreEg">
          <div className="exampleTopRow">
            <span className="exampleSource">{coreEx.source || '未标注出处'}{coreEx.author ? ' · ' + coreEx.author : ''}</span>
            {coreEx.exam ? <span className="examBadge">高考真题</span> : null}
            <span className="byyTag tone-core">核心例句</span>
          </div>
          <p className="exampleText"><HighlightedText text={coreEx.text} targetChar={word.char} /></p>
          {coreEx.wordTranslation ? <p className="exampleZh">该字在此句中：{coreEx.wordTranslation}</p> : null}
          {coreEx.translation ? <p className="examplePair"><span className="exampleEn">{coreEx.translation}</span></p> : null}
          {props.onOpenSource && sourceHasText(coreEx.source || '', app.texts) ? (
            <button className="smallBtn" onClick={function () { props.onOpenSource(coreEx.source); }}><Icon name="source" size={14} /> 课文原文</button>
          ) : null}
        </div>
      ) : null}

      {hasFolded ? (
        <button
          className="answerFoldBtn byy-tap"
          aria-expanded={expanded}
          onClick={function () { setExpanded(!expanded); }}
        >
          {expanded ? '收起更多' : '展开更多' + (foldLabels.length ? '（' + foldLabels.join(' / ') + '）' : '')}
        </button>
      ) : null}

      {expanded ? (
        <div className="answerMore">
          {coreEx && coreEx.scene ? <p className="exampleScene"><b>情景：</b>{coreEx.scene}</p> : null}
          {coreEx && coreEx.background ? <p className="exampleScene"><b>背景：</b>{coreEx.background}</p> : null}
          {coreEx && coreEx.analysis ? <p className="exampleAnalysis"><b>句式分析：</b>{coreEx.analysis}</p> : null}
          {(props.moreExamples || []).map(function (u, i) {
            return <ExampleCard key={u.unitId || i} unit={u} reveal={false} badge="同类例句" />;
          })}

          {notes.ancient.items.length ? (
            <div className="noteLine guNote">
              <b>古今异义</b>
              {notes.ancient.items.map(function (it, i) {
                return <span key={i}>古「{it.ancient}」· 今「{it.modern}」<small>{it.text}</small></span>;
              })}
            </div>
          ) : null}

          {notes.flex.items.length ? (
            <div className="noteLine flexNote">
              <b>词类活用</b>
              {notes.flex.items.map(function (it, i) {
                return <span key={i}>{it.type}：{it.text}</span>;
              })}
            </div>
          ) : null}

          {poly ? (
            <div className="noteLine polyNote">
              <b>多音</b>
              <span>{poly.readings.map(function (r) { return r.py + ' ' + shortModern(r.meaning); }).join('；')}</span>
            </div>
          ) : null}

          {(() => {
            const rel = relatedOf(word, app.index);
            const rows = [];
            if (rel.confuse.length) rows.push({ key: 'confuse', label: '易混', items: rel.confuse });
            if (rel.near.length) rows.push({ key: 'near', label: '近义', items: rel.near });
            if (rel.anti.length) rows.push({ key: 'anti', label: '反义', items: rel.anti });
            if (!rows.length) return null;
            return (
              <div className="relatedBox">
                {rows.map(function (row) {
                  return (
                    <div className={'relatedRow ' + row.key} key={row.key}>
                      <b>{row.label}</b>
                      <span className="relatedChips">
                        {row.items.map(function (it, i) {
                          return (
                            <button
                              key={i}
                              className="relatedChip"
                              title={it.why || ''}
                              onClick={props.onOpenWord ? function () { props.onOpenWord(it.char); } : undefined}
                            >
                              {it.char}
                            </button>
                          );
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {props.nextReview ? <p className="hintTip nextReviewLine">{props.nextReview}</p> : null}
          {props.microQuiz ? <div className="microQuiz">{props.microQuiz}</div> : null}
        </div>
      ) : (props.nextReview ? <p className="hintTip nextReviewLine">{props.nextReview}</p> : null)}

      <div className="answerActions">
        {props.actions}
        {props.onRejudge ? (
          <button className="smallBtn rejudgeBtn" onClick={props.onRejudge}>
            {props.rejudgeLabel || '手滑改判'}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * appTip 提示卡（全 App 唯一提示入口，禁用 alert）
 * ------------------------------------------------------------------ */
export function TipLayer() {
  const [tip, setTip] = useState(null);
  useEffect(function () {
    setTipSink(function (payload) {
      const id = Date.now() + Math.random();
      setTip({ text: payload.text, title: payload.title, id: id });
      if (payload.autoCloseMs > 0) {
        setTimeout(function () {
          setTip(function (cur) { return cur && cur.id === id ? null : cur; });
        }, payload.autoCloseMs);
      }
    });
    return function () { setTipSink(null); };
  }, []);
  if (!tip) return null;
  return (
    <div className="tipOverlay" onClick={function () { setTip(null); }}>
      <div className="tipCard" onClick={function (e) { e.stopPropagation(); }} role="dialog" aria-modal="true">
        <div className="tipHead"><span className="ic"><Icon name="info" size={18} /></span>{tip.title}</div>
        <p className="tipBody">{tip.text}</p>
        <button className="tipOk" onClick={function () { setTip(null); }}>知道了</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 统一空态 / 错误态 / 页内 Tip / 设置行（P2 组件化，文案集中管理）
 * ------------------------------------------------------------------ */
export const EMPTY_COPY = Object.freeze({
  learn: { title: '当前筛选条件下没有可练习的例句', desc: '请调整词库 / 词性 / 例句范围，或一键重置筛选。', action: '重置筛选' },
  wrong: { title: '错词本还是空的', desc: '答错和模糊的词会自动收进来，这里只刷错题。', action: '去背诵' },
  library: { title: '没有匹配的词条', desc: '请调整搜索词或切换词性 / 知识类型筛选。', action: '清空筛选' },
  pattern: { title: '没有匹配的句式', desc: '请调整搜索词或切换句式分类。', action: '重置筛选' },
  source: { title: '暂无收录课文', desc: '请切换学段或调整搜索词。', action: '重置筛选' },
  review: { title: '暂无可温习的题目', desc: '先完成若干题，或回到背诵页成套练习。', action: '去背诵' }
});

export const ERROR_COPY = Object.freeze({
  update: { title: '检查更新失败', desc: ERROR_TEXT.network + '；不影响离线背诵与学习记录。', action: '重试' },
  backup: { title: '备份解析失败', desc: ERROR_TEXT.backupBroken, action: '返回' }
});

export function EmptyState(props) {
  const copy = EMPTY_COPY[props.kind] || EMPTY_COPY.library;
  return (
    <div className="byyState emptyState" role="status">
      <span className="stateIcon"><Icon name={props.icon || 'info'} size={26} /></span>
      <h3>{props.title || copy.title}</h3>
      <p>{props.desc || copy.desc}</p>
      {props.onAction ? (
        <button className="primary byy-tap" onClick={props.onAction}>{props.action || copy.action}</button>
      ) : null}
      {props.extra}
    </div>
  );
}

export function ErrorState(props) {
  const copy = ERROR_COPY[props.kind] || ERROR_COPY.update;
  return (
    <div className="byyState errorState" role="alert">
      <span className="stateIcon"><Icon name="info" size={26} /></span>
      <h3>{props.title || copy.title}</h3>
      <p>{props.text || props.desc || copy.desc}</p>
      <div className="stateActions">
        {props.onRetry ? <button className="primary byy-tap" onClick={props.onRetry}>{props.action || copy.action}</button> : null}
        {props.onBack ? <button className="navBtn byy-tap" onClick={props.onBack}>返回</button> : null}
      </div>
    </div>
  );
}

export function PageTip(props) {
  const tipKey = props.tipKey || ('byy_tip_' + props.id);
  const [visible, setVisible] = useState(function () {
    try { return window.localStorage.getItem(tipKey) !== 'done'; } catch (e) { return false; }
  });
  useEffect(function () {
    if (!visible) return undefined;
    const ms = Number(props.autoCloseMs || 0);
    if (!(ms > 0)) return undefined;
    const timer = setTimeout(function () { setVisible(false); }, ms);
    return function () { clearTimeout(timer); };
  }, [visible, props.autoCloseMs]);
  if (!visible) return null;
  function dismiss(forever) {
    if (forever) {
      try { window.localStorage.setItem(tipKey, 'done'); } catch (e) { /* 忽略 */ }
    }
    setVisible(false);
    if (props.onClose) props.onClose();
  }
  return (
    <div className="pageTip" role="status" aria-live="polite">
      <Icon name="info" size={16} />
      <span>{props.text || TIP_COPY[props.id] || ''}</span>
      <button className="tipLink" onClick={function () { dismiss(true); }}>不再提示</button>
      <button className="tipClose" aria-label="关闭提示" onClick={function () { dismiss(false); }}><Icon name="close" size={14} /></button>
    </div>
  );
}

export function SettingsRow(props) {
  return (
    <div className="settingsRow">
      <div className="settingsRowText">
        <b>{props.label}</b>
        {props.desc ? <small>{props.desc}</small> : null}
      </div>
      <div className="settingsRowControl">{props.children}</div>
    </div>
  );
}

/** 数据重置等危险操作的确认弹层（应用内卡片，不使用 confirm/alert）。 */
export function ConfirmLayer(props) {
  const state = props.state;
  if (!state) return null;
  return (
    <div className="modal" onClick={props.onClose}>
      <div className="modalContent" onClick={function (e) { e.stopPropagation(); }} role="dialog" aria-modal="true">
        <div className="modalHeader"><h3>{state.title || '请确认'}</h3><button className="closeBtn" onClick={props.onClose}><Icon name="close" size={15} /></button></div>
        <p className="muted">{state.text}</p>
        <div className="modalActions">
          <button className="navBtn fullWidth" onClick={props.onClose}>取消</button>
          <button className="dangerGhost fullWidth" onClick={function () { if (state.onOk) state.onOk(); props.onClose(); }}>确认</button>
        </div>
      </div>
    </div>
  );
}

/** 分段控件（沿用参考项目 .segmented 视觉）。 */
export function Segmented(props) {
  const options = Array.isArray(props.options) ? props.options : [];
  return (
    <div className="segmented">
      {options.map(function (o) {
        return (
          <button key={o.value} className={props.value === o.value ? 'active' : ''} onClick={function () { props.onChange(o.value); }}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 横向滚轮选择器（v1.12.0）
 * 左右拖动 / 鼠标滚轮 / 点击某项 / 方向键都能选，选中项吸附到中间高亮框；
 * 复用项目已有的 .wheelPicker / .wheelStrip / .wheelItem 视觉（参考项目 v2.70.0）。
 * 用于「下一题间隔」这类档位较多的设置，比并排按钮更省空间、也更像背群英。
 * ------------------------------------------------------------------ */
export const WHEEL_ITEM_WIDTH = 72;

export function WheelPicker(props) {
  const options = Array.isArray(props.options) ? props.options : [];
  const itemW = Number(props.itemWidth) || WHEEL_ITEM_WIDTH;
  const value = props.value;
  let index = 0;
  for (let i = 0; i < options.length; i += 1) {
    if (options[i].value === value) { index = i; break; }
  }

  const boxRef = useRef(null);
  const movedRef = useRef(false);
  const cleanupRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [dragX, setDragX] = useState(null);

  // 布局阶段就量宽度，避免首帧条带偏移闪一下；容器尺寸变化后重新居中。
  useLayoutEffect(function () {
    const el = boxRef.current;
    if (!el) return undefined;
    function measure() { setWidth(el.clientWidth || 0); }
    measure();
    const RO = typeof window !== 'undefined' ? window.ResizeObserver : null;
    let ro = null;
    if (RO) { ro = new RO(measure); ro.observe(el); }
    else if (typeof window !== 'undefined') window.addEventListener('resize', measure);
    return function () {
      if (ro) ro.disconnect();
      else if (typeof window !== 'undefined') window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(function () {
    return function () { if (cleanupRef.current) cleanupRef.current(); };
  }, []);

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function offsetFor(idx) { return width / 2 - (idx + 0.5) * itemW; }
  function selectAt(idx) {
    if (!options.length) return;
    const i = clamp(Math.round(idx), 0, options.length - 1);
    if (props.onChange) props.onChange(options[i].value);
  }

  // React 的合成 wheel 事件是 passive，preventDefault 不生效，这里用原生监听。
  useEffect(function () {
    const el = boxRef.current;
    if (!el) return undefined;
    function onWheel(e) {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      if (e.preventDefault) e.preventDefault();
      selectAt(index + (d > 0 ? 1 : -1));
    }
    el.addEventListener('wheel', onWheel, { passive: false });
    return function () { el.removeEventListener('wheel', onWheel); };
  }, [index, options, itemW, width]);

  /** 拖动在 window 上收尾：手指移出条带也不会丢事件，且不影响子项的点击。 */
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const start = { x: e.clientX, off: offsetFor(index), moved: false, id: e.pointerId };
    movedRef.current = false;
    if (cleanupRef.current) cleanupRef.current();
    setDragX(start.off);
    const minOff = offsetFor(options.length - 1);
    const maxOff = offsetFor(0);
    function move(ev) {
      if (ev.pointerId !== start.id) return;
      const dx = ev.clientX - start.x;
      if (Math.abs(dx) > 4) { start.moved = true; movedRef.current = true; }
      setDragX(clamp(start.off + dx, minOff, maxOff));
    }
    function up(ev) {
      if (ev.pointerId !== start.id) return;
      if (start.moved) {
        const off = clamp(start.off + (ev.clientX - start.x), minOff, maxOff);
        selectAt((width / 2 - off) / itemW - 0.5);
      }
      finish();
    }
    function finish() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      cleanupRef.current = null;
      setDragX(null);
    }
    cleanupRef.current = finish;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      selectAt(index + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Home') { e.preventDefault(); selectAt(0); }
    else if (e.key === 'End') { e.preventDefault(); selectAt(options.length - 1); }
  }

  const off = dragX === null ? offsetFor(index) : dragX;
  return (
    <div
      ref={boxRef}
      className="wheelPicker"
      role="listbox"
      tabIndex={0}
      aria-label={props.ariaLabel || '滚轮选择'}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <div className="wheelHighlight" />
      <div
        className={'wheelStrip' + (dragX === null ? ' anim' : '')}
        style={{ transform: 'translateX(' + off + 'px)' }}
      >
        {options.map(function (o, i) {
          return (
            <div
              key={o.value}
              role="option"
              aria-selected={i === index}
              className={'wheelItem' + (i === index ? ' on' : '')}
              style={{ width: itemW + 'px' }}
              onClick={function () {
                if (movedRef.current) { movedRef.current = false; return; }
                selectAt(i);
              }}
            >{o.label}</div>
          );
        })}
      </div>
    </div>
  );
}

/** 分类 chip 行。 */
export function ChipRow(props) {
  const items = Array.isArray(props.items) ? props.items : [];
  return (
    <div className="typeFilterRow">
      {items.map(function (it) {
        return (
          <button key={it.value} className={'typeFilterBtn' + (props.value === it.value ? ' active' : '')} onClick={function () { props.onChange(it.value); }}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 开屏更新提示
 * 打开软件后静默检查到新版本时弹一次；「不再提示 vX」写入 settings，
 * 同一版本号不再弹，换新版本仍会提示。关掉总开关则不弹。
 * v1.10：弹窗只提示，绝不自动更新；点「立即更新」才调用 applyUpdate。
 * ------------------------------------------------------------------ */
export function UpdateSplash() {
  const app = useApp();
  const [closed, setClosed] = useState(false);
  const update = app.update || {};
  const apk = update.apk;
  if (!apk || !apk.hasUpdate || closed) return null;
  if (update.justUpdated) return null;
  if (app.settings.splashUpdate === false) return null;
  const code = Number(apk.versionCode) || 0;
  if (code && code <= (Number(app.settings.skipUpdateCode) || 0)) return null;
  const lines = String(apk.changelog || '').split('\n').filter(function (s) { return !!s.trim(); }).slice(0, 6);
  const kb = apk.apkSize > 0 ? Math.round(apk.apkSize / 1024) : 0;

  return (
    <div className="splashMask" role="dialog" aria-modal="true" aria-label="发现新版本">
      <div className="splashCard">
        <div className="splashHead">
          <span className="splashIcon"><Icon name="arrow" size={17} /></span>
          <div className="splashTitleBox">
            <h3>发现新版本 v{apk.version}</h3>
            <p>当前 v{APP_VERSION}{kb ? ' · 新包 ' + kb + ' KB' : ''}</p>
          </div>
        </div>
        {lines.length ? (
          <div className="splashLog">
            {lines.map(function (line, i) { return <div className="splashLogLine" key={i}>{line}</div>; })}
          </div>
        ) : null}
        <p className="splashNote">
          {update.apkCached
            ? '安装包已下载并校验完成，点击即可直接打开安装界面，不会重复下载。'
            : '此处仅作版本提示，不会自动更新；点击「立即更新」后才会下载安装包。'}
        </p>
        <div className="splashBtns">
          <button className="primary" onClick={function () { setClosed(true); if (update.applyUpdate) update.applyUpdate(); }}>
            {update.apkCached ? '打开安装界面' : '立即更新'}
          </button>
          <button className="navBtn" onClick={function () { setClosed(true); }}>以后再说</button>
        </div>
        <button
          className="splashSkip"
          onClick={function () { app.setSettings({ skipUpdateCode: code }); setClosed(true); }}
        >
          不再提示 v{apk.version}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 更新完成提示（v1.10）
 * 版本号发生变化后的第一次打开弹一次，附上本次功能更新日志。
 * 日志来自离线内置的 RELEASE_NOTES，断网也能看。
 * ------------------------------------------------------------------ */
export function UpdateDoneNotice() {
  const app = useApp();
  const update = app.update || {};
  const info = update.justUpdated;
  if (!info) return null;
  const release = RELEASE_NOTES.find(function (r) { return r.version === 'v' + APP_VERSION; }) || RELEASE_NOTES[0];
  const lines = release ? release.items : [];

  return (
    <div className="splashMask" role="dialog" aria-modal="true" aria-label="更新完成">
      <div className="splashCard">
        <div className="splashHead">
          <span className="splashIcon"><Icon name="check" size={17} /></span>
          <div className="splashTitleBox">
            <h3>已更新到 v{APP_VERSION}</h3>
            <p>从 v{info.from} 升级 · 本次更新内容</p>
          </div>
        </div>
        <div className="splashLog">
          {lines.map(function (line, i) { return <div className="splashLogLine" key={i}>{line}</div>; })}
        </div>
        <div className="splashBtns">
          <button className="primary" onClick={function () { if (update.dismissUpdated) update.dismissUpdated(); }}>知道了</button>
        </div>
      </div>
    </div>
  );
}
