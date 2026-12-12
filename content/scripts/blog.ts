/**
 * 레시피 데이터(packages/meal)로 네이버 블로그 글 초안을 만듭니다.
 *
 *   npm run blog            → content/blog/*.md (메뉴 전체) + 업로드 일정표
 *   이미 있던 글은 번호를 그대로 두고, 새 메뉴는 뒤에 이어 붙입니다.
 *   npm run blog -- 3       → 처음 3개만
 *
 * 초안은 뼈대입니다. [✍️ ...] 자리에 직접 겪은 이야기와 사진을 꼭 넣어 주세요.
 * 네이버는 비슷한 글(유사문서)과 경험 없는 글을 낮게 평가합니다.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLERGEN_LABEL, RECIPES } from '../../packages/meal/src/recipes';
import { buyName, PARTNER_LINKS } from '../../packages/meal/src/shop';
import { toolsFor, toolUrl } from '../../packages/meal/src/tools';
import { TOOL_LINKS } from '../../packages/meal/src/tool-links';
import type { AgeGroup, Recipe } from '../../packages/meal/src/types';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'blog');

/** 블로그·앱·쇼츠 주소. 바꾸면 모든 초안에 반영됩니다. */
const LINKS = {
  shorts: '[유튜브 쇼츠 링크]',
  app: '[우리집 식탁 앱 링크]',
};

const AGE_LABEL: Record<AgeGroup, string> = {
  baby: '아기(이유식)',
  toddler: '유아(1~6세)',
  child: '어린이',
  teen: '청소년',
  adult: '어른',
};

const PROTEIN_WORD: Record<string, string> = {
  beef: '소고기',
  pork: '돼지고기',
  chicken: '닭고기',
  fish: '생선',
  seafood: '해산물',
  egg: '달걀',
  tofu: '두부',
  none: '채소',
};

const DISCLOSURE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

/** 레시피에 맞는 검색 키워드. 첫 번째가 대표 키워드(제목 맨 앞). */
export function keywords(r: Recipe): string[] {
  const name = r.title.replace(/^(부드러운|간단|초간단|든든한)\s*/, '');
  const kid = r.groups.includes('toddler') ? '유아식' : '아이 반찬';
  const meal = r.meals.includes('breakfast') ? '아침메뉴' : '저녁메뉴';
  const list = [
    `${name} 레시피`,
    `${kid} ${name}`,
    `${name} 만들기`,
    `아이 ${meal}`,
    `${PROTEIN_WORD[r.protein]} 요리`,
  ];
  if (r.split?.babyFromMonths) list.push(`${r.split.babyFromMonths}개월 이유식`);
  if (r.minutes <= 15) list.push(`${r.minutes}분 요리`);
  return [...new Set(list)];
}

export function titles(r: Recipe): string[] {
  const [main, kid] = keywords(r);
  const baby = r.split?.babyFromMonths ? ` 아기 몫까지` : '';
  return [
    `${main} | ${r.minutes}분이면 끝, 아이가 잘 먹는 ${r.title}${baby}`,
    `${kid} 고민 끝! ${r.title} 쉽게 만드는 법 (${r.minutes}분)`,
    `${r.title} 황금레시피, 온 가족이 같이 먹는 ${r.meals.includes('breakfast') ? '아침' : '저녁'}`,
  ];
}

function related(r: Recipe): Recipe[] {
  const score = (o: Recipe) =>
    (o.protein === r.protein ? 2 : 0) + o.tags.filter((t) => r.tags.includes(t)).length + (o.meals[0] === r.meals[0] ? 1 : 0);
  return RECIPES.filter((o) => o.id !== r.id)
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))
    .slice(0, 3);
}

/** 쿠팡 파트너스 링크를 걸 항목: 이 요리에 쓰면 편한 도구(앱과 같은 것) + 주재료. 앱에 넣은 링크가 있으면 그대로 씁니다. */
function shoppable(r: Recipe): { name: string; url?: string; tool: boolean }[] {
  const tools = toolsFor(r).map((t) => ({ name: t.name, url: TOOL_LINKS[t.name] ? toolUrl(t) : undefined, tool: true }));
  const main = r.ingredients
    .filter((i) => i.category !== '양념')
    .map((i) => buyName(i.name))
    .filter((n, i, a) => a.indexOf(n) === i)
    .slice(0, 4)
    .map((n) => ({ name: n, url: PARTNER_LINKS[n], tool: false }));
  return [...tools, ...main];
}

