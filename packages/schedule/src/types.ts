/** 일정 종류 */
export type Kind = 'kinder' | 'academy' | 'study' | 'other';

/** 셔틀(차량) 정보. 시간은 'HH:MM' */
export interface Shuttle {
  pickupTime?: string;
  pickupPlace?: string;
  dropTime?: string;
  dropPlace?: string;
  /** 차량 이름·번호 (예: 노란 버스 3호차) */
  bus?: string;
  /** 기사님·차량 담당 연락처 */
  phone?: string;
}

/**
 * 한 가지 일정. days가 있으면 매주 반복(0=일 … 6=토), 없으면 date 하루만.
 */
export interface Item {
  id: string;
  kind: Kind;
  title: string;
  days: number[];
  date?: string; // 'YYYY-MM-DD' (한 번만 있는 일정)
  start: string; // 'HH:MM'
  end?: string; // 'HH:MM'
  place?: string;
  phone?: string;
  /** 학습: 과목·내용 (예: 한글 쓰기 15분) */
  memo?: string;
  shuttle?: Shuttle;
  /** 몇 분 전에 알릴지 (0 = 정각) */
  remindMins: number;
  alarm: boolean;
}

export interface Child {
  name: string;
  ageYears: number;
  /** 프로필 그림 (이모지) */
  avatar?: string;
}

/** 하루 타임라인의 한 줄 (수업, 셔틀 승차·하차가 각각 한 줄) */
export interface Entry {
  key: string;
  item: Item;
  time: string; // 'HH:MM'
  role: 'main' | 'pickup' | 'drop';
}
