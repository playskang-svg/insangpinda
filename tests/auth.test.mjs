import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { makeD1 } from './helpers/d1.mjs';

const mkEnv = (over = {}) => ({ DB: makeD1(), ASSETS: { fetch: async () => new Response('asset') }, ANTHROPIC_API_KEY: 'k', ASK_SECRET: 'test-secret', PAYMENT_ENABLED: '1',
  PAYAPP_USER_ID: 'shop', PAYAPP_LINK_KEY: 'LK', PAYAPP_LINK_VAL: 'LV', REPORT_TEST_KEY: 'tk', TESTERS: '01011112222',
  KAKAO_REST_API_KEY: 'kakao-id', KAKAO_CLIENT_SECRET: 'kakao-secret', GOOGLE_CLIENT_ID: 'google-id', GOOGLE_CLIENT_SECRET: 'google-secret',
  __fetch: async () => new Response(JSON.stringify({ content: [{ type: 'text', text: '답이에요.' }] }), { status: 200 }), ...over });
const jar = () => { const c = {}; return { c, add: res => { for (const s of res.headers.getSetCookie?.() || []) { const [kv] = s.split(';'); const i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); if (/Max-Age=0/.test(s)) delete c[kv.slice(0, i)]; } return res; }, get header() { return Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; '); } }; };
const call = async (env, j, path, { method = 'GET', body } = {}) => j.add(await worker.fetch(new Request('https://insang.pinda.kr' + path, { method, redirect: 'manual', headers: { cookie: j.header, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), env));
const buy = async (env, j, plan = 'b3') => { const o = await (await call(env, j, '/api/order?test=tk', { method: 'POST', body: { plan } })).json(); await call(env, j, `/api/order/${o.id}/mockpay?k=${o.key}`, { method: 'POST' }); };
const tickets = async (env, j) => (await (await call(env, j, '/api/wallet')).json()).tickets;

// 카카오·구글 서버 흉내: 코드 → 토큰 → 사용자
const realFetch = globalThis.fetch;
function fakeProviders(t) {
  const seen = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url); seen.push([u, String(init.body || '')]);
    if (u.includes('kauth.kakao.com/oauth/token')) return new Response(JSON.stringify({ access_token: 'kt:' + new URLSearchParams(String(init.body)).get('code') }));
    if (u.includes('kapi.kakao.com/v2/user/me')) return new Response(JSON.stringify({ id: Number(init.headers.authorization.split(':')[1]), kakao_account: { profile: { nickname: '서희' } } }));
    if (u.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'gt' }));
    if (u.includes('openidconnect.googleapis.com')) return new Response(JSON.stringify({ sub: 'g-1', name: '석기', email: 'a@b.c' }));
    return new Response('{}', { status: 404 });
  };
  t.after(() => { globalThis.fetch = realFetch; });
  return seen;
}
async function login(env, j, prov, code, returnTo = '/#/me') {
  const start = await call(env, j, `/api/auth/${prov}/start?returnTo=${encodeURIComponent(returnTo)}`);
  const loc = new URL(start.headers.get('location'));
  const cb = await call(env, j, `/api/auth/${prov}/callback?code=${code}&state=${encodeURIComponent(loc.searchParams.get('state'))}`);
  return { start, loc, cb };
}

