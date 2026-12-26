/*
 * 《背文雁》安卓 WebView 兼容层（纯 ES5，无第三方依赖）。
 *
 * 由 MainActivity.loadPage() 读取本文件，作为 <script> 插到 <head> 之后，
 * 用 loadDataWithBaseURL 加载。页面朗读引擎在 React 内联脚本的模块初始化阶段
 * 就会 new j0 并写死 supported 判定，因此本脚本必须严格早于该内联脚本执行。
 *
 * 职责：
 *   1. file:// 下 localStorage 被禁用时，用内存对象兜底，保证应用不报错；
 *   2. 仅当设备 WebView 未实现 Web Speech API 时，用原生 WenyanTTS 接口
 *      补齐 speechSynthesis / SpeechSynthesisUtterance，让听读功能真正出声。
 */
(function (window) {
  "use strict";

  /* ---------------------------------------------------------------
   * 1. localStorage 兜底：部分定制系统在 file:// 下访问会抛 SecurityError。
   *    内存实现提供 getItem / setItem / removeItem / clear / key / length，
   *    应用当次会话内正常工作；重启后进度丢失属可接受降级。
   * --------------------------------------------------------------- */
  try {
    window.localStorage.setItem("__wenyan_probe__", "1");
    window.localStorage.removeItem("__wenyan_probe__");
  } catch (e) {
    var memory = Object.create(null);
    var memoryStorage = {
      getItem: function (key) {
        var k = String(key);
        return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null;
      },
      setItem: function (key, value) {
        memory[String(key)] = String(value);
      },
      removeItem: function (key) {
        delete memory[String(key)];
      },
      clear: function () {
        memory = Object.create(null);
      },
      key: function (index) {
        var keys = Object.keys(memory);
        var i = Number(index) || 0;
        return i >= 0 && i < keys.length ? keys[i] : null;
      },
      get length() {
        return Object.keys(memory).length;
      }
    };
    try {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        enumerable: true,
        writable: true,
        value: memoryStorage
      });
    } catch (e2) {
      try {
        window.localStorage = memoryStorage;
      } catch (e3) {
        /* 极少数 WebView 完全不允许替换：应用自身的 try/catch 会兜住读写。 */
      }
    }
  }

  var speakingFlag = false;

  /* ---------------------------------------------------------------
   * 2. 原生回调入口：Java 侧 onDone / onError 都会调用 __wenyanEnd(id)。
   *    无条件定义，即使设备 WebView 原生支持语音接口也不会出现悬空引用。
   * --------------------------------------------------------------- */
  window.__wenyanCb = Object.create(null);
  window.__wenyanEnd = function (id) {
    if (!id) {
      return;
    }
    var callback = window.__wenyanCb[id];
    if (!callback) {
      return;
    }
    delete window.__wenyanCb[id];
    speakingFlag = false;
    try {
      callback();
    } catch (err) {
      /* 页面回调自身异常不影响后续段落。 */
    }
  };

  /* ---------------------------------------------------------------
   * 3. 仅当原生 Web Speech API 缺失时才覆盖，支持时保留设备原生实现。
   * --------------------------------------------------------------- */
  if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function") {
    return;
  }

  /* 朗读单元：字段与浏览器 SpeechSynthesisUtterance 保持同名同义。 */
  window.SpeechSynthesisUtterance = function (text) {
    if (!(this instanceof window.SpeechSynthesisUtterance)) {
      return new window.SpeechSynthesisUtterance(text);
    }
    this.text = text === undefined || text === null ? "" : String(text);
    this.lang = "zh-CN";
    this.rate = 1;
    this.pitch = 1;
    this.volume = 1;
    this.voice = null;
    this.onstart = null;
    this.onend = null;
    this.onerror = null;
    this.onboundary = null;
    this.onmark = null;
    this.onpause = null;
    this.onresume = null;
  };

  var sequence = 0;

  /* 与 Web Speech API 对齐的最小可用实现。 */
  window.speechSynthesis = {
    speak: function (utterance) {
      if (!utterance) {
        return;
      }
      var id = "wy_" + (++sequence) + "_" + Math.floor(Math.random() * 1000000000);

      /* 引擎把 ut.onend 与 ut.onerror 绑定到同一个序列推进函数；
       * 这里优先 onend、缺失时退到 onerror，两者都能驱动下一段。 */
      window.__wenyanCb[id] = (function (ut) {
        return function () {
          if (typeof ut.onend === "function") {
            ut.onend({ utterance: ut, name: "end", charIndex: 0, elapsedTime: 0 });
          } else if (typeof ut.onerror === "function") {
            ut.onerror({ utterance: ut, name: "error", error: "synthesis-failed" });
          }
        };
      })(utterance);

      speakingFlag = true;
      try {
        window.WenyanTTS.speak(utterance.text || "", utterance.rate || 1, id);
      } catch (err) {
        /* 调用抛错时立刻执行回调，避免朗读序列永久卡住。 */
        window.__wenyanEnd(id);
      }
    },

    cancel: function () {
      try {
        window.WenyanTTS.stop();
      } catch (err) {
        /* 原生接口暂不可用也要把回调表清干净。 */
      }
      window.__wenyanCb = Object.create(null);
      speakingFlag = false;
    },

    /* 至少一个中文 voice：引擎 pickVoice() 用 /zh|cmn|chinese/i 匹配 lang，
     * 并用 /zh[-_]CN/i 优先挑选，中文 voice 命中后才能设置 ut.voice。 */
    getVoices: function () {
      return [{
        voiceURI: "android",
        name: "Android 中文语音",
        lang: "zh-CN",
        localService: true,
        "default": true
      }];
    },

    pause: function () {},
    resume: function () {},

    /* 三个只读状态属性。 */
    get speaking() {
      return speakingFlag;
    },
    get pending() {
      return false;
    },
    get paused() {
      return false;
    },

    /* 引擎在构造函数里会赋值 onvoiceschanged；普通可写属性即可。 */
    onvoiceschanged: null
  };
})(window);
