/**
 * 재미로 보는 우리 가족 성향 (4글자 유형).
 * - 아이: 부모님이 평소 모습을 보고 12문제에 답하면 4글자 유형이 나와요.
 * - 엄마·아빠: 알고 있는 4글자를 고르면 아이와의 궁합과 상황별 육아법을 보여 줘요.
 * 과학적인 검사가 아니라 대화를 여는 놀이예요. 모든 결과는 좋은 말로만 씁니다.
 */

export type Axis = 0 | 1 | 2 | 3;
/** 축마다 [앞 글자, 뒤 글자] */
export const AXES: [string, string][] = [
  ['E', 'I'],
  ['S', 'N'],
  ['T', 'F'],
  ['J', 'P'],
];
export const AXIS_WORDS: [string, string][] = [
  ['활발', '차분'],
  ['현실', '상상'],
  ['이유', '마음'],
  ['계획', '자유'],
];

export interface Question {
  axis: Axis;
  q: string;
  /** a를 고르면 앞 글자, b를 고르면 뒤 글자 */
  a: string;
  b: string;
}

export const CHILD_QUESTIONS: Question[] = [
  { axis: 0, q: '처음 간 놀이터에서 우리 아이는?', a: '금방 다른 아이에게 말을 걸어요', b: '한참 지켜보다가 천천히 다가가요' },
  { axis: 0, q: '신나게 놀고 온 뒤에는?', a: '더 놀자며 기운이 넘쳐요', b: '조용히 혼자 쉬고 싶어 해요' },
  { axis: 0, q: '어린이집·유치원·학교 이야기를 할 때는?', a: '묻지 않아도 줄줄 이야기해요', b: '물어봐야 조금씩 이야기해요' },
  { axis: 1, q: '그림을 그릴 때는?', a: '본 것을 그대로 자세히 그려요', b: '상상 속 세계를 그려요' },
  { axis: 1, q: '좋아하는 이야기는?', a: '동물·자동차 같은 진짜 이야기', b: '마법·우주 같은 상상 이야기' },
  { axis: 1, q: '새 블록 장난감을 받으면?', a: '설명서대로 차근차근 만들어요', b: '내 마음대로 새롭게 만들어요' },
  { axis: 2, q: '친구가 울고 있으면?', a: '“왜 울어?” 이유부터 물어봐요', b: '옆에 가서 같이 속상해해요' },
  { axis: 2, q: '놀이에서 지면?', a: '규칙이 맞았는지 따져요', b: '기분이 상해서 속상해해요' },
  { axis: 2, q: '더 좋아하는 칭찬은?', a: '“어떻게 알았어? 정말 똑똑하다!”', b: '“네 덕분에 엄마가 정말 행복해!”' },
  { axis: 3, q: '아침 준비를 할 때는?', a: '늘 하던 순서대로 해요', b: '그때그때 기분 따라 해요' },
  { axis: 3, q: '다 논 장난감은?', a: '제자리에 정리하려고 해요', b: '“또 놀 거야” 하며 그냥 둬요' },
  { axis: 3, q: '갑자기 계획이 바뀌면?', a: '싫어하고 원래대로 하고 싶어 해요', b: '새 계획도 금방 즐겨요' },
];

/** 답(true = a)으로 4글자 만들기. 축마다 3문제 중 2개 이상이면 그 글자 */
export function codeFrom(answers: boolean[]): string {
  return AXES.map(([x, y], axis) => {
    const picks = CHILD_QUESTIONS.map((q, i) => (q.axis === axis ? answers[i] : undefined)).filter((v) => v !== undefined);
    return picks.filter(Boolean).length >= 2 ? x : y;
  }).join('');
}

export interface ChildType {
  emoji: string;
  name: string;
  desc: string;
  strengths: string[];
  activities: string[];
  tip: string;
}

