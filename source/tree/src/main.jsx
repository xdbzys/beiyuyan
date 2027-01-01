/**
 * 《背文雁》入口 + 全局状态容器（App）。
 *
 * 技术栈：React 19 + Vite 6 + vite-plugin-singlefile，构建为全内联单文件 HTML。
 * 纯前端 localStorage 持久化；核心业务零外部网络请求（无 CDN / 字体 / 图片 /
 * token / 密钥）。唯一联网行为是 src/update.js 的旁路版本清单检查：
 * UPDATE_BASE 为空、清单不可达或校验失败时完全跳过，不影响离线背诵主流程。
 *
 * 英语版专属能力（音标与英文音源、词形变化、词族/词根词缀/同反义、拼写/短语、
 * OCR/PDF 导入、AI 接口、离线英文语音包、老 WebView ES5 兼容层、头像等）仍不引入。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import {
  AppContext, KEYS, appTip, buildIndex, loadJSON, loadSettings, texts,
  restoreFromIndexedDb, restoreFromLocalOrFile, saveJSON, saveSnapshot,
  sources, syntaxPatterns, words
} from './core.js';
import { useUpdateCheck } from './update.js';
import { ConfirmLayer, PageTip, TabBar, TipLayer, TopBar, UpdateDoneNotice, UpdateSplash } from './ui.jsx';
import { Onboarding } from './onboarding.jsx';
import { LearnPage } from './pagesLearn.jsx';
import { LibraryPage, TextPage, WrongPage } from './pagesLibrary.jsx';
import { MePage, PatternPage } from './pagesExtra.jsx';

function asArray(value) { return Array.isArray(value) ? value : []; }
function asObject(value) { return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }

/* 启动同步自愈必须在各 state 初始化之前完成：若 WebView / 浏览器把业务
   localStorage 清空了，但 App 私有文件备份或本地快照还在，先写回主 key，
   下面的 loadJSON / loadSettings 就能照常读到原来的进度与错词本。 */
try { restoreFromLocalOrFile(); } catch (e) { /* 静默，不阻塞启动 */ }

/** 写入失败只提示一次，避免反复弹窗打断背诵；数据本身还有快照兜底。 */
let storageWarned = false;
function persist(key, value) {
  if (!saveJSON(key, value) && !storageWarned) {
    storageWarned = true;
    appTip('本地存储写入失败，建议到「我的」导出备份', '数据保护', 3200);
  }
}

