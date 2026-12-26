import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';
import { buildPwaArtifacts } from './scripts/pwa.mjs';

/**
 * 构建配置：React 19 + Vite 6 + vite-plugin-singlefile + PWA 产物注入。
 *
 * 产物 dist/index.html 为全内联单文件（CSS / JS / 词库数据全部内联），
 * 业务代码零外部资源请求，可直接双击打开。
 *
 * rollup 输出使用 iife 而非 esm：file:// 协议下内联 module script 在部分浏览器
 * 会被 CORS 策略拦截，iife 内联脚本可确保双击即可运行。
 *
 * closeBundle 阶段统一做三件事：
 *   1. 去掉内联脚本的 type="module"（保证 file:// 可运行）；
 *   2. 注入 PWA 头与条件式 SW 注册脚本，写出 dist/index.html 与成品 HTML；
 *   3. 生成 deploy/app/ 可部署目录（相对路径 manifest + sw.js + 图标）
 *      与站点根的单文件版入口 deploy/背文雁.html。
 * 官网首页 deploy/index.html、跳转页 deploy/site/index.html、隐私页
 * deploy/privacy.html 由工程独立维护，构建不覆盖。
 * 单文件版与部署版由同一份 rawHtml 生成，业务逻辑零差异。
 */
const ROOT = process.cwd();
const FINAL_HTML = '/workspace/\u80cc\u6587\u96c1.html';

function emitFinalHtml() {
  return {
    name: 'wenyan-emit-final-html',
    apply: 'build',
    closeBundle() {
      const distHtml = path.resolve(ROOT, 'dist/index.html');
      if (!fs.existsSync(distHtml)) {
        throw new Error('构建产物 dist/index.html 不存在，无法生成成品 HTML');
      }
      let rawHtml = fs.readFileSync(distHtml, 'utf8');
      if (!rawHtml || rawHtml.length < 1024) {
        throw new Error('构建产物异常过小，拒绝生成成品 HTML');
      }
      // 内联脚本已打成 iife（无 import/export），去掉 type="module"：
      // file:// 协议下 module 脚本在部分浏览器会被 CORS 策略拦截，普通 script 才能双击即开。
      rawHtml = rawHtml
        .replace(/<script\s+type="module"\s+crossorigin\s*>/g, '<script>')
        .replace(/<script\s+type="module"\s*>/g, '<script>');

      const artifacts = buildPwaArtifacts({ root: ROOT, rawHtml: rawHtml });

      fs.writeFileSync(distHtml, artifacts.singleHtml, 'utf8');
      fs.writeFileSync(FINAL_HTML, artifacts.singleHtml, 'utf8');
      // eslint-disable-next-line no-console
      console.log('[wenyan] 成品已生成: ' + FINAL_HTML + ' (' + Buffer.byteLength(artifacts.singleHtml, 'utf8') + ' bytes)');
      // eslint-disable-next-line no-console
      console.log('[wenyan] 部署目录已生成: ' + artifacts.deployRoot);
      // eslint-disable-next-line no-console
      console.log('[wenyan] 单文件版与部署版业务内容一致（仅 manifest / 图标 href 不同）');
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), emitFinalHtml()],
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 8000,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        assetFileNames: 'assets/[name][extname]'
      }
    }
  }
});
