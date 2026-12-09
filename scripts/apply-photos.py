"""고른 메뉴 사진을 앱에 넣습니다.

  python3 scripts/apply-photos.py <picks.json> <원본 폴더>

picks.json: { "레시피id": {"title","artist","license","page"}, ... }
원본 폴더: <레시피id>.jpg (위키미디어 공용에서 받은 960px 사진)
결과: packages/meal/assets/food/<id>.jpg (720x480, 가운데 잘라냄) + packages/meal/src/photos.ts
"""
import json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
picks = json.load(open(sys.argv[1], encoding="utf-8"))
src = sys.argv[2]
out = os.path.join(ROOT, "packages/meal/assets/food")
os.makedirs(out, exist_ok=True)
W, H = 720, 480
lines_p, lines_c = [], []
for rid in sorted(picks):
    p = picks[rid]
    im = Image.open(os.path.join(src, rid + ".jpg"))
    im = ImageOps.exif_transpose(im).convert("RGB")
    cy = p.get("cy", 0.5)  # 세로로 어디를 중심으로 자를지 (0 위 ~ 1 아래)
    im = ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, cy))
    im.save(os.path.join(out, rid + ".jpg"), quality=80, optimize=True, progressive=True)
    lines_p.append(f"  '{rid}': require('../assets/food/{rid}.jpg'),")
    esc = lambda s: s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")
    lines_c.append(
        f"  '{rid}': {{ title: '{esc(p['title'].removeprefix('File:'))}', artist: '{esc(p['artist'] or '작가 미상')}', "
        f"license: '{esc(p['license'])}', url: '{esc(p['page'])}', cropped: true }},"
    )
head = open(os.path.join(ROOT, "packages/meal/src/photos.ts"), encoding="utf-8").read().split("export const PHOTOS")[0]
body = "export const PHOTOS: Record<string, ImageSourcePropType> = {\n" + "\n".join(lines_p) + "\n};\n\n"
body += "export const PHOTO_CREDITS: Record<string, PhotoCredit> = {\n" + "\n".join(lines_c) + "\n};\n"
open(os.path.join(ROOT, "packages/meal/src/photos.ts"), "w", encoding="utf-8").write(head + body)
print(f"사진 {len(picks)}개를 넣었어요 → {out}")
