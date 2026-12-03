-- 인생핀다 사주 D1(insangai) 스키마. 모두 IF NOT EXISTS라 여러 번 실행해도 된다.
-- orders 는 타로핀다와 같은 모양. user_id 칸에는 이용권 지갑 id(W...)를 넣는다.
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, plan_id TEXT NOT NULL, state TEXT NOT NULL, price INTEGER NOT NULL, mul_no TEXT, user_id TEXT, test INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, paid_at TEXT, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS orders_mul_no ON orders (mul_no);
CREATE INDEX IF NOT EXISTS orders_user ON orders (user_id);

-- 이용권(부적) 장부: 잔액은 늘 이 표의 합으로 구한다. ref 가 같으면 두 번 들어가지 않는다(결제 통보가 여러 번 와도 한 번만 적립).
-- bucket = 주문 하나(o:<주문 id>). 적립 줄에만 expires_at 이 있고, 쓰기·환불은 같은 bucket 에 음수로 적는다.
CREATE TABLE IF NOT EXISTS ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL UNIQUE, wallet_id TEXT NOT NULL, bucket TEXT NOT NULL, delta INTEGER NOT NULL, expires_at TEXT, reason TEXT NOT NULL, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ledger_wallet ON ledger (wallet_id, bucket);

-- 부적으로 연 타로 상세 풀이: 다시 볼 때는 부적을 쓰지 않는다. data.ai = 저장된 도사 총평
CREATE TABLE IF NOT EXISTS readings (id TEXT PRIMARY KEY, wallet_id TEXT, genre TEXT NOT NULL, picks TEXT NOT NULL, question TEXT, created_at TEXT NOT NULL, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS readings_wallet ON readings (wallet_id, created_at);

-- 로그인 회원(카카오·구글). 타로핀다와 같은 모양. data.walletId = 계정에 묶인 이용권 지갑
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, provider TEXT NOT NULL, provider_id TEXT, data TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS users_provider ON users (provider, provider_id) WHERE provider_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS login_log (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, provider TEXT, name TEXT, at TEXT NOT NULL, country TEXT);
