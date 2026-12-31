import { addDays, toDateKey, occursOn } from './time';
import type { Child, Item } from './types';

/**
 * 만 5세 아이의 샘플 일주일. 처음 열면 이 일정이 들어 있고, 학원 이름·시간·셔틀을 우리 집에 맞게 고치면 됩니다.
 * (상호와 연락처는 모두 예시입니다)
 */
export const SAMPLE_CHILD: Child = { name: '하린', ageYears: 5, avatar: '🐰' };

export const SAMPLE_ITEMS: Item[] = [
  {
    id: 's-event',
    kind: 'kinder',
    title: '유치원 소풍',
    days: [],
    date: toDateKey(addDays(new Date(), 1)),
    special: true,
    start: '10:00',
    end: '12:00',
    place: '햇살 유치원',
    remindMins: 60,
    alarm: true,
  },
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
    fee: 150000, reaction: 'like', since: '2025-03',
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
    fee: 140000, reaction: 'ok', since: '2026-03',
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
    fee: 130000, reaction: 'hard', travelMins: 10, since: '2025-09',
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
    fee: 100000, travelMins: 20, since: '2026-06',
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

/** 샘플 교환일기: 며칠 전부터 가족과 아이가 주고받은 한마디. 우리 아이로 시작하면 지워집니다 */
export function sampleDiary(today = new Date()): Record<string, { mood?: number; kid?: string; parent?: string; msgs?: Record<string, string> }> {
  const at = (n: number) => toDateKey(addDays(today, -n));
  return {
    [at(1)]: { mood: 0, msgs: { 엄마: '받아쓰기 혼자 시작한 거 정말 멋졌어! ♡' }, kid: '내일은 수학도 다 할 거야!' },
    [at(2)]: { mood: 1, msgs: { 아빠: '오늘 태권도 품새 최고였어 👍' }, kid: '아빠랑 줄넘기 또 하고 싶어' },
    [at(3)]: { mood: 3, kid: '친구랑 싸워서 속상했어', msgs: { 엄마: '속상했겠다. 저녁에 꼭 안아 줄게 ♡' } },
    [at(5)]: { mood: 1, msgs: { 할머니: '피아노 연습 스스로 한 거 봤어! 대단해' }, kid: '엄마 사랑해 ♡' },
    [at(8)]: { mood: 0, msgs: { 엄마: '동그라미 벌써 10개! 축하해 🎉', 아빠: '주말에 축하 파티하자!' }, kid: '다음 주에는 더 많이 할래' },
  };
}
