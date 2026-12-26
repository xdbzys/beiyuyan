/**
 * 《背文雁》PWA 产物生成（Node ESM，零第三方依赖）。
 *
 * 由 vite.config.js 的 closeBundle 调用，一次性生成：
 *   1. dist/index.html + /workspace/背文雁.html + deploy/背文雁.html —— 单文件版
 *      manifest / favicon / apple-touch-icon 全部内联为 data URI，
 *      `file://` 双击时零外部请求、零 404；SW 注册条件式跳过。
 *   2. deploy/app/index.html —— 网页版 App（站点 /app/）
 *      manifest / 图标改用相对路径，配合同目录 sw.js 成为可安装 PWA。
 *   3. deploy/app/ 下的 manifest / sw.js / 三个图标。
 *
 * 官网首页 deploy/index.html、兼容跳转页 deploy/site/index.html、隐私页
 * deploy/privacy.html 由工程独立维护，本脚本**不改写**，避免 npm run build
 * 覆盖官网。版本清单由 scripts/gen-manifests.mjs 生成。
 *
 * 单文件版与部署版由同一份 rawHtml 生成，仅 3 个 href 不同，
 * 内联 JS / CSS / 词库数据逐字节一致（业务逻辑零改动）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR_NAME = 'pwa-assets';
const ICON_FILES = ['icon-192.png', 'icon-512.png', 'icon.svg'];
const DEPLOY_MANIFEST_FILE = 'manifest.webmanifest';
const SW_FILE = 'sw.js';
const SINGLE_HTML_NAME = '\u80cc\u6587\u96c1.html';

/** 把文件内容转成 base64 data URI。 */
function toDataUri(mimeType, buffer) {
  return 'data:' + mimeType + ';base64,' + buffer.toString('base64');
}

/**
 * 内联版 manifest：把相对图标路径替换为 data URI，使 file:// 下零外部请求。
 * @param {object} deployManifest 部署版 manifest 对象
 * @param {object} icons 图标二进制内容
 * @returns {object} 内联版 manifest 对象
 */
function buildInlineManifest(deployManifest, icons) {
  const dataUris = [
    toDataUri('image/png', icons['icon-192.png']),
    toDataUri('image/png', icons['icon-512.png']),
    toDataUri('image/svg+xml', icons['icon.svg'])
  ];
  const inlineIcons = deployManifest.icons.map(function (icon, index) {
    return Object.assign({}, icon, { src: dataUris[index] });
  });
  return Object.assign({}, deployManifest, { icons: inlineIcons });
}

/**
 * 注入 PWA <link> 标签到 </head> 之前。
 * @param {string} html 未注入的原始 HTML
 * @param {{manifestHref: string, iconHref: string, appleIconHref: string}} hrefs
 * @returns {string}
 */
function injectPwaHead(html, hrefs) {
  if (html.indexOf('</head>') === -1) {
    throw new Error('HTML 缺少 </head>，无法注入 PWA 标签');
  }
  const tags = [
    '<link rel="manifest" href="' + hrefs.manifestHref + '" />',
    '<link rel="icon" type="image/svg+xml" href="' + hrefs.iconHref + '" />',
    '<link rel="apple-touch-icon" sizes="192x192" href="' + hrefs.appleIconHref + '" />',
    '<meta name="mobile-web-app-capable" content="yes" />'
  ].join('\n  ');
  return html.replace('</head>', '  ' + tags + '\n</head>');
}

/** 条件式 SW 注册：仅 http/https 且支持 serviceWorker 时执行，file:// 完全跳过。 */
const SW_REGISTER_SCRIPT = [
  '<script>',
  '(function () {',
  '  try {',
  '    var protocol = window.location.protocol;',
  '    if (protocol !== \'http:\' && protocol !== \'https:\') return;',
  '    if (!(\'serviceWorker\' in navigator)) return;',
  '    window.addEventListener(\'load\', function () {',
  '      navigator.serviceWorker.register(\'./sw.js\').catch(() => {});',
  '    });',
  '  } catch (error) {}',
  '})();',
  '</script>'
].join('\n  ');

