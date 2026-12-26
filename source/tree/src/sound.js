/**
 * 《背文雁》答题音效（v1.12.0）
 *
 * 设计约束：产品是「全内联单文件 HTML、离线 file:// 可用、零 CDN 外链」，
 * 所以音效不引入任何音频文件，改用 Web Audio API 在端上实时合成：
 * 正弦 / 三角 / 方波 + 指数衰减包络 + 少量泛音与滑音，零字节资源、断网照常响。
 *
 * 音色参考市面主流答题反馈音（用户提供的「答对音效」合集：正确提示「叮咚」、
 * 超级玛丽金币、成功胜利提示音等网感短音，约 1200~1750Hz、0.2~0.6s 衰减），
 * 不复制任何具体音频素材，而是按同一类听感合成为 5 套可选方案。
 *
 * 每套音效的「答对」与「答错」是两条独立音轨：
 *   答对 = 上行 / 明亮 / 协和；答错 = 下行 / 低沉 / 短促，一听就能区分。
 *
 * 音频上下文惰性创建、失败静默降级；不支持 Web Audio 的环境不影响答题。
 */
/* ------------------------------------------------------------------ *
 * 音符格式：{ f 起始频率, to 滑音终点(可选), t 相对起点秒, d 时长秒,
 *            g 峰值增益, type 波形 }
 * ------------------------------------------------------------------ */

/** 全部可选音效方案。correct / wrong 各自独立，互不复用。 */
export const SOUND_PACKS = Object.freeze([
  {
    id: 'ding',
    name: '清脆叮咚',
    desc: '轻快「叮—咚」，答对上行、答错低回，最接近常见答题提示音',
    correct: [
      { f: 1175, to: 1400, t: 0, d: 0.18, g: 0.30, type: 'sine' },
      { f: 1400, t: 0.09, d: 0.52, g: 0.24, type: 'sine' },
      { f: 2800, t: 0.09, d: 0.20, g: 0.045, type: 'sine' }
    ],
    wrong: [
      { f: 520, to: 392, t: 0, d: 0.20, g: 0.20, type: 'triangle' },
      { f: 262, t: 0.14, d: 0.28, g: 0.13, type: 'sine' }
    ]
  },
  {
    id: 'coin',
    name: '金币得分',
    desc: '街机式快速上行琶音，答对像捡到金币、答错像掉一档',
    correct: [
      { f: 988, t: 0, d: 0.09, g: 0.14, type: 'square' },
      { f: 1319, t: 0.08, d: 0.09, g: 0.14, type: 'square' },
      { f: 1568, t: 0.16, d: 0.24, g: 0.14, type: 'square' },
      { f: 2093, t: 0.16, d: 0.20, g: 0.05, type: 'triangle' }
    ],
    wrong: [
      { f: 392, t: 0, d: 0.12, g: 0.12, type: 'square' },
      { f: 294, t: 0.11, d: 0.22, g: 0.11, type: 'square' }
    ]
  },
  {
    id: 'chime',
    name: '成功和弦',
    desc: '大三和弦一起亮起，通关感；答错换成短促的不协和二度',
    correct: [
      { f: 523, t: 0, d: 0.50, g: 0.13, type: 'sine' },
      { f: 659, t: 0, d: 0.50, g: 0.11, type: 'sine' },
      { f: 784, t: 0, d: 0.50, g: 0.11, type: 'sine' },
      { f: 1047, t: 0.08, d: 0.42, g: 0.11, type: 'triangle' }
    ],
    wrong: [
      { f: 440, t: 0, d: 0.26, g: 0.12, type: 'triangle' },
      { f: 466, t: 0, d: 0.26, g: 0.10, type: 'triangle' },
      { f: 220, t: 0.10, d: 0.20, g: 0.08, type: 'sine' }
    ]
  },
  {
    id: 'marimba',
    name: '木琴轻响',
    desc: '柔和的木琴双音，带一点泛音，不刺耳、适合长时间背诵',
    correct: [
      { f: 880, t: 0, d: 0.30, g: 0.23, type: 'sine' },
      { f: 2640, t: 0, d: 0.10, g: 0.045, type: 'sine' },
      { f: 1175, t: 0.12, d: 0.36, g: 0.21, type: 'sine' },
      { f: 3525, t: 0.12, d: 0.12, g: 0.035, type: 'sine' }
    ],
    wrong: [
      { f: 440, t: 0, d: 0.28, g: 0.19, type: 'sine' },
      { f: 1320, t: 0, d: 0.09, g: 0.04, type: 'sine' },
      { f: 349, t: 0.13, d: 0.22, g: 0.13, type: 'sine' }
    ]
  },
  {
    id: 'beep',
    name: '电子滴答',
    desc: '极短的双「滴」与低频蜂鸣，反馈干脆、存在感最低',
    correct: [
      { f: 1568, t: 0, d: 0.07, g: 0.14, type: 'square' },
      { f: 2093, t: 0.09, d: 0.10, g: 0.13, type: 'square' }
    ],
    wrong: [
      { f: 196, t: 0, d: 0.16, g: 0.16, type: 'sawtooth' },
      { f: 165, t: 0.12, d: 0.20, g: 0.12, type: 'sawtooth' },
      { f: 147, t: 0.24, d: 0.18, g: 0.10, type: 'sawtooth' }
    ]
  }
]);

