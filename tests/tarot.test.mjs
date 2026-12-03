import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { makeD1 } from './helpers/d1.mjs';

const AI = '지금은 마음을 먼저 살피는 흐름이에요. 서두르지 않아도 괜찮아요.\n\n카드가 같은 방향을 가리키고 있어요. 작은 표현부터 시작해 보세요.\n\n이번 주에 한 번만 먼저 연락해 보세요. 그 한 걸음이면 충분해요.';
const mkEnv = (over = {}) => {
  const calls = [];
  return { DB: makeD1(), ASSETS: { fetch: async () => new Response('asset') }, ANTHROPIC_API_KEY: 'k', ASK_SECRET: 'test-secret', PAYMENT_ENABLED: '1',
    PAYAPP_USER_ID: 'shop', PAYAPP_LINK_KEY: 'LK', PAYAPP_LINK_VAL: 'LV', REPORT_TEST_KEY: 'tk', TESTERS: '01011112222', calls,
    __fetch: async (u, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: AI }] }), { status: 200 }); }, ...over };
};
const jar = () => { const c = {}; return { add: res => { for (const s of res.headers.getSetCookie?.() || []) { const [kv] = s.split(';'); const i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); } return res; }, get header() { return Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; '); } }; };
const call = async (env, j, path, { method = 'GET', body } = {}) => j.add(await worker.fetch(new Request('https://insang.pinda.kr' + path, { method, headers: { cookie: j.header, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), env));
const buy = async (env, j, plan = 'b3') => { const o = await (await call(env, j, '/api/order?test=tk', { method: 'POST', body: { plan } })).json(); await call(env, j, `/api/order/${o.id}/mockpay?k=${o.key}`, { method: 'POST' }); };
const LOVE = { genre: 'love', question: '그 사람 마음이 궁금해요', picks: [{ id: 'm00-fool', reversed: false }, { id: 'cups-01', reversed: true }, { id: 'cups-14', reversed: false }] };
const tickets = async (env, j) => (await (await call(env, j, '/api/wallet')).json()).tickets;

test('오늘의 타로·예/아니오 상세 풀이는 부적 없이 열린다', async () => {
  const env = mkEnv(), j = jar();
  const r = await call(env, j, '/api/tarot/open', { method: 'POST', body: { genre: 'today', picks: [{ id: 'm17-star', reversed: false }] } }); const d = await r.json();
  assert.equal(r.status, 200); assert.equal(d.free, true); assert.deepEqual(d.chapters.map(c => c.id), ['cards', 'flow', 'timing', 'caution', 'summary']);
  assert.equal(env.calls.length, 0);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM readings').get().n, 0);
});

test('연애 타로 상세 풀이: 부적이 없으면 402, 있으면 1장 쓰고 열리며 다시 볼 때는 안 쓴다', async () => {
  const env = mkEnv(), j = jar();
  let r = await call(env, j, '/api/tarot/open', { method: 'POST', body: LOVE }); assert.equal(r.status, 402); assert.equal((await r.json()).error, 'need_ticket');
  await buy(env, j); assert.equal(await tickets(env, j), 3);
  r = await call(env, j, '/api/tarot/open', { method: 'POST', body: LOVE }); const d = await r.json();
  assert.equal(r.status, 200); assert.equal(d.paid, true); assert.equal(d.tickets, 2);
  assert.equal(d.chapters.find(c => c.id === 'summary').title, '도사 총평');
  assert.deepEqual(d.chapters.find(c => c.id === 'summary').paragraphs, AI.split('\n\n'));
  assert.ok(d.chapters.find(c => c.id === 'cards').paragraphs.length >= 6);
  assert.ok(!JSON.stringify(d.chapters).includes('선생님'));
  // 같은 카드로 다시 눌러도 한 장만
  const again = await (await call(env, j, '/api/tarot/open', { method: 'POST', body: LOVE })).json();
  assert.equal(again.id, d.id); assert.equal(again.again, true); assert.equal(await tickets(env, j), 2); assert.equal(env.calls.length, 1);
  // 열쇠로 다시 보기(쿠키 없이도), 틀린 열쇠는 404
  const re = await call(env, jar(), `/api/tarot/reading?id=${d.id}&k=${d.key}`); assert.equal(re.status, 200);
  assert.deepEqual((await re.json()).chapters, d.chapters);
  assert.equal((await call(env, jar(), `/api/tarot/reading?id=${d.id}&k=AAAAAAAAAAAAAAAA`)).status, 404);
  // 다른 카드는 새로 한 장
  const other = { ...LOVE, picks: [{ id: 'm01-magician', reversed: false }, { id: 'cups-02', reversed: false }, { id: 'cups-03', reversed: false }] };
  assert.equal((await (await call(env, j, '/api/tarot/open', { method: 'POST', body: other })).json()).tickets, 1);
});

test('AI 총평이 규칙에 어긋나거나 실패하면 규칙 총평으로 열고, 그래도 부적은 1장만 쓴다', async () => {
  const env = mkEnv({ __fetch: async () => new Response('x', { status: 500 }) }), j = jar();
  await buy(env, j, 'b1');
  const d = await (await call(env, j, '/api/tarot/open', { method: 'POST', body: LOVE })).json();
  assert.ok(d.chapters.find(c => c.id === 'summary').paragraphs.length >= 3); assert.equal(d.tickets, 0);
});

test('테스터는 부적 없이 열고, 위기 문장은 열지 않고 109를 안내한다', async () => {
  const env = mkEnv(), j = jar();
  await call(env, j, '/api/tester', { method: 'POST', body: { phone: '010-1111-2222' } });
  const d = await (await call(env, j, '/api/tarot/open', { method: 'POST', body: LOVE })).json();
  assert.ok(d.id); assert.equal(d.paid, false);
  const j2 = jar(); await buy(env, j2, 'b1');
  const c = await (await call(env, j2, '/api/tarot/open', { method: 'POST', body: { ...LOVE, question: '다 끝내고 죽고 싶어요' } })).json();
  assert.equal(c.care, true); assert.ok(c.message.includes('109')); assert.equal(await tickets(env, j2), 1);
});

test('잘못된 카드·장르는 거절하고, 공개 카드 파일에는 장르별 상세 문장이 없다', async () => {
  const env = mkEnv(), j = jar();
  for (const body of [{ genre: 'nope', picks: [] }, { genre: 'love', picks: LOVE.picks.slice(0, 2) }, { genre: 'love', picks: [LOVE.picks[0], LOVE.picks[0], LOVE.picks[1]] }, { genre: 'love', picks: [{ id: 'x' }, { id: 'y' }, { id: 'z' }] }])
    assert.equal((await call(env, j, '/api/tarot/open', { method: 'POST', body })).status, 400);
  const pub = JSON.parse(readFileSync(new URL('../public/data/cards.json', import.meta.url), 'utf8'));
  const side = pub.cards['m17-star'].upright;
  assert.deepEqual(Object.keys(side.love), ['line']); assert.ok(side.general.detail.length); assert.ok(side.keywords.length);
});
