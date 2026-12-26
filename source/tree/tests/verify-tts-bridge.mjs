#!/usr/bin/env node
/**
 * 《背群英·文言版》安卓 APK 交付回归 —— 朗读桥接层确定性验证
 *
 * 用法：
 *   node tests/verify-tts-bridge.mjs                    # 验证正式 android/assets/tts-bridge.js
 *   node tests/verify-tts-bridge.mjs <bridge 文件副本>  # 用于「脚本自证伪」：传入被改坏的副本
 *
 * 设计要点：
 *   - 用 node:vm 构造一个「不含 speechSynthesis / SpeechSynthesisUtterance」的模拟 window，
 *     完全不依赖浏览器 / 真机 / adb，结果可复现。
 *   - 所有断言以 node:assert/strict 抛出，由 check() 统一收集 PASS/FAIL，
 *     任一失败即打印 TTS_BRIDGE_PASS: NO 并以 EXIT=1 退出（防止假阴性）。
 *   - 6 组断言对应交付回归 B 的 6 项；第 7 项「脚本自证伪」由 QA 在外部
 *     构造改坏副本后调用本脚本完成（见 docs/QA报告.md §11）。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_BRIDGE = path.resolve(__dirname, "../android/assets/tts-bridge.js");
const bridgePath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_BRIDGE;
const bridgeCode = fs.readFileSync(bridgePath, "utf8");

console.log(`TTS_BRIDGE_FILE : ${bridgePath}`);
console.log(`TTS_BRIDGE_SIZE : ${Buffer.byteLength(bridgeCode, "utf8")} bytes`);
console.log("");

let pass = 0;
let fail = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    pass++;
  } catch (e) {
    console.log(`  FAIL  ${name}`);
    console.log(`        ${e && e.message ? e.message : String(e)}`);
    fail++;
  }
}

/** 在 vm 里执行表达式并取回原始值 / JSON 字符串。 */
function run(ctx, expr) {
  return vm.runInContext(expr, ctx);
}

/**
 * 构造模拟 window。默认「WebView 未实现网页语音」且 localStorage 正常。
 * @param {object} opts
 * @param {boolean} opts.nativeSpeech    预置设备原生 speechSynthesis / SpeechSynthesisUtterance
 * @param {boolean} opts.storageThrows  让 window.localStorage 访问抛 SecurityError
 * @param {boolean} opts.throwOnSpeak   让 mock WenyanTTS.speak 抛异常
 */
function makeCtx(opts = {}) {
  const { nativeSpeech = false, storageThrows = false, throwOnSpeak = false } = opts;
  const ctx = vm.createContext({ console });

  const setup = `
    globalThis.window = globalThis;
    globalThis.__speakCalls = [];
    globalThis.__state = { end: 0, err: 0, stop: 0 };
    globalThis.__throwOnSpeak = ${throwOnSpeak ? "true" : "false"};

    window.WenyanTTS = {
      speak: function (text, rate, id) {
        globalThis.__speakCalls.push([text, rate, id]);
        if (globalThis.__throwOnSpeak) {
          throw new Error("mock TTS failure");
        }
      },
      stop: function () { globalThis.__state.stop++; },
      ready: function () { return true; }
    };

    ${storageThrows
      ? `
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      enumerable: true,
      get: function () { throw new Error("SecurityError: localStorage is disabled under file://"); }
    });
    `
      : `
    window.localStorage = {
      getItem: function (k) { return this["__d:" + k] === undefined ? null : this["__d:" + k]; },
      setItem: function (k, v) { this["__d:" + k] = String(v); },
      removeItem: function (k) { delete this["__d:" + k]; }
    };
    `}

    ${nativeSpeech
      ? `
    globalThis.__nativeSpeech = {
      speak: function () {},
      cancel: function () {},
      getVoices: function () { return [{ lang: "zh-CN", name: "device-native" }]; }
    };
    globalThis.__nativeUtterance = function (t) { this.text = t; };
    window.speechSynthesis = globalThis.__nativeSpeech;
    window.SpeechSynthesisUtterance = globalThis.__nativeUtterance;
    `
      : ""}
  `;
  run(ctx, setup);
  return ctx;
}

/** 注入 bridge（脚本执行时刻等价于 APK 中 <head> 后的 <script>）。 */
function inject(ctx) {
  run(ctx, `(function(){ /* marker: injection point */ })();`);
  vm.runInContext(bridgeCode, ctx, { filename: bridgePath });
}

