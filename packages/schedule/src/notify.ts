import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { fromMin, occursOn, toMin } from './time';
import type { Item } from './types';

/**
 * 알람 맞추기
 * - 휴대폰(iOS·Android): 기기 알림으로 매주 반복 예약. 앱을 꺼도 울립니다.
 * - 웹 미리보기: 기기 알림을 예약할 수 없어서, 앱이 열려 있는 동안만 화면 알람(AlarmOverlay)으로 알려 줍니다.
 */
const isWeb = Platform.OS === 'web';
// 안드로이드 채널 소리는 한 번 만들면 바꿀 수 없어서, 우리 알람 소리용 새 채널을 써요 (예전 채널은 지움)
const CHANNEL = 'kids-alarm';
const OLD_CHANNEL = 'kids-schedule';
/** 우리 앱 알람 소리 (맑은 차임 3번, 약 7초). app.json expo-notifications sounds 에 등록 */
const SOUND = 'alarm.wav';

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
      sound: SOUND,
      vibrationPattern: [0, 400, 200, 400],
    }).catch(() => {});
    Notifications.deleteNotificationChannelAsync(OLD_CHANNEL).catch(() => {});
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
  } else if (item.start) {
    // 시간을 안 넣은 일정은 알람을 맞추지 않아요
    const what = item.kind === 'study' ? '공부 시간' : '시작';
    mk(item.start, 'main', `${item.kind === 'study' ? '📚' : '⏰'} ${item.title} ${soon} ${what}`, `${childName} ${item.start}${item.place ? ` · ${item.place}` : ''}${item.memo ? ` · ${item.memo}` : ''}`);
  }
  return out;
}

/**
 * 다시 울림: 알람을 끄기 전에는 1분마다 다시 울려요 (처음 + 9번 = 최대 10분).
 * 알림을 누르거나 '그만 울리기'를 누르거나 앱을 열면 멈춰요.
 * 아이폰은 예약 알림을 한 번에 64개까지만 둘 수 있어서, 매주 알람을 먼저 맞추고
 * 남은 자리에 가까운 날(7일 안)의 다시 울림을 채워요. 앱을 열 때마다 새로 채워요.
 */
export const REPEAT_EVERY_MIN = 1;
export const REPEAT_TIMES = 9;
const MAX_PENDING = 60;
const WINDOW_DAYS = 7;
const CATEGORY = 'alarm';
const STOP_ACTION = 'stop';

let categoryReady = false;
async function ensureCategory() {
  if (categoryReady || isWeb) return;
  categoryReady = true;
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: STOP_ACTION, buttonTitle: '그만 울리기', options: { opensAppToForeground: true } },
  ]).catch(() => {});
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 울린 알림이 어느 날 어느 알람인지 (다시 울림은 저장된 값, 처음 알림은 일정·역할·울린 날짜로) */
export function occOf(n: Notifications.Notification): string | undefined {
  const d = n.request.content.data as { occ?: string; itemId?: string; role?: string } | undefined;
  if (d?.occ) return d.occ;
  if (d?.itemId && d.role) return `${d.itemId}|${d.role}|${dayKey(new Date(n.date))}`;
  return undefined;
}

/** 한 번 울린 알람(occ)의 남은 다시 울림을 모두 취소해요 */
export async function stopRepeats(occ?: string): Promise<void> {
  if (isWeb) return;
  const all = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(
    all
      .filter((n) => n.identifier.startsWith('rep|') && (!occ || n.identifier.startsWith(`rep|${occ}|`)))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})),
  );
}

/** 알림에서 '그만 울리기'를 누르거나 알림을 눌러 앱을 열면, 그 알람의 다시 울림을 멈춰요 */
export function listenAlarmResponses(): () => void {
  if (isWeb) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    stopRepeats(occOf(r.notification)).catch(() => {});
  });
  return () => sub.remove();
}


let queue: Promise<void> = Promise.resolve();
let lastGroups: { items: Item[]; name: string }[] = [];

