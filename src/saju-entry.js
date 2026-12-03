import { fourPillars, daeun, dayPillar } from './engine/pillars.js';
import { koreaWallToUtc } from './engine/korea-time.js';
import { thaiIndex, thaiChart } from './thai.js';
import { tojeong } from './tojeong/calc.js';
import { ddiFortune, ddiOfYear } from './ddi.js';

// 토정비결 작괘: 양력 생일 → 음력 → 상·중·하괘(기기에서 계산)
export function tojeongCast(b, year) {
  const r = tojeong({ solarDate: `${b.y}-${b.mo}-${b.d}` }, year), i = r.inputs;
  return { code: r.code, upper: r.upper, middle: r.middle, lower: r.lower, age: i.age, lunar: i.birth, taese: i.taese.ko, wolgeon: i.wolgeon.ko, iljin: i.iljin.ko, monthDays: i.monthDays, notes: r.notes || [] };
}
import { stems, characters, characterByGanji, STEMS_H, BR_H, STEMS_K, BR_K, ELEMENTS, EL_COLOR, EL_HANJA, BRANCHES } from './ilju/data.js';

const ST_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4], BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const koOf = g => STEMS_K[STEMS_H.indexOf(g[0])] + BR_K[BR_H.indexOf(g[1])];
const LABELS = ['연주', '월주', '일주', '시주'];
// 십성: 내 일간 대비 상대 천간
const SIPSIN = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
export const sipsinOf = (selfStem, otherStem) => {
  const a = STEMS_H.indexOf(selfStem), b = STEMS_H.indexOf(otherStem);
  const rel = (ST_EL[b] - ST_EL[a] + 5) % 5;
  return SIPSIN[rel][a % 2 === b % 2 ? 0 : 1];
};

export function readSaju({ y, mo, d, h = null, mi = 0, gender = '' }) {
  const hasTime = Number.isInteger(h);
  const r = fourPillars({ y, mo, d, h, mi, hasTime });
  const ps = r.pillars;
  const day = ps[2];
  const char = characterByGanji(day);
  const count = [0, 0, 0, 0, 0];
  for (const p of ps) { count[ST_EL[STEMS_H.indexOf(p[0])]]++; count[BR_EL[BR_H.indexOf(p[1])]]++; }
  const pillars = ps.map((p, i) => ({
    label: LABELS[i], hanja: p, ko: koOf(p),
    stemSip: i === 2 ? '일간(나)' : sipsinOf(day[0], p[0]),
    stemEl: ELEMENTS[ST_EL[STEMS_H.indexOf(p[0])]], brEl: ELEMENTS[BR_EL[BR_H.indexOf(p[1])]],
    animal: BRANCHES[BR_H.indexOf(p[1])].animal,
  }));
  let dae = null;
  if (gender) {
    try { const u = koreaWallToUtc(y, mo, d, hasTime ? h : 12, hasTime ? mi : 0).utcMs; const x = daeun(u, gender, { count: 9 });
      dae = { startAge: x.daeunsu, list: x.list.map(e => ({ ...e, ko: koOf(e.ganzhi), sip: sipsinOf(day[0], e.ganzhi[0]) })) }; } catch {}
  }
  return {
    char: { ...char, page: undefined }, charIndex: char.index, pillars, hasTime,
    elements: ELEMENTS.map((el, i) => ({ el, n: count[i], color: EL_COLOR[el], hanja: EL_HANJA[el] })), total: ps.length * 2,
    daeun: dae, notes: r.notes || [], boundary: r.boundary?.uncertain ? r.boundary.alternatives : null,
  };
}
export const charPage = idx => characters[idx].page;
export const allChars = () => characters.map(c => ({ id: c.id, index: c.index, ganji: c.ganji, ko: c.ko, name: c.name, nickname: c.nickname, animal: c.animal, element: c.element, oneLiner: c.oneLiner, strengths: c.strengths, palette: c.palette }));
export const stemList = () => stems.map(s => ({ id: s.id, stem: s.stem, hanja: s.hanja, element: s.element, yinyang: s.yinyang, title: s.title, motif: s.motif, samples: s.voice?.samples || [] }));
export const charAt = idx => { const c = characters[idx]; return { ...c, page: undefined }; };