export function post(r: Recipe): string {
  const kw = keywords(r);
  const [title, ...alt] = titles(r);
  const n = r.nutrition;
  const ages = r.groups.map((g) => AGE_LABEL[g]).join(', ');
  const allergy = r.allergens.length ? r.allergens.map((a) => ALLERGEN_LABEL[a]).join(', ') : '없음';
  const L: string[] = [];

  L.push(`<!-- 대표 키워드: ${kw[0]} / 보조: ${kw.slice(1).join(', ')} -->`);
  L.push(`<!-- 다른 제목 후보: ${alt.join(' || ')} -->`, '');
  L.push(`# ${title}`, '');
  // 경제적 이해관계는 글 맨 앞에 표시합니다 (공정위 추천·보증 심사지침 2024.12 개정)
  L.push(`> ${DISCLOSURE}`, '');
  L.push(`📷 [대표 사진: 완성된 ${r.title}, 밝은 곳에서 위에서 찍기]`, '');
  L.push(
    `안녕하세요! 오늘은 **${kw[0]}**를 소개할게요.`,
    `${r.minutes}분이면 만들 수 있고, ${r.split ? '간하기 전에 아기 몫을 덜어낼 수 있어서 ' : ''}아이와 어른이 같은 메뉴로 한 끼를 해결할 수 있어요.`,
    '',
    `[✍️ 직접 쓰기 2~3문장: 이 메뉴를 만들게 된 이유. 예) "요즘 아이가 ${PROTEIN_WORD[r.protein]}를 잘 안 먹어서..."]`,
    '',
  );

  L.push('## 한눈에 보기', '');
  L.push('| 항목 | 내용 |', '|---|---|');
  L.push(`| 조리 시간 | ${r.minutes}분 |`);
  L.push(`| 먹을 수 있는 나이 | ${ages}${r.split?.babyFromMonths ? ` (아기는 생후 ${r.split.babyFromMonths}개월부터 덜어내기)` : ''} |`);
  L.push(`| 알레르기 재료 | ${allergy} |`);
  L.push(`| 열량(어른 1인분) | 약 ${n.kcal}kcal${r.withRice ? ' (밥 1공기 포함)' : ''} |`, '');

  L.push(`## ${r.title} 재료`, '');
  L.push(`📷 [재료 사진: 손질 전 재료를 한 접시에]`, '');
  for (const i of r.ingredients) L.push(`- ${i.name} ${i.amount}`);
  L.push('');

  L.push(`## ${kw[2]} (${r.steps.length}단계)`, '');
  r.steps.forEach((s, i) => {
    L.push(`**${i + 1}.** ${s}`, '', `📷 [${i + 1}단계 사진]`, '');
    if (r.split && r.split.afterStep === i) {
      L.push(`> 👶 **아기 몫 덜어내기 (여기서!)**`, `> ${r.split.note}`, '');
    }
  });
  L.push(`[✍️ 직접 쓰기: 만들면서 느낀 팁 1가지. 예) 불 세기, 대체 재료, 실패했던 점]`, '');

  if (r.split) {
    L.push(`## 아기·유아 몫은 이렇게`, '');
    L.push(
      `이 메뉴의 장점은 따로 이유식을 만들지 않아도 된다는 거예요. ${r.split.afterStep + 1}단계까지 만든 뒤 간을 하기 전에 덜어내면 됩니다.`,
      '',
      `- 대상: ${r.split.groups.map((g) => AGE_LABEL[g]).join(', ')}${r.split.babyFromMonths ? ` / 생후 ${r.split.babyFromMonths}개월부터` : ''}`,
      `- 방법: ${r.split.note}`,
      '',
      `※ 처음 먹는 재료는 소량부터, 아이 상태에 따라 소아과와 상의해 주세요.`,
      '',
    );
  }

  if (r.allergens.length) {
    L.push(`## 알레르기가 있다면`, '');
    L.push(`이 메뉴에 들어가는 알레르기 재료: **${allergy}**`);
    for (const a of r.adaptable ?? []) L.push(`- ${ALLERGEN_LABEL[a.allergen]} 알레르기: ${a.how}`);
    L.push('');
  }

  L.push(`## 영양 정보 (어른 1인분 추정)`, '');
  L.push(`열량 ${n.kcal}kcal · 단백질 ${n.protein}g · 탄수화물 ${n.carbs}g · 지방 ${n.fat}g · 나트륨 ${n.sodium}mg`, '');
  L.push(`아이 몫은 어른의 1/3~1/2 정도로 덜어 주시면 돼요.`, '');

  L.push(`## 이 요리에 쓴 것들`, '');
  L.push(`[🛒 실제로 써 본 것만 남기고 나머지는 지워 주세요. 링크가 [링크]로 비어 있으면 쿠팡 파트너스에서 만들어 넣어 주세요.]`, '');
  const items = shoppable(r);
  L.push('**이 요리에 쓰면 편한 도구**');
  for (const x of items.filter((x) => x.tool)) L.push(`- ${x.name}: ${x.url ?? '[링크]'}`);
  L.push('', '**주재료**');
  for (const x of items.filter((x) => !x.tool)) L.push(`- ${x.name}: ${x.url ?? '[링크]'}`);
  L.push('');

  L.push(`## 같이 보면 좋은 레시피`, '');
  for (const o of related(r)) L.push(`- ${o.emoji} ${o.title} 레시피 → [내 블로그 글 링크]`);
  L.push('');

  L.push(`## 마무리`, '');
  L.push(
    `[✍️ 직접 쓰기: 아이 반응, 다음에 바꿔 볼 점. 이 부분이 글의 점수를 가장 크게 올립니다]`,
    '',
    `만드는 과정은 30초 영상으로도 올려 두었어요 👉 ${LINKS.shorts}`,
    `우리 가족 나이·알레르기에 맞춰 매일 메뉴를 골라 주는 앱도 만들고 있어요 👉 ${LINKS.app}`,
    '',
  );
  L.push(`${DISCLOSURE}`, '');
  const tags = [...kw, r.title, '유아식', '아이반찬', '가족식단', ...r.tags.filter((t) => !['인기', '아이', '한', '그릇'].includes(t))].map((t) => '#' + t.replace(/\s+/g, ''));
  L.push([...new Set(tags)].slice(0, 15).join(' '), '');
  return L.join('\n');
}