test('카카오 로그인: 돌아올 주소·콜백·세션, 그리고 로그아웃', async t => {
  const seen = fakeProviders(t); const env = mkEnv(), j = jar();
  assert.deepEqual((await (await call(env, j, '/api/auth/me')).json()), { user: null, providers: { kakao: true, google: true } });
  const { loc, cb } = await login(env, j, 'kakao', '1001');
  assert.equal(loc.host, 'kauth.kakao.com'); assert.equal(loc.searchParams.get('client_id'), 'kakao-id');
  assert.equal(loc.searchParams.get('redirect_uri'), 'https://insang.pinda.kr/api/auth/kakao/callback');
  assert.equal(cb.status, 302); assert.equal(cb.headers.get('location'), '/#/me');
  assert.ok(seen[0][1].includes('client_secret=kakao-secret'));
  assert.deepEqual((await (await call(env, j, '/api/auth/me')).json()).user, { name: '서희', provider: 'kakao' });
  assert.ok(j.c.wid);   // 계정 지갑이 이 기기에 묶인다
  await call(env, j, '/api/auth/logout', { method: 'POST' });
  assert.equal((await (await call(env, j, '/api/auth/me')).json()).user, null);
  // 위조된 state, 바깥 주소로 돌려보내기는 막는다
  assert.equal((await call(env, jar(), '/api/auth/kakao/callback?code=1&state=abc.def')).headers.get('location'), '/?login=fail');
  const evil = await login(env, jar(), 'kakao', '1002', '//evil.com'); assert.equal(evil.cb.headers.get('location'), '/');
});

test('부적은 계정을 따라간다: 기기에서 산 부적이 로그인 뒤 다른 기기에서도 보인다', async t => {
  fakeProviders(t); const env = mkEnv(), phone = jar(), pc = jar();
  await buy(env, phone, 'b3'); assert.equal(await tickets(env, phone), 3);
  await login(env, phone, 'kakao', '2001'); assert.equal(await tickets(env, phone), 3);
  assert.equal(await tickets(env, pc), 0);
  await buy(env, pc, 'b1');                                   // 로그인 전 PC 에서 산 한 장
  await login(env, pc, 'kakao', '2001');                      // 같은 계정으로 로그인하면 합쳐진다
  assert.equal(await tickets(env, pc), 4); assert.equal(await tickets(env, phone), 4);
  const other = jar(); await login(env, other, 'kakao', '2002'); assert.equal(await tickets(env, other), 0);   // 다른 계정은 따로
  // 같은 기기에서 계정을 바꿔 로그인해도 앞 계정의 부적이 넘어가지 않는다
  await login(env, pc, 'kakao', '2003'); assert.equal(await tickets(env, pc), 0); assert.equal(await tickets(env, phone), 4);
  // 로그아웃하면 기기에서 계정 지갑이 떨어지고, 다시 로그인하면 돌아온다
  await call(env, phone, '/api/auth/logout', { method: 'POST' }); assert.equal(await tickets(env, phone), 0);
  await login(env, phone, 'kakao', '2001'); assert.equal(await tickets(env, phone), 4);
});

test('테스터 표시와 무료 질문 횟수도 계정을 따라간다', async t => {
  fakeProviders(t); const env = mkEnv(), a = jar(), b = jar();
  await call(env, a, '/api/tester', { method: 'POST', body: { phone: '010-1111-2222' } });
  await login(env, a, 'google', 'x');
  assert.equal((await (await call(env, b, '/api/tester')).json()).tester, false);
  await login(env, b, 'google', 'x');
  assert.equal((await (await call(env, b, '/api/tester')).json()).tester, true);
  env.TESTERS = ''; assert.equal((await (await call(env, b, '/api/tester')).json()).tester, false);   // 명단에서 빠지면 무효

  const c = jar(), d = jar(), Q = { topic: 'love', question: '연애운이 궁금해요. 알려 주세요' };
  await login(env, c, 'kakao', '3001');
  await call(env, c, '/api/ask', { method: 'POST', body: Q }); await call(env, c, '/api/ask', { method: 'POST', body: Q });
  await login(env, d, 'kakao', '3001');                       // 새 기기에서 같은 계정
  assert.equal((await (await call(env, d, '/api/ask')).json()).left, 0);
});

test('설정이 없는 로그인 버튼은 숨기고 시작 주소도 막는다', async t => {
  fakeProviders(t); const env = mkEnv({ GOOGLE_CLIENT_SECRET: '', KAKAO_REST_API_KEY: '' }), j = jar();
  assert.deepEqual((await (await call(env, j, '/api/auth/me')).json()).providers, { kakao: false, google: false });
  assert.equal((await call(env, j, '/api/auth/google/start')).headers.get('location'), '/?login=fail');
});
