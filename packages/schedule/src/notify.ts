import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { fromMin, toMin } from './time';
import type { Item } from './types';

/**
 * 알람 맞추기
 * - 휴대폰(iOS·Android): 기기 알림으로 매주 반복 예약. 앱을 꺼도 울립니다.
 * - 웹 미리보기: 기기 알림을 예약할 수 없어서, 앱이 열려 있는 동안만 화면 알람(AlarmOverlay)으로 알려 줍니다.
 */
const isWeb = Platform.OS === 'web';
const CHANNEL = 'kids-schedule';

export interface AlarmPayload {
  itemId: string;
  role: 'main' | 'pickup';
  title: string;
  body: string;
}

let configured = false;
function configure() {
  if (configured || isWeb) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: '아이 일정 알람',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 400, 200, 400],
    }).catch(() => {});
  }
}

export async function notificationPermission(ask = false): Promise<'granted' | 'denied' | 'unsupported'> {
  if (isWeb) return 'unsupported';
  configure();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return 'granted';
  if (!ask) return 'denied';
  const r = await Notifications.requestPermissionsAsync();
  return r.granted ? 'granted' : 'denied';
}

/** 한 일정에서 울릴 알람들: 셔틀 승차 전, 수업·학습 시작 전 */
export function alarmsFor(item: Item, childName: string): { at: string; dayShift: number; payload: AlarmPayload }[] {
  if (!item.alarm) return [];
  const out: { at: string; dayShift: number; payload: AlarmPayload }[] = [];
  const mk = (time: string, role: AlarmPayload['role'], title: string, body: string) => {
    const m = toMin(time) - item.remindMins;
    out.push({ at: fromMin(m), dayShift: m < 0 ? -1 : 0, payload: { itemId: item.id, role, title, body } });
  };
  const soon = item.remindMins ? `${item.remindMins}분 뒤` : '지금';
  if (item.shuttle?.pickupTime) {
    mk(
      item.shuttle.pickupTime,
      'pickup',
      `🚌 ${item.title} 셔틀 ${soon}`,
      `${childName} ${item.shuttle.pickupTime} ${item.shuttle.pickupPlace ?? ''}에서 승차${item.shuttle.bus ? ` · ${item.shuttle.bus}` : ''}`.trim(),
    );
  } else {
    const what = item.kind === 'study' ? '공부 시간' : '시작';
    mk(item.start, 'main', `${item.kind === 'study' ? '📚' : '⏰'} ${item.title} ${soon} ${what}`, `${childName} ${item.start}${item.place ? ` · ${item.place}` : ''}${item.memo ? ` · ${item.memo}` : ''}`);
  }
  return out;
}

/** 모든 아이의 일정을 기준으로 기기 알람을 처음부터 다시 맞춥니다. */
export async function syncAlarms(groups: { items: Item[]; name: string }[]): Promise<void> {
  if (isWeb) return;
  if ((await notificationPermission(false)) !== 'granted') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { items, name: childName } of groups)
  for (const item of items) {
    for (const a of alarmsFor(item, childName)) {
      const [hour, minute] = a.at.split(':').map(Number);
      const content = { title: a.payload.title, body: a.payload.body, data: a.payload as unknown as Record<string, unknown>, sound: 'default' };
      if (item.days.length) {
        for (const day of item.days) {
          const weekday = ((day + a.dayShift + 7) % 7) + 1; // expo: 1=일 … 7=토
          await Notifications.scheduleNotificationAsync({
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: CHANNEL },
          });
        }
      } else if (item.date) {
        const [y, mo, d] = item.date.split('-').map(Number);
        const when = new Date(y, mo - 1, d + a.dayShift, hour, minute);
        if (when.getTime() > Date.now()) {
          await Notifications.scheduleNotificationAsync({
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
          });
        }
      }
    }
  }
}