/** 在 </body> 之前注入 SW 注册脚本。 */
function injectSwRegistration(html) {
  if (html.indexOf('</body>') === -1) {
    throw new Error('HTML 缺少 </body>，无法注入 Service Worker 注册脚本');
  }
  return html.replace('</body>', '  ' + SW_REGISTER_SCRIPT + '\n</body>');
}

/**
 * 部署版（/app/）专用的凭据透传引导脚本，单文件版绝不引用。
 *
 * 站点访问控制要求同源请求携带 ?sharecode=...；静态写死的 <link> 与
 * register('./sw.js') 不会继承 location.search，浏览器冷启动首次导航时会被
 * 宿主返回 403。本段注入在 <head> 最前面：解析阶段即动态创建 3 个 <link>
 * （href 为透传后的绝对 URL），并在 load 后用同一函数注册透传后的 './sw.js'。
 * 规则与 src/update.js 的 resolveFrom() 一致；file:// 及非 http(s) 完全跳过
 * SW 注册，catch(()=>{}) 保留，任何异常静默降级、不阻塞背诵主流程。
 */
const DEPLOY_HEAD_BOOTSTRAP_SCRIPT = [
  '<script>',
  '(function () {',
  '  \'use strict\';',
  '  try {',
  '    /* 与 src/update.js 的 resolveFrom() 同一规则：new URL 解析后继承当前页查询串，',
  '       保证 ?sharecode=... 分享凭据透传到同源静态资源，冷启动首次导航不触发 403。 */',
  '    function resolveFrom(rel) {',
  '      var url = new URL(rel, window.location.href);',
  '      new URLSearchParams(window.location.search).forEach(function (value, key) {',
  '        if (!url.searchParams.has(key)) url.searchParams.append(key, value);',
  '      });',
  '      return url.href;',
  '    }',
  '    function addLink(rel, href, attrs) {',
  '      var link = document.createElement(\'link\');',
  '      link.setAttribute(\'rel\', rel);',
  '      Object.keys(attrs || {}).forEach(function (key) {',
  '        link.setAttribute(key, attrs[key]);',
  '      });',
  '      link.setAttribute(\'href\', href);',
  '      document.head.appendChild(link);',
  '    }',
  '    /* 静态 <link> 已从部署版移除，改由本段在解析阶段动态创建，避免提前发出无凭据请求。 */',
  '    addLink(\'manifest\', resolveFrom(\'./manifest.webmanifest\'));',
  '    addLink(\'icon\', resolveFrom(\'./icon.svg\'), { type: \'image/svg+xml\' });',
  '    addLink(\'apple-touch-icon\', resolveFrom(\'./icon-192.png\'), { sizes: \'192x192\' });',
  '    var meta = document.createElement(\'meta\');',
  '    meta.setAttribute(\'name\', \'mobile-web-app-capable\');',
  '    meta.setAttribute(\'content\', \'yes\');',
  '    document.head.appendChild(meta);',
  '    /* SW 注册仅 http/https 且支持 serviceWorker 时执行，file:// 完全跳过。 */',
  '    var protocol = window.location.protocol;',
  '    if (protocol !== \'http:\' && protocol !== \'https:\') return;',
  '    if (!(\'serviceWorker\' in navigator)) return;',
  '    window.addEventListener(\'load\', function () {',
  '      navigator.serviceWorker.register(resolveFrom(\'./sw.js\')).catch(() => {});',
  '    });',
  '  } catch (error) { /* 静默降级，绝不阻塞背诵主流程 */ }',
  '})();',
  '</script>'
].join('\n  ');

/** 在 <head> 标签之后立即注入部署版引导脚本（静态 <link> 已移除，无需抢跑）。 */
function injectDeployHeadBootstrap(html) {
  const match = /<head[^>]*>/i.exec(html);
  if (!match) {
    throw new Error('HTML 缺少 <head>，无法注入凭据透传引导脚本');
  }
  // 用函数式替换，避免引导脚本中出现的 $ 被当作正则替换元字符。
  return html.replace(match[0], function () {
    return match[0] + '\n  ' + DEPLOY_HEAD_BOOTSTRAP_SCRIPT;
  });
}