// ---------------------------------------------------------------------------
// [1] 存在性与中文 voice
// ---------------------------------------------------------------------------
check("[1] 注入后 speechSynthesis / SpeechSynthesisUtterance / __wenyanEnd 存在，getVoices 含 zh-CN 中文 voice", () => {
  const ctx = makeCtx();
  inject(ctx);
  assert.equal(run(ctx, "typeof window.speechSynthesis"), "object", "speechSynthesis 应为 object");
  assert.equal(run(ctx, "typeof window.SpeechSynthesisUtterance"), "function", "SpeechSynthesisUtterance 应为 function");
  assert.equal(run(ctx, "typeof window.__wenyanEnd"), "function", "__wenyanEnd 必须无条件定义（原生回调入口）");
  assert.equal(run(ctx, "typeof window.speechSynthesis.getVoices"), "function", "getVoices 应为 function");

  const voices = JSON.parse(run(ctx, "JSON.stringify(window.speechSynthesis.getVoices())"));
  assert.ok(Array.isArray(voices) && voices.length >= 1, "getVoices() 至少返回 1 个 voice");
  assert.ok(
    voices.some((v) => /zh[-_]?CN/i.test(v.lang || "")),
    "至少一个 voice 的 lang 命中 zh-CN"
  );
  assert.ok(
    voices.some((v) => /zh|cmn|chinese/i.test(v.lang || "")),
    "至少一个中文 voice（供引擎 pickVoice 匹配）"
  );
});

// ---------------------------------------------------------------------------
// [2] speak 转发 + onend 恰好一次 + 防重入
// ---------------------------------------------------------------------------
check("[2] speak 正确转发 text/rate 给 WenyanTTS；__wenyanEnd 触发 onend 恰好一次；重复调用不重入", () => {
  const ctx = makeCtx();
  inject(ctx);
  const text = "子曰：学而时习之，不亦说乎";

  const id = run(ctx, `
    (function () {
      var ut = new window.SpeechSynthesisUtterance(${JSON.stringify(text)});
      ut.rate = 1.5;
      ut.onend = function () { globalThis.__state.end++; };
      ut.onerror = function () { globalThis.__state.err++; };
      window.speechSynthesis.speak(ut);
      return globalThis.__speakCalls[0][2];
    })()
  `);
  assert.equal(typeof id, "string", "应生成朗读段 id");
  assert.equal(run(ctx, "globalThis.__speakCalls.length"), 1, "WenyanTTS.speak 应被调用 1 次");
  assert.equal(run(ctx, "globalThis.__speakCalls[0][0]"), text, "转发 text 应正确");
  assert.equal(run(ctx, "globalThis.__speakCalls[0][1]"), 1.5, "转发 rate 应正确");
  assert.equal(run(ctx, "globalThis.__speakCalls[0][2]"), id, "转发 id 应与回调一致");
  assert.equal(run(ctx, "globalThis.__state.end"), 0, "speak 返回后不应立即触发 onend");

  run(ctx, `window.__wenyanEnd(${JSON.stringify(id)})`);
  assert.equal(run(ctx, "globalThis.__state.end"), 1, "__wenyanEnd 应触发 onend 恰好 1 次");
  assert.equal(run(ctx, "globalThis.__state.err"), 0, "onend 存在时不应退到 onerror");

  run(ctx, `window.__wenyanEnd(${JSON.stringify(id)})`);
  run(ctx, `window.__wenyanEnd(${JSON.stringify(id)})`);
  assert.equal(run(ctx, "globalThis.__state.end"), 1, "重复同一 id 不得重复触发（防重入）");
});

// ---------------------------------------------------------------------------
// [3] cancel 后旧 id 不触发
// ---------------------------------------------------------------------------
check("[3] cancel() 清空回调表后，旧 id 的 __wenyanEnd 不再触发（避免序列错乱）", () => {
  const ctx = makeCtx();
  inject(ctx);
  const id = run(ctx, `
    (function () {
      var ut = new window.SpeechSynthesisUtterance("第一段");
      ut.onend = function () { globalThis.__state.end++; };
      window.speechSynthesis.speak(ut);
      return globalThis.__speakCalls[0][2];
    })()
  `);

  run(ctx, "window.speechSynthesis.cancel()");
  assert.equal(run(ctx, "globalThis.__state.stop"), 1, "cancel 应调用 WenyanTTS.stop");
  run(ctx, `window.__wenyanEnd(${JSON.stringify(id)})`);
  assert.equal(run(ctx, "globalThis.__state.end"), 0, "cancel 后旧 id 回调不得触发");
});

