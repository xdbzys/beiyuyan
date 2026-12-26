#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
背文雁 · 官网一键同步脚本
================================================
把本地 deploy/ 目录的全部文件同步到 GitHub Pages 仓库（默认 xdbzys/beiyuyan），
并可选做版本更新（--bump）。全程走 GitHub Contents API（PUT 幂等），
中文文件名 / 二进制（APK、PNG、gz）均正确处理，不依赖 github.com 的 git 协议。

令牌读取顺序（绝不写死在脚本里）：
  1. 命令行 --token
  2. 环境变量 GITHUB_TOKEN
  3. 脚本同级 .github_token 文件（一行，普通文本；请加入 .gitignore，切勿提交）

用法示例：
  # 仅同步（改完本地文件后）
  GITHUB_TOKEN=ghp_xxx python3 sync-site.py
  python3 sync-site.py --dry-run            # 只看计划、不推送
  python3 sync-site.py --bump "新增XX功能"  # 版本+1 并同步

依赖：仅 Python 标准库。
"""
import os
import sys
import json
import time
import base64
import hashlib
import argparse
import urllib.request
import urllib.error
from urllib.parse import quote
from datetime import date

API = "https://api.github.com"
DEFAULT_OWNER = "xdbzys"
DEFAULT_REPO = "beiyuyan"
HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DEPLOY = os.path.abspath(os.path.join(HERE, "..", "deploy"))


def resolve_token(args):
    if args.token:
        return args.token.strip()
    env = os.environ.get("GITHUB_TOKEN")
    if env and env.strip():
        return env.strip()
    f = os.path.join(HERE, ".github_token")
    if os.path.isfile(f):
        with open(f, "r", encoding="utf-8") as fh:
            t = fh.read().strip()
            if t:
                return t
    sys.stderr.write(
        "错误：未找到 GitHub 令牌。请通过以下任一方式提供：\n"
        "  1) 环境变量：export GITHUB_TOKEN=ghp_xxx\n"
        "  2) 脚本同级 .github_token 文件（一行令牌，并加入 .gitignore）\n"
        "  3) 命令行：--token ghp_xxx\n"
    )
    sys.exit(2)


def api(token, method, path, data=None, tries=4):
    """带重试的 API 调用：网络抖动 / 大响应截断（IncompleteRead）会自动重试。
    HTTP 业务错误（非 2xx）直接返回，不重试。"""
    last = None
    for i in range(tries):
        url = API + path
        req = urllib.request.Request(url, method=method)
        req.add_header("Authorization", "Bearer " + token)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("User-Agent", "beiyuyan-sync")
        if data is not None:
            req.add_header("Content-Type", "application/json")
            req.data = json.dumps(data).encode("utf-8")
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read().decode("utf-8"))
            except Exception:
                return e.code, {"message": str(e)}
        except Exception as e:  # 连接/读取失败：重试
            last = e
            if i < tries - 1:
                time.sleep(2)
    raise last


def collect_files(deploy):
    out = []
    for root, _dirs, names in os.walk(deploy):
        for n in names:
            full = os.path.join(root, n)
            rel = os.path.relpath(full, deploy)
            out.append((rel, full))
    # 稳定顺序：先根目录文件，再子目录
    out.sort(key=lambda x: (x[0].count("/"), x[0]))
    return out


def build_sha_map(token, owner, repo, dirs):
    """按目录一次性拉取文件清单拿到 sha（不含文件内容），避免对大文件逐个 GET。
    返回 {相对路径: sha}。"""
    m = {}
    for d in dirs:
        endpoint = f"/repos/{owner}/{repo}/contents"
        if d:
            endpoint += "/" + quote(d)
        status, data = api(token, "GET", endpoint)
        if status == 200 and isinstance(data, list):
            for e in data:
                if e.get("type") == "file" and e.get("name"):
                    rel = (d + "/" + e["name"]) if d else e["name"]
                    m[rel] = e.get("sha")
    return m


def put_file(token, owner, repo, rel, full, sha, dry_run):
    enc = quote(rel)
    endpoint = f"/repos/{owner}/{repo}/contents/{enc}"
    if dry_run:
        size = os.path.getsize(full)
        print(f"  [dry] PUT {rel}  ({size} bytes)" + (f"  sha={sha[:8]}…" if sha else "  (新建)"))
        return True
    with open(full, "rb") as fh:
        b64 = base64.b64encode(fh.read()).decode("ascii")
    payload = {"message": "官网同步: " + rel, "content": b64}
    if sha:  # 已存在则带 sha 走更新
        payload["sha"] = sha
    s, resp = api(token, "PUT", endpoint, payload)
    ok = s in (200, 201)
    print(f"  {'OK ' if ok else 'ERR'} [{s}] {rel}")
    if not ok:
        print("      ", str(resp)[:200])
    return ok


def ensure_pages(token, owner, repo):
    s, resp = api(token, "POST", f"/repos/{owner}/{repo}/pages",
                  {"source": {"branch": "main", "path": "/"}})
    if s == 201:
        print("GitHub Pages 已启用:", resp.get("html_url"))
    elif s == 409:
        print("GitHub Pages 已处于启用状态（无需重复开启）")
    else:
        print(f"Pages 启用返回 {s}: {resp.get('message')}（可忽略，手动在仓库 Settings 开启即可）")


def bump_version(deploy, message):
    """版本+1：自增 versionCode、刷新日期、重算 APK 大小与 SHA-256、追加更新日志。"""
    vpath = os.path.join(deploy, "version.json")
    apath = os.path.join(deploy, "app-update.json")
    if not os.path.isfile(vpath):
        print("  跳过版本更新：未找到 version.json")
        return
    with open(vpath, "r", encoding="utf-8") as fh:
        v = json.load(fh)
    apk = os.path.join(deploy, "背文雁.apk")
    apk_size = os.path.getsize(apk) if os.path.isfile(apk) else v.get("apkSize", 0)
    apk_sha = ""
    if os.path.isfile(apk):
        with open(apk, "rb") as fh:
            apk_sha = hashlib.sha256(fh.read()).hexdigest()

    old_code = int(v.get("versionCode", 100))
    new_code = old_code + 1
    # 版本号按语义化自增 patch
    ver = v.get("version", "1.0.0")
    parts = ver.split(".")
    if len(parts) == 3 and parts[2].isdigit():
        parts[2] = str(int(parts[2]) + 1)
        new_ver = ".".join(parts)
    else:
        new_ver = ver
    today = date.today().strftime("%Y-%m-%d")

    for key in ("version", "apkVersion", "webVersion"):
        v[key] = new_ver
    for key in ("versionCode", "apkVersionCode", "webVersionCode"):
        v[key] = new_code
    v["releaseDate"] = today
    v["minVersionCode"] = new_code
    v["apkSize"] = apk_size
    if apk_sha:
        v["apkSha256"] = apk_sha
    old_log = v.get("changelog", "")
    v["changelog"] = f"v{new_ver} {message}\n" + old_log

    with open(vpath, "w", encoding="utf-8") as fh:
        json.dump(v, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    # 同步更新 app-update.json（保留其额外字段）
    if os.path.isfile(apath):
        with open(apath, "r", encoding="utf-8") as fh:
            a = json.load(fh)
        for key in ("version", "apkVersion", "webVersion", "versionCode",
                    "apkVersionCode", "webVersionCode", "releaseDate",
                    "minVersionCode", "apkSize", "apkSha256", "changelog"):
            if key in v:
                a[key] = v[key]
        with open(apath, "w", encoding="utf-8") as fh:
            json.dump(a, fh, ensure_ascii=False, indent=2)
            fh.write("\n")

    print(f"  版本已更新 -> v{new_ver} (versionCode={new_code}), 发布日期 {today}")
    print(f"  APK 大小 {apk_size} 字节, SHA-256 {apk_sha[:16]}...")


def main():
    p = argparse.ArgumentParser(description="背文雁官网一键同步到 GitHub Pages")
    p.add_argument("--dir", default=DEFAULT_DEPLOY, help="本地官网目录（默认 ../deploy）")
    p.add_argument("--owner", default=DEFAULT_OWNER)
    p.add_argument("--repo", default=DEFAULT_REPO)
    p.add_argument("--token", help="GitHub 令牌（优先用环境变量 GITHUB_TOKEN）")
    p.add_argument("--bump", metavar="MSG", help="先做版本更新（版本+1）再同步")
    p.add_argument("--dry-run", action="store_true", help="只打印计划，不推送")
    p.add_argument("--no-pages", action="store_true", help="跳过启用 Pages（已启用时可加）")
    args = p.parse_args()

    deploy = os.path.abspath(args.dir)
    if not os.path.isdir(deploy):
        sys.stderr.write(f"错误：目录不存在 {deploy}\n")
        sys.exit(1)

    token = None
    if not args.dry_run:
        token = resolve_token(args)

    if args.bump:
        if args.dry_run:
            print(f"[dry] 将执行版本更新：{args.bump}")
        else:
            print("== 版本更新 ==")
            bump_version(deploy, args.bump)

    files = collect_files(deploy)
    print(f"== 同步 {len(files)} 个文件 到 {args.owner}/{args.repo} ==")

    # 收集去重目录，按目录批量取 sha（不含内容），避免大文件逐个 GET 被截断
    dirs = set()
    for rel, _ in files:
        d = os.path.dirname(rel)
        dirs.add(d)
    sha_map = {}
    if not args.dry_run:
        sha_map = build_sha_map(token, args.owner, args.repo, sorted(dirs))
        print(f"  远端已索引 {len(sha_map)} 个文件 sha")

    ok = 0
    for rel, full in files:
        sha = sha_map.get(rel)
        if put_file(token, args.owner, args.repo, rel, full, sha, args.dry_run):
            ok += 1

    if not args.no_pages and not args.dry_run:
        ensure_pages(token, args.owner, args.repo)

    print(f"\n完成：{ok}/{len(files)} 个文件成功" + ("（dry-run）" if args.dry_run else ""))
    if not args.dry_run:
        print(f"官网地址：https://{args.owner}.github.io/{args.repo}/")


if __name__ == "__main__":
    main()