/** 업로드 순서: 검색이 많은 메뉴(인기 태그·짧은 시간·아기 몫)부터 */
export function priority(r: Recipe): number {
  return (r.tags.includes('인기') ? 3 : 0) + (r.split ? 2 : 0) + (r.minutes <= 15 ? 1 : 0) + (r.tags.includes('아이') ? 1 : 0);
}

/** 업로드 순서. 이미 만든 일정표가 있으면 그 순서를 지키고, 새 메뉴만 뒤에 붙입니다(이미 올린 글 번호가 바뀌지 않게). */
export function uploadOrder(): Recipe[] {
  const byPriority = [...RECIPES].sort((a, b) => priority(b) - priority(a) || a.id.localeCompare(b.id));
  const csv = join(OUT, '_업로드순서.csv');
  if (!existsSync(csv)) return byPriority;
  const ids = readFileSync(csv, 'utf8')
    .split('\n')
    .slice(1)
    .map((l) => l.split(',')[1]?.replace(/^\d+-/, '').replace(/\.md$/, ''))
    .filter(Boolean);
  const known = ids.map((id) => RECIPES.find((r) => r.id === id)).filter((r): r is Recipe => !!r);
  return [...known, ...byPriority.filter((r) => !known.includes(r))];
}

function main() {
  const limit = Number(process.argv[2]) || RECIPES.length;
  const list = uploadOrder().slice(0, limit);
  mkdirSync(OUT, { recursive: true });
  // 예전에 만든 초안은 지우고 새로 씁니다 (번호는 일정표 순서 그대로)
  for (const f of readdirSync(OUT)) if (/^\d{3}-.*\.md$/.test(f)) rmSync(join(OUT, f));
  const rows = ['순서,파일,대표 키워드,제목,쇼츠 파일'];
  list.forEach((r, i) => {
    const no = String(i + 1).padStart(3, '0');
    const file = `${no}-${r.id}.md`;
    writeFileSync(join(OUT, file), post(r));
    rows.push([no, file, keywords(r)[0], `"${titles(r)[0]}"`, `shorts/${r.id}.mp4`].join(','));
  });
  writeFileSync(join(OUT, '_업로드순서.csv'), '\ufeff' + rows.join('\n'));
  const linked = list.flatMap(shoppable).filter((x) => x.url).length;
  console.log(`블로그 초안 ${list.length}개 → ${OUT} (쿠팡 링크 자동으로 넣은 곳 ${linked}개)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
