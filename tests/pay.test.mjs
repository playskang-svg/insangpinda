import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { handleAsk, handleTester } from '../src/worker.js';
import { ASK_LIMIT } from '../src/brand.js';
import { PLANS, planView } from '../src/brand.js';
import { makeD1 } from './helpers/d1.mjs';

const mkEnv = (over = {}) => {
  const calls = [];
  return { DB: makeD1(), ASSETS: { fetch: async () => new Response('asset') }, ANTHROPIC_API_KEY: 'k', ASK_SECRET: 'test-secret', PAYMENT_ENABLED: '1',
    PAYAPP_USER_ID: 'shop', PAYAPP_LINK_KEY: 'LK', PAYAPP_LINK_VAL: 'LV', REPORT_TEST_KEY: 'tk', TESTERS: '01011112222', calls,
    __fetch: async (u, init) => { calls.push(1); return new Response(JSON.stringify({ content: [{ type: 'text', text: '답이에요.' }] }), { status: 200 }); }, ...over };
};
const jar = () => { const c = {}; return { add: res => { for (const s of res.headers.getSetCookie?.() || []) { const [kv] = s.split(';'); const i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); } return res; }, get header() { return Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; '); } }; };
const call = async (env, j, path, { method = 'GET', body, form } = {}) => j.add(await worker.fetch(new Request('https://insang.pinda.kr' + path, {
  method, headers: { cookie: j.header, ...(body ? { 'content-type': 'application/json' } : {}), ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
  body: body ? JSON.stringify(body) : form ? new URLSearchParams(form).toString() : undefined }), env));
const feedback = (env, j, o, over = {}) => call(env, j, '/api/pay/feedback', { method: 'POST', form: { userid: 'shop', linkkey: 'LK', linkval: 'LV', var1: o.id, var2: o.key, price: o.pay.price, pay_state: '4', mul_no: 'M1', pay_type: '1', ...over } });
const Q = { topic: 'love', question: '연애운이 궁금해요. 알려 주세요' };
const useFree = async (env, j) => { for (let i = 0; i < ASK_LIMIT; i++) assert.equal((await call(env, j, '/api/ask', { method: 'POST', body: Q })).status, 200); };

test('가격은 브라키오보다 10원씩 싸다', () => {
  assert.deepEqual(PLANS.map(p => [p.tickets, p.price]), [[1, 680], [3, 1980], [8, 2980], [10, 4980], [20, 5980]]);
  assert.equal(planView(PLANS[2]).per, 373); assert.equal(planView(PLANS[0]).off, 0);
});

test('구매 → 결제 통보 → 부적 적립(한 번만) → 무료 2회 뒤 부적으로 질문', async () => {
  const env = mkEnv(), j = jar();
  let r = await call(env, j, '/api/order', { method: 'POST', body: { plan: 'b3' } }); const o = await r.json();
  assert.equal(r.status, 201); assert.equal(o.pay.price, '1980'); assert.equal(o.pay.userid, 'shop'); assert.equal(o.pay.feedbackurl, 'https://insang.pinda.kr/api/pay/feedback');
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 0);
  assert.equal(await (await feedback(env, jar(), o)).text(), 'SUCCESS');
  assert.equal(await (await feedback(env, jar(), o)).text(), 'SUCCESS');   // 통보가 또 와도
  let w = await (await call(env, j, '/api/wallet')).json(); assert.equal(w.tickets, 3); assert.equal(w.first, false);
  assert.equal((await (await call(env, j, `/api/order/status?id=${o.id}&k=${o.key}`)).json()).state, 'paid');

  await useFree(env, j);
  r = await call(env, j, '/api/ask', { method: 'POST', body: Q }); let a = await r.json();
  assert.equal(r.status, 200); assert.equal(a.paid, true); assert.equal(a.tickets, 2);
  // AI 실패면 부적을 되돌린다
  const ok = env.__fetch; env.__fetch = async () => new Response('x', { status: 500 });
  assert.equal((await call(env, j, '/api/ask', { method: 'POST', body: Q })).status, 502);
  env.__fetch = ok; assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 2);
  await call(env, j, '/api/ask', { method: 'POST', body: Q }); await call(env, j, '/api/ask', { method: 'POST', body: Q });
  r = await call(env, j, '/api/ask', { method: 'POST', body: Q }); assert.equal(r.status, 402); assert.equal((await r.json()).error, 'need_ticket');
});

test('위조 통보는 거절한다: 연동값·금액·서명', async () => {
  const env = mkEnv(), j = jar();
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'b1' } })).json();
  for (const bad of [{ linkval: 'x' }, { linkkey: 'x' }, { userid: 'x' }, { price: '10' }, { var2: 'AAAAAAAAAAAAAAAA' }, { var1: 'T' + 'a'.repeat(21) }])
    assert.equal(await (await feedback(env, jar(), o, bad)).text(), 'FAIL');
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 0);
  const noCfg = mkEnv({ PAYAPP_LINK_VAL: '' }), j2 = jar();
  const o2 = await (await call(noCfg, j2, '/api/order', { method: 'POST', body: { plan: 'b1' } })).json();
  assert.equal(await (await feedback(noCfg, jar(), o2, { linkval: '' })).text(), 'FAIL');
});