/** 모든 아이의 일정을 기준으로 기기 알람을 처음부터 다시 맞춥니다. (여러 번 불려도 차례로 한 번씩) */
export function syncAlarms(groups: { items: Item[]; name: string }[] = lastGroups): Promise<void> {
  lastGroups = groups;
  queue = queue.then(() => doSync(groups)).catch(() => {});
  return queue;
}

async function doSync(groups: { items: Item[]; name: string }[]): Promise<void> {
  if (isWeb) return;
  if ((await notificationPermission(false)) !== 'granted') return;
  await ensureCategory();
  await Notifications.cancelAllScheduledNotificationsAsync();
  let pending = 0;
  const repeats: { when: Date; occ: string; payload: AlarmPayload }[] = [];
  const now = Date.now();
  for (const { items, name: childName } of groups)
  for (const item of items) {
    for (const a of alarmsFor(item, childName)) {
      const [hour, minute] = a.at.split(':').map(Number);
      const content = { title: a.payload.title, body: a.payload.body, data: a.payload as unknown as Record<string, unknown>, sound: SOUND, categoryIdentifier: CATEGORY };
      if (item.days.length) {
        for (const day of item.days) {
          const weekday = ((day + a.dayShift + 7) % 7) + 1; // expo: 1=일 … 7=토
          await Notifications.scheduleNotificationAsync({
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: CHANNEL },
          });
          pending++;
        }
      } else if (item.monthDays?.length) {
        // 매달: 앞으로 40일 안의 날만 예약해요 (앱을 열 때마다 다시 채워요)
        for (let i = 0; i <= 40; i++) {
          const b = new Date(now);
          const classDay = new Date(b.getFullYear(), b.getMonth(), b.getDate() + i);
          if (!occursOn(item, dayKey(classDay))) continue;
          const when = new Date(classDay.getFullYear(), classDay.getMonth(), classDay.getDate() + a.dayShift, hour, minute);
          if (when.getTime() <= now) continue;
          await Notifications.scheduleNotificationAsync({
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
          });
          pending++;
        }
      } else if (item.date) {
        const [y, mo, d] = item.date.split('-').map(Number);
        const when = new Date(y, mo - 1, d + a.dayShift, hour, minute);
        if (when.getTime() > now) {
          await Notifications.scheduleNotificationAsync({
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
          });
          pending++;
        }
      }
      // 앞으로 7일 안에 울릴 때마다, 그 뒤 1분 간격 다시 울림 후보를 모아요
      for (let i = 0; i <= WINDOW_DAYS; i++) {
        const base = new Date(now);
        const when = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, hour, minute);
        if (when.getTime() <= now) continue;
        const classDay = new Date(when.getFullYear(), when.getMonth(), when.getDate() - a.dayShift);
        const on = occursOn(item, dayKey(classDay));
        if (!on) continue;
        repeats.push({ when, occ: `${item.id}|${a.payload.role}|${dayKey(when)}`, payload: a.payload });
      }
    }
  }
  // 가까운 알람부터 남은 자리만큼 다시 울림을 맞춰요
  repeats.sort((x, y) => x.when.getTime() - y.when.getTime());
  for (const r of repeats) {
    if (pending + REPEAT_TIMES > MAX_PENDING) break;
    for (let k = 1; k <= REPEAT_TIMES; k++) {
      await Notifications.scheduleNotificationAsync({
        identifier: `rep|${r.occ}|${k}`,
        content: {
          title: r.payload.title,
          body: `${r.payload.body} (다시 알림)`,
          data: { ...r.payload, occ: r.occ } as unknown as Record<string, unknown>,
          sound: SOUND,
          categoryIdentifier: CATEGORY,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.when.getTime() + k * REPEAT_EVERY_MIN * 60000), channelId: CHANNEL },
      });
      pending++;
    }
  }
}

/** 알람 소리 미리 듣기: 3초 뒤 알림 하나를 울려요 (휴대폰 앱만) */
export async function testAlarm(): Promise<boolean> {
  if (isWeb) return false;
  if ((await notificationPermission(true)) !== 'granted') return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: '🔔 알람 소리 미리 듣기', body: '셔틀·학원 시간에 이 소리로 알려 드려요', sound: SOUND },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
  return true;
}
