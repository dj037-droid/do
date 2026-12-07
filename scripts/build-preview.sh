#!/usr/bin/env bash
# 휴대폰 미리보기용: 앱 하나를 파일 하나(index.html)로 묶습니다.
# 사용: bash scripts/build-preview.sh [앱 폴더] [결과 파일]
#   bash scripts/build-preview.sh                      → 식단 앱, preview/index.html
#   bash scripts/build-preview.sh apps/schedule preview-kids/index.html
set -euo pipefail
cd "$(dirname "$0")/.."
APP=${1:-apps/meal}
OUT=${2:-preview/index.html}
TMP=$(mktemp -d)
cp "$APP/app.json" "$TMP/app.json.bak"
trap 'cp "$TMP/app.json.bak" "$APP/app.json"' EXIT
# 화면별 분할 로딩을 끄고 한 덩어리로 내보냅니다 (미리보기 링크에서는 추가 파일을 못 불러와서).
node -e "
const f=process.argv[1],fs=require('fs'),j=JSON.parse(fs.readFileSync(f));
j.expo.plugins=(j.expo.plugins||[]).map(p=>(p==='expo-router'||p[0]==='expo-router')?['expo-router',{asyncRoutes:false}]:p);
fs.writeFileSync(f,JSON.stringify(j,null,2))" "$APP/app.json"
(cd "$APP" && npx expo export --platform web --output-dir "$TMP/dist")
mkdir -p "$(dirname "$OUT")"
node scripts/inline-preview.js "$TMP/dist" "$OUT"
