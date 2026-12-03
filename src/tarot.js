// 타로 상세 풀이 열기. 카드 뽑기와 한 줄 풀이는 화면에서 무료로 하고, 상세 풀이(카드별·흐름·시기·조심할 점·도사 총평)는
// 서버가 만든다. 오늘의 타로·예/아니오는 무료, 나머지 장르는 부적 1장. 한 번 연 풀이는 readings 에 남아 다시 볼 때 부적을 쓰지 않는다.
import crypto from 'node:crypto';
import { json } from './http.js';
import { cardById } from './taro/cards.js';
import { genreById } from './taro/genres.js';
import { paidReading } from './taro/build.js';
import { aiSummary } from './taro/summary.js';
import { crisis } from './taro/worry.js';
import { CARE } from './taro/frames.js';
import CARD_LIB from './taro/cards.gen.js';
import { walletStore, walletFromCookie } from './wallet.js';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const newId = () => 'R' + Array.from(crypto.randomBytes(21), x => ABC[x % ABC.length]).join('');
const RID = /^R[A-Za-z0-9]{21}$/;
const keyOf = (secret, id) => crypto.createHmac('sha256', String(secret)).update('insang-reading:' + id).digest('base64url').slice(0, 16);
function keyOk(secret, id, k) {
  if (!secret) return false;
  const good = Buffer.from(keyOf(secret, id)), got = Buffer.from(String(k || ''));
  return got.length === good.length && crypto.timingSafeEqual(got, good);
}

export const isFreeGenre = g => !g.planId;   // 오늘의 타로, 예/아니오
const TITLES = { cards: '카드별 풀이', flow: '전체 흐름', timing: '언제, 무엇을', caution: '조심할 점', summary: '도사 총평' };

// 화면에 주는 장: 표지·맺음(선생님 이름이 들어가는 장)은 빼고 다섯 장만
function chapters(args, ai) {
  const paid = paidReading(CARD_LIB, args);
  return paid.chapters.filter(c => TITLES[c.id]).map(c => ({ id: c.id, title: TITLES[c.id], paragraphs: c.id === 'summary' && ai ? ai : c.paragraphs }));
}

function cleanPicks(g, picks) {
  if (!Array.isArray(picks) || picks.length !== g.spread.length) return null;
  const out = picks.map(p => (p && typeof p.id === 'string' && cardById(p.id) ? { id: p.id, reversed: !!p.reversed } : null));
  return out.every(Boolean) && new Set(out.map(p => p.id)).size === out.length ? out : null;
}

export async function handleTarot(req, url, c, env, tester) {
  const p = url.pathname, m = req.method, db = env.DB;
  const noStore = { 'cache-control': 'no-store' };

  if (m === 'POST' && p === '/api/tarot/open') {
    let body; try { body = JSON.parse((await req.text()).slice(0, 6000)); } catch { return json({ error: 'bad_json' }, 400); }
    const g = genreById(body?.genre); if (!g) return json({ error: 'bad_genre' }, 400);
    const picks = cleanPicks(g, body.picks); if (!picks) return json({ error: 'bad_picks' }, 400);
    const question = [...String(body.question || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim()].slice(0, 300).join('');
    const args = { genre: g.id, picks, question };
    // 스스로를 해치려는 말: 풀이를 열지 않고 돌봄 문장을 보인다(부적 차감 없음)
    if (crisis(question)) return json({ care: true, message: CARE }, 200, noStore);
    if (isFreeGenre(g)) return json({ free: true, chapters: chapters(args) }, 200, noStore);

    if (!db || !c.secret) return json({ error: '잠시 준비하고 있어요.' }, 503);
    const wid = walletFromCookie(c.secret, req), w = walletStore(db), now = new Date().toISOString();
    const picksJson = JSON.stringify(picks);
    // 같은 지갑이 같은 카드로 방금(10분 안) 연 풀이가 있으면 그 풀이를 다시 준다: 두 번 눌러도 한 장만 쓴다
    if (wid) {
      const same = await db.prepare('SELECT * FROM readings WHERE wallet_id = ? AND genre = ? AND picks = ? AND created_at > ? ORDER BY created_at DESC').bind(wid, g.id, picksJson, new Date(Date.now() - 600e3).toISOString()).first();
      if (same) return json({ id: same.id, key: keyOf(c.secret, same.id), chapters: chapters({ genre: g.id, picks, question: same.question || '' }, JSON.parse(same.data).ai), tickets: await w.balance(wid, now), again: true }, 200, noStore);
    }
    const id = newId(); let spent = null;
    if (!tester) {
      spent = wid ? `tarot:${id}` : null;
      if (!spent || !(await w.spend(wid, spent, now))) return json({ error: 'need_ticket', tickets: 0 }, 402, noStore);
    }
    try {
      const ai = env.ANTHROPIC_API_KEY ? await aiSummary(env, CARD_LIB, args, { fetchFn: env.__fetch || fetch }) : { source: 'rule' };
      const aiParas = ai.source === 'ai' ? ai.paragraphs : null;
      if (ai.source !== 'ai' && ai.error) console.error('[tarot] summary fallback:', ai.error);
      await db.prepare('INSERT INTO readings (id, wallet_id, genre, picks, question, created_at, data) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(id, wid || null, g.id, picksJson, question, now, JSON.stringify({ ai: aiParas, tester: !!tester })).run();
      // 보관 기간(365일)이 지난 풀이는 지운다
      await db.prepare('DELETE FROM readings WHERE created_at < ?').bind(new Date(Date.now() - 365 * 86400e3).toISOString()).run();
      return json({ id, key: keyOf(c.secret, id), chapters: chapters(args, aiParas), tickets: wid ? await w.balance(wid, now) : 0, paid: !!spent }, 200, noStore);
    } catch (e) {
      console.error('[tarot] open', e?.message);
      if (spent) await w.unspend(spent);   // 풀이를 못 만들었으면 부적을 되돌린다
      return json({ error: '풀이를 열지 못했어요. 부적은 쓰이지 않았어요.' }, 500);
    }
  }

  // 이미 연 풀이 다시 보기: 열쇠가 맞으면 부적 없이
  if (m === 'GET' && p === '/api/tarot/reading') {
    const id = url.searchParams.get('id') || '';
    const row = db && RID.test(id) && keyOk(c.secret, id, url.searchParams.get('k')) ? await db.prepare('SELECT * FROM readings WHERE id = ?').bind(id).first() : null;
    if (!row) return json({ error: 'not found' }, 404);
    const picks = JSON.parse(row.picks);
    return json({ id: row.id, genre: row.genre, picks, question: row.question || '', chapters: chapters({ genre: row.genre, picks, question: row.question || '' }, JSON.parse(row.data).ai) }, 200, noStore);
  }
  return null;
}
