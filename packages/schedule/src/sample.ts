import type { Child, Item } from './types';

/**
 * 6세 아이의 샘플 일주일. 처음 열면 이 일정이 들어 있고, 학원 이름·시간·셔틀을 우리 집에 맞게 고치면 됩니다.
 * (상호와 연락처는 모두 예시입니다)
 */
export const SAMPLE_CHILD: Child = { name: '하린', ageYears: 6, avatar: '🐰' };

export const SAMPLE_ITEMS: Item[] = [
  {
    id: 's-kinder',
    kind: 'kinder',
    title: '유치원',
    days: [1, 2, 3, 4, 5],
    start: '09:00',
    end: '14:00',
    place: '햇살 유치원',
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
