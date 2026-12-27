import { Platform, Share } from 'react-native';
import { addDays, dateLabel, entriesOn, toDateKey } from './time';
import type { Child, Entry, Item } from './types';

/** 앱 받기 링크: 공유 글 끝에 붙여 받은 사람도 바로 받을 수 있게 (안드로이드는 플레이스토어 출시 뒤 한 줄 추가) */
export const APP_LINK = 'https://apps.apple.com/kr/app/id6846343941';
export const withAppLink = (text: string, lead = '📱 우리아이 하루 앱') => `${text}\n\n${lead}\n아이폰 👉 ${APP_LINK}`;

/** 아이 한 명 몫 (다자녀면 여러 명을 한 번에 보냅니다) */
export interface KidPart {
  child: Child;
  items: Item[];
}

export interface ScheduleOpts {
  /** 셔틀 승차·하차 줄 넣기 */
  shuttle: boolean;
  /** 학원·셔틀 기사 전화번호 넣기 */
  phone: boolean;
  /** 메모 넣기 */
  memo: boolean;
}

function entryLines(e: Entry, name: string, o: ScheduleOpts): string[] {
  const it = e.item;
  const who = name ? `${name} ` : '';
  if (e.role !== 'main') {
    const s = it.shuttle;
    const where = (e.role === 'pickup' ? s?.pickupPlace : s?.dropPlace) ?? '장소 미정';
    const extra = [s?.bus, o.phone ? s?.phone : ''].filter(Boolean).join(' · ');
    return [`${e.time}  🚌 ${who}${it.title} 셔틀 ${e.role === 'pickup' ? '승차' : '하차'} · ${where}${extra ? ` (${extra})` : ''}`];
  }
  const head = [`${who}${it.title}`, it.end ? `(~${it.end})` : '', it.place ? `· ${it.place}` : '', o.phone && it.phone ? `· ☎ ${it.phone}` : ''].filter(Boolean).join(' ');
  const out = [`${e.time || '시간 자유'}  ${head}`];
  if (it.bring?.length) out.push(`       챙길 것: ${it.bring.join(', ')}`);
  if (o.memo && it.memo) out.push(`       메모: ${it.memo}`);
  return out;
}

/**
 * 이모님·할머니·가족에게 보내는 일정 글 (앱이 없어도 카톡으로 읽기 쉽게).
 * 셔틀·전화번호·메모는 엄마가 고른 경우에만 넣어요. 글은 휴대폰에서 바로 카톡으로 가고 서버를 거치지 않아요.
 */
export function scheduleText(kids: KidPart[], from: Date, days: number, o: ScheduleOpts): string {
  const many = kids.length > 1;
  const names = kids.map((k) => k.child.name).join('·');
  const lines: string[] = [];
  let n = 0;
  for (let i = 0; i < days; i++) {
    const key = toDateKey(addDays(from, i));
    const day = kids
      .flatMap((k) => entriesOn(k.items, key).filter((e) => o.shuttle || e.role === 'main').map((e) => ({ e, name: many ? k.child.name : '' })))
      .sort((a, b) => (a.e.time || '99:99').localeCompare(b.e.time || '99:99'));
    if (days === 1) lines.push(`📅 ${dateLabel(key)} ${names} 일정`);
    else if (day.length) lines.push('', `📅 ${dateLabel(key)}`);
    if (days === 1) lines.push('');
    if (days === 1 && !day.length) lines.push('일정이 없는 날이에요.');
    for (const { e, name } of day) {
      lines.push(...entryLines(e, name, o));
      n++;
    }
  }
  if (days > 1) {
    lines.unshift(`📅 ${names} 이번 주 일정`);
    if (!n) lines.push('', '이번 주는 일정이 없어요.');
  }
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
