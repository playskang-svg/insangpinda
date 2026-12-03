// 토정비결 괘 풀이. 괘 번호(상·중·하괘)는 화면이 기기에서 계산해 보내고(생일은 받지 않는다), 글은 서버만 가진다.
// 무료: 괘 이름·한 줄 풀이·열쇠말·총운 앞부분. 부적 1장: 총운 전체, 열두 달 풀이, 좋은 일과 조심할 일.
import { json } from './http.js';
import DATA from './tojeong/data.gen.js';
import { describeCode, isCode } from './tojeong/codes.js';
import { walletStore, walletFromCookie } from './wallet.js';

let parsed = null;
const data = () => (parsed ||= JSON.parse(DATA.json));
export const TJ_YEARS = [2026, 2027];

// 무료로 보여 주는 총운 앞부분: 문장 단위로 전체의 40%쯤(최소 220자)
function headOf(total, ratio = 0.4, min = 220) {
  const flat = String(total || '').replace(/\s*\n+\s*/g, ' '), want = Math.max(min, flat.length * ratio);
  let out = '';
  for (const s of flat.replace(/([.!?])\s+/g, '$1\n').split('\n')) { if (out.length >= want) break; out += (out ? ' ' : '') + s; }
  return out;
}

export async function handleTojeong(req, url, c, env, tester) {
  const p = url.pathname, m = req.method, noStore = { 'cache-control': 'no-store' };
  if (m === 'GET' && p === '/api/tojeong/free') {
    const code = url.searchParams.get('code') || '';
    const g = isCode(code) ? data().gwae[code] : null;
    if (!g) return json({ error: 'bad_code' }, 400);
    return json({ code, parts: describeCode(code), name: g.name, summary: g.summary, keywords: g.keywords || [], head: headOf(g.total) }, 200, { 'cache-control': 'public, max-age=3600' });
  }
  if (m === 'POST' && p === '/api/tojeong/open') {
    let body; try { body = JSON.parse((await req.text()).slice(0, 500)); } catch { return json({ error: 'bad_json' }, 400); }
    const code = String(body?.code || ''), year = Number(body?.year);
    const g = isCode(code) ? data().gwae[code] : null;
    if (!g || !TJ_YEARS.includes(year)) return json({ error: 'bad_code' }, 400);
    const db = env.DB, wid = db && c.secret ? walletFromCookie(c.secret, req) : null, w = wid ? walletStore(db) : null, now = new Date().toISOString();
    let spent = null;
    if (!tester) {
      spent = w ? `tojeong:${crypto.randomUUID()}` : null;
      if (!spent || !(await w.spend(wid, spent, now))) return json({ error: 'need_ticket', tickets: 0 }, 402, noStore);
    }
    return json({
      code, year, name: g.name, total: String(g.total || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean),
      months: Array.from({ length: 12 }, (_, i) => g.months?.[String(i + 1)] || ''), good: g.good || [], care: g.care || [],
      tickets: w ? await w.balance(wid, now) : 0, paid: !!spent,
    }, 200, noStore);
  }
  return null;
}
