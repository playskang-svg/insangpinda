import test from 'node:test';
import assert from 'node:assert/strict';
import { handleAsk, handleTester } from '../src/worker.js';
import { ASK_LIMIT } from '../src/brand.js';

const kv = () => { const m = new Map(); return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, m }; };
const mkEnv = (over = {}) => {
  const calls = [];
  return { ANTHROPIC_API_KEY: 'test-key', ASK_SECRET: 's3cret', ASK_KV: kv(), calls,
    __fetch: async (url, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: '**첫 문단**이에요.\n\n- 둘째 문단이에요.' }] }), { status: 200 }); }, ...over };
};
const post = (body, cookie) => new Request('http://x/api/ask', { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const cookieOf = res => (res.headers.get('set-cookie') || '').split(';')[0];
const Q = { topic: 'career', question: '이직해도 될까요? 고민이에요', saju: { today: '辛亥', pillars: ['庚午', '辛巳', '庚辰', '癸未'], elements: [0, 2, 2, 3, 1], daeun: '丁丑', gender: '남성' } };

test('무료 질문은 통틀어 두 번까지만 답하고 세 번째는 막는다(쿠키에 날짜가 없어 다음 날도 그대로)', async () => {
  const env = mkEnv();
  let r = await handleAsk(post(Q), env); let j = await r.json();
  assert.equal(r.status, 200); assert.equal(j.left, ASK_LIMIT - 1); assert.deepEqual(j.paragraphs, ['첫 문단이에요.', '둘째 문단이에요.']);
  let c = cookieOf(r);
  r = await handleAsk(post(Q, c), env); j = await r.json(); assert.equal(j.left, 0); c = cookieOf(r);
  r = await handleAsk(post(Q, c), env); assert.equal(r.status, 402); assert.equal((await r.json()).error, 'need_ticket');   // 무료를 다 쓰면 부적이 필요하다
  assert.equal(env.calls.length, 2);
  const g = await (await handleAsk(new Request('http://x/api/ask', { headers: { cookie: c } }), env)).json();
  assert.equal(g.left, 0);
  assert.match(c, /^askn=2\./); assert.ok(!/\d{4}-\d{2}-\d{2}/.test(c));
});

test('쿠키 횟수를 고치면 서명이 틀려 0회로 본다(대신 IP 상한이 막는다)', async () => {
  const env = mkEnv();
  const c = cookieOf(await handleAsk(post(Q), env));
  const forged = c.replace(/=1\./, '=0.');
  const g = await (await handleAsk(new Request('http://x/api/ask', { headers: { cookie: forged } }), env)).json();
  assert.equal(g.left, ASK_LIMIT);
  for (let i = 0; i < 25; i++) await handleAsk(post(Q), env);
  assert.equal(env.calls.length, 20);   // IP 하루 상한
});

test('명식 글자와 고민만 AI 로 보낸다', async () => {
  const env = mkEnv();
  await handleAsk(post({ ...Q, saju: { ...Q.saju, name: '홍길동', birth: '1990-05-15', pillars: ['庚午', '<script>', '庚辰'] } }), env);
  const sent = JSON.stringify(env.calls[0]);
  assert.ok(!sent.includes('홍길동') && !sent.includes('1990') && !sent.includes('script'));
  assert.ok(sent.includes('명식] 없음'));   // 기둥 하나라도 이상하면 명식 전체를 버린다
  await handleAsk(post(Q), mkEnv2());
  function mkEnv2() { return env; }
  assert.ok(JSON.stringify(env.calls[1]).includes('일주 庚辰(경진)'));
});

test('위기 문장은 AI 를 부르지 않고 109 를 안내하며 횟수를 쓰지 않는다', async () => {
  const env = mkEnv();
  const r = await handleAsk(post({ topic: 'life', question: '너무 힘들어서 죽고 싶어요' }), env); const j = await r.json();
  assert.equal(j.care, true); assert.ok(j.paragraphs[0].includes('109')); assert.equal(env.calls.length, 0); assert.equal(j.left, ASK_LIMIT);
});

test('AI 실패는 횟수에서 빼지 않고, 키가 없으면 503', async () => {
  const env = mkEnv({ __fetch: async () => new Response('x', { status: 500 }) });
  const r = await handleAsk(post(Q), env); assert.equal(r.status, 502); assert.equal(r.headers.get('set-cookie'), null);
  assert.equal((await handleAsk(post(Q), mkEnv({ ANTHROPIC_API_KEY: '' }))).status, 503);
  assert.equal((await handleAsk(post({ topic: 'love', question: '음' }), mkEnv())).status, 400);
});

test('테스터는 번호 인증 뒤 횟수 제한 없이 묻는다', async () => {
  const env = mkEnv({ TESTERS: '010-1111-2222, 01033334444' });
  const tp = phone => new Request('http://x/api/tester', { method: 'POST', body: JSON.stringify({ phone }) });
  assert.equal((await handleTester(tp('010-9999-0000'), env)).status, 403);
  const ok = await handleTester(tp('010 1111 2222'), env); assert.equal(ok.status, 200);
  const c = cookieOf(ok);
  for (let i = 0; i < 5; i++) { const r = await handleAsk(post(Q, c), env); const j = await r.json(); assert.equal(r.status, 200); assert.equal(j.tester, true); }
  assert.equal(env.calls.length, 5);
  // 명단에서 빠지면 쿠키가 있어도 일반 손님
  env.TESTERS = '01033334444';
  assert.equal((await (await handleAsk(new Request('http://x/api/ask', { headers: { cookie: c } }), env)).json()).tester, false);
  // 틀린 번호 10번이면 그날은 막는다
  for (let i = 0; i < 10; i++) await handleTester(tp('0100000000' + (i % 10)), env);
  assert.equal((await handleTester(tp('01033334444'), env)).status, 429);
});