export const CHILD_TYPES: Record<string, ChildType> = {
  ESTJ: { emoji: '🦁', name: '씩씩한 반장 사자', desc: '규칙과 순서를 좋아하고 친구들을 잘 이끌어요.', strengths: ['책임감', '리더십', '꾸준함'], activities: ['태권도', '수학', '축구'], tip: '“왜 그런지” 이유를 설명해 주면 더 잘 따라요.' },
  ESTP: { emoji: '🐯', name: '에너지 넘치는 모험가 호랑이', desc: '몸으로 부딪히며 배우는 걸 좋아해요.', strengths: ['용기', '순발력', '운동 신경'], activities: ['수영', '축구', '과학 실험'], tip: '긴 설명보다 직접 해 보게 해 주세요.' },
  ESFJ: { emoji: '🐶', name: '다정한 친구 강아지', desc: '친구와 가족을 잘 챙기고 함께하는 걸 좋아해요.', strengths: ['배려', '협동', '예의'], activities: ['합창', '댄스', '영어 회화'], tip: '함께해 줘서 고맙다는 말을 자주 해 주세요.' },
  ESFP: { emoji: '🐬', name: '무대 위 스타 돌고래', desc: '노래·춤·놀이로 분위기를 환하게 만들어요.', strengths: ['표현력', '밝음', '친화력'], activities: ['댄스', '뮤지컬', '미술'], tip: '재미있게 시작하면 끝까지 해내요.' },
  ENTJ: { emoji: '🦅', name: '꿈이 큰 대장 독수리', desc: '목표를 세우고 친구들과 함께 해내는 걸 좋아해요.', strengths: ['추진력', '계획력', '말솜씨'], activities: ['코딩', '토론·논술', '바둑'], tip: '스스로 고를 기회를 많이 주세요.' },
  ENTP: { emoji: '🦊', name: '아이디어 뿜뿜 여우', desc: '“왜?”와 “만약에?”가 많고 새로운 생각을 잘해요.', strengths: ['호기심', '창의력', '말재주'], activities: ['과학 실험', '코딩', '로봇'], tip: '엉뚱한 질문에 같이 상상해 주세요.' },
  ENFJ: { emoji: '🐘', name: '모두를 챙기는 코끼리', desc: '친구 마음을 잘 알고 모두를 즐겁게 해 줘요.', strengths: ['공감', '리더십', '표현력'], activities: ['연극', '합창', '독서 토론'], tip: '남을 챙기느라 지치지 않게 쉬는 시간도 주세요.' },
  ENFP: { emoji: '🐿️', name: '반짝반짝 상상 다람쥐', desc: '재밌는 일을 찾아다니고 상상력이 풍부해요.', strengths: ['열정', '창의력', '친화력'], activities: ['미술', '연극', '영어 놀이'], tip: '시작한 일은 작은 목표로 나눠 끝까지 하게 도와주세요.' },
  ISTJ: { emoji: '🐢', name: '차근차근 거북이', desc: '정해진 일을 꼼꼼하게 끝까지 해내요.', strengths: ['성실함', '꼼꼼함', '기억력'], activities: ['수학', '피아노', '바둑'], tip: '일정을 미리 알려 주면 마음이 편해요.' },
  ISTP: { emoji: '🐱', name: '손재주 좋은 고양이', desc: '혼자 만들고 고치면서 원리를 알아내요.', strengths: ['손재주', '집중력', '침착함'], activities: ['로봇', '과학 실험', '수영'], tip: '혼자 몰두하는 시간을 지켜 주세요.' },
  ISFJ: { emoji: '🐰', name: '마음 따뜻한 토끼', desc: '조용히 주변을 챙기고 약속을 잘 지켜요.', strengths: ['배려', '성실함', '차분함'], activities: ['피아노', '미술', '독서'], tip: '마음을 먼저 물어봐 주면 더 잘 이야기해요.' },
  ISFP: { emoji: '🦋', name: '감성 예술가 나비', desc: '예쁜 것과 느낌을 소중히 여겨요.', strengths: ['감수성', '미적 감각', '다정함'], activities: ['미술', '음악', '발레'], tip: '결과보다 과정을 칭찬해 주세요.' },
  INTJ: { emoji: '🦉', name: '생각 깊은 부엉이', desc: '혼자 깊이 생각하고 계획을 세워요.', strengths: ['집중력', '논리력', '독립심'], activities: ['수학', '코딩', '바둑'], tip: '스스로 알아낼 때까지 기다려 주세요.' },
  INTP: { emoji: '🐼', name: '궁금한 게 많은 판다', desc: '원리와 이유를 궁금해하는 꼬마 과학자예요.', strengths: ['탐구심', '분석력', '상상력'], activities: ['과학 실험', '코딩', '독서'], tip: '질문에 정답보다 “같이 찾아보자”로 답해 주세요.' },
  INFJ: { emoji: '🦌', name: '마음 깊은 사슴', desc: '조용하지만 생각과 마음이 깊어요.', strengths: ['공감', '상상력', '끈기'], activities: ['독서·글쓰기', '미술', '피아노'], tip: '느낀 점을 말이나 그림으로 표현하게 도와주세요.' },
  INFP: { emoji: '🐨', name: '꿈꾸는 코알라', desc: '자기만의 상상 세계가 있고 마음이 따뜻해요.', strengths: ['창의력', '다정함', '상상력'], activities: ['미술', '글쓰기', '음악'], tip: '아이만의 속도를 기다려 주세요.' },
};

