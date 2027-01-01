#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把当前工程重新打包成源码阅览站（source-deploy/source/）：
  - tree/<path>          每个文件的可在线读取副本
  - file-list.json       清单（路径 / 大小 / 是否文本 / 行数）
  - beiyuyan-source.zip  整包下载（根目录 beiyuyan-source/）
用法：python3 scripts/pack-source.py
"""
import os
import json
import zipfile
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
OUT = os.path.join(ROOT, 'source-deploy', 'source')
INDEX_HTML = os.path.join(OUT, 'index.html')
ZIP_NAME = 'beiyuyan-source.zip'
ZIP_ROOT = 'beiyuyan-source'

DIR_SKIP = {'node_modules', 'dist', 'deploy', 'source-deploy', '.git', '.idea',
            'build', '.gradle', '__pycache__'}
PATH_SKIP_PREFIX = ('android/build/', 'android/.gradle/', 'tests/_tmp/', 'tests/logs/')
FILE_SKIP_NAMES = {'.github_token', '.DS_Store'}
FILE_SKIP_EXT = ('.apk', '.zip', '.keystore', '.jks', '.log', '.gz', '.pyc')


def include(rel):
    if any(rel == d or rel.startswith(d + '/') for d in DIR_SKIP):
        return False
    if rel.startswith(PATH_SKIP_PREFIX):
        return False
    name = rel.rsplit('/', 1)[-1]
    if name in FILE_SKIP_NAMES:
        return False
    if name.endswith(FILE_SKIP_EXT):
        return False
    if rel.startswith('tests/') and name.startswith('shot') and name.endswith('.png'):
        return False
    return True


def collect():
    out = []
    for base, dirs, names in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in DIR_SKIP and not d.startswith('.git'))
        for n in sorted(names):
            full = os.path.join(base, n)
            rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
            if include(rel):
                out.append((rel, full))
    out.sort(key=lambda x: (x[0].count('/'), x[0]))
    return out


def main():
    index_html = open(INDEX_HTML, encoding='utf-8').read() if os.path.isfile(INDEX_HTML) else ''
    shutil.rmtree(OUT, ignore_errors=True)
    tree = os.path.join(OUT, 'tree')
    os.makedirs(tree)
    if index_html:
        open(INDEX_HTML, 'w', encoding='utf-8').write(index_html)

    files = []
    zip_path = os.path.join(OUT, ZIP_NAME)
    zf = zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9)
    for rel, full in collect():
        data = open(full, 'rb').read()
        is_text = b'\x00' not in data[:8000]
        text = ''
        if is_text:
            try:
                text = data.decode('utf-8')
            except UnicodeDecodeError:
                is_text = False
        rec = {'path': rel, 'size': len(data), 'text': is_text,
               'lines': (text.count('\n') + (0 if text.endswith('\n') else 1)) if (is_text and text) else 0}
        files.append(rec)
        dest = os.path.join(tree, *rel.split('/'))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'wb').write(data)
        zf.write(full, ZIP_ROOT + '/' + rel)
    zf.close()

    with open(os.path.join(OUT, 'file-list.json'), 'w', encoding='utf-8') as fh:
        json.dump({'files': files, 'zip': ZIP_NAME}, fh, ensure_ascii=False, indent=2)
        fh.write('\n')

    # 同步一份到 /workspace，方便直接发文件
    ws_zip = '/workspace/背文雁-源码.zip'
    if os.path.isdir('/workspace'):
        shutil.copyfile(zip_path, ws_zip)

    pkg = json.load(open(os.path.join(ROOT, 'package.json'), encoding='utf-8'))
    print('版本 v%s · 文件 %d 个 · 压缩包 %.2f MB' % (
        pkg.get('version'), len(files), os.path.getsize(zip_path) / 1048576.0))


if __name__ == '__main__':
    main()
