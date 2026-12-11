import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { recipeById } from './recipes';
import type { DayPlan } from './types';

/**
 * "오늘 저녁 뭐 먹지?" 알림.
 * - 기기 안에서만 예약하는 로컬 알림이에요. 서버나 푸시 토큰을 쓰지 않아 개인정보가 나가지 않습니다.
 * - 식단의 날짜마다 그날 저녁 메뉴 이름으로 한 번씩 예약하고, 식단이 끝난 다음 날에는
 *   "새 식단 만들기" 알림을 한 번 더 예약합니다. 식단이 바뀌면 전부 다시 예약해요.
 * - 알림을 누르면 그 메뉴의 레시피가 열립니다 (data.url).
 */
export interface ReminderSetting {
  on: boolean;
  /** 알림 시각 (0~23시) */
  hour: number;
}

export const DEFAULT_REMINDER: ReminderSetting = { on: false, hour: 16 };
export const REMINDER_HOURS = [15, 16, 17, 18];

export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** 알림 권한 요청. 허용되면 true */
export async function askReminderPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return res.granted;
}

function at(dateKey: string, hour: number): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0);
}

function nextDay(dateKey: string): string {
  const d = at(dateKey, 12);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 식단에 맞춰 알림을 다시 예약합니다. 꺼져 있으면 모두 취소해요. */
export async function syncReminders(plan: DayPlan[], setting: ReminderSetting, recipeHref: (id: string) => string): Promise<void> {
  if (!remindersSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!setting.on || !plan.length) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('dinner', { name: '저녁 메뉴 알림', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const now = Date.now();
    for (const day of plan) {
      const when = at(day.date, setting.hour);
      if (when.getTime() <= now + 60_000) continue;
      const r = recipeById(day.dinner);
      if (!r) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '오늘 저녁 뭐 먹지? 🍚',
          body: `오늘 저녁은 ${r.title} 어때요? ${r.minutes}분이면 완성돼요. 눌러서 레시피 보기`,
          data: { url: recipeHref(r.id) },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'dinner' },
      });
    }
    // 식단이 끝난 다음 날: 새 식단을 만들도록 한 번 알려 줍니다.
    const after = at(nextDay(plan[plan.length - 1].date), setting.hour);
    if (after.getTime() > now) {
      await Notifications.scheduleNotificationAsync({
        content: { title: '이번 주 식단이 끝났어요', body: '눌러서 우리 가족 새 일주일 식단을 만들어 보세요.', data: { url: '/week' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: after, channelId: 'dinner' },
      });
    }
  } catch {
    // 알림 예약에 실패해도 앱 사용에는 지장이 없게 조용히 넘어갑니다.
  }
}

/** 알림을 눌러 앱이 열렸을 때 이동할 경로 */
export function reminderUrl(response: Notifications.NotificationResponse | null | undefined): string | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') ? url : null;
}

/** 알림을 눌러 앱이 열리면 해당 레시피(또는 주간 식단)로 이동합니다. 앱 최상단에서 한 번 부릅니다. */
export function useReminderNavigation() {
  const last = remindersSupported ? Notifications.useLastNotificationResponse() : null;
  useEffect(() => {
    const url = reminderUrl(last);
    if (!url) return;
    // 첫 화면이 그려진 뒤에 이동합니다.
    const t = setTimeout(() => router.push(url as never), 300);
    Notifications.clearLastNotificationResponse?.();
    return () => clearTimeout(t);
  }, [last]);
}