// ---------------------------------------------------------------------------
// [4] WenyanTTS.speak 抛异常仍推进
// ---------------------------------------------------------------------------
check("[4] WenyanTTS.speak 抛异常时 onend / onerror 仍被触发（朗读序列不卡死）", () => {
  // 4a：绑定 onend
  const a = makeCtx({ throwOnSpeak: true });
  inject(a);
  run(a, `
    (function () {
      var ut = new window.SpeechSynthesisUtterance("异常段A");
      ut.onend = function () { globalThis.__state.end++; };
      window.speechSynthesis.speak(ut);
    })()
  `);
  assert.equal(run(a, "globalThis.__state.end"), 1, "speak 抛错应立即执行回调推进 onend");

  // 4b：只绑定 onerror（bridge 应在 onend 缺失时退到 onerror）
  const b = makeCtx({ throwOnSpeak: true });
  inject(b);
  run(b, `
    (function () {
      var ut = new window.SpeechSynthesisUtterance("异常段B");
      ut.onerror = function () { globalThis.__state.err++; };
      window.speechSynthesis.speak(ut);
    })()
  `);
  assert.equal(run(b, "globalThis.__state.err"), 1, "onend 缺失时应退到 onerror 推进");
});

// ---------------------------------------------------------------------------
// [5] 原生实现不被覆盖
// ---------------------------------------------------------------------------
check("[5] 设备已原生支持网页语音时，bridge 不覆盖原生对象（保留原有引用）", () => {
  const ctx = makeCtx({ nativeSpeech: true });
  inject(ctx);
  assert.equal(
    run(ctx, "window.speechSynthesis === globalThis.__nativeSpeech"),
    true,
    "speechSynthesis 应保留设备原生对象"
  );
  assert.equal(
    run(ctx, "window.SpeechSynthesisUtterance === globalThis.__nativeUtterance"),
    true,
    "SpeechSynthesisUtterance 应保留设备原生构造函数"
  );
  assert.equal(run(ctx, "typeof window.__wenyanEnd"), "function", "__wenyanEnd 仍无条件定义，不出现悬空引用");
});

// ---------------------------------------------------------------------------
// [6] localStorage 内存兜底
// ---------------------------------------------------------------------------
check("[6] localStorage 抛 SecurityError 时，内存兜底六方法可用且读写正确、全程不抛错", () => {
  const ctx = makeCtx({ storageThrows: true });
  inject(ctx);

  const types = JSON.parse(run(ctx, `JSON.stringify({
    getItem: typeof window.localStorage.getItem,
    setItem: typeof window.localStorage.setItem,
    removeItem: typeof window.localStorage.removeItem,
    clear: typeof window.localStorage.clear,
    key: typeof window.localStorage.key,
    length: typeof window.localStorage.length
  })`));
  for (const k of ["getItem", "setItem", "removeItem", "clear", "key"]) {
    assert.equal(types[k], "function", `${k} 应为 function`);
  }
  assert.equal(types.length, "number", "length 应为 number 类型");

  // 若任意方法抛错，vm.runInContext 会冒泡，check() 直接记 FAIL。
  const r = JSON.parse(run(ctx, `
    (function () {
      var s = window.localStorage, out = {};
      out.missingBefore = s.getItem("nope");
      s.setItem("k1", "v1");
      s.setItem("k2", "v2");
      out.len2 = s.length;
      out.g1 = s.getItem("k1");
      out.g2 = s.getItem("k2");
      out.key0 = s.key(0);
      out.keyBad = s.key(99);
      s.removeItem("k1");
      out.afterRemove = s.getItem("k1");
      out.lenAfterRemove = s.length;
      s.clear();
      out.lenAfterClear = s.length;
      out.g2AfterClear = s.getItem("k2");
      out.noThrow = true;
      return JSON.stringify(out);
    })()
  `));

  assert.equal(r.missingBefore, null, "不存在的 key 应返回 null");
  assert.equal(r.len2, 2, "写入 2 项后 length 应为 2");
  assert.equal(r.g1, "v1", "getItem(k1) 应为 v1");
  assert.equal(r.g2, "v2", "getItem(k2) 应为 v2");
  assert.ok(r.key0 === "k1" || r.key0 === "k2", "key(0) 应返回已写入的键");
  assert.equal(r.keyBad, null, "越界 key(99) 应返回 null");
  assert.equal(r.afterRemove, null, "removeItem 后 getItem 应为 null");
  assert.equal(r.lenAfterRemove, 1, "removeItem 后 length 应为 1");
  assert.equal(r.lenAfterClear, 0, "clear 后 length 应为 0");
  assert.equal(r.g2AfterClear, null, "clear 后 getItem 应为 null");
  assert.equal(r.noThrow, true, "六方法全程未抛错");
});

// ---------------------------------------------------------------------------
console.log("");
console.log(`RESULT: PASS ${pass} / FAIL ${fail}`);
console.log(`TTS_BRIDGE_PASS: ${fail === 0 ? "YES" : "NO"}`);
process.exit(fail === 0 ? 0 : 1);
