import { useLocalSearchParams } from 'expo-router';
import { WelcomeScreen } from '@woorizip/schedule';

export default function Welcome() {
  const { step } = useLocalSearchParams<{ step?: string }>();
  return <WelcomeScreen startStep={step ? Number(step) || 0 : 0} />;
}
