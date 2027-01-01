/**
 * 《背语雁》产品内引导 / 提示 / 错误文案集中表。
 * 由 ui.jsx（PageTip）、onboarding.jsx（Onboarding）、pagesExtra.jsx（备份/更新卡片）共享，
 * 避免同类文案散落在不同页面造成口径不一致。全部纯本地常量，不联网、不采集数据。
 */

/** 页内 Tip（存储键 byy_tip_<id>，可「不再提示」）。 */
export const TIP_COPY = Object.freeze({
  learn: '长按词条可标记已掌握并跳过当前循环；点「不再提示」可永久关闭。',
  wrong: '答错和模糊的词会自动收进来，这里只刷错题。',
  update: '新版本已就绪，下次启动生效。',
  backupMigrated: '检测到旧数据，已兼容迁移；建议导出备份码。'
});

/** 首次启动三步新手引导（byy_onboarding_v1）。 */
export const ONBOARDING_STEPS = Object.freeze([
  {
    title: '第一步 · 今日任务',
    desc: '每天先完成今日任务：新词 + 待温习 + 错词，预计用时已算好。',
    action: '开始'
  },
  {
    title: '第二步 · 作答与间隔',
    desc: '答题后选「认识 / 模糊 / 不认识」，系统会据此安排下次温习。',
    action: '知道了'
  },
  {
    title: '第三步 · 错词本',
    desc: '答错或模糊的词会自动进入错词本，考前只刷错题更省时间。',
    action: '去试试'
  }
]);

/** 更新与数据恢复的错误提示（按失败原因区分，供 ErrorState / 更新卡片复用）。 */
export const ERROR_TEXT = Object.freeze({
  notReady: '安装包尚未就绪，请稍后重试或前往官网下载。',
  verifyFailed: '安装包校验失败，已切换备用源重试；仍失败请前往官网下载。',
  manifestInvalid: '清单校验失败，请稍后重试。',
  timeout: '检查超时，请检查网络。',
  network: '网络不可达，请检查网络。',
  downloadFailed: '软件内下载失败，可重试或前往官网下载。',
  backupInvalid: '备份内容不是本应用的 JSON，未执行恢复。',
  backupBroken: 'JSON 解析失败，请检查备份文本是否完整。',
  emptyState: '当前筛选条件下没有可练习的例句，请调整词库 / 词性 / 范围。'
});
