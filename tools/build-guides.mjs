// insang.pinda.kr 정적 가이드 2편 생성: public/guide/palm.html, public/guide/face.html
import fs from 'node:fs';
const ROOT = 'C:/Window_DEV/InsangPinda/public';
const O = 'https://insang.pinda.kr';
const idx = fs.readFileSync(ROOT + '/index.html', 'utf8');
const ga = idx.match(/<script async src="https:\/\/www\.googletagmanager[\s\S]*?<\/script><script>\(function\(c,l,a,r,i,t,y\)[\s\S]*?<\/script>/)[0];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `body{margin:0;background:#f6f1e7;color:#2b2622;font:17px/1.8 'Pretendard Variable',Pretendard,sans-serif}main{max-width:720px;margin:0 auto;padding:24px 18px 60px}a{color:#9a4b22}h1{font-family:'Gowun Batang',serif;font-size:1.6em;line-height:1.4;margin:.4em 0}h2{font-family:'Gowun Batang',serif;font-size:1.25em;margin:1.8em 0 .5em}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:.95em}th,td{border:1px solid #ddd2bf;padding:8px;text-align:left;vertical-align:top}th{background:#efe6d4}.crumb{font-size:.85em;color:#7a6d5f}.box{background:#fff;border:1px solid #e6dccb;border-radius:12px;padding:14px 16px;margin:18px 0}.cta{display:block;text-align:center;background:#9a4b22;color:#fff;border-radius:12px;padding:14px;text-decoration:none;font-weight:700;margin:22px 0}.hint{font-size:.88em;color:#7a6d5f}.fam li{margin:4px 0}`;
const fam = `<footer class="box fam" aria-label="핀다 사주 패밀리 5곳"><b>핀다 사주·운세 패밀리</b><ul><li><a href="https://saju.pinda.kr/" data-family="saju">사주핀다AI</a> · AI 사주 선생님 1:1 상담</li><li><a href="https://palja.pinda.kr/" data-family="palja">팔자핀다</a> · 사주×MBTI 무료 풀이·2027 신년운세</li><li><a href="https://taro.pinda.kr/" data-family="taro">타로핀다</a> · 고민을 떠올리며 고르는 타로</li><li><a href="https://insang.pinda.kr/" aria-current="page">인생핀다</a> · 만세력·관상·대운표·오늘의 운세</li><li><a href="https://fortune.pinda.kr/" data-family="fortune">운세핀다</a> · 어디서 볼지 고르는 운세 모음</li></ul></footer>`;
const RELATED = [['/guide/face', '관상 보는 법 (이마·눈·코·입 삼정)'], ['/guide/palm', '손금 보는 법 (생명선·감정선·재물선)'], ['/chars', '60갑자 일주 캐릭터와 관상 인상'], ['/saju', '무료 사주 만세력·대운표'], ['/today', '오늘의 운세 (일진 풀이)']];
function page({ path, title, desc, h1, body, faq, keywords }) {
  const url = O + path;
  const rel = RELATED.filter(([p]) => p !== path);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: h1, description: desc, inLanguage: 'ko', mainEntityOfPage: url, datePublished: '2026-12-08', dateModified: '2026-12-15', author: { '@type': 'Organization', name: '인생핀다 사주' }, publisher: { '@type': 'Organization', name: '애드블스', url: 'https://pinda.kr/' }, keywords: keywords.join(', ') },
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '홈', item: O + '/' }, { '@type': 'ListItem', position: 2, name: h1, item: url }] } ] };
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="index,follow"><meta name="keywords" content="${esc(keywords.join(', '))}">
<link rel="canonical" href="${url}"><meta property="og:type" content="article"><meta property="og:site_name" content="인생핀다 사주"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${O}/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml"><link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
${ga}
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${CSS}</style></head><body><main>
<p class="crumb"><a href="/">인생핀다 사주</a> › ${esc(h1)}</p>
<h1>${esc(h1)}</h1>
${body}
<h2>자주 묻는 질문</h2>
${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
<section class="box"><h2>함께 보면 좋은 가이드</h2><ul>${rel.map(([p, l]) => `<li><a href="${p}">${esc(l)}</a></li>`).join('')}</ul></section>
${fam}
<p class="hint">손금·관상은 오래 전해 온 전통 해석이에요. 재미와 참고로 봐 주시고, 건강·진로 같은 중요한 결정은 전문가와 상의하세요.</p>
</main>
<script>document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-family]');if(a&&window.gtag)gtag('event','family_click',{to:a.dataset.family,from:'insang'});});</script>
</body></html>`;
}

const palm = page({
  path: '/guide/palm',
  title: '손금 볼 때 왼손 오른손 중 어느 쪽? 생명선·감정선·재물선 위치 정리 - 인생핀다',
  desc: '손금은 보통 왼손으로 타고난 성향을, 오른손으로 살아오며 바뀐 흐름을 봐요. 생명선·두뇌선·감정선·운명선·재물선이 손바닥 어디에 있는지 표 하나로 정리했어요.',
  h1: '손금 볼 때 왼손 오른손 중 어느 쪽을 볼까요?',
  keywords: ['손금 보는법', '손금 보는법 왼손 오른손', '손금 보는법 재물선', '손금 보는법 운명선', '손금 보는법 생명선', '손금 보는법 감정선', '여자 손금 보는법'],
  body: `<p>손금을 처음 볼 때 가장 많이 헷갈리는 게 "어느 손을 봐야 하나"예요. 결론부터 말하면, <b>요즘 가장 많이 쓰는 방식은 왼손으로 타고난 성향을, 오른손으로 살아오며 바뀐 흐름을 보는 것</b>이에요. 오른손잡이 기준이고, 왼손잡이라면 반대로 보는 분도 많아요.</p>
