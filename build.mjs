import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('C:/Window_DEV/PindaAI/package.json');
const esbuild = require('esbuild');
const common = { bundle: true, minify: true, format: 'iife', target: 'es2020', nodePaths: ['C:/Window_DEV/PindaAI/node_modules'], logLevel: 'info' };
await esbuild.build({ ...common, entryPoints: ['src/saju-entry.js'], outfile: 'public/js/saju.js' });
await esbuild.build({ ...common, entryPoints: ['src/tarot-entry.js'], outfile: 'public/js/tarot.js' });
await esbuild.build({ ...common, entryPoints: ['src/ziwei-entry.js'], outfile: 'public/js/ziwei.js' });
// 공개 카드 파일: 열쇠말·한 줄 풀이만(카드 사전용 general 은 전체). 장르별 상세 문장은 서버(src/tarot.js)만 가진다.
const lib = (await import('./src/taro/cards.gen.js')).default;
const slim = { version: lib.version, count: lib.count, cards: {} };
for (const [id, c] of Object.entries(lib.cards)) {
  slim.cards[id] = {};
  for (const side of ['upright', 'reversed']) {
    const s = c[side]; if (!s) continue;
    const o = { keywords: s.keywords, yesno: s.yesno };
    for (const k of Object.keys(s)) if (k !== 'keywords' && k !== 'yesno') o[k] = k === 'general' ? s[k] : { line: s[k].line };
    slim.cards[id][side] = o;
  }
}
fs.writeFileSync('public/data/cards.json', JSON.stringify(slim));
console.log('done');