test('결제 뒤 취소(환불) 통보가 오면 부적을 회수한다', async () => {
  const env = mkEnv(), j = jar();
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'b10' } })).json();
  await feedback(env, jar(), o);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 10);
  assert.equal(await (await feedback(env, jar(), o, { pay_state: '9' })).text(), 'SUCCESS');
  assert.equal(await (await feedback(env, jar(), o, { pay_state: '9' })).text(), 'SUCCESS');
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 0);
  assert.equal((await (await call(env, j, `/api/order/status?id=${o.id}&k=${o.key}`)).json()).state, 'canceled');
});

test('첫 구매 혜택은 한 번만, 결제 전 같은 상품 주문은 다시 쓴다', async () => {
  const env = mkEnv(), j = jar();
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'first' } })).json();
  const again = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'first' } })).json();
  assert.equal(again.id, o.id);
  await feedback(env, jar(), o);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 8);
  assert.equal((await call(env, j, '/api/order', { method: 'POST', body: { plan: 'first' } })).status, 409);
  assert.equal((await call(env, j, '/api/order', { method: 'POST', body: { plan: 'nope' } })).status, 400);
});

test('결제 스위치가 꺼져 있으면 일반 손님은 준비 중, 테스터는 가짜 결제로 부적을 받는다', async () => {
  const env = mkEnv({ PAYMENT_ENABLED: '0' }), j = jar();
  assert.equal((await call(env, j, '/api/order', { method: 'POST', body: { plan: 'b1' } })).status, 503);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).payOn, false);
  await call(env, j, '/api/tester', { method: 'POST', body: { phone: '010-1111-2222' } });
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'pass7' } })).json();
  assert.equal(o.test, true); assert.equal(o.pay, undefined);
  assert.equal((await call(env, jar(), `/api/order/${o.id}/mockpay?k=bad`, { method: 'POST' })).status, 404);
  assert.equal((await call(env, j, `/api/order/${o.id}/mockpay?k=${o.key}`, { method: 'POST' })).status, 200);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 20);
  // 진짜 주문은 가짜 결제가 안 된다
  const real = mkEnv(), j2 = jar(); const o2 = await (await call(real, j2, '/api/order', { method: 'POST', body: { plan: 'b1' } })).json();
  assert.equal((await call(real, j2, `/api/order/${o2.id}/mockpay?k=${o2.key}`, { method: 'POST' })).status, 404);
});

test('유효기간이 지난 부적은 쓸 수 없다(7일 이용권)', async () => {
  const env = mkEnv(), j = jar();
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'pass7' } })).json();
  await feedback(env, jar(), o);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 20);
  env.DB.raw.exec(`UPDATE ledger SET expires_at = '2020-01-01T00:00:00.000Z' WHERE reason = 'buy'`);
  assert.equal((await (await call(env, j, '/api/wallet')).json()).tickets, 0);
  await useFree(env, j);
  assert.equal((await call(env, j, '/api/ask', { method: 'POST', body: Q })).status, 402);
});

test('쿠키를 잃어도 주문 열쇠로 지갑을 되찾고, 결제창 복귀 주소는 앱 화면으로 넘긴다', async () => {
  const env = mkEnv(), j = jar();
  const o = await (await call(env, j, '/api/order', { method: 'POST', body: { plan: 'b3' } })).json();
  await feedback(env, jar(), o);
  const fresh = jar();
  assert.equal((await (await call(env, fresh, '/api/wallet')).json()).tickets, 0);
  await call(env, fresh, `/api/order/status?id=${o.id}&k=${o.key}`);
  assert.equal((await (await call(env, fresh, '/api/wallet')).json()).tickets, 3);
  const back = await call(env, jar(), `/pay/done?id=${o.id}&k=${o.key}`, { method: 'POST', form: { a: 1 } });
  assert.equal(back.status, 303); assert.equal(back.headers.get('location'), `/#/pay/done?id=${o.id}&k=${o.key}`);
  assert.equal((await worker.fetch(new Request('http://insang.pinda.kr/x'), env)).status, 301);
});
