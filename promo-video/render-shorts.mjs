// 쇼츠를 한 번에 렌더링합니다. 결과: ../content/shorts/<id>.mp4
//   node render-shorts.mjs            → 레시피 쇼츠 전부 (업로드 순서대로)
//   node render-shorts.mjs 5          → 레시피 쇼츠 처음 5개
//   node render-shorts.mjs bulgogi    → 특정 레시피만
//   node render-shorts.mjs topics     → 주제형 쇼츠 전부 (src/shorts/topics.ts)
//   node render-shorts.mjs topic-reading → 주제형 쇼츠 하나
// 인터넷이 막힌 곳에서는 BROWSER=/크롬/경로 node render-shorts.mjs ... 처럼 실행
import { bundle } from "@remotion/bundler";
import { getCompositions, renderMedia } from "@remotion/renderer";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const browserExecutable = process.env.BROWSER || null;
const data = JSON.parse(readFileSync("src/shorts/data.json", "utf8"));
const arg = process.argv[2];

const out = join(process.cwd(), "..", "content", "shorts");
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: join(process.cwd(), "src", "index.ts") });
const all = await getCompositions(serveUrl, { browserExecutable });

const recipeIds = data.map((r) => `short-${r.id}`);
const ids = !arg
  ? recipeIds
  : /^\d+$/.test(arg)
    ? recipeIds.slice(0, Number(arg))
    : arg === "topics"
      ? all.map((c) => c.id).filter((id) => id.startsWith("topic-"))
      : all.map((c) => c.id).filter((id) => id === arg || id === `short-${arg}`);
if (!ids.length) throw new Error(`영상을 찾지 못했어요: ${arg}`);

for (const [i, id] of ids.entries()) {
  const composition = all.find((c) => c.id === id);
  const outputLocation = join(out, `${id.replace(/^short-/, "")}.mp4`);
  await renderMedia({ composition, serveUrl, browserExecutable, codec: "h264", outputLocation, crf: 20 });
  console.log(`[${i + 1}/${ids.length}] ${id} → ${outputLocation}`);
}
