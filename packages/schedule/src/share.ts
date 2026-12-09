import { Platform, Share } from 'react-native';
import { dutyFor, dutyRole, honor, needsDuty } from './care';
import { addDays, dateLabel, entriesOn, toDateKey } from './time';
import type { Caregiver, Child, DutyMap, Entry, Item } from './types';

function entryLine(e: Entry): string {
  const s = e.item.shuttle;
  if (e.role === 'pickup') return `🚌 ${e.item.title} 셔틀 타기 · ${s?.pickupPlace ?? '장소 미정'}${s?.bus ? ` (${s.bus})` : ''}`;
  if (e.role === 'drop') return `🚌 ${e.item.title} 셔틀 내림 · ${s?.dropPlace ?? '장소 미정'}${s?.bus ? ` (${s.bus})` : ''}`;
  return `${e.item.title}${e.item.end ? ` ~${e.item.end}` : ''}${e.item.place ? ` · ${e.item.place}` : ''}`;
}

/** 하루 일정표: 가족 단톡방에 보내기 좋게 */
export function dayText(items: Item[], duty: DutyMap, caregivers: Caregiver[], child: Child, dateKey: string): string {
  const entries = entriesOn(items, dateKey);
  const lines = [`📅 ${dateLabel(dateKey)} ${child.name} 일정`];
  if (!entries.length) lines.push('정해진 일정이 없어요.');
  for (const e of entries) {
    const { who } = needsDuty(e) ? dutyFor(duty, caregivers, e, dateKey) : { who: undefined };
    lines.push(`${e.time} ${entryLine(e)}${who ? ` — ${who.emoji} ${who.name} ${dutyRole(e)}` : ''}`);
  }
  const bring = entries.filter((e) => e.role === 'main' && e.item.bring?.length).map((e) => `${e.item.title}: ${e.item.bring!.join(', ')}`);
  if (bring.length) lines.push('', '🎒 챙길 것', ...bring);
  const phones = caregivers.filter((c) => c.phone).map((c) => `${c.emoji} ${c.name} ${c.phone}`);
  if (phones.length) lines.push('', '📞 연락처', ...phones);
  lines.push('', '— 우리아이 하루');
  return lines.join('\n');
}

/** 한 사람이 맡은 일주일 배웅·마중 */
export function caregiverWeekText(items: Item[], duty: DutyMap, caregivers: Caregiver[], child: Child, who: Caregiver, from = new Date()): string {
  const lines = [`${who.emoji} ${honor(who.name)}, ${child.name} 이번 주 부탁드려요`];
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const key = toDateKey(addDays(from, i));
    const mine = entriesOn(items, key).filter((e) => needsDuty(e) && dutyFor(duty, caregivers, e, key).who?.id === who.id);
    if (!mine.length) continue;
    lines.push('', `📅 ${dateLabel(key)}`);
    for (const e of mine) {
      lines.push(`${e.time} ${dutyRole(e)} · ${entryLine(e)}`);
      n++;
    }
  }
  if (!n) lines.push('', '이번 주는 맡은 일정이 없어요.');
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