// 오늘의 일진
export function todayInfo(y, mo, d) {
  const gz = dayPillar(y, mo, d);
  return { ganji: gz, ko: koOf(gz), stemEl: ELEMENTS[ST_EL[STEMS_H.indexOf(gz[0])]], brEl: ELEMENTS[BR_EL[BR_H.indexOf(gz[1])]], animal: BRANCHES[BR_H.indexOf(gz[1])].animal };
}
export { STEMS_H, BR_H, ELEMENTS, EL_COLOR };
// 두 일주 케미: 간단 판정 (천간합·지지합·충·오행 관계)
const STEM_HAP = { 甲己: '토', 乙庚: '금', 丙辛: '수', 丁壬: '목', 戊癸: '화' };
const BR_HAP = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'], BR_CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const pair = (a, b) => [a + b, b + a];
export function matchOf(i, j) {
  const A = characters[i], B = characters[j];
  const lines = []; let hap = false, chung = false;
  const sk = pair(A.ganji[0], B.ganji[0]).find(k => STEM_HAP[k]);
  if (sk) { hap = true; lines.push(`${A.stem}과 ${B.stem}은 천간합(${STEM_HAP[sk]})이에요`); }
  if (BR_HAP.some(k => pair(A.ganji[1], B.ganji[1]).includes(k))) { hap = true; lines.push(`${A.branch}와 ${B.branch}는 지지 육합이에요`); }
  if (BR_CHUNG.some(k => pair(A.ganji[1], B.ganji[1]).includes(k))) { chung = true; lines.push(`${A.branch}와 ${B.branch}는 서로 부딪히는 충이에요`); }
  const ea = ST_EL[A.si], eb = ST_EL[B.si], dd = (eb - ea + 5) % 5;
  const el = dd === 0 ? '일간 오행이 같은 닮은꼴이에요' : dd === 1 || dd === 4 ? '일간끼리 서로 살려 주는 상생 관계예요' : '일간끼리 서로 다듬는 상극 관계예요';
  lines.push(el);
  let type, title, text, tip;
  if (hap && chung) [type, title, text, tip] = ['mix', '밀고 당기는 케미', '끌림과 부딪힘이 함께 있는 조합이에요. 가까워지는 속도가 빠른 만큼 생각이 엇갈리는 순간도 또렷해요.', '좋았던 순간과 서운했던 순간을 하나씩만 솔직하게 말해 보세요.'];
  else if (hap) [type, title, text, tip] = ['hap', '찰떡 케미', '전통 명리에서 합은 호흡을 맞추기 쉬운 면으로 읽어요. 함께 있을 때 말이 잘 이어지는 조합이에요.', '둘이 편했던 상황을 하나 떠올려 공통점을 찾아보세요.'];
  else if (chung) [type, title, text, tip] = ['chung', '불꽃 케미', '속도와 기준이 서로 다른 조합이에요. 자극을 주고받으며 서로를 움직이게 해요.', '의견이 엇갈릴 때 각자 필요한 것을 한 문장으로 말해 보세요.'];
  else if (dd === 0) [type, title, text, tip] = ['same', '닮은꼴 케미', '닮은 점이 많아 편하지만 같은 곳에서 함께 막힐 수 있어요.', '서로 다른 역할을 하나씩 나눠 맡아 보세요.'];
  else if (dd === 1 || dd === 4) [type, title, text, tip] = ['gen', '든든한 케미', '한쪽이 다른 쪽을 북돋는 관계예요. 주는 쪽과 받는 쪽이 굳지 않게 서로 살피면 좋아요.', '이번엔 평소 받던 사람이 먼저 챙겨 보세요.'];
  else [type, title, text, tip] = ['ctl', '성장 케미', '서로를 다듬어 주는 관계예요. 잔소리가 아니라 부탁으로 말하면 든든한 조합이에요.', '고쳐 달라는 말 대신 고마웠던 일 하나를 먼저 말해 보세요.'];
  return { type, title, text, tip, lines, a: charAt(i), b: charAt(j) };
}
globalThis.InsangSaju = { tojeongCast, ddiFortune, ddiOfYear, thaiIndex, thaiChart, stemList, readSaju, charPage, allChars, charAt, todayInfo, sipsinOf, matchOf, STEMS_H, BR_H, ELEMENTS, EL_COLOR };
