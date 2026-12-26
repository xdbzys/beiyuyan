#!/usr/bin/env bash
# =============================================================================
# 《背文雁》安卓 APK 一键构建脚本（完全离线，零第三方依赖）
#
# 用法： cd /workspace/wenyan-recite && bash android/build-apk.sh
# 回填： UPDATE_BASE='<公网根URL>/' bash android/build-apk.sh
# 产物： /workspace/背文雁.apk
#
# 顺序严格固定：生成 update-config.js -> 资源编译 -> link(含 assets) -> javac
#              -> d8 -> 追加 dex -> zipalign -> apksigner(v1+v2)。
# zipalign 必须在 apksigner 之前；v2 签名后不得再改动 APK 任何字节。
#
# UPDATE_BASE：环境变量优先（显式传空串会清空 android/update-base.conf）；
# 未设置时读 conf。非空时把值回写 conf，供 gen-manifests.mjs 判定正式发布态。
# 常量只写入独立的 assets/update-config.js，由 MainActivity 运行时内存注入，
# 绝不改写 assets/index.html（后者与成品 HTML 逐字节一致，cmp -s 校验不得破坏）。
# =============================================================================
set -euo pipefail

# ---- 已实测的构建工具链（允许用同名环境变量覆盖，不重新下载） ----
BT="${BT:-/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d66-fa0257cce000/tools/bt/android-14}"
PLAT="${PLAT:-/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d66-fa0257cce000/tools/platform/android-34-ext12}"
ANDROID_JAR="${PLAT}/android.jar"

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${PROJECT_DIR}/build"
SOURCE_HTML="/workspace/背文雁.html"
OUT_APK="/workspace/背文雁.apk"
KEYSTORE="${PROJECT_DIR}/beiyuyan.keystore"
KEY_ALIAS="beiyuyan"
KEY_DNAME="CN=背文雁, O=Beiyuyan, C=CN"
BASE_CONF="${PROJECT_DIR}/update-base.conf"
UPDATE_CONFIG_JS="${PROJECT_DIR}/assets/update-config.js"

# 本地自签名演示口令（仅用于本工程离线 keystore，非任何线上凭据 / token）。
# 可用环境变量 WENYAN_KEYSTORE_PASSWORD 覆盖；已存在的 keystore 会被复用，
# 从而保证后续升级包与当前包使用同一签名。口令不写入 README 或任何文档。
KEYSTORE_PASS="${WENYAN_KEYSTORE_PASSWORD:-beiyuyan-local-only-2026}"

# ---- UPDATE_BASE 读取与 conf 回写（幂等，可反复清空 / 回填） ----
if [ "${UPDATE_BASE+x}" = x ]; then
    EFFECTIVE_BASE="${UPDATE_BASE}"
    # 显式设置：非空回写，空串清空，保证「清空重跑」与「回填重跑」都无需改源码。
    {
        printf '# 站点根绝对 URL（以 / 结尾，可含 ?sharecode=...）；留空表示关闭更新检查\n'
        printf '# 由 build-apk.sh 回写；gen-manifests.mjs 读取以判定是否正式发布态\n'
        if [ -n "${EFFECTIVE_BASE}" ]; then
            printf '%s\n' "${EFFECTIVE_BASE}"
        fi
    } > "${BASE_CONF}"
else
    EFFECTIVE_BASE="$(awk 'NF && $0 !~ /^[[:space:]]*#/ { gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit }' "${BASE_CONF}" 2>/dev/null || true)"
fi

mkdir -p "${PROJECT_DIR}/assets"

# ---- 生成 assets/update-config.js：内容仅把常量挂到 window.__UPDATE_BASE__ ----
# 用 Node 的 JSON.stringify 做安全转义，URL 中的引号 / 反斜杠 / 中文均不会破坏 JS 字面量。
node - "${EFFECTIVE_BASE}" > "${UPDATE_CONFIG_JS}" <<'NODE'
const value = process.argv[2] || '';
process.stdout.write('window.__UPDATE_BASE__ = ' + JSON.stringify(value) + ';\n');
NODE