<p>예전에는 "남자는 왼손, 여자는 오른손(남좌여우)"으로 보기도 했어요. 지금은 성별보다 주로 쓰는 손을 기준으로 두 손을 함께 비교하는 쪽이 흔해요.</p>
<h2>손바닥 다섯 선, 어디에 있나요</h2>
<table><thead><tr><th>선</th><th>위치</th><th>전통적으로 읽는 것</th></tr></thead><tbody>
<tr><td>생명선</td><td>엄지와 검지 사이에서 시작해 엄지 뿌리(손목 쪽)를 둥글게 감싸는 선</td><td>체력, 생활의 기운</td></tr>
<tr><td>두뇌선(지능선)</td><td>생명선 시작점 근처에서 손바닥 가운데를 가로지르는 선</td><td>생각하는 방식, 판단</td></tr>
<tr><td>감정선</td><td>새끼손가락 아래에서 검지·중지 쪽으로 손바닥 위쪽을 가로지르는 선</td><td>감정 표현, 대인 관계</td></tr>
<tr><td>운명선</td><td>손목 쪽에서 중지 방향으로 세로로 올라가는 선(없는 사람도 많아요)</td><td>일과 진로의 흐름</td></tr>
<tr><td>재물선</td><td>약지 아래로 올라가는 세로선(태양선)이나 새끼손가락 아래 짧은 세로선을 가리켜요. 책마다 부르는 이름이 달라요</td><td>돈을 다루는 감각, 인정받는 힘</td></tr>
</tbody></table>
<h2>처음 볼 때 이 순서로 보면 쉬워요</h2>
<p>밝은 곳에서 손을 살짝 오므려 보세요. 큰 세 줄(생명선·두뇌선·감정선)이 먼저 보이고, 그다음 세로로 지나는 운명선과 재물선을 찾으면 돼요. 선이 끊기거나 갈라진 곳은 "흐름이 바뀌는 자리"로 읽는 게 전통적인 해석이에요.</p>
<p>선이 짧거나 없다고 걱정할 필요는 없어요. 손금은 나이와 손 쓰는 습관에 따라 조금씩 바뀌고, 전통 해석도 "이런 경향이 있다"는 정도로 읽어요.</p>
<div class="box"><b>손금 대신 생일로 보고 싶다면</b><br>태어난 날의 일주로 성향과 재물 흐름을 읽어 볼 수도 있어요. <a href="/saju/money">일주로 보는 재물운</a> · <a href="/chars">60일주 캐릭터</a></div>
<a class="cta" href="/saju">내 생일로 무료 사주 보기 →</a>`,
  faq: [['손금은 왼손 오른손 중 어디를 보나요?', '오른손잡이라면 왼손으로 타고난 성향, 오른손으로 살아오며 바뀐 흐름을 보는 방식이 가장 많이 쓰여요. 두 손을 함께 비교하면 좋아요.'],
        ['재물선은 어디에 있나요?', '약지 아래로 올라가는 세로선(태양선)이나 새끼손가락 아래 짧은 세로선을 재물선이라고 불러요. 책마다 이름이 조금씩 달라요.'],
        ['운명선이 없으면 안 좋은가요?', '아니에요. 운명선이 뚜렷하지 않은 사람도 많고, 전통 해석에서도 없다고 나쁘게 보지는 않아요.']],
});

const face = page({
  path: '/guide/face',
  title: '관상 보는법, 여자 얼굴은 어디부터 볼까? 이마·눈·코·입 순서 정리 - 인생핀다',
  desc: '관상은 얼굴을 이마(상정)·코(중정)·입과 턱(하정) 세 부분으로 나눠 봐요. 여자 관상이라고 따로 다른 틀이 있는 건 아니고, 같은 순서로 보되 전해 오는 해석이 조금 다를 뿐이에요.',
  h1: '관상 보는법, 여자 얼굴은 어디부터 볼까요?',
  keywords: ['관상 보는법', '관상 보는법 여자', '여자 관상', '삼정 관상', '이마 관상', '코 관상'],
  body: `<p>"여자 관상은 남자랑 다르게 보나요?" 자주 듣는 질문이에요. 결론부터 말하면, <b>관상의 기본 틀은 남녀가 같고, 얼굴을 위·가운데·아래 세 부분으로 나눠 순서대로 보는 게 시작</b>이에요.</p>
