import { Platform } from 'react-native';
import { entriesOn, fromDateKey, WEEKDAY } from './time';
import type { Child, Entry, Item } from './types';

/**
 * 종이 체크리스트: 엄마·아빠가 아이의 하루 학습(한글 쓰기·책 읽기 등)을 A4로 인쇄해 주면,
 * 아이는 연필로 한 줄씩 체크해요. 학원·셔틀·등하원은 넣지 않아요. (앱은 양육자만 써요)
 */
export interface SheetKid {
  child: Child;
  items: Item[];
}

/** 종이에는 아이가 스스로 하는 '학습'만 넣어요 (학원·셔틀·등하원은 어른이 챙겨요) */
const studyOn = (items: Item[], dateKey: string): Entry[] => entriesOn(items, dateKey).filter((e) => e.role === 'main' && e.item.kind === 'study');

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
  const entries = studyOn(kid.items, dateKey);
  const rows = entries
    .map((e) => {
      const r = rowText(e);
      return `<tr>
        <td class="time">${esc(e.time)}</td>
        <td class="icon">${r.icon}</td>
        <td class="what"><b>${esc(r.title)}</b>${r.sub ? `<div class="sub">${esc(r.sub)}</div>` : ''}</td>
        <td class="box"><i></i></td>
      </tr>`;
    })
    .join('');
  // 일정이 많은 날은 줄 간격과 글자를 줄여서 하루가 꼭 한 장에 들어가게 해요.
  const load = entries.length;
  const density = load > 10 ? ' tight packed' : load > 7 ? ' tight' : load > 5 ? ' compact' : load <= 3.5 ? ' roomy' : '';
  return `<section class="page${density}">
    <header>
      <div class="avatar">${esc(kid.child.avatar ?? '🙂')}</div>
      <div>
        <h1>${esc(kid.child.name)}의 오늘 공부</h1>
        <div class="date">${date}</div>
      </div>
    </header>
    <p class="how">하나 끝낼 때마다 오른쪽 네모에 ✔ 표시해요</p>
    ${
      entries.length
        ? `<table>${rows}</table>`
        : '<div class="rest">오늘은 공부 쉬는 날이에요 🌈<br/>신나게 놀아요!</div>'
    }
    <div class="reading">
      <b class="label">오늘 읽은 책</b>
      <div class="cols">
        ${['한글 책', '영어 책'].map((t) => `<div><div class="colhead">${t}</div>${[1, 2, 3].map((n) => `<div class="bookline"><em>${n}</em><span></span></div>`).join('')}</div>`).join('')}
      </div>
    </div>
    <div class="notes">
      <div class="memo"><b class="label">나의 한마디</b><span></span><span></span></div>
      <div class="memo"><b class="label">엄마·아빠 한마디</b><span></span><span></span></div>
    </div>
    <div class="foot">
      <div class="all"><i></i><span>오늘 공부를 모두 했어요!</span></div>
      <div class="mood">오늘 기분 <span>😀</span><span>🙂</span><span>😐</span><span>😢</span> <small>동그라미 해요</small></div>
    </div>
  </section>`;
}

