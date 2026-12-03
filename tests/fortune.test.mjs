import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { thaiIndex, thaiChart, thaiLines } from '../src/thai.js';
import { GENRES } from '../src/taro/genres.js';
import { makeD1 } from './helpers/d1.mjs';

const AI = '타고난 결이 분명한 분이에요. 앞에 서는 일을 두려워하지 않아요.\n\n일에서는 추진력이 힘이 돼요. 다만 서두르지 않는 편이 좋아요.\n\n이번 주에는 하고 싶은 일을 하나만 적어 보세요. 그 한 가지부터 시작해 보세요.';
const mkEnv = (over = {}) => {
  const calls = [];
  return { DB: makeD1(), ASSETS: { fetch: async () => new Response('asset') }, ANTHROPIC_API_KEY: 'k', ASK_SECRET: 'test-secret', PAYMENT_ENABLED: '1',
    PAYAPP_USER_ID: 'shop', PAYAPP_LINK_KEY: 'LK', PAYAPP_LINK_VAL: 'LV', REPORT_TEST_KEY: 'tk', TESTERS: '01011112222', calls,
    __fetch: async (u, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: AI }] }), { status: 200 }); }, ...over };
};
const jar = () => { const c = {}; return { add: res => { for (const s of res.headers.getSetCookie?.() || []) { const [kv] = s.split(';'); const i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); } return res; }, get header() { return Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; '); } }; };
const call = async (env, j, path, { method = 'GET', body } = {}) => j.add(await worker.fetch(new Request('https://insang.pinda.kr' + path, { method, headers: { cookie: j.header, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), env));
const buy = async (env, j, plan = 'b3') => { const o = await (await call(env, j, '/api/order?test=tk', { method: 'POST', body: { plan } })).json(); await call(env, j, `/api/order/${o.id}/mockpay?k=${o.key}`, { method: 'POST' }); };
const tickets = async (env, j) => (await (await call(env, j, '/api/wallet')).json()).tickets;
const ZLINES = ['성별: 남성, 태어난 시: 미시', '오행국: 토오국, 명주: 녹존, 신주: 화성', '명궁 간지: 병술, 신궁이 있는 곳: 복덕궁',
  ...['명궁', '형제궁', '부처궁', '자녀궁', '재백궁', '질액궁', '천이궁', '노복궁', '관록궁', '전택궁', '복덕궁', '부모궁'].map(n => `${n}(병술): 주성 자미(묘)·천부, 보조성 문창`), '사화: 화록 태양(자녀궁)', '지금 대한: 35~44세 재백궁(임오)'];

test('태국 점성술: 요일의 별과 여덟 자리(아침 6시 기준, 수요일 밤은 라후)', () => {
  assert.equal(thaiIndex({ y: 2026, mo: 12, d: 6, h: 12 }).index, 0);                       // 일요일 → 해
  const sun = thaiChart(0);
  assert.deepEqual(sun.seats.map(s => s.planet.ko), ['해', '달', '화성', '수성', '토성', '목성', '라후', '금성']);
  assert.equal(sun.avoid.day, '금요일'); assert.deepEqual(sun.lucky.map(p => p.day), ['화요일', '수요일 낮']);
  // 요일별 깔라끼니(피할 요일): 월→일, 화→월, 수 낮→화, 목→토, 금→수 밤, 토→수 낮, 수 밤→목
  const kal = d => thaiChart(thaiIndex(d).index).avoid.day;
  assert.equal(kal({ y: 2026, mo: 12, d: 7, h: 12 }), '일요일'); assert.equal(kal({ y: 2026, mo: 12, d: 8, h: 12 }), '월요일');
  assert.equal(kal({ y: 2026, mo: 12, d: 9, h: 12 }), '화요일'); assert.equal(kal({ y: 2026, mo: 12, d: 10, h: 12 }), '토요일');
  assert.equal(kal({ y: 2026, mo: 12, d: 11, h: 12 }), '수요일 밤'); assert.equal(kal({ y: 2026, mo: 12, d: 12, h: 12 }), '수요일 낮');
  assert.equal(kal({ y: 2026, mo: 12, d: 9, h: 20 }), '목요일');
  assert.equal(thaiIndex({ y: 2026, mo: 12, d: 9, h: 20 }).index, 6);                       // 수요일 저녁 8시 → 라후
  assert.equal(thaiIndex({ y: 2026, mo: 12, d: 10, h: 3 }).index, 6);                       // 목요일 새벽 3시 → 수요일 밤 → 라후
  assert.equal(thaiIndex({ y: 2026, mo: 12, d: 9, h: 3 }).index, 2);                        // 수요일 새벽 3시 → 화요일 → 화성
  assert.equal(thaiIndex({ y: 2026, mo: 12, d: 9 }).index, 3); assert.ok(thaiIndex({ y: 2026, mo: 12, d: 9 }).notes[0].includes('라후'));
  assert.equal(thaiLines(2).length, 9);
});

test('도사 풀이: 부적 1장으로 열고, 실패하면 되돌리고, 테스터는 부적 없이', async () => {
  const env = mkEnv(), j = jar();
  let r = await call(env, j, '/api/fortune/open', { method: 'POST', body: { kind: 'thai', index: 2, story: '이직이 고민이에요' } });
  assert.equal(r.status, 402);
  await buy(env, j); 
  r = await call(env, j, '/api/fortune/open', { method: 'POST', body: { kind: 'thai', index: 2, story: '이직이 고민이에요' } }); let d = await r.json();
  assert.equal(r.status, 200); assert.equal(d.paragraphs.length, 3); assert.equal(d.tickets, 2);
  const sent = env.calls[0].messages[0].content;
  assert.ok(sent.includes('태어난 요일의 별: 화성') && sent.includes('이직이 고민이에요') && !/\d{4}-\d{2}-\d{2}/.test(sent));
  r = await call(env, j, '/api/fortune/open', { method: 'POST', body: { kind: 'ziwei', lines: ZLINES } }); d = await r.json();
  assert.equal(r.status, 200); assert.equal(d.tickets, 1); assert.ok(env.calls[1].messages[0].content.includes('(적지 않음)'));
  const ok = env.__fetch; env.__fetch = async () => new Response('x', { status: 500 });
  assert.equal((await call(env, j, '/api/fortune/open', { method: 'POST', body: { kind: 'thai', index: 0 } })).status, 502);
  env.__fetch = ok; assert.equal(await tickets(env, j), 1);
  const t = jar(); await call(env, t, '/api/tester', { method: 'POST', body: { phone: '010-1111-2222' } });
  d = await (await call(env, t, '/api/fortune/open', { method: 'POST', body: { kind: 'thai', index: 5 } })).json(); assert.equal(d.paid, false); assert.ok(d.paragraphs);
});

test('잘못된 입력은 거절하고 위기 문장은 열지 않는다', async () => {
  const env = mkEnv(), j = jar(); await buy(env, j, 'b1');
  for (const body of [{ kind: 'x' }, { kind: 'thai', index: 9 }, { kind: 'thai', index: '2' }, { kind: 'ziwei', lines: ['짧음'] }, { kind: 'ziwei', lines: [...ZLINES.slice(0, 16), '<script>alert(1)</script>'] }, { kind: 'ziwei', lines: [...ZLINES.slice(0, 16), '1990-05-15 생'] .map((s, i) => i === 16 ? 'x'.repeat(200) : s) }])
    assert.equal((await call(env, j, '/api/fortune/open', { method: 'POST', body })).status, 400);
  const c = await (await call(env, j, '/api/fortune/open', { method: 'POST', body: { kind: 'thai', index: 1, story: '죽고 싶어요' } })).json();
  assert.equal(c.care, true); assert.equal(await tickets(env, j), 1); assert.equal(env.calls.length, 0);
});

test('더한 타로 장르(인간관계·내 마음)도 부적 1장으로 상세 풀이가 열린다', async () => {
  assert.deepEqual(GENRES.filter(g => ['relation', 'mind'].includes(g.id)).map(g => [g.id, g.spread.length, g.planId]), [['relation', 3, 't3'], ['mind', 3, 't3']]);
  const env = mkEnv(), j = jar(); await buy(env, j, 'b3');
  for (const genre of ['relation', 'mind']) {
    const d = await (await call(env, j, '/api/tarot/open', { method: 'POST', body: { genre, question: '요즘 마음이 불안해요', picks: [{ id: 'm00-fool', reversed: false }, { id: 'cups-01', reversed: true }, { id: 'cups-14', reversed: false }] } })).json();
    assert.equal(d.chapters.length, 5); assert.ok(d.chapters[0].paragraphs.length >= 6); assert.ok(!JSON.stringify(d.chapters).includes('undefined'));
  }
  assert.equal(await tickets(env, j), 1);
});

test('토정비결: 괘 이름과 총운 앞부분은 무료, 열두 달 풀이는 부적 1장', async () => {
  const env = mkEnv(), j = jar();
  let r = await call(env, j, '/api/tojeong/free?code=163'); const f = await r.json();
  assert.equal(r.status, 200); assert.ok(f.name && f.summary && f.head.length >= 200); assert.equal(f.parts.upper.n, 1); assert.equal(f.total, undefined); assert.equal(f.months, undefined);
  assert.equal((await call(env, j, '/api/tojeong/free?code=999')).status, 400);
  assert.equal((await call(env, j, '/api/tojeong/open', { method: 'POST', body: { code: '163', year: 2027 } })).status, 402);
  await buy(env, j, 'b1');
  r = await call(env, j, '/api/tojeong/open', { method: 'POST', body: { code: '163', year: 2027 } }); const d = await r.json();
  assert.equal(r.status, 200); assert.equal(d.months.length, 12); assert.ok(d.months.every(m => m.length > 50)); assert.ok(d.total.length >= 2); assert.equal(d.tickets, 0);
  assert.ok(d.total.join(' ').startsWith(f.head.slice(0, 40)));
  for (const body of [{ code: '163', year: 2030 }, { code: '169', year: 2027 }, { code: 'abc', year: 2027 }]) assert.equal((await call(env, j, '/api/tojeong/open', { method: 'POST', body })).status, 400);
  const t = jar(); await call(env, t, '/api/tester', { method: 'POST', body: { phone: '010-1111-2222' } });
  assert.equal((await (await call(env, t, '/api/tojeong/open', { method: 'POST', body: { code: '111', year: 2026 } })).json()).paid, false);
});
