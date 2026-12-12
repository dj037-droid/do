"""고른 메뉴 사진을 앱에 넣습니다.

  python3 scripts/apply-photos.py <picks.json> <원본 폴더>

picks.json: { "레시피id": {"title","artist","license","page"}, ... }
원본 폴더: <레시피id>.jpg (위키미디어 공용에서 받은 960px 사진)
결과: packages/meal/assets/food/<id>.jpg (720x480, 가운데 잘라냄) + packages/meal/src/photos.ts
"""
import json, os, re, sys
from PIL import Image, ImageEnhance, ImageOps

# 허용 라이선스만 씁니다 (상업적 이용·변경 가능). NC(비영리)·ND(변경 금지)는 거부합니다.
ALLOWED = re.compile(r"^(CC0|Public domain|CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)( kr)?)$")


def license_url(lic: str) -> str:
    if lic == "CC0":
        return "https://creativecommons.org/publicdomain/zero/1.0/deed.ko"
    if lic == "Public domain":
        return "https://commons.wikimedia.org/wiki/Commons:Licensing/ko"
    m = re.match(r"CC (BY(?:-SA)?) ([0-9.]+)( kr)?", lic)
    kind, ver, kr = m.group(1).lower(), m.group(2), "kr/" if m.group(3) else ""
    return f"https://creativecommons.org/licenses/{kind}/{ver}/{kr}deed.ko"


def clean_artist(a: str) -> str:
    a = re.sub(r"\[?https?://\S+\s*", "", a or "").replace("]", "").strip()
    a = re.sub(r"^by\s+", "", a, flags=re.I).strip()
    return a

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
picks = json.load(open(sys.argv[1], encoding="utf-8"))
src = sys.argv[2]
out = os.path.join(ROOT, "packages/meal/assets/food")
os.makedirs(out, exist_ok=True)
W, H = 720, 480
lines_p, lines_c = [], []
for rid in sorted(picks):
    p = picks[rid]
    if not ALLOWED.match(p["license"]):
        sys.exit(f"허용되지 않는 라이선스: {rid} {p['license']}")
    artist = clean_artist(p["artist"])
    if not artist:
        sys.exit(f"작가를 확인할 수 없는 사진: {rid}")
    im = Image.open(os.path.join(src, rid + ".jpg"))
    im = ImageOps.exif_transpose(im).convert("RGB")
    cy = p.get("cy", 0.5)  # 세로로 어디를 중심으로 자를지 (0 위 ~ 1 아래)
    im = ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, cy))
    # 살짝 생생하게: 대비·채도를 조금 올립니다 (원본을 바꾼 것이므로 출처에 '보정'으로 표시)
    im = ImageEnhance.Contrast(im).enhance(1.05)
    im = ImageEnhance.Color(im).enhance(1.10)
    im.save(os.path.join(out, rid + ".jpg"), quality=80, optimize=True, progressive=True)
    lines_p.append(f"  '{rid}': require('../assets/food/{rid}.jpg'),")
    esc = lambda s: s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")
    lines_c.append(
        f"  '{rid}': {{ title: '{esc(p['title'].removeprefix('File:'))}', artist: '{esc(artist)}', "
        f"license: '{esc(p['license'])}', licenseUrl: '{license_url(p['license'])}', url: '{esc(p['page'])}', cropped: true }},"
    )
head = open(os.path.join(ROOT, "packages/meal/src/photos.ts"), encoding="utf-8").read().split("export const PHOTOS")[0]
body = "export const PHOTOS: Record<string, ImageSourcePropType> = {\n" + "\n".join(lines_p) + "\n};\n\n"
body += "export const PHOTO_CREDITS: Record<string, PhotoCredit> = {\n" + "\n".join(lines_c) + "\n};\n"
open(os.path.join(ROOT, "packages/meal/src/photos.ts"), "w", encoding="utf-8").write(head + body)
# 사람이 읽는 출처 목록 (저장소 기록용)
md = ["# 메뉴 사진 출처", "", "모든 사진은 위키미디어 공용(Wikimedia Commons)의 자유 이용 사진입니다.",
      "앱에서는 720×480으로 잘라내고 대비·채도를 조금 보정했습니다. CC BY-SA 사진의 수정본은 같은 라이선스를 따릅니다.", "",
      "| 레시피 | 원본 파일 | 작가 | 라이선스 |", "|---|---|---|---|"]
for rid in sorted(picks):
    p = picks[rid]
    md.append(f"| {rid} | [{p['title'].removeprefix('File:')}]({p['page']}) | {clean_artist(p['artist'])} | [{p['license']}]({license_url(p['license'])}) |")
open(os.path.join(ROOT, "docs/legal/photo-credits.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
print(f"사진 {len(picks)}개를 넣었어요 → {out}")
