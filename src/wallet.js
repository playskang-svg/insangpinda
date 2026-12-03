// 이용권(부적) 지갑. 로그인이 없어 지갑은 서명된 쿠키(wid)로 기기에 묶인다. 잔액은 ledger 합으로만 구한다.
import crypto from 'node:crypto';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export const newWalletId = () => 'W' + Array.from(crypto.randomBytes(21), x => ABC[x % ABC.length]).join('');
export const WALLET_ID = /^W[A-Za-z0-9]{21}$/;
const sig = (secret, id) => crypto.createHmac('sha256', String(secret)).update('insang-wallet:' + id).digest('base64url').slice(0, 22);

export function walletFromCookie(secret, req) {
  if (!secret) return null;
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)wid=(W[A-Za-z0-9]{21})\.([\w-]{22})/);
  if (!m) return null;
  const good = Buffer.from(sig(secret, m[1])), got = Buffer.from(m[2]);
  return got.length === good.length && crypto.timingSafeEqual(got, good) ? m[1] : null;
}
export const walletCookie = (secret, id) => `wid=${id}.${sig(secret, id)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;

export const walletStore = (db) => {
  // 남은 장수가 있고 유효기간이 지나지 않은 묶음, 먼저 끝나는 순서
  const buckets = async (wid, now) => (await db.prepare(
    'SELECT bucket, SUM(delta) AS n, MAX(expires_at) AS expires_at FROM ledger WHERE wallet_id = ? GROUP BY bucket HAVING SUM(delta) > 0 AND (MAX(expires_at) IS NULL OR MAX(expires_at) > ?) ORDER BY MAX(expires_at)',
  ).bind(wid, now).all()).results;
  return {
    buckets,
    balance: async (wid, now = new Date().toISOString()) => (await buckets(wid, now)).reduce((a, b) => a + b.n, 0),
    // 적립·환불: ref 가 같으면 무시된다(멱등)
    credit: (ref, wid, bucket, delta, expiresAt, reason, at) => db.prepare(
      'INSERT OR IGNORE INTO ledger (ref, wallet_id, bucket, delta, expires_at, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).bind(ref, wid, bucket, delta, expiresAt, reason, at).run(),
    // 한 장 쓰기: 유효기간이 먼저 끝나는 묶음부터. 그 묶음에 남은 장이 있을 때만 줄이 들어간다(동시에 눌러도 한 장만 빠진다)
    spend: async (wid, ref, now = new Date().toISOString()) => {
      for (const b of await buckets(wid, now)) {
        const r = await db.prepare(
          "INSERT INTO ledger (ref, wallet_id, bucket, delta, reason, at) SELECT ?, ?, ?, -1, 'ask', ? WHERE (SELECT COALESCE(SUM(delta), 0) FROM ledger WHERE wallet_id = ? AND bucket = ?) > 0",
        ).bind(ref, wid, b.bucket, now, wid, b.bucket).run();
        if (r.meta.changes) return b.bucket;
      }
      return null;
    },
    // 답을 못 받았을 때 쓴 장을 되돌린다
    unspend: (ref) => db.prepare("DELETE FROM ledger WHERE ref = ? AND reason = 'ask'").bind(ref).run(),
  };
};
