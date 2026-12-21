import { Platform, Share } from 'react-native';
import { addDays, dateLabel, entriesOn, toDateKey } from './time';
import type { Child, Entry, Item } from './types';

function shuttleLine(e: Entry): string {
  const s = e.item.shuttle;
  const where = (e.role === 'pickup' ? s?.pickupPlace : s?.dropPlace) ?? '장소 미정';
  const extra = [s?.bus, s?.phone].filter(Boolean).join(' · ');
  return `${e.time} ${e.item.title} ${e.role === 'pickup' ? '승차' : '하차'} · ${where}${extra ? ` (${extra})` : ''}`;
}

/** 앱 받기 링크: 공유 글 끝에 붙여 받은 사람도 바로 받을 수 있게 (안드로이드는 플레이스토어 출시 뒤 한 줄 추가) */
export const APP_LINK = 'https://apps.apple.com/kr/app/id6846343941';
export const withAppLink = (text: string, lead = '📱 우리아이 하루 앱') => `${text}\n\n${lead}\n아이폰 👉 ${APP_LINK}`;

const shuttlesOn = (items: Item[], dateKey: string) => entriesOn(items, dateKey).filter((e) => e.role !== 'main');

/** 아이 한 명 몫 (다자녀면 여러 명을 한 번에 보냅니다) */
export interface KidPart {
  child: Child;
  items: Item[];
}

/** 그날 등하원 셔틀 시간표: 가족 단톡방에 보내기 좋게. 아이가 여럿이면 아이별로 나눠 적습니다 */
export function shuttleDayText(kids: KidPart[], dateKey: string): string {
  const many = kids.length > 1;
  const lines = [`🚌 ${dateLabel(dateKey)} ${kids.map((k) => k.child.name).join('·')} 셔틀`];
  for (const { child, items } of kids) {
    const list = shuttlesOn(items, dateKey);
    if (many) lines.push('', child.name);
    if (!list.length) lines.push('셔틀 없는 날이에요.');
    for (const e of list) lines.push(shuttleLine(e));
  }
  lines.push('', '— 우리아이 하루');
  return lines.join('\n');
}

/** 이번 주 등하원 셔틀 시간표 (오늘부터 7일) */
export function shuttleWeekText(kids: KidPart[], from = new Date()): string {
  const many = kids.length > 1;
  const lines = [`🚌 ${kids.map((k) => k.child.name).join('·')} 이번 주 셔틀`];
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const key = toDateKey(addDays(from, i));
    const day = kids
      .flatMap((k) => shuttlesOn(k.items, key).map((e) => ({ e, name: k.child.name })))
      .sort((a, b) => a.e.time.localeCompare(b.e.time));
    if (!day.length) continue;
    lines.push('', `📅 ${dateLabel(key)}`);
    for (const { e, name } of day) {
      lines.push(`${many ? `${name} ` : ''}${shuttleLine(e)}`);
      n++;
    }
  }
  if (!n) lines.push('', '이번 주는 셔틀 일정이 없어요.');
  lines.push('', '— 우리아이 하루');
  return lines.join('\n');
}

/** 카카오톡·문자 등으로 보내기. 공유 창이 없는 곳(웹)에서는 복사합니다. */
export async function shareText(message: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: { text: string }) => Promise<void> }) : undefined;
      if (nav?.share) {
        try {
          await nav.share({ text: message });
          return 'shared';
        } catch {
          // 공유 창이 막혀 있으면 복사로
        }
      }
      if (!nav?.clipboard) return 'failed';
      await nav.clipboard.writeText(message);
      return 'copied';
    }
    await Share.share({ message });
    return 'shared';
  } catch {
    return 'failed';
  }
}
