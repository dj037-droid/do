import { useLocalSearchParams } from 'expo-router';
import { ItemScreen } from '@woorizip/schedule';

export default function ItemRoute() {
  const { id, title, days, start, end, memo } = useLocalSearchParams<{ id: string; title?: string; days?: string; start?: string; end?: string; memo?: string }>();
  // 추천 학원에서 '일정으로 넣어 보기'로 오면 내용을 미리 채워 둡니다.
  const draft = title
    ? { kind: 'academy' as const, title, days: days ? days.split(',').map(Number) : [], start: start ?? '15:00', end, memo }
    : undefined;
  return <ItemScreen id={String(id)} draft={draft} />;
}