<h2>얼굴을 셋으로 나누는 삼정(三停)</h2>
<table><thead><tr><th>부분</th><th>범위</th><th>전통적으로 읽는 시기·내용</th></tr></thead><tbody>
<tr><td>상정</td><td>머리카락 난 곳부터 눈썹까지(이마)</td><td>초년운, 부모·윗사람과의 인연</td></tr>
<tr><td>중정</td><td>눈썹부터 코끝까지(눈·코·광대)</td><td>중년운, 일과 재물</td></tr>
<tr><td>하정</td><td>코 아래부터 턱끝까지(입·턱)</td><td>말년운, 아랫사람·가정</td></tr>
</tbody></table>
<p>세 부분의 길이가 고르면 균형 잡힌 얼굴로 봐요. 어느 한쪽이 유난히 길거나 짧아도 "그 시기에 변화가 많다" 정도로 읽지, 좋고 나쁨을 단정하지는 않아요.</p>
<h2>순서대로 보면 이렇게</h2>
<p><b>1. 이마</b>: 넓고 매끈하면 생각이 트이고 윗사람 덕이 있다고 봐요.<br><b>2. 눈</b>: 관상에서 마음을 비추는 곳이라, 눈빛이 맑고 또렷한지를 가장 중요하게 봐요.<br><b>3. 코</b>: 재물을 담는 자리로, 콧방울이 도톰하면 재물을 모으는 힘으로 읽어요.<br><b>4. 입과 턱</b>: 입꼬리가 살짝 올라가고 턱이 둥글면 말년이 편하다고 봐요.</p>
<p>여자 관상에서 전해 오는 해석이 조금 다른 부분은 있어요. 예를 들어 광대가 도드라지면 예전에는 "기가 세다"고 했지만, 요즘은 "추진력이 있다"로 읽는 경우가 많아요. 시대에 따라 해석이 바뀌는 만큼, 가볍게 참고로 봐 주세요.</p>
<div class="box"><b>얼굴 대신 생일로 성향을 보고 싶다면</b><br>태어난 날의 일주는 관상처럼 타고난 결을 읽는 방법이에요. <a href="/chars">60일주 캐릭터</a> · <a href="/saju/love">일주로 보는 연애 스타일</a></div>
<a class="cta" href="/saju">내 생일로 무료 사주 보기 →</a>`,
  faq: [['여자 관상은 남자와 다르게 보나요?', '기본 틀(이마·코·입과 턱의 삼정)은 같아요. 일부 부위의 해석이 시대와 성별에 따라 조금 다르게 전해질 뿐이에요.'],
        ['관상은 어디부터 보나요?', '이마(상정), 눈과 코(중정), 입과 턱(하정) 순서로 보는 것이 기본이에요. 그중 눈을 가장 중요하게 봐요.'],
        ['관상은 바뀌나요?', '표정과 습관, 나이에 따라 인상은 바뀌어요. 그래서 관상도 고정된 운명보다는 지금의 경향으로 읽어요.']],
});

fs.mkdirSync(ROOT + '/guide', { recursive: true });
fs.writeFileSync(ROOT + '/guide/palm.html', palm);
fs.writeFileSync(ROOT + '/guide/face.html', face);
for (const [n, h] of [['palm', palm], ['face', face]]) console.log(n, h.length, (h.replace(/<[^>]+>/g, '').match(/[가-힣]/g) || []).length, /G-9D6E6K7VBB/.test(h));
