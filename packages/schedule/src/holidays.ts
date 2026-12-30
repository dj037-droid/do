/**
 * 대한민국 공휴일 (관공서의 공휴일에 관한 규정 기준) — 달력에 빨간 날로 보여 줘요.
 *
 * - 양력으로 고정된 날은 해마다 계산해요.
 * - 설날·부처님오신날·추석은 음력이라 아래 표에 적어 둬요(한국천문연구원 음양력 자료와 같은 값, 2026~2030).
 *   2030년이 지나면 다음 해 날짜를 이 표에 더해 주세요.
 * - 대체공휴일은 규정대로 계산해요.
 *   설날·추석 연휴: 일요일이나 다른 공휴일과 겹치면 연휴 다음 첫 평일.
 *   어린이날: 토·일요일이나 다른 공휴일과 겹치면 다음 첫 평일.
 *   삼일절·노동절·제헌절·광복절·개천절·한글날·부처님오신날·성탄절: 토·일요일과 겹치면 다음 첫 평일.
 *   신정·현충일은 대체공휴일이 없어요.
 * - 노동절(5월 1일)·제헌절(7월 17일)은 2026년부터 공휴일이에요(2026-04-28 국무회의 의결).
 * - 선거일·임시공휴일은 미리 알 수 없어서 정해지면 EXTRA에 더해요.
 */

const LUNAR: Record<number, { seol: string; buddha: string; chuseok: string }> = {
  2026: { seol: '2026-02-17', buddha: '2026-05-24', chuseok: '2026-09-25' },
  2027: { seol: '2027-02-07', buddha: '2027-05-13', chuseok: '2027-09-15' },
  2028: { seol: '2028-01-27', buddha: '2028-05-02', chuseok: '2028-10-03' },
  2029: { seol: '2029-02-13', buddha: '2029-05-20', chuseok: '2029-09-22' },
  2030: { seol: '2030-02-03', buddha: '2030-05-09', chuseok: '2030-09-12' },
};

/** 선거일·임시공휴일 (정해진 것만) */
const EXTRA: Record<string, string> = {
  '2026-06-03': '지방선거',
};

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shift = (k: string, n: number) => {
  const d = parse(k);
  d.setDate(d.getDate() + n);
  return key(d);
};

type Rule = 'none' | 'weekend' | 'child';

const cache = new Map<number, Map<string, string>>();

/** 그해 공휴일: 날짜 → 이름 */
export function holidaysOf(year: number): Map<string, string> {
  const hit = cache.get(year);
  if (hit) return hit;
  const base: { day: string; name: string; rule: Rule }[] = [];
  const fixed = (md: string, name: string, rule: Rule) => base.push({ day: `${year}-${md}`, name, rule });
  fixed('01-01', '신정', 'none');
  fixed('03-01', '삼일절', 'weekend');
  if (year >= 2026) fixed('05-01', '노동절', 'weekend');
  fixed('05-05', '어린이날', 'child');
  fixed('06-06', '현충일', 'none');
  if (year >= 2026) fixed('07-17', '제헌절', 'weekend');
  fixed('08-15', '광복절', 'weekend');
  fixed('10-03', '개천절', 'weekend');
  fixed('10-09', '한글날', 'weekend');
  fixed('12-25', '성탄절', 'weekend');
  const lunar = LUNAR[year];
  const groups: { days: string[]; name: string }[] = [];
  if (lunar) {
    base.push({ day: lunar.buddha, name: '부처님오신날', rule: 'weekend' });
    groups.push({ days: [-1, 0, 1].map((n) => shift(lunar.seol, n)), name: '설날' });
    groups.push({ days: [-1, 0, 1].map((n) => shift(lunar.chuseok, n)), name: '추석' });
  }
  for (const [d, name] of Object.entries(EXTRA)) if (d.startsWith(`${year}-`)) base.push({ day: d, name, rule: 'none' });

  const map = new Map<string, string>();
  const count = new Map<string, number>(); // 같은 날 겹친 공휴일 수
  const add = (d: string, name: string) => {
    map.set(d, map.has(d) ? `${map.get(d)}·${name}` : name);
    count.set(d, (count.get(d) ?? 0) + 1);
  };
  for (const b of base) add(b.day, b.name);
  for (const g of groups) for (const d of g.days) add(d, g.name);

  const weekend = (d: string) => [0, 6].includes(parse(d).getDay());
  const off = (d: string) => weekend(d) || map.has(d);
  const substitute = (after: string, name: string) => {
    let d = shift(after, 1);
    while (off(d)) d = shift(d, 1);
    map.set(d, `대체공휴일(${name})`);
  };
  // 설날·추석 연휴 먼저 (연휴 다음 날부터 찾아요)
  for (const g of groups) {
    const hits = g.days.filter((d) => parse(d).getDay() === 0 || (count.get(d) ?? 0) > 1).length;
    for (let i = 0; i < hits; i++) substitute(g.days[2], g.name);
  }
  for (const b of base) {
    if (b.rule === 'none') continue;
    const overlap = weekend(b.day) || (b.rule === 'child' && (count.get(b.day) ?? 0) > 1);
    if (overlap) substitute(b.day, b.name);
  }
  cache.set(year, map);
  return map;
}

/** 이 날이 공휴일이면 이름, 아니면 undefined (dateKey: YYYY-MM-DD) */
export function holidayName(dateKey: string): string | undefined {
  return holidaysOf(Number(dateKey.slice(0, 4))).get(dateKey);
}
