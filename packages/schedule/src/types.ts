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
  /** 매달 반복하는 날 (1~31). 그달에 없는 날(예: 31일)은 그달 마지막 날에 해요 */
  monthDays?: number[];
  /** 반복 일정의 첫날 'YYYY-MM-DD' ('이 일정 및 향후 일정'으로 고친 새 일정) */
  from?: string;
  /** 반복 일정의 마지막 날 'YYYY-MM-DD' (이 날까지만, '앞으로 지우기') */
  until?: string;
  /** 반복 일정에서 빼는 날 'YYYY-MM-DD' ('이 날만 지우기') */
  skip?: string[];
  start: string; // 'HH:MM'
  end?: string; // 'HH:MM'
  place?: string;
  phone?: string;
  /** 학습: 과목·내용 (예: 한글 쓰기 15분) */
  memo?: string;
  shuttle?: Shuttle;
  /** 챙길 것 (예: 도복, 물병) */
  bring?: string[];
  /** 설정 탭 목록에서 엄마가 끌어서 정한 순서 (없으면 요일·시간 순서) */
  order?: number;
  /** 몇 분 전에 알릴지 (0 = 정각) */
  remindMins: number;
  alarm: boolean;
  /** 한 달 비용 (원): 유치원 원비, 학원비, 화상 수업·학습지 회비 */
  fee?: number;
  /** 다니기 시작한 달 'YYYY-MM' (학원별 지출 누적 계산용) */
  since?: string;
  /** 학원: 요즘 아이 반응 */
  reaction?: Reaction;
  /** 셔틀이 없을 때 편도 이동 시간 (분) */
  travelMins?: number;
  /** 중요한 날 (시험·소풍·생일 등 (하루만 일정): 달력에 빨간 점 */
  special?: boolean;
  /** 아이가 아이 화면에서 스스로 넣은 일정 */
  byKid?: boolean;
}

export type Reaction = 'like' | 'ok' | 'hard';

export interface Child {
  name: string;
  ageYears: number;
  /** 프로필 그림 (이모지) */
  avatar?: string;
  /** 아이가 고른 펜 색 (ui.tsx PENS key). 없으면 파랑 */
  pen?: string;
  /** 부모님이 바라는 방향 (학원 추천 기준). 없으면 골고루 */
  goal?: import('./portfolio').EduGoal;
  /** 잠드는 시간·일어나는 시간 'HH:MM' (수면 점검용) */
  bedtime?: string;
  wakeTime?: string;
}

/** 하루 타임라인의 한 줄 (수업, 셔틀 승차·하차가 각각 한 줄) */
export interface Entry {
  key: string;
  item: Item;
  time: string; // 'HH:MM'
  role: 'main' | 'pickup' | 'drop';
}

/** 아이를 함께 돌보는 사람 (엄마, 아빠, 할머니, 이모님…) */
export interface Caregiver {
  id: string;
  name: string;
  emoji: string;
  phone?: string;
}

/**
 * 셔틀 배웅·마중 담당. 키는 `${itemId}:${role}:w${요일}` (매주) 또는 `${itemId}:${role}:${dateKey}` (그날만).
 * 값은 Caregiver id.
 */
export type DutyMap = Record<string, string>;

/** 칭찬 월급 규칙 */
export interface PayRule {
  /** 별(다 한 날) 하나에 */
  perStar: number;
  /** 주간 메달 하나에 */
  perMedal: number;
  /** 한 달 트로피 보너스 */
  monthBonus: number;
  /** 월급 중 모으기(저금) 비율 (%) */
  savePct: number;
  /** 월급 중 투자해 보기 비율 (%). 나머지는 쓰기 */
  investPct: number;
}

/** 받은 월급 */
export interface Payday {
  month: string; // 'YYYY-MM' (일한 달)
  total: number;
  invest: number;
  save?: number;
  paidAt: string;
  invested?: boolean;
}