/**
 * 부모-아이 축별 한마디. [부모 글자][아이 글자]
 * 같으면 닮은 점, 다르면 맞춰 가는 법.
 */
const PAIR: Record<string, string> = {
  EE: '둘 다 활발해요. 밖에서 신나게 노는 날이 최고의 하루!',
  II: '둘 다 조용한 충전 시간이 필요해요. 나란히 앉아 책 읽기가 잘 맞아요.',
  EI: '아이는 혼자 충전할 시간이 필요해요. 대답을 재촉하기보다 조금 기다려 주세요.',
  IE: '아이는 말하고 움직이며 힘을 얻어요. 놀이터·친구와 노는 시간을 일부러 만들어 주세요.',
  SS: '둘 다 현실파! 하루 일과를 차근차근 같이 정하면 잘 맞아요.',
  NN: '둘 다 상상파! “만약에” 놀이를 하면 대화가 끝이 없어요.',
  SN: '아이의 엉뚱한 상상을 “말도 안 돼” 대신 “그다음엔?”으로 받아 주세요.',
  NS: '아이는 구체적인 말이 편해요. “이따가” 대신 “저녁 먹고 7시에”처럼 말해 주세요.',
  TT: '둘 다 이유를 중요하게 여겨요. 규칙을 함께 정하면 다툼이 줄어요.',
  FF: '둘 다 마음이 따뜻해요. 속상한 날엔 꼭 안아 주는 게 최고의 해결책!',
  TF: '해결책보다 마음 먼저! “속상했구나”로 말을 시작해 주세요.',
  FT: '아이는 이유가 궁금해요. 기분보다 “왜 그런지”를 차분히 설명해 주세요.',
  JJ: '둘 다 계획파! 일주일 일정을 같이 보면 마음이 편해요.',
  PP: '둘 다 자유로운 편이라 준비물을 깜빡하기 쉬워요. ‘오늘’ 화면의 챙길 것을 같이 봐요.',
  JP: '모든 걸 정해 주기보다 두 가지 중에서 고르게 해 주세요.',
  PJ: '아이는 미리 아는 게 편해요. 바뀌는 일정은 전날 알려 주세요.',
};

/** 부모 코드는 모르는 칸을 '-'로 둡니다 (예: 'E-TJ') */
export function knownAxes(code?: string): number {
  return code ? [...code].filter((c) => c !== '-').length : 0;
}

export interface Match {
  score: number;
  title: string;
  lines: { axis: Axis; same: boolean; text: string }[];
}

/** 궁합: 같은 축은 닮은 점, 다른 축은 서로 채워 주는 점. 모든 결과를 긍정적으로 씁니다. */
export function matchOf(parent: string, child: string): Match | null {
  const lines = AXES.flatMap((_, i) => {
    const p = parent[i];
    const c = child[i];
    if (!p || p === '-' || !c) return [];
    return [{ axis: i as Axis, same: p === c, text: PAIR[p + c] }];
  });
  if (!lines.length) return null;
  const same = lines.filter((l) => l.same).length;
  const ratio = same / lines.length;
  const score = Math.round(72 + ratio * 24);
  const title =
    ratio === 1 ? '판박이 단짝' : ratio >= 0.75 ? '척하면 척 찰떡 사이' : ratio >= 0.5 ? '서로 채워 주는 짝꿍' : ratio > 0 ? '새로운 걸 알려 주는 사이' : '정반대 매력 콤비';
  return { score, title, lines };
}