if [ -n "${EFFECTIVE_BASE}" ]; then
    echo "==> UPDATE_BASE 已注入: ${EFFECTIVE_BASE}"
else
    echo "==> UPDATE_BASE 为空：客户端完全跳过更新检查（离线行为不变）"
fi

echo "==> [0/9] 校验工具链与只读输入"
for required in "${BT}/aapt2" "${BT}/d8" "${BT}/zipalign" \
                "${BT}/lib/apksigner.jar" "${ANDROID_JAR}" "${SOURCE_HTML}" \
                "${PROJECT_DIR}/AndroidManifest.xml" \
                "${PROJECT_DIR}/res/values/strings.xml" \
                "${PROJECT_DIR}/src/com/beiyuyan/wenyan/MainActivity.java" \
                "${PROJECT_DIR}/gen-launcher-icons.py" \
                "${PROJECT_DIR}/assets/tts-bridge.js" \
                "${UPDATE_CONFIG_JS}"; do
    if [ ! -f "${required}" ]; then
        echo "缺少必需文件: ${required}" >&2
        exit 1
    fi
done

echo "==> [1/9] 准备目录并复制成品 HTML 到 assets（逐字节）"
rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}/classes" "${BUILD_DIR}/dex" \
         "${PROJECT_DIR}/assets" "${PROJECT_DIR}/res/values"
cp -f "${SOURCE_HTML}" "${PROJECT_DIR}/assets/index.html"
if ! cmp -s "${SOURCE_HTML}" "${PROJECT_DIR}/assets/index.html"; then
    echo "assets/index.html 与成品 HTML 不一致" >&2
    exit 1
fi
echo "  assets/index.html 与成品 HTML 逐字节一致"
echo "  assets/tts-bridge.js: $(wc -c < "${PROJECT_DIR}/assets/tts-bridge.js") 字节"
echo "  assets/update-config.js: $(wc -c < "${UPDATE_CONFIG_JS}") 字节"

echo "==> [2/9] 生成各密度 launcher 图标（Pillow 缩放，主字「雁」，无外链图片）"
python3 "${PROJECT_DIR}/gen-launcher-icons.py"

echo "==> [3/9] aapt2 compile --dir res"
"${BT}/aapt2" compile --dir "${PROJECT_DIR}/res" -o "${BUILD_DIR}/compiled.flata"

echo "==> [4/9] aapt2 link（-A 直接打入 assets，避免追加破坏对齐）"
"${BT}/aapt2" link -o "${BUILD_DIR}/unsigned.apk" \
    -I "${ANDROID_JAR}" \
    --manifest "${PROJECT_DIR}/AndroidManifest.xml" \
    -R "${BUILD_DIR}/compiled.flata" \
    -A "${PROJECT_DIR}/assets" \
    --auto-add-overlay

echo "==> [5/9] javac -source 11 -target 11（Java 20 显式降级，d8 才接受）"
javac -source 11 -target 11 -cp "${ANDROID_JAR}" \
    -d "${BUILD_DIR}/classes" \
    "${PROJECT_DIR}/src/com/beiyuyan/wenyan/MainActivity.java"

# ---- [5/9] fail-fast：Manifest 声明的组件类必须真实存在于编译产物 ----------
# 背景：ContentProvider / Activity 在应用进程启动阶段就由 ActivityThread 实例化，
# 类名写错会抛 ClassNotFoundException，表现就是「装上新版本一打开就闪退」。
# 曾因把静态内部类写成顶层名（缺 $ 分隔符）踩过坑，这里在打包前强制拦截。
echo "==> [5/9] 校验 Manifest 组件类存在性（防止升级后启动闪退）"
python3 - "${PROJECT_DIR}/AndroidManifest.xml" "${BUILD_DIR}/classes" <<'PY'
import os
import re
import sys
import pathlib

manifest_path, classes_dir = sys.argv[1], sys.argv[2]
text = pathlib.Path(manifest_path).read_text(encoding='utf-8')
pkg_match = re.search(r'package="([^"]+)"', text)
package = pkg_match.group(1) if pkg_match else ''