/** 날짜마다·아이마다 한 장씩, A4 세로로 인쇄할 HTML. 일정이 없는 날은 건너뛰어요(종이 아끼기) */
export function checklistHtml(kids: SheetKid[], dateKeys: string[]): string {
  const pages = dateKeys.flatMap((d) => kids.filter((k) => dateKeys.length === 1 || studyOn(k.items, d).length).map((k) => page(k, d)));
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"/>
<title>오늘 공부 체크리스트</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Pretendard', -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif; color: #1a1b1f; }
  /* 한 장 = 인쇄 가능한 높이. 넘치지 않게 잘라 두고 아래 칸은 바닥에 붙여요 */
  .page { height: 268mm; display: flex; flex-direction: column; overflow: hidden; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  header { display: flex; align-items: center; gap: 14px; padding-bottom: 14px; border-bottom: 2px solid #1a1b1f; }
  .avatar { width: 60px; height: 60px; border-radius: 50%; background: #f1f2f4; display: flex; align-items: center; justify-content: center; font-size: 34px; line-height: 1; }
  h1 { font-size: 28px; font-weight: 700; margin: 0; letter-spacing: -0.6px; }
  .date { font-size: 16px; margin-top: 3px; color: #555; }
  .how { font-size: 13px; color: #666; margin: 10px 0 2px; letter-spacing: 0.2px; }
  table { width: 100%; border-collapse: collapse; }
  tr { border-bottom: 1px solid #d9dbe0; page-break-inside: avoid; }
  td { padding: 12px 4px; vertical-align: middle; }
  .time { width: 64px; font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.3px; }
  .icon { width: 40px; font-size: 22px; text-align: center; }
  .what b { font-size: 19px; font-weight: 700; letter-spacing: -0.4px; }
  .sub { font-size: 13px; color: #666; margin-top: 2px; }
  .box { width: 56px; text-align: right; }
  .box i { width: 34px; height: 34px; border: 2.5px solid #1a1b1f; border-radius: 10px; display: inline-block; }
  .rest { font-size: 22px; text-align: center; padding: 60px 0; line-height: 1.6; }
  .foot { margin-top: auto; padding-top: 16px; display: grid; gap: 12px; font-size: 15px; }
  .all { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1.5px solid #1a1b1f; border-radius: 16px; font-size: 18px; font-weight: 700; }
  .all i { width: 28px; height: 28px; border: 2.5px solid #1a1b1f; border-radius: 50%; display: inline-block; }
  .mood { color: #333; }
  .mood span { font-size: 24px; margin-left: 12px; }
  .mood small { color: #777; margin-left: 8px; }
  .label { display: block; font-size: 14px; font-weight: 700; color: #1a1b1f; margin-bottom: 6px; }
  .reading { margin-top: 22px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .colhead { font-size: 12px; color: #666; font-weight: 600; letter-spacing: 0.3px; margin-bottom: 2px; }
  .bookline { display: flex; align-items: flex-end; gap: 8px; height: 34px; border-bottom: 1px solid #c9ccd2; }
  .bookline em { font-style: normal; font-size: 13px; color: #888; width: 12px; padding-bottom: 4px; }
  .notes { margin-top: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .memo { border: 1.5px solid #d4d7dc; border-radius: 14px; padding: 12px 14px 8px; }
  .memo span { display: block; border-bottom: 1px solid #c9ccd2; height: 32px; }
  /* 공부가 적은 날: 크게 */
  .roomy td { padding: 22px 4px; }
  .roomy .time { font-size: 20px; width: 76px; }
  .roomy .icon { font-size: 30px; width: 52px; }
  .roomy .what b { font-size: 25px; }
  .roomy .sub { font-size: 15px; }
  .roomy .box i { width: 44px; height: 44px; border-width: 3px; border-radius: 12px; }
  /* 일정이 많은 날 */
  .compact td { padding: 8px 4px; }
  .compact .what b { font-size: 17px; }
  .compact .icon { font-size: 19px; }
  .compact .box i { width: 30px; height: 30px; }
  .tight td { padding: 5px 4px; }
  .tight .what b { font-size: 15px; }
  .tight .time { font-size: 15px; }
  .tight .icon { font-size: 16px; width: 32px; }
  .tight .sub { font-size: 11.5px; margin-top: 1px; }
  .tight .box i { width: 26px; height: 26px; border-width: 2px; border-radius: 8px; }
  .tight .foot { gap: 8px; padding-top: 10px; }
  .tight .mood span { font-size: 20px; }
  .tight .reading { margin-top: 12px; }
  .tight .bookline { height: 26px; }
  .tight .notes { margin-top: 10px; }
  .tight .memo { padding: 8px 12px 6px; }
  .tight .memo span { height: 24px; }
  .tight .all { padding: 8px 14px; font-size: 16px; }
  /* 아주 많은 날: 설명 줄과 메모 칸을 빼서 한 장에 맞춰요 */
  .packed .sub, .packed .notes { display: none; }
</style></head><body>${pages.join('') || page(kids[0], dateKeys[0])}</body></html>`;
}

/** 장 수 (미리 알려 드려요) */
export function sheetCount(kids: SheetKid[], dateKeys: string[]): number {
  if (dateKeys.length === 1) return kids.length;
  return dateKeys.reduce((n, d) => n + kids.filter((k) => studyOn(k.items, d).length).length, 0);
}

/** 휴대폰: PDF를 만들어 카톡 등으로 보내요. 웹(PC): 바로 인쇄 창을 열어요 */
export function printChecklist(kids: SheetKid[], dateKeys: string[]): Promise<boolean> {
  return outputHtml(checklistHtml(kids, dateKeys), '체크리스트 보내기');
}

/**
 * 휴대폰별 출력 설정 (A4 = 595×842pt). 한 장 높이에 여유를 둬서 아래 칸이 다음 장으로 넘어가거나 겹치지 않게 해요.
 * - ios: 아이폰은 CSS @page 여백을 따르지 않고 자체 여백을 써요 → 여백을 직접 주고(40pt ≈ 14mm),
 *   mm 높이가 실제보다 크게 그려져서(255mm로 줘도 아래 '오늘 기분' 줄이 2쪽으로 넘어감) 높이를 고정하지 않고 내용만큼만 써요
 * - android: CSS @page 여백(14mm)을 따라요 → 인쇄 가능 높이 269mm보다 조금 작은 262mm로
 * 공통: 카드·표·제목이 장 경계에서 반으로 잘리지 않게 해요 (학원 리포트처럼 여러 장인 문서)
 */
const KEEP = 'section, table, tr, .card, .box, .all, .memo, h1, h2, h3 { break-inside: avoid; page-break-inside: avoid; } h2, h3 { break-after: avoid; page-break-after: avoid; }';
export const PRINT_PROFILE: Record<'ios' | 'android', { css: string; margins?: { left: number; top: number; right: number; bottom: number } }> = {
  ios: { css: `@page { margin: 0; } .page { height: auto; } .foot { margin-top: 28px; } ${KEEP}`, margins: { left: 40, top: 40, right: 40, bottom: 40 } },
  android: { css: `@page { size: A4; margin: 14mm; } .page { height: 262mm; } ${KEEP}` },
};

/** A4 문서 내보내기: 웹은 인쇄 창, 휴대폰은 PDF를 만들어 공유 창(카톡 등) */
export async function outputHtml(html: string, dialogTitle: string): Promise<boolean> {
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
    // 휴대폰: A4 PDF로 만든 뒤 공유 창을 띄워요 → 카톡 '나에게 보내기'·가족 단톡방으로 보내서 PC나 프린터에서 출력
    const Print = await import('expo-print');
    const Sharing = await import('expo-sharing');
    const prof = PRINT_PROFILE[Platform.OS === 'ios' ? 'ios' : 'android'];
    const { uri } = await Print.printToFileAsync({
      html: html.replace('</head>', `<style>${prof.css}</style></head>`),
      width: 595,
      height: 842,
      ...(prof.margins ? { margins: prof.margins } : null),
    });
    if (!(await Sharing.isAvailableAsync())) {
      await Print.printAsync({ uri });
      return true;
    }
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
    return true;
  } catch {
    return false;
  }
}
