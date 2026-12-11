/**
 * 월간 학원 리포트 (A4 한 장). 휴대폰에서는 PDF로 만들어 카톡으로 보내고, PC에서는 바로 인쇄해요.
 */
import { AGE_BAND_LABEL, DOMAIN_INFO, LEVEL_LABEL, type Portfolio } from './portfolio';
import { compareChecks, REACTION_LABEL, won, type Extras, type MonthCheck, type OfficialCheck } from './standards';
import type { Child } from './types';

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`);

export function reportHtml(o: {
  child: Child;
  month: string;
  p: Portfolio;
  summary: string;
  official: OfficialCheck[];
  ex: Extras;
  prev: { month: string; check: MonthCheck } | null;
  cur: MonthCheck;
}): string {
  const { child, p, ex } = o;
  const [y, m] = o.month.split('-');
  const max = Math.max(...p.domains.map((d) => Math.max(d.minutes, d.target)), 60);
  const rows = p.domains
    .map((d) => {
      const info = DOMAIN_INFO[d.domain];
      const w = Math.round((d.minutes / max) * 100);
      const t = d.target ? Math.round((d.target / max) * 100) : -1;
      return `<tr><td class="dn">${info.label}</td><td class="bar"><div class="track"><div class="fill" style="width:${w}%;background:${info.color}"></div>${t >= 0 ? `<div class="tick" style="left:${t}%"></div>` : ''}</div></td><td class="num">${d.minutes}분</td><td class="lv">${d.target ? LEVEL_LABEL[d.level] : '-'}</td></tr>`;
    })
    .join('');
  const official = o.official
    .map((c) => `<li><b class="${c.status}">${c.status === 'good' ? '좋아요' : c.status === 'warn' ? '살펴봐요' : '참고'}</b> <b>${esc(c.title)}</b> — ${esc(c.text)}${c.source ? `<span class="src">출처: ${esc(c.source.org)} 「${esc(c.source.title)}」</span>` : ''}</li>`)
    .join('');
  const sugg = p.suggestions
    .filter((s) => s.tone !== 'keep')
    .slice(0, 4)
    .map((s) => `<li><b>${esc(s.title)}</b> — ${esc(s.why)}</li>`)
    .join('');
  const change = o.prev ? compareChecks(o.prev.check, o.cur) : [];
  const fees = ex.feeByDomain.map((f) => `${DOMAIN_INFO[f.domain].label} ${won(f.fee)}`).join(' · ');
  const react = [...ex.like.map((i) => `${esc(i.title)}: ${REACTION_LABEL.like}`), ...ex.hard.map((i) => `${esc(i.title)}: ${REACTION_LABEL.hard}`)].join(' · ');

  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(child.name)} ${Number(m)}월 학원 리포트</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Pretendard', -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif; color: #1a1b1f; font-size: 10.5pt; line-height: 1.5; }
  h1 { font-size: 20pt; margin: 0; letter-spacing: -0.5px; }
  .sub { color: #6c6f77; margin: 2px 0 12px; }
  .hero { display: flex; gap: 14px; align-items: center; padding: 12px 16px; border-radius: 14px; background: linear-gradient(120deg,#ddf4ec,#e6e4fb,#fce6d8); }
  .score { font-size: 34pt; font-weight: 700; line-height: 1; }
  .hero p { margin: 0; }
  h2 { font-size: 11pt; margin: 16px 0 6px; color: #6c6f77; letter-spacing: 0.5px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 4px; vertical-align: middle; }
  table { table-layout: fixed; } .bar { width: 52%; } .dn { width: 22%; } .num { width: 12%; text-align: right; font-variant-numeric: tabular-nums; } .lv { width: 14%; color: #6c6f77; text-align: right; }
  .track { position: relative; height: 10px; background: #f4f5f7; border-radius: 5px; }
  .fill { height: 10px; border-radius: 5px; }
  .tick { position: absolute; top: -3px; width: 2px; height: 16px; background: #1a1b1f; }
  ul { margin: 0; padding-left: 16px; } li { margin: 3px 0; }
  .good { color: #12805c; } .warn { color: #d23b3b; } .info { color: #2457c5; }
  .src { display: block; color: #83868d; font-size: 8.5pt; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .box { border: 1px solid #ecedf0; border-radius: 12px; padding: 8px 12px; }
  .box b { display: block; font-size: 9pt; color: #6c6f77; }
  .foot { margin-top: 14px; color: #83868d; font-size: 8.5pt; }
</style></head><body>
  <h1>${esc(child.name)}의 ${y}년 ${Number(m)}월 학원 리포트</h1>
  <p class="sub">만 ${child.ageYears}세 · ${AGE_BAND_LABEL[p.band]} 기준 · 학원 ${p.academyCount}곳, 주 ${p.academySessions}회</p>
  <div class="hero"><div class="score">${p.score}</div><div><p><b>균형 점수</b></p><p>${esc(o.summary)}</p></div></div>

  <h2>영역별 균형 (일주일)</h2>
  <table>${rows}</table>
  <p class="src">세로선은 앱의 나이별 참고 기준이에요.</p>

  <h2>공식 기준 점검</h2>
  <ul>${official}</ul>

  <div class="grid" style="margin-top:12px">
    <div class="box"><b>한 달 학원비</b>${ex.fee ? won(ex.fee) : '입력 안 함'}${fees ? `<br><span class="src">${fees}</span>` : ''}</div>
    <div class="box"><b>일주일 바깥 시간</b>${hm(ex.outsideWeek)}<br><span class="src">수업 + 오가는 시간 ${hm(ex.travelWeek)}</span></div>
  </div>
  ${react ? `<div class="box" style="margin-top:8px"><b>아이 반응</b>${react}</div>` : ''}

  ${change.length ? `<h2>지난 기록(${Number(o.prev!.month.split('-')[1])}월)과 비교</h2><ul>${change.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
  ${sugg ? `<h2>이번 달 살펴볼 점</h2><ul>${sugg}</ul>` : ''}

  <p class="foot">우리아이 하루 · 공식 기준은 각 기관의 공개 권고를 쉽게 옮긴 것이고, 영역 기준은 참고용이에요. 아이의 흥미와 컨디션이 가장 중요해요.</p>
</body></html>`;
}