/**
 * 生成全部 PWA 产物（不触碰官网首页与跳转页）。
 * @param {{root: string, rawHtml: string}} options root=项目根目录；rawHtml=去掉 type=module 后的产物
 * @returns {{singleHtml: string, deployHtml: string, deployRoot: string, inlineManifest: object, deployManifest: object}}
 */
export function buildPwaArtifacts(options) {
  const root = options.root;
  const rawHtml = options.rawHtml;
  if (!rawHtml || typeof rawHtml !== 'string') {
    throw new Error('rawHtml 为空，无法生成 PWA 产物');
  }

  const assetsDir = path.join(root, ASSETS_DIR_NAME);
  const deployRoot = path.join(root, 'deploy');
  const appDir = path.join(deployRoot, 'app');

  // 1. 读取 PWA 源文件（图标由 scripts/gen-icons.py 生成）
  const requiredFiles = ICON_FILES.concat([DEPLOY_MANIFEST_FILE, SW_FILE]);
  requiredFiles.forEach(function (name) {
    const source = path.join(assetsDir, name);
    if (!fs.existsSync(source)) {
      throw new Error('缺少 PWA 源文件 ' + source + '，请先运行 python3.11 scripts/gen-icons.py');
    }
  });

  const icons = {};
  ICON_FILES.forEach(function (name) {
    icons[name] = fs.readFileSync(path.join(assetsDir, name));
  });
  const deployManifestText = fs.readFileSync(path.join(assetsDir, DEPLOY_MANIFEST_FILE), 'utf8');
  // SW 缓存名跟随发布版本：新版会生成新缓存并清理旧缓存，避免永远读到旧页面。
  const pkgVersion = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8')
  ).version;
  if (!/^\d+\.\d+\.\d+$/.test(String(pkgVersion))) {
    throw new Error('package.json version 格式异常，无法生成 SW 缓存名');
  }
  const swSource = fs.readFileSync(path.join(assetsDir, SW_FILE), 'utf8')
    .replace(/__APP_VERSION__/g, String(pkgVersion));
  const deployManifest = JSON.parse(deployManifestText);
  const inlineManifest = buildInlineManifest(deployManifest, icons);

  // 2. 单文件版：manifest / 图标全部 data URI 内联
  const inlineManifestHref = 'data:application/manifest+json;base64,' +
    Buffer.from(JSON.stringify(inlineManifest), 'utf8').toString('base64');
  const withHead = injectPwaHead(rawHtml, {
    manifestHref: inlineManifestHref,
    iconHref: toDataUri('image/svg+xml', icons['icon.svg']),
    appleIconHref: toDataUri('image/png', icons['icon-192.png'])
  });
  const singleHtml = injectSwRegistration(withHead);

  // 3. 部署版：静态 <link> 与 SW 注册改由 <head> 引导脚本动态透传，
  //    步骤 2 单文件版的注入逻辑保持逐字节不变（成品 HTML 零改动）。
  const deployHtml = injectDeployHeadBootstrap(rawHtml);

  // 4. 写出可部署目录 /app/（官网首页 / 跳转页 / 隐私页不在本脚本职责内）
  fs.mkdirSync(appDir, { recursive: true });
  fs.writeFileSync(path.join(appDir, 'index.html'), deployHtml, 'utf8');
  fs.writeFileSync(path.join(appDir, DEPLOY_MANIFEST_FILE), deployManifestText, 'utf8');
  fs.writeFileSync(path.join(appDir, SW_FILE), swSource, 'utf8');
  ICON_FILES.forEach(function (name) {
    fs.copyFileSync(path.join(assetsDir, name), path.join(appDir, name));
  });

  // 5. 站点根的单文件版入口（官网「在线使用」第二入口）
  fs.writeFileSync(path.join(deployRoot, SINGLE_HTML_NAME), singleHtml, 'utf8');

  return {
    singleHtml: singleHtml,
    deployHtml: deployHtml,
    deployRoot: deployRoot,
    inlineManifest: inlineManifest,
    deployManifest: deployManifest
  };
}
