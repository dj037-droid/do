import { useLocalSearchParams } from 'expo-router';
import { ItemScreen } from '@woorizip/schedule';

export default function ItemRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ItemScreen id={String(id)} />;
}
