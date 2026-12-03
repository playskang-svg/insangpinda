// 주문 만들기와 PayApp 결제 통보 검증. 타로핀다 src/pay.js 를 그대로 옮기고(검증·상태표·멱등 처리 동일),
// 주문이 뽑기 대신 이용권(부적) 지갑에 묶이도록만 바꿨다. 결제가 확인되면 settle() 이 장부에 부적을 넣는다.
import crypto from 'node:crypto';
import { BRAND, PLANS, planById, planView } from './brand.js';
import { json, text } from './http.js';
import { orderStore, newOrderId, orderKey, keyOk, ORDER_ID } from './orders.js';
import { walletStore, walletFromCookie, walletCookie, newWalletId, WALLET_ID } from './wallet.js';

export const doneUrl = (id, key) => `/pay/done?id=${id}&k=${key}`;

// 화면에 주는 주문 응답: 결제됨 → paid, 테스트 주문 → test(화면이 mockpay), 아니면 PayApp 결제창 값
function orderReply(c, order) {
  const key = orderKey(c.secret, order.id), base = { id: order.id, key, url: doneUrl(order.id, key) };
  if (order.state === 'paid') return { ...base, paid: true };
  return order.test ? { ...base, test: true } : { ...base, test: false, pay: payParams(c, order, key) };
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const CANCEL = ['8', '9', '16', '31', '32', '64'];

export const payParams = (c, order, key) => ({
  userid: c.payapp.userid, shopname: BRAND.name, goodname: `${BRAND.name} ${planById(order.planId).label}`, price: String(order.price), recvphone: '',
  feedbackurl: `${c.origin}/api/pay/feedback`, returnurl: c.origin + doneUrl(order.id, key), var1: order.id, var2: key,
  smsuse: 'n', redirectpay: '1', skip_cstpage: 'y', checkretry: 'y',
});

// 틀린 항목 이름, 맞으면 null
export function verifyFeedback(c, f, order) {
  const P = c.payapp;
  // 키가 하나라도 비어 있으면 빈 값끼리 같아져 위조 통보가 통과한다: 설정 누락은 무조건 거절
  if (!P.userid || !P.linkkey || !P.linkval) return 'config';
  if (f.userid !== P.userid) return 'userid';
  if (f.linkkey !== P.linkkey) return 'linkkey';
  if (f.linkval !== P.linkval) return 'linkval';
  if (P.apiKey && f.hash && f.hash.toLowerCase() !== sha256(f.userid + f.responsedate + P.apiKey)) return 'hash';
  if (!order) return 'order';
  if (Number(f.price) !== order.price) return 'price';
  if (!keyOk(c.secret, order.id, f.var2)) return 'sign';
  return null;
}

// 결제된 주문의 부적을 장부에 넣고, 결제 뒤 취소된 주문은 되돌린다. 몇 번 불러도 한 번만 반영된다.
export async function settle(db, order) {
  if (!order?.userId || !WALLET_ID.test(order.userId)) return;
  const plan = planById(order.planId), w = walletStore(db), at = new Date().toISOString();
  if (!plan || !order.paidAt) return;
  const bucket = `o:${order.id}`;
  if (order.state === 'paid' || order.state === 'canceled') {
    await w.credit(`order:${order.id}`, order.userId, bucket, plan.tickets, new Date(Date.parse(order.paidAt) + plan.days * 86400e3).toISOString(), 'buy', at);
  }
  if (order.state === 'canceled') await w.credit(`refund:${order.id}`, order.userId, bucket, -plan.tickets, null, 'refund', at);
}

// 테스트 모드: ?test=<REPORT_TEST_KEY> 또는 테스터(휴대폰 인증). 진짜 결제 없이 가짜 결제로 부적이 들어온다.
const isTest = (c, url, tester) => !!(c.testKey && url.searchParams.get('test') === c.testKey) || !!tester;

// PayApp 통보는 여러 번 올 수 있다: 멱등하게 처리하고 SUCCESS/FAIL로만 답한다.
export async function handleFeedback(req, c, db) {
  const f = Object.fromEntries(new URLSearchParams(await req.text()));
  if (!c.secret || !ORDER_ID.test(String(f.var1 || ''))) return text('FAIL');
  const store = orderStore(db), order = await store.get(f.var1);
  const bad = verifyFeedback(c, f, order);
  if (bad) { console.error('[pay] feedback rejected:', bad, f.mul_no); return text('FAIL'); }

  const state = String(f.pay_state), now = new Date().toISOString(), mul = String(f.mul_no || '');
  // 결제창을 열 때마다 mul_no가 새로 생긴다. 구매자 휴대폰 번호는 통보에 있어도 저장하지 않는다
  const other = !!(order.mulNo && mul && order.mulNo !== mul);
  if (state === '1' && (order.state === 'paid' || order.state === 'canceled')) return text('FAIL');   // 끝난 주문에 새 결제 요청 → 중복 결제 방지
  if (order.state === 'paid' && other) {
    if (state === '4') {
      order.data.extraPaid = [...new Set([...(order.data.extraPaid || []), mul])];
      await store.save(order);
      console.error('[pay] duplicate payment, check:', order.id, mul);   // 두 번 결제된 고객은 환불이 필요하다
    }
    return text('SUCCESS');
  }
  Object.assign(order.data, { payType: f.pay_type, lastState: state, lastFeedbackAt: now });
  if (state === '4') {
    if (order.state !== 'paid') { order.state = 'paid'; order.paidAt = now; }
    order.mulNo = mul || order.mulNo;
  } else if (CANCEL.includes(state)) {
    // 결제 전 요청의 취소·만료는 주문을 닫지 않는다(결제창을 다시 열 수 있게). 결제된 건의 취소만 주문 취소
    if (order.state === 'paid') { order.state = 'canceled'; order.data.canceledAt = now; order.data.cancelMemo = f.cancelmemo || ''; }
  } else if (['70', '71'].includes(state)) order.data.partialCancel = true;
  else if (state === '10' && order.state !== 'paid') { order.state = 'pending'; order.mulNo = mul || order.mulNo; }   // 가상계좌 입금 대기
  else if (!order.mulNo) order.mulNo = mul || null;
  await store.save(order);
  // 부적 적립·회수가 실패하면 FAIL 로 답해 PayApp 이 통보를 다시 보내게 한다(다시 와도 한 번만 반영)
  try { await settle(db, order); } catch (e) { console.error('[pay] settle', order.id, e?.message); return text('FAIL'); }
  return text('SUCCESS');
}

export async function walletInfo(c, db, req, tester) {
  const wid = db ? walletFromCookie(c.secret, req) : null;
  const now = new Date().toISOString();
  const buckets = wid ? await walletStore(db).buckets(wid, now) : [];
  const bought = wid ? (await orderStore(db).byUser(wid)).some(o => o.state === 'paid') : false;
  return {
    tickets: buckets.reduce((a, b) => a + b.n, 0), soonest: buckets[0]?.expires_at || null, first: !bought,
    payOn: !!(c.payOn && db && c.secret), tester: !!tester, plans: PLANS.map(planView),
  };
}

export async function handlePay(req, url, c, env, tester) {
  const p = url.pathname, m = req.method, db = env.DB;
  if (!db) return json({ error: '결제를 잠시 준비하고 있어요.' }, 503);
  if (m === 'POST' && p === '/api/pay/feedback') return handleFeedback(req, c, db);
  if (m === 'GET' && p === '/api/wallet') return json(await walletInfo(c, db, req, tester), 200, { 'cache-control': 'no-store' });

  if (m === 'POST' && p === '/api/order') {
    if (!c.secret) return json({ error: 'server not configured' }, 500);
    let body = {};
    try { body = JSON.parse((await req.text()).slice(0, 1000)); } catch {}
    const plan = planById(body?.plan);
    if (!plan) return json({ error: '상품을 다시 골라 주세요.' }, 400);
    const test = isTest(c, url, tester);
    if (!c.payOn && !test) return json({ error: '결제를 잠시 준비하고 있어요.' }, 503);
    const store = orderStore(db);
    const had = walletFromCookie(c.secret, req), wid = had || newWalletId();
    const orders = had ? await store.byUser(wid) : [];
    if (plan.firstOnly && orders.some(o => o.state === 'paid')) return json({ error: '첫 구매 혜택은 한 번만 받을 수 있어요.' }, 409);
    const headers = { 'set-cookie': walletCookie(c.secret, wid) };
    // 같은 상품의 결제 전 주문이 있으면 그 주문으로 결제창을 다시 연다: 두 주문이 따로 결제되면 중복 결제를 알아챌 수 없다
    const open = orders.find(o => o.state === 'pending' && o.planId === plan.id && o.test === test && Date.now() - Date.parse(o.createdAt) < 86400e3);
    if (open) return json(orderReply(c, open), 200, headers);
    const order = { id: newOrderId(), planId: plan.id, state: 'pending', price: plan.price, userId: wid, test, createdAt: new Date().toISOString(), data: {} };
    await store.save(order);
    return json(orderReply(c, order), 201, headers);
  }

  // 결제창 다시 열기(결제 확인 중 화면): 열쇠가 맞는 주문의 결제창 값
  if (m === 'GET' && p === '/api/order/pay') {
    const id = url.searchParams.get('id') || '';
    const order = c.secret && ORDER_ID.test(id) && keyOk(c.secret, id, url.searchParams.get('k')) ? await orderStore(db).get(id) : null;
    if (!order) return json({ error: 'not found' }, 404);
    if (order.state === 'canceled') return json({ error: '환불된 주문이에요.' }, 409);
    return json(orderReply(c, order));
  }

  // 결제 확인: 주문 상태와 지금 부적 수. 쿠키가 지워졌어도 주문 열쇠가 맞으면 그 지갑을 다시 이 기기에 묶어 준다
  if (m === 'GET' && p === '/api/order/status') {
    const id = url.searchParams.get('id') || '';
    const order = ORDER_ID.test(id) && keyOk(c.secret, id, url.searchParams.get('k')) ? await orderStore(db).get(id) : null;
    if (!order) return json({ error: 'not found' }, 404);
    const plan = planById(order.planId);
    return json({ state: order.state, plan: plan?.label, got: plan?.tickets, tickets: await walletStore(db).balance(order.userId) }, 200,
      { 'cache-control': 'no-store', ...(walletFromCookie(c.secret, req) ? {} : { 'set-cookie': walletCookie(c.secret, order.userId) }) });
  }

  const mock = p.match(/^\/api\/order\/(T[A-Za-z0-9]{21})\/mockpay$/);
  if (m === 'POST' && mock) {
    const store = orderStore(db), order = keyOk(c.secret, mock[1], url.searchParams.get('k')) ? await store.get(mock[1]) : null;
    if (!order?.test) return json({ error: 'not found' }, 404);   // 테스트 주문만 가짜 결제
    if (order.state !== 'paid') { order.state = 'paid'; order.paidAt = new Date().toISOString(); order.data.mock = true; await store.save(order); }
    await settle(db, order);
    return json({ state: order.state });
  }
  return null;
}
