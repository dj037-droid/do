/**
 * 레시피에 쓰면 편한 조리 도구와 「이유식·아이 식사 준비물」 모음.
 *
 * - 쿠팡 파트너스 링크는 TOOL_LINKS(tool-links.ts)에 도구 이름으로 넣습니다. 링크 입력 페이지에서 받은 값을 그대로 씁니다.
 *   링크가 아직 없으면 쿠팡 검색으로 엽니다(장보기 재료와 같은 방식).
 * - 링크 버튼에는 늘 '광고'를 붙이고, 목록 위에 수수료 안내 문장을 보여 줍니다.
 */
import { coupangUrl } from './shop';
import { TOOL_LINKS } from './tool-links';
import type { Recipe } from './types';

export interface Tool {
  /** 쿠팡에서 찾는 이름이자 링크 표의 열쇠 */
  name: string;
  emoji: string;
  /** 왜 편한지 한 줄 */
  why: string;
}

export const TOOLS = {
  cube: { name: '이유식 큐브 용기', emoji: '🧊', why: '덜어낸 아기 몫을 한 번 먹을 만큼 얼려 두기' },
  chopper: { name: '야채 다지기', emoji: '🔪', why: '채소를 아기 입에 맞게 잘게, 10초면 끝' },
  blender: { name: '핸드 블렌더', emoji: '🌀', why: '수프·죽을 냄비째 곱게 갈기' },
  steamer: { name: '전자레인지 실리콘 찜기', emoji: '♨️', why: '불 없이 채소·달걀찜을 빠르게' },
  pot: { name: '편수 냄비', emoji: '🍲', why: '국·죽을 끓이고 아기 몫만 따로 데우기 좋은 크기' },
  pan: { name: '코팅 프라이팬', emoji: '🍳', why: '기름을 적게 써도 들러붙지 않아요' },
  eggPan: { name: '계란말이 팬', emoji: '🥚', why: '네모난 팬이라 달걀말이·전을 모양 그대로' },
  airfryer: { name: '에어프라이어', emoji: '🔥', why: '기름 없이 바삭하게, 아이 간식까지' },
  riceball: { name: '주먹밥 틀', emoji: '🍙', why: '아이 한입 크기로 똑같이 찍어 내기' },
  gimbal: { name: '김밥 김발', emoji: '🍣', why: '김밥을 단단하게 말기' },
  muffin: { name: '실리콘 머핀틀', emoji: '🧁', why: '한 번에 여러 개, 쏙 빠져요' },
  container: { name: '유리 밀폐용기', emoji: '🥡', why: '조림·반찬을 넉넉히 만들어 두기' },
  spatula: { name: '실리콘 주걱', emoji: '🥄', why: '코팅 팬을 긁지 않고 볶기' },
  plate: { name: '유아 흡착 식판', emoji: '🍽️', why: '같은 메뉴를 아이 몫만 담아 주기 · 엎지 않게' },
  spoon: { name: '유아 수저 세트', emoji: '🥢', why: '아이가 혼자 먹는 연습' },
  babySpoon: { name: '실리콘 이유식 스푼', emoji: '🥄', why: '잇몸에 닿아도 부드러워요' },
  bib: { name: '실리콘 턱받이', emoji: '🧷', why: '흘린 음식을 받아 내고 물로 쓱' },
  cup: { name: '아기 빨대컵', emoji: '🥤', why: '국물·물 마시기 연습' },
  scale: { name: '주방 저울', emoji: '⚖️', why: '이유식 양을 그램으로 정확하게' },
} satisfies Record<string, Tool>;

export type ToolId = keyof typeof TOOLS;

/** 레시피 내용(제목·만드는 법)으로 고르는 규칙. 위에 있을수록 먼저 고릅니다. */
const RULES: [ToolId, (r: Recipe, text: string) => boolean][] = [
  ['riceball', (r) => /주먹밥|볼$|riceball/.test(r.title) && /밥/.test(r.title + r.ingredients.map((i) => i.name).join())],
  ['gimbal', (r) => /김밥/.test(r.title)],
  ['muffin', (r) => /머핀/.test(r.title)],
  ['eggPan', (r) => /달걀말이|계란말이/.test(r.title)],
  ['airfryer', (_, t) => /에어프라이어|오븐/.test(t)],
  ['blender', (_, t) => /갈아|곱게 갈|블렌더|믹서/.test(t)],
  ['steamer', (_, t) => /전자레인지|찜기|쪄/.test(t)],
  ['container', (r) => /조림|장조림|볶음$|무침/.test(r.title)],
  ['pot', (r, t) => /국|탕|찌개|죽|수프|스튜|전골/.test(r.title) || /끓여|끓인/.test(t)],
  ['pan', (_, t) => /굽|부쳐|부치|볶|지져/.test(t)],
  ['chopper', (_, t) => /잘게 다|곱게 다|다져|다진/.test(t)],
];

/** 이 레시피에 쓰면 편한 도구 (많아야 3개). 아기 몫을 덜어내는 메뉴는 이유식 큐브 용기를 함께 권합니다. */
export function toolsFor(r: Recipe): Tool[] {
  const text = r.steps.join(' ');
  const ids: ToolId[] = [];
  for (const [id, test] of RULES) if (!ids.includes(id) && test(r, text)) ids.push(id);
  if (r.split) {
    // 국·죽처럼 얼려 두기 좋은 메뉴는 큐브 용기, 나머지는 아이 몫을 담는 식판
    const freezable = r.split.babyFromMonths && ids.some((id) => id === 'pot' || id === 'blender' || id === 'steamer');
    ids.splice(Math.min(1, ids.length), 0, freezable ? 'cube' : 'plate');
  }
  if (!ids.length) ids.push('pan');
  return [...new Set(ids)].slice(0, 3).map((id) => TOOLS[id]);
}

/** 「이유식·아이 식사 준비물」 모음: 시기별로 정말 쓰는 것만 */
export const KITS: { id: string; title: string; when: string; tools: ToolId[] }[] = [
  { id: 'start', title: '이유식 시작', when: '6개월 무렵', tools: ['babySpoon', 'bib', 'blender', 'cube', 'scale'] },
  { id: 'split', title: '덜어 먹이기', when: '9~12개월', tools: ['chopper', 'steamer', 'pot', 'cube'] },
  { id: 'toddler', title: '혼자 먹기 연습', when: '돌 이후', tools: ['plate', 'spoon', 'cup'] },
  { id: 'kitchen', title: '반찬 빨리 만들기', when: '온 가족', tools: ['pan', 'eggPan', 'airfryer', 'riceball', 'container', 'spatula'] },
];

export function toolUrl(t: Tool): string {
  return TOOL_LINKS[t.name] ?? coupangUrl(t.name);
}

export const ALL_TOOLS: Tool[] = Object.values(TOOLS);
