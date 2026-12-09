import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

/**
 * 프리미엄(구독) 상태.
 *
 * 결제는 RevenueCat으로 처리합니다. 앱 스토어·플레이 스토어의 구독 상품을 RevenueCat에 연결하고,
 * 아래 환경 변수에 RevenueCat의 공개 SDK 키를 넣으면 실제 결제가 켜집니다 (apps/meal/.env 또는 eas.json).
 *   EXPO_PUBLIC_RC_IOS_KEY      = appl_...
 *   EXPO_PUBLIC_RC_ANDROID_KEY  = goog_...
 * 키가 없거나 웹·Expo Go에서는 '테스트 모드'로 동작합니다. 개발 중에는 결제 화면에서 프리미엄을 켜고 끌 수 있습니다.
 */

/** RevenueCat 대시보드에서 만든 권한(Entitlement) 이름 */
export const ENTITLEMENT = 'premium';
/** 무료로 볼 수 있는 식단 날짜 수 (오늘부터) */
export const FREE_DAYS = 3;

const TEST_KEY = 'woorizip.meal.premium.test';

const API_KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_RC_IOS_KEY,
  android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY,
  default: undefined,
});

export type PremiumMode = 'store' | 'test';

export interface PremiumPlan {
  id: string;
  /** 'monthly' | 'annual' | 그 밖의 기간 */
  period: 'monthly' | 'annual' | 'other';
  title: string;
  price: string;
  /** 무료 체험 등 첫 혜택 안내 (예: '7일 무료 체험') */
  intro?: string;
  pkg?: PurchasesPackage;
}

interface PremiumStore {
  ready: boolean;
  mode: PremiumMode;
  isPremium: boolean;
  plans: PremiumPlan[];
  /** 결제 성공 시 true, 사용자가 취소하면 false. 그 밖의 실패는 오류를 던집니다. */
  purchase: (plan: PremiumPlan) => Promise<boolean>;
  /** 이전에 산 구독 되살리기. 프리미엄이 되면 true */
  restore: () => Promise<boolean>;
  /** 테스트 모드 전용: 프리미엄 켜고 끄기 */
  setTestPremium: (on: boolean) => void;
}

/** 테스트 모드에서 보여 줄 가격 (스토어 출시 때는 스토어 가격이 그대로 나옵니다) */
const TEST_PLANS: PremiumPlan[] = [
  { id: 'annual', period: 'annual', title: '1년', price: '₩29,000', intro: '7일 무료 체험' },
  { id: 'monthly', period: 'monthly', title: '1개월', price: '₩2,900', intro: '7일 무료 체험' },
];

function introLabel(p: PurchasesPackage): string | undefined {
  const i = p.product.introPrice;
  if (!i) return undefined;
  const unit = ({ DAY: '일', WEEK: '주', MONTH: '개월', YEAR: '년' } as Record<string, string>)[i.periodUnit] ?? '';
  const len = `${i.periodNumberOfUnits * (i.periodUnit === 'WEEK' ? 7 : 1)}${i.periodUnit === 'WEEK' ? '일' : unit}`;
  return i.price === 0 ? `${len} 무료 체험` : `첫 ${len} ${i.priceString}`;
}

function toPlan(p: PurchasesPackage): PremiumPlan {
  const period = p.packageType === 'ANNUAL' ? 'annual' : p.packageType === 'MONTHLY' ? 'monthly' : 'other';
  return {
    id: p.identifier,
    period,
    title: period === 'annual' ? '1년' : period === 'monthly' ? '1개월' : p.product.title,
    price: p.product.priceString,
    intro: introLabel(p),
    pkg: p,
  };
}

const hasEntitlement = (info: CustomerInfo) => info.entitlements.active[ENTITLEMENT] !== undefined;

const Ctx = createContext<PremiumStore | null>(null);

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const mode: PremiumMode = API_KEY ? 'store' : 'test';
  const [ready, setReady] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [plans, setPlans] = useState<PremiumPlan[]>(mode === 'test' ? TEST_PLANS : []);

  useEffect(() => {
    if (mode === 'test') {
      AsyncStorage.getItem(TEST_KEY)
        .then((v) => setIsPremium(v === '1'))
        .finally(() => setReady(true));
      return;
    }
    let alive = true;
    const listener = (info: CustomerInfo) => alive && setIsPremium(hasEntitlement(info));
    try {
      Purchases.configure({ apiKey: API_KEY! });
      Purchases.addCustomerInfoUpdateListener(listener);
    } catch {
      setReady(true);
      return;
    }
    Promise.all([
      Purchases.getCustomerInfo().then(listener),
      Purchases.getOfferings().then((o) => alive && setPlans((o.current?.availablePackages ?? []).map(toPlan))),
    ])
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [mode]);

  const setTestPremium = useCallback((on: boolean) => {
    setIsPremium(on);
    AsyncStorage.setItem(TEST_KEY, on ? '1' : '0').catch(() => {});
  }, []);

  const purchase = useCallback(
    async (plan: PremiumPlan) => {
      if (mode === 'test' || !plan.pkg) {
        setTestPremium(true);
        return true;
      }
      try {
        const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
        const on = hasEntitlement(customerInfo);
        setIsPremium(on);
        return on;
      } catch (e) {
        if ((e as { userCancelled?: boolean }).userCancelled) return false;
        throw e;
      }
    },
    [mode, setTestPremium],
  );

  const restore = useCallback(async () => {
    if (mode === 'test') return isPremium;
    const info = await Purchases.restorePurchases();
    const on = hasEntitlement(info);
    setIsPremium(on);
    return on;
  }, [mode, isPremium]);

  const value = useMemo(
    () => ({ ready, mode, isPremium, plans, purchase, restore, setTestPremium }),
    [ready, mode, isPremium, plans, purchase, restore, setTestPremium],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePremium() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePremium must be used inside <PremiumProvider>');
  return v;
}
