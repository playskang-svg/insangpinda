// 카카오·구글 로그인. 타로핀다 src/auth.js 를 옮기고, 로그인하면 이용권 지갑·테스터 표시·무료 질문 횟수가 계정에 묶이도록 더했다.
import crypto from 'node:crypto';
import { BRAND } from './brand.js';
import { json, redirect } from './http.js';
import { sign, verify, setCookie, currentUser, readCookies } from './session.js';
import { walletFromCookie, walletCookie, newWalletId, WALLET_ID } from './wallet.js';

const SESSION_DAYS = 30;
const FAIL = '/?login=fail';

// 같은 사이트 안 경로만: 브라우저는 탭·줄바꿈을 지우고 \를 /로 읽어 '/\t/evil.com'도 '//evil.com'이 된다
export const safeReturn = (r) => (typeof r === 'string' && (r === '/' || /^\/[^/\\\s]/.test(r)) && !/[\x00-\x1f\x7f]/.test(r) ? r : '/');
export const redirectUri = (c, p) => `${c.origin}/api/auth/${p}/callback`;
// 버튼을 보일 수 있는 제공자: 구글은 client secret 이 꼭 있어야 한다
export const providers = (c) => ({ kakao: !!c.kakao?.id, google: !!(c.google?.id && c.google?.secret) });

function authorizeUrl(c, p, state) {
  if (p === 'kakao') return 'https://kauth.kakao.com/oauth/authorize?' + new URLSearchParams({
    client_id: c.kakao.id, redirect_uri: redirectUri(c, 'kakao'), response_type: 'code', state });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: c.google.id, redirect_uri: redirectUri(c, 'google'), response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
}

async function postForm(url, params) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || `token ${r.status}`);
  return j;
}

