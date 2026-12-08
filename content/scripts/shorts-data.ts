/**
 * 쇼츠 영상에 쓸 레시피 데이터와 업로드용 제목·설명·해시태그를 만듭니다.
 *
 *   npm run shorts:data   → promo-video/src/shorts/data.json, content/shorts/_업로드정보.csv
 *
 * 직접 찍은 영상·사진을 쓰려면 promo-video/public/shorts/<레시피id>/ 에
 *   0.mp4(또는 0.jpg)  = 첫 장면(완성 모습)
 *   1.mp4, 2.mp4 ...   = 1단계, 2단계 ...
 * 를 넣고 다시 실행하세요. 없는 장면은 그림(이모지) 화면으로 만들어집니다.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLERGEN_LABEL, RECIPES } from '../../packages/meal/src/recipes';
import { keywords, priority } from './blog';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUBLIC = join(ROOT, 'promo-video', 'public', 'shorts');
const TINTS = ['#FFEDE6', '#FFF4D6', '#E9F6EC', '#FDEBD3', '#F3EFEA'];

function media(id: string, n: number): string | undefined {
  for (const ext of ['mp4', 'mov', 'jpg', 'jpeg', 'png']) {
    if (existsSync(join(PUBLIC, id, `${n}.${ext}`))) return `shorts/${id}/${n}.${ext}`;
  }
  return undefined;
}

function tint(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

/** 첫 2초에 멈추게 만드는 한 줄 (영상 맨 위 큰 글씨) */
function hook(r: (typeof RECIPES)[number]) {
  if (r.split?.babyFromMonths) return `이유식 따로 안 만들어요`;
  if (r.minutes <= 10) return `${r.minutes}분이면 끝`;
  if (r.protein === 'fish') return `생선 싫어하는 아이도`;
  return `아이랑 같이 먹는 ${r.meals.includes('breakfast') ? '아침' : '저녁'}`;
}

const list = [...RECIPES].sort((a, b) => priority(b) - priority(a) || a.id.localeCompare(b.id));

const data = list.map((r) => ({
  id: r.id,
  title: r.title,
  emoji: r.emoji,
  minutes: r.minutes,
  hook: hook(r),
  tint: tint(r.id),
  ingredients: r.ingredients.filter((i) => i.category !== '양념').map((i) => `${i.name} ${i.amount}`),
  sauce: r.ingredients.filter((i) => i.category === '양념').map((i) => i.name),
  steps: r.steps,
  split: r.split ? { afterStep: r.split.afterStep, months: r.split.babyFromMonths ?? null, note: r.split.note } : null,
  kcal: r.nutrition.kcal,
  protein: r.nutrition.protein,
  allergens: r.allergens.map((a) => ALLERGEN_LABEL[a]),
  media: Array.from({ length: r.steps.length + 1 }, (_, n) => media(r.id, n) ?? null),
}));

mkdirSync(join(ROOT, 'promo-video', 'src', 'shorts'), { recursive: true });
writeFileSync(join(ROOT, 'promo-video', 'src', 'shorts', 'data.json'), JSON.stringify(data, null, 1));

const csv = (s: string) => `"${s.replace(/"/g, '""')}"`;
const rows = ['순서,파일,제목(100자 이내),설명,고정 댓글'];
list.forEach((r, i) => {
  const kw = keywords(r);
  const tags = ['#shorts', '#유아식', '#아이반찬', `#${r.title.replace(/\s+/g, '')}`, '#육아맘', '#집밥'];
  const title = `${hook(r)}! ${r.title} ${r.minutes}분 레시피 ${tags.slice(0, 3).join(' ')}`;
  const desc = [
    `${kw[0]} | ${r.minutes}분 · 약 ${r.nutrition.kcal}kcal(어른 1인분)`,
    r.split?.babyFromMonths ? `👶 생후 ${r.split.babyFromMonths}개월 아기 몫 덜어내기 포함` : '',
    '',
    '재료',
    ...r.ingredients.map((x) => `- ${x.name} ${x.amount}`),
    '',
    '📖 사진으로 보는 전체 레시피: [블로그 글 링크]',
    '',
    tags.join(' '),
  ]
    .filter((x, j, a) => x !== '' || a[j - 1] !== '')
    .join('\n');
  const pin = `전체 레시피와 아기 몫 덜어내는 법은 블로그에 정리했어요 👉 [블로그 글 링크]\n다음엔 어떤 메뉴가 궁금하세요? 댓글로 알려 주세요!`;
  rows.push([String(i + 1).padStart(3, '0'), `${r.id}.mp4`, csv(title), csv(desc), csv(pin)].join(','));
});
mkdirSync(join(ROOT, 'content', 'shorts'), { recursive: true });
writeFileSync(join(ROOT, 'content', 'shorts', '_업로드정보.csv'), '﻿' + rows.join('\n'));
console.log(`쇼츠 데이터 ${data.length}개 (직접 찍은 장면 ${data.flatMap((d) => d.media).filter(Boolean).length}개)`);

// 주제형 쇼츠: 녹음용 대본과 업로드 정보
import { TOPICS, beatFrames, topicFrames } from '../../promo-video/src/shorts/topics';
const md = ['# 주제형 쇼츠 대본', '', '화면 글씨는 영상에 이미 들어 있어요. 아래 "대사"를 직접 녹음하거나 캡컷 AI 음성으로 입히세요.', ''];
for (const t of TOPICS) {
  md.push(`## topic-${t.id}.mp4 (${(topicFrames(t) / 30).toFixed(1)}초)`, '', `- 업로드 제목: ${t.title}`, `- 이어지는 블로그 글: topics/${t.blog}`, `- 고정 댓글: 자세한 내용은 블로그에 정리했어요 👉 [블로그 글 링크]`, '');
  md.push('| # | 길이 | 화면 | 대사 |', '|---|---|---|---|');
  t.beats.forEach((b, i) =>
    md.push(`| ${i + 1} | ${(beatFrames(b) / 30).toFixed(1)}초 | ${[b.emoji, b.kicker, b.big.replace(/\n/g, ' '), b.small].filter(Boolean).join(' · ')} | ${b.say} |`),
  );
  md.push('');
}
writeFileSync(join(ROOT, 'content', 'topics', '_쇼츠대본.md'), md.join('\n'));
console.log(`주제형 쇼츠 대본 ${TOPICS.length}개`);
