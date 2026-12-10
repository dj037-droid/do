import { Redirect } from 'expo-router';

/** 예전 주소(/portfolio)는 학원 탭으로 보냅니다 */
export default function PortfolioRoute() {
  return <Redirect href={'/academy' as never} />;
}
