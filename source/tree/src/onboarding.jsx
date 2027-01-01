/**
 * 《背文雁》首次启动三步引导（P0）。
 * 纯本地、不联网、不收集数据；状态写入 localStorage['byy_onboarding_v1']，
 * 可跳过 / 不再提示，点击遮罩亦可跳过；清除应用数据后重新出现。
 * 不阻塞学习进度恢复与更新检查，仅在引导层可见时覆盖底部。
 */
import React, { useState } from 'react';
import { ONBOARDING_STEPS } from './constants/tips.js';

export const ONBOARDING_KEY = 'byy_onboarding_v1';



function isDone() {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === 'done';
  } catch (error) {
    return true;
  }
}

function markDone() {
  try { window.localStorage.setItem(ONBOARDING_KEY, 'done'); } catch (error) { /* 忽略 */ }
}

export function Onboarding() {
  const [step, setStep] = useState(function () { return isDone() ? -1 : 0; });
  if (step < 0 || step >= ONBOARDING_STEPS.length) return null;
  const cur = ONBOARDING_STEPS[step];

  function next() {
    if (step + 1 >= ONBOARDING_STEPS.length) markDone();
    setStep(step + 1);
  }
  function skip() {
    markDone();
    setStep(-1);
  }

  return (
    <div className="onboardingMask" role="dialog" aria-label="新手引导" onClick={skip}>
      <div className="onboardingCard" onClick={function (e) { e.stopPropagation(); }}>
        <div className="onboardingDots">
          {ONBOARDING_STEPS.map(function (_, i) {
            return <i key={i} className={i === step ? 'on' : ''} />;
          })}
        </div>
        <h3>{cur.title}</h3>
        <p>{cur.desc}</p>
        <div className="onboardingBtns">
          <button className="primary byy-tap" onClick={next}>{cur.action}</button>
          <button className="navBtn byy-tap" onClick={skip}>跳过（不再提示）</button>
        </div>
      </div>
    </div>
  );
}