export const DEFAULT_SOUND_PACK = SOUND_PACKS[0].id;

/** 按 id 取方案，未知 id 一律回落默认方案，避免旧备份数据导致无声。 */
export function getSoundPack(id) {
  for (var i = 0; i < SOUND_PACKS.length; i += 1) {
    if (SOUND_PACKS[i].id === id) return SOUND_PACKS[i];
  }
  return SOUND_PACKS[0];
}

export function soundPackLabel(id) { return getSoundPack(id).name; }

/* ------------------------------------------------------------------ *
 * Web Audio 合成
 * ------------------------------------------------------------------ */
var audioCtx = null;

function getCtx() {
  if (audioCtx) return audioCtx;
  try {
    if (typeof window === 'undefined') return null;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

/** 单个音符：起音 8ms 渐入、指数衰减到静音，避免爆音与咔哒声。 */
function tone(ctx, note, startAt) {
  var t0 = startAt + (Number(note.t) || 0);
  var dur = Math.max(0.04, Number(note.d) || 0.2);
  var peak = Math.max(0.002, Number(note.g) || 0.2);
  var osc = ctx.createOscillator();
  var gain = ctx.createGain();
  osc.type = note.type || 'sine';
  osc.frequency.setValueAtTime(Number(note.f) || 440, t0);
  if (note.to) {
    osc.frequency.exponentialRampToValueAtTime(Number(note.to), t0 + Math.min(dur, 0.14));
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function playPattern(notes) {
  var list = Array.isArray(notes) ? notes : [];
  if (!list.length) return false;
  try {
    var ctx = getCtx();
    if (!ctx) return false;
    // 浏览器要求用户手势后才能出声；答题点击本身就是手势，这里补一次 resume 兜底。
    if (ctx.state === 'suspended' && ctx.resume) {
      ctx.resume().catch(function () { /* 静默 */ });
    }
    var start = ctx.currentTime + 0.01;
    for (var i = 0; i < list.length; i += 1) tone(ctx, list[i], start);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 轻量事件轨迹：只往 window 上追加一条记录，便于回归测试验证
 * 「答对 / 答错走了不同音轨」「关掉后不再发声」「换方案生效」。
 * 不读写存储、不发网络请求，生产环境无副作用。
 */
function pushEvent(ok, packId, on, kind) {
  try {
    if (typeof window === 'undefined') return;
    if (!window.__WENYAN_SOUND_EVENTS__) window.__WENYAN_SOUND_EVENTS__ = [];
    window.__WENYAN_SOUND_EVENTS__.push({
      ok: !!ok, pack: packId, on: !!on, kind: kind, ts: Date.now()
    });
  } catch (e) { /* 静默 */ }
}

/**
 * 答题反馈：每次作答调用一次。ok=true 播答对音、false 播答错音；
 * settings.soundOn === false 时完全不发声（事件仍记录为 on:false，便于自测）。
 */
export function playAnswerSound(ok, settings) {
  var s = settings || {};
  var on = s.soundOn !== false;
  var pack = getSoundPack(s.soundPack);
  pushEvent(ok, pack.id, on, 'answer');
  if (!on) return false;
  return playPattern(ok ? pack.correct : pack.wrong);
}

/** 更换面板试听：不受总开关限制，先听后选。 */
export function playPreview(packId, ok) {
  var pack = getSoundPack(packId);
  pushEvent(ok, pack.id, true, 'preview');
  return playPattern(ok ? pack.correct : pack.wrong);
}