function App() {
  // 数据索引只构建一次，全部页面共享同一份 wordBank.js 派生数据。
  const index = useMemo(function () { return buildIndex(); }, []);

  const [tab, setTab] = useState('learn');
  const [settings, setSettingsState] = useState(loadSettings);
  const [progress, setProgress] = useState(function () { return asObject(loadJSON(KEYS.progress, {})); });
  const [mastered, setMastered] = useState(function () { return asObject(loadJSON(KEYS.mastered, {})); });
  const [srs, setSrs] = useState(function () { return asObject(loadJSON(KEYS.srs, {})); });
  const [wrongItems, setWrongItems] = useState(function () { return asArray(loadJSON(KEYS.wrongItems, [])); });
  const [studyLog, setStudyLog] = useState(function () { return asArray(loadJSON(KEYS.studyLog, [])); });
  const [studyWordsLog, setStudyWordsLog] = useState(function () { return asArray(loadJSON(KEYS.studyWordsLog, [])); });
  const [practiceMode, setPracticeMode] = useState(function () { return loadJSON(KEYS.practiceMode, 'context-sense'); });
  const [nav, setNavState] = useState({
    detailWordId: null,
    patternFocusId: null,
    sourceFocus: null,
    reviewUnits: null,
    reviewOpen: false,
    reviewFromTab: null,
    libraryChapterId: null
  });
  const [confirmState, setConfirmState] = useState(null);

  // 版本更新控制器在根组件挂载：启动延迟 2 秒静默检查一次，状态经 context 传给「我的」页。
  const update = useUpdateCheck();

  // localStorage 持久化：主 key + 影子备份双写，写入失败给一次轻提示。
  useEffect(function () { persist(KEYS.settings, settings); }, [settings]);
  useEffect(function () { persist(KEYS.progress, progress); }, [progress]);
  useEffect(function () { persist(KEYS.mastered, mastered); }, [mastered]);
  useEffect(function () { persist(KEYS.srs, srs); }, [srs]);
  useEffect(function () { persist(KEYS.wrongItems, wrongItems); }, [wrongItems]);
  useEffect(function () { persist(KEYS.studyLog, studyLog); }, [studyLog]);
  useEffect(function () { persist(KEYS.studyWordsLog, studyWordsLog); }, [studyWordsLog]);
  useEffect(function () { persist(KEYS.practiceMode, practiceMode); }, [practiceMode]);

  // 全量自动快照：业务数据变化后 1.2 秒写一次（防抖），镜到软件版私有文件
  // 与网页版 IndexedDB。答题时连续 setState 不会反复序列化大对象；
  // 但连续答题会不断重启防抖，故加 5 秒上限——距上次快照够久就立即写，
  // 保证快照最多滞后 5 秒，localStorage 被整体清空时也能恢复较新的数据。
  const lastSnapshotAtRef = useRef(0);
  useEffect(function () {
    const data = {
      progress: progress, settings: settings, practiceMode: practiceMode,
      studyLog: studyLog, studyWordsLog: studyWordsLog, wrongItems: wrongItems,
      mastered: mastered, srs: srs
    };
    const writeSnapshot = function () {
      saveSnapshot(data);
      lastSnapshotAtRef.current = Date.now();
    };
    if (Date.now() - lastSnapshotAtRef.current >= 5000) {
      writeSnapshot();
      return undefined;
    }
    const timer = setTimeout(writeSnapshot, 1200);
    return function () { clearTimeout(timer); };
  }, [progress, settings, practiceMode, studyLog, studyWordsLog, wrongItems, mastered, srs]);

  useEffect(function () {
    const theme = settings.theme === 'dark' ? 'dark' : (settings.theme === 'eye' ? 'eye' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#17151a' : (theme === 'eye' ? '#dfe9dc' : '#f4eee1'));
    }
  }, [settings.theme]);

  // 字号倍率：通过全局 CSS 变量 --byy-font-scale 生效，并记入设置持久化。
  useEffect(function () {
    const scale = Number(settings.fontScale);
    const value = Number.isFinite(scale) && scale >= 0.85 && scale <= 1.25 ? scale : 1;
    document.documentElement.style.setProperty('--byy-font-scale', String(value));
    try { window.localStorage.setItem('byy_font_scale', String(value)); } catch (e) { /* 忽略 */ }
  }, [settings.fontScale]);

  // 切换底部 Tab 时回到页面顶部，避免上一页的滚动位置带到新页面（如答题滚到题目后切词库）。
  useEffect(function () {
    if (nav.reviewOpen && nav.reviewUnits && nav.reviewUnits.length) return;
    try { window.scrollTo(0, 0); } catch (e) { /* 忽略 */ }
  }, [tab]);

  /** 设置与导航都用「补丁合并」，避免调用方传部分字段时覆盖其余状态。 */
  function patchSettings(patch) {
    setSettingsState(function (prev) {
      return Object.assign({}, prev, typeof patch === 'function' ? patch(prev) : patch);
    });
  }
  function patchNav(patch) {
    setNavState(function (prev) {
      return Object.assign({}, prev, typeof patch === 'function' ? patch(prev) : patch);
    });
  }

  function openDetail(wordId) { patchNav({ detailWordId: wordId }); setTab('library'); }
  function closeDetail() { patchNav({ detailWordId: null }); }
  function openPattern(patternId) { patchNav({ patternFocusId: patternId }); setTab('pattern'); }
  // 例句出处 → 课内文言文：篇名去掉书名号后精确/模糊匹配已收录全文的篇目；
  // 命中则直接定位到该文章详情，未收录则回到篇目列表。
  function openSource(title) {
    const clean = String(title || '').replace(/[《》]/g, '').trim();
    if (!clean) return;
    // 精确匹配
    let hit = texts.find(function (t) { return t.title === clean; });
    // 包含匹配：source 标题包含课文标题或反过来
    if (!hit) {
      hit = texts.find(function (t) {
        return clean.indexOf(t.title) >= 0 || t.title.indexOf(clean) >= 0;
      });
    }
    // 取首词匹配（处理「论语·学而」这类带子篇名的出处）
    if (!hit && clean.length >= 2) {
      const head = clean.split(/[·，,]/)[0];
      hit = texts.find(function (t) { return t.title.indexOf(head) >= 0 || head.indexOf(t.title) >= 0; });
    }
    patchNav({ sourceFocus: hit ? hit.id : null });
    setTab('source');
  }
  // 温习：打开「独立温习界面」（像背群英一样进入一个专门界面），而不是跳到背诵页。
  // 复用 LearnPage 的答题流程，但由 nav.reviewOpen 决定渲染为全屏独立界面；
  // 记住来源 Tab，退出温习后回到用户原来的位置（我的 / 词库 / 错词本等）。
  function startReview(units) {
    patchNav({
      reviewUnits: Array.isArray(units) ? units : [],
      reviewOpen: true,
      reviewFromTab: tab
    });
  }
  function clearReview() {
    const back = nav.reviewFromTab || 'learn';
    patchNav({ reviewUnits: null, reviewOpen: false, reviewFromTab: null });
    setTab(back);
  }
  function askConfirm(title, text, onOk) { setConfirmState({ title: title, text: text, onOk: onOk }); }

  /* ------------------------------------------------------------------ *
   * 返回键逐级返回（手机实体返回键 / 安卓 WebView 壳）
   * 单页应用没有多页历史，webView.canGoBack() 永远为 false，
   * 旧逻辑一次返回就退出应用。这里由应用自己维护一层「能否再退一级」：
   * 子页（课文详情里点开的字等）可注册临时 handler 优先消费返回键；
   * 否则按 Tab / 详情 / 温习的层级逐级返回，直到回到背诵首页才退出。
   * ------------------------------------------------------------------ */
  // 子页临时 handler 用 ref（由子组件经 context 异步注册，独立于本组件渲染）。
  const backHandlerRef = useRef(null);

  // 只写 ref，不触发重渲染：注册 / 注销都伴随页面自身状态变化（会重渲染），
  // 下方无依赖的 effect 每次渲染都会重新上报；避免 setState → 新 context → effect 重跑的循环。
  function setBackHandler(fn) {
    backHandlerRef.current = fn;
  }

  // 每次渲染都用「当次闭包」重建 window.__wenyanBack：直接捕获本次渲染的
  // confirmState / nav / tab / 各动作函数，避免用 ref 手动同步 state 带来的时序错位。
  // 返回键优先级：确认弹层 > 子页临时 handler > 词条/句式/课文详情 > 温习 > 非背诵 Tab > 退出。
  useEffect(function () {
    function goBackOneLevel() {
      // 最高优先级：确认弹层 / 子页临时覆盖层
      if (confirmState) { setConfirmState(null); return true; }
      if (backHandlerRef.current) {
        const consumed = backHandlerRef.current();
        if (consumed) return true;
      }
      if (nav.detailWordId) { closeDetail(); return true; }
      if (nav.patternFocusId) { patchNav({ patternFocusId: null }); return true; }
      if (nav.sourceFocus) { patchNav({ sourceFocus: null }); return true; }
      if (nav.reviewOpen || nav.reviewUnits) { clearReview(); return true; }
      if (tab !== 'learn') { setTab('learn'); return true; }
      return false;
    }
    window.__wenyanBack = goBackOneLevel;

    const level = !!confirmState
      || !!backHandlerRef.current
      || !!(nav.detailWordId || nav.patternFocusId || nav.sourceFocus || nav.reviewOpen || nav.reviewUnits)
      || (tab !== 'learn');
    try {
      if (window.WenyanBack && window.WenyanBack.setState) window.WenyanBack.setState(level);
    } catch (e) { /* 网页版无此桥接，忽略 */ }
  });

  const contextValue = {
    index: index,
    words: words,
    syntaxPatterns: syntaxPatterns,
    texts: texts,
    sources: sources,
    settings: settings,
    setSettings: patchSettings,
    progress: progress,
    setProgress: setProgress,
    mastered: mastered,
    setMastered: setMastered,
    srs: srs,
    setSrs: setSrs,
    wrongItems: wrongItems,
    setWrongItems: setWrongItems,
    studyLog: studyLog,
    setStudyLog: setStudyLog,
    studyWordsLog: studyWordsLog,
    setStudyWordsLog: setStudyWordsLog,
    practiceMode: practiceMode,
    setPracticeMode: setPracticeMode,
    nav: nav,
    setNav: patchNav,
    tab: tab,
    setTab: setTab,
    openDetail: openDetail,
    closeDetail: closeDetail,
    openPattern: openPattern,
    openSource: openSource,
    startReview: startReview,
    clearReview: clearReview,
    askConfirm: askConfirm,
    setBackHandler: setBackHandler,
    update: update
  };

  function renderPage() {
    switch (tab) {
      case 'library': return <LibraryPage />;
      case 'wrong': return <WrongPage />;
      case 'pattern': return <PatternPage />;
      case 'source': return <TextPage />;
      case 'me': return <MePage />;
      default: return null;
    }
  }

  // 温习独立界面：nav.reviewOpen 时以全屏独立形态渲染 LearnPage，
  // 隐藏全局顶栏 / 底部 Tab / 其他页面（像背群英那样进入一个专门界面，而非停留在背诵页）。
  const reviewing = !!(nav.reviewOpen && nav.reviewUnits && nav.reviewUnits.length);

  return (
    <AppContext.Provider value={contextValue}>
      <div className={'app' + (reviewing ? ' appReviewing' : '')}>
        {reviewing ? null : <TopBar />}
        {/*
          背诵页常驻挂载、只是隐藏：切到词库 / 错词本再切回来时，
          本轮队列、当前题、已答记录、进度条都保持原样，
          不会因为组件重新挂载而重新抽题（这是「切 Tab 就换词」的根因）。
          其余页面仍按需渲染，不额外占用内存。

          温习时 LearnPage 以 standalone 独立界面形态全屏渲染（自带顶栏 / 进度 / 退出），
          此时 active 恒为 true，答题计时与音量键翻题照常工作。
        */}
        <div className={
          'pagePane' +
          (reviewing ? ' pagePaneReview' : (tab === 'learn' ? '' : ' pagePaneHidden'))
        } aria-hidden={reviewing || tab === 'learn' ? undefined : 'true'}>
          <LearnPage active={reviewing || tab === 'learn'} standalone={reviewing} />
        </div>
        {reviewing ? null : (tab === 'learn' ? null : (
          <div className="pageSwap" key={tab}>{renderPage()}</div>
        ))}
        {reviewing ? null : <TabBar />}
        <TipLayer />
        <ConfirmLayer state={confirmState} onClose={function () { setConfirmState(null); }} />
        <UpdateDoneNotice />
        <UpdateSplash />
        {(update.applyResult === 'ready' || update.downloadStatus === 'ready')
          ? <PageTip id="update" text="新版本已就绪，下次启动生效。" autoCloseMs={6000} /> : null}
        <Onboarding />
      </div>
    </AppContext.Provider>
  );
}

/**
 * 单文件产物把内联脚本放在 <head>：普通 script 会在解析到此处立即执行，
 * 此时 <div id="root"> 还没生成。统一等到 DOMContentLoaded 后再挂载，
 * 既保证 file:// 双击可用（不使用 type="module"），也不依赖脚本所在位置。
 */
function mountApp() {
  const rootElement = document.getElementById('root');
  if (!rootElement) return;
  createRoot(rootElement).render(<App />);
}

/* 网页版再补一层异步自愈：localStorage 被清但 IndexedDB 镜像还在时恢复。
   带 900ms 超时兜底，软件版与单文件版会立即跳过，绝不拖慢开屏。 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    restoreFromIndexedDb(900).then(mountApp).catch(mountApp);
  }, { once: true });
} else {
  restoreFromIndexedDb(900).then(mountApp).catch(mountApp);
}