# 只取四大组件 + application 标签里的 android:name，排除权限名 / 资源引用等。
names = []
for tag in ('activity', 'provider', 'service', 'receiver', 'application'):
    for block in re.finditer(r'<' + tag + r'\b[^>]*>', text, re.S):
        found = re.search(r'android:name="([^"]+)"', block.group(0))
        if found:
            names.append(found.group(1))

checked, missing = [], []
for name in names:
    full = package + name if name.startswith('.') else name
    if not full.startswith('com.beiyuyan.wenyan'):
        continue
    rel = full.replace('.', '/') + '.class'
    checked.append(full)
    if not os.path.isfile(os.path.join(classes_dir, rel)):
        missing.append((full, rel))

for full in checked:
    print('  OK    ' + full)
if missing:
    for full, rel in missing:
        print('  缺失  ' + full + '  ->  ' + rel, file=sys.stderr)
    print('Manifest 声明的组件类不在编译产物中：应用启动会 ClassNotFoundException 闪退，终止构建。',
          file=sys.stderr)
    sys.exit(1)
if not checked:
    print('未解析到任何本包组件类，终止构建。', file=sys.stderr)
    sys.exit(1)
print('  组件类校验通过：' + str(len(checked)) + ' 个')
PY

echo "==> [6/9] d8 --lib android.jar --min-api 21"
mapfile -t CLASS_FILES < <(find "${BUILD_DIR}/classes" -type f -name '*.class' | sort)
if [ "${#CLASS_FILES[@]}" -eq 0 ]; then
    echo "javac 未产出任何 class 文件" >&2
    exit 1
fi
"${BT}/d8" --lib "${ANDROID_JAR}" --min-api 21 \
    --output "${BUILD_DIR}/dex" "${CLASS_FILES[@]}"
DEX_FILE="${BUILD_DIR}/dex/classes.dex"
if [ ! -s "${DEX_FILE}" ]; then
    echo "classes.dex 缺失或为空" >&2
    exit 1
fi
echo "  classes.dex: $(wc -c < "${DEX_FILE}") 字节"

echo "==> [7/9] 把 classes.dex 追加到 APK 根目录（STORED，随后 zipalign 对齐）"
cp -f "${BUILD_DIR}/unsigned.apk" "${BUILD_DIR}/with-dex.apk"
python3 - "${BUILD_DIR}/with-dex.apk" "${DEX_FILE}" <<'PY'
import sys
import zipfile

apk_path, dex_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk_path, "a", compression=zipfile.ZIP_STORED) as apk:
    apk.write(dex_path, "classes.dex")
print("  已追加 classes.dex 到 APK 根目录")
PY

echo "==> [8/9] zipalign -f -p 4（必须早于 apksigner）"
"${BT}/zipalign" -f -p 4 \
    "${BUILD_DIR}/with-dex.apk" "${BUILD_DIR}/aligned.apk"

echo "==> [9/9] 自签名 v1 + v2"
if [ ! -f "${KEYSTORE}" ]; then
    echo "  首次构建：生成 beiyuyan.keystore（CN=背文雁, O=Beiyuyan, C=CN）"
    keytool -genkeypair -keystore "${KEYSTORE}" -alias "${KEY_ALIAS}" \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -storepass "${KEYSTORE_PASS}" -keypass "${KEYSTORE_PASS}" \
        -dname "${KEY_DNAME}"
else
    echo "  复用已有 beiyuyan.keystore（升级包签名保持一致）"
fi

java -jar "${BT}/lib/apksigner.jar" sign \
    --ks "${KEYSTORE}" \
    --ks-key-alias "${KEY_ALIAS}" \
    --ks-pass "pass:${KEYSTORE_PASS}" \
    --key-pass "pass:${KEYSTORE_PASS}" \
    --v1-signing-enabled true \
    --v2-signing-enabled true \
    --out "${OUT_APK}" \
    "${BUILD_DIR}/aligned.apk"

echo "==> 构建完成"
ls -l "${OUT_APK}"
echo "==> apksigner verify --verbose --print-certs"
java -jar "${BT}/lib/apksigner.jar" verify --verbose --print-certs "${OUT_APK}"
echo "==> aapt2 dump badging（关键行）"
"${BT}/aapt2" dump badging "${OUT_APK}" | head -20
