import { Platform } from 'react-native';
import { setQuiet, waitIdle } from './quiet';
import { entriesOn, fromDateKey, toDateKey, WEEKDAY } from './time';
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

/** 아이가 직접 할 일을 적는 빈 줄 2개 (시간·할 일을 손으로 쓰고 네모에 ✔) */
const BLANK_ROWS = [1, 2].map(() => '<tr class="blank"><td class="time"><span></span></td><td class="icon">✏️</td><td class="what"><span></span></td><td class="box"><i></i></td></tr>').join('');

function page(kid: SheetKid, dateKey: string): string {
  const d = fromDateKey(dateKey);
  const date = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAY[d.getDay()]}요일`;
  const entries = studyOn(kid.items, dateKey);
  const rows = entries
    .map((e) => {
      const r = rowText(e);
      return `<tr>
        <td class="time">${e.time ? esc(e.time) : '<span class="free-time"></span>'}</td>
        <td class="icon">${r.icon}</td>
        <td class="what"><b>${esc(r.title)}</b>${r.sub ? `<div class="sub">${esc(r.sub)}</div>` : ''}</td>
        <td class="box"><i></i></td>
      </tr>`;
    })
    .join('');
  // 글자 크기는 일정 개수와 상관없이 늘 같아요 (날마다 종이 모양이 바뀌지 않게)
  return `<section class="page">
    <header>
      <div class="avatar">${esc(kid.child.avatar ?? '🙂')}</div>
      <div>
        <h1>${esc(kid.child.name)}의 오늘 공부</h1>
        <div class="date">${date}</div>
      </div>
    </header>
    <div class="top">
      <div class="all"><i></i><span>오늘 공부를 모두 했어요!</span></div>
      <div class="mood">오늘 기분 <span>😀</span><span>🙂</span><span>😐</span><span>😢</span> <small>동그라미 해요</small></div>
    </div>
    <p class="how">하나 끝낼 때마다 오른쪽 네모에 ✔ 표시해요</p>
    ${entries.length ? '' : '<div class="rest">오늘은 공부 쉬는 날이에요 🌈<br/>신나게 놀아요!</div>'}
    <table>${rows}${BLANK_ROWS}</table>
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
    ${entries.length < 7 ? '<div class="free">🎨 자유 공간 <small>그림 · 스티커 · 하고 싶은 말</small></div>' : ''}
  </section>`;
}

/** 날짜마다·아이마다 한 장씩, A4 세로로 인쇄할 HTML. 일정이 없는 날은 건너뛰어요(종이 아끼기) */
/** keepEmpty: 엄마가 직접 고른 요일은 공부가 없는 날도 뽑아요 (손으로 적는 줄에 할 일을 쓸 수 있게) */
export function checklistHtml(kids: SheetKid[], dateKeys: string[], keepEmpty = false): string {
  const pages = dateKeys.flatMap((d) => kids.filter((k) => keepEmpty || dateKeys.length === 1 || studyOn(k.items, d).length).map((k) => page(k, d)));
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"/>
<title>오늘 공부 체크리스트</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Pretendard', -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif; color: #1a1b1f; }
  /* 하루 = 한 장. 높이는 내용만큼 (아래에 붙이는 칸이 없어서 아이폰·안드로이드 모두 같은 모양) */
  .page { page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  header { display: flex; align-items: center; gap: 14px; padding-bottom: 14px; border-bottom: 2px solid #1a1b1f; }
  .avatar { width: 60px; height: 60px; border-radius: 50%; background: #f1f2f4; display: flex; align-items: center; justify-content: center; font-size: 34px; line-height: 1; }
  h1 { font-size: 28px; font-weight: 700; margin: 0; letter-spacing: -0.6px; }
  .date { font-size: 16px; margin-top: 3px; color: #555; }
  .how { font-size: 13px; color: #666; margin: 10px 0 2px; letter-spacing: 0.2px; }
  table { width: 100%; border-collapse: collapse; }
  tr { border-bottom: 1px solid #d9dbe0; page-break-inside: avoid; }
  td { padding: 8px 4px; vertical-align: middle; }
  .time { width: 64px; font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.3px; }
  .icon { width: 40px; font-size: 22px; text-align: center; }
  .what b { font-size: 19px; font-weight: 700; letter-spacing: -0.4px; }
  .sub { font-size: 13px; color: #666; margin-top: 2px; }
  .box { width: 56px; text-align: right; }
  .box i { width: 30px; height: 30px; border: 2.5px solid #1a1b1f; border-radius: 10px; display: inline-block; }
  .blank td { height: 44px; }
  .blank .time span, .blank .what span { display: block; height: 24px; border-bottom: 1.5px dashed #b8bcc4; }
  .blank .time span { width: 52px; }
  /* 시간을 안 넣은 공부: 아이가 할 시간을 직접 적는 줄 */
  .free-time { display: block; width: 52px; height: 24px; border-bottom: 1.5px dashed #b8bcc4; }
  .blank .icon { font-size: 18px; opacity: 0.55; }
  .rest { font-size: 22px; text-align: center; padding: 36px 0 20px; line-height: 1.6; }
  /* 다 했어요·기분 칸은 위쪽에: 아래로 밀려 다음 장으로 넘어가는 일이 없게 해요 */
  .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; font-size: 15px; }
  .all { display: flex; align-items: center; gap: 10px; padding: 8px 14px; border: 1.5px solid #1a1b1f; border-radius: 14px; font-size: 16px; font-weight: 700; }
  .all i { width: 24px; height: 24px; border: 2.5px solid #1a1b1f; border-radius: 50%; display: inline-block; }
  .mood { color: #333; }
  .mood span { font-size: 22px; margin-left: 8px; }
  .mood small { color: #777; margin-left: 8px; }
  .label { display: block; font-size: 14px; font-weight: 700; color: #1a1b1f; margin-bottom: 6px; }
  .reading { margin-top: 16px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .colhead { font-size: 12px; color: #666; font-weight: 600; letter-spacing: 0.3px; margin-bottom: 2px; }
  .bookline { display: flex; align-items: flex-end; gap: 8px; height: 34px; border-bottom: 1px solid #c9ccd2; }
  .bookline em { font-style: normal; font-size: 13px; color: #888; width: 12px; padding-bottom: 4px; }
  .notes { margin-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .memo { border: 1.5px solid #d4d7dc; border-radius: 14px; padding: 12px 14px 8px; }
  .memo span { display: block; border-bottom: 1px solid #c9ccd2; height: 32px; }
  /* 아래 남는 공간: 일부러 비워 둔 칸이라는 걸 알 수 있게 작은 제목 + 점선 (높이를 정하지 않아요. 일정 7개인 날은 남는 공간이 없어서 빼요) */
  .free { margin-top: 12px; padding-top: 6px; border-top: 1.5px dashed #b8bcc4; font-size: 13px; font-weight: 700; color: #1a1b1f; }
  .free small { font-size: 12px; font-weight: 500; color: #888; margin-left: 6px; }
</style></head><body>${pages.join('') || page(kids[0], dateKeys[0])}</body></html>`;
}

