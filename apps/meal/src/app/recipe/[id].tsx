import { useLocalSearchParams } from 'expo-router';
import { RecipeScreen } from '@woorizip/meal';

export default function RecipeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RecipeScreen id={String(id)} />;
}
