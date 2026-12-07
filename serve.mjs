// 로컬 확인용 서버: 정적 파일 + /api/ask (src/worker.js 를 그대로 호출).
// 이 PC의 명령 창은 인터넷이 막혀 있어 Claude 호출은 시험용 답으로 대신한다. 실제 호출은 REAL=1 로 켠다.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import worker from './src/worker.js';
import { makeD1 } from './tests/helpers/d1.mjs';

const T = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const vars = Object.fromEntries((fs.existsSync('.dev.vars') ? fs.readFileSync('.dev.vars', 'utf8') : '').split(/\r?\n/).map(l => l.replace(/^\uFEFF/, '').match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2].trim()]));
const store = new Map(); let last = null;
const env = { PAYMENT_ENABLED: process.env.PAY || '0', DB: makeD1(), ...vars, ASK_KV: { get: async k => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); } },
  ASSETS: { fetch: async rq => { let p = new URL(rq.url).pathname; if (p.endsWith('/')) p += 'index.html'; const fp = path.join('public', p); return fs.existsSync(fp) && fs.statSync(fp).isFile() ? new Response(fs.readFileSync(fp), { headers: { 'content-type': T[path.extname(fp)] || 'application/octet-stream' } }) : new Response('', { status: 404 }); } } };
if (!process.env.REAL) env.__fetch = async (url, init) => { last = init.body; await new Promise(r => setTimeout(r, 1200));
  return new Response(JSON.stringify({ content: [{ type: 'text', text: '(로컬 시험용 답변이에요.) 금 기운이 단단한 일주라 결정을 미루기보다 기준을 먼저 세우는 편이 잘 맞아요.\n\n지금 대운에서는 서두르기보다 준비한 것을 다듬는 쪽이 힘이 실려요. 좋은 점과 조심할 점을 함께 적어 보세요.\n\n오늘은 옮기고 싶은 이유 세 가지를 종이에 적어 보세요.' }] }), { status: 200 }); };

http.createServer(async (q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/__last') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(last || 'null'); }
  if (p.startsWith('/api/') || (!path.extname(p) && !fs.existsSync(path.join('public', p, 'x.none')))) {
    const chunks = []; for await (const c of q) chunks.push(c);
    const req = new Request('http://localhost:8787' + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) });
    const res = await worker.fetch(req, env);
    r.writeHead(res.status, Object.fromEntries(res.headers)); return r.end(Buffer.from(await res.arrayBuffer()));
  }
  let f = path.join('public', p === '/' ? 'index.html' : p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = 'public/index.html';
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(8787, () => console.log('up', Object.keys(vars)));