/** 장 수 (미리 알려 드려요) */
export function sheetCount(kids: SheetKid[], dateKeys: string[], keepEmpty = false): number {
  if (keepEmpty || dateKeys.length === 1) return kids.length * dateKeys.length;
  return dateKeys.reduce((n, d) => n + kids.filter((k) => studyOn(k.items, d).length).length, 0);
}

/**
 * 한 달 달력 한 장 (아이마다 A4 세로 한 장). 냉장고에 붙여 두고 한 달 동안 체크해요.
 * 날짜 칸마다: 날짜 · '다 했어요' 동그라미 · 그날 공부(시간 + 이름 + 네모). 칸이 모자라면 '+N개'.
 * 아래에는 이번 달 목표 · 나의 한마디 · 엄마·아빠 한마디.
 */
function monthPage(kid: SheetKid, year: number, month: number): string {
  const first = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  const lead = first.getDay(); // 보통 달력처럼 일요일부터 시작
  const weeks = Math.ceil((lead + lastDay) / 7);
  const maxLines = weeks === 6 ? 4 : 5;
  const cells: string[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const day = i - lead + 1;
    if (day < 1 || day > lastDay) {
      cells.push('<td class="off"></td>');
      continue;
    }
    const d = new Date(year, month, day);
    const entries = studyOn(kid.items, toDateKey(d));
    const shown = entries.slice(0, entries.length > maxLines ? maxLines - 1 : maxLines);
    const more = entries.length - shown.length;
    const wk = d.getDay();
    cells.push(`<td><div class="dh"><b class="${wk === 0 ? 'sun' : wk === 6 ? 'sat' : ''}">${day}</b>${entries.length ? '<i class="ok"></i>' : ''}</div>${shown
      .map((e) => `<div class="it"><i></i><span>${e.time ? `<em>${esc(e.time.replace(/^0/, ''))}</em> ` : ''}${esc(e.item.title)}</span></div>`)
      .join('')}${more > 0 ? `<div class="more">+${more}개 더</div>` : ''}</td>`);
  }
  const rows = Array.from({ length: weeks }, (_, w) => `<tr>${cells.slice(w * 7, w * 7 + 7).join('')}</tr>`).join('');
  return `<section class="page mp">
    <header>
      <div class="avatar">${esc(kid.child.avatar ?? '🙂')}</div>
      <div>
        <h1>${esc(kid.child.name)}의 ${month + 1}월 공부</h1>
        <div class="date">${year}년 ${month + 1}월 · 공부를 끝내면 네모에 ✔, 하루를 다 하면 동그라미 ○ 를 칠해요</div>
      </div>
    </header>
    <table class="cal w${weeks}">
      <thead><tr>${['일', '월', '화', '수', '목', '금', '토'].map((w) => `<th class="${w === '일' ? 'sun' : w === '토' ? 'sat' : ''}">${w}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="mnotes">
      <div class="memo"><b class="label">이번 달 목표</b><span></span><span></span><span></span></div>
      <div class="memo"><b class="label">나의 한마디</b><span></span><span></span><span></span></div>
      <div class="memo"><b class="label">엄마·아빠 한마디</b><span></span><span></span><span></span></div>
    </div>
  </section>`;
}

const MONTH_CSS = `
  .mp header { padding-bottom: 10px; }
  .mp h1 { font-size: 24px; }
  .mp .date { font-size: 12.5px; }
  .cal { table-layout: fixed; margin-top: 10px; border: 1.5px solid #1a1b1f; }
  .cal tr { border: 0; }
  .cal th { font-size: 12px; font-weight: 700; padding: 5px 0; border: 1px solid #c9ccd2; background: #f1f2f4; }
  .cal td { border: 1px solid #c9ccd2; vertical-align: top; padding: 3px 4px; overflow: hidden; }
  .cal.w4 td, .cal.w5 td { height: 33mm; }
  .cal.w6 td { height: 28mm; }
  .cal td.off { background: #f6f7f8; }
  .sun { color: #d0312d; }
  .sat { color: #2457c5; }
  .dh { display: flex; align-items: center; justify-content: space-between; height: 18px; margin-bottom: 1px; }
  .dh b { font-size: 13px; font-weight: 700; }
  .dh .ok { width: 14px; height: 14px; border: 1.5px solid #1a1b1f; border-radius: 50%; display: inline-block; }
  .it { display: flex; align-items: center; gap: 3px; height: 17px; }
  .it i { flex: none; width: 9px; height: 9px; border: 1.3px solid #1a1b1f; border-radius: 2px; display: inline-block; }
  .it span { font-size: 10.5px; letter-spacing: -0.4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .it em { font-style: normal; color: #666; font-variant-numeric: tabular-nums; }
  .more { font-size: 9.5px; color: #777; padding-left: 12px; }
  .mnotes { margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
  .mnotes .memo { padding: 10px 12px 6px; }
  .mnotes .memo span { height: 30px; }
`;

/** 한 달 달력 HTML. month 는 0~11 */
export function monthHtml(kids: SheetKid[], year: number, month: number): string {
  const base = checklistHtml(kids.slice(0, 1), [toDateKey(new Date(year, month, 1))], true);
  const head = base.slice(0, base.indexOf('<body>')).replace('<title>오늘 공부 체크리스트</title>', `<title>${month + 1}월 공부 달력</title>`).replace('</style>', `${MONTH_CSS}</style>`);
  return `${head}<body>${kids.map((k) => monthPage(k, year, month)).join('')}</body></html>`;
}

export function printMonth(kids: SheetKid[], year: number, month: number): Promise<boolean> {
  return outputHtml(monthHtml(kids, year, month), '한 달 달력 보내기');
}

/** 휴대폰: PDF를 만들어 카톡 등으로 보내요. 웹(PC): 바로 인쇄 창을 열어요 */
export function printChecklist(kids: SheetKid[], dateKeys: string[], keepEmpty = false): Promise<boolean> {
  return outputHtml(checklistHtml(kids, dateKeys, keepEmpty), '체크리스트 보내기');
}

/**
 * 휴대폰별 출력 설정 (A4 = 595×842pt). 내용과 크기는 아이폰·안드로이드가 똑같고, 여백 주는 방법만 달라요.
 * - ios: 아이폰은 CSS @page 여백을 따르지 않아요 → 여백을 직접 줘요(40pt ≈ 14mm)
 * - android: CSS @page 여백(14mm)을 따라요
 * 체크리스트는 '다 했어요·기분' 칸을 위로 올려서 아래 줄이 다음 장으로 넘어가지 않아요.
 * 공통: 카드·표·제목이 장 경계에서 반으로 잘리지 않게 해요 (학원 리포트처럼 여러 장인 문서)
 */
const KEEP = 'section, table, tr, .card, .box, .all, .memo, h1, h2, h3 { break-inside: avoid; page-break-inside: avoid; } h2, h3 { break-after: avoid; page-break-after: avoid; }';
export const PRINT_PROFILE: Record<'ios' | 'android', { css: string; margins?: { left: number; top: number; right: number; bottom: number } }> = {
  ios: { css: `@page { margin: 0; } ${KEEP}`, margins: { left: 40, top: 40, right: 40, bottom: 40 } },
  android: { css: `@page { size: A4; margin: 14mm; } ${KEEP}` },
};

/**
 * PDF를 알아보기 쉬운 이름으로 복사해요 (예: haru-checklist.pdf).
 * 임시 이름(긴 영문·숫자)의 파일을 카톡에 넘기면 카톡 공유 화면이 멈추며 앱까지 터치가 안 되던 일이 있어요.
 * 복사가 안 되면 원래 파일을 그대로 써요.
 */
async function namedCopy(uri: string, dialogTitle: string): Promise<string> {
  try {
    const FS = await import('expo-file-system/legacy');
    if (!FS.cacheDirectory) return uri;
    const name = dialogTitle.includes('달력') ? 'haru-month' : dialogTitle.includes('리포트') ? 'haru-report' : 'haru-checklist';
    const to = `${FS.cacheDirectory}${name}.pdf`;
    await FS.deleteAsync(to, { idempotent: true });
    await FS.copyAsync({ from: uri, to });
    return to;
  } catch {
    return uri;
  }
}

/** 지금 PDF를 만들거나 공유 창이 열려 있는 중이면 true (두 번 눌러 공유 창이 겹치면 앱이 터치를 못 받아요) */
let sharing = false;

/** A4 문서 내보내기: 웹은 인쇄 창, 휴대폰은 PDF를 만들어 공유 창(카톡 등) */
export async function outputHtml(html: string, dialogTitle: string): Promise<boolean> {
  if (sharing) return true;
  sharing = true;
  setQuiet(true);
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
    const file = await namedCopy(uri, dialogTitle);
    // 알람 맞추기·가족 동기화가 돌고 있으면 끝나기를 기다리고, PDF를 만든 직후 바쁜 틈을 피해 잠깐 쉬었다가 공유 창을 열어요
    await waitIdle();
    await new Promise((r) => setTimeout(r, 300));
    await Sharing.shareAsync(file, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
    return true;
  } catch {
    return false;
  } finally {
    sharing = false;
    // 공유 창이 닫히고 나서 조금 뒤에 다시 평소처럼 (돌아오자마자 몰리는 일을 피해요)
    setTimeout(() => setQuiet(false), 1500);
  }
}
