// 자미두수 화면용 묶음(iztro 포함). 자미두수 화면을 열 때만 불러온다. 계산은 기기에서 하고 생일은 서버로 보내지 않는다.
import { buildZiwei } from './engine/ziwei.js';

const starText = s => s.ko + (s.bright ? `(${s.bright})` : '');
export function build(b, gender) {
  const r = buildZiwei({ y: b.y, mo: b.mo, d: b.d, h: b.h, mi: b.mi || 0 }, { gender: gender === '남성' ? 'M' : gender === '여성' ? 'F' : null, targetYear: new Date().getFullYear() });
  if (!r?.ok) return r;
  const year = new Date().getFullYear();
  const dae = r.daehan?.list?.find(x => year >= x.startYear && year <= x.endYear) || null;
  const palaces = r.palaces.map(p => ({
    name: p.name, label: p.label, ko: p.ko, ganzhi: p.ganzhi, isMing: p.isMing, isShen: p.isShen, empty: p.empty,
    major: (p.major || []).map(s => ({ ko: s.ko, bright: s.bright || '', hua: s.hua || '' })),
    minor: (p.minor || []).map(s => ({ ko: s.ko, hua: s.hua || '' })),
    borrowed: (p.borrowed || []).map(s => (typeof s === 'string' ? s : s.ko)).filter(Boolean),
    daehan: p.daehan || null, now: !!(dae && dae.palace === p.name),
  }));
  const hua = ['록', '권', '과', '기'].map(k => (r.hua?.[k] ? { k, star: r.hua[k].star, palace: r.hua[k].palace } : null)).filter(Boolean);
  // AI 에 보내는 사실 줄(생년월일 없음)
  const lines = [
    `성별: ${gender || '모름'}, 태어난 시: ${r.hour.ko}`,
    `오행국: ${r.fiveElements.ko}, 명주: ${r.mingZhu.ko}, 신주: ${r.shenZhu.ko}`,
    `명궁 간지: ${r.ming.ko}, 신궁이 있는 곳: ${r.shen.palace}궁`,
    ...palaces.map(p => `${p.label}(${p.ko}): 주성 ${p.major.map(starText).join('·') || '없음'}${p.borrowed.length ? `, 빌려 보는 별 ${p.borrowed.join('·')}` : ''}${p.minor.length ? `, 보조성 ${p.minor.map(s => s.ko).join('·')}` : ''}`),
    hua.length ? `사화: ${hua.map(h => `화${h.k} ${h.star}(${h.palace}궁)`).join(', ')}` : null,
    dae ? `지금 대한: ${dae.from}~${dae.to}세 ${dae.palace}궁(${dae.ko})` : null,
  ].filter(Boolean).map(s => s.replace(/[^가-힣0-9A-Za-z()\[\]·:,~\-\s]/g, ''));
  return { ok: true, lunar: r.lunar.text, hour: r.hour.ko, five: r.fiveElements.ko, mingZhu: r.mingZhu.ko, shenZhu: r.shenZhu.ko, ming: r.ming.ko, shenPalace: r.shen.palace, palaces, hua, dae, lines, notes: r.notes || [] };
}
globalThis.InsangZiwei = { build };
