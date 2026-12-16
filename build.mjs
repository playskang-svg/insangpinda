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

// 검색엔진용 요약 데이터(일주 60·카드 78) → src/seo.gen.js, 그리고 public/sitemap.xml
const { characters } = await import('./src/ilju/data.js');
const seoGen = {
  chars: characters.filter(c => !c.provisional).map(c => ({ id: c.id, ganji: c.ganji, ko: c.ko, name: c.name, nickname: c.nickname, oneLiner: c.oneLiner, strengths: c.strengths, cautions: c.cautions, element: c.element, animal: c.animal })),
  cards: (await import('./src/taro/cards.js')).CARDS.map(c => {
    const d = lib.cards[c.id] || {};
    const side = s => s && s.general ? { keywords: s.keywords, line: s.general.line, detail: s.general.detail || [], advice: s.general.advice || '' } : null;
    return { id: c.id, ko: c.ko, en: c.en, up: side(d.upright), rev: side(d.reversed) };
  }),
};
fs.writeFileSync('src/seo.gen.js', '// build.mjs 가 만든 파일. 직접 고치지 말 것\nexport default ' + JSON.stringify(seoGen) + ';\n');
const { sitemapXml, pageFor, inject } = await import('./src/seo.js?' + Date.now());
// lastmod·dateModified 는 페이지 내용이 실제로 바뀐 날(lastmod.json 해시로 판단)
const { lastmodStore } = await import('./tools/lastmod.mjs');
const { allPaths } = await import('./src/seo.js?' + Date.now());
const LM = lastmodStore('lastmod.json', new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10));
seoGen.lastmod = Object.fromEntries(allPaths().map(([p]) => [p, LM.stamp(p, JSON.stringify(pageFor(p))).mod]));
LM.save();
fs.writeFileSync('src/seo.gen.js', '// build.mjs 가 만든 파일. 직접 고치지 말 것\nexport default ' + JSON.stringify(seoGen) + ';\n');
fs.writeFileSync('public/sitemap.xml', sitemapXml(p => seoGen.lastmod[p]));
const baseHtml = fs.readFileSync('public/index.html', 'utf8');
fs.writeFileSync('public/index.html', inject(baseHtml, pageFor('/')));
console.log('seo:', seoGen.chars.length, 'chars,', seoGen.cards.length, 'cards');
