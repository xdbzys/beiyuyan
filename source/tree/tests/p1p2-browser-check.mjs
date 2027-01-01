/**
 * P1/P2 增量优化浏览器端到端实测（CDP，file:// 单文件版）。
 * 覆盖：页内 Tip、AnswerBox 折叠 + 核心例句 + 微练习、手滑改判不增题量、
 *       断点续学、错词本筛选/排序/重测、词库防抖搜索/最近查看/知识标签、
 *       我的页字号滑块/主题/周报与遗忘率、正式术语与零 JS 异常。
 *
 * 前置：Chromium 以 --remote-debugging-port=9444 启动，且已构建 /workspace/背文雁.html。
 */
const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/背文雁.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
function assert(ok, label, detail = '') {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (detail ? '  ' + detail : ''));
  if (!ok) fails += 1;
}

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const cdp = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => cdp.addEventListener('open', r, { once: true }));
  let seq = 0, pending = new Map(), exceptions = [];
  cdp.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  });
  const send = (method, params) => new Promise((res) => {
    const id = ++seq; pending.set(id, res);
    cdp.send(JSON.stringify({ id, method, params: params || {} }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (!r) throw new Error('CDP 返回错误: ' + expr.slice(0, 80));
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + expr.slice(0, 100));
    return r.result.value;
  };
  const click = (re) => ev(`(function(){var b=Array.from(document.querySelectorAll('button')).find(function(x){return ${re}.test(x.textContent);});if(b){b.click();return true;}return false;})()`);
  const body = () => ev('document.body.innerText');

  await send('Runtime.enable');
  await send('Page.enable');
  // 先落地到 file:// 页面，才有可用的 localStorage 源
  await send('Page.navigate', { url: FILE_URL });
  await sleep(800);
  await ev(`localStorage.setItem('byy_onboarding_v1','done');
    localStorage.removeItem('byy_tip_learn');
    localStorage.removeItem('byy_learn_state');
    localStorage.removeItem('byy_recent_words');
    localStorage.removeItem('byy_wrong_filter');
    localStorage.setItem('wenyan_settings', JSON.stringify({theme:'light',fontScale:1,askComp:true,q2Mode:'choice',autoNext:false}));
    localStorage.setItem('wenyan_study_log','[]');
    localStorage.setItem('wenyan_wrong_items','[]');`);
  await send('Page.navigate', { url: FILE_URL });
  await sleep(1400);

  // A) 页内 Tip + 背诵页首题
  assert(await ev(`!!document.querySelector('.pageTip')`), 'A1 背诵页首次进入出现页内 Tip');
  assert((await body()).includes('长按词条可标记已掌握并跳过当前循环'), 'A2 页内 Tip 文案正确');
  assert(await click('/不再提示/'), 'A3 点「不再提示」关闭 Tip');
  assert((await ev(`localStorage.getItem('byy_tip_learn')`)) === 'done', 'A4 已读状态持久化');
  assert(await ev(`!!document.querySelector('.questionBlock')`), 'A5 首题正常出现');

  // B) 完成一题 → AnswerBox 默认折叠 + 核心例句 + 展开更多 + 微练习 + 改判
  const studyBefore = await ev(`JSON.parse(localStorage.getItem('wenyan_study_log')||'[]').length`);
  // 故意选 Q1 第一个选项（可能错或对，随后改判验证不增题量）
  await ev(`document.querySelectorAll('.questionBlock .options button')[0].click()`);
  await sleep(150);
  await ev(`document.querySelectorAll('.q2Block .options button')[0].click()`);
  await sleep(300);
  assert(await ev(`!!document.querySelector('.answerBox')`), 'B1 判定后出现解析区');
  assert(await ev(`!!document.querySelector('.answerCoreEg')`), 'B2 默认显示核心例句');
  assert(await ev(`!!document.querySelector('.answerFeedback[role="status"]')`), 'B3 反馈条带 role=status');
  assert(await ev(`(function(){var b=document.querySelector('.answerFoldBtn'); return !!b && b.getAttribute('aria-expanded')==='false';})()`), 'B4 其余内容默认折叠');
  assert(await ev(`!document.querySelector('.answerMore')`), 'B5 折叠区未展开');
  assert(await click(/展开更多/), 'B6 点击展开更多');
  assert(await ev(`!!document.querySelector('.answerMore')`), 'B7 折叠区展开');
  assert(await ev(`!!document.querySelector('.microQuizBox')`) || (await body()).includes('同类句判断'), 'B8 同类句判断微练习可用');
  assert(await click(/手滑改判/), 'B9 手滑改判按钮可用');
  await sleep(300);
  const studyAfter = await ev(`JSON.parse(localStorage.getItem('wenyan_study_log')||'[]').length`);
  assert(studyAfter === studyBefore + 1, 'B10 改判未新增当日题量', studyBefore + '→' + studyAfter);
  assert((await body()).includes('已手滑改判'), 'B11 改判状态提示可见');

  // C) 断点续学：刷新后恢复同一队列，且已答完的题自动续到下一题（冷却跨退出不重复）
  const saved = await ev(`JSON.parse(localStorage.getItem('byy_learn_state')||'null')`);
  assert(saved && Array.isArray(saved.ids) && saved.cursor === 0, 'C1 本轮队列已落盘', JSON.stringify(saved && saved.cursor));
  await send('Page.navigate', { url: FILE_URL });
  await sleep(1300);
  const resumed = await ev(`JSON.parse(localStorage.getItem('byy_learn_state')||'null')`);
  assert(resumed && resumed.cursor === 1 && await ev(`!!document.querySelector('.questionBlock')`),
    'C2 刷新后续到下一题且不重复刚答的那句', JSON.stringify(resumed && resumed.cursor));

  // D) 错词本：筛选、排序、错词重测（先构造 2 条真实错题）
  await ev(`(function(){
    var log=JSON.parse(localStorage.getItem('wenyan_study_log')||'[]');
    var idxs=Object.keys(window.__byyQAUnits||{});
    return true;
  })()`);
  // 连续两题故意选可能错的选项（Q1 选最后一个，Q2 选第一个）
  for (let i = 0; i < 3; i += 1) {
    if (await ev(`!!document.querySelector('.questionBlock .options button')`)) {
      await ev(`var bs=document.querySelectorAll('.questionBlock .options button'); bs[bs.length-1].click();`);
      await sleep(120);
    }
    if (await ev(`!!document.querySelector('.q2Block .options button')`)) {
      await ev(`document.querySelectorAll('.q2Block .options button')[0].click();`);
      await sleep(180);
    }
    if (await click(/^下一题$/)) await sleep(180);
  }
  const wrongCount = await ev(`JSON.parse(localStorage.getItem('wenyan_wrong_items')||'[]').length`);
  assert(wrongCount > 0, 'D1 答错已自动收进错词本', String(wrongCount));
  assert(await click('/^错词本$/'), 'D2 进入错词本 Tab');
  await sleep(300);
  assert(await ev(`!!document.querySelector('.wrongFilterBar')`), 'D3 错词本显示筛选与排序条');
  assert((await body()).includes('错词重测'), 'D4 出现错词重测入口');
  assert((await body()).includes('错 '), 'D5 列表显示错误次数与知识类型');
  assert(await click(/成分判断/), 'D6 可按知识类型筛选');
  assert(await click(/错误最多/), 'D7 可按错误次数排序');
  assert((await ev(`JSON.parse(localStorage.getItem('byy_wrong_filter')||'{}').sort`)) === 'count', 'D8 筛选排序状态持久化');
  assert(await click(/错词重测/), 'D9 点击错词重测进入独立温习界面');
  await sleep(300);
  assert(await ev(`!!document.querySelector('.reviewScreenHead')`), 'D10 重测打开独立温习界面');
  assert(await click(/退出/), 'D11 可退出温习');
  await sleep(200);

  // E) 词库：防抖搜索 / 最近查看 / 知识标签 / 详情快捷栏
  assert(await click('/^词库$/'), 'E1 进入词库 Tab');
  await sleep(250);
  assert(await ev(`!!document.querySelector('.searchInput')`), 'E2 词库有快速搜索框');
  await ev(`(function(){var i=document.querySelector('.searchInput');var s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(i,'之');i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(350);
  assert((await body()).includes('之'), 'E3 防抖 200ms 后搜索生效');
  await ev(`document.querySelector('.wordCardItem').click()`);
  await sleep(250);
  assert(await ev(`!!document.querySelector('.knowledgeTags')`), 'E4 词条详情显示考频 / 知识类型 / 出处标签');
  assert(await ev(`!!document.querySelector('.detailKnowledgeTypes')`), 'E5 按知识类型筛选义项可用');
  assert(await ev(`!!document.querySelector('.detailActionBar')`), 'E6 详情底部快捷操作栏固定显示');
  assert((await body()).includes('加入错词本') && (await body()).includes('标记已掌握'), 'E7 快捷按钮齐备');
  await click(/返回词库/);
  await sleep(200);
  assert(await ev(`!!document.querySelector('.recentChips')`), 'E8 最近查看 chips 显示');
  await ev(`document.querySelector('.recentChip').click()`);
  await sleep(200);
  assert(await ev(`!!document.querySelector('.detailPage')`), 'E9 最近查看可再次直达词条详情');

  // F) 我的：字号滑块 / 主题 / 遗忘率 / 周报
  assert(await click('/^我的$/'), 'F1 进入我的 Tab');
  await sleep(250);
  assert((await body()).includes('近 7 天遗忘率'), 'F2 显示遗忘率指标');
  assert(await click(/查看周报/), 'F3 展开本地周报');
  assert((await ev(`document.querySelector('.weeklyText')&&document.querySelector('.weeklyText').innerText`)).includes('遗忘率'), 'F4 周报文本含遗忘率');
  assert(await ev(`!!document.querySelector('.fontSlider')`), 'F5 字号滑块存在');
  await ev(`(function(){var s=document.querySelector('.fontSlider');var set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;set.call(s,'1.15');s.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(250);
  assert((await ev(`getComputedStyle(document.documentElement).getPropertyValue('--byy-font-scale').trim()`)) === '1.15', 'F6 字号令牌随滑块更新');
  assert((await ev(`localStorage.getItem('byy_font_scale')`)) === '1.15', 'F7 字号写入 localStorage');
  assert(await click(/深色/), 'F8 切换深色模式');
  await sleep(150);
  assert((await ev(`document.documentElement.getAttribute('data-theme')`)) === 'dark', 'F9 深色主题属性生效');

  assert(exceptions.length === 0, 'G 全程无 JS 异常', exceptions.join('; '));
  console.log('TOTAL_FAIL=' + fails);
  cdp.close();
  process.exit(fails ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
