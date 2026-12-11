import { Platform } from 'react-native';
import { entriesOn, fromDateKey, WEEKDAY } from './time';
import type { Child, Entry, Item } from './types';

/**
 * 종이 체크리스트: 엄마·아빠가 아이의 하루 일정을 A4로 인쇄해 주면,
 * 아이는 연필로 한 줄씩 체크해요. (앱은 양육자만 써요)
 */
export interface SheetKid {
  child: Child;
  items: Item[];
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const ICON: Record<Item['kind'], string> = { kinder: '🏫', academy: '🎒', study: '📚', other: '⭐' };

function rowText(e: Entry): { icon: string; title: string; sub: string } {
  const it = e.item;
  const bus = it.shuttle?.bus ? ` · ${it.shuttle.bus}` : '';
  if (e.role === 'pickup') return { icon: '🚌', title: `${it.title} 셔틀 타기`, sub: `${it.shuttle?.pickupPlace ?? ''}${bus}` };
  if (e.role === 'drop') return { icon: '🏠', title: `${it.title} 셔틀 내리기`, sub: `${it.shuttle?.dropPlace ?? ''}${bus}` };
  const until = it.end ? ` (~${it.end})` : '';
  return { icon: ICON[it.kind], title: `${it.title}${until}`, sub: [it.memo, it.place].filter(Boolean).join(' · ') };
}

function page(kid: SheetKid, dateKey: string): string {
  const d = fromDateKey(dateKey);
  const date = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAY[d.getDay()]}요일`;
  const entries = entriesOn(kid.items, dateKey);
  const rows = entries
    .map((e) => {
      const r = rowText(e);
      const bring = e.role === 'main' && e.item.bring?.length
        ? `<div class="bring">챙길 것 ${e.item.bring.map((b) => `<span class="mini"><i></i>${esc(b)}</span>`).join('')}</div>`
        : '';
      return `<tr>
        <td class="time">${esc(e.time)}</td>
        <td class="icon">${r.icon}</td>
        <td class="what"><b>${esc(r.title)}</b>${r.sub ? `<div class="sub">${esc(r.sub)}</div>` : ''}${bring}</td>
        <td class="box"><i></i></td>
      </tr>`;
    })
    .join('');
  return `<section class="page">
    <header>
      <div class="avatar">${esc(kid.child.avatar ?? '🙂')}</div>
      <div>
        <h1>${esc(kid.child.name)}의 오늘 할 일</h1>
        <div class="date">${date}</div>
      </div>
    </header>
    <p class="how">하나 끝낼 때마다 오른쪽 네모에 ✔ 표시해요!</p>
    ${
      entries.length
        ? `<table>${rows}</table>`
        : '<div class="rest">오늘은 쉬는 날이에요 🌈<br/>신나게 놀아요!</div>'
    }
    <div class="all"><i></i><span>오늘 할 일을 모두 했어요!</span></div>
    <div class="foot">
      <div class="mood">오늘 기분 <span>😀</span><span>🙂</span><span>😐</span><span>😢</span> <small>동그라미 해요</small></div>
      <div class="note">엄마·아빠 한마디 <span class="line"></span></div>
    </div>
  </section>`;
}

/** 날짜마다·아이마다 한 장씩, A4 세로로 인쇄할 HTML. 일정이 없는 날은 건너뛰어요(종이 아끼기) */
export function checklistHtml(kids: SheetKid[], dateKeys: string[]): string {
  const pages = dateKeys.flatMap((d) => kids.filter((k) => dateKeys.length === 1 || entriesOn(k.items, d).length).map((k) => page(k, d)));
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"/>
<title>오늘 할 일 체크리스트</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif; color: #111; }
  .page { page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 3px solid #111; padding-bottom: 10px; }
  .avatar { font-size: 52px; line-height: 1; }
  h1 { font-size: 30px; margin: 0; letter-spacing: -0.5px; }
  .date { font-size: 18px; margin-top: 4px; color: #333; }
  .how { font-size: 15px; color: #444; margin: 12px 0 6px; }
  table { width: 100%; border-collapse: collapse; }
  tr { border-bottom: 1.5px dashed #999; page-break-inside: avoid; }
  td { padding: 12px 6px; vertical-align: middle; }
  .time { width: 70px; font-size: 19px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .icon { width: 46px; font-size: 28px; text-align: center; }
  .what b { font-size: 21px; }
  .sub { font-size: 14px; color: #555; margin-top: 3px; }
  .bring { font-size: 14px; color: #333; margin-top: 6px; display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }
  .mini { display: inline-flex; align-items: center; gap: 4px; }
  .mini i { width: 15px; height: 15px; border: 2px solid #111; border-radius: 3px; display: inline-block; }
  .box { width: 60px; text-align: right; }
  .box i { width: 38px; height: 38px; border: 3px solid #111; border-radius: 8px; display: inline-block; }
  .rest { font-size: 24px; text-align: center; padding: 60px 0; line-height: 1.6; }
  .all { margin-top: 18px; display: flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 700; }
  .all i { width: 32px; height: 32px; border: 3px solid #111; border-radius: 50%; display: inline-block; }
  .foot { margin-top: 22px; display: grid; gap: 16px; font-size: 16px; }
  .mood span { font-size: 26px; margin-left: 12px; }
  .mood small { color: #666; margin-left: 8px; }
  .note { display: flex; align-items: flex-end; gap: 8px; }
  .line { flex: 1; border-bottom: 1.5px solid #111; height: 22px; }
</style></head><body>${pages.join('') || page(kids[0], dateKeys[0])}</body></html>`;
}

/** 장 수 (미리 알려 드려요) */
export function sheetCount(kids: SheetKid[], dateKeys: string[]): number {
  if (dateKeys.length === 1) return kids.length;
  return dateKeys.reduce((n, d) => n + kids.filter((k) => entriesOn(k.items, d).length).length, 0);
}

/** 인쇄 창을 열어요. 휴대폰에서는 프린터 선택이나 'PDF로 저장'을 고를 수 있어요 */
export async function printChecklist(kids: SheetKid[], dateKeys: string[]): Promise<boolean> {
  const html = checklistHtml(kids, dateKeys);
  try {
    if (Platform.OS === 'web') {
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      document.body.appendChild(frame);
      const doc = frame.contentWindow!.document;
      doc.open();
      doc.write(html);
      doc.close();
      await new Promise((r) => setTimeout(r, 250));
      frame.contentWindow!.focus();
      frame.contentWindow!.print();
      setTimeout(() => frame.remove(), 60_000);
      return true;
    }
    const Print = await import('expo-print');
    await Print.printAsync({ html });
    return true;
  } catch {
    return false;
  }
}