export interface Situation {
  key: string;
  emoji: string;
  label: string;
  /** 아이 성향에서 가장 중요한 축 */
  axis: Axis;
  /** [앞 글자일 때, 뒤 글자일 때] */
  tips: [string, string];
  common: string;
}

export const SITUATIONS: Situation[] = [
  {
    key: 'morning',
    emoji: '🌅',
    label: '아침 준비가 늦을 때',
    axis: 3,
    tips: ['순서표(세수 → 옷 → 가방)를 붙여 두면 스스로 해요.', '“5분 안에 옷 입기 게임!”처럼 놀이로 바꿔 주세요.'],
    common: '전날 밤에 옷과 가방을 같이 챙겨 두면 아침이 훨씬 쉬워요.',
  },
  {
    key: 'study',
    emoji: '📚',
    label: '공부하기 싫어할 때',
    axis: 1,
    tips: ['오늘 할 양을 눈에 보이게(문제 3개) 딱 정해 주세요.', '“이걸 알면 뭘 할 수 있을까?” 재미있는 이야기로 시작해 주세요.'],
    common: '짧게 하고 끝나면 꼭 칭찬해 주세요. 시간보다 끝낸 경험이 중요해요.',
  },
  {
    key: 'tantrum',
    emoji: '😢',
    label: '떼쓰고 울 때',
    axis: 2,
    tips: ['진정되면 무엇이 문제였는지 차분히 같이 정리해요.', '먼저 안아 주고 마음에 이름을 붙여 주세요. “많이 화났구나.”'],
    common: '울음이 그칠 때까지는 설명을 미루고, 옆에 있어 주는 것만으로 충분해요.',
  },
  {
    key: 'friend',
    emoji: '🧸',
    label: '친구와 다퉜을 때',
    axis: 0,
    tips: ['바로 이야기하게 해 주고, 인형으로 다시 해 보는 역할 놀이를 해요.', '혼자 생각할 시간을 준 뒤, 그림이나 짧은 글로 마음을 표현하게 해요.'],
    common: '누가 잘못했는지보다 “다음엔 어떻게 말해 볼까?”를 같이 찾아요.',
  },
  {
    key: 'sleep',
    emoji: '🌙',
    label: '잠자기 싫어할 때',
    axis: 3,
    tips: ['매일 같은 순서(씻기 → 책 → 불 끄기)를 지켜 주세요.', '고를 수 있게 해 주세요. “책 두 권 중에 뭐 읽을까?”'],
    common: '자기 30분 전부터 화면을 끄고 불을 어둡게 하면 잠이 잘 와요.',
  },
  {
    key: 'academy',
    emoji: '🚌',
    label: '학원 가기 싫어할 때',
    axis: 2,
    tips: ['왜 다니는지, 언제까지 해 볼지 기간을 같이 정해요.', '선생님·친구 이야기를 물어보며 마음을 먼저 들어 주세요.'],
    common: '계속 싫어하면 ‘학원’ 화면에서 일주일 균형을 다시 살펴보세요. 너무 바쁜 날이 있을 수 있어요.',
  },
  {
    key: 'alone',
    emoji: '🏠',
    label: '엄마 아빠 없는 날 불안해할 때',
    axis: 0,
    tips: ['누가 언제 오는지 알려 주고, 전화로 짧게 목소리를 들려주세요.', '‘혼자서도 척척’ 화면을 미리 같이 보며 할 일을 연습해요.'],
    common: '돌아오는 시간을 꼭 지키면 다음엔 훨씬 덜 불안해해요.',
  },
];

export function situationTip(s: Situation, childCode: string): string {
  return s.tips[childCode[s.axis] === AXES[s.axis][0] ? 0 : 1];
}

/** 부모 성향에 맞춘 한마디 (그 상황의 축을 알 때만) */
export function parentNote(s: Situation, parentCode: string | undefined, childCode: string): string | null {
  const p = parentCode?.[s.axis];
  if (!p || p === '-') return null;
  return PAIR[p + childCode[s.axis]] ?? null;
}

/** 받침이 있으면 a, 없으면 b (은/는) */
export function josa(word: string, a: string, b: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c <= 11171 && c % 28 !== 0 ? a : b);
}
