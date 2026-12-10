import { useLocalSearchParams } from 'expo-router';
import { WelcomeScreen } from '@woorizip/schedule';

export default function Welcome() {
  const { step, add } = useLocalSearchParams<{ step?: string; add?: string }>();
  return <WelcomeScreen startStep={step ? Number(step) || 0 : 0} addMode={add === '1'} />;
}
