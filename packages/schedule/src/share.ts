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

/** 아이 한 명 몫 (다자녀면 여러 명을 한 번에 보냅니다) */
export interface KidPart {
  child: Child;
  items: Item[];
  duty: DutyMap;
}

/** 하루 일정표: 가족 단톡방에 보내기 좋게. 아이가 여럿이면 아이별로 나눠 적습니다 */
export function dayText(kids: KidPart[], caregivers: Caregiver[], dateKey: string): string {
  const many = kids.length > 1;
  const lines = [`📅 ${dateLabel(dateKey)} ${kids.map((k) => k.child.name).join('·')} 일정`];
  const bring: string[] = [];
  for (const { child, items, duty } of kids) {
    const entries = entriesOn(items, dateKey);
    if (many) lines.push('', `${child.avatar ?? '🧒'} ${child.name}`);
    if (!entries.length) lines.push('정해진 일정이 없어요.');
    for (const e of entries) {
      const { who } = needsDuty(e) ? dutyFor(duty, caregivers, e, dateKey) : { who: undefined };
      lines.push(`${e.time} ${entryLine(e)}${who ? ` — ${who.emoji} ${who.name} ${dutyRole(e)}` : ''}`);
    }
    bring.push(...entries.filter((e) => e.role === 'main' && e.item.bring?.length).map((e) => `${many ? `${child.name} ` : ''}${e.item.title}: ${e.item.bring!.join(', ')}`));
  }
  if (bring.length) lines.push('', '🎒 챙길 것', ...bring);
  const phones = caregivers.filter((c) => c.phone).map((c) => `${c.emoji} ${c.name} ${c.phone}`);
  if (phones.length) lines.push('', '📞 연락처', ...phones);
  lines.push('', '— 우리아이 하루');
  return lines.join('\n');
}

/** 한 사람이 맡은 일주일 배웅·마중 (아이가 여럿이면 모두 모아서) */
export function caregiverWeekText(kids: KidPart[], caregivers: Caregiver[], who: Caregiver, from = new Date()): string {
  const many = kids.length > 1;
  const lines = [`${who.emoji} ${honor(who.name)}, ${kids.map((k) => k.child.name).join('·')} 이번 주 부탁드려요`];
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const key = toDateKey(addDays(from, i));
    const mine = kids
      .flatMap((k) => entriesOn(k.items, key).filter((e) => needsDuty(e) && dutyFor(k.duty, caregivers, e, key).who?.id === who.id).map((e) => ({ e, name: k.child.name })))
      .sort((a, b) => a.e.time.localeCompare(b.e.time));
    if (!mine.length) continue;
    lines.push('', `📅 ${dateLabel(key)}`);
    for (const { e, name } of mine) {
      lines.push(`${e.time} ${many ? `${name} ` : ''}${dutyRole(e)} · ${entryLine(e)}`);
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