// 제공자 사용자 정보 → { providerId, name, email }
async function exchange(c, p, code) {
  if (p === 'kakao') {
    const t = await postForm('https://kauth.kakao.com/oauth/token', {
      grant_type: 'authorization_code', client_id: c.kakao.id, redirect_uri: redirectUri(c, 'kakao'), code,
      ...(c.kakao.secret ? { client_secret: c.kakao.secret } : {}) });
    const me = await (await fetch('https://kapi.kakao.com/v2/user/me', { headers: { authorization: `Bearer ${t.access_token}` } })).json();
    if (!me.id) throw new Error('kakao: no id');
    // 카카오는 회원번호와 닉네임만 쓴다(이메일은 저장하지 않음)
    return { providerId: String(me.id), name: me.kakao_account?.profile?.nickname || me.properties?.nickname || null };
  }
  const t = await postForm('https://oauth2.googleapis.com/token', {
    grant_type: 'authorization_code', client_id: c.google.id, client_secret: c.google.secret, redirect_uri: redirectUri(c, 'google'), code });
  const me = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${t.access_token}` } })).json();
  if (!me.sub) throw new Error('google: no sub');
  return { providerId: String(me.sub), name: me.name || null, email: me.email || null };
}

export const saveUser = (db, u) => db.prepare('INSERT INTO users (id, provider, provider_id, data) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
  .bind(u.id, u.provider, u.providerId, JSON.stringify(u)).run();

async function upsertUser(db, provider, info) {
  const row = await db.prepare('SELECT data FROM users WHERE provider = ? AND provider_id = ?').bind(provider, info.providerId).first();
  const now = new Date().toISOString();
  const u = row ? JSON.parse(row.data) : { id: crypto.randomUUID(), provider, providerId: info.providerId, createdAt: now };
  u.name = u.name || info.name || null;
  if (info.email) u.email = info.email;
  u.lastLoginAt = now;
  await saveUser(db, u);
  return u;
}

// 로그인한 기기의 지갑·테스터 표시·무료 질문 횟수를 계정과 맞춘다. 돌려주는 값: 응답에 실을 쿠키들
export async function linkDevice(c, db, req, u) {
  const cookies = [], k = readCookies(req);
  let dev = walletFromCookie(c.secret, req);
  // 이 기기의 지갑이 다른 회원 것이면(같은 기기에서 계정을 바꿔 로그인) 가져오지도 합치지도 않는다
  if (dev) {
    const owner = await db.prepare("SELECT id FROM users WHERE json_extract(data, '$.walletId') = ?").bind(dev).first();
    if (owner && owner.id !== u.id) dev = null;
  }
  if (u.walletId && WALLET_ID.test(u.walletId)) {
    // 계정 지갑이 이미 있으면 이 기기에서 산 부적과 주문·풀이를 계정 지갑으로 옮긴다
    if (dev && dev !== u.walletId) {
      await db.batch([
        db.prepare('UPDATE ledger SET wallet_id = ? WHERE wallet_id = ?').bind(u.walletId, dev),
        db.prepare('UPDATE orders SET user_id = ? WHERE user_id = ?').bind(u.walletId, dev),
        db.prepare('UPDATE readings SET wallet_id = ? WHERE wallet_id = ?').bind(u.walletId, dev),
      ]);
    }
  } else u.walletId = dev || newWalletId();
  cookies.push(walletCookie(c.secret, u.walletId));
  // 테스터: 인증한 기기에서 로그인하면 계정에 표시가 남고, 다른 기기에서 로그인해도 따라온다(명단에서 빠지면 무효)
  if (k.tst && /^[\w-]{20,40}$/.test(k.tst)) u.testerTag = k.tst;
  else if (u.testerTag) cookies.push(`tst=${u.testerTag}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`);
  await saveUser(db, u);
  return cookies;
}

export async function handleAuth(req, url, c, env) {
  const p = url.pathname, m = req.method, db = env.DB;
  const secure = c.origin.startsWith('https:');
  if (!db) return json({ user: null, providers: { kakao: false, google: false } });

  if (m === 'GET' && p === '/api/auth/me') {
    const u = c.secret ? await currentUser(c, db, req) : null;
    return json({ user: u ? { name: u.name, provider: u.provider } : null, providers: c.secret ? providers(c) : { kakao: false, google: false } }, 200, { 'cache-control': 'no-store' });
  }
  if (m === 'POST' && p === '/api/auth/logout') {
    // 로그아웃하면 이 기기에 묶인 계정 지갑도 떼어 낸다(부적은 계정에 그대로 남는다)
    const res = json({ ok: true });
    res.headers.append('set-cookie', setCookie(BRAND.cookies.session, '', 0, secure));
    if (await currentUser(c, db, req)) res.headers.append('set-cookie', 'wid=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
    return res;
  }

  const start = p.match(/^\/api\/auth\/(kakao|google)\/start$/);
  const cb = p.match(/^\/api\/auth\/(kakao|google)\/callback$/);
  if (!(m === 'GET' && (start || cb))) return null;
  if (!c.secret) return json({ error: 'server not configured' }, 500);
  const prov = (start || cb)[1];
  if (!providers(c)[prov]) return redirect(FAIL);

  if (start) {
    const state = sign(c.secret, { r: safeReturn(url.searchParams.get('returnTo')), n: crypto.randomBytes(8).toString('hex'), exp: Date.now() + 600e3 });
    return redirect(authorizeUrl(c, prov, state));
  }
  const st = verify(c.secret, url.searchParams.get('state'));
  const code = url.searchParams.get('code');
  if (!st || !code || url.searchParams.get('error')) return redirect(FAIL);
  try {
    const u = await upsertUser(db, prov, await exchange(c, prov, code));
    await db.prepare('INSERT INTO login_log (user_id, provider, name, at, country) VALUES (?, ?, ?, ?, ?)')
      .bind(u.id, prov, u.name, new Date().toISOString(), req.cf?.country || null).run();
    const extra = await linkDevice(c, db, req, u);
    const sess = sign(c.secret, { uid: u.id, exp: Date.now() + SESSION_DAYS * 864e5 });
    const res = redirect(safeReturn(st.r), 302);
    res.headers.append('set-cookie', setCookie(BRAND.cookies.session, sess, SESSION_DAYS * 86400, secure));
    for (const ck of extra) res.headers.append('set-cookie', ck);
    return res;
  } catch (e) {
    console.error(`[${prov}] login failed:`, e.message);
    return redirect(FAIL);
  }
}
