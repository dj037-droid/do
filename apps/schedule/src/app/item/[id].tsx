import { useLocalSearchParams } from 'expo-router';
import { fromDateKey, ItemScreen } from '@woorizip/schedule';

export default function ItemRoute() {
  const { id, title, days, start, end, memo, on } = useLocalSearchParams<{ id: string; title?: string; days?: string; start?: string; end?: string; memo?: string; on?: string }>();
  // 추천 학원에서 '일정으로 넣어 보기'로 오면 내용을 미리 채워 둡니다.
  // 달력에서 '이 날에 일정 넣기'로 오면 그 요일(매주)·그 날짜(하루만)를 미리 골라 둡니다.
  const draft = title
    ? { kind: 'academy' as const, title, days: days ? days.split(',').map(Number) : [], start: start ?? '15:00', end, memo }
    : on && /^\d{4}-\d{2}-\d{2}$/.test(on)
      ? { days: [fromDateKey(on).getDay()], date: on }
      : undefined;
  return <ItemScreen id={String(id)} draft={draft} />;
}
