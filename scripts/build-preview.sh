#!/usr/bin/env bash
# 휴대폰 미리보기용: 식단 앱을 파일 하나(preview/index.html)로 묶습니다.
# 사용: bash scripts/build-preview.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d)
cp apps/meal/app.json "$TMP/app.json.bak"
trap 'cp "$TMP/app.json.bak" apps/meal/app.json' EXIT
# 화면별 분할 로딩을 끄고 한 덩어리로 내보냅니다 (미리보기 링크에서는 추가 파일을 못 불러와서).
node -e "const f='apps/meal/app.json',fs=require('fs'),j=JSON.parse(fs.readFileSync(f));j.expo.plugins=[['expo-router',{asyncRoutes:false}]];fs.writeFileSync(f,JSON.stringify(j,null,2))"
(cd apps/meal && npx expo export --platform web --output-dir "$TMP/dist")
mkdir -p preview
node scripts/inline-preview.js "$TMP/dist" preview/index.html
