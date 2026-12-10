import { addDays, toDateKey, occursOn } from './time';
import type { Caregiver, Child, DutyMap, Item } from './types';

/**
 * 만 5세 아이의 샘플 일주일. 처음 열면 이 일정이 들어 있고, 학원 이름·시간·셔틀을 우리 집에 맞게 고치면 됩니다.
 * (상호와 연락처는 모두 예시입니다)
 */
export const SAMPLE_CHILD: Child = { name: '하린', ageYears: 5, avatar: '🐰' };

export const SAMPLE_ITEMS: Item[] = [
  {
    id: 's-kinder',
    kind: 'kinder',
    title: '유치원',
    days: [1, 2, 3, 4, 5],
    start: '09:00',
    end: '14:00',
    place: '햇살 유치원',
    bring: ['가방', '물병', '실내화'],
    shuttle: { pickupTime: '08:40', pickupPlace: '아파트 정문', dropTime: '14:20', dropPlace: '아파트 정문', bus: '유치원 2호차' },
    remindMins: 10,
    alarm: true,
  },
  {
    id: 's-tkd',
    kind: 'academy',
    title: '태권도',
    days: [1, 3, 5],
    start: '15:00',
    end: '16:00',
    place: '튼튼 태권도',
    bring: ['도복', '띠', '물병'],
    shuttle: { pickupTime: '14:40', pickupPlace: '아파트 정문', dropTime: '16:10', dropPlace: '놀이터 앞', bus: '태권도 차량' },
    remindMins: 10,
    alarm: true,
  },
  {
    id: 's-art',
    kind: 'academy',
    title: '미술',
    days: [2, 4],
    start: '15:30',
    end: '16:30',
    place: '꿈나무 미술',
    bring: ['앞치마', '스케치북'],
    shuttle: { pickupTime: '15:10', pickupPlace: '아파트 정문', dropTime: '16:40', dropPlace: '아파트 정문' },
    remindMins: 10,
    alarm: true,
  },
  {
    id: 's-piano',
    kind: 'academy',
    title: '피아노',
    days: [2, 4],
    start: '17:00',
    end: '17:40',
    place: '도레미 피아노 (상가 2층, 걸어서)',
    bring: ['피아노 책'],
    remindMins: 10,
    alarm: true,
  },
  {
    id: 's-swim',
    kind: 'academy',
    title: '수영',
    days: [6],
    start: '10:00',
    end: '10:50',
    place: '구민 체육센터',
    bring: ['수영복', '수경', '수모', '수건'],
    remindMins: 30,
    alarm: true,
  },
  // 오전 학습
  {
    id: 's-hangul',
    kind: 'study',
    title: '한글 쓰기',
    days: [1, 2, 3, 4, 5],
    start: '07:40',
    end: '07:55',
    memo: '학습지 1장',
    bring: ['학습지', '연필'],
    remindMins: 0,
    alarm: true,
  },
  {
    id: 's-weekend-am',
    kind: 'study',
    title: '그림책 읽기',
    days: [6, 0],
    start: '09:30',
    end: '09:50',
    memo: '좋아하는 책 2권',
    remindMins: 0,
    alarm: true,
  },
  // 오후 학습
  {
    id: 's-math',
    kind: 'study',
    title: '수학 놀이',
    days: [1, 3, 5],
    start: '18:30',
    end: '18:50',
    memo: '연산 카드·블록',
    remindMins: 0,
    alarm: true,
  },
  {
    id: 's-eng',
    kind: 'study',
    title: '영어 그림책',
    days: [2, 4],
    start: '18:30',
    end: '18:50',
    memo: '음원 듣고 따라 읽기',
    remindMins: 0,
    alarm: true,
  },
  {
    id: 's-bedtime',
    kind: 'study',
    title: '잠자리 책 읽기',
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '20:30',
    end: '20:50',
    remindMins: 0,
    alarm: false,
  },
];

/** 부모님이 미리 정해 두는 소원 목록 (고칠 수 있어요) */
export const SAMPLE_WISHES = {
  small: ['놀이터에서 30분 더 놀기', '저녁 메뉴 내가 고르기', '엄마 아빠랑 보드게임', '아이스크림 하나', '잠들기 전 책 한 권 더'],
  big: ['가고 싶은 곳 나들이', '갖고 싶던 장난감 하나', '친구 초대해서 놀기', '하루 동안 내가 대장'],
};

/** 함께 돌보는 사람 (예시) */
export const SAMPLE_CAREGIVERS: Caregiver[] = [
  { id: 'c-mom', name: '엄마', emoji: '👩', phone: '010-0000-0001' },
  { id: 'c-dad', name: '아빠', emoji: '👨', phone: '010-0000-0002' },
  { id: 'c-grandma', name: '할머니', emoji: '👵', phone: '010-0000-0003' },
  { id: 'c-nanny', name: '이모님', emoji: '🧑‍🍼', phone: '010-0000-0004' },
];

/** 누가 배웅·마중하는지 (예시: 엄마는 아침, 이모님은 월수금 오후, 할머니는 화목 오후) */
export const SAMPLE_DUTY: DutyMap = {
  ...Object.fromEntries([1, 2, 3, 4, 5].map((d) => [`s-kinder:pickup:w${d}`, 'c-mom'])),
  ...Object.fromEntries([1, 3, 5].map((d) => [`s-kinder:drop:w${d}`, 'c-nanny'])),
  ...Object.fromEntries([2, 4].map((d) => [`s-kinder:drop:w${d}`, 'c-grandma'])),
  ...Object.fromEntries([1, 3, 5].map((d) => [`s-tkd:pickup:w${d}`, 'c-nanny'])),
  ...Object.fromEntries([1, 3, 5].map((d) => [`s-tkd:drop:w${d}`, 'c-nanny'])),
  ...Object.fromEntries([2, 4].map((d) => [`s-art:pickup:w${d}`, 'c-grandma'])),
  ...Object.fromEntries([2, 4].map((d) => [`s-art:drop:w${d}`, 'c-grandma'])),
  ...Object.fromEntries([2, 4].map((d) => [`s-piano:main:w${d}`, 'c-grandma'])),
  's-swim:main:w6': 'c-dad',
};

/**
 * 샘플 아이의 지난 기록 (오늘 전날까지 약 5주). 칭찬 별·월급이 어떻게 쌓이는지 보여 주려는 예시이고,
 * 우리 아이 일정으로 바꾸는 순간 지워집니다.
 */
export function sampleDone(items: Item[], today = new Date()): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (let i = 1; i <= 40; i++) {
    const key = toDateKey(addDays(today, -i));
    // 일주일에 하루쯤 빠뜨린 날이 있게
    if ((i * 7) % 9 === 4) continue;
    out[key] = items.filter((it) => occursOn(it, key)).map((it) => it.id);
  }
  return out;
}
